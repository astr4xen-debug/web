<?php
header("Content-Type: application/json; charset=UTF-8");
include 'conexion.php';

$sql = "SELECT g.id, g.nombre, g.precio, g.imagen, g.identificador_html, g.categoria, g.stock,
               c.tallas, c.colores, c.posiciones, c.tipos, c.materiales, c.imagen_default
        FROM productos_galeria g
        LEFT JOIN config_productos c ON c.producto_id = g.id";

$resultado = mysqli_query($conexion, $sql);
$productos = [];

if ($resultado) {
    while ($row = mysqli_fetch_assoc($resultado)) {
        $productos[] = [
            "id" => $row['id'],
            "nombre" => $row['nombre'],
            "precio" => (float)$row['precio'],
            "imagen" => $row['imagen'],
            "identificador_html" => $row['identificador_html'],
            "categoria" => $row['categoria'],
            "stock" => (int)$row['stock'],
            "configuracion" => [
                "tallas" => $row['tallas'],
                "colores" => $row['colores'],
                "posiciones" => $row['posiciones'],
                "tipos" => $row['tipos'],
                "materiales" => $row['materiales'],
                "imagen_default" => $row['imagen_default']
            ]
        ];
    }
}

echo json_encode($productos);
mysqli_close($conexion);
?>