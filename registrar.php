<?php
header('Content-Type: application/json; charset=utf-8');
include("conexion.php");

$usuario = $_POST["usuario"] ?? "";
$nombre = $_POST["nombre"] ?? "";
$apellidos = $_POST["apellidos"] ?? "";
$contrasena = $_POST["contrasena"] ?? "";
$correo = $_POST["correo"] ?? "";
$telefono = $_POST["telefono"] ?? "";
$estado = $_POST["estado"] ?? "";
$sexo = $_POST["sexo"] ?? "";
$tipo_usuario = $_POST["rol"] ?? "";

function responder($status, $mensaje, $extra = []) {
    echo json_encode(array_merge(["status" => $status, "mensaje" => $mensaje], $extra));
    exit;
}

if (empty($usuario) || empty($nombre) || empty($apellidos) || empty($contrasena) || empty($correo) || empty($telefono) || empty($estado) || empty($sexo) || empty($tipo_usuario)) {
    responder("error", "Todos los campos son obligatorios.");
}

$tipo_usuario = ($tipo_usuario === "administrador") ? 1 : 0;

$stmt = mysqli_prepare($conexion, "SELECT usuario FROM usuarios WHERE usuario = ?");
mysqli_stmt_bind_param($stmt, "s", $usuario);
mysqli_stmt_execute($stmt);
mysqli_stmt_store_result($stmt);

if (mysqli_stmt_num_rows($stmt) > 0) {
    mysqli_stmt_close($stmt);
    responder("error", "El usuario ya está registrado");
}
mysqli_stmt_close($stmt);

$stmt = mysqli_prepare($conexion, "SELECT correo FROM usuarios WHERE correo = ?");
mysqli_stmt_bind_param($stmt, "s", $correo);
mysqli_stmt_execute($stmt);
mysqli_stmt_store_result($stmt);

if (mysqli_stmt_num_rows($stmt) > 0) {
    mysqli_stmt_close($stmt);
    responder("error", "El correo ya está registrado");
}
mysqli_stmt_close($stmt);

$contrasena_cifrada = password_hash($contrasena, PASSWORD_DEFAULT);

$stmt = mysqli_prepare($conexion, "INSERT INTO usuarios (usuario, nombre, apellidos, 
    contrasena, correo, telefono, estado, sexo, tipo_usuario) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)");
mysqli_stmt_bind_param($stmt, "ssssssssi", $usuario, $nombre, $apellidos, $contrasena_cifrada, $correo, $telefono, $estado, $sexo, $tipo_usuario);

if (mysqli_stmt_execute($stmt)) {
    mysqli_stmt_close($stmt);
    responder("success", "Cuenta registrada correctamente", ["redirect" => "cuenta.html"]);
} else {
    mysqli_stmt_close($stmt);
    responder("error", "Error al registrarse en la base de datos.");
}
?>
