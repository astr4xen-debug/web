<?php
require "usuarios_comun.php";   // reutiliza responder() y conectar()

$c = conectar();

try {
    $r = ["status" => "success"];

    $r["usuarios"]        = (int)$c->query("SELECT COUNT(*) FROM usuarios WHERE tipo_usuario = 0")->fetchColumn();
    $r["administradores"] = (int)$c->query("SELECT COUNT(*) FROM usuarios WHERE tipo_usuario = 1")->fetchColumn();

    $v = $c->query("SELECT COUNT(*) AS n, COALESCE(SUM(monto), 0) AS monto
                    FROM ventas
                    WHERE YEAR(fecha) = YEAR(CURDATE()) AND MONTH(fecha) = MONTH(CURDATE())
                      AND LOWER(TRIM(estatus)) <> 'cancelado'")->fetch(PDO::FETCH_ASSOC);
    $r["ventas_mes"] = (int)$v["n"];
    $r["monto_mes"]  = (float)$v["monto"];

    $r["pendientes"] = (int)$c->query("SELECT COUNT(*) FROM ventas WHERE LOWER(TRIM(estatus)) = 'pendiente'")->fetchColumn();

    // Visitas: si la tabla todavía no existe, se devuelve null
    try {
        $r["visitas_mes"]   = (int)$c->query("SELECT COUNT(*) FROM visitas
                                              WHERE YEAR(fecha) = YEAR(CURDATE()) AND MONTH(fecha) = MONTH(CURDATE())")->fetchColumn();
        $r["visitas_total"] = (int)$c->query("SELECT COUNT(*) FROM visitas")->fetchColumn();
    } catch (PDOException $e) {
        $r["visitas_mes"] = null;
        $r["visitas_total"] = null;
    }

    echo json_encode($r);

} catch (PDOException $e) {
    responder(500, "error", "No se pudieron calcular las estadísticas.");
}
?>
