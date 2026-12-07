<?php
session_start();
header('Content-Type: application/json; charset=utf-8');


ini_set('display_errors', '0');
error_reporting(E_ALL);

function responder($datos, $codigo = 200) {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isset($_SESSION['usuario_id'])) {
    responder(["exito" => false, "mensaje" => "No autorizado"], 401);
}

try {
    if (!file_exists(__DIR__ . '/conexion.php')) {
        throw new Exception("No se encontró conexion.php");
    }
    include(__DIR__ . '/conexion.php');

    if (!isset($conexion) || $conexion->connect_error) {
        throw new Exception("Fallo la conexión a la base de datos");
    }
    $conexion->set_charset("utf8mb4");

    $usuarioId = (int) $_SESSION['usuario_id'];

    $stmtVentas = $conexion->prepare("
        SELECT id, fecha, monto, costo_envio, direccion_envio, estatus
        FROM ventas
        WHERE Id_usuario = ?
        ORDER BY fecha DESC
    ");
    if (!$stmtVentas) throw new Exception("Error en consulta de ventas: " . $conexion->error);

    $stmtVentas->bind_param("i", $usuarioId);
    $stmtVentas->execute();
    $resultadoVentas = $stmtVentas->get_result();

    $compras = [];

    while ($venta = $resultadoVentas->fetch_assoc()) {
        $ventaId = (int) $venta['id'];

        $stmtDetalle = $conexion->prepare("
            SELECT dv.cantidad, dv.precio_unitario, dv.talla, dv.color, dv.material,
                   dv.posicion, dv.archivo_diseno, p.nombre, p.imagen
            FROM detalle_ventas dv
            JOIN productos_galeria p ON dv.producto_id = p.id
            WHERE dv.venta_id = ?
        ");
        if (!$stmtDetalle) throw new Exception("Error en consulta de detalle: " . $conexion->error);

        $stmtDetalle->bind_param("i", $ventaId);
        $stmtDetalle->execute();
        $resultadoDetalle = $stmtDetalle->get_result();

        $especificaciones = [];
        while ($item = $resultadoDetalle->fetch_assoc()) {
            $especificaciones[] = [
                "nombre"         => $item['nombre'],
                "imagen"         => $item['imagen'],
                "talla"          => $item['talla'],
                "color"          => $item['color'],
                "material"       => $item['material'],
                "posicion"       => $item['posicion'],
                "archivoDiseño"  => $item['archivo_diseno'] ?? 'Ninguno',
                "piezas"         => (int) $item['cantidad'],
                "precioUnitario" => (float) $item['precio_unitario'],
                "precioTotal"    => (float) ($item['cantidad'] * $item['precio_unitario'])
            ];
        }
        $stmtDetalle->close();

        $compras[] = [
            "id"                      => (int) $venta['id'],
            "fecha"                   => $venta['fecha'],
            "monto"                   => (float) $venta['monto'],
            "costo_envio"             => (float) $venta['costo_envio'],
            "direccion_envio"         => $venta['direccion_envio'],
            "estatus"                 => $venta['estatus'],
            "especificaciones_pedido" => $especificaciones
        ];
    }
    $stmtVentas->close();
    $conexion->close();

    responder(["exito" => true, "compras" => $compras]);

} catch (Throwable $e) {
    responder(["exito" => false, "mensaje" => $e->getMessage()], 500);
}
