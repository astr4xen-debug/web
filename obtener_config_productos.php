<?php
header("Content-Type: application/json; charset=UTF-8");
include 'conexion.php';

mysqli_set_charset($conexion, "utf8mb4");

function lista($valor) {
    if ($valor === null || $valor === '') return [];
    return array_values(array_filter(array_map('trim', explode(',', $valor)), 'strlen'));
}

$sql = "SELECT c.*, g.identificador_html, g.nombre AS nombre_galeria 
        FROM config_productos c
        JOIN productos_galeria g ON c.producto_id = g.id";

$resultado = mysqli_query($conexion, $sql);

if (!$resultado) {
    http_response_code(500);
    echo json_encode(["error" => mysqli_error($conexion)]);
    exit;
}

$configProductos = [];

while ($row = mysqli_fetch_assoc($resultado)) {
    $clave = $row['identificador_html'] ?: $row['producto_id'];

    $configProductos[$clave] = [
        "id" => (int)$row['producto_id'],
        "nombre" => $row['nombre_galeria'],
        "identificador" => $clave,
        "precioBase" => (float)$row['precio_base'],
        "tallas" => lista($row['tallas']),
        "colores" => lista($row['colores']),
        "posiciones" => lista($row['posiciones']),
        "tipos" => lista($row['tipos']),
        "materiales" => lista($row['materiales']),
        "imagenDefault" => $row['imagen_default']
    ];
}

echo json_encode($configProductos, JSON_UNESCAPED_UNICODE);
mysqli_close($conexion);
?>
