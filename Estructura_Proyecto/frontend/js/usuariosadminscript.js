const API_URL = 'http://127.0.0.1:3000/api/admin/usuarios';
// USUARIOS QUE MUESTRA POR PAGINA
const POR_PAGINA = 10;
let clientes = [];
let filtrados = [];
let paginaActual = 1;

const tbody = document.getElementById('lista-clientes');
const paginacion = document.getElementById('paginacion');
const buscador = document.getElementById('buscar-cliente');

document.addEventListener('DOMContentLoaded', cargarClientes);

async function cargarClientes() {
    const token = localStorage.getItem('token');
    if(!token){
        window.location.href = 'login.html';
        return;
    }

    try{
        const respuesta = await fetch(API_URL, {
            headers: {Authorization: `Bearer ${token}`}
        });
        const datos = await respuesta.json();

        if(respuesta.status === 401 || respuesta.status === 403){
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            window.location.href = 'login.html';
            return;
        }
        if(!respuesta.ok || !datos.exitoso){
            throw new Error(datos.mensaje || 'Error al cargar los clients');
        }
        
        clientes = datos.clientes;
        filtrados = clientes;
        mostrarPagina(1);
    } catch (error) {
        console.error('Error al cargar clientes', error);
        mensajeFila(error.message);
    }
}

function mensajeFila(texto) {
    tbody.innerHTML = '';
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.className = 'text-center';
    td.textContent = texto;
    tr.appendChild(td);
    tbody.appendChild(tr);
}


function crearFila(c){
    const tr = document.createElement('tr');
    [c.IDUsuario, c.Nombre, c.Correo].forEach(texto =>{
        const td = document.createElement('td');
        td.textContent = texto;
        tr.appendChild(td);
    });

    const tdAccion = document.createElement('td');
    const enlace = document.createElement('a');
    enlace.href = `detallesusuarioadmin.html?id=${encodeURIComponent(c.IDUsuario)}`;
    enlace.className = 'btn btn-outline-primary btn-sm';
    enlace.innerHTML = '<i class="fa-solid fa-eye"></i> Ver';
    tdAccion.appendChild(enlace);
    tr.appendChild(tdAccion);
    return tr;
}

function mostrarPagina(pagina){
    const totalPaginas = Math.max(1, Math.ceil(filtrados.length / POR_PAGINA));
    paginaActual = Math.min(Math.max(1, pagina), totalPaginas);

    if(filtrados.length === 0){
        mensajeFila('No se encontraron Clientes');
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
    filtrados = clientes.filter(c =>
        c.Nombre.toLocaleLowerCase().includes(texto) || c.Correo.toLowerCase().includes(texto)
    );
    mostrarPagina(1);
});