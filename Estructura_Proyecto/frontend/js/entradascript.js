const API_ENTRADAS_URL = 'http://127.0.0.1:3000/api/entradas/evento';

const parametros = new URLSearchParams(window.location.search);
const idEvento = Number(parametros.get('idEvento'));
const listaEntradas = document.getElementById('tickets-list');
const esPaginaEntradas = Boolean(listaEntradas);
const btnAtras = document.getElementById('btn-back');
const btnCarrito = document.getElementById('btn-add-to-cart');
const linkCarrito = document.getElementById('link-carrito');
const cartBadge = document.getElementById('cart-badge');


const filtrosZonasEvento= document.getElementById('filtros-zonas-evento');
const mensajeCapacidad= document.getElementById('mensaje-capacidad')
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
    listaZonasEvento.replaceChildren();

    const tarjeta = crearElemento('div', 'zone-card');
    const encabezado = crearElemento('div', 'zone-header');

    const titulo = crearElemento('h5', '', entrada.NombreZona);

    const capacidad = crearElemento(
        'span',
        '',
        `Capacidad máxima: ${entrada.CapacidadAsignada ?? 'Pendiente'}`
    );

    encabezado.append(titulo, capacidad);

    const fila = crearElemento('div', 'row');

    // Precio
    const columnaPrecio = crearElemento('div', 'col-md-6 mb-3');

    const etiquetaPrecio = crearElemento(
        'label',
        'form-label',
        'Precio (L)'
    );

    const precio = crearElemento('input', 'form-control');
    precio.type = 'number';
    precio.min = '0';
    precio.step = '0.01';
    precio.value = entrada.Precio;
    precio.dataset.campo = 'precio';

    precio.addEventListener('input', function() {
        entrada.Precio = Number(precio.value || 0);
    });

    columnaPrecio.append(etiquetaPrecio, precio);

    // Cantidad asignada
    const columnaCantidad = crearElemento('div', 'col-md-6 mb-3');

    const etiquetaCantidad = crearElemento(
        'label',
        'form-label',
        'Cantidad de boletos asignados'
    );

    const cantidad = crearElemento('input', 'form-control');
    cantidad.type = 'number';
    cantidad.min = '0';
    cantidad.step = '1';
    cantidad.value = entrada.CupoAsignado ?? 0;
    cantidad.dataset.campo = 'cantidad';

    cantidad.addEventListener('input', function() {
        entrada.CupoAsignado = Number(cantidad.value || 0);
        actualizarResumenCapacidad();
    });

    columnaCantidad.append(etiquetaCantidad, cantidad);

    fila.append(columnaPrecio, columnaCantidad);

    tarjeta.append(encabezado, fila);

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

    if (restante < 0) {
        mensajeCapacidad.textContent =
            'La suma de los boletos asignados supera la capacidad del recinto.';
    } else {
        mensajeCapacidad.textContent = '';
    }

    return restante >= 0;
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


// Gestionar las entradas de un evento
async function gestionarEntradas(idEvento) {
    try {
        const evento = eventosAdmin.find(function(evento) {
            return Number(evento.IDEvento) === Number(idEvento);
        });

        if (!evento) {
            
            throw new Error('No se encontró el evento seleccionado.');
        }
        idEventoGestionado = Number(idEvento);
        nombreEventoEntradas.textContent = evento.Titulo;

        recintoEventoEntradas.textContent =
            evento.NombreRecinto || 'Sin recinto';

       const respuestaCapacidad = await fetch(
    `http://127.0.0.1:3000/api/entradas/capacidad/${idEvento}`
);

const datosCapacidad = await respuestaCapacidad.json();

if (!respuestaCapacidad.ok) {
    throw new Error(
        datosCapacidad.mensaje || 'No se pudo obtener la capacidad del recinto.'
    );
}

capacidadTotalEvento = Number(datosCapacidad.CapacidadTotal);
        capacidadRecinto.textContent = capacidadTotalEvento;
        totalBoletosAsignados.textContent = '0';
        capacidadRestante.textContent = capacidadTotalEvento;
        mensajeCapacidad.textContent = '';

        listaZonasEvento.replaceChildren(
            crearElemento('p', 'text-secondary', 'Cargando zonas...')
        );

        filtrosZonasEvento.replaceChildren();

        const respuesta = await fetch(
            `${API_URL_EVENTOS}/entradas/evento/${idEvento}`
        );

        const entradas = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(
                entradas.mensaje || 'No se pudieron cargar las entradas.'
            );
        }

        mostrarEntradasEvento(entradas);

        const modal = bootstrap.Modal.getOrCreateInstance(
            document.getElementById('modalGestionarEntradas')
        );

        modal.show();

    } catch (error) {
        console.error('Error al gestionar entradas:', error);
        alert(error.message);
    }
    }
    // Permitir que eventosadminscript.js acceda a esta función
window.gestionarEntradas = gestionarEntradas;


// Guardar cambios de precios y cupos
async function guardarCambiosEntradas() {
    try {
        if (!idEventoGestionado) {
            throw new Error('No se ha seleccionado ningún evento.');
        }

        const entradas = entradasEventoActual.map(entrada => ({
            IDZonaPrecio: Number(entrada.IDZonaPrecio),
            Precio: Number(entrada.Precio),
            CupoAsignado: Number(entrada.CupoAsignado)
        }));

        // Validar precios y cupos
        for (const entrada of entradas) {

            if (!Number.isFinite(entrada.Precio) || entrada.Precio < 0) {
                throw new Error('Los precios no pueden ser negativos.');
            }

            if (!Number.isInteger(entrada.CupoAsignado) || entrada.CupoAsignado < 0) {
                throw new Error('Los cupos deben ser números enteros no negativos.');
            }
        }

        // Validar capacidad total del recinto
        const totalAsignado = entradas.reduce(
            (total, entrada) => total + entrada.CupoAsignado,
            0
        );

        if (totalAsignado > capacidadTotalEvento) {
            throw new Error('La suma de los boletos asignados supera la capacidad del recinto.');
        }

        const respuesta = await fetch(
            `${API_ENTRADAS_URL}/${idEventoGestionado}`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ entradas })
            }
        );

        const resultado = await respuesta.json();

        if (!respuesta.ok) {
            throw new Error(resultado.mensaje || 'No se pudieron guardar los cambios.');
        }

        alert(resultado.mensaje);

    } catch (error) {
        console.error('Error al guardar las entradas:', error);
        alert(error.message);
    }
}
guardarEntradas.addEventListener('click', guardarCambiosEntradas);