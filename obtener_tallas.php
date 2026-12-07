<?php
session_start();
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(["exito" => false, "mensaje" => "No autorizado"]);
    exit();
}

include("conexion.php");

$idUsuario = $_SESSION['usuario_id'];

$stmt = $conexion->prepare("SELECT categoria, sexo, talla, ancho, largo FROM tallas_usuario WHERE Id_usuario = ?");
$stmt->bind_param("i", $idUsuario);
$stmt->execute();
$resultado = $stmt->get_result();

$tallasGuardadas = [];
while ($row = $resultado->fetch_assoc()) {
    $tallasGuardadas[$row['categoria']] = $row;
}

$stmt->close();
$conexion->close();

echo json_encode(["exito" => true, "tallas" => $tallasGuardadas]);
?>