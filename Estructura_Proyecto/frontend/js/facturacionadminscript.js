document.addEventListener('DOMContentLoaded', () => {
    const API_FACTURAS_URL = 'http://127.0.0.1:3000/api/admin/facturas';
    const token = localStorage.getItem('token');
    const cuerpo = document.getElementById('lista-facturas');
    const busqueda = document.getElementById('buscar-factura');
    const estado = document.getElementById('estado-factura');
    const desde = document.getElementById('factura-desde');
    const hasta = document.getElementById('factura-hasta');
    const cantidadFacturas = document.getElementById('cantidad-facturas');
    const totalFacturado = document.getElementById('total-facturado');
    const paginaTexto = document.getElementById('pagina-facturas');
    const btnAtras = document.getElementById('pagina-anterior');
    const btnSig = document.getElementById('pagina-siguiente');
    const tamPagina = 10;

    let facturas = [];
    let paginaActual = 1;

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const moneda = valor => `L ${Number(valor || 0).toLocaleString('es-HN', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;

    const mostrarFecha = valor => {
        const [anio, mes, dia] = String(valor).slice(0, 10).split('-');
        return anio && mes && dia ? `${dia}/${mes}/${anio}` : '—';
    };

    function crearCelda(texto) {
        const celda = document.createElement('td');
        celda.textContent = texto;
        return celda;
    }

    function mostrarFilas() {
        const txtBusqueda = busqueda.value.trim().toLowerCase();
        const estadoSelec = estado.value;

        const facturasFiltradas = facturas.filter(factura => {
            const textoFactura = [
                factura.NumeroFactura,
                factura.Cliente,
                factura.RTN
            ].join(' ').toLowerCase();
            const fechaFactura = String(factura.FechaEmision).slice(0, 10);

            return (!txtBusqueda || textoFactura.includes(txtBusqueda)) &&
                (!estadoSelec || String(factura.Estado) === estadoSelec) &&
                (!desde.value || fechaFactura >= desde.value) &&
                (!hasta.value || fechaFactura <= hasta.value);
        });

        const totalPaginas = Math.max(1, Math.ceil(facturasFiltradas.length / tamPagina));
        paginaActual = Math.min(paginaActual, totalPaginas);
        const inicio = (paginaActual - 1) * tamPagina;
        const facturasPagina = facturasFiltradas.slice(inicio, inicio + tamPagina);

        cuerpo.replaceChildren();

        if (facturasPagina.length === 0) {
            const fila = document.createElement('tr');
            const celda = crearCelda('No se encontraron facturas.');
            celda.colSpan = 7;
            fila.appendChild(celda);
            cuerpo.appendChild(fila);
        } else {
            facturasPagina.forEach(factura => {
                const fila = document.createElement('tr');
                const estadoTexto = factura.EstadoTexto || 'Desconocido';
                const estadoClase = Number(factura.Estado) === 1
                    ? 'aprobado'
                    : Number(factura.Estado) === 2 ? 'rechazado' : 'pendiente';

                fila.appendChild(crearCelda(factura.NumeroFactura));
                fila.appendChild(crearCelda(factura.Cliente));
                fila.appendChild(crearCelda(factura.RTN || '—'));
                fila.appendChild(crearCelda(mostrarFecha(factura.FechaEmision)));
                fila.appendChild(crearCelda(moneda(factura.Total)));

                const celdaEstado = document.createElement('td');
                const etiquetaEstado = document.createElement('span');
                etiquetaEstado.className = `facturacion-estado ${estadoClase}`;
                etiquetaEstado.textContent = estadoTexto;
                celdaEstado.appendChild(etiquetaEstado);
                fila.appendChild(celdaEstado);

                const celdaAcciones = document.createElement('td');
                const enlaceFactura = document.createElement('a');
                enlaceFactura.className = 'btn btn-outline-warning btn-sm';
                enlaceFactura.href =
                    `factura.html?idFactura=${encodeURIComponent(factura.IDFactura)}&admin=1`;
                enlaceFactura.innerHTML = '<i class="fa-solid fa-file-invoice"></i> Factura';
                celdaAcciones.appendChild(enlaceFactura);
                fila.appendChild(celdaAcciones);
                cuerpo.appendChild(fila);
            });
        }

        cantidadFacturas.textContent = facturasFiltradas.length.toLocaleString('es-HN');
        const totalEmitido = facturasFiltradas
            .filter(factura => Number(factura.Estado) === 1)
            .reduce((suma, factura) => suma + Number(factura.Total || 0), 0);
        totalFacturado.textContent = moneda(totalEmitido);
        paginaTexto.textContent = `${paginaActual} / ${totalPaginas}`;
        btnAtras.disabled = paginaActual <= 1;
        btnSig.disabled = paginaActual >= totalPaginas;
    }

    async function cargarFacturas() {
        try {
            const respuesta = await fetch(API_FACTURAS_URL, {
                headers: { Authorization: `Bearer ${token}` }
            });
            const resultado = await respuesta.json();

            if (respuesta.status === 401 || respuesta.status === 403) {
                localStorage.removeItem('token');
                localStorage.removeItem('usuario');
                window.location.href = 'login.html';
                return;
            }

            if (!respuesta.ok || !resultado.exitoso) {
                throw new Error(resultado.mensaje || 'No se pudieron cargar las facturas.');
            }

            facturas = resultado.facturas;
            mostrarFilas();
        } catch (error) {
            console.error('Error al cargar facturas:', error);
            cuerpo.replaceChildren();
            const fila = document.createElement('tr');
            const celda = crearCelda(error.message || 'No se pudieron cargar las facturas.');
            celda.colSpan = 7;
            fila.appendChild(celda);
            cuerpo.appendChild(fila);
        }
    }

    [busqueda, estado, desde, hasta].forEach(elemento => {
        const evento = elemento === busqueda ? 'input' : 'change';
        elemento.addEventListener(evento, () => {
            paginaActual = 1;
            mostrarFilas();
        });
    });

    btnAtras.addEventListener('click', () => {
        if (paginaActual > 1) {
            paginaActual--;
            mostrarFilas();
        }
    });

    btnSig.addEventListener('click', () => {
        paginaActual++;
        mostrarFilas();
    });

    cargarFacturas();
});
