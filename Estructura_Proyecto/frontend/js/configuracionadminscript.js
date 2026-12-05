const API = 'http://127.0.0.1:3000/api/administrador';
const token = localStorage.getItem('token');

if (!token) location.href = 'login.html';

async function api(ruta, opciones = {}) {
    try {
        const res = await fetch(API + ruta, {
            ...opciones,
            headers: {
                'Content-Type': 'application/json',
                ...opciones.headers,
                'Authorization': 'Bearer ' + token
            }
        });

        const resultado = await res.json();

        if (res.status === 401) {
            localStorage.removeItem('token');
            location.href = 'login.html';
            return { ok: false, data: resultado };
        }

        if (!res.ok) {
            console.error('Error del servidor: ', resultado);
        }

        return { ok: res.ok, data: resultado };
    } catch (error) {
        console.error('Error de conexión: ', error);
        return { ok: false, data: { mensaje: 'Error de conexión con el servidor.' } };
    }
}

function mostrarMensaje(elementoId, texto, esError = false) {
    const el = document.getElementById(elementoId);
    if (!el) return;
    el.textContent = texto;
    el.className = `form-feedback mt-3 ${esError ? 'error' : 'ok'}`;
}

document.addEventListener('DOMContentLoaded', () => {
    const telefonoInput = document.getElementById('input-telefono');
    const telefonoPerfil = inicializarTelefono(telefonoInput);

    async function cargarPerfil() {
        const { ok, data: u } = await api('/cuenta/perfil');
        if (!ok || !u) return;

        document.getElementById('name-admin').textContent = u.Nombre;
        document.getElementById('mail-admin').textContent = u.Correo;
        document.getElementById('user-role').textContent = u.Rol;

        document.getElementById('input-pnombre').value = u.PNombre || '';
        document.getElementById('input-papellido').value = u.PApellido || '';
        document.getElementById('input-correo').value = u.Correo || '';
        await telefonoPerfil.promise;

        const telefonoGuardado = u.Telefono || '';
        telefonoPerfil.setNumber(
            /^[0-9]{8}$/.test(telefonoGuardado)
                ? '+504' + telefonoGuardado : telefonoGuardado);
    }

    // Guardar los cambios del perfil
    document.getElementById('form-datos-perfil').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pNombre = document.getElementById('input-pnombre').value.trim();
        const pApellido = document.getElementById('input-papellido').value.trim();
        const correo = document.getElementById('input-correo').value.trim();
        try {
            await telefonoPerfil.promise;
            if (!esTelefonoValido(telefonoPerfil)) {
                mostrarMensaje('msg-perfil', 'Ingrese un número de teléfono válido para el país seleccionado.', true);
                telefonoInput.focus();
                return;
            }
        } catch (error) {
            mostrarMensaje('msg-perfil', 'No se pudo cargar la validación del teléfono.', true);
            return;
        }
        const telefono = obtenerTelefono(telefonoPerfil);

        const { ok, data } = await api('/cuenta/perfil', {
            method: 'PUT',
            body: JSON.stringify({
                pNombre, pApellido, correo, telefono
            })
        });

        mostrarMensaje('msg-perfil', data.mensaje, !ok);
        if (ok) cargarPerfil();
    });

    // Cambiar contraseña
    document.getElementById('form-cambiar-password').addEventListener('submit', async (e) => {
        e.preventDefault();
        const passwordActual = document.getElementById('pass-actual').value;
        const passwordNueva = document.getElementById('pass-nueva').value;
        const passwordConfirmar = document.getElementById('pass-confirmar').value;

        if (passwordNueva !== passwordConfirmar) {
            mostrarMensaje('msg-password', 'Las contraseñas no coinciden.', true);
            return;
        }

        if (passwordActual === passwordNueva) {
            mostrarMensaje('msg-password', 'La nueva contraseña debe ser diferente a la contraseña actual.', true);
            return;
        }

        const { ok, data } = await api('/cuenta/password', {
            method: 'PUT',
            body: JSON.stringify({
                passwordActual, passwordNueva
            })
        });

        mostrarMensaje('msg-password', data.mensaje, !ok);
        if (ok) e.target.reset();
    });

    // Cerrar sesión
    document.getElementById('logout-btn').addEventListener('click', async () => {
        await api('/cuenta/logout', { method: 'POST' });
        localStorage.removeItem('token');
        location.href = 'login.html';
    });

    cargarPerfil();
});

