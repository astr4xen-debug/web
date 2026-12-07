<?php
require "usuarios_comun.php";   // reutiliza responder() y conectar()

$c = conectar();

$id = $_GET["id"] ?? "";
if (!ctype_digit((string)$id) || (int)$id < 1) responder(400, "error", "ID no válido.");

try {
    // Datos generales de la venta y del cliente
    $s = $c->prepare("SELECT v.id, v.fecha, v.monto, v.costo_envio, v.direccion_envio, v.estatus,
                             CONCAT_WS(' ', u.nombre, u.apellidos) AS cliente, u.correo, u.telefono
                      FROM ventas v
                      LEFT JOIN usuarios u ON u.id_usuario = v.id_usuario
                      WHERE v.id = :id");
    $s->execute([":id" => $id]);
    $venta = $s->fetch(PDO::FETCH_ASSOC);
    if (!$venta) responder(404, "error", "No se encontró la venta.");
    $venta["folio"] = "AX-" . str_pad($venta["id"], 6, "0", STR_PAD_LEFT);

    // Productos de la venta (con su imagen y el diseño que subió el cliente)
    $s = $c->prepare("SELECT d.cantidad, d.precio_unitario, d.talla, d.color, d.material, d.posicion,
                             d.archivo_diseno, p.nombre, p.imagen
                      FROM detalle_ventas d
                      LEFT JOIN productos_galeria p ON p.id = d.producto_id
                      WHERE d.venta_id = :id
                      ORDER BY d.id ASC");
    $s->execute([":id" => $id]);
    $articulos = $s->fetchAll(PDO::FETCH_ASSOC);

    // Datos de envío, si ya se registraron (la tabla puede no existir todavía)
    $envio = null;
    try {
        $s = $c->prepare("SELECT paqueteria, guia, fecha_envio FROM envios WHERE venta_id = :id");
        $s->execute([":id" => $id]);
        $envio = $s->fetch(PDO::FETCH_ASSOC) ?: null;
    } catch (PDOException $e) {
        $envio = null;
    }

    echo json_encode(["status" => "success", "venta" => $venta, "articulos" => $articulos, "envio" => $envio]);

} catch (PDOException $e) {
    responder(500, "error", "No se pudo cargar el detalle de la venta.");
}
?>
