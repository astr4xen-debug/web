function cambiarPestana(evento, idSeccion) {
    const contenidos = document.querySelectorAll('.contenido-pestana');
    contenidos.forEach(c => c.classList.remove('activo'));

    const botones = document.querySelectorAll('.boton-pestana');
    botones.forEach(b => b.classList.remove('activo'));

    document.getElementById(idSeccion).classList.add('activo');
    evento.currentTarget.classList.add('activo');
}

const inputImagen = document.getElementById('imagenProducto');
const vistaPrevia = document.getElementById('vistaPrevia');
const textoImagen = document.getElementById('textoImagen');

inputImagen.addEventListener('change', function(){

    const archivo = this.files[0];

    if(archivo){

        const lector = new FileReader();

        lector.onload = function(e){
            vistaPrevia.src = e.target.result;
            vistaPrevia.style.display = 'block';
            textoImagen.style.display = 'none';
        };

        lector.readAsDataURL(archivo);

    }

});

const idEliminar = document.getElementById("idEliminar");
const btnBuscar = document.getElementById("btnBuscarProducto");

const datosEliminar = document.getElementById("datosEliminar");
const mensajeEliminar = document.getElementById("mensajeEliminar");

const nombreEliminar = document.getElementById("nombreEliminar");
const precioEliminar = document.getElementById("precioEliminar");
const identificadorEliminar = document.getElementById("identificadorEliminar");
const categoriaEliminar = document.getElementById("categoriaEliminar");
const imagenEliminar = document.getElementById("imagenEliminar");

const btnEliminar = document.getElementById("btnEliminarProducto");

let productoEncontrado = null;



btnBuscar.addEventListener("click", async function() {

    const id = idEliminar.value.trim();

    if (id === "" || Number(id) < 1 || !Number.isInteger(Number(id))) {

        mensajeEliminar.textContent = "Introduce un ID válido.";
        datosEliminar.hidden = true;
        productoEncontrado = null;

        return;
    }

    try {

        mensajeEliminar.textContent = "Buscando producto...";
        datosEliminar.hidden = true;

        const respuesta = await fetch(
            "buscar_producto.php?id=" + encodeURIComponent(id)
        );

        const producto = await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(producto.error || "No se encontró el producto.");

        }

        productoEncontrado = producto;

        nombreEliminar.value = producto.nombre;
        precioEliminar.value = "$" + producto.precio;
        identificadorEliminar.value = producto.identificador_html;
        categoriaEliminar.value = producto.categoria;

        imagenEliminar.src = producto.imagen;

        datosEliminar.hidden = false;

        mensajeEliminar.textContent = "Producto encontrado correctamente.";

    } catch (error) {

        productoEncontrado = null;

        datosEliminar.hidden = true;

        mensajeEliminar.textContent = error.message;

    }

});




btnEliminar.addEventListener("click", async function() {

    if (!productoEncontrado) {
        return;
    }

    const confirmar = confirm(
        "¿Estás seguro de que deseas eliminar este producto?"
    );

    if (!confirmar) {
        return;
    }

    try {

        const datos = new FormData();

        datos.append("id", productoEncontrado.id);

        const respuesta = await fetch("eliminar_producto.php", {
            method: "POST",
            body: datos
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {

            throw new Error(resultado.error || "No se pudo eliminar el producto.");

        }
        datosEliminar.hidden = true;

        idEliminar.value = "";

        productoEncontrado = null;

        mensajeEliminar.textContent = resultado.mensaje;

    } catch (error) {

        mensajeEliminar.textContent = error.message;

    }

});

// Función para mostrar alertas flotantes personalizadas
function mostrarAlerta(mensaje, tipo = "success") {
    // Eliminar alerta anterior si existe
    const alertaAnterior = document.getElementById("alertaFlotante");
    if (alertaAnterior) {
        alertaAnterior.remove();
    }

    const alerta = document.createElement("div");
    alerta.id = "alertaFlotante";
    alerta.textContent = mensaje;
    
    alerta.style.cssText = `
        position: fixed;
        top: 25px;
        right: 25px;
        background-color: ${tipo === "error" ? "#1a1a1a" : "#28a745"};
        color: #ffffff;
        padding: 16px 24px;
        border-radius: 6px;
        border-left: 4px solid ${tipo === "error" ? "#ff4d4d" : "#ffffff"};
        box-shadow: 0 5px 15px rgba(0,0,0,0.3);
        font-family: Arial, sans-serif;
        font-size: 14px;
        z-index: 100000;
        transition: opacity 0.4s ease, transform 0.4s ease;
        opacity: 0;
        transform: translateY(-10px);
    `;

    document.body.appendChild(alerta);

    setTimeout(() => {
        alerta.style.opacity = "1";
        alerta.style.transform = "translateY(0)";
    }, 10);

    setTimeout(() => {
        alerta.style.opacity = "0";
        alerta.style.transform = "translateY(-10px)";
        setTimeout(() => alerta.remove(), 400);
    }, 4000);
}


const formularioProducto = document.getElementById("formularioProducto");

if (formularioProducto) {
    formularioProducto.addEventListener("submit", async function(e) {
        e.preventDefault();

        const formData = new FormData(formularioProducto);

        try {
            const respuesta = await fetch("registrar_producto.php", {
                method: "POST",
                body: formData
            });

            const resultado = await respuesta.json();

            if (resultado.status === "success") {
                mostrarAlerta(resultado.mensaje, "success");
                formularioProducto.reset();
                
            
                const vistaPrevia = document.getElementById("vistaPrevia");
                const textoImagen = document.getElementById("textoImagen");
                if (vistaPrevia && textoImagen) {
                    vistaPrevia.src = "";
                    vistaPrevia.style.display = "none";
                    textoImagen.style.display = "block";
                }
            } else {
                mostrarAlerta(resultado.mensaje, "error");
            }

        } catch (error) {
            mostrarAlerta("Error de conexión con el servidor.", "error");
        }
    });
}

/* PEGAR al FINAL de admin_gestionproductos.js */

/* ===================== UTILIDADES ===================== */

function activarPestana(idSeccion, selectorBoton) {
    document.querySelectorAll('.contenido-pestana').forEach(c => c.classList.remove('activo'));
    document.querySelectorAll('.boton-pestana').forEach(b => b.classList.remove('activo'));

    document.getElementById(idSeccion).classList.add('activo');
    document.querySelector(selectorBoton).classList.add('activo');
}

// Selecciona un valor en un <select>. Si el valor guardado en la BD no está
// entre las opciones, agrega una opción temporal para no perderlo al guardar.
function fijarSelect(select, valor) {
    valor = valor ?? "";

    select.querySelectorAll('option[data-temporal]').forEach(o => o.remove());

    const existe = Array.from(select.options).some(o => o.value === valor);

    if (!existe) {
        const opcion = document.createElement("option");
        opcion.value = valor;
        opcion.textContent = "Valor actual: " + valor;
        opcion.dataset.temporal = "1";
        select.appendChild(opcion);
    }

    select.value = valor;
}


/* ===================== ACTUALIZAR ===================== */

const idActualizar = document.getElementById("idActualizar");
const btnBuscarActualizar = document.getElementById("btnBuscarActualizar");
const formularioActualizar = document.getElementById("formularioActualizar");
const mensajeActualizar = document.getElementById("mensajeActualizar");

const idActualizarHidden = document.getElementById("idActualizarHidden");
const nombreActualizar = document.getElementById("nombreActualizar");
const precioActualizar = document.getElementById("precioActualizar");
const stockActualizar = document.getElementById("stockActualizar");
const identificadorActualizar = document.getElementById("identificadorActualizar");
const categoriaActualizar = document.getElementById("categoriaActualizar");
const imagenActualizar = document.getElementById("imagenActualizar");
const vistaPreviaActualizar = document.getElementById("vistaPreviaActualizar");

const tallasActualizar = document.getElementById("tallasActualizar");
const tiposActualizar = document.getElementById("tiposActualizar");
const materialesActualizar = document.getElementById("materialesActualizar");
const posicionesActualizar = document.getElementById("posicionesActualizar");
const coloresActualizar = document.getElementById("coloresActualizar");

btnBuscarActualizar.addEventListener("click", async function () {

    const id = idActualizar.value.trim();

    if (id === "" || Number(id) < 1 || !Number.isInteger(Number(id))) {
        mensajeActualizar.textContent = "Introduce un ID válido.";
        formularioActualizar.hidden = true;
        return;
    }

    try {
        mensajeActualizar.textContent = "Buscando producto...";
        formularioActualizar.hidden = true;

        const respuesta = await fetch("buscar_producto.php?id=" + encodeURIComponent(id));
        const producto = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(producto.error || "No se encontró el producto.");
        }

        idActualizarHidden.value = producto.id;
        nombreActualizar.value = producto.nombre;
        precioActualizar.value = producto.precio;
        stockActualizar.value = producto.stock;
        identificadorActualizar.value = producto.identificador_html;
        fijarSelect(categoriaActualizar, producto.categoria);

        fijarSelect(tallasActualizar, producto.tallas);
        fijarSelect(tiposActualizar, producto.tipos);
        fijarSelect(materialesActualizar, producto.materiales);
        fijarSelect(posicionesActualizar, producto.posiciones);
        fijarSelect(coloresActualizar, producto.colores);

        imagenActualizar.value = "";
        vistaPreviaActualizar.src = producto.imagen;

        formularioActualizar.hidden = false;
        mensajeActualizar.textContent = "Producto cargado. Modifica lo que necesites.";

    } catch (error) {
        formularioActualizar.hidden = true;
        mensajeActualizar.textContent = error.message;
    }
});

// Vista previa si el administrador elige una imagen nueva
imagenActualizar.addEventListener("change", function () {
    const archivo = this.files[0];

    if (archivo) {
        const lector = new FileReader();
        lector.onload = function (e) {
            vistaPreviaActualizar.src = e.target.result;
        };
        lector.readAsDataURL(archivo);
    }
});


formularioActualizar.addEventListener("submit", async function (e) {
    e.preventDefault();

    const datos = new FormData(formularioActualizar);

    try {
        const respuesta = await fetch("actualizar_producto.php", {
            method: "POST",
            body: datos
        });

        const resultado = await respuesta.json();

        if (resultado.status === "success") {
            mostrarAlerta(resultado.mensaje, "success");

        
            formularioActualizar.reset();
            formularioActualizar.hidden = true;
            idActualizar.value = "";
            imagenActualizar.value = "";
            vistaPreviaActualizar.src = "";
            mensajeActualizar.textContent = "";
        } else {
            mostrarAlerta(resultado.mensaje, "error");
        }

    } catch (error) {
        mostrarAlerta("Error de conexión con el servidor.", "error");
    }
});


/* ===================== CONSULTAR ===================== */

const filtroProductos = document.getElementById("filtroProductos");
const filtroCategoria = document.getElementById("filtroCategoria");
const filtroOrden = document.getElementById("filtroOrden");
const btnFiltrarProductos = document.getElementById("btnFiltrarProductos");
const cuerpoProductos = document.getElementById("cuerpoProductos");
const mensajeConsultar = document.getElementById("mensajeConsultar");

function crearCelda(texto, clase) {
    const td = document.createElement("td");
    td.textContent = texto;
    if (clase) td.className = clase;
    return td;
}

async function cargarProductos() {

    const parametros = new URLSearchParams({
        q: filtroProductos.value.trim(),
        categoria: filtroCategoria.value,
        orden: filtroOrden.value
    });

    try {
        mensajeConsultar.textContent = "Cargando productos...";

        const respuesta = await fetch("consultar_productos.php?" + parametros.toString());
        const resultado = await respuesta.json();

        if (!respuesta.ok || resultado.status !== "success") {
            throw new Error(resultado.mensaje || "No se pudieron cargar los productos.");
        }

        cuerpoProductos.innerHTML = "";

        if (resultado.productos.length === 0) {
            mensajeConsultar.textContent = "No se encontraron productos.";
            return;
        }

        let agotados = 0;
        let bajos = 0;

        resultado.productos.forEach(function (p) {
            const stock = Number(p.stock);
            const fila = document.createElement("tr");

            // Color de la fila según el stock
            if (stock === 0) {
                fila.className = "fila-agotado";
                agotados++;
            } else if (stock < 10) {
                fila.className = "fila-poco";
                bajos++;
            }

            fila.appendChild(crearCelda(p.id));

            const celdaImg = document.createElement("td");
            const img = document.createElement("img");
            img.src = p.imagen;
            img.alt = p.nombre;
            img.className = "miniatura";
            celdaImg.appendChild(img);
            fila.appendChild(celdaImg);

            fila.appendChild(crearCelda(p.nombre));
            fila.appendChild(crearCelda(p.categoria));
            fila.appendChild(crearCelda(p.identificador_html));
            fila.appendChild(crearCelda("$" + Number(p.precio).toFixed(2)));

            // Celda de stock con etiqueta
            const celdaStock = document.createElement("td");
            celdaStock.className = "celda-stock";
            celdaStock.appendChild(document.createTextNode(stock));

            if (stock === 0) {
                const etiqueta = document.createElement("span");
                etiqueta.className = "etiqueta-stock etiqueta-agotado";
                etiqueta.textContent = "Agotado";
                celdaStock.appendChild(etiqueta);
            } else if (stock < 10) {
                const etiqueta = document.createElement("span");
                etiqueta.className = "etiqueta-stock etiqueta-poco";
                etiqueta.textContent = "Bajo";
                celdaStock.appendChild(etiqueta);
            }

            fila.appendChild(celdaStock);

            const celdaAccion = document.createElement("td");
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn-editar-fila";
            btn.textContent = "Editar";
            btn.addEventListener("click", function () {
                activarPestana("seccion-actualizar", ".btnActualizar .boton-pestana");
                idActualizar.value = p.id;
                btnBuscarActualizar.click();
            });
            celdaAccion.appendChild(btn);
            fila.appendChild(celdaAccion);

            cuerpoProductos.appendChild(fila);
        });

        let resumen = resultado.productos.length + " producto(s)";
        if (agotados > 0) resumen += " · " + agotados + " agotado(s)";
        if (bajos > 0) resumen += " · " + bajos + " con stock bajo";
        mensajeConsultar.textContent = resumen;

    } catch (error) {
        cuerpoProductos.innerHTML = "";
        mensajeConsultar.textContent = error.message;
    }
}

btnFiltrarProductos.addEventListener("click", cargarProductos);

// Los selectores aplican el filtro al instante
filtroCategoria.addEventListener("change", cargarProductos);
filtroOrden.addEventListener("change", cargarProductos);

filtroProductos.addEventListener("keydown", function (e) {
    if (e.key === "Enter") {
        e.preventDefault();
        cargarProductos();
    }
});

document.querySelector(".btnConsultar .boton-pestana").addEventListener("click", cargarProductos);