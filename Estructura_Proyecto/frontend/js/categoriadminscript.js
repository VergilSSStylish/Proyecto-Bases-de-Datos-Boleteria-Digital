
const API_URL_CATEGORIAS = 'http://127.0.0.1:3000/api';

const elementosCategorias = {
    listaCategorias: document.getElementById('lista-categorias'),
    formularioCategoria: document.getElementById('form-crear-categoria'),
    nombreCategoria: document.getElementById('nombre-categoria'),
    descripcionCategoria: document.getElementById('descripcion-categoria'),
    guardarCategoria: document.getElementById('guardar-categoria'),
    modalEditarCategoria: document.getElementById('modalEditarCategoria'),
    formularioEditarCategoria: document.getElementById('form-editar-categoria'),
    idEditarCategoria: document.getElementById('editar-id-categoria'),
    nombreEditarCategoria: document.getElementById('editar-nombre-categoria'),
    descripcionEditarCategoria: document.getElementById('editar-descripcion-categoria')
};

// Escapar contenido de texto
function escaparHTML(texto) {
    const elemento = document.createElement('div');
    elemento.textContent = texto ?? '';
    return elemento.innerHTML;
}

// Obtener token de sesión
function obtenerToken() {
    return localStorage.getItem('token');
}

// Cargar categorías
async function cargarCategorias() {
    try {
        const respuesta = await fetch(`${API_URL_CATEGORIAS}/categorias`);
        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'No se pudieron cargar las categorías.');
        }

        mostrarCategorias(datos.categorias);

    } catch (error) {
        console.error('Error al cargar categorías:', error);

        elementosCategorias.listaCategorias.textContent =
            'No se pudieron cargar las categorías.';
    }
}

// Mostrar categorías
function mostrarCategorias(categorias) {
    if (!categorias || categorias.length === 0) {
        elementosCategorias.listaCategorias.textContent =
            'No hay categorías registradas.';
        return;
    }

    elementosCategorias.listaCategorias.innerHTML = categorias.map(categoria => `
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
                            data-id="${Number(categoria.IDCategoriaEventos)}">
                            <i class="fa-solid fa-pen"></i>
                        </button>

                        <button
                            type="button"
                            class="btn-eliminar-categoria"
                            title="Eliminar categoría"
                            aria-label="Eliminar categoría"
                            data-id="${Number(categoria.IDCategoriaEventos)}">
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

    const nombre = elementosCategorias.nombreCategoria.value.trim();
    const descripcion = elementosCategorias.descripcionCategoria.value.trim();

    if (!nombre) {
        alert('El nombre de la categoría es obligatorio.');
        return;
    }

    const token = obtenerToken();

    if (!token) {
        alert('Tu sesión ha expirado. Inicia sesión nuevamente.');
        return;
    }

    try {
        const respuesta = await fetch(`${API_URL_CATEGORIAS}/categorias`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ nombre, descripcion })
        });

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'No se pudo crear la categoría.');
        }

        alert(datos.mensaje);
        elementosCategorias.formularioCategoria.reset();

        await cargarCategorias();

    } catch (error) {
        console.error('Error al crear categoría:', error);
        alert(error.message);
    }
}

// Abrir modal para editar categoría
async function editarCategoria(idCategoria) {
    try {
        const respuesta = await fetch(
            `${API_URL_CATEGORIAS}/categorias/${idCategoria}`
        );

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'No se pudo obtener la categoría.');
        }

        const categoria = datos.categoria;

        elementosCategorias.idEditarCategoria.value = categoria.IDCategoriaEventos;
        elementosCategorias.nombreEditarCategoria.value = categoria.Nombre;
        elementosCategorias.descripcionEditarCategoria.value =
            categoria.Descripcion || '';

        const modal = bootstrap.Modal.getOrCreateInstance(
            elementosCategorias.modalEditarCategoria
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

    const idCategoria = elementosCategorias.idEditarCategoria.value;
    const nombre = elementosCategorias.nombreEditarCategoria.value.trim();
    const descripcion = elementosCategorias.descripcionEditarCategoria.value.trim();

    if (!nombre) {
        alert('El nombre de la categoría es obligatorio.');
        return;
    }

    const token = obtenerToken();

    if (!token) {
        alert('Tu sesión ha expirado. Inicia sesión nuevamente.');
        return;
    }

    try {
        const respuesta = await fetch(
            `${API_URL_CATEGORIAS}/categorias/${idCategoria}`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`
                },
                body: JSON.stringify({ nombre, descripcion })
            }
        );

        const datos = await respuesta.json();

        if (!respuesta.ok || !datos.exitoso || !datos.actualizado) {
            throw new Error(datos.mensaje || 'No se pudo actualizar la categoría.');
        }

        bootstrap.Modal.getOrCreateInstance(
            elementosCategorias.modalEditarCategoria
        ).hide();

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

    const token = obtenerToken();

    if (!token) {
        alert('Tu sesión ha expirado. Inicia sesión nuevamente.');
        return;
    }

    try {
        const respuesta = await fetch(
            `${API_URL_CATEGORIAS}/categorias/${idCategoria}`,
            {
                method: 'DELETE',
                headers: {
                    Authorization: `Bearer ${token}`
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

// Registrar eventos
document.addEventListener('DOMContentLoaded', function() {

    elementosCategorias.formularioCategoria.addEventListener(
        'submit',
        crearCategoria
    );

    elementosCategorias.formularioEditarCategoria.addEventListener(
        'submit',
        guardarEdicionCategoria
    );

    elementosCategorias.listaCategorias.addEventListener('click', function(evento) {
        const botonEditar = evento.target.closest('.btn-editar-categoria');
        const botonEliminar = evento.target.closest('.btn-eliminar-categoria');

        if (botonEditar) {
            editarCategoria(botonEditar.dataset.id);
        }

        if (botonEliminar) {
            eliminarCategoria(botonEliminar.dataset.id);
        }
    });

    cargarCategorias();
});
