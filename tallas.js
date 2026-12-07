const formulario = document.getElementById("formularioTallas");
const categoria = document.getElementById("categoria");
const sexo = document.getElementById("sexo");
const ancho = document.getElementById("ancho");
const largo = document.getElementById("largo");
const resultado = document.getElementById("resultado");

const tallas = {
    playeras: {
        masculino: [
            { talla: "XS", ancho: 45, largo: 63 },
            { talla: "S", ancho: 48, largo: 67 },
            { talla: "M", ancho: 51, largo: 70 },
            { talla: "L", ancho: 54, largo: 73 },
            { talla: "XL", ancho: 57, largo: 76 }
        ],
        femenino: [
            { talla: "XS", ancho: 43, largo: 61 },
            { talla: "S", ancho: 45.5, largo: 64.5 },
            { talla: "M", ancho: 48.5, largo: 67.5 },
            { talla: "L", ancho: 51.5, largo: 70.5 },
            { talla: "XL", ancho: 54.5, largo: 73.5 }
        ]
    },

    sueteres: {
        masculino: [
            { talla: "XS", ancho: 47, largo: 64 },
            { talla: "S", ancho: 50, largo: 67 },
            { talla: "M", ancho: 53, largo: 70 },
            { talla: "L", ancho: 56, largo: 73 },
            { talla: "XL", ancho: 59, largo: 76 }
        ],
        femenino: [
            { talla: "XS", ancho: 45, largo: 62 },
            { talla: "S", ancho: 48, largo: 65 },
            { talla: "M", ancho: 51, largo: 68 },
            { talla: "L", ancho: 54, largo: 71 },
            { talla: "XL", ancho: 57, largo: 74 }
        ]
    },

    pantalones: {
        masculino: [
            { talla: "XS", ancho: 34, largo: 96 },
            { talla: "S", ancho: 36, largo: 98 },
            { talla: "M", ancho: 38, largo: 100 },
            { talla: "L", ancho: 40, largo: 102 },
            { talla: "XL", ancho: 42, largo: 104 }
        ],
        femenino: [
            { talla: "XS", ancho: 32, largo: 94 },
            { talla: "S", ancho: 34, largo: 96 },
            { talla: "M", ancho: 36, largo: 98 },
            { talla: "L", ancho: 38, largo: 100 },
            { talla: "XL", ancho: 40, largo: 102 }
        ]
    }
};

formulario.addEventListener("submit", async function(event) {
    event.preventDefault();

    const categoriaSeleccionada = categoria.value;
    const sexoSeleccionado = sexo.value;
    const anchoIngresado = parseFloat(ancho.value);
    const largoIngresado = parseFloat(largo.value);

    if (
        !categoriaSeleccionada ||
        !sexoSeleccionado ||
        !Number.isFinite(anchoIngresado) ||
        !Number.isFinite(largoIngresado) ||
        anchoIngresado <= 0 ||
        largoIngresado <= 0
    ) {
        resultado.innerHTML = `
            <p class="error">Completa todos los campos correctamente.</p>
        `;
        return;
    }

    const opciones = tallas[categoriaSeleccionada][sexoSeleccionado];

    let tallaRecomendada = null;
    let diferenciaMinima = Infinity;

    opciones.forEach(function(opcion) {
        const diferenciaAncho = Math.abs(anchoIngresado - opcion.ancho);
        const diferenciaLargo = Math.abs(largoIngresado - opcion.largo);
        const diferenciaTotal = diferenciaAncho + diferenciaLargo;

        if (diferenciaTotal < diferenciaMinima) {
            diferenciaMinima = diferenciaTotal;
            tallaRecomendada = opcion;
        }
    });

    resultado.innerHTML = `
        <h2>Tu talla recomendada es:</h2>
        <div class="talla">${tallaRecomendada.talla}</div>
        <p>Tipo de talla: ${sexo.options[sexo.selectedIndex].text}</p>
        <p>Categoría: ${categoria.options[categoria.selectedIndex].text}</p>
        <p>Ancho de referencia: ${tallaRecomendada.ancho} cm</p>
        <p>Largo de referencia: ${tallaRecomendada.largo} cm</p>
        <p id="mensaje-guardado" style="font-size: 13px; color: #2e7d32; margin-top: 10px; font-weight: bold;">Guardando en tu cuenta...</p>
    `;


    try {
        const datosForm = new FormData();
        datosForm.append('categoria', categoriaSeleccionada);
        datosForm.append('sexo', sexoSeleccionado);
        datosForm.append('talla', tallaRecomendada.talla);
        datosForm.append('ancho', anchoIngresado);
        datosForm.append('largo', largoIngresado);

        const respuesta = await fetch('guardar_talla.php', {
            method: 'POST',
            body: datosForm
        });

        const resJson = await respuesta.json();
        const msgGuardado = document.getElementById('mensaje-guardado');
        
        if (resJson.exito) {
            msgGuardado.textContent = "✔ Talla guardada en tu perfil de usuario con éxito.";
        } else {
            msgGuardado.textContent = "⚠ No se pudo guardar: " + resJson.mensaje;
            msgGuardado.style.color = "#c0392b";
        }
    } catch (error) {
        console.error("Error al guardar la talla:", error);
    }
});