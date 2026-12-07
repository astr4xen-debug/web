<?php
header("Content-Type: application/json; charset=utf-8");

function responder($codigo, $status, $mensaje) {
    http_response_code($codigo);
    echo json_encode(["status" => $status, "mensaje" => $mensaje]);
    exit;
}

function conectar() {
    try {
        $c = new PDO("mysql:host=localhost;dbname=astraxen;charset=utf8mb4", "root", "");
        $c->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
        return $c;
    } catch (PDOException $e) {
        responder(500, "error", "Error de conexión con la base de datos.");
    }
}

function solo_post() {
    if ($_SERVER["REQUEST_METHOD"] !== "POST") responder(405, "error", "Acceso no permitido.");
}

function id_valido() {
    $id = $_POST["id"] ?? "";
    if (!ctype_digit((string)$id) || (int)$id < 1) responder(400, "error", "ID no válido.");
    return (int)$id;
}

function total_admins($c) {
    return (int)$c->query("SELECT COUNT(*) FROM usuarios WHERE tipo_usuario = 1")->fetchColumn();
}
?>