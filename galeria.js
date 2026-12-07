document.addEventListener("DOMContentLoaded", async function () {
    const contenedor = document.querySelector("#contenedor-galeria");
    const inputBuscar = document.querySelector("#input-buscar");
    const selectCategoria = document.querySelector("#select-categoria");

    if (!contenedor) return;

    let listaProductos = [];

    try {
        const respuesta = await fetch('obtener_galeria.php');
        listaProductos = await respuesta.json();
        renderizarProductos(listaProductos);
    } catch (error) {
        console.error("Error al cargar la galería desde la BD:", error);
    }

    function renderizarProductos(productos) {
        contenedor.innerHTML = "";

        if (productos.length === 0) {
            contenedor.innerHTML = `<p class="sin-productos">No se encontraron productos.</p>`;
            return;
        }

        productos.forEach(prod => {
            const tarjetaHTML = `
                <div class="camisetas" id="${prod.identificador_html}">
                    <h3>${prod.nombre.toUpperCase()} $${prod.precio} MXN</h3>
                    <a href="personalizar.php" class="producto-link"
                       data-id="${prod.id}"
                       data-nombre="${prod.nombre}"
                       data-identificador="${prod.identificador_html}"
                       data-precio="${prod.precio}"
                       data-imagen="${prod.imagen}">
                        <img src="${prod.imagen}" alt="${prod.nombre}">
                    </a>
                </div>
            `;
            contenedor.innerHTML += tarjetaHTML;
        });

        document.querySelectorAll('.producto-link').forEach(function (enlace) {
            enlace.addEventListener('click', function (evento) {
                evento.preventDefault();

                const producto = {
                    id: this.dataset.id,
                    nombre: this.dataset.nombre,
                    identificador: this.dataset.identificador,
                    precio: this.dataset.precio,
                    imagen: this.dataset.imagen
                };

                sessionStorage.setItem('productoSeleccionado', JSON.stringify(producto));
                window.location.href = 'personalizar.html';
            });
        });
    }

    function filtrarProductos() {
        const textoBusqueda = inputBuscar.value.toLowerCase().trim();
        const categoriaSeleccionada = selectCategoria.value;

        const productosFiltrados = listaProductos.filter(prod => {
            const coincideTexto = prod.nombre.toLowerCase().includes(textoBusqueda);
            const coincideCategoria = (categoriaSeleccionada === "todos" || prod.categoria === categoriaSeleccionada);
            return coincideTexto && coincideCategoria;
        });

        renderizarProductos(productosFiltrados);
    }

    if (inputBuscar) inputBuscar.addEventListener("input", filtrarProductos);
    if (selectCategoria) selectCategoria.addEventListener("change", filtrarProductos);
});
