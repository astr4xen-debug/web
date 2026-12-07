<?php

function descuento_por_cantidad($cantidad) {
    $cantidad = (int)$cantidad;
    if ($cantidad >= 31) return 0.10;
    if ($cantidad >= 21) return 0.05;
    if ($cantidad >= 11) return 0.02;
    return 0;
}

function precio_con_descuento($precioBase, $cantidad) {
    return round((float)$precioBase * (1 - descuento_por_cantidad($cantidad)), 2);
}