
const API_URL = 'http://127.0.0.1:3000/api/admin/dashboard';

let datosOcupacion = [];

const elementos = {
    nombre: document.getElementById('nombre-admin'),
    ingresos: document.getElementById('total-ingresos'),
    boletos: document.getElementById('total-boletos'),
    eventos: document.getElementById('total-eventos'),
    clientes: document.getElementById('total-clientes'),
    listaEventos: document.getElementById('lista-eventos')
};

// Cargar dashboard
document.addEventListener('DOMContentLoaded', cargarDashboard);

//Cerrar sesión
document.addEventListener("DOMContentLoaded", () => {
    const logoutBtn = document.getElementById("logout-btn");
    if (logoutBtn) {
        logoutBtn.addEventListener("click", () => {
            localStorage.removeItem("token");
            localStorage.removeItem("usuario");
            window.location.href = "login.html";
        });
    }
});


async function cargarDashboard() {
    const token = localStorage.getItem('token');

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    try {
        const respuesta = await fetch(API_URL, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        const datos = await respuesta.json();

        if (respuesta.status === 401 || respuesta.status === 403) {
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            window.location.href = 'login.html';
            return;
        }

        if (!respuesta.ok || !datos.exitoso) {
            throw new Error(datos.mensaje || 'Error al cargar el dashboard.');
        }

        mostrarAdministrador(datos.administrador);
        mostrarEstadisticas(datos.estadisticas);
        mostrarProximosEventos(datos.proximosEventos);

        mostrarGraficoIngresos(datos.graficos.ingresosPorEvento || []);

        datosOcupacion = datos.graficos.ocupacionPorZona || [];
        prepararSelectorOcupacion();
        mostrarRankingEventos(datos.graficos.eventosMasVendidos || []);
    } catch (error) {
        console.error('Error en dashboard:', error);
        alert(error.message);
    }
}

// Nombre del administrador
function mostrarAdministrador(admin) {
    if (elementos.nombre) {
        elementos.nombre.textContent = admin.Nombre;
    }
}

// Estadísticas generales
function mostrarEstadisticas(datos) {
    elementos.ingresos.textContent =
        `L ${Number(datos.ingresos).toLocaleString('es-HN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

    elementos.boletos.textContent =
        Number(datos.boletos).toLocaleString('es-HN');

    elementos.eventos.textContent =
        Number(datos.eventos).toLocaleString('es-HN');

    elementos.clientes.textContent =
        Number(datos.clientes).toLocaleString('es-HN');
}

// Próximos eventos
// Próximos eventos
function mostrarProximosEventos(eventos) {
    const contenedor = elementos.listaEventos;

    if (!contenedor) return;

    contenedor.innerHTML = '';

    if (!eventos || eventos.length === 0) {
        contenedor.innerHTML =
            '<p class="empty-message">No hay próximos eventos.</p>';
        return;
    }

    eventos.forEach(evento => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'evento-card';

        const fecha = new Date(evento.Fecha + 'T00:00:00');

        const fechaContenedor = document.createElement('div');
        fechaContenedor.className = 'evento-fecha';

        const dia = document.createElement('span');
        dia.className = 'evento-dia';
        dia.textContent = fecha.getDate();

        const mes = document.createElement('span');
        mes.className = 'evento-mes';
        mes.textContent = fecha.toLocaleDateString('es-HN', {
            month: 'short'
        });

        fechaContenedor.append(dia, mes);

        const informacion = document.createElement('div');
        informacion.className = 'evento-info';

        const titulo = document.createElement('h4');
        titulo.className = 'evento-titulo';
        titulo.textContent = evento.Titulo;

        const recinto = document.createElement('p');
        recinto.className = 'evento-detalle';
        recinto.textContent =
            evento.NombreRecinto || 'Recinto no disponible';

        const municipio = document.createElement('p');
        municipio.className = 'evento-detalle';
        municipio.textContent = evento.Municipio || '';

        const hora = document.createElement('p');
        hora.className = 'evento-detalle';
        hora.textContent = evento.HoraInicio || '';

        informacion.append(titulo, recinto, municipio, hora);

        tarjeta.append(fechaContenedor, informacion);
        contenedor.appendChild(tarjeta);
    });
}

// Crear una barra de progreso

// Crear una barra de progreso con tooltip
function crearBarra(nombre, porcentaje, detalle, color = '#277dff', tooltip = '') {
    const porcentajeSeguro = Math.max(0, Math.min(100, Number(porcentaje) || 0));

    const item = document.createElement('div');
    item.className = 'barra-item';
    item.tabIndex = 0;
    item.setAttribute('role', 'group');
    item.setAttribute('aria-label', `${nombre}: ${tooltip || detalle}`);

    const informacion = document.createElement('div');
    informacion.className = 'barra-info';

    const titulo = document.createElement('span');
    titulo.className = 'barra-nombre';
    titulo.textContent = nombre;

    const valor = document.createElement('span');
    valor.className = 'barra-porcentaje';
    valor.textContent = `${porcentajeSeguro.toFixed(2)}%`;

    informacion.append(titulo, valor);

    const fondo = document.createElement('div');
    fondo.className = 'barra-fondo';

    const progreso = document.createElement('div');
    progreso.className = 'barra-progreso';
    progreso.style.width = `${porcentajeSeguro}%`;
    progreso.style.backgroundColor = color;

    fondo.appendChild(progreso);

    const descripcion = document.createElement('p');
    descripcion.className = 'barra-detalle';
    descripcion.textContent = detalle;

    const tooltipElemento = document.createElement('div');
    tooltipElemento.className = 'barra-tooltip';
  tooltipElemento.textContent = tooltip || detalle;
tooltipElemento.style.whiteSpace = 'pre-line';
    tooltipElemento.setAttribute('role', 'tooltip');

    item.append(informacion, fondo, descripcion, tooltipElemento);

    return item;
}


// Barras de ingresos por evento
// Barras de ingresos por evento
function mostrarGraficoIngresos(datos) {
    const contenedor = document.getElementById('grafico-ingresos');

    if (!contenedor) return;

    contenedor.innerHTML = '';

    if (!datos || datos.length === 0) {
        contenedor.innerHTML =
            '<p class="barras-vacio">No hay información de ingresos.</p>';
        return;
    }

    // Ordenar de mayor a menor ingreso
    const eventosOrdenados = [...datos].sort(
        (a, b) => Number(b.IngresosTotales) - Number(a.IngresosTotales)
    );

    // Calcular la suma de los ingresos de todos los eventos
    const ingresosTotales = eventosOrdenados.reduce(
        (total, evento) => total + (Number(evento.IngresosTotales) || 0),
        0
    );

    eventosOrdenados.forEach(evento => {
        const ingreso = Number(evento.IngresosTotales) || 0;

        // Porcentaje respecto al total de ingresos
        const porcentaje = ingresosTotales > 0
            ? (ingreso / ingresosTotales) * 100
            : 0;

        const detalle = `L ${ingreso.toLocaleString('es-HN', {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2
        })}`;

        
contenedor.appendChild(
   
    crearBarra(
        `${evento.NombreEvento} (${Number(evento.Estado) === 1 ? 'Activo' : 'Inactivo'})`,
        porcentaje,
        detalle,
        Number(evento.Estado) === 1 ? '#277dff' : '#8a8f98',
        `Ingresos generados: ${detalle}\n` +
        `Posición: #${eventosOrdenados.indexOf(evento) + 1} de ${eventosOrdenados.length}`
    )

);

    });
}
// Preparar selector de eventos
function prepararSelectorOcupacion() {
    const contenedor = document.getElementById('grafico-ocupacion');

    if (!contenedor) return;

    contenedor.innerHTML = '';

    const selector = document.createElement('select');
    selector.id = 'selector-evento-ocupacion';
    selector.className = 'selector-evento-grafico';

    contenedor.appendChild(selector);

    const zonasContainer = document.createElement('div');
    zonasContainer.id = 'barras-ocupacion';
    zonasContainer.className = 'barras-container';

    contenedor.appendChild(zonasContainer);

    // Obtener eventos disponibles
    const eventos = new Map();

    datosOcupacion.forEach(zona => {
        const id = zona.IDEvento ?? zona.NombreEvento;

        if (!eventos.has(id)) {
            eventos.set(id, zona.NombreEvento);
        }
    });

    if (eventos.size === 0) {
        selector.style.display = 'none';
        zonasContainer.innerHTML =
            '<p class="barras-vacio">No hay información de ocupación.</p>';
        return;
    }

    eventos.forEach((nombre, id) => {
        const opcion = document.createElement('option');
        opcion.value = id;
        opcion.textContent = nombre;
        selector.appendChild(opcion);
    });

    selector.addEventListener('change', () => {
        mostrarGraficoOcupacion(selector.value);
    });

    mostrarGraficoOcupacion(selector.value);
}

// Mostrar ocupación por zona del evento seleccionado
function mostrarGraficoOcupacion(idEvento) {
    const contenedor = document.getElementById('barras-ocupacion');

    if (!contenedor) return;

    contenedor.innerHTML = '';

    const zonas = datosOcupacion.filter(zona => {
        const id = zona.IDEvento ?? zona.NombreEvento;
        return String(id) === String(idEvento);
    });

    if (zonas.length === 0) {
        contenedor.innerHTML =
            '<p class="barras-vacio">No hay zonas disponibles.</p>';
        return;
    }

    zonas.forEach(zona => {
        const capacidad = Number(zona.CapacidadTotal) || 0;
        const ocupados = Number(zona.CuposOcupados) || 0;
        const disponibles = Math.max(0, capacidad - ocupados);

        const porcentaje = capacidad > 0
            ? (ocupados / capacidad) * 100
            : 0;

        const detalle =
            `${ocupados.toLocaleString('es-HN')} ocupados · ${disponibles.toLocaleString('es-HN')} disponibles`;

        
contenedor.appendChild(
    crearBarra(
        zona.NombreZona,
        porcentaje,
        detalle,
        '#277dff',
        `Zona: ${zona.NombreZona}\nCapacidad total: ${capacidad}\nOcupados: ${ocupados}\nDisponibles: ${disponibles}\nOcupación: ${porcentaje.toFixed(2)}%`
    )
);

    });
}
function mostrarRankingEventos(eventos) {
    const contenedor = document.getElementById('ranking-eventos');

    if (!contenedor) return;

    contenedor.innerHTML = '';

    if (!eventos || eventos.length === 0) {
        contenedor.innerHTML = `
            <p class="barras-vacio">
                Todavía no hay eventos con boletos vendidos.
            </p>
        `;
        return;
    }

    const totalBoletos = eventos.reduce(
        (total, evento) =>
            total + (Number(evento.TotalBoletosVendidos) || 0),
        0
    );

    eventos.slice(0, 10).forEach((evento, indice) => {
        const tarjeta = document.createElement('div');
        tarjeta.className = 'ranking-item';
        tarjeta.tabIndex = 0;

        const boletosVendidos =
            Number(evento.TotalBoletosVendidos) || 0;

        const porcentajeVentas = totalBoletos > 0
            ? (boletosVendidos / totalBoletos) * 100
            : 0;

        const tooltip = document.createElement('div');
        tooltip.className = 'barra-tooltip';
        tooltip.textContent =
            `Participación en las ventas: ${porcentajeVentas.toFixed(2)}%`;
        tooltip.setAttribute('role', 'tooltip');

        const posicion = document.createElement('span');
        posicion.className = 'ranking-posicion';
        posicion.textContent = `#${indice + 1}`;

        const imagen = document.createElement('img');
        imagen.className = 'ranking-imagen';
        const imagenPredeterminada = '../assets/poster%20prueba.jpg';
        let mostrandoImagenPredeterminada = !evento.RutaImagen;
        imagen.src = mostrandoImagenPredeterminada
            ? imagenPredeterminada
            : resolverRutaImagen(evento.RutaImagen);
        imagen.alt = evento.NombreEvento;

        imagen.onerror = () => {
            if (mostrandoImagenPredeterminada) {
                imagen.style.display = 'none';
                return;
            }

            mostrandoImagenPredeterminada = true;
            imagen.src = imagenPredeterminada;
        };

        const informacion = document.createElement('div');
        informacion.className = 'ranking-info';

        const nombre = document.createElement('p');
        nombre.className = 'ranking-nombre';
        nombre.textContent = evento.NombreEvento;

        const vendidos = document.createElement('p');
        vendidos.className = 'ranking-vendidos';
        vendidos.innerHTML = `
            <strong>${boletosVendidos.toLocaleString('es-HN')}</strong>
            boletos vendidos
        `;

        informacion.append(nombre, vendidos);
        tarjeta.append(posicion, imagen, informacion, tooltip);

        contenedor.appendChild(tarjeta);
    });
}

function resolverRutaImagen(rutaImagen) {
    if (/^(https?:|data:)/i.test(rutaImagen) || rutaImagen.startsWith('/')) {
        return rutaImagen;
    }

    return `../${rutaImagen}`;
}


function cerrarSesion() {
    localStorage.removeItem('token');
    localStorage.removeItem('usuario');

    window.location.replace('../pantallas/login.html');
}

