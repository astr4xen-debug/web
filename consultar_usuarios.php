<?php
header("Content-Type: application/json; charset=utf-8");

function responder($codigo, $datos) {
    http_response_code($codigo);
    echo json_encode($datos);
    exit;
}

try {
    $c = new PDO("mysql:host=localhost;dbname=astraxen;charset=utf8mb4", "root", "");
    $c->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Nunca se devuelve la contraseña
    $campos = "id_usuario, usuario, nombre, apellidos, correo, telefono, estado, sexo, tipo_usuario";

    // Un solo usuario (para la pestaña "Cambiar tipo")
    $id = $_GET["id"] ?? "";
    if ($id !== "") {
        if (!ctype_digit($id)) responder(400, ["status" => "error", "mensaje" => "ID no válido."]);
        $s = $c->prepare("SELECT $campos FROM usuarios WHERE id_usuario = :id");
        $s->execute([":id" => $id]);
        $u = $s->fetch(PDO::FETCH_ASSOC);
        if (!$u) responder(404, ["status" => "error", "mensaje" => "No se encontró ningún usuario con ese ID."]);
        responder(200, ["status" => "success", "usuario" => $u]);
    }

    // Lista con filtros
    $ordenes = [
        "id_desc"    => "id_usuario DESC",
        "id_asc"     => "id_usuario ASC",
        "nombre_asc" => "nombre ASC, apellidos ASC"
    ];
    $orden = $ordenes[$_GET["orden"] ?? ""] ?? $ordenes["id_desc"];

    $where = [];
    $p = [];

    $q = trim($_GET["q"] ?? "");
    if ($q !== "") {
        $where[] = "(usuario LIKE :a OR nombre LIKE :b OR apellidos LIKE :c OR correo LIKE :d OR CAST(id_usuario AS CHAR) = :e)";
        $like = "%$q%";
        $p += [":a" => $like, ":b" => $like, ":c" => $like, ":d" => $like, ":e" => $q];
    }

    $tipo = $_GET["tipo"] ?? "";
    if ($tipo !== "") {
        if (!in_array($tipo, ["0", "1"], true)) responder(400, ["status" => "error", "mensaje" => "Tipo no válido."]);
        $where[] = "tipo_usuario = :tipo";
        $p[":tipo"] = (int)$tipo;
    }

    $sql = "SELECT $campos FROM usuarios" . ($where ? " WHERE " . implode(" AND ", $where) : "") . " ORDER BY $orden";
    $s = $c->prepare($sql);
    $s->execute($p);

    responder(200, ["status" => "success", "usuarios" => $s->fetchAll(PDO::FETCH_ASSOC)]);

} catch (PDOException $e) {
    responder(500, ["status" => "error", "mensaje" => "No se pudieron consultar los usuarios."]);
}
?>
