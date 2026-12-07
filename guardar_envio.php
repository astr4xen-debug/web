<?php
require "usuarios_comun.php";   

solo_post();
$c = conectar();
$id = id_valido();

$paqueteria = trim($_POST["paqueteria"] ?? "");
$guia       = trim($_POST["guia"] ?? "");
$marcar     = ($_POST["marcar"] ?? "") === "1";

if ($paqueteria === "" || mb_strlen($paqueteria) > 50) responder(400, "error", "Indica la paquetería (máximo 50 caracteres).");
if ($guia === "" || mb_strlen($guia) > 60)             responder(400, "error", "Indica el número de guía (máximo 60 caracteres).");

try {
    $s = $c->prepare("SELECT estatus FROM ventas WHERE id = :id");
    $s->execute([":id" => $id]);
    $venta = $s->fetch(PDO::FETCH_ASSOC);
    if (!$venta) responder(404, "error", "La venta ya no existe.");

    if (strtolower(trim($venta["estatus"])) === "cancelado") {
        responder(409, "error", "La venta está cancelada, no se puede registrar un envío.");
    }

    $c->beginTransaction();

    $c->prepare("INSERT INTO envios (venta_id, paqueteria, guia, fecha_envio)
                 VALUES (:v, :p, :g, :f)
                 ON DUPLICATE KEY UPDATE paqueteria = VALUES(paqueteria), guia = VALUES(guia),
                                         fecha_envio = COALESCE(envios.fecha_envio, VALUES(fecha_envio))")
      ->execute([":v" => $id, ":p" => $paqueteria, ":g" => $guia, ":f" => $marcar ? date("Y-m-d H:i:s") : null]);

    // Solo avanza a "enviado" si todavía estaba pendiente o en proceso
    if ($marcar) {
        $c->prepare("UPDATE ventas SET estatus = 'enviado'
                     WHERE id = :id AND LOWER(REPLACE(TRIM(estatus), ' ', '_')) IN ('pendiente', 'en_proceso')")
          ->execute([":id" => $id]);
    }

    $c->commit();
    responder(200, "success", $marcar ? "Envío guardado y venta marcada como enviada." : "Datos de envío guardados.");

} catch (PDOException $e) {
    if ($c->inTransaction()) $c->rollBack();
    if ($e->getCode() === "42S02") {
        responder(500, "error", "Falta crear la tabla envios: ejecuta envios_y_visitas.sql en phpMyAdmin.");
    }
    responder(500, "error", "No se pudo guardar el envío.");
}
?>