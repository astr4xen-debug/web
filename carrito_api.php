<?php
session_start();
require_once "descuentos.php";
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['usuario_id'])) {
    echo json_encode(['exito' => false, 'mensaje' => 'Sesión no iniciada']);
    exit;
}

$usuario_id = (int) $_SESSION['usuario_id'];
$accion = $_POST['accion'] ?? $_GET['accion'] ?? '';

$conexion = new mysqli("localhost", "root", "", "astraxen");
if ($conexion->connect_error) {
    echo json_encode(['exito' => false, 'mensaje' => 'Error de conexión']);
    exit;
}
$conexion->set_charset("utf8mb4");

/* ---------- LISTAR ---------- */
if ($accion === 'listar') {
    $stmt = $conexion->prepare("
        SELECT c.id, c.producto_id, c.cantidad, c.precio_unitario, c.talla, c.color,
               c.material, c.posicion, c.archivo_diseno,
               p.nombre, p.imagen
        FROM carrito c
        INNER JOIN productos_galeria p ON p.id = c.producto_id
        WHERE c.Id_usuario = ?
        ORDER BY c.id ASC
    ");
    $stmt->bind_param("i", $usuario_id);
    $stmt->execute();
    $res = $stmt->get_result();

    $articulos = [];
    while ($fila = $res->fetch_assoc()) {
        $cantidad = (int) $fila['cantidad'];
        $unitario = precio_con_descuento($fila['precio_unitario'], $cantidad);
        $articulos[] = [
            'id'             => (int) $fila['id'],
            'producto_id'    => (int) $fila['producto_id'],
            'nombre'         => $fila['nombre'],
            'imagen'         => $fila['imagen'],
            'cantidad'       => $cantidad,
            'precioBase'     => (float) $fila['precio_unitario'],
            'descuento'      => descuento_por_cantidad($cantidad),
            'precioUnitario' => $unitario,
            'precioTotal'    => round($unitario * $cantidad, 2),
            'talla'          => $fila['talla'],
            'color'          => $fila['color'],
            'material'       => $fila['material'],
            'posicion'       => $fila['posicion'],
            'archivoDiseño'  => $fila['archivo_diseno']
        ];
    }
    $stmt->close();
    $conexion->close();

    echo json_encode(['exito' => true, 'articulos' => $articulos]);
    exit;
}

/* ---------- AGREGAR ---------- */
if ($accion === 'agregar') {
    $producto_id     = (int) ($_POST['producto_id'] ?? 0);
    $cantidad        = (int) ($_POST['cantidad'] ?? 0);
    $precio_unitario = (float) ($_POST['precio_unitario'] ?? 0);
    $talla           = trim($_POST['talla'] ?? '');
    $color           = trim($_POST['color'] ?? '');
    $material        = trim($_POST['material'] ?? '');
    $posicion        = trim($_POST['posicion'] ?? '');
    $archivo_diseno  = trim($_POST['archivo_diseno'] ?? 'Sin diseño adjunto');

    if ($producto_id <= 0 || $cantidad <= 0 || $cantidad > 100 || $precio_unitario <= 0) {
        echo json_encode(['exito' => false, 'mensaje' => 'Datos del artículo no válidos']);
        exit;
    }

    // Si ya existe el mismo producto con misma talla/color/material/posición/diseño, suma piezas
    $stmt = $conexion->prepare("
        SELECT id, cantidad FROM carrito
        WHERE Id_usuario = ? AND producto_id = ? AND talla = ? AND color = ?
          AND material = ? AND posicion = ? AND archivo_diseno = ?
        LIMIT 1
    ");
    $stmt->bind_param("iisssss", $usuario_id, $producto_id, $talla, $color, $material, $posicion, $archivo_diseno);
    $stmt->execute();
    $existente = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if ($existente) {
        $nuevaCantidad = min((int) $existente['cantidad'] + $cantidad, 100);
        $stmt = $conexion->prepare("UPDATE carrito SET cantidad = ? WHERE id = ? AND Id_usuario = ?");
        $stmt->bind_param("iii", $nuevaCantidad, $existente['id'], $usuario_id);
        $stmt->execute();
        $stmt->close();
    } else {
        $stmt = $conexion->prepare("
            INSERT INTO carrito
            (Id_usuario, producto_id, cantidad, precio_unitario, talla, color, material, posicion, archivo_diseno)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        ");
        $stmt->bind_param("iiidsssss", $usuario_id, $producto_id, $cantidad, $precio_unitario,
                          $talla, $color, $material, $posicion, $archivo_diseno);
        $stmt->execute();
        $stmt->close();
    }

    $conexion->close();
    echo json_encode(['exito' => true, 'mensaje' => 'Producto agregado al carrito']);
    exit;
}

/* ---------- ELIMINAR ---------- */
if ($accion === 'eliminar') {
    $id = (int) ($_POST['id'] ?? 0);

    if ($id <= 0) {
        echo json_encode(['exito' => false, 'mensaje' => 'Artículo no válido']);
        exit;
    }

    // Recuperamos el archivo de diseño para borrarlo del disco
    $stmt = $conexion->prepare("SELECT archivo_diseno FROM carrito WHERE id = ? AND Id_usuario = ?");
    $stmt->bind_param("ii", $id, $usuario_id);
    $stmt->execute();
    $fila = $stmt->get_result()->fetch_assoc();
    $stmt->close();

    if (!$fila) {
        $conexion->close();
        echo json_encode(['exito' => false, 'mensaje' => 'El artículo no existe o no te pertenece']);
        exit;
    }

    $stmt = $conexion->prepare("DELETE FROM carrito WHERE id = ? AND Id_usuario = ?");
    $stmt->bind_param("ii", $id, $usuario_id);
    $stmt->execute();
    $borrado = $stmt->affected_rows > 0;
    $stmt->close();

    if ($borrado && $fila['archivo_diseno'] && $fila['archivo_diseno'] !== 'Sin diseño adjunto') {
        $ruta = __DIR__ . '/' . ltrim($fila['archivo_diseno'], '/');
        if (is_file($ruta)) @unlink($ruta);
    }

    $conexion->close();
    echo json_encode(['exito' => $borrado, 'mensaje' => $borrado ? 'Artículo eliminado' : 'No se pudo eliminar']);
    exit;
}

/* ---------- ACTUALIZAR CANTIDAD ---------- */
if ($accion === 'actualizar_cantidad') {
    $id = (int) ($_POST['id'] ?? 0);
    $cantidad = (int) ($_POST['cantidad'] ?? 0);

    if ($id <= 0 || $cantidad <= 0 || $cantidad > 100) {
        echo json_encode(['exito' => false, 'mensaje' => 'Cantidad no válida']);
        exit;
    }

    $stmt = $conexion->prepare("UPDATE carrito SET cantidad = ? WHERE id = ? AND Id_usuario = ?");
    $stmt->bind_param("iii", $cantidad, $id, $usuario_id);
    $stmt->execute();
    $ok = $stmt->affected_rows > 0;
    $stmt->close();
    $conexion->close();

    echo json_encode(['exito' => $ok, 'mensaje' => $ok ? 'Cantidad actualizada' : 'No se pudo actualizar']);
    exit;
}

if ($accion === 'vaciar') {
    $stmt = $conexion->prepare("DELETE FROM carrito WHERE Id_usuario = ?");
    $stmt->bind_param("i", $usuario_id);
    $stmt->execute();
    $stmt->close();
    $conexion->close();

    echo json_encode(['exito' => true, 'mensaje' => 'Carrito vaciado']);
    exit;
}

$conexion->close();
echo json_encode(['exito' => false, 'mensaje' => 'Acción no reconocida']);
