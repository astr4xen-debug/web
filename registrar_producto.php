<?php
header("Content-Type: application/json; charset=utf-8");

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
    http_response_code(500);
    echo json_encode(["status" => "error", "mensaje" => "Error de conexión con la base de datos."]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] === "POST") {

    $nombre = trim($_POST["nombre"] ?? "");
    $precio = $_POST["precio"] ?? "";
    $identificador = trim($_POST["identificador"] ?? "");
    $categoria = $_POST["categoria"] ?? "";
    $stock = $_POST["stock"] ?? "";

    $config_tallas = trim($_POST["config_tallas"] ?? "");
    $config_tipos = trim($_POST["config_tipos"] ?? "");
    $config_materiales = trim($_POST["config_materiales"] ?? "");
    $config_posiciones = trim($_POST["config_posiciones"] ?? "");
    $config_colores = trim($_POST["config_colores"] ?? "");

    $categoriasPermitidas = ["playeras", "sueteres", "pantalones", "accesorios"];

    if (
        $nombre === "" ||
        !is_numeric($precio) ||
        $precio <= 0 ||
        $identificador === "" ||
        !in_array($categoria, $categoriasPermitidas, true) ||
        !ctype_digit((string)$stock) ||
        (int)$stock < 0
    ) {
        http_response_code(400);
        echo json_encode(["status" => "error", "mensaje" => "Error: revisa los datos generales y el stock del producto."]);
        exit;
    }

    if (!isset($_FILES["imagen"]) || $_FILES["imagen"]["error"] !== UPLOAD_ERR_OK) {
        http_response_code(400);
        echo json_encode(["status" => "error", "mensaje" => "Error al subir la imagen."]);
        exit;
    }

    $imagen = $_FILES["imagen"];

    if ($imagen["size"] > 5 * 1024 * 1024) {
        http_response_code(400);
        echo json_encode(["status" => "error", "mensaje" => "La imagen supera los 5 MB permitidos."]);
        exit;
    }

    $finfo = new finfo(FILEINFO_MIME_TYPE);
    $tipo = $finfo->file($imagen["tmp_name"]);

    $tiposPermitidos = [
        "image/jpeg" => "jpg",
        "image/png" => "png",
        "image/webp" => "webp"
    ];

    if (!isset($tiposPermitidos[$tipo])) {
        http_response_code(400);
        echo json_encode(["status" => "error", "mensaje" => "Formato de imagen no permitido."]);
        exit;
    }

    $carpetaFisica = __DIR__ . "/imagenes/";
    if (!is_dir($carpetaFisica)) {
        mkdir($carpetaFisica, 0755, true);
    }

    $nombreArchivoUnico = bin2hex(random_bytes(16)) . "." . $tiposPermitidos[$tipo];
    $rutaFisicaCompleta = $carpetaFisica . $nombreArchivoUnico;
    
    $rutaParaBD = "imagenes/" . $nombreArchivoUnico;

    if (!move_uploaded_file($imagen["tmp_name"], $rutaFisicaCompleta)) {
        http_response_code(500);
        echo json_encode(["status" => "error", "mensaje" => "No se pudo guardar la imagen en el servidor."]);
        exit;
    }

    try {
        $conexion->beginTransaction();

        $sqlGaleria = "INSERT INTO productos_galeria
        (nombre, precio, imagen, identificador_html, categoria, stock)
        VALUES
        (:nombre, :precio, :imagen, :identificador, :categoria, :stock)";

        $consultaGaleria = $conexion->prepare($sqlGaleria);
        $consultaGaleria->execute([
            ":nombre" => $nombre,
            ":precio" => $precio,
            ":imagen" => $rutaParaBD,
            ":identificador" => $identificador,
            ":categoria" => $categoria,
            ":stock" => (int)$stock
        ]);


        $productoIdGenerado = $conexion->lastInsertId();

       
        $sqlConfig = "INSERT INTO config_productos
        (producto_id, nombre, precio_base, tallas, colores, posiciones, tipos, materiales, imagen_default)
        VALUES
        (:producto_id, :nombre, :precio_base, :tallas, :colores, :posiciones, :tipos, :materiales, :imagen_default)";

        $consultaConfig = $conexion->prepare($sqlConfig);
        $consultaConfig->execute([
            ":producto_id" => $productoIdGenerado,
            ":nombre" => $nombre,
            ":precio_base" => $precio,
            ":tallas" => $config_tallas,
            ":colores" => $config_colores,
            ":posiciones" => $config_posiciones,
            ":tipos" => $config_tipos,
            ":materiales" => $config_materiales,
            ":imagen_default" => $rutaParaBD
        ]);

        $conexion->commit();

        echo json_encode([
            "status" => "success",
            "mensaje" => "¡Producto registrado y vinculado correctamente por ID!"
        ]);

    } catch (PDOException $error) {
        if (file_exists($rutaFisicaCompleta)) {
            unlink($rutaFisicaCompleta);
        }

        if ($conexion->inTransaction()) {
            $conexion->rollBack();
        }

        http_response_code(500);
        if ($error->getCode() == "23000") {
            echo json_encode(["status" => "error", "mensaje" => "Ese identificador ya está registrado."]);
        } else {
            echo json_encode(["status" => "error", "mensaje" => "Error al registrar en la base de datos."]);
        }
    }

} else {
    http_response_code(405);
    echo json_encode(["status" => "error", "mensaje" => "Acceso no permitido."]);
}
?>