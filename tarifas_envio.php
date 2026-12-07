<?php
require "usuarios_comun.php";   

$c = conectar();

try {
    $s = $c->query("SELECT id, nombre, costo FROM tarifas_envio ORDER BY costo ASC, id ASC");
    echo json_encode(["status" => "success", "tarifas" => $s->fetchAll(PDO::FETCH_ASSOC)]);
} catch (PDOException $e) {
    if ($e->getCode() === "42S02") {
        responder(500, "error", "Falta crear la tabla tarifas_envio: ejecuta tarifas_envio.sql en phpMyAdmin.");
    }
    responder(500, "error", "No se pudieron consultar las tarifas.");
}
?>