document.addEventListener('DOMContentLoaded', async () => {
    const API_FACTURAS_URL = 'http://127.0.0.1:3000/api/facturas';
    const token = localStorage.getItem('token');
    const idFactura = new URLSearchParams(window.location.search).get('idFactura');
    const loading = document.getElementById('invoice-loading');
    const error = document.getElementById('invoice-error');
    const contenido = document.getElementById('invoice-content');

    if (!token) {
        window.location.href = 'login.html';
        return;
    }

    const moneda = valor => `L ${Number(valor || 0).toFixed(2)}`;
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
            window.location.href = 'login.html';
            return;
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
        mostrar('invoice-date', String(factura.FechaEmision).replace('T', ' ').slice(0, 16));
        mostrar('invoice-order', `#${factura.IDOrden}`);
        mostrar('invoice-cai', factura.CAI);
        mostrar('invoice-range', `${factura.RangoInicial} - ${factura.RangoFinal}`);
        mostrar('invoice-deadline', String(factura.FechaLimiteEmision).slice(0, 10));
        mostrar('customer-name', factura.NombreCliente);
        mostrar('customer-rtn', factura.RTNCliente || 'No registrado');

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
