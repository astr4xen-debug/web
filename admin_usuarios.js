const $ = id => document.getElementById(id);
const TIPOS = { 0: "Cliente", 1: "Administrador" };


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

function activar(seccion) {
    document.querySelectorAll(".contenido-pestana, .boton-pestana").forEach(e => e.classList.remove("activo"));
    $(seccion).classList.add("activo");
    document.querySelector(`[data-seccion="${seccion}"]`).classList.add("activo");
    if (seccion === "seccion-consultar") cargarUsuarios();
}
document.querySelectorAll(".boton-pestana").forEach(b =>
    b.addEventListener("click", () => activar(b.dataset.seccion)));


async function pedirUsuario(id) {
    if (id === "" || !Number.isInteger(Number(id)) || Number(id) < 1) throw new Error("Introduce un ID válido.");
    const r = await fetch("consultar_usuarios.php?id=" + encodeURIComponent(id));
    const datos = await r.json();
    if (!r.ok) throw new Error(datos.mensaje);
    return datos.usuario;
}

async function enviar(url, cuerpo) {
    try {
        const r = await fetch(url, { method: "POST", body: cuerpo });
        return await r.json();
    } catch (e) {
        return { status: "error", mensaje: "Error de conexión con el servidor." };
    }
}

function celda(texto) {
    const td = document.createElement("td");
    td.textContent = texto ?? "";
    return td;
}

function boton(texto, clase, accion) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "btn-fila " + clase;
    b.textContent = texto;
    b.addEventListener("click", accion);
    return b;
}

async function cargarUsuarios() {
    const params = new URLSearchParams({
        q: $("filtroBuscar").value.trim(), tipo: $("filtroTipo").value, orden: $("filtroOrden").value
    });
    try {
        $("mensajeConsultar").textContent = "Cargando usuarios...";
        const r = await fetch("consultar_usuarios.php?" + params);
        const datos = await r.json();
        if (!r.ok) throw new Error(datos.mensaje || "No se pudieron cargar los usuarios.");

        const cuerpo = $("cuerpoUsuarios");
        cuerpo.innerHTML = "";

        datos.usuarios.forEach(u => {
            const fila = document.createElement("tr");
            [u.id_usuario, u.usuario, u.nombre + " " + u.apellidos, u.correo, u.telefono, u.estado]
                .forEach(v => fila.appendChild(celda(v)));

            const tdTipo = document.createElement("td");
            const et = document.createElement("span");
            et.className = "etiqueta tipo-" + u.tipo_usuario;
            et.textContent = TIPOS[u.tipo_usuario] ?? u.tipo_usuario;
            tdTipo.appendChild(et);
            fila.appendChild(tdTipo);

            const tdAcc = document.createElement("td");
            tdAcc.appendChild(boton("Editar", "", () => {
                activar("seccion-actualizar");
                $("idActualizar").value = u.id_usuario;
                buscarActualizar();
            }));
            tdAcc.appendChild(boton("Eliminar", "peligro", () => {
                activar("seccion-eliminar");
                $("idEliminar").value = u.id_usuario;
                buscarEliminar();
            }));
            fila.appendChild(tdAcc);

            cuerpo.appendChild(fila);
        });

        $("mensajeConsultar").textContent = datos.usuarios.length
            ? datos.usuarios.length + " usuario(s) encontrado(s)." : "No se encontraron usuarios.";
    } catch (e) {
        $("cuerpoUsuarios").innerHTML = "";
        $("mensajeConsultar").textContent = e.message;
    }
}
$("btnBuscar").addEventListener("click", cargarUsuarios);
$("filtroTipo").addEventListener("change", cargarUsuarios);
$("filtroOrden").addEventListener("change", cargarUsuarios);
$("filtroBuscar").addEventListener("keydown", e => {
    if (e.key === "Enter") { e.preventDefault(); cargarUsuarios(); }
});

async function buscarActualizar() {
    const f = $("formActualizar");
    f.hidden = true;
    try {
        $("mensajeActualizar").textContent = "Buscando usuario...";
        const u = await pedirUsuario($("idActualizar").value.trim());
        f.elements["id"].value = u.id_usuario;
        $("aUsuario").value = u.usuario;
        $("aNombre").value = u.nombre + " " + u.apellidos;
        $("aCorreo").value = u.correo;
        $("aTipo").value = u.tipo_usuario;
        f.hidden = false;
        $("mensajeActualizar").textContent = "Usuario encontrado. Elige el nuevo tipo.";
    } catch (e) {
        $("mensajeActualizar").textContent = e.message;
    }
}
$("btnBuscarActualizar").addEventListener("click", buscarActualizar);

$("formActualizar").addEventListener("submit", async e => {
    e.preventDefault();
    const res = await enviar("actualizar_tipo_usuario.php", new FormData($("formActualizar")));
    mostrarAlerta(res.mensaje, res.status === "success" ? "success" : "error");
    if (res.status === "success") {        
        $("formActualizar").hidden = true;
        $("idActualizar").value = "";
        $("mensajeActualizar").textContent = "";
    }
});


let usuarioAEliminar = null;

async function buscarEliminar() {
    $("fichaEliminar").hidden = true;
    usuarioAEliminar = null;
    try {
        $("mensajeEliminar").textContent = "Buscando usuario...";
        const u = await pedirUsuario($("idEliminar").value.trim());
        usuarioAEliminar = u;
        $("eUsuario").value = u.usuario;
        $("eNombre").value = u.nombre + " " + u.apellidos;
        $("eCorreo").value = u.correo;
        $("eTipo").value = TIPOS[u.tipo_usuario] ?? u.tipo_usuario;
        $("fichaEliminar").hidden = false;
        $("mensajeEliminar").textContent = "Usuario encontrado correctamente.";
    } catch (e) {
        $("mensajeEliminar").textContent = e.message;
    }
}
$("btnBuscarEliminar").addEventListener("click", buscarEliminar);

$("btnEliminar").addEventListener("click", async () => {
    if (!usuarioAEliminar || !confirm("¿Estás seguro de que deseas eliminar este usuario?")) return;

    const datos = new FormData();
    datos.append("id", usuarioAEliminar.id_usuario);
    const res = await enviar("eliminar_usuario.php", datos);

    mostrarAlerta(res.mensaje, res.status === "success" ? "success" : "error");
    if (res.status === "success") {
        $("fichaEliminar").hidden = true;
        $("idEliminar").value = "";
        $("mensajeEliminar").textContent = "";
        usuarioAEliminar = null;
    }
});


cargarUsuarios();