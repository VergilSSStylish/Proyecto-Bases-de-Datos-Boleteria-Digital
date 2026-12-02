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
}

// Crear los botones para filtrar las zonas
function mostrarFiltrosZonas(entradas) {
    filtrosZonasEvento.replaceChildren();

    entradas.forEach(function(entrada) {
        const boton = crearElemento(
            'button',
            'zone-filter-btn',
            entrada.NombreZona
        );

        boton.type = 'button';
        boton.dataset.id = entrada.IDZonaPrecio;

        if (Number(entrada.IDZonaPrecio) === Number(zonaSeleccionada)) {
            boton.classList.add('active');
        }

        boton.addEventListener('click', function() {
            zonaSeleccionada = entrada.IDZonaPrecio;

            mostrarFiltrosZonas(entradas);
            mostrarZonaSeleccionada(entrada);
        });

        filtrosZonasEvento.appendChild(boton);
    });
}

// Mostrar la zona seleccionada
function mostrarZonaSeleccionada(entrada) {
    if (!listaZonasEvento) return;
    listaZonasEvento.replaceChildren();

    const tarjeta = crearNodo('div', 'zone-card');
    const encabezado = crearNodo('div', 'zone-header');

    const titulo = crearElemento('h5', '', entrada.NombreZona);
    const capMaxZona = Number(entrada.CapacidadAsignada ?? 0);

    const capacidad = crearNodo(
        'span',
        '',
        `Capacidad máxima de zona: ${capMaxZona}`
    );

    encabezado.append(titulo, capacidad);

    const fila = crearNodo('div', 'row');

    // Precio
    const columnaPrecio = crearElemento('div', 'col-md-6 mb-3');
    const etiquetaPrecio = crearElemento(
        'label',
        'form-label',
        'Precio (L)'
    );

    const precio = crearNodo('input', 'form-control');
    precio.type = 'number';
    precio.min = '0';
    precio.step = '0.01';
    precio.value = entrada.Precio ?? 0;
    precio.dataset.campo = 'precio';

    precio.addEventListener('input', function() {
        entrada.Precio = Number(precio.value || 0);
    });

    columnaPrecio.append(etiquetaPrecio, precio);

    // Cantidad asignada
    const columnaCantidad = crearNodo('div', 'col-md-6 mb-3');
    const etiquetaCantidad = crearNodo(
        'label',
        'form-label',
        'Cantidad de boletos asignados'
    );

    const cantidad = crearNodo('input', 'form-control');
    cantidad.type = 'number';
    cantidad.min = '0';
    cantidad.step = '1';
    cantidad.value = entrada.CupoAsignado ?? 0;
    cantidad.dataset.campo = 'cantidad';

    cantidad.addEventListener('input', function() {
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


// Actualizar los totales de capacidad
function actualizarResumenCapacidad() {
    const totalAsignado = entradasEventoActual.reduce(
        function(total, entrada) {
            return total + Number(entrada.CupoAsignado || 0);
        },
        0
    );

    const restante = capacidadTotalEvento - totalAsignado;

    totalBoletosAsignados.textContent = totalAsignado;
    capacidadRestante.textContent = restante;

    const zonaExcedida = entradasEventoActual.find(
        z => Number(z.CupoAsignado || 0) > Number(z.CapacidadAsignada || 0)
    )

    if (zonaExcedida) {
        if (mensajeCapacidad) {
            mensajeCapacidad.textContent = `La zona "${zonaExcedida.NombreZona}" supera su capacidad máxima (${zonaExcedida.CapacidadAsignada}).`;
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


// Mostrar las zonas y entradas de un evento
function mostrarEntradasEvento(entradas) {
    entradasEventoActual = entradas;

    listaZonasEvento.replaceChildren();
    filtrosZonasEvento.replaceChildren();

    if (!entradas || entradas.length === 0) {
        listaZonasEvento.appendChild(
            crearElemento(
                'p',
                'text-secondary',
                'Este evento todavía no tiene zonas asignadas.'
            )
        );
        return;
    }

    zonaSeleccionada = entradas[0].IDZonaPrecio;

    mostrarFiltrosZonas(entradas);
    mostrarZonaSeleccionada(entradas[0]);
    actualizarResumenCapacidad();
}


//Gestionar las entradas de un evento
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
            listaZonasEvento.replaceChildren(crearNodo('p', 'text-secondary', 'Cargando zonas del recinto...'));
        }
        if (filtrosZonasEvento) filtrosZonasEvento.replaceChildren();

        const respuesta = await fetch(`${API_ENTRADAS_ADMIN_URL}/${idEventoGestionado}`);
        const zonas = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(zonas.mensaje || 'No se pudieron cargar las zonas del evento.');
        }

        mostrarEntradasEvento(zonas);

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

        const entradas = entradasEventoActual.map(entrada => ({
            IDZonasRecinto: Number(entrada.IDZonasRecinto),
            IDZonaPrecio: entrada.IDZonaPrecio ? Number(entrada.IDZonaPrecio) : null,
            Precio: Number(entrada.Precio || 0),
            CupoAsignado: Number(entrada.CupoAsignado || 0),
            CapacidadAsignada: Number(entrada.CapacidadAsignada || 0)
        }));

        for (const entrada of entradas) {
            if (!Number.isFinite(entrada.Precio) || entrada.Precio < 0) {
                throw new Error('Los precios no pueden ser negativos.');
            }
            if (!Number.isInteger(entrada.CupoAsignado) || entrada.CupoAsignado < 0) {
                throw new Error('Los cupos deben ser números enteros no negativos.');
            }
            if (entrada.CupoAsignado > entrada.CapacidadAsignada) {
                throw new Error('Una zona supera su capacidad máxima asignada en el recinto.');
            }
        }

        const totalAsignado = entradas.reduce((total, entrada) => total + entrada.CupoAsignado, 0);

        if (totalAsignado === 0) {
            throw new Error('Debes asignar al menos 1 boleto en alguna zona para habilitar la venta.');
        }

        if (totalAsignado > capacidadTotalEvento) {
            throw new Error('La suma de los boletos asignados supera la capacidad del recinto.');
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

// Solo registrar el listener si el botón existe en la pantalla actual (eventosadmin.html)
if (guardarEntradas) {
    guardarEntradas.addEventListener('click', guardarCambiosEntradas);
}
