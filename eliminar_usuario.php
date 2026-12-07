<?php
require "usuarios_comun.php";

solo_post();
$c = conectar();
$id = id_valido();

try {
    $s = $c->prepare("SELECT tipo_usuario FROM usuarios WHERE id_usuario = :id");
    $s->execute([":id" => $id]);
    $u = $s->fetch(PDO::FETCH_ASSOC);
    if (!$u) responder(404, "error", "El usuario ya no existe.");

    if ((int)$u["tipo_usuario"] === 1 && total_admins($c) <= 1) {
        responder(409, "error", "No puedes eliminar al único administrador.");
    }

    $v = $c->prepare("SELECT COUNT(*) FROM ventas WHERE id_usuario = :id");
    $v->execute([":id" => $id]);
    if ((int)$v->fetchColumn() > 0) {
        responder(409, "error", "Este usuario tiene compras registradas y no se puede eliminar.");
    }

    $c->beginTransaction();
    $c->prepare("DELETE FROM carrito WHERE id_usuario = :id")->execute([":id" => $id]);
    $c->prepare("DELETE FROM tallas_usuario WHERE id_usuario = :id")->execute([":id" => $id]);
    $c->prepare("DELETE FROM usuarios WHERE id_usuario = :id")->execute([":id" => $id]);
    $c->commit();

    responder(200, "success", "Usuario eliminado correctamente.");
} catch (PDOException $e) {
    if ($c->inTransaction()) $c->rollBack();
    responder(500, "error", "No se pudo eliminar el usuario.");
}
?>
