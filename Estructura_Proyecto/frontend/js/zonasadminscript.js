
const API_ZONAS = 'http://127.0.0.1:3000/api/zonas';

const listaCatalogoZonas = document.getElementById('lista-catalogo-zonas');
const buscarZona = document.getElementById('buscar-zona');

const formularioCrearZona = document.getElementById('form-crear-zona');
const formularioEditarZona = document.getElementById('form-editar-zona');

const botonGuardarZona = document.getElementById('guardar-zona');
const botonGuardarEdicionZona = document.getElementById('guardar-edicion-zona');

let zonasCatalogo = [];
let idZonaSeleccionada = null;

async function cargarCatalogoZonas() {
    try {
        const respuesta = await fetch(API_ZONAS);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las zonas.');
        }

        zonasCatalogo = await respuesta.json();
        filtrarCatalogoZonas();

    } catch (error) {
        console.error('Error al cargar zonas:', error);
        alert(error.message);
    }
}

function normalizarTexto(texto) {
    return String(texto ?? '')
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
}

function filtrarCatalogoZonas() {
    const termino = normalizarTexto(buscarZona.value.trim());
    const zonasFiltradas = zonasCatalogo.filter(zona => {
        const contenido = [
            zona.IDZonasRecinto,
            zona.NombreZona,
            zona.Detalles,
            Number(zona.Estado) === 1 ? 'Activo' : 'Inactivo'
        ].map(normalizarTexto);

        return contenido.some(valor => valor.includes(termino));
    });

    mostrarCatalogoZonas(zonasFiltradas);
}

function mostrarCatalogoZonas(zonas) {
    listaCatalogoZonas.replaceChildren();

    if (zonas.length === 0) {
        const fila = document.createElement('tr');
        const celda = document.createElement('td');
        celda.colSpan = 5;
        celda.textContent = zonasCatalogo.length === 0
            ? 'No hay zonas en el catálogo.'
            : 'No se encontraron zonas con ese criterio.';
        fila.appendChild(celda);
        listaCatalogoZonas.appendChild(fila);
        return;
    }

    zonas.forEach(zona => {
        const fila = document.createElement('tr');

        const celdaId = document.createElement('td');
        celdaId.textContent = zona.IDZonasRecinto;

        const celdaNombre = document.createElement('td');
        celdaNombre.textContent = zona.NombreZona;

        const celdaDetalles = document.createElement('td');
        celdaDetalles.textContent = zona.Detalles || 'Sin detalles';

        const celdaEstado = document.createElement('td');
        celdaEstado.textContent = Number(zona.Estado) === 1
            ? 'Activo'
            : 'Inactivo';

        const celdaAcciones = document.createElement('td');
        celdaAcciones.className = 'recinto-actions';

        const botonEditar = document.createElement('button');
        botonEditar.type = 'button';
        botonEditar.className = 'btn btn-outline-primary btn-sm';
        botonEditar.innerHTML = '<i class="fa-solid fa-pen"></i>';
        botonEditar.title = 'Editar';
        botonEditar.setAttribute('aria-label', 'Editar zona');

        botonEditar.addEventListener('click', () => {
            idZonaSeleccionada = Number(zona.IDZonasRecinto);

            document.getElementById('editar-nombre-zona').value = zona.NombreZona;
            document.getElementById('editar-detalles-zona').value = zona.Detalles || '';
            document.getElementById('editar-estado-zona').value = zona.Estado;

            bootstrap.Modal.getOrCreateInstance(
                document.getElementById('modalEditarZona')
            ).show();
        });

        const botonDesactivar = document.createElement('button');
        botonDesactivar.type = 'button';
        const zonaActiva = Number(zona.Estado) === 1;
        botonDesactivar.className = zonaActiva
            ? 'btn btn-outline-danger btn-sm'
            : 'btn btn-outline-success btn-sm';
        botonDesactivar.innerHTML = zonaActiva
            ? '<i class="fa-solid fa-ban"></i>'
            : '<i class="fa-solid fa-check"></i>';
        botonDesactivar.title = zonaActiva ? 'Desactivar' : 'Activar';
        botonDesactivar.setAttribute(
            'aria-label',
            zonaActiva ? 'Desactivar zona' : 'Activar zona'
        );

        botonDesactivar.addEventListener('click', () => {
            idZonaSeleccionada = Number(zona.IDZonasRecinto);

            if (zonaActiva) {
                bootstrap.Modal.getOrCreateInstance(
                    document.getElementById('modalDesactivarZona')
                ).show();
            } else {
                activarZona(zona);
            }
        });

        const botonEliminar = document.createElement('button');
        botonEliminar.type = 'button';
        botonEliminar.className = 'btn btn-outline-danger btn-sm';
        botonEliminar.innerHTML = '<i class="fa-solid fa-trash"></i>';
        botonEliminar.title = 'Eliminar';
        botonEliminar.setAttribute('aria-label', 'Eliminar zona');

        botonEliminar.addEventListener('click', () => {
            idZonaSeleccionada = Number(zona.IDZonasRecinto);

            bootstrap.Modal.getOrCreateInstance(
                document.getElementById('modalEliminarZona')
            ).show();
        });

        celdaAcciones.append(
            botonEditar,
            botonDesactivar,
            botonEliminar
        );

        fila.append(
            celdaId,
            celdaNombre,
            celdaDetalles,
            celdaEstado,
            celdaAcciones
        );

        listaCatalogoZonas.appendChild(fila);
    });
}

buscarZona.addEventListener('input', filtrarCatalogoZonas);

document.getElementById('modalCatalogoZonas')
    .addEventListener('shown.bs.modal', cargarCatalogoZonas);

botonGuardarZona.addEventListener('click', async () => {
    if (!formularioCrearZona.reportValidity()) return;

    const datos = {
        NombreZona: document.getElementById('crear-nombre-zona').value.trim(),
        Detalles: document.getElementById('crear-detalles-zona').value.trim(),
        RutaImagen: null,
        Estado: Number(document.getElementById('crear-estado-zona').value)
    };

    try {
        botonGuardarZona.disabled = true;

        const respuesta = await fetch(API_ZONAS, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(datos)
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo crear la zona.');
        }

        alert(resultado.mensaje);

        formularioCrearZona.reset();

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalCrearZona')
        ).hide();

        await cargarCatalogoZonas();

    } catch (error) {
        console.error('Error al crear zona:', error);
        alert(error.message);

    } finally {
        botonGuardarZona.disabled = false;
    }
});

botonGuardarEdicionZona.addEventListener('click', async () => {
    if (!formularioEditarZona.reportValidity()) return;

    if (!idZonaSeleccionada) {
        alert('No se ha seleccionado ninguna zona.');
        return;
    }

    const zonaActual = zonasCatalogo.find(
        zona => Number(zona.IDZonasRecinto) === idZonaSeleccionada
    );

    const datos = {
        NombreZona: document.getElementById('editar-nombre-zona').value.trim(),
        Detalles: document.getElementById('editar-detalles-zona').value.trim(),
        RutaImagen: zonaActual?.RutaImagen || null,
        Estado: Number(document.getElementById('editar-estado-zona').value)
    };

    try {
        botonGuardarEdicionZona.disabled = true;

        const respuesta = await fetch(
            `${API_ZONAS}/${idZonaSeleccionada}`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(datos)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo actualizar la zona.');
        }

        alert(resultado.mensaje);

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalEditarZona')
        ).hide();

        idZonaSeleccionada = null;

        await cargarCatalogoZonas();

    } catch (error) {
        console.error('Error al editar zona:', error);
        alert(error.message);

    } finally {
        botonGuardarEdicionZona.disabled = false;
    }
});
const botonConfirmarEliminar = document.getElementById('confirmar-eliminar-zona');

botonConfirmarEliminar.addEventListener('click', async () => {
    if (!idZonaSeleccionada) {
        alert('No se ha seleccionado ninguna zona.');
        return;
    }

    try {
        botonConfirmarEliminar.disabled = true;

        const respuesta = await fetch(
            `${API_ZONAS}/${idZonaSeleccionada}`,
            {
                method: 'DELETE'
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo eliminar la zona.');
        }

        alert(resultado.mensaje);

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalEliminarZona')
        ).hide();

        idZonaSeleccionada = null;

        await cargarCatalogoZonas();

    } catch (error) {
        console.error('Error al eliminar zona:', error);
        alert(error.message);

    } finally {
        botonConfirmarEliminar.disabled = false;
    }
});


const botonConfirmarDesactivar = document.getElementById('confirmar-desactivar-zona');

botonConfirmarDesactivar.addEventListener('click', async () => {
    if (!idZonaSeleccionada) {
        alert('No se ha seleccionado ninguna zona.');
        return;
    }

    const zona = zonasCatalogo.find(
        elemento => Number(elemento.IDZonasRecinto) === idZonaSeleccionada
    );

    if (!zona) {
        alert('No se encontró la zona seleccionada.');
        return;
    }

    try {
        botonConfirmarDesactivar.disabled = true;

        const respuesta = await fetch(`${API_ZONAS}/${idZonaSeleccionada}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                NombreZona: zona.NombreZona,
                Detalles: zona.Detalles,
                RutaImagen: zona.RutaImagen,
                Estado: 0
            })
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo desactivar la zona.');
        }

        alert('Zona desactivada correctamente.');

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalDesactivarZona')
        ).hide();

        idZonaSeleccionada = null;

        await cargarCatalogoZonas();

    } catch (error) {
        console.error('Error al desactivar zona:', error);
        alert(error.message);
    } finally {
        botonConfirmarDesactivar.disabled = false;
    }
});

async function activarZona(zona) {
    try {
        const respuesta = await fetch(`${API_ZONAS}/${zona.IDZonasRecinto}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                NombreZona: zona.NombreZona,
                Detalles: zona.Detalles,
                RutaImagen: zona.RutaImagen,
                Estado: 1
            })
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo activar la zona.');
        }

        alert('Zona activada correctamente.');

        await cargarCatalogoZonas();

    } catch (error) {
        console.error('Error al activar zona:', error);
        alert(error.message);
    }
}