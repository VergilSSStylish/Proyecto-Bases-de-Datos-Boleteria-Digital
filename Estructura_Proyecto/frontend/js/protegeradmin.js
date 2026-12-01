const API_ADMIN = 'http://127.0.0.1:3000/api/admin/dashboard';

// Ocultar la página mientras se comprueba la sesion
//hay que hacer un verificarAdmin.js en el backend que compruebe el rol pq no puede depender solo del frontend
//este solo maneja lo visual o las pantallas o no sé ustedes, luego les pregunto :P
document.documentElement.style.visibility = 'hidden';

async function verificarSesionAdmin() {
    const token = localStorage.getItem('token');

    if (!token) {
        window.location.replace('../pantallas/login.html');
        return;
    }

    try {
        const respuesta = await fetch(API_ADMIN, {
            method: 'GET',
            headers: {
                Authorization: `Bearer ${token}`
            },
            cache: 'no-store'
        });

        if (respuesta.status === 401 || respuesta.status === 403) {
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');

            window.location.replace('../pantallas/login.html');
            return;
        }

        if (!respuesta.ok) {
            throw new Error('No se pudo verificar la sesión.');
        }

        document.documentElement.style.visibility = 'visible';

    } catch (error) {
        console.error('Error al verificar la sesión:', error);
        window.location.replace('../pantallas/login.html');
    }
}

window.addEventListener('pageshow', verificarSesionAdmin);