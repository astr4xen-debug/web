<?php
session_start();
header('Content-Type: application/json; charset=utf-8');
include("conexion.php");

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $usuario = $_POST["usuario"] ?? "";
    $contrasena = $_POST["contrasena"] ?? "";

    if (empty($usuario) || empty($contrasena)) {
        echo json_encode(["status" => "error", "mensaje" => "Por favor, completa todos los campos"]);
        exit();
    }

    $stmt = mysqli_prepare($conexion, "SELECT Id_usuario, usuario, contrasena, correo, tipo_usuario FROM usuarios WHERE usuario = ?");
    mysqli_stmt_bind_param($stmt, "s", $usuario);
    mysqli_stmt_execute($stmt);
    $resultado = mysqli_stmt_get_result($stmt);

    if ($row = mysqli_fetch_assoc($resultado)) {
        $contrasena_cifrada = $row["contrasena"];

        if (password_verify($contrasena, $contrasena_cifrada)) {
            $_SESSION["usuario_id"] = $row["Id_usuario"];
            $_SESSION["usuario"] = $row["usuario"];
            $_SESSION["usuario_correo"] = $row["correo"];
            $_SESSION["tipo_usuario"] = $row["tipo_usuario"];

            $esAdmin = ((int)$_SESSION["tipo_usuario"] === 1);
            $redirection = $esAdmin ? "admin.html" : "portada.html";
            $mensajeBienvenida = "¡Bienvenido, " . $row["usuario"] . ($esAdmin ? " Administrador!" : " Usuario!");

            echo json_encode([
                "status" => "success",
                "mensaje" => $mensajeBienvenida,
                "redirect" => $redirection
            ]);
        } else {
            echo json_encode(["status" => "error", "mensaje" => "Contraseña incorrecta"]);
        }
    } else {
        echo json_encode(["status" => "error", "mensaje" => "El usuario no está registrado"]);
    }

    mysqli_stmt_close($stmt);
    exit();
}
?>