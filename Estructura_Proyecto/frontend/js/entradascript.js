const API_ENTRADAS_BASE = 'http://127.0.0.1:3000/api/entradas';
const API_ENTRADAS_URL = `${API_ENTRADAS_BASE}/evento`;
const API_ENTRADAS_ADMIN_URL = `${API_ENTRADAS_BASE}/admin/evento`;

const parametros = new URLSearchParams(window.location.search);
const idEvento = Number(parametros.get('idEvento'));
const listaEntradas = document.getElementById('tickets-list');
const esPaginaEntradas = Boolean(listaEntradas);
const btnAtras = document.getElementById('btn-back');
const btnCarrito = document.getElementById('btn-add-to-cart');
const linkCarrito = document.getElementById('link-carrito');
const cartBadge = document.getElementById('cart-badge');

const filtrosZonasEvento= document.getElementById('filtros-zonas-evento');
const mensajeCapacidad= document.getElementById('mensaje-capacidad');
const nombreEventoEntradas = document.getElementById('nombre-evento-entradas');
const recintoEventoEntradas = document.getElementById('recinto-evento-entradas');
const capacidadRecinto = document.getElementById('capacidad-recinto');
const totalBoletosAsignados = document.getElementById('total-boletos-asignados');
const listaZonasEvento = document.getElementById('lista-zonas-evento');
const capacidadRestante = document.getElementById('capacidad-restante');
const guardarEntradas = document.getElementById('guardar-entradas');

const seleccionEntradas = {};

let entradasEventoActual = [];
let catalogoZonasGlobal = [];
let zonaSeleccionada = null;
let capacidadTotalEvento = 0;
let idEventoGestionado = null;

function crearNodo(etiqueta, clase, texto) {
    const elemento = document.createElement(etiqueta);
    if (clase) elemento.className = clase;
    if (texto !== undefined) elemento.textContent = texto;
    return elemento;
}

if (esPaginaEntradas) {
    if (!Number.isInteger(idEvento) || idEvento <= 0) {
        mostrarMensaje('Evento no válido');
    } else {
        if (btnAtras) {
            btnAtras.href = `detalleevento.html?idEvento=${idEvento}`;
        }

        cargarEntradas();
    }
}

async function cargarEntradas() {
    try {
        const respuesta = await fetch(`${API_ENTRADAS_URL}/${idEvento}`);

        if (!respuesta.ok) {
            throw new Error('No se pudieron cargar las entradas');
        }

        const entradas = await respuesta.json();
        mostrarEntradas(entradas);
    } catch (error) {
        console.error('Error cargando las entradas', error);
        mostrarMensaje('Error al cargar las entradas');
    }
}

function mostrarEntradas(entradas) {
    listaEntradas.replaceChildren();

    if (entradas.length === 0) {
        mostrarMensaje('Entradas no disponibles');
        return;
    }

    entradas.forEach((entrada, index) => {
        const claveZona = entrada.IDZonaPrecio || entrada.IDZonasRecinto || index;
        seleccionEntradas[claveZona] = {
            ...entrada,
            cantidad: 0
        };

        const tarjeta = document.createElement('div');
        tarjeta.classList.add('ticket-card');

        const info = document.createElement('div');
        info.classList.add('ticket-info');

        const nombre = document.createElement('p');
        nombre.classList.add('ticket-name');
        nombre.textContent = entrada.NombreZona;

        const detalles = document.createElement('span');
        detalles.classList.add('ticket-details');
        detalles.textContent = entrada.Detalles || 'Sin detalles para mostrar';

        const cupo = Number(entrada.CupoDisponible);

        const disponibles = document.createElement('span');
        disponibles.classList.add('ticket-dispo');
        disponibles.textContent = cupo > 0 ? `Disponibles: ${cupo}` : 'Agotado';

        const precio = document.createElement('p');
        precio.classList.add('ticket-price');
        precio.textContent = `L. ${Number(entrada.Precio).toFixed(2)}`;

        info.append(nombre, detalles, disponibles, precio);
        tarjeta.appendChild(info);

        // Aquí se pasa claveZona como segundo argumento
        const slctCantidad = crearSlctrCantidad(cupo, claveZona);
        tarjeta.appendChild(slctCantidad);

        listaEntradas.appendChild(tarjeta);
    });

    actualizarEstadoCarrito();
}

function crearSlctrCantidad(cuposDisp, claveZona) {
    const cantidadMax = Math.max(0, cuposDisp);
    let cantidad = 0;

    const selector = document.createElement('div');
    selector.classList.add('ticket-qty');

    const btnMenos = document.createElement('button');
    btnMenos.type = 'button';
    btnMenos.classList.add('qty-btn');
    btnMenos.textContent = '-';
    btnMenos.disabled = true;
    btnMenos.setAttribute('aria-label', 'Restar entrada');

    const valor = document.createElement('span');
    valor.classList.add('qty-value');
    valor.textContent = cantidad;

    const btnMas = document.createElement('button');
    btnMas.type = 'button';
    btnMas.classList.add('qty-btn');
    btnMas.textContent = '+';
    btnMas.disabled = cantidadMax === 0;
    btnMas.setAttribute('aria-label', 'Agregar entrada');

    btnMenos.addEventListener('click', () => {
        if (cantidad > 0) {
            cantidad--;
            actualizarCantidad();
        }
    });

    btnMas.addEventListener('click', () => {
        if (cantidad < cantidadMax) {
            cantidad++;
            actualizarCantidad();
        }
    });

    function actualizarCantidad() {
        valor.textContent = cantidad;
        btnMenos.disabled = cantidad === 0;
        btnMas.disabled = cantidad === cantidadMax;

        if (seleccionEntradas[claveZona]) {
            seleccionEntradas[claveZona].cantidad = cantidad;
        }
        actualizarEstadoCarrito();
    }

    selector.append(btnMenos, valor, btnMas);
    return selector;
}

function actualizarEstadoCarrito() {
    const totalSeleccionadas = Object.values(seleccionEntradas).reduce(
        (acum, item) => acum + item.cantidad,
        0
    );

    if (cartBadge) {
        cartBadge.textContent = totalSeleccionadas;
    }

    if (btnCarrito) {
        btnCarrito.disabled = totalSeleccionadas === 0;
    }
}

if (btnCarrito) {
    btnCarrito.addEventListener('click', () => {
        const itemsElegidos = Object.values(seleccionEntradas).filter(item => item.cantidad > 0);
        if (itemsElegidos.length === 0) return;

        localStorage.setItem('carrito_pendiente', JSON.stringify({
            idEvento,
            items: itemsElegidos
        }));

        const token = localStorage.getItem('token');
        if (!token) {
            alert('Debes iniciar sesión para continuar al carrito.');
            window.location.href = 'login.html?redirect=carrito.html';
            return;
        }

        window.location.href = 'carrito.html';
    });
}

if (linkCarrito) {
    linkCarrito.addEventListener('click', (e) => {
        const token = localStorage.getItem('token');
        if (!token) {
            e.preventDefault();
            alert('Debes iniciar sesión para ver tu carrito.');
            window.location.href = 'login.html?redirect=carrito.html';
        }
    });
}

function mostrarMensaje(mensaje) {
    listaEntradas.replaceChildren();

    const texto = document.createElement('p');
    texto.textContent = mensaje;
    listaEntradas.appendChild(texto);
}

// Modal en eventosadmin.html
// Crear los botones para filtrar las zonas
function mostrarFiltrosZonas(entradas) {
    if(!filtrosZonasEvento) return;
    filtrosZonasEvento.replaceChildren();

    entradas.forEach(function(entrada) {
        const cupo = Number(entrada.CupoAsignado || 0);
        const etiquetaBoton = cupo > 0
            ? `${entrada.NombreZona} (${cupo})`
            : entrada.NombreZona;

        const boton = crearNodo('button', 'zone-filter-btn', etiquetaBoton);
        boton.type = 'button';
        boton.dataset.id = entrada.IDZonasRecinto;

        if (Number(entrada.IDZonasRecinto) === Number(zonaSeleccionada)) {
            boton.classList.add('active');
        }

        boton.addEventListener('click', function() {
            zonaSeleccionada = entrada.IDZonasRecinto;
            mostrarFiltrosZonas(entradas);
            mostrarZonaSeleccionada(entrada);
        });

        filtrosZonasEvento.appendChild(boton);
    });

    //selector para agregar zonas extras del catálogo
    const idsYaAgregadas = new Set(entradas.map(z => Number(z.IDZonasRecinto)));
    const zonasDisponiblesCatalogo = catalogoZonasGlobal.filter(
        z => !idsYaAgregadas.has(Number(z.IDZonasRecinto))
    );

    if (zonasDisponiblesCatalogo.length > 0) {
        const contenedorAgregar = crearNodo('div', 'd-flex align-items-center gap-2 mt-2 w-100');

        const selectCatalogo = crearNodo('select', 'form-select form-select-sm');
        selectCatalogo.style.maxWidth = '290px';

        const optDefault = crearNodo('option', '', '+ Agregar zona del catálogo...');
        optDefault.value = '';
        optDefault.selected = true;
        optDefault.disabled = true;
        selectCatalogo.appendChild(optDefault);

        zonasDisponiblesCatalogo.forEach(zonaCat => {
            const textoOpt = zonaCat.CapacidadSugeridaRecinto
                ? `${zonaCat.NombreZona} (Sugerido recinto: ${zonaCat.CapacidadSugeridaRecinto})`
                : zonaCat.NombreZona;
            const opt = crearNodo('option', '', textoOpt);
            opt.value = zonaCat.IDZonasRecinto;
            selectCatalogo.appendChild(opt);
        });

        const btnAgregarZona = crearNodo('button', 'btn btn-sm btn-outline-primary', 'Agregar');
        btnAgregarZona.type = 'button';

        btnAgregarZona.addEventListener('click', function () {
            const idSeleccionado = Number(selectCatalogo.value);
            if (!idSeleccionado) return;

            const zonaCatalogo = zonasDisponiblesCatalogo.find(
                z => Number(z.IDZonasRecinto) === idSeleccionado
            );
            if (!zonaCatalogo) return;

            const nuevaZona = {
                IDZonaPrecio: null,
                IDZonasRecinto: Number(zonaCatalogo.IDZonasRecinto),
                NombreZona: zonaCatalogo.NombreZona,
                Detalles: zonaCatalogo.Detalles,
                Precio: 0,
                CupoDisponible: 0,
                CupoAsignado: 0,
                CapacidadSugeridaRecinto: zonaCatalogo.CapacidadSugeridaRecinto ?? null,
                BoletosOcupados: 0
            };

            entradasEventoActual.push(nuevaZona);
            zonaSeleccionada = nuevaZona.IDZonasRecinto;

            mostrarFiltrosZonas(entradasEventoActual);
            mostrarZonaSeleccionada(nuevaZona);
            actualizarResumenCapacidad();
        });

        contenedorAgregar.append(selectCatalogo, btnAgregarZona);
        filtrosZonasEvento.appendChild(contenedorAgregar);
    }
}

// Mostrar la zona seleccionada
function mostrarZonaSeleccionada(entrada) {
    if (!listaZonasEvento) return;
    listaZonasEvento.replaceChildren();

    if (!entrada) {
        listaZonasEvento.appendChild(
            crearNodo('p', 'text-secondary', 'Selecciona o agrega una zona del catálogo para configurar su precio y cupo.')
        );
        return;
    }

    const tarjeta = crearNodo('div', 'zone-card');
    const encabezado = crearNodo('div', 'zone-header d-flex justify-content-between align-items-center flex-wrap gap-2');

    const infoTitulo = crearNodo('div', '');
    const titulo = crearNodo('h5', 'mb-1', entrada.NombreZona);

    const textoReferencia = entrada.CapacidadSugeridaRecinto
        ? `Referencia estándar del recinto: ${entrada.CapacidadSugeridaRecinto} boletos`
        : 'Zona personalizada del catálogo';
    const subtituloRef = crearNodo('small', 'text-secondary d-block', textoReferencia);

    infoTitulo.append(titulo, subtituloRef);

    //botón para quitar la zona si no se usará en este evento
    const btnQuitar = crearNodo('button', 'btn btn-sm btn-outline-danger', 'Quitar zona');
    btnQuitar.type = 'button';
    const ocupados = Number(entrada.BoletosOcupados || 0);

    if (ocupados > 0) {
        btnQuitar.disabled = true;
        btnQuitar.title = `No se puede quitar: ya tiene ${ocupados} boletos vendidos/reservados.`;
    }

    btnQuitar.addEventListener('click', function () {
        entradasEventoActual = entradasEventoActual.filter(
            z => Number(z.IDZonasRecinto) !== Number(entrada.IDZonasRecinto)
        );
        zonaSeleccionada = entradasEventoActual.length > 0
            ? entradasEventoActual[0].IDZonasRecinto
            : null;

        mostrarFiltrosZonas(entradasEventoActual);
        mostrarZonaSeleccionada(entradasEventoActual[0] || null);
        actualizarResumenCapacidad();
    });

    encabezado.append(infoTitulo, btnQuitar);

    const fila = crearNodo('div', 'row mt-3');

    //precio
    const columnaPrecio = crearNodo('div', 'col-md-6 mb-3');
    const etiquetaPrecio = crearNodo('label', 'form-label', 'Precio (L)');

    const precio = crearNodo('input', 'form-control');
    precio.type = 'number';
    precio.min = '0';
    precio.step = '0.01';
    precio.value = entrada.Precio ?? 0;

    precio.addEventListener('input', function () {
        entrada.Precio = Number(precio.value || 0);
    });

    columnaPrecio.append(etiquetaPrecio, precio);

    //cupo asignado para este evento
    const columnaCantidad = crearNodo('div', 'col-md-6 mb-3');
    const textoLabelCapacidad = ocupados > 0
        ? `Cantidad de boletos asignados (mín. ${ocupados} ocupados)`
        : 'Cantidad de boletos asignados';
    const etiquetaCantidad = crearNodo('label', 'form-label', textoLabelCapacidad);

    const cantidad = crearNodo('input', 'form-control');
    cantidad.type = 'number';
    cantidad.min = String(ocupados);
    cantidad.max = String(capacidadTotalEvento);
    cantidad.step = '1';
    cantidad.value = entrada.CupoAsignado ?? 0;

    cantidad.addEventListener('input', function () {
        entrada.CupoAsignado = Number(cantidad.value || 0);
        mostrarFiltrosZonas(entradasEventoActual);
        actualizarResumenCapacidad();
    });

    columnaCantidad.append(etiquetaCantidad, cantidad);

    fila.append(columnaPrecio, columnaCantidad);
    tarjeta.append(encabezado, fila);

    if (entrada.Detalles) {
        const notaZona = crearNodo('small', 'text-secondary d-block mt-1', entrada.Detalles);
        tarjeta.appendChild(notaZona);
    }

    listaZonasEvento.appendChild(tarjeta);
}

//actualizar los totales de capacidad
function actualizarResumenCapacidad() {
    const totalAsignado = entradasEventoActual.reduce(
        function (total, entrada) {
            return total + Number(entrada.CupoAsignado || 0);
        },
        0
    );

    const restante = capacidadTotalEvento - totalAsignado;

    if (totalBoletosAsignados) totalBoletosAsignados.textContent = totalAsignado;
    if (capacidadRestante) capacidadRestante.textContent = restante;

    if (entradasEventoActual.length === 0) {
        if (mensajeCapacidad) {
            mensajeCapacidad.textContent = 'Agrega al menos una zona del catálogo para habilitar entradas.';
        }
        if (guardarEntradas) guardarEntradas.disabled = true;
        return false;
    }

    const zonaMenorAOcupados = entradasEventoActual.find(
        z => Number(z.CupoAsignado || 0) < Number(z.BoletosOcupados || 0)
    );

    if (zonaMenorAOcupados) {
        if (mensajeCapacidad) {
            mensajeCapacidad.textContent = `La zona "${zonaMenorAOcupados.NombreZona}" no puede tener menos de ${zonaMenorAOcupados.BoletosOcupados} boletos ya vendidos/reservados.`;
        }
        if (guardarEntradas) guardarEntradas.disabled = true;
        return false;
    }

    if (restante < 0) {
        if (mensajeCapacidad) {
            mensajeCapacidad.textContent = 'La suma de los boletos asignados supera la capacidad total del recinto.';
        }
        if (guardarEntradas) guardarEntradas.disabled = true;
        return false;
    }

    if (mensajeCapacidad) mensajeCapacidad.textContent = '';
    if (guardarEntradas) guardarEntradas.disabled = false;
    return true;
}


//mostrar las zonas y entradas de un evento
function mostrarEntradasEvento(zonas) {
    entradasEventoActual = zonas;

    if (listaZonasEvento) listaZonasEvento.replaceChildren();
    if (filtrosZonasEvento) filtrosZonasEvento.replaceChildren();

    zonaSeleccionada = zonas.length > 0 ? zonas[0].IDZonasRecinto : null;

    mostrarFiltrosZonas(zonas);
    mostrarZonaSeleccionada(zonas[0] || null);
    actualizarResumenCapacidad();
}


//gestionar las entradas de un evento
async function gestionarEntradas(idEventoTarget) {
    try {
        const evento = (typeof eventosAdmin !== 'undefined' ? eventosAdmin : []).find(function (ev) {
            return Number(ev.IDEvento) === Number(idEventoTarget);
        });

        if (!evento) {
            throw new Error('No se encontró el evento seleccionado.');
        }

        idEventoGestionado = Number(idEventoTarget);
        if (nombreEventoEntradas) nombreEventoEntradas.textContent = evento.Titulo;
        if (recintoEventoEntradas) recintoEventoEntradas.textContent = evento.NombreRecinto || 'Sin recinto';

        const respuestaCapacidad = await fetch(`${API_ENTRADAS_BASE}/capacidad/${idEventoGestionado}`);
        const datosCapacidad = await respuestaCapacidad.json();

        if (!respuestaCapacidad.ok) {
            throw new Error(datosCapacidad.mensaje || 'No se pudo obtener la capacidad del recinto.');
        }

        capacidadTotalEvento = Number(datosCapacidad.CapacidadTotal);
        if (capacidadRecinto) capacidadRecinto.textContent = capacidadTotalEvento;
        if (totalBoletosAsignados) totalBoletosAsignados.textContent = '0';
        if (capacidadRestante) capacidadRestante.textContent = capacidadTotalEvento;
        if (mensajeCapacidad) mensajeCapacidad.textContent = '';

        if (listaZonasEvento) {
            listaZonasEvento.replaceChildren(crearNodo('p', 'text-secondary', 'Cargando zonas del evento...'));
        }
        if (filtrosZonasEvento) filtrosZonasEvento.replaceChildren();

        const respuesta = await fetch(`${API_ENTRADAS_ADMIN_URL}/${idEventoGestionado}`);
        const data = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(data.mensaje || 'No se pudieron cargar las zonas del evento.');
        }

        catalogoZonasGlobal = Array.isArray(data.catalogoZonas) ? data.catalogoZonas : [];
        mostrarEntradasEvento(Array.isArray(data.zonas) ? data.zonas : []);

        const modal = bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalGestionarEntradas')
        );
        modal.show();
    } catch (error) {
        console.error('Error al gestionar entradas:', error);
        alert(error.message);
    }
}

window.gestionarEntradas = gestionarEntradas;

async function guardarCambiosEntradas() {
    try {
        if (!idEventoGestionado) {
            throw new Error('No se ha seleccionado ningún evento.');
        }

        if (entradasEventoActual.length === 0) {
            throw new Error('Debes mantener al menos una zona configurada para el evento.');
        }

        const entradas = entradasEventoActual.map(entrada => ({
            IDZonasRecinto: Number(entrada.IDZonasRecinto),
            Precio: Number(entrada.Precio || 0),
            CupoAsignado: Number(entrada.CupoAsignado || 0)
        }));

        for (const entrada of entradas) {
            if (!Number.isFinite(entrada.Precio) || entrada.Precio < 0) {
                throw new Error('Los precios no pueden ser negativos.');
            }
            if (!Number.isInteger(entrada.CupoAsignado) || entrada.CupoAsignado <= 0) {
                throw new Error('Todas las zonas activas del evento deben tener al menos 1 boleto asignado (quita las zonas que no usarás).');
            }
        }

        const totalAsignado = entradas.reduce((total, entrada) => total + entrada.CupoAsignado, 0);

        if (totalAsignado > capacidadTotalEvento) {
            throw new Error('La suma de los boletos asignados supera la capacidad total del recinto.');
        }

        const respuesta = await fetch(`${API_ENTRADAS_ADMIN_URL}/${idEventoGestionado}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({ entradas })
        });

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudieron guardar los cambios.');
        }

        alert(resultado.mensaje);

        const modalElemento = document.getElementById('modalGestionarEntradas');
        const modal = bootstrap.Modal.getInstance(modalElemento);
        if (modal) modal.hide();
    } catch (error) {
        console.error('Error al guardar las entradas:', error);
        alert(error.message);
    }
}

//solo registrar el listener si el botón existe en la pantalla actual (eventosadmin.html)
if (guardarEntradas) {
    guardarEntradas.addEventListener('click', guardarCambiosEntradas);
}
