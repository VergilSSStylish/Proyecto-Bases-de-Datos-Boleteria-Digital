const API_URL = 'http://127.0.0.1:3000/api';

const elementos = {
    listaCategorias: document.getElementById('lista-categorias'),
    formularioCategoria: document.getElementById('form-crear-categoria'),
    nombreCategoria: document.getElementById('nombre-categoria'),
    descripcionCategoria: document.getElementById('descripcion-categoria'),
    guardarCategoria: document.getElementById('guardar-categoria'),

    modalEditarCategoria: document.getElementById('modalEditarCategoria'),
    formularioEditarCategoria: document.getElementById('form-editar-categoria'),
    idEditarCategoria: document.getElementById('editar-id-categoria'),
    nombreEditarCategoria: document.getElementById('editar-nombre-categoria'),
    descripcionEditarCategoria: document.getElementById('editar-descripcion-categoria'),
    
    listaEventos: document.getElementById('lista-eventos'),
    buscarEvento: document.getElementById('buscar-evento'),
    filtroEstadoEvento: document.getElementById('filtro-estado-evento'),


    categoriasCrear: document.getElementById('categorias-crear'),
    categoriasEditar: document.getElementById('categorias-editar'),
    recintoCrear: document.getElementById('crear-recinto'),
    recintoEditar: document.getElementById('editar-recinto'),

        // Elementos del formulario de edición
    formularioEditarEvento: document.getElementById('form-editar-evento'),
    nombreEditar: document.getElementById('editar-nombre'),
    descripcionEditar: document.getElementById('editar-descripcion'),
    fechaEditar: document.getElementById('editar-fecha'),
    horaInicioEditar: document.getElementById('editar-hora-inicio'),
    horaFinEditar: document.getElementById('editar-hora-fin'),
    edadEditar: document.getElementById('editar-edad'),
    vestimentaEditar: document.getElementById('editar-vestimenta'),
    estadoEditar: document.getElementById('editar-estado'),
    acompanantesEditar: document.getElementById('editar-acompanantes'),
    maxAcompanantesEditar: document.getElementById('editar-max-acompanantes'),
    guardarEdicion: document.getElementById('guardar-edicion'),


    guardarEvento: document.getElementById('guardar-evento'),
formularioEvento: document.getElementById('form-crear-evento'),
};

let idEventoEditar = null;
let idEventoEliminar = null;


elementos.formularioEditarCategoria.addEventListener(
    'submit',
    guardarEdicionCategoria
);

function obtenerToken() {
    return localStorage.getItem('token');
}


function escaparHTML(texto) {
    return String(texto ?? '').replace(/[&<>"']/g, caracter => ({
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    })[caracter]);
}

// Cargar categorías
async function cargarCategorias() {
    try {
        const respuesta = await fetch(`${API_URL}/categorias`);
        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'No se pudieron cargar las categorías.');
        }

        mostrarCategorias(datos.categorias);

    } catch (error) {
        console.error('Error al cargar categorías:', error);

        elementos.listaCategorias.innerHTML = `
            <p class="text-danger">
                No se pudieron cargar las categorías.
            </p>
        `;
    }
}

// Mostrar categorías
function mostrarCategorias(categorias) {
    if (!categorias || categorias.length === 0) {
        elementos.listaCategorias.innerHTML = `
            <p class="text-secondary">
                No hay categorías registradas.
            </p>
        `;
        return;
    }

    elementos.listaCategorias.innerHTML = categorias.map(categoria => `
        <div class="categoria-item">
            <div class="categoria-contenido">
                <div class="categoria-encabezado">
                    <h5>${escaparHTML(categoria.Nombre)}</h5>

                    <div class="categoria-acciones">
                        <button
                            type="button"
                            class="btn-editar-categoria"
                            title="Editar categoría"
                            aria-label="Editar categoría"
                            data-id="${categoria.IDCategoriaEventos}">
                            <i class="fa-solid fa-pen"></i>
                        </button>

                        <button
                            type="button"
                            class="btn-eliminar-categoria"
                            title="Eliminar categoría"
                            aria-label="Eliminar categoría"
                            data-id="${categoria.IDCategoriaEventos}">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </div>

                <p>${escaparHTML(categoria.Descripcion || 'Sin descripción')}</p>

                <small class="categoria-contador">
                    <i class="fa-solid fa-calendar-days"></i>
                    ${Number(categoria.TotalEventos) || 0}
                    ${(Number(categoria.TotalEventos) || 0) === 1 ? 'evento' : 'eventos'}
                </small>
            </div>
        </div>
    `).join('');
}

// Crear categoría
async function crearCategoria(evento) {
    evento.preventDefault();

    const nombre = elementos.nombreCategoria.value.trim();
    const descripcion = elementos.descripcionCategoria.value.trim();

    if (!nombre) {
        alert('El nombre de la categoría es obligatorio.');
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL}/categorias`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${obtenerToken()}`
            },
            body: JSON.stringify({ nombre, descripcion })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'No se pudo crear la categoría.');
        }

        alert(datos.mensaje);

        elementos.formularioCategoria.reset();

        await cargarCategorias();

    } catch (error) {
        console.error('Error al crear categoría:', error);
        alert(error.message);
    }
}


// Editar categoría: abrir modal
async function editarCategoria(idCategoria) {
    try {
        const respuesta = await fetch(`${API_URL}/categorias/${idCategoria}`);
        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'No se pudo obtener la categoría.');
        }

        const categoria = datos.categoria;

        elementos.idEditarCategoria.value = categoria.IDCategoriaEventos;
        elementos.nombreEditarCategoria.value = categoria.Nombre;
        elementos.descripcionEditarCategoria.value = categoria.Descripcion || '';

        const modal = bootstrap.Modal.getOrCreateInstance(
            elementos.modalEditarCategoria
        );

        modal.show();

    } catch (error) {
        console.error('Error al obtener categoría:', error);
        alert(error.message);
    }
}

// Guardar edición de categoría
async function guardarEdicionCategoria(evento) {
    evento.preventDefault();

    const idCategoria = elementos.idEditarCategoria.value;
    const nombre = elementos.nombreEditarCategoria.value.trim();
    const descripcion = elementos.descripcionEditarCategoria.value.trim();

    if (!nombre) {
        alert('El nombre de la categoría es obligatorio.');
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL}/categorias/${idCategoria}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${obtenerToken()}`
            },
            body: JSON.stringify({ nombre, descripcion })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso || !datos.actualizado) {
            throw new Error(datos.mensaje || 'No se pudo actualizar la categoría.');
        }

        bootstrap.Modal.getInstance(elementos.modalEditarCategoria).hide();

        alert(datos.mensaje);

        await cargarCategorias();

    } catch (error) {
        console.error('Error al actualizar categoría:', error);
        alert(error.message);
    }
}



// Eliminar categoría
async function eliminarCategoria(idCategoria) {
    const confirmar = confirm(
        '¿Estás seguro de que deseas eliminar esta categoría?'
    );

    if (!confirmar) return;

    try {
        const respuesta = await fetch(
            `${API_URL}/categorias/${idCategoria}`,
            {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${obtenerToken()}`
                }
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'No se pudo eliminar la categoría.');
        }

        alert(datos.mensaje);

        await cargarCategorias();

    } catch (error) {
        console.error('Error al eliminar categoría:', error);
        alert(error.message);
    }
}

// Detectar clics en los iconos de las categorías
elementos.listaCategorias.addEventListener('click', evento => {
    const botonEditar = evento.target.closest('.btn-editar-categoria');
    const botonEliminar = evento.target.closest('.btn-eliminar-categoria');

    if (botonEditar) {
        editarCategoria(botonEditar.dataset.id);
    }

    if (botonEliminar) {
        eliminarCategoria(botonEliminar.dataset.id);
    }
});

let eventosAdmin = [];
// cargar eventos segun el filtro seleccionado
async function cargarEventosAdmin() {
    try {
        const estado = elementos.filtroEstadoEvento.value;

        const url = estado === ''
            ? `${API_URL}/eventos/admin`
            : `${API_URL}/eventos/admin?estado=${estado}`;

        const respuesta = await fetch(url);
        const eventos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(eventos.mensaje || 'No se pudieron cargar los eventos.');
        }

        eventosAdmin = eventos;
filtrarEventosAdmin();
    } catch (error) {
        console.error('Error al cargar eventos:', error);

        elementos.listaEventos.innerHTML = `
            <p class="text-danger">
                No se pudieron cargar los eventos.
            </p>
        `;
    }
}

async function crearEventoAdmin() {
    try {
        const categoriasSeleccionadas = Array.from(
            document.querySelectorAll(
                'input[name="categorias"]:checked'
            )
        ).map(categoria => Number(categoria.value));

        const permiteAcompanante = document.getElementById(
            'crear-acompanantes'
        ).checked;

        const datosEvento = {
            Titulo: document.getElementById('crear-nombre').value.trim(),
            Descripcion: document.getElementById('crear-descripcion').value.trim(),
            RestriccionXEdad: document.getElementById('crear-edad').value,
            Estado: Number(document.getElementById('crear-estado').value),
            Fecha: document.getElementById('crear-fecha').value,
            HoraInicio: document.getElementById('crear-hora-inicio').value,
            HoraFin: document.getElementById('crear-hora-fin').value,
            IDRecinto: Number(document.getElementById('crear-recinto').value),
            codVestimenta: document.getElementById('crear-vestimenta').value,
            PermiteAcompanante: permiteAcompanante ? 1 : 0,
            MaxAcompanantes: permiteAcompanante
                ? Number(document.getElementById('crear-max-acompanantes').value)
                : null,
            Categorias: categoriasSeleccionadas
        };

        const respuesta = await fetch(`${API_URL}/eventos`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datosEvento)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo crear el evento.');
        }

        alert(resultado.mensaje);

        elementos.formularioEvento.reset();

        await cargarEventosAdmin();

    } catch (error) {
        console.error('Error al crear evento:', error);
        alert(error.message);
    }
}



// Cargar categorías para los formularios de eventos
async function cargarCategoriasEvento() {
    try {
        const respuesta = await fetch(`${API_URL}/eventos/categorias`);
        const categorias = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las categorías.');
        }

        mostrarCategoriasFormulario(elementos.categoriasCrear, categorias);
        mostrarCategoriasFormulario(elementos.categoriasEditar, categorias);

    } catch (error) {
        console.error('Error al cargar categorías para eventos:', error);
    }
}


// Mostrar categorías como casillas de selección
function mostrarCategoriasFormulario(contenedor, categorias) {
    if (!contenedor) return;

    if (!categorias || categorias.length === 0) {
        contenedor.innerHTML = '<p>No hay categorías registradas.</p>';
        return;
    }

    contenedor.innerHTML = categorias.map(categoria => `
        <label class="category-option">
            <input
                type="checkbox"
                name="categorias"
                value="${categoria.IDCategoriaEventos}">
            <span>${escaparHTML(categoria.Nombre)}</span>
        </label>
    `).join('');
}


// Cargar recintos para los formularios
async function cargarRecintosEvento() {
    try {
        const respuesta = await fetch(`${API_URL}/eventos/recintos`);
        const recintos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los recintos.');
        }

        mostrarRecintosFormulario(elementos.recintoCrear, recintos);
        mostrarRecintosFormulario(elementos.recintoEditar, recintos);

    } catch (error) {
        console.error('Error al cargar recintos:', error);
    }
}


// Mostrar recintos en los select
function mostrarRecintosFormulario(select, recintos) {
    if (!select) return;

    select.innerHTML = `
        <option value="" selected disabled>Seleccionar recinto</option>
        ${recintos.map(recinto => `
            <option value="${recinto.IDRecinto}">
                ${escaparHTML(recinto.NombreRecinto)}
            </option>
        `).join('')}
    `;
}


// Mostrar eventos en el listado

function mostrarEventosAdmin(eventos) {
    if (!eventos || eventos.length === 0) {
        elementos.listaEventos.innerHTML = `
            <p class="text-secondary">
                No hay eventos registrados.
            </p>
        `;
        return;
    }

    elementos.listaEventos.innerHTML = eventos.map(evento => {
        const categorias = evento.Categorias?.length
            ? evento.Categorias.map(categoria =>
                escaparHTML(categoria.Nombre)
            ).join(', ')
            : 'Sin categoría';

        const estadoActivo = Number(evento.Estado) === 1;

        return `
            <div class="event-item">
                <div class="event-details">

                    <span class="event-category">
                        ${categorias}
                    </span>

                    <h4>${escaparHTML(evento.Titulo)}</h4>

                    <p>
                        <i class="fa-solid fa-calendar-days"></i>
                        ${escaparHTML(evento.Fecha || 'Sin fecha')}
                        ·
                        <i class="fa-solid fa-location-dot"></i>
                        ${escaparHTML(evento.NombreRecinto || 'Sin recinto')}
                    </p>

                    <span class="event-status">
                        ${estadoActivo ? 'Activo' : 'Inactivo'}
                    </span>

                </div>

                <div class="event-actions">

                    <button
                        class="btn btn-outline-warning btn-gestionar-entradas"
                        data-id="${evento.IDEvento}"
                        data-bs-toggle="modal"
                        data-bs-target="#modalGestionarEntradas">
                        <i class="fa-solid fa-ticket"></i>
                        Gestionar entradas
                    </button>

                    <button
                        class="btn btn-outline-primary btn-editar-evento"
                        data-id="${evento.IDEvento}"
                        data-bs-toggle="modal"
                        data-bs-target="#modalEditarEvento">
                        <i class="fa-solid fa-pen"></i>
                        Editar
                    </button>

                    <button
                        class="btn btn-outline-danger btn-eliminar-evento"
                        data-id="${evento.IDEvento}"
                        data-bs-toggle="modal"
                        data-bs-target="#modalEliminarEvento">
                        <i class="fa-solid fa-trash"></i>
                        Eliminar
                    </button>

                </div>
            </div>
        `;
    }).join('');
}
// filtrar eventos por búsqueda
function filtrarEventosAdmin() {
    const busqueda = elementos.buscarEvento.value
        .toLowerCase()
        .trim();

    const eventosFiltrados = eventosAdmin.filter(evento => {
        const categorias = evento.Categorias?.map(categoria =>
            categoria.Nombre
        ).join(' ') || '';

        return (
            (evento.Titulo || '').toLowerCase().includes(busqueda) ||
            (evento.NombreRecinto || '').toLowerCase().includes(busqueda) ||
            categorias.toLowerCase().includes(busqueda)
        );
    });

    mostrarEventosAdmin(eventosFiltrados);
}


async function cargarDatosEvento(idEvento) {
    try {
        const respuesta = await fetch(`${API_URL}/eventos/${idEvento}`);
        const evento = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(evento.mensaje || 'No se pudo cargar el evento.');
        }
        idEventoEditar = evento.IDEvento;

        // Rellenar los campos del formulario
        elementos.nombreEditar.value = evento.Titulo;
        elementos.descripcionEditar.value = evento.Descripcion;
        elementos.recintoEditar.value = evento.IDRecinto;
        elementos.fechaEditar.value = evento.Fecha?.split('T')[0];
        elementos.horaInicioEditar.value = evento.HoraInicio;
        elementos.horaFinEditar.value = evento.HoraFin;
        elementos.edadEditar.value = evento.RestriccionXEdad;
        elementos.vestimentaEditar.value = evento.codVestimenta;
        elementos.estadoEditar.value = Number(evento.Estado) === 1 ? 'Activo' : 'Inactivo';

        // Marcar si permite acompañantes
        elementos.acompanantesEditar.checked =
            Number(evento.PermiteAcompanante) === 1;

        elementos.maxAcompanantesEditar.value =
            evento.MaxAcompanantes ?? '';

        // Marcar las categorías del evento
        const categoriasSeleccionadas = evento.Categorias.map(categoria =>
            Number(categoria.IDCategoriaEventos)
        );

        elementos.categoriasEditar
            .querySelectorAll('input[name="categorias"]')
            .forEach(checkbox => {
                checkbox.checked = categoriasSeleccionadas.includes(
                    Number(checkbox.value)
                );
            });

    } catch (error) {
        console.error('Error al cargar datos del evento:', error);
        alert(error.message);
    }
}


async function actualizarEventoAdmin() {
    try {
        if (!idEventoEditar) {
            alert('No se ha seleccionado un evento para editar.');
            return;
        }

        // Obtener las categorías seleccionadas
        const categorias = Array.from(
            elementos.categoriasEditar.querySelectorAll(
                'input[name="categorias"]:checked'
            )
        ).map(checkbox => Number(checkbox.value));

        // Preparar los datos del evento
        const datosEvento = {
            Titulo: elementos.nombreEditar.value.trim(),
            Descripcion: elementos.descripcionEditar.value.trim(),
            RestriccionXEdad: elementos.edadEditar.value,
            Estado: elementos.estadoEditar.value === 'Activo' ? 1 : 0,
            Fecha: elementos.fechaEditar.value,
            HoraInicio: elementos.horaInicioEditar.value,
            HoraFin: elementos.horaFinEditar.value,
            IDRecinto: Number(elementos.recintoEditar.value),
            codVestimenta: elementos.vestimentaEditar.value.trim(),
            PermiteAcompanante: elementos.acompanantesEditar.checked ? 1 : 0,
            MaxAcompanantes: elementos.acompanantesEditar.checked
                ? Number(elementos.maxAcompanantesEditar.value)
                : null,
            Categorias: categorias
        };

        // Enviar los datos al backend
        const respuesta = await fetch(`${API_URL}/eventos/${idEventoEditar}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datosEvento)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo actualizar el evento.');
        }

        alert('Evento actualizado correctamente.');

        // Cerrar el modal
        const modal = bootstrap.Modal.getInstance(
            document.getElementById('modalEditarEvento')
        );

        if (modal) {
            modal.hide();
        }

        // Limpiar el ID seleccionado
        idEventoEditar = null;

        // Actualizar el listado
        await cargarEventosAdmin();

    } catch (error) {
        console.error('Error al actualizar evento:', error);
        alert(error.message);
    }
}

async function eliminarEventoAdmin() {
    try {
        if (!idEventoEliminar) {
            alert('No se ha seleccionado un evento para eliminar.');
            return;
        }
        console.log('ID del evento a eliminar:', idEventoEliminar);
        console.log('URL:', `${API_URL}/eventos/${idEventoEliminar}`);
        const respuesta = await 
        fetch(
            `${API_URL}/eventos/${idEventoEliminar}`,
            {
                method: 'DELETE'
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No se pudo eliminar el evento.'
            );
        }

        alert(resultado.mensaje);

        const modal = bootstrap.Modal.getInstance(
            document.getElementById('modalEliminarEvento')
        );

        if (modal) modal.hide();

        idEventoEliminar = null;
        await cargarEventosAdmin();

    } catch (error) {
        console.error('Error al eliminar evento:', error);
        alert(error.message);
    }
}


document.addEventListener('DOMContentLoaded', () => {

    cargarCategorias();
    cargarEventosAdmin();
    cargarCategoriasEvento();
    cargarRecintosEvento();

    // crea categoria
    if (elementos.formularioCategoria) {
        elementos.formularioCategoria.addEventListener(
            'submit',
            crearCategoria
        );
    }

    // busca eventos
    if (elementos.buscarEvento) {
        elementos.buscarEvento.addEventListener(
            'input',
            filtrarEventosAdmin
        );
    }

    //filtra por estado
    if (elementos.filtroEstadoEvento) {
        elementos.filtroEstadoEvento.addEventListener(
            'change',
            cargarEventosAdmin
        );
    }
    elementos.listaEventos.addEventListener('click', (e) => {

    const botonEditar = e.target.closest('.btn-editar-evento');

    if (botonEditar) {
        const idEvento = botonEditar.dataset.id;
        cargarDatosEvento(idEvento);
        return;
    }

    const botonEliminar = e.target.closest('.btn-eliminar-evento');

    if (botonEliminar) {
        idEventoEliminar = botonEliminar.dataset.id;
    }

});
    // guarda evento
if (elementos.guardarEvento) {
    elementos.guardarEvento.addEventListener(
        'click',
        crearEventoAdmin
    );
}

if (elementos.guardarEdicion) {
    elementos.guardarEdicion.addEventListener(
        'click',
        actualizarEventoAdmin
    );
}
elementos.confirmarEliminar = document.getElementById('confirmar-eliminar');

if (elementos.confirmarEliminar) {
    elementos.confirmarEliminar.addEventListener(
        'click',
        eliminarEventoAdmin
    );
}


});