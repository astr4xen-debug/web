<?php
session_start();


if (!isset($_SESSION['usuario_id'])) {
    header("Location: login.php");
    exit();
}

include("conexion.php");

$idUsuario = $_SESSION['usuario_id'];
$nombreUsuario = $_SESSION['usuario'] ?? $_SESSION['usuario_nombre'] ?? 'Usuario';
$emailUsuario = $_SESSION['usuario_correo'] ?? 'correo@astraxen.com';

include("usuario.html");
?>