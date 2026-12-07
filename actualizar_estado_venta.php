<?php
require "usuarios_comun.php";  

solo_post();
$c = conectar();
$id = id_valido();

$estado = $_POST["estado"] ?? "";
if (!in_array($estado, ["pendiente", "en_proceso", "enviado", "entregado", "cancelado"], true)) {
    responder(400, "error", "Estado no válido.");
}

try {
    $s = $c->prepare("SELECT id FROM ventas WHERE id = :id");
    $s->execute([":id" => $id]);
    if (!$s->fetch()) responder(404, "error", "La venta ya no existe.");

    $c->prepare("UPDATE ventas SET estatus = :estado WHERE id = :id")
      ->execute([":estado" => $estado, ":id" => $id]);

    responder(200, "success", "Estado de la venta actualizado correctamente.");
} catch (PDOException $e) {
    responder(500, "error", "No se pudo actualizar la venta.");
}
?>