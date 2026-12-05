document.addEventListener('DOMContentLoaded', async () => {
    const parametros = new URLSearchParams(window.location.search);
    const modoAdmin = parametros.get('admin') === '1';
    const modoTaquilla = parametros.get('taquilla') === '1';
    const API_FACTURAS_URL = modoAdmin
        ? 'http://127.0.0.1:3000/api/admin/facturas'
        : 'http://127.0.0.1:3000/api/facturas';
    const token = localStorage.getItem('token');
    const idFactura = parametros.get('idFactura');
    const loading = document.getElementById('invoice-loading');
    const error = document.getElementById('invoice-error');
    const contenido = document.getElementById('invoice-content');

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    if (modoAdmin) {
        const enlaceRegresar = document.getElementById('invoice-nav-tickets');
        enlaceRegresar.href = 'facturacionadmin.html';
        enlaceRegresar.textContent = 'Regresar';
        document.getElementById('invoice-nav-events').hidden = true;

        const enlaceTickets = document.getElementById('invoice-tickets-link');
        enlaceTickets.href = 'facturacionadmin.html';
        enlaceTickets.innerHTML = '<i class="fa-solid fa-arrow-left"></i> Regresar';
    }

    if (modoTaquilla) {
        const enlaceRegresar = document.getElementById('invoice-nav-tickets');
        enlaceRegresar.href = 'taquilla.html';
        enlaceRegresar.textContent = 'Regresar';
        document.getElementById('invoice-nav-events').hidden = true;

        const enlaceTickets = document.getElementById('invoice-tickets-link');
        enlaceTickets.href = 'taquilla.html';
        enlaceTickets.innerHTML = '<i class="fa-solid fa-arrow-left"></i> Regresar';
    }

    const moneda = (valor) => (`L ${Number(valor || 0).toFixed(2)}`);
    const mostrar = (id, valor) => {
        document.getElementById(id).textContent = valor || '—';
    };

    try {
        const respuesta = await fetch(`${API_FACTURAS_URL}/${encodeURIComponent(idFactura)}`, {
            headers: { Authorization: `Bearer ${token}` }
        });
        const resultado = await respuesta.json();

        if (respuesta.status === 401) {
            localStorage.removeItem('token');
            localStorage.removeItem('usuario');
            window.location.href = 'login.html';
            return;
        }

        if (respuesta.status === 403 && modoAdmin) {
            throw new Error('Acceso Denegado');
        }

        if (!respuesta.ok || !resultado.exitoso) {
            throw new Error(resultado.mensaje || 'No se pudo cargar la factura');
        }

        const factura = resultado.factura;

        mostrar('invoice-number', factura.NumeroFactura);
        mostrar('company-name', factura.NombreEmpresa);
        mostrar('company-legal-name', factura.RazonSocial);
        mostrar('company-rtn', factura.RTNEmpresa);
        mostrar('company-address', factura.DireccionEmpresa);
        mostrar('company-contact', [factura.Telefono_Empresa, factura.Correo_Empresa].filter(Boolean).join(' / '));
        if (factura.NombreSucursal) {
            mostrar('branch-info', `Sucursal: ${factura.NombreSucursal} · ${factura.DireccionSucursal}`);
            document.getElementById('branch-info').hidden = false;
        }
        mostrar('invoice-date', String(factura.FechaEmision).replace('T', ' ').slice(0, 16));
        mostrar('invoice-order', `#${factura.IDOrden}`);
        mostrar('invoice-cai', factura.CAI);
        mostrar('invoice-range', `${factura.RangoInicial} - ${factura.RangoFinal}`);
        mostrar('invoice-deadline', String(factura.FechaLimiteEmision).slice(0, 10));
        mostrar('customer-name', factura.NombreCliente);
        mostrar('customer-rtn', factura.RTNCliente || 'No registrado');
        mostrar('customer-legal-name', factura.RazonSocialCliente);

        const detalles = document.getElementById('invoice-details');
        detalles.replaceChildren();

        factura.Detalles.forEach(detalle => {
            const fila = document.createElement('tr');
            const valores = [
                detalle.Descripcion,
                moneda(detalle.PrecioUnitario),
                moneda(detalle.Descuento),
                `${(Number(detalle.TasaISV) * 100).toFixed(0)}%`,
                moneda(detalle.ISV),
                moneda(detalle.Subtotal),
                moneda(detalle.TotalDetalle)
            ];

            valores.forEach(valor => {
                const celda = document.createElement('td');
                celda.textContent = valor;
                fila.appendChild(celda);
            });

            detalles.appendChild(fila);
        });

        mostrar('invoice-subtotal', moneda(factura.Subtotal));
        mostrar('invoice-discount', moneda(factura.TotalDescuento));
        mostrar('invoice-taxed', moneda(factura.ImporteGravado15));
        mostrar('invoice-exempt', moneda(factura.ImporteExento));
        mostrar('invoice-exonerated', moneda(factura.ImporteExonerado));
        mostrar('invoice-isv', moneda(factura.ISV));
        mostrar('invoice-total', moneda(factura.Total));

        loading.hidden = true;
        contenido.hidden = false;

    } catch (errorCarga) {
        console.error('Error cargando factura:', errorCarga);
        loading.hidden = true;
        error.textContent = errorCarga.message || 'No se pudo cargar la factura';
        error.hidden = false;
    }

    document.getElementById('btn-print-invoice').addEventListener('click', () => window.print());
});
