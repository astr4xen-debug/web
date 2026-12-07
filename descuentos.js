const ESCALAS_DESCUENTO = [
    { min: 31, descuento: 0.10 },
    { min: 21, descuento: 0.05 },
    { min: 11, descuento: 0.02 },
    { min: 1,  descuento: 0    }
];


function obtenerDescuento(cantidad) {
    const escala = ESCALAS_DESCUENTO.find(e => cantidad >= e.min);
    return escala ? escala.descuento : 0;
}

function calcularPrecioUnitario(precioBase, cantidad) {
    return precioBase * (1 - obtenerDescuento(cantidad));
}

function calcularSubtotal(precioBase, cantidad) {
    return calcularPrecioUnitario(precioBase, cantidad) * cantidad;
}
