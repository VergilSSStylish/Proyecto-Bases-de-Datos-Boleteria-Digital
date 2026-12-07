const API_URL = 'http://127.0.0.1:3000/api/admin/usuarios/';

// ESTADOS DE LA DEVOLUCION Y GÉNEROS de acuerdo con la BD,
const ESTADOS_DEVOLUCION = {0: 'Pendiente', 1: 'Procesada', 2: 'Rechazada'};
const GENEROS = { F: 'Femenino', M: 'Masculino' };

document.addEventListener('DOMContentLoaded', cargarDetalle);

async function cargarDetalle(){
    const token = localStorage.getItem('token');
    if(!token){
        window.location.href = 'login.html';
        return;
    }

     const id = new URLSearchParams(window.location.search).get('id');
            if (!id) {
                alert('No se indicó el usuario.');
                window.location.href = 'usuariosadmin.html';
            return;
            }

    try{
        const respuesta = await fetch(API_URL + encodeURIComponent(id), {
           headers: { Authorization: `Bearer ${token}` }
        });

        const datos = await respuesta.json();

        if(respuesta.status === 401 || respuesta.status === 403){
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            window.location.href = 'login.html';
            return;
        }
        if(!respuesta.ok || !datos.exitoso){
            throw new Error(datos.mensaje || 'Error al cargar el usuario.');
        }

        mostrarUsuario(datos.usuario);
        mostrarTickets(datos.tickets);
        mostrarDevoluciones(datos.devoluciones);
    }catch(error){
        console.error('Error en detalle de usuario', error);
        alert(error.message);
    }

}

function formatearFecha(texto){
    if(!texto) return '-';
    const [anio, mes, dia] = String(texto).split(' ')[0].split('-');     //lo siento chicos, tengo el teclado en ingles
    return `${dia}/${mes}/${anio}`;
}

function formatearMonto(valor) {
    return `L ${Number(valor).toLocaleString('es-HN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
}

function mostrarUsuario(u){
    document.getElementById('u-nombre').textContent = u.Nombre;
    document.getElementById('u-telefono').textContent = u.Telefono;
    document.getElementById('u-correo').textContent = u.Correo;
    document.getElementById('u-genero').textContent = GENEROS[u.Genero] || 'No especificado';
    document.getElementById('u-fecha').textContent = formatearFecha(u.FechaReg);
}

// Llena un <tbody> con filas; cada fila es un arreglo de textos
function llenarTabla(idTbody, filas, columnas, mensajeVacio){
    const tbody = document.getElementById(idTbody);
    tbody.innerHTML = '';

    if(!filas.length){
        const tr = document.createElement('tr');
        const td = document.createElement('td');
        td.colSpan = columnas;
        td.className = 'tabla-vacia';
        td.textContent = mensajeVacio;
        tr.appendChild(td);
        tbody.appendChild(tr);
        return;
    }   

    filas.forEach(celdas => {
        const tr = document.createElement('tr');
        celdas.forEach(texto => {
            const td = document.createElement('td');
            td.textContent = texto;
            tr.appendChild(td);
        });
        tbody.appendChild(tr);
    });
}

function mostrarTickets(tickets) {
    const filas = tickets.map(t => [
        t.Codigo,
        t.Evento,
        formatearFecha(t.FechaEvento),
        t.Zona,
        formatearMonto(t.Precio),
        formatearFecha(t.FechaCompra),
        t.EstadoOrden
    ]);
    llenarTabla('tabla-tickets', filas, 7, 'Este cliente no ha comprado tickets.');
}

function mostrarDevoluciones(devoluciones){
    const filas = devoluciones.map(d=> [
        d.Codigo,
        d.Evento,
        formatearFecha(d.FechaDevolucion),
        d.Motivo,
        formatearMonto(d.MontoReembolsado),
        ESTADOS_DEVOLUCION[d.Estado] || `Estado ${d.Estado}`
    ]);
    llenarTabla('tabla-devoluciones', filas, 6, 'Este cliente no tiene devoluciones.');
}