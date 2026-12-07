<?php
header("Content-Type: application/json; charset=utf-8");

$host = "localhost";
$basedatos = "astraxen";
$usuario = "root";
$contrasena = "";


$categoriasPermitidas = ["playeras", "sueteres", "pantalones", "accesorios"];

$ordenesPermitidos = [
    "id_desc"     => "id DESC",
    "id_asc"      => "id ASC",
    "precio_desc" => "precio DESC, id DESC",
    "precio_asc"  => "precio ASC, id DESC",
    "stock_asc"   => "stock ASC, id DESC",   
    "stock_desc"  => "stock DESC, id DESC"
];

try {
    $conexion = new PDO(
        "mysql:host=$host;dbname=$basedatos;charset=utf8mb4",
        $usuario,
        $contrasena
    );
    $conexion->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $q         = trim($_GET["q"] ?? "");
    $categoria = trim($_GET["categoria"] ?? "");
    $orden     = $_GET["orden"] ?? "id_desc";

    if (!isset($ordenesPermitidos[$orden])) {
        $orden = "id_desc";
    }

    if ($categoria !== "" && !in_array($categoria, $categoriasPermitidas, true)) {
        http_response_code(400);
        echo json_encode(["status" => "error", "mensaje" => "Categoría no válida."]);
        exit;
    }

    $condiciones = [];
    $parametros = [];

    if ($q !== "") {
        $condiciones[] = "(nombre LIKE :q1
                        OR categoria LIKE :q2
                        OR identificador_html LIKE :q3
                        OR CAST(id AS CHAR) = :q4)";
        $like = "%" . $q . "%";
        $parametros[":q1"] = $like;
        $parametros[":q2"] = $like;
        $parametros[":q3"] = $like;
        $parametros[":q4"] = $q;
    }

    if ($categoria !== "") {
        $condiciones[] = "categoria = :categoria";
        $parametros[":categoria"] = $categoria;
    }

    $sql = "SELECT id, nombre, precio, imagen, identificador_html, categoria, stock
            FROM productos_galeria";

    if ($condiciones) {
        $sql .= " WHERE " . implode(" AND ", $condiciones);
    }

    $sql .= " ORDER BY " . $ordenesPermitidos[$orden];

    $consulta = $conexion->prepare($sql);
    $consulta->execute($parametros);

    echo json_encode([
        "status" => "success",
        "productos" => $consulta->fetchAll(PDO::FETCH_ASSOC)
    ]);

} catch (PDOException $error) {
    http_response_code(500);
    echo json_encode([
        "status" => "error",
        "mensaje" => "No se pudieron consultar los productos."
    ]);
}
?>