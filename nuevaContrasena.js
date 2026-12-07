
function validarContrasena(e) {
    const contrasena = document.getElementById("contrasena").value;
    const confirmar = document.getElementById("confirmar").value;

    if (contrasena === "" || confirmar === "") {
        mostrarAlertaFlotante("Ingresa todos los campos");
        if (e) e.preventDefault();
        return false;
    }

    if (contrasena.length < 8) {
        mostrarAlertaFlotante("La contraseña debe tener al menos 8 caracteres");
        if (e) e.preventDefault();
        return false;
    }

    if (contrasena !== confirmar) {
        mostrarAlertaFlotante("Las contraseñas no coinciden");
        if (e) e.preventDefault();
        return false;
    }

    return true;
}


function validarContrasenaEnVivo() {
    const inputContrasena = document.getElementById("contrasena");
    const errorContrasena = document.getElementById("errorContrasena");

    if (!inputContrasena || !errorContrasena) return;

    const valor = inputContrasena.value;
    let mensaje = "";

    if (valor === "") {
        mensaje = "El campo de contraseña no puede estar vacío";
    } else if (valor.length < 8) {
        mensaje = "La contraseña debe tener al menos 8 caracteres";
    }

    if (mensaje !== "") {
        inputContrasena.classList.add("error");
        inputContrasena.classList.remove("noerror");
        errorContrasena.textContent = mensaje;
    } else {
        errorContrasena.textContent = "";
        inputContrasena.classList.remove("error");
        inputContrasena.classList.add("noerror");
    }
}


function validarConfirmarEnVivo() {
    const inputContrasena = document.getElementById("contrasena");
    const inputConfirmar = document.getElementById("confirmar");
    const errorConfirmar = document.getElementById("errorConfirmar");

    if (!inputConfirmar || !errorConfirmar) return;

    const valor = inputConfirmar.value;
    let mensaje = "";

    if (valor === "") {
        mensaje = "Confirma tu nueva contraseña";
    } else if (valor !== inputContrasena.value) {
        mensaje = "Las contraseñas no coinciden";
    }

    if (mensaje !== "") {
        inputConfirmar.classList.add("error");
        inputConfirmar.classList.remove("noerror");
        errorConfirmar.textContent = mensaje;
    } else {
        errorConfirmar.textContent = "";
        inputConfirmar.classList.remove("error");
        inputConfirmar.classList.add("noerror");
    }
}


const campoContrasena = document.getElementById("contrasena");

if (campoContrasena) {
    campoContrasena.addEventListener("input", function() {
        validarContrasenaEnVivo();
        validarConfirmarEnVivo();
    });
}

const campoConfirmar = document.getElementById("confirmar");

if (campoConfirmar) {
    campoConfirmar.addEventListener("input", validarConfirmarEnVivo);
}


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


document.addEventListener("DOMContentLoaded", function() {
    const btnCambiar = document.getElementById("btnCambiar");
    const formNueva = document.getElementById("formNueva");

    if (btnCambiar && formNueva) {
        btnCambiar.addEventListener("click", async function(e) {

            if (!validarContrasena(e)) {
                return;
            }

            const formData = new FormData(formNueva);

            try {
                const respuesta = await fetch("nueva_contrasena.php", {
                    method: "POST",
                    body: formData
                });

                const resultado = await respuesta.json();

                if (resultado.status === "success") {
                    mostrarAlertaFlotante(resultado.mensaje, "success");

                    setTimeout(() => {
                        window.location.href = resultado.redirect;
                    }, 1200);

                } else {
                    mostrarAlertaFlotante(resultado.mensaje, "error");
                }

            } catch (error) {
                mostrarAlertaFlotante(
                    "Ocurrió un error al conectar con el servidor.",
                    "error"
                );
            }
        });
    }
});

console.log("JavaScript cargado");

console.log(document.getElementById("contrasena"));
console.log(document.getElementById("confirmar"));