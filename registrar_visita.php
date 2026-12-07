<?php
require "usuarios_comun.php";   

$c = conectar();
$pagina = mb_substr(trim($_GET["p"] ?? ""), 0, 100);

try {
    $c->prepare("INSERT INTO visitas (pagina) VALUES (:p)")->execute([":p" => $pagina]);
} catch (PDOException $e) {

}

http_response_code(204);
?>
