<?php
require "usuarios_comun.php";  

solo_post();
$c = conectar();
$id = id_valido();

$costo = $_POST["costo"] ?? "";
if (!is_numeric($costo) || (float)$costo <= 0 || (float)$costo > 10000) {
    responder(400, "error", "El costo debe ser un número mayor a 0 y menor a 10,000.");
}

try {
    $s = $c->prepare("SELECT id FROM tarifas_envio WHERE id = :id");
    $s->execute([":id" => $id]);
    if (!$s->fetch()) responder(404, "error", "La tarifa ya no existe.");

    $c->prepare("UPDATE tarifas_envio SET costo = :costo WHERE id = :id")
      ->execute([":costo" => round((float)$costo, 2), ":id" => $id]);

    responder(200, "success", "Tarifa actualizada. Ya se aplica en el carrito de los clientes.");
} catch (PDOException $e) {
    responder(500, "error", "No se pudo actualizar la tarifa.");
}
?>