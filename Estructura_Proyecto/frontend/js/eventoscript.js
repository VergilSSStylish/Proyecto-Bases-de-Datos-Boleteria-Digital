
const API_URL = 'http://127.0.0.1:3000/api/eventos';

let todosLosEventos = [];
let categoriaSeleccionada = 'all';

async function cargarEventos() {
    try {
        const respuesta = await fetch(API_URL);

        if (!respuesta.ok) {
            throw new Error('Error al obtener los eventos');
        }

        todosLosEventos = await respuesta.json();

        // carrusel de fondo
        mostrarCarruselFondo(todosLosEventos);

        if (document.querySelector('.events-container')) {
            const hoy = new Date().toISOString().substring(0, 10);

            const proximos = todosLosEventos
                .filter(evento => evento.Fecha &&
                    evento.Fecha.substring(0, 10) >= hoy)
                .sort((a, b) => a.Fecha.localeCompare(b.Fecha))
                .slice(0, 3);

            mostrarEventos(proximos);
        } else {
            mostrarEventos(todosLosEventos);
        }
    } catch (error) {
        console.error('Error:', error);
    }
}

function mostrarEventos(eventos) {
    const contenedor = document.getElementById('events-container')
        || document.querySelector('.events-container');

    if (!contenedor) return;

    contenedor.replaceChildren();

    const esCartelera = Boolean(document.getElementById('search-input'));
    const eventosOrdenados = esCartelera
        ? ordenarEventosPorTitulo(eventos)
        : eventos;

    if (eventosOrdenados.length === 0) {
        contenedor.textContent = 'No se encontraron eventos.';
        return;
    }

    eventosOrdenados.forEach(evento => {
        const tarjeta = document.createElement('a');
        tarjeta.classList.add('event-card');

        const rutaDetalle = location.pathname.includes('/pantallas/')
            ? 'detalleevento.html'
            : 'pantallas/detalleevento.html';

        tarjeta.href = `${rutaDetalle}?idEvento=${evento.IDEvento}`;
        tarjeta.style.textDecoration = 'none';

        const contenedorImagen = document.createElement('div');
        contenedorImagen.classList.add('event-img');

        const imagen = document.createElement('img');
        imagen.classList.add('event-image');

        const rutaBase = location.pathname.includes('/pantallas/')
            ? '../'
            : '';

        imagen.src = evento.RutaImagen
            ? rutaBase + evento.RutaImagen
            : rutaBase + 'assets/poster prueba.jpg';

        imagen.alt = evento.Titulo;

        imagen.onerror = () => {
            imagen.onerror = null;
            imagen.src = rutaBase + 'assets/poster prueba.jpg';
        };

        contenedorImagen.appendChild(imagen);

        const informacion = document.createElement('div');
        informacion.classList.add('event-info');

        const categorias = document.createElement('p');
        categorias.classList.add('event-category');

        categorias.textContent = (
            Array.isArray(evento.Categorias)
                ? evento.Categorias
                : []
        ).join(' · ');

        const titulo = document.createElement('h4');
        titulo.classList.add('event-title');
        titulo.textContent = evento.Titulo;

        const fecha = document.createElement('p');
        fecha.classList.add('event-date');
        fecha.textContent = formatearFecha(evento.Fecha);

        const ubicacion = document.createElement('p');
        ubicacion.classList.add('event-location');

        const icono = document.createElement('i');
        icono.classList.add('fa-solid', 'fa-location-dot');

        ubicacion.append(
            icono,
            document.createTextNode(
                ` ${evento.NombreRecinto}, ${evento.Municipio}`
            )
        );

        informacion.append(
            categorias,
            titulo,
            fecha,
            ubicacion
        );

        tarjeta.append(contenedorImagen, informacion);
        contenedor.appendChild(tarjeta);
    });
}

function ordenarEventosPorTitulo(eventos) {
    return [...eventos].sort((a, b) =>
        String(a.Titulo || '').localeCompare(
            String(b.Titulo || ''),
            'es',
            { sensitivity: 'base' }
        )
    );
}

let intervaloCarruselFondo = null;

function mostrarCarruselFondo(eventos) {
    const track = document.getElementById('hero-carousel-track');

    if (!track) return;

    track.replaceChildren();

    if (intervaloCarruselFondo) {
        clearInterval(intervaloCarruselFondo);
    }

    const rutaBase = location.pathname.includes('/pantallas/')
        ? '../'
        : '';

    const rutaAlternativa = rutaBase + 'assets/poster prueba.jpg';
    const eventosOrdenCarrusel = ordenarEventosPorTitulo(eventos);
    const eventosCarrusel = [...eventosOrdenCarrusel];

    while (eventosCarrusel.length > 0 && eventosCarrusel.length < 3) {
        eventosCarrusel.push(
            eventosOrdenCarrusel[
                eventosCarrusel.length % eventosOrdenCarrusel.length
            ]
        );
    }

    if (eventosOrdenCarrusel.length > 3) {
        eventosCarrusel.push(...eventosOrdenCarrusel.slice(0, 3));
    }

    track.style.transition = 'none';
    track.style.transform = 'translateX(0)';

    eventosCarrusel.forEach(evento => {
        const img = document.createElement('img');
        img.src = evento.RutaImagen
            ? rutaBase + evento.RutaImagen
            : rutaAlternativa;
        img.alt = '';
        img.onerror = () => {
            img.onerror = null;
            img.src = rutaAlternativa;
        };
        track.appendChild(img);
    });

    if (eventosOrdenCarrusel.length <= 3) return;

    let posicion = 0;

    intervaloCarruselFondo = setInterval(() => {
        posicion++;

        track.style.transition = 'transform 1s ease';
        track.style.transform = `translateX(-${posicion * 33.333}%)`;

        if (posicion === eventosOrdenCarrusel.length) {
            setTimeout(() => {
                track.style.transition = 'none';
                track.style.transform = 'translateX(0)';
                posicion = 0;
            }, 1000);
        }
    }, 4000);
}

function formatearFecha(fecha) {
    if (!fecha) return 'Fecha por confirmar';

    const [anio, mes, dia] = fecha.substring(0, 10).split('-');

    const fechaLocal = new Date(
        Number(anio),
        Number(mes) - 1,
        Number(dia)
    );

    return fechaLocal.toLocaleDateString('es-HN', {
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });
}

// Búsqueda y filtros
function aplicarFiltros() {
    const campoBusqueda = document.getElementById('search-input');

    const busqueda = campoBusqueda
        ? campoBusqueda.value.toLowerCase().trim()
        : '';

    const eventosFiltrados = todosLosEventos.filter(evento => {
        const categorias = Array.isArray(evento.Categorias)
            ? evento.Categorias
            : typeof evento.Categorias === 'string'
                ? evento.Categorias.split(',').map(c => c.trim())
                : [];

        const coincideBusqueda =
            (evento.Titulo || '').toLowerCase().includes(busqueda) ||
            (evento.Descripcion || '').toLowerCase().includes(busqueda) ||
            (evento.NombreRecinto || '').toLowerCase().includes(busqueda) ||
            (evento.Municipio || '').toLowerCase().includes(busqueda) ||
            (evento.Fecha || '').toLowerCase().includes(busqueda) ||
            (evento.HoraInicio || '').toLowerCase().includes(busqueda) ||
            categorias.some(categoria =>
                categoria.toLowerCase().includes(busqueda)
            );

        const coincideCategoria =
            categoriaSeleccionada === 'all' ||
            categorias.some(categoria =>
                categoria.toLowerCase() ===
                categoriaSeleccionada.toLowerCase()
            );

        return coincideBusqueda && coincideCategoria;
    });

    mostrarEventos(eventosFiltrados);
}

// Barra de búsqueda
const campoBusqueda = document.getElementById('search-input');

if (campoBusqueda) {
    campoBusqueda.addEventListener('input', aplicarFiltros);
}


// Cargar categorías
async function cargarCategorias() {
    const contenedor = document.getElementById('category-filters');

    if (!contenedor) return;

    try {
        const respuesta = await fetch(
            'http://127.0.0.1:3000/api/eventos/categorias'
        );

        if (!respuesta.ok) {
            throw new Error('Error al obtener categorías');
        }

        const categorias = await respuesta.json();

        // Evitar duplicar botones
        contenedor.querySelectorAll(
            '.filter-btn:not([data-category="all"])'
        ).forEach(boton => boton.remove());

        categorias.forEach(fila => {
            // Aceptar ambos formatos de respuesta
            const nombreCategoria = fila.Categoria || fila.Nombre;

            if (!nombreCategoria) return;

            const boton = document.createElement('button');

            boton.classList.add('filter-btn');
            boton.dataset.category = nombreCategoria;
            boton.textContent = nombreCategoria;

            boton.addEventListener('click', () => {
                contenedor.querySelector('.filter-btn.active')
                    ?.classList.remove('active');

                boton.classList.add('active');
                categoriaSeleccionada = nombreCategoria;

                aplicarFiltros();
            });

            contenedor.appendChild(boton);
        });

    } catch (error) {
        console.error('Error al cargar categorías:', error);
    }

    const botonTodos = contenedor.querySelector(
        '[data-category="all"]'
    );

    if (botonTodos) {
        botonTodos.addEventListener('click', () => {
            contenedor.querySelector('.filter-btn.active')
                ?.classList.remove('active');

            botonTodos.classList.add('active');
            categoriaSeleccionada = 'all';

            aplicarFiltros();
        });
    }
}


// Inicialización
cargarEventos();

if (document.getElementById('category-filters')) {
    cargarCategorias();
}
