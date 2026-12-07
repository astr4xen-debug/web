const $ = id => document.getElementById(id);

/* ---------- Pestañas (tu código) ---------- */
const botonesPestana = document.querySelectorAll('.boton-pestana');
const secciones = document.querySelectorAll('.contenido-pestana');

botonesPestana.forEach(boton => {
    boton.addEventListener('click', () => {
        const destino = boton.dataset.seccion;

        botonesPestana.forEach(b => b.classList.remove('activo'));
        secciones.forEach(s => s.classList.remove('activo'));

        boton.classList.add('activo');
        const seccion = document.getElementById(destino);
        if (seccion) seccion.classList.add('activo');
    });
});

/* ---------- Utilidades ---------- */
const ESTADOS = {
    pendiente: "Pendiente",
    en_proceso: "En proceso",
    enviado: "Enviado",
    entregado: "Entregado",
    cancelado: "Cancelado"
};

// "En proceso" -> "en_proceso" (tolera mayúsculas, acentos y espacios)
const clave = t => String(t ?? "").trim().toLowerCase()
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/\s+/g, "_");

const dinero = n => "$" + Number(n).toLocaleString("es-MX", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const fecha = f => {
    const d = new Date(String(f).replace(" ", "T"));
    return isNaN(d) ? f : d.toLocaleString("es-MX", { dateStyle: "medium", timeStyle: "short" });
};

function mostrarAlerta(mensaje, tipo = "success") {
    const anterior = $("alertaFlotante");
    if (anterior) anterior.remove();
    const a = document.createElement("div");
    a.id = "alertaFlotante";
    a.textContent = mensaje;
    a.style.cssText = `position:fixed;top:25px;right:25px;padding:16px 24px;border-radius:6px;color:#fff;
        font:14px Arial;z-index:100000;box-shadow:0 5px 15px rgba(0,0,0,.3);
        background:${tipo === "error" ? "#1a1a1a" : "#28a745"};
        border-left:4px solid ${tipo === "error" ? "#ff4d4d" : "#fff"};`;
    document.body.appendChild(a);
    setTimeout(() => a.remove(), 4000);
}

function celda(texto) {
    const td = document.createElement("td");
    td.textContent = texto ?? "";
    return td;
}

/* ---------- Consultar ---------- */
async function cargarVentas() {
    const params = new URLSearchParams({
        q: $("filtroBuscar").value.trim(),
        estado: $("filtroEstado").value,
        orden: $("filtroOrden").value,
        periodo: $("filtroPeriodo").value,
        desde: $("filtroDesde").value,
        hasta: $("filtroHasta").value
    });

    try {
        $("mensajeConsultar").textContent = "Cargando ventas...";
        const r = await fetch("consultar_ventas.php?" + params);
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.mensaje || "No se pudieron cargar las ventas.");

        const cuerpo = $("cuerpoVentas");
        cuerpo.innerHTML = "";

        datos.ventas.forEach(v => {
            const fila = document.createElement("tr");
            [v.id, v.folio, v.cliente || "Usuario eliminado", fecha(v.fecha), v.piezas, dinero(v.total)]
                .forEach(x => fila.appendChild(celda(x)));

            const k = clave(v.estatus);
            const tdEstado = document.createElement("td");
            const et = document.createElement("span");
            et.className = "etiqueta estado-" + k;
            et.textContent = ESTADOS[k] ?? v.estatus;
            tdEstado.appendChild(et);
            fila.appendChild(tdEstado);

            const tdAcc = document.createElement("td");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-fila";
            btn.textContent = "Editar";
            btn.addEventListener("click", () => {
                document.querySelector('[data-seccion="seccion-actualizar"]').click();
                $("idActualizar").value = v.id;
                buscarVenta();
            });
            tdAcc.appendChild(botonDetalle(v.id));
            tdAcc.appendChild(btn);
            fila.appendChild(tdAcc);

            cuerpo.appendChild(fila);
        });

        const total = datos.ventas.reduce((s, v) => s + Number(v.total), 0);
        $("mensajeConsultar").textContent = datos.ventas.length
            ? `${datos.ventas.length} venta(s) · Suma total: ${dinero(total)}`
            : "No se encontraron ventas.";

    } catch (e) {
        $("cuerpoVentas").innerHTML = "";
        $("mensajeConsultar").textContent = e.message;
    }
}

$("btnBuscar").addEventListener("click", cargarVentas);
$("filtroEstado").addEventListener("change", cargarVentas);
$("filtroOrden").addEventListener("change", cargarVentas);
$("filtroPeriodo").addEventListener("change", () => {
    $("rangoFechas").hidden = $("filtroPeriodo").value !== "rango";
    cargarVentas();
});
$("filtroDesde").addEventListener("change", cargarVentas);
$("filtroHasta").addEventListener("change", cargarVentas);
$("filtroBuscar").addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); cargarVentas(); }
});
document.querySelector('[data-seccion="seccion-consultar"]').addEventListener("click", cargarVentas);

/* ---------- Actualizar (solo el estado) ---------- */
async function buscarVenta() {
    const f = $("formActualizar");
    f.hidden = true;

    const id = $("idActualizar").value.trim();
    if (id === "" || !Number.isInteger(Number(id)) || Number(id) < 1) {
        $("mensajeActualizar").textContent = "Introduce un ID válido.";
        return;
    }

    try {
        $("mensajeActualizar").textContent = "Buscando venta...";
        const r = await fetch("consultar_ventas.php?id=" + encodeURIComponent(id));
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.mensaje);

        const v = datos.venta;
        f.elements["id"].value = v.id;
        $("aFolio").value = v.folio;
        $("aCliente").value = v.cliente || "Usuario eliminado";
        $("aFecha").value = fecha(v.fecha);
        $("aTotal").value = dinero(v.total);

        // Si el estado guardado no está en la lista, se agrega para no perderlo de vista
        const k = clave(v.estatus);
        const select = $("aEstado");
        select.querySelectorAll("option[data-temporal]").forEach(o => o.remove());
        if (!Array.from(select.options).some(o => o.value === k)) {
            const o = document.createElement("option");
            o.value = k;
            o.textContent = "Actual: " + v.estatus;
            o.dataset.temporal = "1";
            select.appendChild(o);
        }
        select.value = k;

        f.hidden = false;
        $("mensajeActualizar").textContent = "Venta encontrada. Elige el nuevo estado.";
    } catch (e) {
        $("mensajeActualizar").textContent = e.message;
    }
}
$("btnBuscarActualizar").addEventListener("click", buscarVenta);

$("formActualizar").addEventListener("submit", async e => {
    e.preventDefault();

    try {
        const r = await fetch("actualizar_estado_venta.php", {
            method: "POST",
            body: new FormData($("formActualizar"))
        });
        const res = await r.json();

        mostrarAlerta(res.mensaje, res.status === "success" ? "success" : "error");

        if (res.status === "success") {          // vuelve a quedar solo el buscador
            $("formActualizar").hidden = true;
            $("idActualizar").value = "";
            $("mensajeActualizar").textContent = "";
        }
    } catch (err) {
        mostrarAlerta("Error de conexión con el servidor.", "error");
    }
});

/* ---------- Envíos ---------- */
async function cargarEnvios() {
    const params = new URLSearchParams({ q: $("envBuscar").value.trim(), grupo: $("envGrupo").value });

    try {
        $("mensajeEnvios").textContent = "Cargando envíos...";
        const r = await fetch("consultar_envios.php?" + params);
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.mensaje || "No se pudieron cargar los envíos.");

        const cuerpo = $("cuerpoEnvios");
        cuerpo.innerHTML = "";

        datos.envios.forEach(e => {
            const fila = document.createElement("tr");
            fila.appendChild(celda(e.folio));
            fila.appendChild(celda(e.cliente || "Usuario eliminado"));

            const tdDir = celda(e.direccion_envio);
            tdDir.className = "celda-dir";
            fila.appendChild(tdDir);

            fila.appendChild(celda(e.paqueteria || "—"));
            fila.appendChild(celda(e.guia || "—"));

            const k = clave(e.estatus);
            const tdEstado = document.createElement("td");
            const et = document.createElement("span");
            et.className = "etiqueta estado-" + k;
            et.textContent = ESTADOS[k] ?? e.estatus;
            tdEstado.appendChild(et);
            fila.appendChild(tdEstado);

            const tdAcc = document.createElement("td");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-fila";
            btn.textContent = e.guia ? "Editar" : "Gestionar";
            btn.addEventListener("click", () => abrirEnvio(e));
            tdAcc.appendChild(botonDetalle(e.id));
            tdAcc.appendChild(btn);
            fila.appendChild(tdAcc);

            cuerpo.appendChild(fila);
        });

        $("mensajeEnvios").textContent = datos.envios.length
            ? datos.envios.length + " venta(s) en esta vista."
            : "No hay envíos en esta vista.";

    } catch (err) {
        $("cuerpoEnvios").innerHTML = "";
        $("mensajeEnvios").textContent = err.message;
    }
}

function abrirEnvio(e) {
    const f = $("formEnvio");
    f.elements["id"].value = e.id;
    $("eFolio").value = e.folio;
    $("eCliente").value = e.cliente || "Usuario eliminado";
    $("eDireccion").value = e.direccion_envio;
    $("ePaqueteria").value = e.paqueteria || "";
    $("eGuia").value = e.guia || "";

    const k = clave(e.estatus);
    $("eMarcar").checked = (k === "pendiente" || k === "en_proceso");

    f.hidden = false;
    f.scrollIntoView({ behavior: "smooth", block: "start" });
}

$("btnCancelarEnvio").addEventListener("click", () => { $("formEnvio").hidden = true; });
$("btnBuscarEnvios").addEventListener("click", cargarEnvios);
$("envGrupo").addEventListener("change", cargarEnvios);
$("envBuscar").addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); cargarEnvios(); }
});
document.querySelector('[data-seccion="seccion-envios"]').addEventListener("click", cargarEnvios);

$("formEnvio").addEventListener("submit", async e => {
    e.preventDefault();

    try {
        const r = await fetch("guardar_envio.php", { method: "POST", body: new FormData($("formEnvio")) });
        const texto = await r.text();

        let res;
        try {
            res = JSON.parse(texto);
        } catch (errJson) {
            console.error("Respuesta de guardar_envio.php (HTTP " + r.status + "):", texto);
            mostrarAlerta(r.status === 404
                ? "No se encontró guardar_envio.php en la carpeta del proyecto."
                : "El servidor devolvió un error de PHP. Abre la consola (F12) para verlo.", "error");
            return;
        }

        mostrarAlerta(res.mensaje, res.status === "success" ? "success" : "error");

        if (res.status === "success") {
            $("formEnvio").hidden = true;
            cargarEnvios();
        }
    } catch (err) {
        mostrarAlerta("Error de conexión con el servidor.", "error");
    }
});

/* ---------- Tarifas de envío ---------- */
async function cargarTarifas() {
    try {
        $("mensajeTarifas").textContent = "Cargando tarifas...";
        const r = await fetch("tarifas_envio.php");
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.mensaje || "No se pudieron cargar las tarifas.");

        const cuerpo = $("cuerpoTarifas");
        cuerpo.innerHTML = "";

        datos.tarifas.forEach(t => {
            const fila = document.createElement("tr");
            fila.appendChild(celda(t.nombre));

            const input = document.createElement("input");
            input.type = "number";
            input.min = "1";
            input.step = "0.01";
            input.value = Number(t.costo).toFixed(2);
            input.className = "input-costo";
            const tdCosto = document.createElement("td");
            tdCosto.appendChild(input);
            fila.appendChild(tdCosto);

            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-fila";
            btn.textContent = "Guardar";
            btn.addEventListener("click", async () => {
                const cuerpoForm = new FormData();
                cuerpoForm.append("id", t.id);
                cuerpoForm.append("costo", input.value);
                try {
                    const r2 = await fetch("guardar_tarifa.php", { method: "POST", body: cuerpoForm });
                    const res = await r2.json();
                    mostrarAlerta(res.mensaje, res.status === "success" ? "success" : "error");
                } catch (err) {
                    mostrarAlerta("Error de conexión con el servidor.", "error");
                }
            });
            const tdAcc = document.createElement("td");
            tdAcc.appendChild(btn);
            fila.appendChild(tdAcc);

            cuerpo.appendChild(fila);
        });

        $("mensajeTarifas").textContent = "";
    } catch (err) {
        $("cuerpoTarifas").innerHTML = "";
        $("mensajeTarifas").textContent = err.message;
    }
}
document.querySelector('[data-seccion="seccion-tarifas"]').addEventListener("click", cargarTarifas);

/* ---------- Detalle de venta ---------- */
function el(etiqueta, clase, texto) {
    const e = document.createElement(etiqueta);
    if (clase) e.className = clase;
    if (texto !== undefined) e.textContent = texto;
    return e;
}

function botonDetalle(id) {
    const b = el("button", "btn-fila claro", "Detalles");
    b.type = "button";
    b.addEventListener("click", () => abrirDetalle(id));
    return b;
}

// Devuelve la ruta del diseño si el cliente subió uno; null si no hay diseño
function rutaDiseno(valor) {
    const r = String(valor ?? "").trim();
    const sin = ["", "sin diseño adjunto", "ninguno", "n/a", "ninguno / predeterminado"];
    if (sin.includes(r.toLowerCase())) return null;
    if (r.startsWith("/") || r.includes("..") || !/^[\w\-./ ()%áéíóúñÁÉÍÓÚÑ]+$/.test(r)) return null;
    return r;
}

function campoInfo(titulo, valor, completo) {
    const d = el("div", completo ? "completo" : "");
    d.appendChild(el("small", "", titulo));
    d.appendChild(el("span", "", valor || "—"));
    return d;
}

function fila(etiqueta, valor, clase) {
    const f = el("div", clase || "");
    f.appendChild(el("span", "", etiqueta));
    f.appendChild(el("span", "", valor));
    return f;
}

async function abrirDetalle(id) {
    const modal = $("modalDetalle");
    const cuerpo = $("detalleCuerpo");

    $("detalleTitulo").textContent = "Detalle de la venta";
    $("detalleEstado").innerHTML = "";
    cuerpo.textContent = "Cargando detalle...";
    if (!modal.open) modal.showModal();

    try {
        const r = await fetch("detalle_venta.php?id=" + encodeURIComponent(id));
        const d = await r.json();
        if (!r.ok) throw new Error(d.mensaje || "No se pudo cargar el detalle.");

        const v = d.venta;
        const k = clave(v.estatus);

        $("detalleTitulo").textContent = "Venta " + v.folio;
        const et = el("span", "etiqueta estado-" + k, ESTADOS[k] ?? v.estatus);
        $("detalleEstado").innerHTML = "";
        $("detalleEstado").appendChild(et);

        cuerpo.innerHTML = "";

        // --- Datos generales ---
        const info = el("div", "detalle-info");
        info.appendChild(campoInfo("Cliente", v.cliente || "Usuario eliminado"));
        info.appendChild(campoInfo("Correo", v.correo));
        info.appendChild(campoInfo("Fecha", fecha(v.fecha)));
        info.appendChild(campoInfo("Teléfono", v.telefono));
        info.appendChild(campoInfo("Dirección de envío", v.direccion_envio, true));
        if (d.envio) {
            info.appendChild(campoInfo("Paquetería y guía", d.envio.paqueteria + " · " + d.envio.guia, true));
        }
        cuerpo.appendChild(info);

        // --- Productos ---
        cuerpo.appendChild(el("h3", "detalle-subtitulo", "Productos (" + d.articulos.length + ")"));

        let subtotal = 0;

        d.articulos.forEach(a => {
            const cant = Number(a.cantidad);
            const unitario = Number(a.precio_unitario);
            subtotal += cant * unitario;

            const tarjeta = el("div", "articulo");

            const img = el("img", "articulo-img");
            img.src = a.imagen || "";
            img.alt = a.nombre || "Producto";
            tarjeta.appendChild(img);

            const datos = el("div");
            datos.appendChild(el("h4", "", a.nombre || "Producto eliminado"));
            datos.appendChild(el("p", "", "Talla: " + (a.talla || "N/A") + " · Color: " + (a.color || "N/A")));
            datos.appendChild(el("p", "", "Material: " + (a.material || "N/A") + " · Posición: " + (a.posicion || "N/A")));

            // Diseño que subió el cliente
            const bloqueDiseno = el("div", "diseno");
            const ruta = rutaDiseno(a.archivo_diseno);

            if (ruta) {
                const enlace = el("a");
                enlace.href = encodeURI(ruta);
                enlace.target = "_blank";
                enlace.rel = "noopener";
                enlace.title = "Abrir diseño en tamaño completo";

                const imgDiseno = el("img");
                imgDiseno.src = encodeURI(ruta);
                imgDiseno.alt = "Diseño del cliente";
                imgDiseno.addEventListener("error", () => {
                    enlace.replaceWith(el("span", "sin-diseno", "No se pudo cargar el diseño: " + ruta));
                });
                enlace.appendChild(imgDiseno);

                bloqueDiseno.appendChild(enlace);
                const textoDiseno = el("span", "", "Diseño: " + ruta.split("/").pop());
                bloqueDiseno.appendChild(textoDiseno);
            } else {
                bloqueDiseno.appendChild(el("span", "sin-diseno", "Sin diseño personalizado"));
            }
            datos.appendChild(bloqueDiseno);
            tarjeta.appendChild(datos);

            const precio = el("div", "articulo-precio");
            precio.appendChild(el("span", "", cant + " × " + dinero(unitario)));
            precio.appendChild(el("strong", "", dinero(cant * unitario)));
            tarjeta.appendChild(precio);

            cuerpo.appendChild(tarjeta);
        });

        // --- Totales ---
        const totales = el("div", "detalle-totales");
        totales.appendChild(fila("Subtotal", dinero(subtotal)));
        totales.appendChild(fila("Envío", dinero(v.costo_envio)));
        totales.appendChild(fila("Total", dinero(v.monto), "total"));
        cuerpo.appendChild(totales);

    } catch (err) {
        cuerpo.textContent = err.message;
    }
}

$("detalleCerrar").addEventListener("click", () => $("modalDetalle").close());
$("modalDetalle").addEventListener("click", e => {
    if (e.target === $("modalDetalle")) $("modalDetalle").close();   
});

cargarVentas();