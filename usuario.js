function cambiarPestana(evento, idSeccion) {
    const contenidos = document.querySelectorAll('.contenido-pestana');
    contenidos.forEach(c => c.classList.remove('activo'));

    const botones = document.querySelectorAll('.boton-pestana');
    botones.forEach(b => b.classList.remove('activo'));

    document.getElementById(idSeccion).classList.add('activo');
    evento.currentTarget.classList.add('activo');
   
    if (idSeccion === 'seccion-carrito') {
        cargarCarritoDesdeBD();  
    }
    if (idSeccion === 'seccion-compras') {
        cargarHistorialCompras();
    }
    if (idSeccion === 'seccion-tallas') {
        cargarTallasUsuario();
    }
}

let carrito = [];
window.listaComprasUsuario = [];
window.paginaActualCompras = 0;
const comprasPorPagina = 4;

document.addEventListener("DOMContentLoaded", function () {
    cargarCarritoDesdeBD();
    cargarTarifasEnvio();
    cargarHistorialCompras();
    cargarTallasUsuario();

    const selectorEnvio = document.getElementById('selectorEnvio');
    if (selectorEnvio) selectorEnvio.addEventListener('change', calcularTotales);

    const urlParams = new URLSearchParams(window.location.search);
    if (urlParams.get('ticket_id')) {
        window.history.replaceState({}, document.title, "usuario.php");
    }
});


async function cargarCarritoDesdeBD() {
    try {
        const respuesta = await fetch('carrito_api.php?accion=listar');
        const resultado = await respuesta.json();

        if (resultado.exito) {
            carrito = resultado.articulos;
            renderizarCarrito();
        } else {
            carrito = [];
            renderizarCarrito();
        }
    } catch (error) {
        console.error("Error al cargar el carrito:", error);
        carrito = [];
        renderizarCarrito();
    }
}

async function cargarTarifasEnvio() {
    const selector = document.getElementById('selectorEnvio');
    if (!selector) return;
    try {
        const r = await fetch('tarifas_envio.php');
        const d = await r.json();
        if (!r.ok || !d.tarifas || !d.tarifas.length) return;
        selector.innerHTML = '<option value="0">Selecciona estado destino...</option>';
        d.tarifas.forEach(t => {
            const o = document.createElement('option');
            o.value = t.costo;
            o.textContent = `${t.nombre} ($${Number(t.costo).toFixed(2)})`;
            selector.appendChild(o);
        });
        calcularTotales();
    } catch (e) { }
}

function renderizarCarrito() {
    const contenedor = document.getElementById('lista-productos-carrito');
    const badgeNav = document.getElementById('contador-carrito-nav');
    const botonComprar = document.getElementById('botonComprar');

    if (!contenedor) return;

    contenedor.innerHTML = "";

    if (carrito.length === 0) {
        contenedor.innerHTML = `<p class="texto-vacio" style="padding: 20px 0; text-align: center;">No hay nada en el carrito.</p>`;
        if (badgeNav) badgeNav.textContent = "0";
        if (document.getElementById('valor-subtotal')) document.getElementById('valor-subtotal').textContent = "$0.00 MXN";
        if (document.getElementById('valor-total')) document.getElementById('valor-total').textContent = "$0.00 MXN";
        if (botonComprar) {
            botonComprar.disabled = true;
            botonComprar.style.opacity = "0.5";
            botonComprar.style.cursor = "not-allowed";
        }
        return;
    }

    if (badgeNav) badgeNav.textContent = carrito.length;

    carrito.forEach((prod) => {
        const itemDiv = document.createElement('div');
        itemDiv.className = "item-carrito";
        itemDiv.style.cssText = "display: flex; gap: 15px; align-items: center; margin-bottom: 20px; border-bottom: 1px solid #eee; padding-bottom: 15px;";

        const nombreDiseno = (prod.archivoDiseño && prod.archivoDiseño.trim() !== "" && prod.archivoDiseño !== "Sin diseño adjunto")
            ? prod.archivoDiseño.split('/').pop()
            : "Ninguno / Predeterminado";

        itemDiv.innerHTML = `
            <img src="${prod.imagen || 'imagenes/overside-plaeyera.webp'}" alt="${prod.nombre}" style="width: 80px; height: 80px; object-fit: contain; background: #f9f9f9; border-radius: 8px; padding: 5px;">
            <div style="flex-grow: 1;">
                <h4 style="margin: 0 0 5px 0;">${prod.nombre}</h4>
                <p style="margin: 2px 0; font-size: 13px; color: #555;">Talla: <strong>${prod.talla || 'N/A'}</strong> | Color: <strong>${prod.color || 'N/A'}</strong></p>
                <p style="margin: 2px 0; font-size: 13px; color: #555;">Material: ${prod.material || 'N/A'} | Posición: ${prod.posicion || 'N/A'}</p>
                <p style="margin: 2px 0; font-size: 13px; color: #555;">Diseño: <strong>${nombreDiseno}</strong></p>
                <p style="margin: 2px 0; font-size: 13px; color: #555;">
                    Piezas:
                    <input type="number" class="input-cantidad" data-id="${prod.id}" value="${prod.cantidad}"
                           min="1" max="100" style="width: 60px; padding: 2px 4px; font-size: 13px;">
                    | C/U: $${prod.precioUnitario.toFixed(2)}${prod.descuento > 0 ? ` <b style="color:#2e7d32;">(-${Math.round(prod.descuento * 100)}%)</b> <s style="color:#999;">$${prod.precioBase.toFixed(2)}</s>` : ''}
                </p>
            </div>
            <div style="text-align: right;">
                <p style="font-weight: bold; font-size: 16px; margin: 0 0 10px 0;">$${prod.precioTotal.toFixed(2)} MXN</p>
                <button class="boton-eliminar-carrito" data-id="${prod.id}" style="background: #ff4d4d; color: white; border: none; padding: 5px 10px; border-radius: 4px; cursor: pointer; font-size: 12px;">Eliminar</button>
            </div>
        `;
        contenedor.appendChild(itemDiv);
    });

    document.querySelectorAll('.boton-eliminar-carrito').forEach(function (boton) {
        boton.addEventListener('click', function () {
            eliminarDelCarrito(parseInt(this.dataset.id, 10));
        });
    });

    document.querySelectorAll('.input-cantidad').forEach(function (input) {
        input.addEventListener('change', function () {
            actualizarCantidad(parseInt(this.dataset.id, 10), parseInt(this.value, 10));
        });
    });

    if (botonComprar) {
        botonComprar.disabled = false;
        botonComprar.style.opacity = "1";
        botonComprar.style.cursor = "pointer";
    }

    calcularTotales();
}

function confirmarAccion(mensaje, opciones = {}) {
    const modal = document.getElementById('modal-confirmacion');
    if (!modal) return Promise.resolve(window.confirm(mensaje)); // respaldo

    const titulo   = document.getElementById('confirmacion-titulo');
    const texto    = document.getElementById('confirmacion-mensaje');
    const icono    = document.getElementById('confirmacion-icono');
    const btnAcept = document.getElementById('confirmacion-aceptar');
    const btnCanc  = document.getElementById('confirmacion-cancelar');

    titulo.textContent = opciones.titulo || 'Confirmar acción';
    texto.textContent  = mensaje;
    btnAcept.textContent = opciones.textoAceptar || 'Aceptar';
    btnCanc.textContent  = opciones.textoCancelar || 'Cancelar';

    const esPeligroso = opciones.tipo !== 'neutro';
    btnAcept.classList.toggle('es-neutro', !esPeligroso);
    icono.textContent = esPeligroso ? '!' : '?';
    icono.style.background = esPeligroso ? '#3a2b2b' : '#22302a';
    icono.style.color      = esPeligroso ? '#ff6b6b' : '#66d19e';

    return new Promise(resolve => {
        function cerrar(resultado) {
            btnAcept.removeEventListener('click', alAceptar);
            btnCanc.removeEventListener('click', alCancelar);
            modal.removeEventListener('cancel', alCancelar);
            modal.close();
            resolve(resultado);
        }
        function alAceptar()  { cerrar(true); }
        function alCancelar() { cerrar(false); }

        btnAcept.addEventListener('click', alAceptar);
        btnCanc.addEventListener('click', alCancelar);
        modal.addEventListener('cancel', alCancelar); // tecla Esc
        modal.showModal();
    });
}


async function eliminarDelCarrito(idArticulo) {
    const articulo = carrito.find(p => p.id === idArticulo);
    const nombre = articulo ? articulo.nombre : 'este artículo';

    const confirmado = await confirmarAccion(
        `Se quitará "${nombre}" de tu carrito. Esta acción no se puede deshacer.`,
        {
            titulo: 'Eliminar artículo',
            textoAceptar: 'Sí, eliminar',
            textoCancelar: 'Mejor no',
            tipo: 'peligro'
        }
    );
    if (!confirmado) return;

    const datos = new FormData();
    datos.append('accion', 'eliminar');
    datos.append('id', idArticulo);

    try {
        const respuesta = await fetch('carrito_api.php', { method: 'POST', body: datos });
        const resultado = await respuesta.json();

        if (resultado.exito) {
            await cargarCarritoDesdeBD();
            mostrarAlertaFlotante("Artículo eliminado del carrito", "success");
        } else {
            mostrarAlertaFlotante(resultado.mensaje || "No se pudo eliminar el artículo.", "error");
        }
    } catch (error) {
        console.error("Error de red:", error);
        mostrarAlertaFlotante("Error de conexión al eliminar el artículo.", "error");
    }
}

async function actualizarCantidad(idArticulo, cantidad) {
    if (isNaN(cantidad) || cantidad < 1) cantidad = 1;
    if (cantidad > 100) cantidad = 100;

    const datos = new FormData();
    datos.append('accion', 'actualizar_cantidad');
    datos.append('id', idArticulo);
    datos.append('cantidad', cantidad);

    try {
        const respuesta = await fetch('carrito_api.php', { method: 'POST', body: datos });
        const resultado = await respuesta.json();

        if (resultado.exito) {
            await cargarCarritoDesdeBD();
        } else {
            mostrarAlertaFlotante(resultado.mensaje || "No se pudo actualizar la cantidad.", "error");
            await cargarCarritoDesdeBD();
        }
    } catch (error) {
        console.error("Error de red:", error);
        mostrarAlertaFlotante("Error de conexión al actualizar la cantidad.", "error");
    }
}

function calcularTotales() {
    let subtotal = carrito.reduce((acc, prod) => acc + (prod.precioTotal || 0), 0);

    const selectorEnvio = document.getElementById('selectorEnvio');
    const costoEnvio = selectorEnvio ? parseFloat(selectorEnvio.value) || 0 : 0;
    const total = subtotal + costoEnvio;

    if (document.getElementById('valor-subtotal')) {
        document.getElementById('valor-subtotal').textContent = '$' + subtotal.toLocaleString('es-MX', { minimumFractionDigits: 2 }) + ' MXN';
    }
    if (document.getElementById('valor-total')) {
        document.getElementById('valor-total').textContent = '$' + total.toLocaleString('es-MX', { minimumFractionDigits: 2 }) + ' MXN';
    }
}

function abrirModalPago() {
    const modal = document.getElementById('pagar');
    if (modal) {
        modal.showModal();
        validarFormularioPago();
    }
}

function cerrarModalPago() {
    const modal = document.getElementById('pagar');
    if (modal) modal.close();
}

function validarFormularioPago() {
    const camposRequeridos = ['num_tarjeta', 'fecha_caducidad', 'cvc', 'calle', 'cp', 'telefono', 'estado'];
    let todoCompleto = true;

    camposRequeridos.forEach(id => {
        const input = document.getElementById(id);
        if (!input || input.value.trim() === "") todoCompleto = false;
    });

    const selectorEnvio = document.getElementById('selectorEnvio');
    if (!selectorEnvio || parseFloat(selectorEnvio.value) <= 0) todoCompleto = false;

    const btnPagarAhora = document.getElementById('btn-pagar-ahora');
    if (btnPagarAhora) {
        btnPagarAhora.disabled = !todoCompleto;
        btnPagarAhora.style.opacity = todoCompleto ? "1" : "0.5";
        btnPagarAhora.style.cursor = todoCompleto ? "pointer" : "not-allowed";
    }
}

function prepararEnvioFormulario() {
    const selectorEnvio = document.getElementById('selectorEnvio');
    const costoEnvio = selectorEnvio ? parseFloat(selectorEnvio.value) || 0 : 0;

    const inputCosto = document.getElementById('input-costo-envio');
    if (inputCosto) inputCosto.value = costoEnvio;

    const inputCarrito = document.getElementById('input-carrito-json');
    if (inputCarrito) inputCarrito.value = "";
}

document.addEventListener("DOMContentLoaded", function () {
    const formularioPago = document.getElementById("formulario-pago");

    if (formularioPago) {
        formularioPago.addEventListener("submit", async function (e) {
            e.preventDefault();

            const formData = new FormData(formularioPago);

            try {
                const respuesta = await fetch("procesar_venta.php", {
                    method: "POST",
                    body: formData
                });

                const resultado = await respuesta.json();

                if (resultado.status === "success") {
                    carrito = [];
                    renderizarCarrito();
                    window.location.href = resultado.redirect;
                } else {
                    mostrarAlertaFlotante(resultado.mensaje, "error");
                }
            } catch (error) {
                console.error(error);
                mostrarAlertaFlotante("Ocurrió un error al procesar la solicitud con el servidor.", "error");
            }
        });
    }
});


async function cargarTallasUsuario() {
    const contenedor = document.getElementById('contenedor-tarjetas-tallas');
    if (!contenedor) return;

    try {
        const respuesta = await fetch('obtener_tallas.php');
        const resultado = await respuesta.json();

        const categorias = [
            { id: 'playeras', titulo: 'Playera' },
            { id: 'sueteres', titulo: 'Sudadera' },
            { id: 'pantalones', titulo: 'Pantalón' }
        ];

        let htmlTarjetas = '';

        categorias.forEach(cat => {
            const datos = resultado.tallas ? resultado.tallas[cat.id] : null;

            if (datos) {
                htmlTarjetas += `
                    <div style="border: 1px solid #ddd; border-radius: 6px; padding: 10px; background: #fafafa; text-align: center; font-size: 12px;">
                        <strong style="display: block; margin-bottom: 4px; font-size: 13px; color: #111;">${cat.titulo}</strong>
                        <span style="font-size: 20px; font-weight: bold; color: #2e7d32;">${datos.talla}</span><br>
                        <span style="color: #666; font-size: 11px;">(${datos.sexo})</span><br>
                        <a href="tallas.html" class="boton-oscuro" style="display: inline-block; margin-top: 6px; padding: 4px 8px; font-size: 10px; text-decoration: none; border-radius: 3px;">Actualizar</a>
                    </div>
                `;
            } else {
                htmlTarjetas += `
                    <div style="border: 1px dashed #ccc; border-radius: 6px; padding: 10px; background: #fff; text-align: center; font-size: 12px;">
                        <strong style="display: block; margin-bottom: 6px; font-size: 13px; color: #555;">${cat.titulo}</strong>
                        <span style="color: #777; font-size: 11px; display: block; margin-bottom: 8px;">Sin calcular</span>
                        <a href="tallas.html" class="boton-oscuro" style="display: inline-block; padding: 4px 8px; font-size: 10px; text-decoration: none; border-radius: 3px;">Calcular</a>
                    </div>
                `;
            }
        });

        contenedor.innerHTML = htmlTarjetas;
    } catch (error) {
        console.error("Error al cargar las tallas:", error);
        contenedor.innerHTML = '<p style="font-size: 12px; color: #777;">No se pudieron cargar las tallas.</p>';
    }
}

async function cargarHistorialCompras() {
    const contenedor = document.getElementById('lista-historial-compras');
    if (!contenedor) return;

    try {
        const respuesta = await fetch('obtener_compras.php', { credentials: 'same-origin' });
        const texto = await respuesta.text();

        let resultado;
        try {
            resultado = JSON.parse(texto);
        } catch (e) {
            console.error("Respuesta no válida de obtener_compras.php:", texto);
            contenedor.innerHTML = '<p class="texto-vacio">El servidor devolvió una respuesta no válida. Revisa la consola.</p>';
            return;
        }

        if (!resultado.exito) {
            console.error("obtener_compras.php:", resultado.mensaje);
            contenedor.innerHTML = `<p class="texto-vacio">No se pudo cargar el historial: ${resultado.mensaje || 'error desconocido'}</p>`;
            return;
        }

        if (!resultado.compras || resultado.compras.length === 0) {
            contenedor.innerHTML = '<p class="texto-vacio">Aún no has realizado ninguna compra en AstraXen.</p>';
            return;
        }

        window.listaComprasUsuario = resultado.compras;
        window.paginaActualCompras = 0;

        crearControlesFiltroHistorial();
        renderizarPaginaCompras();

    } catch (error) {
        console.error("Error de red al cargar el historial:", error);
        contenedor.innerHTML = '<p class="texto-vacio">Error de conexión al cargar las compras recientes.</p>';
    }
}


function crearControlesFiltroHistorial() {
    const seccionPadre = document.querySelector('#seccion-compras .seccion-informacion');
    if (!seccionPadre || document.getElementById('contenedor-filtros-compras')) return;

    const divFiltros = document.createElement('div');
    divFiltros.id = 'contenedor-filtros-compras';
    divFiltros.style.cssText = "display: flex; gap: 15px; align-items: center; margin-bottom: 20px; flex-wrap: wrap; font-size: 13px;";

    divFiltros.innerHTML = `
        <div>
            <label for="filtro-mes" style="margin-right: 5px; color: #555;">Mes:</label>
            <select id="filtro-mes" onchange="aplicarFiltrosYOrden()" style="padding: 6px; border: 1px solid #ccc; border-radius: 3px; font-size: 13px;">
                <option value="todos">Todos</option>
            </select>
        </div>
        <div>
            <label for="filtro-precio" style="margin-right: 5px; color: #555;">Precio:</label>
            <select id="filtro-precio" onchange="aplicarFiltrosYOrden()" style="padding: 6px; border: 1px solid #ccc; border-radius: 3px; font-size: 13px;">
                <option value="ninguno">Por defecto</option>
                <option value="mayor">Mayor a menor</option>
                <option value="menor">Menor a mayor</option>
            </select>
        </div>
        <div style="margin-left: auto; display: flex; align-items: center; gap: 10px;">
            <button type="button" onclick="cambiarPaginaHistorial(-1)" class="boton-oscuro" style="padding: 5px 10px; font-size: 12px; cursor: pointer;">&lt;</button>
            <span id="indicador-paginacion-compras" style="font-size: 13px; font-weight: 500;">1 / 1</span>
            <button type="button" onclick="cambiarPaginaHistorial(1)" class="boton-oscuro" style="padding: 5px 10px; font-size: 12px; cursor: pointer;">&gt;</button>
        </div>
    `;

    const h2Seccion = seccionPadre.querySelector('h2');
    if (h2Seccion) h2Seccion.after(divFiltros);

    poblarOpcionesMeses();
}

function poblarOpcionesMeses() {
    const selectMes = document.getElementById('filtro-mes');
    if (!selectMes) return;

    const mesesSet = new Set();
    window.listaComprasUsuario.forEach(c => {
        if (c.fecha) mesesSet.add(c.fecha.substring(0, 7));
    });

    selectMes.innerHTML = '<option value="todos">Todos los meses</option>';

    Array.from(mesesSet).sort().reverse().forEach(mesStr => {
        const [anio, mes] = mesStr.split('-');
        const fechaObj = new Date(anio, mes - 1, 1);
        const nombreMes = fechaObj.toLocaleString('es-ES', { month: 'long', year: 'numeric' });

        const option = document.createElement('option');
        option.value = mesStr;
        option.textContent = nombreMes.charAt(0).toUpperCase() + nombreMes.slice(1);
        selectMes.appendChild(option);
    });
}

function obtenerComprasFiltradasYOrdenadas() {
    let compras = [...window.listaComprasUsuario];
    const filtroMes = document.getElementById('filtro-mes')?.value || 'todos';
    const filtroPrecio = document.getElementById('filtro-precio')?.value || 'ninguno';

    if (filtroMes !== 'todos') {
        compras = compras.filter(c => c.fecha && c.fecha.startsWith(filtroMes));
    }

    compras.sort((a, b) => {
        if (filtroPrecio === 'mayor') return parseFloat(b.monto) - parseFloat(a.monto);
        if (filtroPrecio === 'menor') return parseFloat(a.monto) - parseFloat(b.monto);
        return new Date(b.fecha) - new Date(a.fecha) || b.id - a.id;
    });

    return compras;
}

function aplicarFiltrosYOrden() {
    window.paginaActualCompras = 0;
    renderizarPaginaCompras();
}

function cambiarPaginaHistorial(direccion) {
    const comprasFiltradas = obtenerComprasFiltradasYOrdenadas();
    const totalPaginas = Math.ceil(comprasFiltradas.length / comprasPorPagina) || 1;

    window.paginaActualCompras += direccion;
    if (window.paginaActualCompras < 0) window.paginaActualCompras = 0;
    if (window.paginaActualCompras >= totalPaginas) window.paginaActualCompras = totalPaginas - 1;

    renderizarPaginaCompras();
}

function renderizarPaginaCompras() {
    const contenedor = document.getElementById('lista-historial-compras');
    if (!contenedor) return;

    const comprasFiltradas = obtenerComprasFiltradasYOrdenadas();
    const totalPaginas = Math.ceil(comprasFiltradas.length / comprasPorPagina) || 1;

    if (comprasFiltradas.length === 0) {
        contenedor.innerHTML = '<p class="texto-vacio">No hay compras que coincidan con el filtro seleccionado.</p>';
        const indicador = document.getElementById('indicador-paginacion-compras');
        if (indicador) indicador.textContent = `0 / 0`;
        return;
    }

    const inicio = window.paginaActualCompras * comprasPorPagina;
    const comprasPagina = comprasFiltradas.slice(inicio, inicio + comprasPorPagina);

    let htmlGrid = '<div style="display: grid; grid-template-columns: repeat(2, 1fr); gap: 15px;">';

    comprasPagina.forEach((compra) => {
        const indexReal = window.listaComprasUsuario.findIndex(c => c.id === compra.id);

        let miniaturasHTML = '';
        compra.especificaciones_pedido.forEach(p => {
            miniaturasHTML += `
                <div style="background: #fff; border: 1px solid #eee; padding: 4px; border-radius: 4px; text-align: center; min-width: 50px;">
                    <img src="${p.imagen}" style="width: 35px; height: 35px; object-fit: contain;"><br>
                    <span style="font-size: 9px; font-weight: bold; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: block; max-width: 50px;">${p.nombre}</span>
                </div>
            `;
        });

        htmlGrid += `
            <div style="border: 1px solid #ddd; border-radius: 6px; padding: 12px; background: #fafafa; display: flex; flex-direction: column; justify-content: space-between;">
                <div>
                    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #eee; padding-bottom: 6px; margin-bottom: 8px;">
                        <div>
                            <h4 style="margin: 0; font-size: 14px;">Pedido #${compra.id}</h4>
                            <span style="font-size: 11px; color: #666;">${compra.fecha}</span>
                        </div>
                        <div>
                            <button type="button" onclick="abrirTicketPorIndice(${indexReal})" class="boton-oscuro" style="padding: 4px 8px; font-size: 11px; cursor: pointer; border-radius: 3px;">Ticket</button>
                        </div>
                    </div>
                    <div style="font-size: 12px; color: #444; margin-bottom: 8px; line-height: 1.4;">
                        <strong>Estado:</strong> ${etiquetaEstatus(compra.estatus)}<br>
                        <strong>Total:</strong> $${parseFloat(compra.monto).toFixed(2)} MXN<br>
                        <span style="color: #666; font-size: 11px;">Destino: ${compra.direccion_envio}</span>
                    </div>
                </div>
                <div style="display: flex; gap: 8px; overflow-x: auto; padding-top: 4px;">
                    ${miniaturasHTML}
                </div>
            </div>
        `;
    });

    htmlGrid += '</div>';
    contenedor.innerHTML = htmlGrid;

    const indicador = document.getElementById('indicador-paginacion-compras');
    if (indicador) indicador.textContent = `${window.paginaActualCompras + 1} / ${totalPaginas}`;
}

function abrirTicketPorIndice(index) {
    const compraObj = window.listaComprasUsuario[index];
    if (compraObj) abrirTicket(compraObj);
    else alert("No se encontró la información de este ticket.");
}

/* ================= TICKET =================
   En usuario.js, BORRA las funciones abrirTicket() y cerrarTicket()
   y pega en su lugar todo este archivo. */

let ticketActual = null;

function esc(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, c =>
        ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function folioCompra(id) {
    return 'AX-' + String(id).padStart(6, '0');
}

function fechaLarga(f) {
    const d = new Date(String(f).replace(' ', 'T'));
    return isNaN(d) ? f : d.toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' });
}

function dineroTicket(n) {
    return '$' + Number(n).toLocaleString('es-MX', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' MXN';
}

function nombreEstatus(estatus) {
    const k = String(estatus || 'pendiente').trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_');
    return { pendiente: 'Pendiente', pagado: 'Pagado', en_proceso: 'En proceso', enviado: 'Enviado',
             entregado: 'Entregado', cancelado: 'Cancelado' }[k] || estatus;
}

// Devuelve la ruta del diseño si el cliente subió uno; null si no hay
function rutaDisenoTicket(valor) {
    const r = String(valor ?? '').trim();
    const sin = ['', 'sin diseño adjunto', 'ninguno', 'n/a', 'ninguno / predeterminado'];
    if (sin.includes(r.toLowerCase())) return null;
    if (r.startsWith('/') || r.includes('..') || !/^[\w\-./ ()%áéíóúñÁÉÍÓÚÑ]+$/.test(r)) return null;
    return r;
}

/* ---------- Ticket en pantalla ---------- */
function abrirTicket(compraObj) {
    const modal = document.getElementById('modal-ticket');
    const contenedor = document.getElementById('contenido-ticket-dinamico');

    if (!modal || !contenedor) {
        alert("Error: Falta el elemento <dialog id='modal-ticket'> en el HTML.");
        return;
    }

    ticketActual = compraObj;

    let htmlProductos = '';

    compraObj.especificaciones_pedido.forEach(p => {
        const ruta = rutaDisenoTicket(p.archivoDiseño);

        const bloqueDiseno = ruta
            ? `<div style="margin-top: 8px; display: flex; align-items: center; gap: 8px;">
                   <a href="${esc(encodeURI(ruta))}" target="_blank" rel="noopener" title="Abrir diseño en tamaño completo">
                       <img src="${esc(encodeURI(ruta))}" alt="Diseño" onerror="this.style.display='none'"
                            style="width: 64px; height: 64px; object-fit: contain; background: #fff; border: 1px solid #ddd; border-radius: 4px; display: block;">
                   </a>
                   <span style="color: #666;">Diseño: ${esc(ruta.split('/').pop())}</span>
               </div>`
            : `<div style="margin-top: 6px; color: #888; font-style: italic;">Sin diseño personalizado</div>`;

        htmlProductos += `
            <div style="display: flex; gap: 10px; align-items: flex-start; border-bottom: 1px dashed #eee; padding: 10px 0;">
                <img src="${esc(p.imagen)}" onerror="this.style.display='none'" style="width: 50px; height: 50px; object-fit: contain; background: #f9f9f9; border-radius: 4px;">
                <div style="flex-grow: 1; font-size: 12px;">
                    <strong style="display: block; font-size: 13px;">${esc(p.nombre)}</strong>
                    <span style="color: #666;">Talla: ${esc(p.talla || 'N/A')} | Color: ${esc(p.color || 'N/A')}</span><br>
                    <span style="color: #666;">Material: ${esc(p.material || 'N/A')} | Posición: ${esc(p.posicion || 'N/A')}</span>
                    ${bloqueDiseno}
                </div>
                <div style="text-align: right; font-size: 12px;">
                    <span style="display: block; color: #666;">${p.piezas} x $${p.precioUnitario.toFixed(2)}</span>
                    <strong>$${p.precioTotal.toFixed(2)}</strong>
                </div>
            </div>
        `;
    });

    const envio = parseFloat(compraObj.costo_envio || 0);
    const subtotal = parseFloat(compraObj.monto) - envio;

    contenedor.innerHTML = `
        <div style="text-align: center; border-bottom: 2px solid #111; padding-bottom: 10px; margin-bottom: 15px;">
            <h3 style="margin: 0; font-size: 18px; letter-spacing: 1px;">ASTRAXEN</h3>
            <p style="margin: 4px 0 0 0; font-size: 12px; color: #666;">Ticket de compra ${folioCompra(compraObj.id)}</p>
            <p style="margin: 2px 0 0 0; font-size: 11px; color: #888;">${esc(fechaLarga(compraObj.fecha))}</p>
        </div>
        ${htmlProductos}
        <div style="margin-top: 15px; font-size: 13px;">
            <div style="display: flex; justify-content: space-between; padding: 3px 0;">
                <span>Subtotal:</span><span>$${subtotal.toFixed(2)} MXN</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 3px 0;">
                <span>Envío:</span><span>$${envio.toFixed(2)} MXN</span>
            </div>
            <div style="display: flex; justify-content: space-between; padding: 8px 0; border-top: 1px solid #111; margin-top: 6px; font-weight: bold; font-size: 15px;">
                <span>Total:</span><span>$${parseFloat(compraObj.monto).toFixed(2)} MXN</span>
            </div>
        </div>
        <div style="margin-top: 12px; font-size: 11px; color: #666; line-height: 1.5; border-top: 1px dashed #ccc; padding-top: 10px;">
            <strong>Envío a:</strong> ${esc(compraObj.direccion_envio)}<br>
            <strong>Estado del pedido:</strong> ${etiquetaEstatus(compraObj.estatus)}
        </div>
        <div style="text-align: center; margin-top: 15px; font-size: 11px; color: #888;">
            Gracias por tu compra en AstraXen.
        </div>
    `;

    modal.showModal();
}

function cerrarTicket() {
    const modal = document.getElementById('modal-ticket');
    if (modal && modal.open) modal.close();
}

// Por si algún botón todavía llama al nombre anterior
function cerrarModalTicket() {
    cerrarTicket();
}

// Clic fuera de la ventana = cerrar
document.addEventListener('DOMContentLoaded', function () {
    const modal = document.getElementById('modal-ticket');
    if (!modal) return;
    modal.addEventListener('click', function (e) {
        const r = modal.getBoundingClientRect();
        const fuera = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
        if (fuera) modal.close();
    });
});

/* ---------- Ticket formal para imprimir / guardar como PDF ---------- */
function imprimirTicket() {
    const c = ticketActual;
    if (!c) return;

    const folio = folioCompra(c.id);
    const cliente = (document.getElementById('cuenta-nombre')?.textContent || '').trim();
    const correo = (document.getElementById('cuenta-correo')?.textContent || '').trim();
    const envio = parseFloat(c.costo_envio || 0);
    const total = parseFloat(c.monto);
    const subtotal = total - envio;
    const piezas = c.especificaciones_pedido.reduce((s, p) => s + p.piezas, 0);

    const filas = c.especificaciones_pedido.map((p, i) => {
        const ruta = rutaDisenoTicket(p.archivoDiseño);
        const celdaDiseno = ruta
            ? `<img class="mini" src="${esc(encodeURI(ruta))}" alt="" onerror="this.style.display='none'">
               <div class="suave">${esc(ruta.split('/').pop())}</div>`
            : `<span class="suave">Sin diseño</span>`;

        return `<tr>
            <td class="c">${i + 1}</td>
            <td><div class="prod"><img class="mini" src="${esc(p.imagen)}" alt="" onerror="this.style.display='none'"><strong>${esc(p.nombre)}</strong></div></td>
            <td class="espec">Talla: ${esc(p.talla || 'N/A')}<br>Color: ${esc(p.color || 'N/A')}<br>Material: ${esc(p.material || 'N/A')}<br>Posición: ${esc(p.posicion || 'N/A')}</td>
            <td class="c">${celdaDiseno}</td>
            <td class="c">${p.piezas}</td>
            <td class="r">${dineroTicket(p.precioUnitario)}</td>
            <td class="r">${dineroTicket(p.precioTotal)}</td>
        </tr>`;
    }).join('');

    const html = `<!DOCTYPE html>
<html lang="es"><head><meta charset="UTF-8"><title>Ticket ${folio}</title>
<style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; }
    body { font-family: Arial, Helvetica, sans-serif; color: #111; font-size: 11.5px; margin: 0;
           -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .cab { display: flex; justify-content: space-between; align-items: flex-start;
           border-bottom: 3px solid #111; padding-bottom: 12px; margin-bottom: 16px; }
    .marca { font-size: 26px; font-weight: bold; letter-spacing: 4px; }
    .sub { font-size: 10px; color: #555; margin-top: 4px; letter-spacing: 1px; text-transform: uppercase; }
    .meta { text-align: right; line-height: 1.7; }
    .meta b { font-size: 15px; }
    .cajas { display: flex; gap: 14px; margin-bottom: 18px; }
    .caja { flex: 1; border: 1px solid #bbb; border-radius: 4px; padding: 10px 12px; line-height: 1.6; }
    .caja h4 { margin: 0 0 6px; font-size: 10px; letter-spacing: 1px; text-transform: uppercase; color: #555; }
    table { width: 100%; border-collapse: collapse; }
    th { background: #111; color: #fff; font-size: 10px; text-transform: uppercase; letter-spacing: .5px;
         padding: 8px 6px; text-align: left; }
    td { padding: 8px 6px; border-bottom: 1px solid #ddd; vertical-align: top; }
    tr { page-break-inside: avoid; }
    .c { text-align: center; } .r { text-align: right; white-space: nowrap; }
    .mini { width: 44px; height: 44px; object-fit: contain; border: 1px solid #ddd; background: #fff; }
    .prod { display: flex; gap: 8px; align-items: center; }
    .suave { color: #777; font-size: 9.5px; }
    .espec { color: #444; font-size: 10.5px; line-height: 1.5; }
    .totales { width: 290px; margin: 16px 0 0 auto; }
    .totales td { border: none; padding: 4px 6px; }
    .totales .total td { border-top: 2px solid #111; font-size: 14px; font-weight: bold; padding-top: 8px; }
    .pie { margin-top: 30px; border-top: 1px solid #bbb; padding-top: 10px; font-size: 10px;
           color: #666; text-align: center; line-height: 1.6; }
</style></head><body>
    <div class="cab">
        <div><div class="marca">ASTRAXEN</div><div class="sub">Comprobante de compra</div></div>
        <div class="meta">
            Folio: <b>${folio}</b><br>
            Fecha: ${esc(fechaLarga(c.fecha))}<br>
            Estado: <strong>${esc(nombreEstatus(c.estatus))}</strong>
        </div>
    </div>

    <div class="cajas">
        <div class="caja"><h4>Cliente</h4>${esc(cliente || '—')}<br>${esc(correo)}</div>
        <div class="caja"><h4>Dirección de envío</h4>${esc(c.direccion_envio)}</div>
    </div>

    <table>
        <thead><tr>
            <th class="c" style="width:4%">#</th><th style="width:25%">Producto</th><th style="width:21%">Especificaciones</th>
            <th class="c" style="width:16%">Diseño</th><th class="c" style="width:7%">Cant.</th>
            <th class="r" style="width:13%">P. unitario</th><th class="r" style="width:14%">Importe</th>
        </tr></thead>
        <tbody>${filas}</tbody>
    </table>

    <table class="totales">
        <tr><td>Piezas</td><td class="r">${piezas}</td></tr>
        <tr><td>Subtotal</td><td class="r">${dineroTicket(subtotal)}</td></tr>
        <tr><td>Envío</td><td class="r">${dineroTicket(envio)}</td></tr>
        <tr class="total"><td>Total</td><td class="r">${dineroTicket(total)}</td></tr>
    </table>

    <div class="pie">
        Este documento es un comprobante de compra de AstraXen. Conserva el folio ${folio} para cualquier aclaración.<br>
        Generado el ${esc(new Date().toLocaleString('es-MX', { dateStyle: 'long', timeStyle: 'short' }))} · Gracias por tu compra.
    </div>
</body></html>`;

  
    const marco = document.createElement('iframe');
    marco.style.cssText = 'position: fixed; right: 0; bottom: 0; width: 0; height: 0; border: 0;';
    marco.srcdoc = html;
    marco.onload = async function () {
        const w = marco.contentWindow;
        await Promise.all(Array.from(w.document.images).map(img =>
            img.complete ? null : new Promise(r => { img.onload = img.onerror = r; })));
        w.focus();
        w.print();
        setTimeout(() => marco.remove(), 60000);
    };
    document.body.appendChild(marco);
}

function mostrarAlertaFlotante(mensaje, tipo = "info") {
    const iconos = { success: "✓", error: "✕", info: "i" };
    const colores = {
        success: { fondo: "#1f2e22", borde: "#2f7d4f", acento: "#66d19e" },
        error:   { fondo: "#2e1f1f", borde: "#8a3232", acento: "#ff6b6b" },
        info:    { fondo: "#1f2733", borde: "#2f5d8a", acento: "#6bb6ff" }
    };
    const c = colores[tipo] || colores.info;

    let contenedor = document.getElementById('contenedor-alertas');
    if (!contenedor) {
        contenedor = document.createElement('div');
        contenedor.id = 'contenedor-alertas';
        contenedor.style.cssText = "position: fixed; top: 20px; right: 20px; z-index: 9999; display: flex; flex-direction: column; gap: 10px;";
        document.body.appendChild(contenedor);
    }

    const alerta = document.createElement('div');
    alerta.style.cssText = `
        display: flex; align-items: center; gap: 10px;
        min-width: 260px; max-width: 360px;
        padding: 12px 16px;
        background: ${c.fondo};
        border: 1px solid ${c.borde};
        border-left: 4px solid ${c.acento};
        border-radius: 10px;
        color: #f2f2f2; font-size: 13px; line-height: 1.4;
        box-shadow: 0 10px 28px rgba(0,0,0,0.35);
        opacity: 0; transform: translateX(20px);
        transition: opacity 0.25s, transform 0.25s;
    `;
    alerta.innerHTML = `
        <span style="flex:0 0 22px; width:22px; height:22px; border-radius:50%; display:grid; place-items:center;
                     background:${c.acento}; color:#111; font-weight:700; font-size:12px;">${iconos[tipo] || "i"}</span>
        <span style="flex:1;">${mensaje}</span>
    `;

    contenedor.appendChild(alerta);
    requestAnimationFrame(() => {
        alerta.style.opacity = "1";
        alerta.style.transform = "translateX(0)";
    });

    setTimeout(() => {
        alerta.style.opacity = "0";
        alerta.style.transform = "translateX(20px)";
        setTimeout(() => alerta.remove(), 300);
    }, 3200);
}

function etiquetaEstatus(estatus) {
    const k = String(estatus || 'pendiente').trim().toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '_');
    const e = {
        pendiente:  ['Pendiente',  '#fff4d6', '#8a6100'],
        pagado:     ['Pagado',     '#dcf5e6', '#1d7a45'],
        en_proceso: ['En proceso', '#e8f0f8', '#1f5f99'],
        enviado:    ['Enviado',    '#e2ecff', '#2b4fa8'],
        entregado:  ['Entregado',  '#dcf5e6', '#1d7a45'],
        cancelado:  ['Cancelado',  '#fbe0e0', '#a52a2a']
    }[k] || [estatus, '#eee', '#555'];
    return `<span style="display:inline-block;padding:2px 9px;border-radius:999px;font-size:11px;font-weight:bold;background:${e[1]};color:${e[2]};">${e[0]}</span>`;
}

document.addEventListener("DOMContentLoaded", function () {
    const numTarjeta = document.getElementById('num_tarjeta');
    if (numTarjeta) {
        numTarjeta.addEventListener('input', function () {
            this.value = this.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
            validarFormularioPago();
        });
    }

    const fechaCad = document.getElementById('fecha_caducidad');
    if (fechaCad) {
        fechaCad.addEventListener('input', function () {
            let v = this.value.replace(/\D/g, '').slice(0, 4);
            this.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v;
            validarFormularioPago();
        });
    }

    const cvc = document.getElementById('cvc');
    if (cvc) {
        cvc.addEventListener('input', function () {
            this.value = this.value.replace(/\D/g, '').slice(0, 4);
            validarFormularioPago();
        });
    }

    const cp = document.getElementById('cp');
    if (cp) {
        cp.addEventListener('input', function () {
            this.value = this.value.replace(/\D/g, '').slice(0, 5);
            validarFormularioPago();
        });
    }

    const telefono = document.getElementById('telefono');
    if (telefono) {
        telefono.addEventListener('input', function () {
            this.value = this.value.replace(/\D/g, '').slice(0, 10);
            validarFormularioPago();
        });
    }

    ['calle', 'estado'].forEach(id => {
        const input = document.getElementById(id);
        if (input) input.addEventListener('input', validarFormularioPago);
    });
});
