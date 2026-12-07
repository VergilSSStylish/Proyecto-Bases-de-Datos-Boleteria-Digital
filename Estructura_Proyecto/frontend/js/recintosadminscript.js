
const API_RECINTOS = 'http://127.0.0.1:3000/api/recintos';
const API_DEPARTAMENTOS = `${API_RECINTOS}/departamentos`;
const API_MUNICIPIOS = `${API_RECINTOS}/municipios`;

const listaRecintos = document.getElementById('lista-recintos');
const buscarRecinto = document.getElementById('buscar-recinto');
const filtroEstado = document.getElementById('filtro-estado');
const imagenCrearRecinto = document.getElementById('crear-imagen-direccion');
const imagenEditarRecinto = document.getElementById('editar-imagen-direccion');


const departamentoCrear = document.getElementById('crear-departamento');
const municipioCrear = document.getElementById('crear-municipio');
const departamentoEditar = document.getElementById('editar-departamento');
const municipioEditar = document.getElementById('editar-municipio');
const nombreRecintoZonas = document.getElementById('nombre-recinto-zonas');
const capacidadTotalZonas = document.getElementById('capacidad-total-zonas');
const capacidadRestanteRecinto = document.getElementById('capacidad-restante-recinto');
const listaZonasRecinto = document.getElementById('lista-zonas-recinto');
const seleccionarZona = document.getElementById('seleccionar-zona');
const botonAgregarZona = document.getElementById('agregar-zona-recinto');
let recintosFiltrados = [];
let idRecintoGestionar = null;
let recintosActuales = [];
let idRecintoEditar = null;

async function cargarRecintos() {
    try {
        const respuesta = await fetch(API_RECINTOS);

        if (!respuesta.ok) {
            throw new Error('No se pudieron obtener los recintos.');
        }

        recintosActuales = await respuesta.json();

        filtrarRecintos();

    } catch (error) {
        console.error('Error al cargar recintos:', error);

        listaRecintos.innerHTML = `
            <tr><td colspan="7">Error al cargar los recintos.</td></tr>
        `;
    }
}
function filtrarRecintos() {
    const texto = buscarRecinto.value.trim().toLowerCase();
    const estado = filtroEstado.value;

    const resultados = recintosActuales.filter(recinto => {
        const coincideNombre = String(recinto.NombreRecinto || '')
            .toLowerCase()
            .includes(texto);

        const coincideEstado =
            estado === '' || Number(recinto.Estado) === Number(estado);

        return coincideNombre && coincideEstado;
    });

    listaRecintos.replaceChildren();

    if (resultados.length === 0) {
        const fila = document.createElement('tr');
        const celda = document.createElement('td');

        celda.colSpan = 7;
        celda.textContent = 'No se encontraron recintos.';

        fila.appendChild(celda);
        listaRecintos.appendChild(fila);
        return;
    }

    resultados.forEach(recinto => {
        const fila = document.createElement('tr');

        const datos = [
            recinto.IDRecinto,
            recinto.NombreRecinto,
            recinto.Municipio,
            recinto.CapacidadTotal,
            recinto.CantidadZonas ?? 0,
            Number(recinto.Estado) === 1 ? 'Activo' : 'Inactivo'
        ];

        datos.forEach(dato => {
            const celda = document.createElement('td');
            celda.textContent = dato;
            fila.appendChild(celda);
        });

        const celdaAcciones = document.createElement('td');

        const botonEditar = document.createElement('button');
        botonEditar.type = 'button';
        botonEditar.className = 'btn btn-outline-primary btn-sm';
        botonEditar.title = 'Editar recinto';
        botonEditar.setAttribute('aria-label', 'Editar recinto');
        botonEditar.innerHTML = '<i class="fa-solid fa-pen"></i>';
        botonEditar.addEventListener('click', () => {
            abrirEditarRecinto(recinto.IDRecinto);
        });

        const botonZonas = document.createElement('button');
        botonZonas.type = 'button';
        botonZonas.className = 'btn btn-outline-warning btn-sm';
        botonZonas.title = 'Gestionar zonas';
        botonZonas.setAttribute('aria-label', 'Gestionar zonas');
        botonZonas.innerHTML = '<i class="fa-solid fa-layer-group"></i> Gestionar Zonas';
        botonZonas.addEventListener('click', () => {
            gestionarZonas(recinto.IDRecinto);
        });

        celdaAcciones.appendChild(botonEditar);
        celdaAcciones.appendChild(botonZonas);
        fila.appendChild(celdaAcciones);

        listaRecintos.appendChild(fila);
    });
}

// SE PUEDE BUSCAR AHORA POR SI ESTA ACTIVO O FILTRAR RECINTOS
buscarRecinto.addEventListener('input', filtrarRecintos);
filtroEstado.addEventListener('change', filtrarRecintos);

async function cargarDepartamentos() {
    try {
        const respuesta = await fetch(API_DEPARTAMENTOS);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los departamentos.');
        }

        const departamentos = await respuesta.json();

        [departamentoCrear, departamentoEditar].forEach(selector => {
            selector.innerHTML = `
                <option value="" selected disabled>
                    Seleccionar departamento
                </option>
            `;

            departamentos.forEach(departamento => {
                selector.innerHTML += `
                    <option value="${departamento.IDDpto}">
                        ${departamento.NombreDpt}
                    </option>
                `;
            });
        });

    } catch (error) {
        console.error('Error al cargar departamentos:', error);
    }
}

async function cargarMunicipios(
    idDpto,
    selector = municipioCrear,
    idSeleccionado = ''
) {
    try {
        selector.innerHTML = `
            <option value="" selected disabled>Cargando municipios...</option>
        `;

        selector.disabled = true;

        const respuesta = await fetch(`${API_MUNICIPIOS}/${idDpto}`);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar los municipios.');
        }

        const municipios = await respuesta.json();

        selector.innerHTML = `
            <option value="" disabled>Seleccionar municipio</option>
        `;

        municipios.forEach(municipio => {
            selector.innerHTML += `
                <option value="${municipio.IDMunicipio}">
                    ${municipio.Nombre}
                </option>
            `;
        });

        if (municipios.length === 0) {
            selector.innerHTML = `
                <option value="" selected disabled>
                    No hay municipios disponibles
                </option>
            `;
        } else {
            selector.value = idSeleccionado;
        }

        selector.disabled = false;

    } catch (error) {
        console.error('Error al cargar municipios:', error);

        selector.innerHTML = `
            <option value="" selected disabled>
                Error al cargar municipios
            </option>
        `;
    }
}

departamentoCrear.addEventListener('change', () => {
    cargarMunicipios(departamentoCrear.value, municipioCrear);
});

departamentoEditar.addEventListener('change', () => {
    cargarMunicipios(departamentoEditar.value, municipioEditar);
});

document.addEventListener('DOMContentLoaded', () => {
    cargarRecintos();
    cargarDepartamentos();
});

const formularioCrearRecinto = document.getElementById('form-crear-recinto');
const botonGuardarRecinto = document.getElementById('guardar-recinto');

botonGuardarRecinto.addEventListener('click', async () => {
    if (!formularioCrearRecinto.reportValidity()) {
        return;
    }

    const datos = {
        NombreRecinto: document.getElementById('crear-nombre-recinto').value.trim(),
        CapacidadTotal: Number(document.getElementById('crear-capacidad-recinto').value),
        Estado: Number(document.getElementById('crear-estado-recinto').value),
        IDMunicipio: Number(municipioCrear.value),
        Colonia: document.getElementById('crear-colonia').value.trim(),
        Calle: document.getElementById('crear-calle').value.trim(),
        Referencia: document.getElementById('crear-referencia').value.trim()
    };

    const formulario = new FormData();
    formulario.append('datos', JSON.stringify(datos));

    const imagen = imagenCrearRecinto.files[0];
    if (imagen) {
        formulario.append('imagen', imagen);
    }

    try {
        botonGuardarRecinto.disabled = true;

        const respuesta = await fetch(API_RECINTOS, {
            method: 'POST',
            body: formulario
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo crear el recinto.');
        }

        alert(resultado.mensaje);
        formularioCrearRecinto.reset();

        municipioCrear.innerHTML = `
            <option value="">Seleccione un municipio</option>
        `;
        municipioCrear.disabled = true;

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalCrearRecinto')
        ).hide();

        await cargarRecintos();

    } catch (error) {
        console.error('Error al crear recinto:', error);
        alert(error.message);

    } finally {
        botonGuardarRecinto.disabled = false;
    }
});

async function abrirEditarRecinto(idRecinto) {
    const recinto = recintosActuales.find(
        elemento => Number(elemento.IDRecinto) === Number(idRecinto)
    );

    if (!recinto) {
        alert('No se encontró el recinto seleccionado.');
        return;
    }

    idRecintoEditar = idRecinto;

    document.getElementById('editar-nombre-recinto').value = recinto.NombreRecinto;
    document.getElementById('editar-capacidad-recinto').value = recinto.CapacidadTotal;
    document.getElementById('editar-estado-recinto').value = recinto.Estado;
    document.getElementById('editar-colonia').value = recinto.Colonia || '';
    document.getElementById('editar-calle').value = recinto.Calle || '';
    document.getElementById('editar-referencia').value = recinto.Referencia || '';
    imagenEditarRecinto.value = '';

    departamentoEditar.value = recinto.IDDpto;

    await cargarMunicipios(
        recinto.IDDpto,
        municipioEditar,
        recinto.IDMunicipio
    );

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById('modalEditarRecinto')
    ).show();
}

const formularioEditarRecinto = document.getElementById('form-editar-recinto');
const botonGuardarEdicion = document.getElementById('guardar-edicion-recinto');

botonGuardarEdicion.addEventListener('click', async () => {
    if (!formularioEditarRecinto.reportValidity()) return;

    if (!idRecintoEditar) {
        alert('No se ha seleccionado ningún recinto.');
        return;
    }

    const datos = {
        NombreRecinto: document.getElementById('editar-nombre-recinto').value.trim(),
        CapacidadTotal: Number(document.getElementById('editar-capacidad-recinto').value),
        Estado: Number(document.getElementById('editar-estado-recinto').value),
        IDMunicipio: Number(municipioEditar.value),
        Colonia: document.getElementById('editar-colonia').value.trim(),
        Calle: document.getElementById('editar-calle').value.trim(),
        Referencia: document.getElementById('editar-referencia').value.trim()
    };

    const formulario = new FormData();
    formulario.append('datos', JSON.stringify(datos));

    const imagen = imagenEditarRecinto.files[0];
    if (imagen) {
        formulario.append('imagen', imagen);
    }

    try {
        botonGuardarEdicion.disabled = true;

        const respuesta = await fetch(`${API_RECINTOS}/${idRecintoEditar}`, {
            method: 'PUT',
            body: formulario
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo actualizar el recinto.');
        }

        alert(resultado.mensaje);

        bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalEditarRecinto')
        ).hide();

        imagenEditarRecinto.value = '';
        idRecintoEditar = null;

        await cargarRecintos();

    } catch (error) {
        console.error('Error al actualizar recinto:', error);
        alert(error.message);
    } finally {
        botonGuardarEdicion.disabled = false;
    }
});
async function gestionarZonas(idRecinto) {
    const recinto = recintosActuales.find(
        elemento => Number(elemento.IDRecinto) === Number(idRecinto)
    );

    if (!recinto) {
        alert('No se encontró el recinto seleccionado.');
        return;
    }

    idRecintoGestionar = Number(idRecinto);

    nombreRecintoZonas.textContent = recinto.NombreRecinto;
    capacidadTotalZonas.textContent = recinto.CapacidadTotal;

    listaZonasRecinto.innerHTML = `
        <tr>
            <td colspan="3">Cargando zonas...</td>
        </tr>
    `;

    bootstrap.Modal.getOrCreateInstance(
        document.getElementById('modalGestionarZonas')
    ).show();

    try {
        const [respuestaZonas, respuestaAsignadas] = await Promise.all([
            fetch(`${API_RECINTOS}/zonas/disponibles`),
            fetch(`${API_RECINTOS}/${idRecinto}/zonas`)
        ]);

        if (!respuestaZonas.ok || !respuestaAsignadas.ok) {
            throw new Error('No se pudieron cargar las zonas.');
        }

        const zonas = await respuestaZonas.json();
        const asignadas = await respuestaAsignadas.json();
        const idsAsignadas = new Set(
            asignadas.map(zona => Number(zona.IDZonasRecinto))
        );
        const zonasPorAsignar = zonas.filter(
            zona => !idsAsignadas.has(Number(zona.IDZonasRecinto))
        );

        listaZonasRecinto.replaceChildren();

        if (asignadas.length === 0) {
            listaZonasRecinto.innerHTML = `
                <tr>
                    <td colspan="3">Este recinto todavía no tiene zonas asignadas.</td>
                </tr>
            `;
        } else {
            asignadas.forEach(zona => {
                const fila = document.createElement('tr');

                const celdaNombre = document.createElement('td');
                celdaNombre.textContent = zona.NombreZona;

                const celdaCapacidad = document.createElement('td');

                const inputCapacidad = document.createElement('input');
                inputCapacidad.type = 'number';
                inputCapacidad.className = 'form-control';
                inputCapacidad.min = '1';
                inputCapacidad.step = '1';
                inputCapacidad.value = zona.CapacidadAsignada;
                inputCapacidad.dataset.idAsignacion = zona.IDAsignacion;
                inputCapacidad.dataset.idZona = zona.IDZonasRecinto;
                celdaCapacidad.appendChild(inputCapacidad);

                const celdaAcciones = document.createElement('td');
                const botonEliminar = document.createElement('button');
                botonEliminar.type = 'button';
                botonEliminar.className = 'btn btn-outline-danger btn-sm';
                botonEliminar.innerHTML = '<i class="fa-solid fa-trash"></i> Quitar';
                botonEliminar.setAttribute(
                    'aria-label',
                    `Quitar ${zona.NombreZona} del recinto`
                );

                if (Number(zona.TieneEventos) === 1) {
                    botonEliminar.disabled = true;
                    botonEliminar.title =
                        'No se puede quitar: la zona está configurada en un evento.';
                } else {
                    botonEliminar.addEventListener('click', async () => {
                        const confirmado = window.confirm(
                            `¿Quitar la zona "${zona.NombreZona}" de este recinto?`
                        );
                        if (!confirmado) return;

                        botonEliminar.disabled = true;

                        try {
                            const respuesta = await fetch(
                                `${API_RECINTOS}/${idRecintoGestionar}/zonas/${zona.IDZonasRecinto}`,
                                { method: 'DELETE' }
                            );
                            const resultado = await respuesta.json();

                            if (!respuesta.ok) {
                                throw new Error(
                                    resultado.mensaje ||
                                    'No se pudo quitar la zona del recinto.'
                                );
                            }

                            alert(resultado.mensaje);
                            await cargarRecintos();
                            await gestionarZonas(idRecintoGestionar);
                        } catch (error) {
                            console.error('Error al quitar zona del recinto:', error);
                            alert(error.message);
                            botonEliminar.disabled = false;
                        }
                    });
                }

                celdaAcciones.appendChild(botonEliminar);

                fila.append(
                    celdaNombre,
                    celdaCapacidad,
                    celdaAcciones
                );

                listaZonasRecinto.appendChild(fila);
            });
        }

        seleccionarZona.replaceChildren();

        const opcionInicial = document.createElement('option');
        opcionInicial.value = '';
        opcionInicial.textContent = zonasPorAsignar.length > 0
            ? 'Seleccione una zona'
            : 'No hay zonas disponibles para asignar';
        opcionInicial.disabled = true;
        opcionInicial.selected = true;
        seleccionarZona.appendChild(opcionInicial);

        zonasPorAsignar.forEach(zona => {
            const opcion = document.createElement('option');
            opcion.value = zona.IDZonasRecinto;
            opcion.textContent = zona.NombreZona;
            seleccionarZona.appendChild(opcion);
        });

        botonAgregarZona.disabled = zonasPorAsignar.length === 0;

        const capacidadAsignada = asignadas.reduce(
            (total, zona) => total + Number(zona.CapacidadAsignada),
            0
        );

        capacidadRestanteRecinto.textContent =
            Number(recinto.CapacidadTotal) - capacidadAsignada;

        validarAgregarZona();

    } catch (error) {
        console.error('Error al gestionar zonas:', error);

        listaZonasRecinto.innerHTML = `
            <tr>
                <td colspan="3">Error al cargar las zonas.</td>
            </tr>
        `;

        alert(error.message);
    }
}

seleccionarZona.addEventListener('change', () => {
    const idZona = Number(seleccionarZona.value);

    if (!idZona) {
        validarAgregarZona();
        return;
    }

    const inputExistente = listaZonasRecinto.querySelector(
        `input[data-id-zona="${idZona}"]`
    );

    if (inputExistente) {
        inputExistente.focus();
        inputExistente.select();
        botonAgregarZona.disabled = true;
        return;
    }

    validarAgregarZona();
});

function validarAgregarZona() {
    const idZona = Number(seleccionarZona.value);

    botonAgregarZona.disabled =
        !idZona ||
        !idRecintoGestionar;
}

botonAgregarZona.addEventListener('click', async () => {
    const datos = {
        IDZonasRecinto: Number(seleccionarZona.value)
    };

    try {
        botonAgregarZona.disabled = true;

        const respuesta = await fetch(
            `${API_RECINTOS}/${idRecintoGestionar}/zonas`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(datos)
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudo asignar la zona.');
        }

        alert(resultado.mensaje);

        await gestionarZonas(idRecintoGestionar);
        await cargarRecintos();

    } catch (error) {
        console.error('Error al agregar zona:', error);
        alert(error.message);
    } finally {
        validarAgregarZona();
    }
});

const guardarZonasRecinto = document.getElementById('guardar-zonas-recinto');

guardarZonasRecinto.addEventListener('click', async () => {
    if (!idRecintoGestionar) {
        alert('No se ha seleccionado un recinto.');
        return;
    }

    const inputs = listaZonasRecinto.querySelectorAll(
        'input[data-id-asignacion]'
    );

    const asignaciones = Array.from(inputs).map(input => ({
        IDAsignacion: Number(input.dataset.idAsignacion),
        CapacidadAsignada: Number(input.value)
    }));

    if (asignaciones.some(zona =>
        !Number.isInteger(zona.CapacidadAsignada) ||
        zona.CapacidadAsignada <= 0
    )) {
        alert('Todas las capacidades deben ser números enteros mayores que cero.');
        return;
    }

    try {
        guardarZonasRecinto.disabled = true;

        const respuesta = await fetch(
            `${API_RECINTOS}/${idRecintoGestionar}/zonas/capacidades`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ asignaciones })
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                resultado.mensaje || 'No se pudieron guardar los cambios.'
            );
        }

        alert(resultado.mensaje);

        await cargarRecintos();
        await gestionarZonas(idRecintoGestionar);

    } catch (error) {
        console.error('Error al guardar las capacidades:', error);
        alert(error.message);
    } finally {
        guardarZonasRecinto.disabled = false;
    }
});