
<?php
session_start();
header('Content-Type: application/json; charset=utf-8');

include("conexion.php");

function responder($status, $mensaje, $extra = []) {
    echo json_encode(array_merge([
        "status" => $status,
        "mensaje" => $mensaje
    ], $extra));
    exit;
}

if (empty($_SESSION["recuperar_id"]) || empty($_SESSION["recuperar_hasta"])) {
    responder("error", "La sesión de recuperación no es válida");
}

if (time() > $_SESSION["recuperar_hasta"]) {
    unset($_SESSION["recuperar_id"]);
    unset($_SESSION["recuperar_hasta"]);

    responder("error", "La sesión de recuperación ha expirado");
}

$contrasena = $_POST["contrasena"] ?? "";
$confirmar = $_POST["confirmar"] ?? "";

if (empty($contrasena) || empty($confirmar)) {
    responder("error", "Todos los campos son obligatorios");
}

if (strlen($contrasena) < 8) {
    responder("error", "La contraseña debe tener al menos 8 caracteres");
}

if ($contrasena !== $confirmar) {
    responder("error", "Las contraseñas no coinciden");
}

$idUsuario = $_SESSION["recuperar_id"];

$contrasena_cifrada = password_hash($contrasena, PASSWORD_DEFAULT);

$stmt = mysqli_prepare(
    $conexion,
    "UPDATE usuarios SET contrasena = ? WHERE Id_usuario = ?"
);

mysqli_stmt_bind_param($stmt, "si", $contrasena_cifrada, $idUsuario);

if (mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);

    unset($_SESSION["recuperar_id"]);
    unset($_SESSION["recuperar_hasta"]);

    responder("success", "Tu contraseña se ha cambiado correctamente", [
        "redirect" => "cuenta.html"
    ]);

} else {
    mysqli_stmt_close($stmt);

    responder("error", "No se pudo actualizar la contraseña");
}
?>
