<?php
require "usuarios_comun.php";   

$c = conectar();

try {
    $norm = "LOWER(REPLACE(TRIM(v.estatus), ' ', '_'))";
    $grupos = [
        "por_enviar" => "$norm IN ('pendiente', 'en_proceso')",
        "enviado"    => "$norm = 'enviado'",
        "entregado"  => "$norm = 'entregado'",
        "todos"      => "1 = 1"
    ];
    $grupo = $_GET["grupo"] ?? "por_enviar";
    if (!isset($grupos[$grupo])) $grupo = "por_enviar";

    $where = [$grupos[$grupo]];
    $p = [];

    $q = trim($_GET["q"] ?? "");
    if ($q !== "") {
        $folio = preg_match('/^ax-?0*(\d+)$/i', $q, $m) ? $m[1] : "0";
        $where[] = "(CAST(v.id AS CHAR) = :q1 OR v.id = :q2
                     OR CONCAT_WS(' ', u.nombre, u.apellidos) LIKE :q3 OR e.guia LIKE :q4)";
        $p += [":q1" => $q, ":q2" => $folio, ":q3" => "%$q%", ":q4" => "%$q%"];
    }

    // Lo más antiguo primero en "Por enviar" para atenderlo en orden
    $orden = $grupo === "por_enviar" ? "ASC" : "DESC";

    $s = $c->prepare("SELECT v.id, v.estatus, v.direccion_envio,
                             CONCAT_WS(' ', u.nombre, u.apellidos) AS cliente,
                             e.paqueteria, e.guia
                      FROM ventas v
                      LEFT JOIN usuarios u ON u.id_usuario = v.id_usuario
                      LEFT JOIN envios e ON e.venta_id = v.id
                      WHERE " . implode(" AND ", $where) . " ORDER BY v.id $orden");
    $s->execute($p);

    $envios = array_map(function ($e) {
        $e["folio"] = "AX-" . str_pad($e["id"], 6, "0", STR_PAD_LEFT);
        return $e;
    }, $s->fetchAll(PDO::FETCH_ASSOC));

    echo json_encode(["status" => "success", "envios" => $envios]);

} catch (PDOException $e) {
    if ($e->getCode() === "42S02") {
        responder(500, "error", "Falta crear la tabla envios: ejecuta envios_y_visitas.sql en phpMyAdmin.");
    }
    responder(500, "error", "No se pudieron consultar los envíos.");
}
?>