<?php

$host = "localhost";
$user = "root";
$password = "";
$db = "astraxen";

$conexion = mysqli_connect($host, $user, $password, $db);

if (!$conexion) {
    die("Error al conectar a la base de datos: " . mysqli_connect_error());
}

?>