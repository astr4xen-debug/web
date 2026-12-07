<?php
require "usuarios_comun.php";   // reutiliza responder() y conectar()

$c = conectar();

$base = "SELECT v.id, v.fecha, v.monto AS total, v.estatus,
                CONCAT_WS(' ', u.nombre, u.apellidos) AS cliente, u.correo,
                COALESCE(d.piezas, 0) AS piezas
         FROM ventas v
         LEFT JOIN usuarios u ON u.id_usuario = v.id_usuario
         LEFT JOIN (SELECT venta_id, SUM(cantidad) AS piezas
                    FROM detalle_ventas GROUP BY venta_id) d ON d.venta_id = v.id";

// La tabla ventas no tiene folio: se genera a partir del ID (AX-000012)
function con_folio($v) {
    $v["folio"] = "AX-" . str_pad($v["id"], 6, "0", STR_PAD_LEFT);
    return $v;
}

try {
    // ----- Una sola venta (para la pestaña Actualizar) -----
    $id = $_GET["id"] ?? "";
    if ($id !== "") {
        if (!ctype_digit($id)) responder(400, "error", "ID no válido.");
        $s = $c->prepare("$base WHERE v.id = :id");
        $s->execute([":id" => $id]);
        $v = $s->fetch(PDO::FETCH_ASSOC);
        if (!$v) responder(404, "error", "No se encontró ninguna venta con ese ID.");
        echo json_encode(["status" => "success", "venta" => con_folio($v)]);
        exit;
    }

    // ----- Lista con filtros -----
    $ordenes = [
        "id_desc"    => "v.id DESC",
        "id_asc"     => "v.id ASC",
        "fecha_desc" => "v.fecha DESC, v.id DESC",
        "fecha_asc"  => "v.fecha ASC, v.id ASC",
        "total_desc" => "v.monto DESC, v.id DESC"
    ];
    $orden = $ordenes[$_GET["orden"] ?? ""] ?? $ordenes["id_desc"];

    $where = [];
    $p = [];

    $q = trim($_GET["q"] ?? "");
    if ($q !== "") {
        $folio = preg_match('/^ax-?0*(\d+)$/i', $q, $m) ? $m[1] : "0";
        $where[] = "(CAST(v.id AS CHAR) = :q1 OR v.id = :q2
                     OR CONCAT_WS(' ', u.nombre, u.apellidos) LIKE :q3 OR u.correo LIKE :q4)";
        $p += [":q1" => $q, ":q2" => $folio, ":q3" => "%$q%", ":q4" => "%$q%"];
    }

    $estado = $_GET["estado"] ?? "";
    if ($estado !== "") {
        if (!in_array($estado, ["pendiente", "en_proceso", "enviado", "entregado", "cancelado"], true)) {
            responder(400, "error", "Estado no válido.");
        }
        // Tolera mayúsculas y espacios en lo ya guardado ("En proceso" = en_proceso)
        $where[] = "LOWER(REPLACE(TRIM(v.estatus), ' ', '_')) = :estado";
        $p[":estado"] = $estado;
    }

    // Período: hoy, semana, mes, mes pasado, año o rango de fechas
    $periodo = $_GET["periodo"] ?? "";
    $periodos = [
        "hoy"        => "DATE(v.fecha) = CURDATE()",
        "semana"     => "YEARWEEK(v.fecha, 1) = YEARWEEK(CURDATE(), 1)",
        "mes"        => "YEAR(v.fecha) = YEAR(CURDATE()) AND MONTH(v.fecha) = MONTH(CURDATE())",
        "mes_pasado" => "v.fecha >= DATE_FORMAT(CURDATE() - INTERVAL 1 MONTH, '%Y-%m-01') AND v.fecha < DATE_FORMAT(CURDATE(), '%Y-%m-01')",
        "anio"       => "YEAR(v.fecha) = YEAR(CURDATE())"
    ];
    if (isset($periodos[$periodo])) {
        $where[] = "(" . $periodos[$periodo] . ")";
    } elseif ($periodo === "rango") {
        $desde = $_GET["desde"] ?? "";
        $hasta = $_GET["hasta"] ?? "";
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $desde)) { $where[] = "v.fecha >= :desde"; $p[":desde"] = $desde; }
        if (preg_match('/^\d{4}-\d{2}-\d{2}$/', $hasta)) { $where[] = "v.fecha < DATE_ADD(:hasta, INTERVAL 1 DAY)"; $p[":hasta"] = $hasta; }
    }

    $sql = $base . ($where ? " WHERE " . implode(" AND ", $where) : "") . " ORDER BY $orden";
    $s = $c->prepare($sql);
    $s->execute($p);

    echo json_encode(["status" => "success", "ventas" => array_map("con_folio", $s->fetchAll(PDO::FETCH_ASSOC))]);

} catch (PDOException $e) {
    responder(500, "error", "No se pudieron consultar las ventas.");
}
?>