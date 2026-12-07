<?php
session_start();
require_once "descuentos.php";
header('Content-Type: application/json; charset=utf-8');

function responder($datos, $codigo = 200) {
    http_response_code($codigo);
    echo json_encode($datos, JSON_UNESCAPED_UNICODE);
    exit;
}

if (!isset($_SESSION['usuario_id'])) {
    responder(['status' => 'error', 'mensaje' => 'Sesión no iniciada'], 401);
}

$usuario_id = (int) $_SESSION['usuario_id'];

$conexion = new mysqli("localhost", "root", "", "astraxen");
if ($conexion->connect_error) {
    responder(['status' => 'error', 'mensaje' => 'Error de conexión'], 500);
}
$conexion->set_charset("utf8mb4");

/* ================= Validaciones ================= */

// Luhn: dígito verificador de la tarjeta
function luhnValido($numero) {
    $suma = 0;
    $alternar = false;
    for ($i = strlen($numero) - 1; $i >= 0; $i--) {
        $digito = (int) $numero[$i];
        if ($alternar) {
            $digito *= 2;
            if ($digito > 9) $digito -= 9;
        }
        $suma += $digito;
        $alternar = !$alternar;
    }
    return $suma % 10 === 0;
}

$num_tarjeta     = preg_replace('/\D/', '', $_POST['num_tarjeta'] ?? '');
$fecha_caducidad = trim($_POST['fecha_caducidad'] ?? '');
$cvc             = preg_replace('/\D/', '', $_POST['cvc'] ?? '');
$calle           = trim($_POST['calle'] ?? '');
$cp              = preg_replace('/\D/', '', $_POST['cp'] ?? '');
$telefono        = preg_replace('/\D/', '', $_POST['telefono'] ?? '');
$estado          = trim($_POST['estado'] ?? '');
$costo_envio     = (float) ($_POST['costo_envio'] ?? 0);

if (!preg_match('/^\d{13,19}$/', $num_tarjeta)) {
    responder(['status' => 'error', 'mensaje' => 'El número de tarjeta debe tener entre 13 y 19 dígitos']);
}
if (!luhnValido($num_tarjeta)) {
    responder(['status' => 'error', 'mensaje' => 'Número de tarjeta no válido']);
}

if (!preg_match('/^(0[1-9]|1[0-2])\/(\d{2})$/', $fecha_caducidad, $m)) {
    responder(['status' => 'error', 'mensaje' => 'Fecha de caducidad no válida (MM/AA)']);
}
$mes = (int) $m[1];
$anio = 2000 + (int) $m[2];
$hoy = new DateTime('first day of this month');
$vencimiento = new DateTime(sprintf('%04d-%02d-01', $anio, $mes));
if ($vencimiento < $hoy) {
    responder(['status' => 'error', 'mensaje' => 'La tarjeta está vencida']);
}
if ($vencimiento > (clone $hoy)->modify('+10 years')) {
    responder(['status' => 'error', 'mensaje' => 'Fecha de caducidad fuera de rango']);
}

if (!preg_match('/^\d{3,4}$/', $cvc)) {
    responder(['status' => 'error', 'mensaje' => 'Código de seguridad no válido']);
}

if ($calle === '' || mb_strlen($calle) < 3) {
    responder(['status' => 'error', 'mensaje' => 'Escribe una calle y número válidos']);
}
if (!preg_match('/^\d{5}$/', $cp)) {
    responder(['status' => 'error', 'mensaje' => 'El código postal debe tener 5 dígitos']);
}
if (!preg_match('/^\d{10}$/', $telefono)) {
    responder(['status' => 'error', 'mensaje' => 'El teléfono debe tener 10 dígitos']);
}
if ($estado === '') {
    responder(['status' => 'error', 'mensaje' => 'Indica el estado de envío']);
}
if ($costo_envio <= 0) {
    responder(['status' => 'error', 'mensaje' => 'Selecciona una opción de envío']);
}

try {
    $t = $conexion->prepare("SELECT id FROM tarifas_envio WHERE costo = ? LIMIT 1");
    $t->bind_param("d", $costo_envio);
    $t->execute();
    $tarifaValida = (bool) $t->get_result()->fetch_assoc();
    $t->close();
} catch (Throwable $e) {
    responder(['status' => 'error', 'mensaje' => 'Falta crear la tabla tarifas_envio.'], 500);
}
if (!$tarifaValida) {
    responder(['status' => 'error', 'mensaje' => 'La tarifa de envío cambió. Vuelve a seleccionarla.']);
}

$stmt = $conexion->prepare("
    SELECT c.*, p.nombre, p.imagen, p.stock
    FROM carrito c
    INNER JOIN productos_galeria p ON p.id = c.producto_id
    WHERE c.Id_usuario = ?
");
$stmt->bind_param("i", $usuario_id);
$stmt->execute();
$res = $stmt->get_result();

$articulos = [];
$subtotal = 0;
while ($fila = $res->fetch_assoc()) {
    $fila['precio_unitario'] = precio_con_descuento($fila['precio_unitario'], $fila['cantidad']);
    $articulos[] = $fila;
    $subtotal += (float) $fila['precio_unitario'] * (int) $fila['cantidad'];
}
$stmt->close();

if (count($articulos) === 0) {
    $conexion->close();
    responder(['status' => 'error', 'mensaje' => 'Tu carrito está vacío']);
}

foreach ($articulos as $a) {
    if ((int) $a['cantidad'] > (int) $a['stock']) {
        $conexion->close();
        responder([
            'status'  => 'error',
            'mensaje' => 'No hay suficiente stock de "' . $a['nombre'] . '". Disponible: ' . (int) $a['stock']
        ]);
    }
}

$monto_total = $subtotal + $costo_envio;
$direccion_envio = "Calle: $calle, CP: $cp, Estado: $estado, Tel: $telefono";
$estatus = 'Pendiente';


$conexion->begin_transaction();

try {
    $stmt = $conexion->prepare("
        INSERT INTO ventas
        (Id_usuario, fecha, monto, costo_envio, direccion_envio, estatus)
        VALUES (?, NOW(), ?, ?, ?, ?)
    ");
    if (!$stmt) throw new Exception("Error al preparar la venta: " . $conexion->error);

    $stmt->bind_param("iddss", $usuario_id, $monto_total, $costo_envio, $direccion_envio, $estatus);
    $stmt->execute();
    $venta_id = (int) $conexion->insert_id;
    $stmt->close();

    $stmtDetalle = $conexion->prepare("
        INSERT INTO detalle_ventas
        (venta_id, producto_id, cantidad, precio_unitario, talla, color, material, posicion, archivo_diseno)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ");
    if (!$stmtDetalle) throw new Exception("Error al preparar el detalle: " . $conexion->error);

    $stmtStock = $conexion->prepare("
        UPDATE productos_galeria SET stock = stock - ? WHERE id = ? AND stock >= ?
    ");
    if (!$stmtStock) throw new Exception("Error al preparar el stock: " . $conexion->error);

    foreach ($articulos as $a) {
        $pid  = (int) $a['producto_id'];
        $cant = (int) $a['cantidad'];
        $precio = (float) $a['precio_unitario'];
        $talla = $a['talla'] ?? '';
        $color = $a['color'] ?? '';
        $material = $a['material'] ?? '';
        $posicion = $a['posicion'] ?? '';
        $diseno = $a['archivo_diseno'] ?? '';

        $stmtDetalle->bind_param("iiidsssss",
            $venta_id, $pid, $cant, $precio,
            $talla, $color, $material, $posicion, $diseno);
        $stmtDetalle->execute();

        $stmtStock->bind_param("iii", $cant, $pid, $cant);
        $stmtStock->execute();

        if ($stmtStock->affected_rows === 0) {
            throw new Exception("Stock insuficiente para: " . $a['nombre']);
        }
    }

    $stmtDetalle->close();
    $stmtStock->close();

    // Vaciar el carrito del usuario
    $stmt = $conexion->prepare("DELETE FROM carrito WHERE Id_usuario = ?");
    $stmt->bind_param("i", $usuario_id);
    $stmt->execute();
    $stmt->close();

    $conexion->commit();
    $conexion->close();

    responder([
        'status'   => 'success',
        'mensaje'  => 'Compra realizada con éxito',
        'venta_id' => $venta_id,
        'redirect' => 'usuario.php?ticket_id=' . $venta_id
    ]);

} catch (Throwable $e) {
    $conexion->rollback();
    $conexion->close();
    responder(['status' => 'error', 'mensaje' => $e->getMessage()], 500);
}
