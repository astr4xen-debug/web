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

    $id = $_GET["id"] ?? "";

    if (!ctype_digit((string)$id) || (int)$id < 1) {
        http_response_code(400);
        echo json_encode(["error" => "ID no válido."]);
        exit;
    }

    // Se agregó stock y la configuración (LEFT JOIN por si algún producto no tiene config)
    $sql = "SELECT g.id, g.nombre, g.precio, g.imagen,
                   g.identificador_html, g.categoria, g.stock,
                   c.tallas, c.tipos, c.materiales, c.posiciones, c.colores
            FROM productos_galeria g
            LEFT JOIN config_productos c ON c.producto_id = g.id
            WHERE g.id = :id
            LIMIT 1";

    $consulta = $conexion->prepare($sql);
    $consulta->execute([":id" => $id]);

    $producto = $consulta->fetch(PDO::FETCH_ASSOC);

    if ($producto) {

        echo json_encode($producto);

    } else {

        http_response_code(404);

        echo json_encode([
            "error" => "No se encontró ningún producto con ese ID."
        ]);

    }

} catch (PDOException $error) {

    http_response_code(500);

    echo json_encode([
        "error" => "Error al consultar la base de datos."
    ]);

}

?>