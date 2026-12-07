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

    $id = $_POST["id"] ?? "";

    if (!ctype_digit((string)$id) || (int)$id < 1) {
        http_response_code(400);
        echo json_encode([
            "status" => "error",
            "mensaje" => "ID no válido."
        ]);
        exit;
    }

    $sqlImg = "SELECT imagen FROM productos_galeria WHERE id = :id";
    $stmtImg = $conexion->prepare($sqlImg);
    $stmtImg->execute([":id" => $id]);
    $productoData = $stmtImg->fetch(PDO::FETCH_ASSOC);

    $sql = "DELETE FROM productos_galeria WHERE id = :id";
    $consulta = $conexion->prepare($sql);
    $consulta->execute([":id" => $id]);

    if ($consulta->rowCount() > 0) {
        if ($productoData && !empty($productoData['imagen'])) {
            $rutaFisica = __DIR__ . "/" . $productoData['imagen'];
            if (file_exists($rutaFisica)) {
                unlink($rutaFisica);
            }
        }

        echo json_encode([
            "status" => "success",
            "mensaje" => "Producto, configuración e imagen eliminados correctamente."
        ]);
    } else {
        http_response_code(404);
        echo json_encode([
            "status" => "error",
            "mensaje" => "El producto ya no existe."
        ]);
    }

} catch (PDOException $error) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "mensaje" => "No se pudo eliminar el producto."
    ]);
}
?>