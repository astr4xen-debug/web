function validarcuenta(e) {
    const usuario = document.getElementById("usuario").value.trim();
    const contrasena = document.getElementById("contraseña").value;

    if (usuario === "" || contrasena === "") {
        alert("Ingresa todos los campos");
        if (e) e.preventDefault();
        return false;
    }

    if (usuario.length < 4 || usuario.length > 25) {
        alert("El usuario debe tener entre 4 y 25 caracteres");
        if (e) e.preventDefault();
        return false;
    }

    return true;
}

function validarUsuarioEnVivo() {
    const inputUsuario = document.getElementById("usuario");
    const errorUsuario = document.getElementById("errorUsuario");
    
    if (!inputUsuario || !errorUsuario) return;

    const valor = inputUsuario.value.trim();
    let mensaje = "";


    if (valor === "") {
        mensaje = "El campo de usuario no puede estar vacío";
    } else if (valor.length < 4 || valor.length > 25) {
        mensaje = "El usuario debe tener entre 4 y 25 caracteres";
    }

    
    if (mensaje !== "") {
        inputUsuario.classList.add("error");
        inputUsuario.classList.remove("noerror");
        errorUsuario.textContent = mensaje;
    } else {
        errorUsuario.textContent = "";
        inputUsuario.classList.remove("error");
        inputUsuario.classList.add("noerror");
    }
}


const campoUsuarioLogin = document.getElementById("usuario");
if (campoUsuarioLogin) {
    campoUsuarioLogin.addEventListener("input", validarUsuarioEnVivo);
}

const formLogin = document.getElementById("formLogin");
if (formLogin) {
    formLogin.addEventListener("submit", function(e) {
        if (!validarcuenta(e)) {
            e.preventDefault();
        }
    });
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
    const formLogin = document.getElementById("formLogin");

    if (formLogin) {
        formLogin.addEventListener("submit", async function(e) {
            e.preventDefault(); 

            const formData = new FormData(formLogin);

            try {
                const respuesta = await fetch("login.php", {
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
    }
});