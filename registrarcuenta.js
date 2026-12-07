function cuenta() {
    var nombre, apellidos, usuario, contraseña, correo;
    var telefono, estado, sexo, confirmar;

    nombre = document.getElementById("nombre").value.trim();
    apellidos = document.getElementById("apellidos").value.trim();
    usuario = document.getElementById("usuario").value.trim();
    contraseña = document.getElementById("contraseña").value;
    correo = document.getElementById("correo").value.trim();
    telefono = document.getElementById("telefono").value.trim();
    estado = document.getElementById("Estado").value;
    sexo = document.querySelector('input[name="sexo"]:checked');
    confirmar = document.getElementById("confirmarDatos");

    var expresionCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var expresionNombre = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/;
    var expresionTelefono = /^[0-9]{10}$/;

    document.querySelectorAll("small").forEach(function(error) {
        error.textContent = "";
    });

    document.querySelectorAll("input, select").forEach(function(campo) {
        campo.classList.remove("error", "noerror");
    });

    if (nombre === "") { mostrarError("nombre", "Ingresa tu nombre"); return false; }
    if (apellidos === "") { mostrarError("apellidos", "Ingresa tus apellidos"); return false; }
    if (usuario === "") { mostrarError("usuario", "Ingresa tu usuario"); return false; }
    if (contraseña === "") { mostrarError("contraseña", "Ingresa tu contraseña"); return false; }
    if (correo === "") { mostrarError("correo", "Ingresa tu correo"); return false; }
    if (telefono === "") { mostrarError("telefono", "Ingresa tu teléfono"); return false; }

    if (!expresionNombre.test(nombre)) { mostrarError("nombre", "El nombre solo debe contener letras"); return false; }
    if (nombre.length > 40) { mostrarError("nombre", "El limite de letras es de 40"); return false; }
    if (!expresionNombre.test(apellidos)) { mostrarError("apellidos", "Los apellidos solo deben contener letras"); return false; }
    if (apellidos.length > 40) { mostrarError("apellidos", "El limite de letras es de 40"); return false; }
    if (usuario.length < 4 || usuario.length > 25) { mostrarError("usuario", "El usuario debe tener entre 4 y 25 caracteres"); return false; }
    if (contraseña.length < 8 || contraseña.length > 25) { mostrarError("contraseña", "La contraseña debe tener entre 8 y 25 caracteres"); return false; }
    if (correo.length >= 50) { mostrarError("correo", "El correo es muy largo"); return false; }
    if (!expresionCorreo.test(correo)) { mostrarError("correo", "El correo no es válido"); return false; }
    if (!expresionTelefono.test(telefono)) { mostrarError("telefono", "El teléfono debe tener 10 numeros"); return false; }
    if (estado === "") { mostrarError("Estado", "Selecciona tu estado"); return false; }

    if (!sexo) {
        mostrarAlertaFlotante("Selecciona tu sexo", "error");
        return false;
    }

    if (!confirmar.checked) {
        mostrarAlertaFlotante("Debes confirmar los datos para crear tu cuenta", "error");
        return false;
    }

    return true;
}

function mostrarError(id, mensaje) {
    var campo = document.getElementById(id);
    var error;

    if (id === "contraseña") {
        error = document.getElementById("erorrContra");
    } else {
        error = document.getElementById("error" + id.charAt(0).toUpperCase() + id.slice(1));
    }

    campo.classList.add("error");
    campo.classList.remove("noerror");
    error.textContent = mensaje;
}

function validacion(id) {
    var campo = document.getElementById(id);
    var valor = campo.value.trim();
    var expresionCorreo = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    var expresionNombre = /^[a-zA-ZáéíóúÁÉÍÓÚüÜñÑ\s]+$/;
    var expresionTelefono = /^[0-9]{10}$/;

    var mensaje = "";

    if (valor === "") {
        mensaje = "Este campo es obligatorio";
    } else if ((id === "nombre" || id === "apellidos") && !expresionNombre.test(valor)) {
        mensaje = "Solo se permiten letras";
    } else if ((id === "nombre" || id === "apellidos") && valor.length > 40) {
        mensaje = "El limite de letras es de 40";
    } else if (id === "usuario" && (valor.length < 4 || valor.length > 25)) {
        mensaje = "El usuario debe tener entre 4 y 25 caracteres";
    } else if (id === "contraseña" && (valor.length < 8 || valor.length > 25)) {
        mensaje = "La contraseña debe tener entre 8 y 25 caracteres";
    } else if (id === "correo" && valor.length >= 50) {
        mensaje = "El correo es muy largo";
    } else if (id === "correo" && !expresionCorreo.test(valor)) {
        mensaje = "El correo no es válido";
    } else if (id === "telefono" && !expresionTelefono.test(valor)) {
        mensaje = "El teléfono debe tener 10 numeros";
    }

    if (mensaje !== "") {
        mostrarError(id, mensaje);
    } else {
        var error;

        if (id === "contraseña") {
            error = document.getElementById("erorrContra");
        } else {
            error = document.getElementById("error" + id.charAt(0).toUpperCase() + id.slice(1));
        }

        error.textContent = "";
        campo.classList.remove("error");
        campo.classList.add("noerror");
    }
}

/* ---------- ALERTA FLOTANTE (misma que en el login) ---------- */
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

/* ---------- LISTENERS DE VALIDACIÓN EN VIVO ---------- */
var campos = ["nombre", "apellidos", "usuario", "contraseña", "correo", "telefono"];

campos.forEach(function(id) {
    document.getElementById(id).addEventListener("input", function() {
        validacion(id);
    });
});

document.getElementById("Estado").addEventListener("change", function() {
    if (this.value === "") {
        mostrarError("Estado", "Selecciona tu estado");
    } else {
        this.classList.remove("error");
        this.classList.add("noerror");
        document.getElementById("errorEstado").textContent = "";
    }
});

/* ---------- DIÁLOGO DE LLAVE DE ADMIN ---------- */
const radioAdmin = document.getElementById("rolAdmin");
const radioUsuario = document.getElementById("rolUsuario");
const dialogoLlave = document.getElementById("llaveAcceso");
const inputLlave = document.querySelector(".acceso input[type='password']");
const btnConfirmar = document.querySelector(".acceso .confirmacion");
const btnCancelar = document.querySelector(".cerrar .cancelacion");

const CLAVE_ADMIN_SECRETA = "12345";

if (radioAdmin) {
    radioAdmin.addEventListener("change", function() {
        if (this.checked) {
            dialogoLlave.showModal();
            inputLlave.value = "";
            inputLlave.focus();
        }
    });
}

if (btnConfirmar) {
    btnConfirmar.addEventListener("click", function(e) {
        e.preventDefault();

        if (inputLlave.value === CLAVE_ADMIN_SECRETA) {
            radioAdmin.checked = true;
            dialogoLlave.close();
        } else {
            mostrarAlertaFlotante("Llave de acceso incorrecta", "error");
            inputLlave.value = "";
            inputLlave.focus();
        }
    });
}

if (btnCancelar) {
    btnCancelar.addEventListener("click", function() {
        if (radioUsuario) {
            radioUsuario.checked = true;
        }
        dialogoLlave.close();
    });
}

if (dialogoLlave) {
    dialogoLlave.addEventListener("cancel", function() {
        if (radioUsuario) {
            radioUsuario.checked = true;
        }
    });
}

/* ---------- ENVÍO DEL FORMULARIO ---------- */
document.addEventListener("DOMContentLoaded", function() {
    const formRegistro = document.getElementById("formRegistro");

    if (!formRegistro) return;

    formRegistro.addEventListener("submit", async function(e) {
        e.preventDefault();

        if (!cuenta()) return;

        const formData = new FormData(formRegistro);

        try {
            const respuesta = await fetch("registrar.php", {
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
            mostrarAlertaFlotante("Ocurrió un error al conectar con el servidor.", "error");
        }
    });
});
