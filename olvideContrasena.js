function mostrarAlertaFlotante(mensaje, tipo = "error") {
    const alertaAntigua = document.getElementById("alerta-flotante-astraxen");
    if (alertaAntigua) alertaAntigua.remove();

    const alerta = document.createElement("div");
    alerta.id = "alerta-flotante-astraxen";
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

async function enviarPeticion(datos) {
    const respuesta = await fetch("recuperar.php", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(datos)
    });
    return respuesta.json();
}

const expresionCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const correo = document.getElementById("correo");
const codigo = document.getElementById("codigo");
const errorCorreo = document.getElementById("errorCorreo");
const errorCodigo = document.getElementById("errorCodigo");
const btnEnviar = document.getElementById("btnEnviar");
const btnVerificar = document.getElementById("btnVerificar");

function validarCorreo() {
    const valor = correo.value.trim();
    let mensaje = "";

    if (valor === "") {
        mensaje = "Ingresa tu correo";
    } else if (valor.length >= 50) {
        mensaje = "El correo es muy largo";
    } else if (!expresionCorreo.test(valor)) {
        mensaje = "El correo no es válido";
    }

    errorCorreo.textContent = mensaje;
    if (mensaje !== "") {
        correo.classList.add("error");
        correo.classList.remove("noerror");
        return false;
    }
    correo.classList.remove("error");
    correo.classList.add("noerror");
    return true;
}

correo.addEventListener("input", validarCorreo);

codigo.addEventListener("input", function() {
    codigo.value = codigo.value.replace(/\D/g, "");
    errorCodigo.textContent = "";
});

btnEnviar.addEventListener("click", async () => {
    if (!validarCorreo()) return;

    btnEnviar.disabled = true;
    try {
        const resultado = await enviarPeticion({
            accion: "enviar",
            correo: correo.value.trim()
        });
        mostrarAlertaFlotante(resultado.mensaje, resultado.status === "success" ? "success" : "error");
    } catch (error) {
        mostrarAlertaFlotante("Ocurrió un error al conectar con el servidor.", "error");
    }
    setTimeout(() => { btnEnviar.disabled = false; }, 3000);
});

btnVerificar.addEventListener("click", async () => {
    if (!validarCorreo()) return;

    if (!/^\d{6}$/.test(codigo.value)) {
        errorCodigo.textContent = "El código debe tener 6 dígitos";
        return;
    }

    try {
        const resultado = await enviarPeticion({
            accion: "verificar",
            correo: correo.value.trim(),
            codigo: codigo.value
        });

        if (resultado.status === "success") {
            mostrarAlertaFlotante(resultado.mensaje, "success");
            setTimeout(() => {
                window.location.href = resultado.redirect;
            }, 1000);
        } else {
            mostrarAlertaFlotante(resultado.mensaje, "error");
        }
    } catch (error) {
        mostrarAlertaFlotante("Ocurrió un error al conectar con el servidor.", "error");
    }
});