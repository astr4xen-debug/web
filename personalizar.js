document.addEventListener("DOMContentLoaded", async function () {
    const formulario = document.getElementById("personalizar");
    const indicacion = document.getElementById("indicacion");
    const talla = document.getElementById("talla");
    const posicion = document.getElementById("posicion");
    const tipo = document.getElementById("tipo");
    const material = document.getElementById("material");
    const imagenPrenda = document.getElementById("imagenPrenda");

    const botonSubir = document.querySelector(".boton-subir-archivo");
    const inputArchivo = document.getElementById("archivo");
    const max_tamaño_MB = 5;

    let archivoSeleccionadoNombre = "Sin diseño adjunto";

    let configProductos = {};
    let configActual = null;

    try {
        const respuesta = await fetch('obtener_config_productos.php');
        if (!respuesta.ok) throw new Error("HTTP " + respuesta.status);
        configProductos = await respuesta.json();
    } catch (error) {
        console.warn("Aviso: No se pudo conectar a obtener_config_productos.php, usando configuración predeterminada.", error);
    }

    const configPorDefecto = {
        precioBase: 185,
        tallas: ["exch", "ch", "med", "gd", "exgd"],
        tipos: ["masc", "fem"],
        posiciones: ["x_y", "-xy", "xy", "x-y", "-x-y", "6", "7", "8"],
        materiales: ["algodon", "poliester", "seda", "elastano", "alg-pol"],
        colores: ["negro", "blanco", "gris", "azul-claro", "azul-marino", "beige", "verde-claro", "rojo"]
    };

    function mostrarAlertaFlotante(mensaje, tipoAlerta = "error") {
        const alertaAntigua = document.getElementById("alerta-flotante-astraxen");
        if (alertaAntigua) alertaAntigua.remove();

        const alerta = document.createElement("div");
        alerta.id = "alerta-flotante-astraxen";
        alerta.textContent = mensaje;

        alerta.style.cssText = `
            position: fixed;
            top: 25px;
            right: 25px;
            background-color: ${tipoAlerta === "error" ? "#1a1a1a" : "#28a745"};
            color: #ffffff;
            padding: 16px 24px;
            border-radius: 6px;
            border-left: 4px solid ${tipoAlerta === "error" ? "#ff4d4d" : "#ffffff"};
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

    if (botonSubir && inputArchivo) {
        botonSubir.addEventListener("click", function (e) {
            e.preventDefault();
            inputArchivo.click();
        });

        inputArchivo.addEventListener("change", function () {
            const archivo = this.files[0];
            if (!archivo) return;

            const tiposPermitidos = ["image/png", "image/jpeg"];
            if (!tiposPermitidos.includes(archivo.type)) {
                mostrarAlertaFlotante("Solo se permiten archivos PNG o JPG", "error");
                this.value = "";
                return;
            }

            const tamanoMB = archivo.size / (1024 * 1024);
            if (tamanoMB > max_tamaño_MB) {
                mostrarAlertaFlotante("El archivo excede el tamaño máximo de " + max_tamaño_MB + " MB", "error");
                this.value = "";
                return;
            }

            archivoSeleccionadoNombre = archivo.name;
            mostrarAlertaFlotante("Archivo ingresado: " + archivo.name + " (" + tamanoMB.toFixed(2) + " MB)", "success");
        });
    }

    const etiquetas = {
        tallas: { exch: 'Extra Chica', ch: 'Chica', med: 'Mediana', gd: 'Grande', exgd: 'Extra Grande' },
        posiciones: {
            x_y: 'Centro Frontal (Default)', '-xy': 'Superior Frontal Derecha', xy: 'Superior Frontal Izquierda',
            'x-y': 'Inferior Frontal Derecha', '-x-y': 'Inferior Frontal Izquierda', '6': 'Centro Posterior (Espalda)',
            '7': 'Centro Posterior Inferior', '8': 'Centro Posterior Superior'
        },
        tipos: {
            masc: 'Masculino', fem: 'Femenino',
            beisbol: 'Beisbol', truker: 'Trucker', camp: 'Camp', snapback: 'Snapback'
        },
        materiales: {
            algodon: 'Algodón', poliester: 'Poliester', seda: 'Seda', elastano: 'Elastano',
            'alg-pol': '50% Algodón y 50% Poliester', malla: 'Malla', felpa: 'Felpa',
            manta: 'Manta', mezclilla: 'Mezclilla', naylon: 'Naylon', gamuza: 'Gamuza'
        }
    };

    const preciosMaterial = {
        algodon: 0, poliester: 0, seda: 50, elastano: 30,
        'alg-pol': 0, malla: 15, felpa: 25, manta: 10, mezclilla: 40, naylon: 20, gamuza: 50
    };
    const precioTipo = {
        masc: 10, fem: 0,
        beisbol: 0, truker: 5, camp: 10, snapback: 15
    };

    function normalizar(s) {
        return String(s).toLowerCase()
            .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
            .replace(/[\s_-]+/g, "");
    }

    function buscarConfig(productoData) {
        const claves = [productoData.identificador, productoData.nombre, productoData.id].filter(Boolean);
        for (const k of claves) {
            if (configProductos[k]) return configProductos[k];
        }
        const buscado = normalizar(productoData.nombre || "");
        if (!buscado) return null;
        for (const k in configProductos) {
            if (normalizar(k) === buscado || normalizar(configProductos[k].nombre) === buscado) {
                return configProductos[k];
            }
        }
        return null;
    }

    function llenarSelect(select, valores, etiquetasMap) {
        select.innerHTML = '';
        valores.forEach(function (valor) {
            const opcion = document.createElement('option');
            opcion.value = valor;
            opcion.textContent = etiquetasMap[valor] || valor;
            select.appendChild(opcion);
        });
    }

    function obtenerTexto(select) {
        return select.options[select.selectedIndex] ? select.options[select.selectedIndex].text : '';
    }

    function actualizarPrecio(config, precioPrenda) {
        const tallaSeleccionada = talla.disabled ? "" : talla.value;
        const tipoSeleccionado = tipo.disabled ? "" : tipo.value;
        const materialSeleccionado = material.disabled ? "" : material.value;

        const colorRadio = formulario.querySelector('input[name="color"]:checked');
        const colorSeleccionado = colorRadio && colorRadio.closest('label').style.display !== 'none' ? colorRadio.value : "";

        let precio = precioPrenda;
        precio += precioTipo[tipoSeleccionado] || 0;
        precio += preciosMaterial[materialSeleccionado] || 0;
        if (tallaSeleccionada === "exgd") precio += 30;

        window.precioUnitario = precio;

        const abreviaturas = { exch: "XS", ch: "CH", med: "M", gd: "L", exgd: "XL" };
        const nombreTipo = tipo.disabled ? "" : obtenerTexto(tipo);
        const nombreColor = colorSeleccionado ? colorSeleccionado.replaceAll("-", " ") : "";
        const nombreTalla = talla.disabled ? "" : (abreviaturas[tallaSeleccionada] || "");

        let partes = [];
        if (nombreTipo) partes.push(nombreTipo);
        if (nombreColor) partes.push(nombreColor);
        if (nombreTalla) partes.push(nombreTalla);

        let texto = partes.length > 0 ? partes.join(" | ") + " | $" + precio + " MXN" : "$" + precio + " MXN";
        indicacion.textContent = texto;
    }

    function cargarProducto(productoData) {
        let config = buscarConfig(productoData) || configPorDefecto;

        ['tallas', 'tipos', 'posiciones', 'materiales', 'colores'].forEach(campo => {
            if (typeof config[campo] === 'string') {
                config[campo] = config[campo].trim() === "" ? [] : config[campo].split(',').map(item => item.trim());
            }
        });

        const precioPrenda = config.precioBase || parseFloat(productoData.precio) || 185;

        if (!config.tallas || config.tallas.length === 0) {
            talla.disabled = true;
            talla.innerHTML = '<option value="">No aplica</option>';
        } else {
            talla.disabled = false;
            llenarSelect(talla, config.tallas, etiquetas.tallas);
        }

        if (!config.tipos || config.tipos.length === 0) {
            tipo.disabled = true;
            tipo.innerHTML = '<option value="">No aplica</option>';
        } else {
            tipo.disabled = false;
            llenarSelect(tipo, config.tipos, etiquetas.tipos);
        }

        if (!config.posiciones || config.posiciones.length === 0) {
            posicion.disabled = true;
            posicion.innerHTML = '<option value="">No aplica</option>';
        } else {
            posicion.disabled = false;
            llenarSelect(posicion, config.posiciones, etiquetas.posiciones);
        }

        if (!config.materiales || config.materiales.length === 0) {
            material.disabled = true;
            material.innerHTML = '<option value="">No aplica</option>';
        } else {
            material.disabled = false;
            llenarSelect(material, config.materiales, etiquetas.materiales);
        }

        formulario.querySelectorAll('input[name="color"]').forEach(function (radio) {
            const aplica = config.colores && config.colores.length > 0 ? config.colores.includes(radio.value) : false;
            const labelColor = radio.closest('label');
            if (labelColor) {
                labelColor.style.display = aplica ? '' : 'none';
            }
            if (!aplica) radio.checked = false;
        });

        const primerColorVisible = formulario.querySelector('input[name="color"]:not([style*="display: none"])');
        if (primerColorVisible) {
            primerColorVisible.checked = true;
        }

        if (imagenPrenda && productoData.imagen) {
            imagenPrenda.src = productoData.imagen;
        }

        configActual = config;

        sessionStorage.setItem('productoSeleccionado', JSON.stringify(productoData));
        actualizarPrecio(config, precioPrenda);
    }

    let producto = null;
    const productoGuardado = sessionStorage.getItem('productoSeleccionado');

    if (productoGuardado) {
        try { producto = JSON.parse(productoGuardado); } catch (e) { producto = null; }
    }

    if (!producto || !producto.id) {
        mostrarAlertaFlotante("Selecciona un producto primero", "error");

        const bloqueo = document.createElement("div");
        bloqueo.classList.add("bloqueo-pantalla");
        document.body.appendChild(bloqueo);

        setTimeout(() => {
            window.location.href = "galeria.html";
        }, 3000);

        return;
    }

  
    producto.id = parseInt(producto.id, 10);

    cargarProducto(producto);

    formulario.addEventListener("change", function () {
        const config = configActual || configPorDefecto;
        actualizarPrecio(config, config.precioBase || parseFloat(producto.precio) || 185);
    });

  
    document.querySelectorAll('.prendas img[name="producto"]').forEach(function (img) {
        img.addEventListener("click", function (e) {
            e.preventDefault();

            if (!img.dataset.id) {
                mostrarAlertaFlotante("Esta prenda no tiene id configurado.", "error");
                return;
            }

            const nuevoProducto = {
                id: parseInt(img.dataset.id, 10),
                nombre: img.dataset.nombre,
                identificador: img.dataset.identificador || img.dataset.nombre,
                precio: img.dataset.precio,
                imagen: img.dataset.imagen
            };

            producto = nuevoProducto;
            cargarProducto(nuevoProducto);

            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
    });

    const piezas = document.getElementById("piezas");
    const direccion = document.getElementById("direccion");
    const formularioCotizar = document.getElementById("formulario-cotizar");
    const precioCotizacion = document.getElementById("precioCotizacion");
    const botonAgregarCarrito = document.getElementById("botonAgregarCarrito");

    let ultimaCotizacion = null;

    if (formularioCotizar) {
        formularioCotizar.addEventListener("submit", function (evento) {
            evento.preventDefault();

            const piezasTexto = piezas.value.trim();
            const direccionIngresada = direccion.value.trim();

            if (piezasTexto === "" || direccionIngresada === "") {
                mostrarAlertaFlotante("Es necesario rellenar todos los campos", "error");
                return;
            }
            if (direccionIngresada.length < 5 || direccionIngresada.length > 200) {
                mostrarAlertaFlotante("La dirección debe tener entre 5 y 200 caracteres", "error");
                return;
            }
            const validacionDireccion = /^[a-zA-Z0-9áéíóúÁÉÍÓÚñÑ\s.,#-]+$/;
            if (!validacionDireccion.test(direccionIngresada)) {
                mostrarAlertaFlotante("La dirección contiene caracteres no válidos", "error");
                return;
            }

            const validacionPiezas = /^\d+$/;
            if (!validacionPiezas.test(piezasTexto)) {
                mostrarAlertaFlotante("Ingresa una cantidad válida (solo números enteros positivos)", "error");
                return;
            }

            const piezasIngresadas = parseInt(piezasTexto, 10);
            if (piezasIngresadas <= 0) {
                mostrarAlertaFlotante("Ingresa un número mayor a cero", "error");
                return;
            }
            if (piezasIngresadas > 100) {
                mostrarAlertaFlotante("No puede realizarse la cotización, cantidad irreal", "error");
                return;
            }

            if (typeof window.precioUnitario !== "number" || window.precioUnitario <= 0) {
                mostrarAlertaFlotante("Error 01: precio unitario no configurado", "error");
                return;
            }

            const precioUnitarioConDescuento = calcularPrecioUnitario(window.precioUnitario, piezasIngresadas);
            const precioCotizado = precioUnitarioConDescuento * piezasIngresadas;
            const precioCU = precioUnitarioConDescuento;
           
            precioCotizacion.textContent =
                "Total: $" + precioCotizado.toFixed(2) + " MXN" +
                " | C/U: $" + precioCU.toFixed(2) + " MXN";

            const colorSeleccionado = formulario.querySelector('input[name="color"]:checked')?.value || 'N/A';
            const tallaSeleccionada = talla.disabled ? "N/A" : talla.value;
            const posicionSeleccionada = posicion.disabled ? "N/A" : (posicion.options[posicion.selectedIndex]?.text || 'N/A');
            const materialSeleccionado = material.disabled ? "N/A" : (material.options[material.selectedIndex]?.text || 'N/A');

            ultimaCotizacion = {
                nombre: producto.nombre,
                imagen: producto.imagen,
                talla: tallaSeleccionada,
                color: colorSeleccionado,
                posicion: posicionSeleccionada,
                material: materialSeleccionado,
                archivoDiseño: archivoSeleccionadoNombre,
                piezas: piezasIngresadas,
                direccion: direccionIngresada,
                precioBase: window.precioUnitario,   
                precioUnitario: precioCU,
                precioTotal: precioCotizado
            };

            if (botonAgregarCarrito) {
                botonAgregarCarrito.style.display = "inline-block";
            }

            mostrarAlertaFlotante("Cotización calculada con éxito", "success");
        });
    }

    if (botonAgregarCarrito) {
        botonAgregarCarrito.addEventListener("click", async function () {
            if (!ultimaCotizacion) {
                mostrarAlertaFlotante("Primero debes realizar una cotización.", "error");
                return;
            }

            if (!producto.id) {
                mostrarAlertaFlotante("No se pudo identificar el producto. Recarga la página e intenta de nuevo.", "error");
                return;
            }

            let rutaServidor = "Sin diseño adjunto";

            if (inputArchivo && inputArchivo.files.length > 0) {
                const formData = new FormData();
                formData.append('archivo_diseno', inputArchivo.files[0]);

                try {
                    const respuesta = await fetch('subir_diseno.php', {
                        method: 'POST',
                        body: formData
                    });
                    const resultado = await respuesta.json();

                    if (resultado.exito) {
                        rutaServidor = resultado.ruta;
                    } else {
                        mostrarAlertaFlotante("Hubo un error al subir el diseño al servidor.", "error");
                        return;
                    }
                } catch (error) {
                    console.error("Error de red:", error);
                    mostrarAlertaFlotante("Error de conexión al intentar subir el diseño.", "error");
                    return;
                }
            }

            const datos = new FormData();
            datos.append('accion', 'agregar');
            datos.append('producto_id', producto.id);
            datos.append('cantidad', ultimaCotizacion.piezas);
            datos.append('precio_unitario', ultimaCotizacion.precioBase);  
            datos.append('talla', ultimaCotizacion.talla);
            datos.append('color', ultimaCotizacion.color);
            datos.append('material', ultimaCotizacion.material);
            datos.append('posicion', ultimaCotizacion.posicion);
            datos.append('archivo_diseno', rutaServidor);


            try {
                const respuesta = await fetch('carrito_api.php', {
                    method: 'POST',
                    body: datos
                });
                const resultado = await respuesta.json();

                if (!resultado.exito) {
                    mostrarAlertaFlotante(resultado.mensaje || "No se pudo agregar al carrito.", "error");
                    return;
                }

                mostrarAlertaFlotante("¡Producto agregado al carrito con éxito!", "success");
                setTimeout(() => {
                    window.location.href = "usuario.php";
                }, 1200);
            } catch (error) {
                console.error("Error de red:", error);
                mostrarAlertaFlotante("Error de conexión al agregar al carrito.", "error");
            }
        });
    }
});
