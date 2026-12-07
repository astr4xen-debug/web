
<?php
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

require_once "conexion.php";

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    $_SESSION['mensajeSeguridad'] = "Solicitud no válida.";
    $_SESSION['tipo_mensaje'] = "error";
    header("Location: usuario.php");
    exit();
}

if (!isset($_SESSION['usuario_id'])) {
    $_SESSION['mensajeSeguridad'] = "Tu sesión ha expirado. Inicia sesión nuevamente.";
    $_SESSION['tipo_mensaje'] = "error";
    header("Location: login.php");
    exit();
}

$id_usuario = $_SESSION['usuario_id'];

$pass_actual = $_POST['pass_actual'] ?? '';
$pass_nueva = $_POST['pass_nueva'] ?? '';
$pass_confirmar = $_POST['pass_confirmar'] ?? '';

function regresar($mensaje, $tipo = "error") {
    $_SESSION['mensajeSeguridad'] = $mensaje;
    $_SESSION['tipo_mensaje'] = $tipo;

    header("Location: usuario.php");
    exit();
}

// 1. Validar campos vacíos
if (
    trim($pass_actual) === '' ||
    trim($pass_nueva) === '' ||
    trim($pass_confirmar) === ''
) {
    regresar("Debes completar todos los campos.");
}

// 2. Consultar contraseña actual
$consulta = $conexion->prepare(
    "SELECT contrasena FROM usuarios WHERE Id_usuario = ?"
);

if (!$consulta) {
    error_log($conexion->error);
    regresar("Error al consultar los datos del usuario.");
}

$consulta->bind_param("i", $id_usuario);
$consulta->execute();

$resultado = $consulta->get_result();
$usuario = $resultado->fetch_assoc();

$consulta->close();

if (!$usuario) {
    regresar("No se encontró el usuario.");
}

// 3. Comprobar contraseña actual
if (!password_verify($pass_actual, $usuario['contrasena'])) {
    regresar("La contraseña actual es incorrecta.");
}

// 4. Validar longitud
if (strlen($pass_nueva) < 8) {
    regresar("La nueva contraseña debe tener al menos 8 caracteres.");
}

// 5. Validar coincidencia
if ($pass_nueva !== $pass_confirmar) {
    regresar("Las nuevas contraseñas no coinciden.");
}


// 8. Validar número
if (!preg_match('/[0-9]/', $pass_nueva)) {
    regresar("La contraseña debe contener al menos un número.");
}


// 10. Evitar reutilizar la contraseña actual
if (password_verify($pass_nueva, $usuario['contrasena'])) {
    regresar("La nueva contraseña debe ser diferente a la actual.");
}

// 11. Generar nuevo hash
$nuevo_hash = password_hash($pass_nueva, PASSWORD_DEFAULT);

if ($nuevo_hash === false) {
    regresar("No se pudo generar la nueva contraseña.");
}

// 12. Actualizar contraseña
$actualizar = $conexion->prepare(
    "UPDATE usuarios SET contrasena = ? WHERE Id_usuario = ?"
);

if (!$actualizar) {
    error_log($conexion->error);
    regresar("Error al preparar la actualización.");
}

$actualizar->bind_param("si", $nuevo_hash, $id_usuario);

if ($actualizar->execute()) {

    if ($actualizar->affected_rows === 1) {
        $actualizar->close();
        regresar("¡Tu contraseña se actualizó correctamente!", "exito");
    }

    $actualizar->close();
    regresar("No se pudo actualizar la contraseña.");
}

error_log($actualizar->error);
$actualizar->close();

regresar("Ocurrió un error al actualizar la contraseña.");
?>
