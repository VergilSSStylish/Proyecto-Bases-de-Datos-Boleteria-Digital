const API = 'http://127.0.0.1:3000/api/admin';
// USUARIOS QUE MUESTRA POR PAGINA
const POR_PAGINA = 10;

let modo = 'clientes';   // 'clientes' | 'encargados'
let datos = [];
let filtrados = [];
let paginaActual = 1;
let roles = [];

const tbody = document.getElementById('lista-clientes');
const paginacion = document.getElementById('paginacion');
const buscador = document.getElementById('buscar-cliente');

//Esta parte se encarga de capturar elementos de la UI y proteger la ruta contra no autenticados
const encabezado = document.getElementById('encabezado-tabla');
const tabClientes = document.getElementById('tab-clientes');
const tabEncargados = document.getElementById('tab-encargados');
const btnCrear = document.getElementById('btn-crear');

const token = localStorage.getItem('token');
if (!token) window.location.href = 'login.html';
//

//
async function pedir(ruta, opciones = {}) {
    const respuesta = await fetch(API + ruta, {
        ...opciones,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`
        }
    });
    if (respuesta.status === 401 || respuesta.status === 403) {
        localStorage.removeItem('token');
        localStorage.removeItem('usuario');
        window.location.href = 'login.html';
        return null;
    }
    const cuerpo = await respuesta.json();
    return { ok: respuesta.ok && cuerpo.exitoso, cuerpo };
}

document.addEventListener('DOMContentLoaded', () => cambiarModo('clientes')); //por defecto se muestra primero la pestania de clientes al cargar la pagina

async function cambiarModo(nuevo) { //controla las pestanias cuando se cambia cliente a encargados y viceversa 
    modo = nuevo;
    buscador.value = '';

    tabClientes.className = 'btn ' + (modo === 'clientes' ? 'btn-primary' : 'btn-outline-primary');
    tabEncargados.className = 'btn ' + (modo === 'encargados' ? 'btn-primary' : 'btn-outline-primary');
    btnCrear.style.display = modo === 'encargados' ? '' : 'none';

    const columnas = modo === 'clientes'
        ? ['ID', 'Nombre', 'Correo electrónico', 'Acciones']
        : ['ID', 'Nombre', 'Correo electrónico', 'Rol', 'Acciones'];
    encabezado.innerHTML = '';
    columnas.forEach(texto => {
        const th = document.createElement('th');
        th.textContent = texto;
        encabezado.appendChild(th);
    });

    mensajeFila('Cargando...');
    await cargarLista();
}

//

tabClientes.addEventListener('click', () => cambiarModo('clientes'));
tabEncargados.addEventListener('click', () => cambiarModo('encargados'));

async function cargarLista() {
    try {
        const r = await pedir(modo === 'clientes' ? '/usuarios' : '/encargados');
        if (!r) return;
        if (!r.ok) throw new Error(r.cuerpo.mensaje || 'Error al cargar la lista.');

        if (modo === 'clientes') {
            datos = r.cuerpo.clientes;
        } else {
            datos = r.cuerpo.encargados;
            roles = r.cuerpo.roles;
            llenarRoles();
        }
        filtrados = datos;
        mostrarPagina(1);
    } catch (error) {
        console.error('Error al cargar lista:', error);
        mensajeFila(error.message);
    }
}

function mensajeFila(texto) {
    tbody.innerHTML = '';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 5;
    td.className = 'text-center';
    td.textContent = texto;
    tr.appendChild(td);
    tbody.appendChild(tr);
}


function crearFila(u) {
    const tr = document.createElement('tr');
    const celdas = modo === 'clientes'
        ? [u.IDUsuario, u.Nombre, u.Correo]
        : [u.IDUsuario, u.Nombre, u.Correo, u.Rol];

    celdas.forEach(texto => {
        const td = document.createElement('td');
        td.textContent = texto;
        tr.appendChild(td);
    });

    const tdAccion = document.createElement('td');
    if (modo === 'clientes') {
        const enlace = document.createElement('a');
        enlace.href = `detallesusuarioadmin.html?id=${encodeURIComponent(u.IDUsuario)}`;
        enlace.className = 'btn btn-outline-primary btn-sm';
        enlace.innerHTML = '<i class="fa-solid fa-eye"></i> Ver';
        tdAccion.appendChild(enlace);
    } else {// SI NO ESTA EN MODO CLIENTES ES PORQUE ESTA EN ENCARGADOS
        const boton = document.createElement('button');
        boton.type = 'button';
        boton.className = 'btn btn-outline-primary btn-sm';
        boton.innerHTML = '<i class="fa-solid fa-eye"></i> Ver';
        boton.addEventListener('click', () => verEncargado(u.IDUsuario));
        tdAccion.appendChild(boton);
    }
    tr.appendChild(tdAccion);
    return tr;
}

function mostrarPagina(pagina){
    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
    paginaActual = Math.min(Math.max(1, pagina), totalPaginas);

    if(filtrados.length === 0){
        mensajeFila('No se encontraron resultados');
    }else{
        tbody.innerHTML = '';
        const inicio = (paginaActual - 1) * POR_PAGINA;
        filtrados.slice(inicio,inicio + POR_PAGINA).forEach(c=> tbody.appendChild(crearFila(c)));
    }
    dibujarPaginacion(totalPaginas);
}


function crearBotonPagina(contenido, clase, deshabilitado, destino) {
    const boton = document.createElement('button');
    boton.className = `btn ${clase} btn-sm`;
    boton.innerHTML = contenido;
    boton.disabled = deshabilitado;
    boton.addEventListener('click', () => mostrarPagina(destino));
    return boton;
}

function dibujarPaginacion(totalPaginas) {
    paginacion.innerHTML = '';

    paginacion.appendChild(crearBotonPagina(
        '<i class="fa-solid fa-chevron-left"></i>',
        'btn-outline-secondary', paginaActual === 1, paginaActual - 1));

    for (let i = 1; i <= totalPaginas; i++) {
        paginacion.appendChild(crearBotonPagina(
            String(i),
            i === paginaActual ? 'btn-primary' : 'btn-outline-secondary',
            false, i));
    }

    paginacion.appendChild(crearBotonPagina(
        '<i class="fa-solid fa-chevron-right"></i>',
        'btn-outline-secondary', paginaActual === totalPaginas, paginaActual + 1));
}

//buscar clientes por nombre o correo
buscador.addEventListener('input', () => {
    const texto = buscador.value.trim().toLocaleLowerCase()
//value: es una propiedad que guarda el texto del usuario (input) en la variable texto
//trim() elimina los espacios innecsarios entre caracteres " Les quedo salvajae el proyecto " ===> "Les quedo salvaje el proyecto" 
//toLocaleLowerCase pasa tod el texto a minuscula ejemplo : "Pedro PicaPiedra" ===> "pedro picapiedra"
     filtrados = datos.filter(u =>
        u.Nombre.toLowerCase().includes(texto) ||
        u.Correo.toLowerCase().includes(texto) ||
        (u.Rol && u.Rol.toLowerCase().includes(texto))
    );
    mostrarPagina(1);
});


//
// Detalle de encargado
const GENEROS = { F: 'Femenino', M: 'Masculino' };

function formatearFecha(texto) {
    if (!texto) return '—';
    const [anio, mes, dia] = String(texto).split(' ')[0].split('T')[0].split('-');
    return `${dia}/${mes}/${anio}`;
}

//Este es el modal para ver los datos del encargado
async function verEncargado(id) {
    try {
        const r = await pedir(`/encargados/${encodeURIComponent(id)}`);
        if (!r) return;
        if (!r.ok) throw new Error(r.cuerpo.mensaje || 'No se pudo cargar el encargado.');

        const e = r.cuerpo.encargado;
        document.getElementById('d-nombre').textContent = e.Nombre;
        document.getElementById('d-telefono').textContent = e.Telefono;
        document.getElementById('d-genero').textContent = GENEROS[e.Genero] || 'No especificado';
        document.getElementById('d-correo').textContent = e.Correo;
        document.getElementById('d-rol').textContent = e.Rol;
        document.getElementById('d-fecha').textContent = formatearFecha(e.FechaReg);
        document.getElementById('d-rtn').textContent = e.RTN || 'No registrado';

        bootstrap.Modal.getOrCreateInstance(document.getElementById('modal-detalle')).show();
    } catch (error) {
        console.error('Error al ver encargado:', error);
        alert(error.message);
    }
}

// ---------- Crear encargado ----------
const formCrear = document.getElementById('form-crear');
const errorCrear = document.getElementById('c-error');
const telefonoInput = document.getElementById('c-telefono');
const telefonoEncargado = inicializarTelefono(telefonoInput);

//MUESTRA LAS OPCCIONES DE LOS ROLES solo hay 2 XD
function llenarRoles() {
    const select = document.getElementById('c-rol');
    select.innerHTML = '';
    roles.forEach(rol => {
        const opcion = document.createElement('option');
        opcion.value = rol.IDTipoUsuario;
        opcion.textContent = rol.Nombre;
        select.appendChild(opcion);
    });
}

//error al crear por si algo sale mal
function mostrarErrorCrear(texto) {
    errorCrear.textContent = texto;
    errorCrear.style.display = texto ? '' : 'none';
}

//cada que se cierre el modal se limpia la info del formulario
document.getElementById('modal-crear').addEventListener('hidden.bs.modal', () => {
    formCrear.reset();
    telefonoEncargado.setNumber('');
    mostrarErrorCrear('');
});

// empaqueta los datos del nuevo encargado para hacer el POST el backend 
formCrear.addEventListener('submit', async (evento) => {
    evento.preventDefault();
    mostrarErrorCrear('');

    try {
        await telefonoEncargado.promise;
        if (!esTelefonoValido(telefonoEncargado)) {
            mostrarErrorCrear('Ingrese un número de teléfono válido para el país seleccionado.');
            telefonoInput.focus();
            return;
        }
    } catch (error) {
        mostrarErrorCrear('No se pudo cargar la validación del teléfono.');
        return;
    }

    //todo lo que se le pedira al usuario
    const valor = id => document.getElementById(id).value.trim();
    const cuerpo = {
        primerNombre: valor('c-pnombre'),
        segundoNombre: valor('c-snombre'),
        primerApellido: valor('c-papellido'),
        segundoApellido: valor('c-sapellido'),
        telefono: obtenerTelefono(telefonoEncargado),
        correo: valor('c-correo'),
        fechaNacimiento: valor('c-fecha'),
        genero: valor('c-genero'),
        rtn: valor('c-rtn'),
        idTipoUsuario: Number(document.getElementById('c-rol').value),
        password: document.getElementById('c-password').value
    };

    // intento de aniadir y validaciones previas
    try {
        const r = await pedir('/encargados', {
            method: 'POST',
            body: JSON.stringify(cuerpo)
        });
        if (!r) return;
        if (!r.ok) {
            mostrarErrorCrear(r.cuerpo.mensaje || 'No se pudo crear el encargado.');
            return;
        }
        // si todo sale bien pues se crea encargado
        bootstrap.Modal.getInstance(document.getElementById('modal-crear')).hide();
        await cargarLista();
    } catch (error) {
        console.error('Error al crear encargado:', error);
        mostrarErrorCrear('Error de conexión con el servidor.');
    }
});