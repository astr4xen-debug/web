<?php
header('Content-Type: application/json');

$respuesta = ['exito' => false, 'ruta' => 'Ninguno'];

if (isset($_FILES['archivo_diseno'])) {
    $archivo = $_FILES['archivo_diseno'];
    $carpetaUploads = 'uploads/';

    if (!file_exists($carpetaUploads)) {
        mkdir($carpetaUploads, 0777, true);
    }

    $nombreOriginal = basename($archivo['name']);
    $nombreUnico = time() . "_" . preg_replace("/[^a-zA-Z0-9\._-]/", "", $nombreOriginal);
    $rutaDestino = $carpetaUploads . $nombreUnico;

    if (move_uploaded_file($archivo['tmp_name'], $rutaDestino)) {
        $respuesta['exito'] = true;
        $respuesta['ruta'] = $rutaDestino;
    }
}

echo json_encode($respuesta);
?>