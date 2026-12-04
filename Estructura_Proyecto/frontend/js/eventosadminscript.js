const API_URL_EVENTOS = 'http://127.0.0.1:3000/api';
const elementosEventos = {
    listaEventos: document.getElementById('lista-eventos'),
    buscarEvento: document.getElementById('buscar-evento'),
    filtroEstadoEvento: document.getElementById('filtro-estado-evento'),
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
    categoriasCrear: document.getElementById('categorias-crear'),
    categoriasEditar: document.getElementById('categorias-editar'),
    confirmarEliminar: document.getElementById('confirmar-eliminar-evento'),
    modalGestionarEntradas: document.getElementById('modalGestionarEntradas'),
nombreEventoEntradas: document.getElementById('nombre-evento-entradas'),
recintoEventoEntradas: document.getElementById('recinto-evento-entradas'),
capacidadRecinto: document.getElementById('capacidad-recinto'),
totalBoletosAsignados: document.getElementById('total-boletos-asignados'),
listaZonasEvento: document.getElementById('lista-zonas-evento'),
capacidadRestante: document.getElementById('capacidad-restante'),
guardarEntradas: document.getElementById('guardar-entradas'),

};

let idEventoEditar = null;
let idEventoEliminar = null;
let eventosAdmin = [];
const claveBorradorCrearEvento = 'borradorCrearEventoAdmin';

function guardarBorradorCrearEvento() {
    const valores = {};

    Array.from(elementosEventos.formularioEvento.elements).forEach(control => {
        if (!control.id || control.type === 'file' || control.name === 'categorias') {
            return;
        }

        valores[control.id] = control.type === 'checkbox'
            ? control.checked
            : control.value;
    });

    const categorias = Array.from(
        elementosEventos.categoriasCrear.querySelectorAll(
            'input[name="categorias"]:checked'
        )
    ).map(categoria => categoria.value);

    sessionStorage.setItem(
        claveBorradorCrearEvento,
        JSON.stringify({ valores, categorias })
    );
}

function restaurarBorradorCrearEvento() {
    const borradorGuardado = sessionStorage.getItem(claveBorradorCrearEvento);

    if (!borradorGuardado) {
        return;
    }

    try {
        const borrador = JSON.parse(borradorGuardado);

        Object.entries(borrador.valores).forEach(([id, valor]) => {
            const control = document.getElementById(id);

            if (!control || !elementosEventos.formularioEvento.contains(control)) {
                return;
            }

            if (control.type === 'checkbox') {
                control.checked = Boolean(valor);
            } else if (control.type !== 'file') {
                control.value = valor;
            }
        });

        const categoriasSeleccionadas = new Set(borrador.categorias);

        elementosEventos.categoriasCrear
            .querySelectorAll('input[name="categorias"]')
            .forEach(categoria => {
                categoria.checked = categoriasSeleccionadas.has(categoria.value);
            });
    } catch (error) {
        console.error('No se pudo restaurar el borrador del evento:', error);
        sessionStorage.removeItem(claveBorradorCrearEvento);
    }
}

// Crear elementosEventos del DOM
function crearElemento(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);

    if (clase) {
        elemento.className = clase;
    }

    if (texto !== undefined) {
        elemento.textContent = texto;
    }

    return elemento;
}


// Crear iconos
function crearIcono(clase) {
    return crearElemento('i', clase);
}


// Cargar eventos según el filtro seleccionado
async function cargarEventosAdmin() {
    try {
        const estado = elementosEventos.filtroEstadoEvento.value;
        const url = estado === ''
            ? `${API_URL_EVENTOS}/eventos/admin`
            : `${API_URL_EVENTOS}/eventos/admin?estado=${encodeURIComponent(estado)}`;
        const respuesta = await fetch(url);
        const eventos = await respuesta.json();
        if (!respuesta.ok) {
            throw new Error(
                eventos.mensaje || 'No se pudieron cargar los eventos.'
            );
        }
        eventosAdmin = eventos;
        filtrarEventosAdmin();
    } catch (error) {
        console.error('Error al cargar eventos:', error);
        const mensaje = crearElemento(
            'p',
            'text-danger',
            'No se pudieron cargar los eventos.'
        );
        elementosEventos.listaEventos.replaceChildren(mensaje);
    }
}
// Crear evento
async function crearEventoAdmin(evento) {
    if (evento) {
        evento.preventDefault();
    }

    try {
        const categoriasSeleccionadas = Array.from(
            elementosEventos.categoriasCrear.querySelectorAll(
                'input[name="categorias"]:checked'
            )
        ).map(function(categoria) {
            return Number(categoria.value);
        });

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
            TipoImporte: document.getElementById('crear-exento').checked ? 'EXE': 'G15',
            Categorias: categoriasSeleccionadas
        };

        // enviar los datos y la imagen del evento
        const formulario = new FormData();
        formulario.append('datos', JSON.stringify(datosEvento));

        const imagen = document.getElementById('crear-imagen').files[0];

        if (imagen) {
            formulario.append('imagen', imagen);
        }

        const respuesta = await fetch(`${API_URL_EVENTOS}/eventos`, {
            method: 'POST',
            body: formulario
        });
        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No se pudo crear el evento.'
            );
        }

        alert(resultado.mensaje || 'Evento creado correctamente.');

        elementosEventos.formularioEvento.reset();
        sessionStorage.removeItem(claveBorradorCrearEvento);

        const modalCrearEl = document.getElementById('modalCrearEvento');
        const modalCrear = bootstrap.Modal.getInstance(modalCrearEl);
        if (modalCrear) {
            modalCrear.hide();
        }

        await cargarEventosAdmin();

        // Abrir inmediatamente la configuración de zonas y precios para el evento recién creado
        if (resultado.idEvento && typeof window.gestionarEntradas === 'function') {
            await window.gestionarEntradas(resultado.idEvento);
        }

        await cargarEventosAdmin();

    } catch (error) {
        console.error('Error al crear evento:', error);
        alert(error.message);
    }
}


// Mostrar categorías en los formularios de eventos
function mostrarCategoriasFormulario(contenedor, categorias) {
    if (!contenedor) return;
    contenedor.replaceChildren();
    if (!categorias || categorias.length === 0) {
        contenedor.appendChild(
            crearElemento('p', '', 'No hay categorías registradas.')
        );
        return;
    }
    categorias.forEach(function(categoria) {
        const etiqueta = crearElemento('label', 'category-option');
        const checkbox = crearElemento('input');
        checkbox.type = 'checkbox';
        checkbox.name = 'categorias';
        checkbox.value = categoria.IDCategoriaEventos;
        const nombre = crearElemento('span', '', categoria.Nombre);
        etiqueta.append(checkbox, nombre);
        contenedor.appendChild(etiqueta);
    });
}


// Cargar categorías para los formularios de eventos
async function cargarCategoriasEvento() {
    try {
        const respuesta = await fetch(`${API_URL_EVENTOS}/eventos/categorias`);
        const categorias = await respuesta.json();
        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las categorías.');
        }
        mostrarCategoriasFormulario(
            elementosEventos.categoriasCrear,
            categorias
        );
        mostrarCategoriasFormulario(
            elementosEventos.categoriasEditar,
            categorias
        );
         return true;
    } catch (error) {
        console.error('Error al cargar categorías para eventos:', error);
        return true;
    }
}
// Mostrar recintos en los select
function mostrarRecintosFormulario(select, recintos) {
    if (!select) return;
    select.replaceChildren();
    const opcionInicial = crearElemento(
        'option',
        '',
        'Seleccionar recinto'
    );
    opcionInicial.value = '';
    opcionInicial.disabled = true;
    opcionInicial.selected = true;

    select.appendChild(opcionInicial);

    recintos.forEach(function(recinto) {
        const opcion = crearElemento(
            'option',
            '',
            recinto.NombreRecinto
        );

        opcion.value = recinto.IDRecinto;
        select.appendChild(opcion);
    });
}


// Cargar recintos para los formularios
async function cargarRecintosEvento() {
    try {
        const respuesta = await fetch(`${API_URL_EVENTOS}/eventos/recintos`);
        const recintos = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los recintos.');
        }

        const recintoCrear = document.getElementById('crear-recinto');
        const recintoEditar = document.getElementById('editar-recinto');

        mostrarRecintosFormulario(recintoCrear, recintos);
        mostrarRecintosFormulario(recintoEditar, recintos);

    } catch (error) {
        console.error('Error al cargar recintos:', error);
    }
}


// Mostrar eventos en el listado
function mostrarEventosAdmin(eventos) {
    elementosEventos.listaEventos.replaceChildren();

    if (!eventos || eventos.length === 0) {
        elementosEventos.listaEventos.appendChild(
            crearElemento(
                'p',
                'text-secondary',
                'No hay eventos registrados.'
            )
        );
        return;
    }
    eventos.forEach(function(evento) {
        const tarjeta = crearElemento('div', 'event-item');
        const detalles = crearElemento('div', 'event-details');
        const acciones = crearElemento('div', 'event-actions');

        const categorias = evento.Categorias && evento.Categorias.length
            ? evento.Categorias.map(function(categoria) {
                return categoria.Nombre;
            }).join(', ')
            : 'Sin categoría';
        const categoriaTexto = crearElemento(
            'span',
            'event-category',
            categorias
        );
        const titulo = crearElemento('h4', '', evento.Titulo);
        const informacion = crearElemento('p');
        informacion.append(
            crearIcono('fa-solid fa-calendar-days'),
            document.createTextNode(` ${evento.Fecha || 'Sin fecha'} · `),
            crearIcono('fa-solid fa-location-dot'),
            document.createTextNode(
                ` ${evento.NombreRecinto || 'Sin recinto'}`
            )
        );
        const estado = crearElemento(
            'span',
            'event-status',
            Number(evento.Estado) === 1 ? 'Activo' : 'Inactivo'
        );
        detalles.append(
            categoriaTexto,
            titulo,
            informacion,
            estado
        );
        // Botón gestionar entradas
const botonEntradas = crearElemento(
    'button',
    'btn btn-outline-warning btn-gestionar-entradas'
);

botonEntradas.type = 'button';
botonEntradas.dataset.id = evento.IDEvento;

botonEntradas.append(
    crearIcono('fa-solid fa-ticket'),
    document.createTextNode(' Gestionar entradas')
);
        const botonEditar = crearElemento(
            'button',
            'btn btn-outline-primary btn-editar-evento'
        );
        botonEditar.type = 'button';
        botonEditar.dataset.id = evento.IDEvento;
        botonEditar.setAttribute('data-bs-toggle', 'modal');
        botonEditar.setAttribute(
            'data-bs-target',
            '#modalEditarEvento'
        );
        botonEditar.append(
            crearIcono('fa-solid fa-pen'),
            document.createTextNode(' Editar')
        );
        const botonEliminar = crearElemento(
            'button',
            'btn btn-outline-danger btn-eliminar-evento'
        );
        botonEliminar.type = 'button';
        botonEliminar.dataset.id = evento.IDEvento;
        botonEliminar.setAttribute('data-bs-toggle', 'modal');
        botonEliminar.setAttribute(
            'data-bs-target',
            '#modalEliminarEvento'
        );
        botonEliminar.append(
            crearIcono('fa-solid fa-trash'),
            document.createTextNode('Desactivar')
        );
        acciones.append(
            botonEntradas,
            botonEditar,
            botonEliminar
        );
        tarjeta.append(detalles, acciones);
        elementosEventos.listaEventos.appendChild(tarjeta);
    });
}
function filtrarEventosAdmin() {
    const busqueda = elementosEventos.buscarEvento.value
        .toLowerCase()
        .trim();
    const eventosFiltrados = eventosAdmin.filter(function(evento) {
        const categorias = evento.Categorias
            ? evento.Categorias.map(function(categoria) {
                return categoria.Nombre;
            }).join(' ')
            : '';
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
        const respuesta = await fetch(`${API_URL_EVENTOS}/eventos/${idEvento}`);
        const evento = await respuesta.json();
        const categoriasCargadas = await cargarCategoriasEvento();
        if (!categoriasCargadas) {
                 throw new Error('No se pudieron cargar las categorías del evento.');
        }
        if (!respuesta.ok) {
            throw new Error(
                evento.mensaje || 'No se pudo cargar el evento.'
            );
        }
        idEventoEditar = evento.IDEvento;
        document.getElementById('editar-imagen').value = '';
        elementosEventos.nombreEditar.value = evento.Titulo ?? '';
        elementosEventos.descripcionEditar.value = evento.Descripcion ?? '';
        elementosEventos.fechaEditar.value = evento.Fecha?.split('T')[0] ?? '';
        elementosEventos.horaInicioEditar.value = evento.HoraInicio ?? '';
        elementosEventos.horaFinEditar.value = evento.HoraFin ?? '';
        elementosEventos.edadEditar.value = evento.RestriccionXEdad ?? '';
        elementosEventos.vestimentaEditar.value = evento.codVestimenta ?? '';
        elementosEventos.estadoEditar.value =
            Number(evento.Estado) === 1 ? 'Activo' : 'Inactivo';
        elementosEventos.acompanantesEditar.checked =
            Number(evento.PermiteAcompanante) === 1;
        elementosEventos.maxAcompanantesEditar.value =
            evento.MaxAcompanantes ?? '';
        document.getElementById('editar-recinto').value =
            evento.IDRecinto ?? '';
        const categoriasSeleccionadas = (evento.Categorias || []).map(
            function(categoria) {
                return Number(categoria.IDCategoriaEventos);
            }
        );
        elementosEventos.categoriasEditar
            .querySelectorAll('input[name="categorias"]')
            .forEach(function(checkbox) {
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
        const categorias = Array.from(
            elementosEventos.categoriasEditar.querySelectorAll(
                'input[name="categorias"]:checked'
            )
        ).map(function(checkbox) {
            return Number(checkbox.value);
        });
        const datosEvento = {
            Titulo: elementosEventos.nombreEditar.value.trim(),
            Descripcion: elementosEventos.descripcionEditar.value.trim(),
            RestriccionXEdad: elementosEventos.edadEditar.value,
            Estado: elementosEventos.estadoEditar.value === 'Activo' ? 1 : 0,
            Fecha: elementosEventos.fechaEditar.value,
            HoraInicio: elementosEventos.horaInicioEditar.value,
            HoraFin: elementosEventos.horaFinEditar.value,
            IDRecinto: Number(
                document.getElementById('editar-recinto').value
            ),
            codVestimenta: elementosEventos.vestimentaEditar.value.trim(),
            PermiteAcompanante: elementosEventos.acompanantesEditar.checked ? 1 : 0,
            MaxAcompanantes: elementosEventos.acompanantesEditar.checked
                ? Number(elementosEventos.maxAcompanantesEditar.value)
                : null,
            Categorias: categorias
        };
        // enviar los datos actualizados y la imagen
        const formulario = new FormData();
        formulario.append('datos', JSON.stringify(datosEvento));

        const imagen = document.getElementById('editar-imagen').files[0];

        if (imagen) {
            formulario.append('imagen', imagen);
        }

        const respuesta = await fetch(
            `${API_URL_EVENTOS}/eventos/${idEventoEditar}`,
            {
                method: 'PUT',
                body: formulario
            }
        );
        const resultado = await respuesta.json();
        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No se pudo actualizar el evento.'
            );
        }
        alert('Evento actualizado correctamente.');
        const modalElemento = document.getElementById('modalEditarEvento');
        const modal = bootstrap.Modal.getInstance(modalElemento);
        if (modal) {
            modal.hide();
        }
        idEventoEditar = null;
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
        const respuesta = await fetch(
            `${API_URL_EVENTOS}/eventos/${idEventoEliminar}`,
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
        alert(resultado.mensaje || 'Evento desactivado correctamente.');
        const modalElemento = document.getElementById('modalEliminarEvento');
        const modal = bootstrap.Modal.getInstance(modalElemento);
        if (modal) {
            modal.hide();
        }
        idEventoEliminar = null;
        await cargarEventosAdmin();
    } catch (error) {
        console.error('Error al eliminar evento:', error);
        alert(error.message);
    }
}
document.addEventListener('DOMContentLoaded', function() {
    cargarEventosAdmin();
    Promise.all([
        cargarCategoriasEvento(),
        cargarRecintosEvento()
    ]).then(restaurarBorradorCrearEvento);

    elementosEventos.formularioEvento.addEventListener(
        'input',
        guardarBorradorCrearEvento
    );
    elementosEventos.formularioEvento.addEventListener(
        'change',
        guardarBorradorCrearEvento
    );

    const modalCrearEvento = document.getElementById('modalCrearEvento');
    if (modalCrearEvento) {
        modalCrearEvento.addEventListener('show.bs.modal', async () => {
            await cargarCategoriasEvento();
            restaurarBorradorCrearEvento();
        });
    }
    if (elementosEventos.buscarEvento) {
        elementosEventos.buscarEvento.addEventListener(
            'input',
            filtrarEventosAdmin
        );
    }
    if (elementosEventos.filtroEstadoEvento) {
        elementosEventos.filtroEstadoEvento.addEventListener(
            'change',
            cargarEventosAdmin
        );
    }
    

    if (elementosEventos.listaEventos) {
    elementosEventos.listaEventos.addEventListener('click', function(evento) {
        const botonEntradas = evento.target.closest(
            '.btn-gestionar-entradas'
        );

        if (botonEntradas) {
            gestionarEntradas(botonEntradas.dataset.id);
            return;
        }

        const botonEditar = evento.target.closest('.btn-editar-evento');

        if (botonEditar) {
            cargarDatosEvento(botonEditar.dataset.id);
            return;
        }

        const botonEliminar = evento.target.closest('.btn-eliminar-evento');

        if (botonEliminar) {
            idEventoEliminar = botonEliminar.dataset.id;
        }
    });
}
    if (elementosEventos.guardarEvento) {
        elementosEventos.guardarEvento.addEventListener(
            'click',
            crearEventoAdmin
        );
    }
    if (elementosEventos.guardarEdicion) {
        elementosEventos.guardarEdicion.addEventListener(
            'click',
            actualizarEventoAdmin
        );
    }
    if (elementosEventos.confirmarEliminar) {
        elementosEventos.confirmarEliminar.addEventListener(
            'click',
            eliminarEventoAdmin
        );
    }
});