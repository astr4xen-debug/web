<?php
header("Content-Type: application/json; charset=utf-8");

function responder($codigo, $status, $mensaje) {
    http_response_code($codigo);
    echo json_encode(["status" => $status, "mensaje" => $mensaje]);
    exit;
}

$host = "localhost";
$basedatos = "astraxen";
$usuario = "root";
$contrasena = "";

try {
    $conexion = new PDO(
        "mysql:host=$host;dbname=$basedatos;charset=utf8mb4",
        $usuario,
        $contrasena
    );
    $conexion->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
} catch (PDOException $error) {
    responder(500, "error", "Error de conexión con la base de datos.");
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    responder(405, "error", "Acceso no permitido.");
}

$id            = $_POST["id"] ?? "";
$nombre        = trim($_POST["nombre"] ?? "");
$precio        = $_POST["precio"] ?? "";
$identificador = trim($_POST["identificador"] ?? "");
$categoria     = $_POST["categoria"] ?? "";
$stock         = $_POST["stock"] ?? "";

$config_tallas     = trim($_POST["config_tallas"] ?? "");
$config_tipos      = trim($_POST["config_tipos"] ?? "");
$config_materiales = trim($_POST["config_materiales"] ?? "");
$config_posiciones = trim($_POST["config_posiciones"] ?? "");
$config_colores    = trim($_POST["config_colores"] ?? "");

$categoriasPermitidas = ["playeras", "sueteres", "pantalones", "accesorios"];

if (
    !ctype_digit((string)$id) || (int)$id < 1 ||
    $nombre === "" ||
    !is_numeric($precio) || $precio <= 0 ||
    $identificador === "" ||
    !in_array($categoria, $categoriasPermitidas, true) ||
    !ctype_digit((string)$stock)
) {
    responder(400, "error", "Error: revisa los datos generales y el stock del producto.");
}

// ---------- Verificar que el producto exista ----------
try {
    $stmt = $conexion->prepare("SELECT imagen FROM productos_galeria WHERE id = :id");
    $stmt->execute([":id" => $id]);
    $actual = $stmt->fetch(PDO::FETCH_ASSOC);
} catch (PDOException $error) {
    responder(500, "error", "Error al consultar el producto.");
}

if (!$actual) {
    responder(404, "error", "El producto ya no existe.");
}

$rutaParaBD = $actual["imagen"];
$rutaFisicaNueva = null;
$imagenAnterior = $actual["imagen"];


$hayImagenNueva = isset($_FILES["imagen"]) && $_FILES["imagen"]["error"] !== UPLOAD_ERR_NO_FILE;

if ($hayImagenNueva) {
    $imagen = $_FILES["imagen"];

    if ($imagen["error"] !== UPLOAD_ERR_OK) {
        responder(400, "error", "Error al subir la imagen.");
    }

    if ($imagen["size"] > 5 * 1024 * 1024) {
        responder(400, "error", "La imagen supera los 5 MB permitidos.");
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $tipo = $finfo->file($imagen["tmp_name"]);

    $tiposPermitidos = [
        "image/jpeg" => "jpg",
        "image/png"  => "png",
        "image/webp" => "webp"
    ];

    if (!isset($tiposPermitidos[$tipo])) {
        responder(400, "error", "Formato de imagen no permitido.");
    }

    $carpetaFisica = __DIR__ . "/imagenes/";
    if (!is_dir($carpetaFisica)) {
        mkdir($carpetaFisica, 0755, true);
    }

    $nombreArchivoUnico = bin2hex(random_bytes(16)) . "." . $tiposPermitidos[$tipo];
    $rutaFisicaNueva = $carpetaFisica . $nombreArchivoUnico;

    if (!move_uploaded_file($imagen["tmp_name"], $rutaFisicaNueva)) {
        responder(500, "error", "No se pudo guardar la imagen en el servidor.");
    }

    $rutaParaBD = "imagenes/" . $nombreArchivoUnico;
}


try {
    $conexion->beginTransaction();

    $sqlGaleria = "UPDATE productos_galeria
                   SET nombre = :nombre,
                       precio = :precio,
                       imagen = :imagen,
                       identificador_html = :identificador,
                       categoria = :categoria,
                       stock = :stock
                   WHERE id = :id";

    $conexion->prepare($sqlGaleria)->execute([
        ":nombre"        => $nombre,
        ":precio"        => $precio,
        ":imagen"        => $rutaParaBD,
        ":identificador" => $identificador,
        ":categoria"     => $categoria,
        ":stock"         => (int)$stock,
        ":id"            => $id
    ]);


    $stmtCfg = $conexion->prepare("SELECT id FROM config_productos WHERE producto_id = :id LIMIT 1");
    $stmtCfg->execute([":id" => $id]);
    $existeConfig = $stmtCfg->fetch(PDO::FETCH_ASSOC);

    $paramsConfig = [
        ":producto_id"    => $id,
        ":nombre"         => $nombre,
        ":precio_base"    => $precio,
        ":tallas"         => $config_tallas,
        ":colores"        => $config_colores,
        ":posiciones"     => $config_posiciones,
        ":tipos"          => $config_tipos,
        ":materiales"     => $config_materiales,
        ":imagen_default" => $rutaParaBD
    ];

    if ($existeConfig) {
        $sqlConfig = "UPDATE config_productos
                      SET nombre = :nombre,
                          precio_base = :precio_base,
                          tallas = :tallas,
                          colores = :colores,
                          posiciones = :posiciones,
                          tipos = :tipos,
                          materiales = :materiales,
                          imagen_default = :imagen_default
                      WHERE producto_id = :producto_id";
    } else {
        $sqlConfig = "INSERT INTO config_productos
                      (producto_id, nombre, precio_base, tallas, colores, posiciones, tipos, materiales, imagen_default)
                      VALUES
                      (:producto_id, :nombre, :precio_base, :tallas, :colores, :posiciones, :tipos, :materiales, :imagen_default)";
    }

    $conexion->prepare($sqlConfig)->execute($paramsConfig);

    $conexion->commit();

    if ($rutaFisicaNueva !== null && $imagenAnterior !== $rutaParaBD
        && strpos($imagenAnterior, "imagenes/") === 0) {
        $rutaVieja = __DIR__ . "/" . $imagenAnterior;
        if (file_exists($rutaVieja)) {
            unlink($rutaVieja);
        }
    }

    echo json_encode([
        "status"  => "success",
        "mensaje" => "Producto y configuración actualizados correctamente.",
        "imagen"  => $rutaParaBD
    ]);

} catch (PDOException $error) {
    if ($conexion->inTransaction()) {
        $conexion->rollBack();
    }
    if ($rutaFisicaNueva !== null && file_exists($rutaFisicaNueva)) {
        unlink($rutaFisicaNueva);
    }

    if ($error->getCode() == "23000") {
        responder(500, "error", "Ese identificador ya está registrado en otro producto.");
    }
    responder(500, "error", "Error al actualizar en la base de datos.");
}
?>
