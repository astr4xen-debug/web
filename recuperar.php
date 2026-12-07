<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
include("conexion.php");

require 'PHPMailer/Exception.php';
require 'PHPMailer/PHPMailer.php';
require 'PHPMailer/SMTP.php';

use PHPMailer\PHPMailer\PHPMailer;
use PHPMailer\PHPMailer\Exception;

function responder($status, $mensaje, $extra = []) {
    echo json_encode(array_merge(["status" => $status, "mensaje" => $mensaje], $extra));
    exit();
}

function ejecutar($conexion, $sql, $tipos, ...$params) {
    $stmt = mysqli_prepare($conexion, $sql);
    mysqli_stmt_bind_param($stmt, $tipos, ...$params);
    mysqli_stmt_execute($stmt);
    return $stmt;
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    responder("error", "Solicitud no válida");
}

$accion = $_POST["accion"] ?? "";
$correo = trim($_POST["correo"] ?? "");

if (!filter_var($correo, FILTER_VALIDATE_EMAIL)) {
    responder("error", "Ingrese un correo válido");
}

$stmt = ejecutar($conexion, "SELECT Id_usuario FROM usuarios WHERE correo = ? LIMIT 1", "s", $correo);
$usuario = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
mysqli_stmt_close($stmt);

if ($accion === "enviar") {
    $mensajeGenerico = "Si el correo está registrado, recibirá un código en unos momentos";

    if (!$usuario) {
        responder("success", $mensajeGenerico);
    }

    $idUsuario = (int)$usuario["Id_usuario"];

    $stmt = ejecutar(
        $conexion,
        "SELECT COUNT(*) AS total FROM recuperacion_contrasena
         WHERE id_usuario = ? AND creado > DATE_SUB(NOW(), INTERVAL 60 SECOND)",
        "i",
        $idUsuario
    );
    $fila = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if ((int)$fila["total"] > 0) {
        responder("error", "Espere un minuto antes de solicitar otro código");
    }

    $stmt = ejecutar($conexion, "UPDATE recuperacion_contrasena SET usado = 1 WHERE id_usuario = ? AND usado = 0", "i", $idUsuario);
    mysqli_stmt_close($stmt);

    $codigo = str_pad((string)random_int(0, 999999), 6, "0", STR_PAD_LEFT);
    $hash = password_hash($codigo, PASSWORD_DEFAULT);

    $stmt = ejecutar(
        $conexion,
        "INSERT INTO recuperacion_contrasena (id_usuario, codigo_hash, expira)
         VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 10 MINUTE))",
        "is",
        $idUsuario,
        $hash
    );
    mysqli_stmt_close($stmt);

    try {
        $mail = new PHPMailer(true);
        $mail->isSMTP();
        $mail->Host = "smtp.gmail.com";
        $mail->SMTPAuth = true;
        $mail->Username = "astr4xen@gmail.com";
        $mail->Password = "jueukkrwvqkspcmb";
        $mail->SMTPSecure = PHPMailer::ENCRYPTION_STARTTLS;
        $mail->Port = 587;
        $mail->CharSet = "UTF-8";

        $mail->setFrom("astr4xen@gmail.com", "AstraXen");
        $mail->addAddress($correo);
        $mail->Subject = "Código de recuperación - AstraXen";
        $mail->Body = "👤 Soporte y Administración de AstraXen \n\n🔐 Tu código de recuperación de contraseña es: $codigo\n\nExpira en 10 minutos. Si no lo has solicitado, ignora este mensaje.";
        $mail->send();
    } catch (Exception $e) {
        responder("error", "No se pudo enviar el correo, intente más tarde");
    }

    responder("success", $mensajeGenerico);
}

if ($accion === "verificar") {
    $codigo = trim($_POST["codigo"] ?? "");
    $errorGenerico = "Código incorrecto o expirado";

    if (!preg_match('/^\d{6}$/', $codigo)) {
        responder("error", "El código debe tener 6 dígitos");
    }

    if (!$usuario) {
        responder("error", $errorGenerico);
    }

    $idUsuario = (int)$usuario["Id_usuario"];

    $stmt = ejecutar(
        $conexion,
        "SELECT id, codigo_hash FROM recuperacion_contrasena
         WHERE id_usuario = ? AND usado = 0 AND expira > NOW() AND intentos < 5
         ORDER BY id DESC LIMIT 1",
        "i",
        $idUsuario
    );
    $registro = mysqli_fetch_assoc(mysqli_stmt_get_result($stmt));
    mysqli_stmt_close($stmt);

    if (!$registro) {
        responder("error", $errorGenerico);
    }

    if (!password_verify($codigo, $registro["codigo_hash"])) {
        $stmt = ejecutar($conexion, "UPDATE recuperacion_contrasena SET intentos = intentos + 1 WHERE id = ?", "i", $registro["id"]);
        mysqli_stmt_close($stmt);
        responder("error", $errorGenerico);
    }

    $stmt = ejecutar($conexion, "UPDATE recuperacion_contrasena SET usado = 1 WHERE id = ?", "i", $registro["id"]);
    mysqli_stmt_close($stmt);

    session_regenerate_id(true);
    $_SESSION["recuperar_id"] = $idUsuario;
    $_SESSION["recuperar_hasta"] = time() + 600;

    responder("success", "Código verificado", ["redirect" => "nueva_contrasena.html"]);
}

responder("error", "Acción no válida");