<?php
session_start();
header('Content-Type: application/json; charset=utf-8');


if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(["exito" => false, "mensaje" => "No autorizado"]);
    exit();
}

include("conexion.php");

$idUsuario = $_SESSION['usuario_id'];
$categoria = $_POST['categoria'] ?? '';
$sexo = $_POST['sexo'] ?? '';
$talla = $_POST['talla'] ?? '';
$ancho = floatval($_POST['ancho'] ?? 0);
$largo = floatval($_POST['largo'] ?? 0);

if (empty($categoria) || empty($sexo) || empty($talla) || $ancho <= 0 || $largo <= 0) {
    echo json_encode(["exito" => false, "mensaje" => "Datos incompletos"]);
    exit();
}


$stmt = $conexion->prepare("
    INSERT INTO tallas_usuario (Id_usuario, categoria, sexo, talla, ancho, largo) 
    VALUES (?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
    sexo = VALUES(sexo), 
    talla = VALUES(talla), 
    ancho = VALUES(ancho), 
    largo = VALUES(largo),
    fecha_actualizacion = CURRENT_TIMESTAMP
");

$stmt->bind_param("isssdd", $idUsuario, $categoria, $sexo, $talla, $ancho, $largo);

if ($stmt->execute()) {
    echo json_encode(["exito" => true, "mensaje" => "Talla actualizada correctamente"]);
} else {
    echo json_encode(["exito" => false, "mensaje" => "Error al actualizar en la base de datos"]);
}

$stmt->close();
$conexion->close();
?><?php
session_start();
header('Content-Type: application/json; charset=utf-8');


if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(["exito" => false, "mensaje" => "No autorizado"]);
    exit();
}

include("conexion.php");

$idUsuario = $_SESSION['usuario_id'];
$categoria = $_POST['categoria'] ?? '';
$sexo = $_POST['sexo'] ?? '';
$talla = $_POST['talla'] ?? '';
$ancho = floatval($_POST['ancho'] ?? 0);
$largo = floatval($_POST['largo'] ?? 0);

if (empty($categoria) || empty($sexo) || empty($talla) || $ancho <= 0 || $largo <= 0) {
    echo json_encode(["exito" => false, "mensaje" => "Datos incompletos"]);
    exit();
}

$stmt = $conexion->prepare("
    INSERT INTO tallas_usuario (Id_usuario, categoria, sexo, talla, ancho, largo) 
    VALUES (?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE 
    sexo = VALUES(sexo), 
    talla = VALUES(talla), 
    ancho = VALUES(ancho), 
    largo = VALUES(largo),
    fecha_actualizacion = CURRENT_TIMESTAMP
");

$stmt->bind_param("isssdd", $idUsuario, $categoria, $sexo, $talla, $ancho, $largo);

if ($stmt->execute()) {
    echo json_encode(["exito" => true, "mensaje" => "Talla actualizada correctamente"]);
} else {
    echo json_encode(["exito" => false, "mensaje" => "Error al actualizar en la base de datos"]);
}

$stmt->close();
$conexion->close();
?>