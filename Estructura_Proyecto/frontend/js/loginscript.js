const parametrosLogin = new URLSearchParams(window.location.search);
const urlRedireccion = parametrosLogin.get("redirect");

const tokenGuardado = localStorage.getItem("token");
if (tokenGuardado) {
    document.body.style.visibility = "hidden";
    fetch("http://127.0.0.1:3000/api/cuenta/perfil", { headers: { "Authorization": `Bearer ${tokenGuardado}`} })
    .then(r => {
        const tipo = JSON.parse(atob(tokenGuardado.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).tipo;
                const pagina = { Administrador: "dashboard.html", Taquilla: "taquilla.html", Validador: "checkin.html" } [tipo] || "cuenta.html";
        if (r.ok) return window.location.replace(pagina);
        localStorage.removeItem("token");
        document.body.style.visibility = "";
    })
    .catch(() => { document.body.style.visibility = "";});
}

function mostrarLogin() {
    document.getElementById("login-section").style.display = "flex";
    document.getElementById("register-section").style.display = "none";
}

function mostrarRegistro() {
    document.getElementById("login-section").style.display = "none";
    document.getElementById("register-section").style.display = "flex";
}

window.mostrarLogin = mostrarLogin;
window.mostrarRegistro = mostrarRegistro;

// INICIO DE SESIÓN
const formLogin = document.getElementById("form-login");

formLogin.addEventListener("submit", async function (e) {
    e.preventDefault();

    const correo = document.getElementById("login-correo").value;
    const contrasena = document.getElementById("login-contrasena").value;
    const recordarme = document.getElementById("recordarme").checked;

    try {
        const respuesta = await fetch(
            "http://127.0.0.1:3000/api/usuarios/login",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    correo,
                    contrasena,
                    recordarme
                })
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            alert(resultado.mensaje);
            return;
        }

        localStorage.setItem("token", resultado.token);
        window.location.href = resultado.destino;

    } catch (error) {
        console.error("Error al iniciar sesión:", error);
        alert("No se pudo conectar con el servidor.");
    }
});

// REGISTRO
const formRegister = document.getElementById("form-register");
const passwordInput = document.getElementById("password");
const confirmPasswordInput = document.getElementById("confirm-password");
const telefonoInput = document.getElementById("telefono");
const telefonoRegistro = inicializarTelefono(telefonoInput);

function validarContrasenas() {
    const pass = passwordInput.value;
    const confirmPass = confirmPasswordInput.value;

    if (confirmPass === "") {
        confirmPasswordInput.classList.remove("is-invalid", "is-valid");
        return false;
    }

    if (pass === confirmPass) {
        confirmPasswordInput.classList.remove("is-invalid");
        confirmPasswordInput.classList.add("is-valid");
        return true;
    } else {
        confirmPasswordInput.classList.remove("is-valid");
        confirmPasswordInput.classList.add("is-invalid");
        return false;
    }
}

passwordInput.addEventListener("input", validarContrasenas);
confirmPasswordInput.addEventListener("input", validarContrasenas);

formRegister.addEventListener("submit", async function (e) {
    e.preventDefault();

    if (!validarContrasenas()) {
        confirmPasswordInput.focus();
        return;
    }

    try {
        await telefonoRegistro.promise;

        if (!esTelefonoValido(telefonoRegistro)) {
            alert("Ingrese un número de teléfono válido para el país seleccionado.");
            telefonoInput.focus();
            return;
        }
    } catch (error) {
        alert("No se pudo cargar la validación del teléfono.");
        return;
    }

    const datos = {
        primerNombre: document.getElementById("pnombre").value,
        segundoNombre: document.getElementById("snombre").value,
        primerApellido: document.getElementById("papellido").value,
        segundoApellido: document.getElementById("sapellido").value,
        telefono: obtenerTelefono(telefonoRegistro),
        correo: document.getElementById("correo").value,
        fechaNacimiento: document.getElementById("fechanac").value,
        genero: document.getElementById("genero").value,
        rtn: document.getElementById("RTN").value,
        contrasena: passwordInput.value
    };

    try {
        const respuesta = await fetch(
            "http://127.0.0.1:3000/api/usuarios/registro",
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(datos)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            alert(resultado.mensaje || "No se pudo registrar el usuario.");
            return;
        }

        alert(resultado.mensaje);
        formRegister.reset();
        telefonoRegistro.setNumber("");
        confirmPasswordInput.classList.remove("is-valid", "is-invalid");
        mostrarLogin();

    } catch (error) {
        console.error("Error al registrar:", error);
        alert("No se pudo conectar con el servidor.");
    }
});
