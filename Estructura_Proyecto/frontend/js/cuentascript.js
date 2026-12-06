
// PARTE DE OMAR
const API = 'http://127.0.0.1:3000/api';//oj
const token = localStorage.getItem('token');

// Si no hay token, regresar al login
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
            return null;
        }

        if (!res.ok) {
            console.error('Error del servidor:', resultado);
            return null;
        }

        return resultado;

    } catch (error) {
        console.error('Error de conexión:', error);
        return null;
    }
}

async function apiPut(ruta, body) {
    try {
        const res = await fetch(API + ruta, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': 'Bearer ' + token
            },
            body: JSON.stringify(body)
        });

        const data = await res.json();

        if (res.status === 401) {
            localStorage.removeItem('token');
            location.href = 'login.html';
            return {
                ok: false,
                data
            };
        }

        return {
            ok: res.ok,
            data
        };

    } catch (error) {
        console.error('Error de conexión: ', error);
        return {
            ok: false,
            data: {
                mensaje: 'Error de conexión con el servidor.'
            }
        }
    }
}

function mostrarMensaje(id, texto, esError = false) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = texto;
    el.style.color = esError ? '#dc3545' : '#198754'
}

document.addEventListener("DOMContentLoaded", () => {
    const btnOpenModal = document.getElementById("btn-add-payment");
    const paymentModal = document.getElementById("payment-modal");
    const btnCloseModal = document.getElementById("btn-close-payment-modal");
    const btnCancel = document.getElementById("btn-cancel-payment");
    const paymentForm = document.getElementById("add-payment-form");

    const cardNumberInput = document.getElementById("card-number");
    const cardExpiryInput = document.getElementById("card-expiry");

    btnOpenModal.addEventListener("click", () => {
        paymentModal.classList.add("active");
    });

    function cerrarModal() {
        paymentModal.classList.remove("active");
        paymentForm.reset();
    }

    // Mostrar una vista previa de los tickets comprados
    async function cargarTicketsPreview() {
        const lista = document.getElementById('preview-tickets-list');

        if (!lista) return;

        const resultado = await api('/tickets');

        if (!resultado) {
            lista.textContent = 'No se pudieron cargar los tickets.';
            return;
        }

        const tickets = resultado.tickets || [];

        lista.innerHTML = '';

        if (tickets.length === 0) {
            lista.textContent = 'Todavía no tienes tickets comprados.';
            return;
        }

        // Mostrar solamente los primeros 3 tickets
        console.log(tickets);
        tickets.slice(0, 3).forEach(ticket => {

            const tarjeta = document.createElement('div');
            tarjeta.classList.add('payment-item');

            const fecha = ticket.Fecha
                ? new Date(ticket.Fecha + 'T00:00:00').toLocaleDateString('es-HN')
                : 'Fecha no disponible';

            tarjeta.innerHTML = `
                <div class="payment-details">
                    <i class="fa-solid fa-ticket payment-icon"></i>
                    <div>
                        <p class="payment-title">
                            ${ticket.Titulo || 'Evento sin nombre'}
                        </p>
                        <span class="payment-expiry">
                            ${fecha} • ${ticket.NombreRecinto || 'Recinto no disponible'}
                        </span>
                        <span class="payment-expiry">
                            ${ticket.NombreZona || 'Zona no disponible'}
                        </span>
                    </div>
                </div>
            `;

            lista.appendChild(tarjeta);

        });
    }

    async function cargarFacturas() {
        const lista = document.getElementById('invoice-history-list');
        const resultado = await api('/facturas');

        if (!resultado) {
            lista.textContent = 'No se pudieron cargar las facturas';
            return;
        }

        const facturas = resultado.facturas || [];
        lista.replaceChildren();

        if (facturas.length === 0) {
            lista.textContent = 'TodavIa no tienes facturas';
            return;
        }

        facturas.forEach(factura => {
            const fila = document.createElement('div');
            fila.className = 'payment-item';

            const detalle = document.createElement('div');
            detalle.className = 'payment-details';

            const icono = document.createElement('i');
            icono.className = 'fa-solid fa-file-invoice payment-icon';

            const texto = document.createElement('div');
            const numero = document.createElement('p');
            numero.className = 'payment-title';
            numero.textContent = factura.NumeroFactura || 'Factura';

            const resumen = document.createElement('span');
            resumen.className = 'payment-expiry';
            const fecha = String(factura.FechaEmision || '').slice(0, 10) || 'Fecha no disponible';
            resumen.textContent = `${fecha} · Total: L ${Number(factura.Total || 0).toFixed(2)}`;

            texto.append(numero, resumen);
            detalle.append(icono, texto);

            const enlace = document.createElement('a');
            enlace.className = 'btn-history';
            enlace.href = `factura.html?idFactura=${encodeURIComponent(factura.IDFactura)}`;
            enlace.textContent = 'Ver factura';

            fila.append(detalle, enlace);
            lista.appendChild(fila);
        });
    }

    async function cargaHistorial() {
        const eventos = document.getElementById('history-events-list');
        const devoluciones = document.getElementById('history-refunds-list');
        const resultado = await api('/tickets/historial');
        if (!resultado) {
            eventos.textContent = 'No se puede cargar el historial.';
            return;
        }
        const crear = (etiqueta, clase, texto) => {
            const e = document.createElement(etiqueta);
            e.className = clase;
            if (texto) e.textContent = texto;
            return e;
        };

        const fecha = (f) => new Date(f.length === 10 ? `${f}T00:00:00` : f.replace(' ', 'T')).toLocaleDateString('es-HN', { day: 'numeric', month: 'short', year: 'numeric' });

        const grupos = {};
        resultado.historial.forEach(b => (grupos[b.IDEvento] = grupos[b.IDEvento] || []).push(b));
        eventos.replaceChildren();
        if (!resultado.historial.length) eventos.textContent = 'Todavia no tienes eventos pasados.';
        Object.values(grupos).forEach(boletos => {
            const b = boletos[0];
            const asistido = boletos.some(x => x.Estado === 'Utilizado');
            const tarjeta = crear('div', `purchased-ticket-item history-item${asistido ? '' : ' no-asistido'}`)
            const principal = crear('div', 'ticket-main');
            principal.append(
                crear('span', `badge-status ${asistido ? 'active' : 'expired'}`, asistido ? 'Asistido' : 'No asistido'),
                crear('h3', 'ticket-event-name', b.Titulo),
                crear('p', 'ticket-meta', `${fecha(b.Fecha)} • ${b.NombreRecinto}`));
            const lista = crear('div', 'history-boletos');
            boletos.forEach(x => {
                const fila = crear('div', 'history-boleto');
                const quien = x.EsAcompanante ? `Acompañante: ${x.NombreAcompanante}` : 'Titular';
                fila.append(crear('span', 'badge-zone', `${x.NombreZona} · ${quien}`),
                    crear('span', `badge-status ${x.Estado === 'Utilizado' ? 'used' : 'expired'}`, x.Estado));
                lista.appendChild(fila);
            });
            principal.appendChild(lista);
            tarjeta.appendChild(principal);
            eventos.appendChild(tarjeta);
        });

        devoluciones.replaceChildren();
        if (!resultado.devoluciones.length) devoluciones.textContent = 'No tienes devoluciones.';
        resultado.devoluciones.forEach(d => {
            const fila = crear('div', 'payment-item');
            const detalle = crear('div', 'payment-details');
            const texto = crear('div', '');
            texto.append(crear('p', 'payment-title', `${d.Titulo} · ${d.NombreZona}`),
                crear('span', 'payment-expiry',
                    `Reembolso L ${Number(d.MontoReembolsado).toFixed(2)} · solicitada el ${fecha(d.FechaDevolucion)}`));
            detalle.append(crear('i', 'fa-solid fa-rotate-left payment-icon'), texto);
            fila.appendChild(detalle);
            devoluciones.appendChild(fila);
        });
    }

    btnCloseModal.addEventListener("click", cerrarModal);
    btnCancel.addEventListener("click", cerrarModal);

    paymentModal.addEventListener("click", (e) => {
        if (e.target === paymentModal) {
            cerrarModal();
        }
    });

    cardNumberInput.addEventListener("input", (e) => {
        let value = e.target.value.replace(/\D/g, "");
        value = value.replace(/(.{4})/g, "$1 ").trim();
        e.target.value = value;
    });

    cardExpiryInput.addEventListener("input", (e) => {
        let value = e.target.value.replace(/\D/g, "");
        if (value.length >= 3) {
            value = value.slice(0, 2) + "/" + value.slice(2, 4);
        }
        e.target.value = value;
    });

    // Tarjetas
    const iconos = { visa: 'fa-cc-visa', mastercard: 'fa-cc-mastercard' };

    async function cargarTarjetas() {
        const tarjetas = await api('/cuenta/metodos-pago');
        if (!tarjetas) return;
        const lista = document.getElementById('payment-methods-list');
        lista.innerHTML = '';

        if (tarjetas.length === 0) {
            lista.innerHTML = '<p class="payment-expiry">No tienes métodos de pago guardados.</p>';
            return;
        }

        tarjetas.forEach(t => {
            const clave = t.Marca.toLowerCase();
            const icono = iconos[clave] ? 'fa-brands ' + iconos[clave] : 'fa-solid fa-credit-card';
            const mes = String(t.MesExp).padStart(2, '0');
            const anio = String(t.AnioExp).slice(-2);
            lista.insertAdjacentHTML('beforeend', `
                <div class="payment-item">
                    <div class="payment-details">
                        <i class="${icono} payment-icon"></i>
                        <div>
                            <p class="payment-title">${t.Marca} terminada en •••• ${t.Ultimos4}</p>
                            <span class="payment-expiry">Expira: ${mes}/${anio}</span>
                        </div>
                    </div>
                    <button type="button" class="btn-icon-delete" data-id="${t.IDTarjeta}" title="Eliminar método">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>`);
        });
    }

    // Eliminar tarjeta
    document.getElementById('payment-methods-list').addEventListener('click', async (e) => {
        const btn = e.target.closest('.btn-icon-delete');
        if (!btn) return;
        if (!confirm('¿Eliminar esta tarjeta?')) return;
        const r = await api('/cuenta/metodos-pago/' + btn.dataset.id, { method: 'DELETE' });
        if (r && r.mensaje === 'Método de pago eliminado') {
            cargarTarjetas();
        } else {
            alert(r?.mensaje || 'No se pudo eliminar la tarjeta');
        }
    });

    paymentForm.addEventListener("submit", async (e) => {
        e.preventDefault();
        const datos = {
            titular: document.getElementById('card-holder').value,
            numero: cardNumberInput.value,
            expiracion: cardExpiryInput.value
            // el CVV NO se envía ni se guarda
        };
        const r = await api('/cuenta/metodos-pago', { method: 'POST', body: JSON.stringify(datos) });
        if (r && r.IDTarjeta) {
            cerrarModal();
            cargarTarjetas();
        } else {
            alert(r?.mensaje || 'No se pudo guardar la tarjeta');
        }
    });

    //PARTE DE OMAR
    // Cerrar sesión
    document.getElementById('btn-logout').addEventListener('click', async () => {
        await api('/cuenta/logout', { method: 'POST' });
        localStorage.removeItem('token');
        location.href = 'index.html';
    });

    // TODO LA LOICA DE ELIMINAR LA CUENTA
    const deleteModal = document.getElementById('delete-modal');
    const deleteForm = document.getElementById('delete-account-form');
    const deleteError = document.getElementById('delete-error');

    function cerrarDeleteModal() {
        deleteModal.classList.remove('active');
        deleteForm.reset();
        deleteError.style.display = 'none';
    }

    document.getElementById('btn-delete-account').addEventListener('click', () => {
        deleteModal.classList.add('active');
    });
    document.getElementById('btn-close-delete-modal').addEventListener('click', cerrarDeleteModal);
    document.getElementById('btn-cancel-delete').addEventListener('click', cerrarDeleteModal);
    deleteModal.addEventListener('click', (e) => {
        if (e.target === deleteModal) cerrarDeleteModal();
    });

    deleteForm.addEventListener('submit', async (e) => {
        e.preventDefault();
        deleteError.style.display = 'none';

        try {
            const res = await fetch(API + '/cuenta', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token
                },
                body: JSON.stringify({ password: document.getElementById('delete-password').value })
            });
            const r = await res.json();

            if (!res.ok) {
                deleteError.textContent = r.mensaje || 'No se pudo eliminar la cuenta.';
                deleteError.style.display = '';
                return;
            }

            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            location.href = 'index.html';
        } catch (error) {
            console.error('Error al eliminar cuenta:', error);
            deleteError.textContent = 'Error de conexión con el servidor.';
            deleteError.style.display = '';
        }
    });

    // inicializar el selector de telefono
    const telefonoInput = document.getElementById('input-telefono');
    const telefonoPerfil = inicializarTelefono(telefonoInput);

    //cargar datos actuales del perfil
    async function cargarPerfil() {
        const u = await api('/cuenta/perfil/');
        if (!u) return;

        document.getElementById('profile-name').textContent = u.Nombre;
        document.getElementById('profile-email').textContent = u.Correo;

        document.getElementById('input-pnombre').value = u.PNombre || '';
        document.getElementById('input-papellido').value = u.PApellido || '';
        document.getElementById('input-correo').value = u.Correo || '';
        await telefonoPerfil.promise;
        const telefonoGuardado = u.Telefono || '';
        telefonoPerfil.setNumber(
            /^[0-9]{8}$/.test(telefonoGuardado)
                ? '+504' + telefonoGuardado
                : telefonoGuardado
        );
    }

    //guardar/submit cambios del perfil
    document.getElementById('form-datos-perfil').addEventListener('submit', async (e) => {
        e.preventDefault();
        const pNombre = document.getElementById('input-pnombre').value.trim();
        const pApellido = document.getElementById('input-papellido').value.trim();
        const correo = document.getElementById('input-correo').value.trim();
        try {
            await telefonoPerfil.promise;

            if (!esTelefonoValido(telefonoPerfil)) {
                mostrarMensaje('msg-perfil', 'Ingrese un número de teléfono válido para el país seleccionado', true);
                telefonoInput.focus();
                return;
            }
        } catch (error) {
            mostrarMensaje('msg-perfil', 'No se pudo cargar la validación del teléfono', true);
            return;
        }

        const telefono = obtenerTelefono(telefonoPerfil);

        const { ok, data } = await apiPut('/cuenta/perfil', {
            pNombre, pApellido, correo, telefono
        });

        mostrarMensaje('msg-perfil', data.mensaje, !ok);
        if (ok) cargarPerfil(); // Actualiza el encabezado al instante
    });

    //cambiar contraseña
    document.getElementById('form-cambiar-password').addEventListener('submit', async (e) => {
        e.preventDefault();
        const passwordActual = document.getElementById('pass-actual').value;
        const passwordNueva = document.getElementById('pass-nueva').value;
        const passwordConfirmar = document.getElementById('pass-confirmar').value;

        if (passwordNueva !== passwordConfirmar) {
            mostrarMensaje('msg-password', 'Las contraseñas nuevas no coinciden.', true);
            return;
        }

        if (passwordActual === passwordNueva) {
            mostrarMensaje('msg-password', 'La nueva contraseña debe ser diferente a la actual.', true);
            return;
        }

        const { ok, data } = await apiPut('/cuenta/password', {
            passwordActual, passwordNueva
        });

        mostrarMensaje('msg-password', data.mensaje, !ok);
        if (ok) e.target.reset();
    });

    // Al cargar la página SIEMPRE PASARA ESO
    cargarPerfil();
    cargarTarjetas();
    cargarTicketsPreview();
    cargarFacturas();
    cargaHistorial();
});