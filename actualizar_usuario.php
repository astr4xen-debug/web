<?php
require "usuarios_comun.php";

solo_post();
$c = conectar();
$id = id_valido();

$tipo = $_POST["tipo"] ?? "";
if (!in_array($tipo, ["0", "1"], true)) responder(400, "error", "Tipo de usuario no válido.");

try {
    $s = $c->prepare("SELECT tipo_usuario FROM usuarios WHERE id_usuario = :id");
    $s->execute([":id" => $id]);
    $actual = $s->fetch(PDO::FETCH_ASSOC);
    if (!$actual) responder(404, "error", "El usuario ya no existe.");

    if ((int)$actual["tipo_usuario"] === 1 && $tipo === "0" && total_admins($c) <= 1) {
        responder(409, "error", "No puedes quitar al único administrador.");
    }

    $c->prepare("UPDATE usuarios SET tipo_usuario = :tipo WHERE id_usuario = :id")
      ->execute([":tipo" => (int)$tipo, ":id" => $id]);

    responder(200, "success", "Tipo de usuario actualizado correctamente.");
} catch (PDOException $e) {
    responder(500, "error", "No se pudo actualizar el usuario.");
}
?>