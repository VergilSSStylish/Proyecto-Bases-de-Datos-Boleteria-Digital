const METODOS = {1: "Efectivo", 2: "Tarjeta", 3: "Transferencia" };
const lempiras = (n) => `L ${Number(n).toLocaleString("es-HN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const redondear = (n) => Math.round(n * 100) / 100;

document.addEventListener("DOMContentLoaded", () => {
    const API = "http://127.0.0.1:3000/api/taquilla";
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const tipo = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).tipo;
    document.getElementById("link-panel").hidden = tipo !== "Administrador";

    const $ = (id) => document.getElementById(id);

    // Teléfono con código de país; strictMode no deja escribir letras
    const iti = window.intlTelInput($("comprador-telefono"), {
        initialCountry: "hn",
        strictMode: true,
        loadUtils: () => import("/vendor/intl-tel-input/js/utils.js")
    });

    const selEvento = $("evento-select"), selZona = $("zona-select"), selDescuento = $("descuento-select");
    const listaAcomp = $("lista-acompanantes"), listaPagos = $("lista-pagos");
    let eventos = [], zonas = [], descuentos = [], total = 0;

    async function api(ruta, opciones = {}) {
        const respuesta = await fetch(API + ruta, {
            ...opciones,
            headers: {"authorization":  ` Bearer ${token}`, "Content-type": "application/json" }
        });
        if (respuesta.status === 401) {
            localStorage.removeItem("token");
            window.location.href = "login.html";
        }
        if (respuesta.status === 403) window.location.href = "cuenta.html";
        return respuesta.json();
    }

    const crear = (etiqueta, clase, texto) => {
        const e = document.createElement(etiqueta);
        e.className = clase;
        if (texto) e.textContent = texto;
        return e;
    };

    const opcion = (valor, texto, deshabilitado) => {
        const o = crear("option", "", texto);
        o.value = valor;
        o.disabled = !!deshabilitado;
        return o;
    };
    const evento = () => eventos.find(e => e.IDEvento == selEvento.value);

    async function cargarEventos() {
        const r = await api("/eventos");
        eventos = r.eventos || [];
        descuentos = r.descuentos || [];
        selDescuento.replaceChildren(...descuentos.map( d => 
            opcion(d.IDTipoDescuento, Number(d.Descuento) ?  `${d.Nombre} (-${Number(d.Descuento)} %)` : d.Nombre)));
        selEvento.replaceChildren(...eventos.map(e => opcion(e.IDEvento, 
            `${e.Titulo} · ${e.Fecha} ${e.HoraInicio.slice(0, 5)}${Number(e.Agotado) ? " · Agotado": ""}`, Number(e.Agotado))));
        if (!eventos.some(e => !Number(e.Agotado))) {
            selEvento.replaceChildren(opcion("", "No hay eventos a la venta"));
            selEvento.disabled = $("btn-cobrar").disabled = true;
            return;
        }
        selEvento.value = eventos.find(e => !Number(e.Agotado)).IDEvento;
        cambiarEvento();
    }

    async function cambiarEvento() {
        const r = await api(`/eventos/${selEvento.value}/zonas`);
        zonas = r.zonas || [];
        selZona.replaceChildren(...zonas.map(z => opcion(z.IDZonaPrecio, 
            `${z.NombreZona} · ${lempiras(z.Precio)} · ${z.CupoDisponible ? `quedan ${z.CupoDisponible}` : "agotada"}`, !z.CupoDisponible)));
        const libre = zonas.find(z => z.CupoDisponible);
        if (libre) selZona.value = libre.IDZonaPrecio;
        const e = evento();
        $("bloque-acompanantes").hidden = !Number(e.PermiteAcompanante);
        $("max-acompanantes").textContent = `(maximo ${e.MaxAcompanantes})`;
        listaAcomp.replaceChildren();
        recalcular();
    }
    selEvento.addEventListener("change", cambiarEvento);
    [selZona, selDescuento, $("cantidad")].forEach(c => c.addEventListener("input", recalcular));


    $("btn-acompanante").addEventListener("click", () => {
        if (listaAcomp.children.length >= evento().MaxAcompanantes) return mostrarError("Ya registro el maximo de acompañantes.");
        const fila = crear("div", "fila-campos fila-acompanante");
        fila.innerHTML = `
        <input type="text" class="campo-texto acomp-nombre" placeholder="Nombre del acompañante" maxlength="50" required>
        <input type="text" class="campo-texto acomp-dni" placeholder="DNI (13 dígitos)" maxlength="13" pattern="[0-9]{13}" required>
        <button type="button" class="btn-quitar" title="Quitar"><i class="fa-solid fa-xmark"></i></button>`;
        fila.querySelector(".btn-quitar").addEventListener("click", () => { fila.remove(); recalcular(); });
        listaAcomp.appendChild(fila);
        recalcular();
    });

    function recalcular() {
        const zona = zonas.find( z => z.IDZonaPrecio == selZona.value);
        const desc = descuentos.find( d => d.IDTipoDescuento == selDescuento.value);
        const boletos = (Number($("cantidad").value) || 0) + listaAcomp.children.length;
        const precio = zona ? Number(zona.Precio) : 0;
        const descuento = redondear(redondear(precio * Number(desc?.Descuento || 0) / 100) * boletos);
        const gravado = redondear(precio * boletos - descuento);
        const isv = redondear(gravado * 0.15);
        total = redondear(gravado + isv);
        $("resumen").innerHTML = `
        <span>${boletos} boleto(s) × ${lempiras(precio)}</span>
            <span>Descuento: -${lempiras(descuento)}</span>
            <span>ISV 15 %: ${lempiras(isv)}</span>
            <strong>Total: ${lempiras(total)}</strong>`;
        if (listaPagos.children.length === 1) listaPagos.querySelector(".pago-monto").value = total;
        calcularCambio();
    }

    async function cargarSucursal() {
        const r = await api("/sucursal");
        const nombre = $("sucursal-nombre"), select = $("sucursal-select");
        if (r.tipo === "Administrador") {
            nombre.textContent = "Vende como administrador desde:";
            select.replaceChildren(opcion("", "Seleccione la sucursal"), ...r.sucursales.map(s => opcion(s.IDSucursal, s.Nombre)));
            select.hidden = false;
            select.required = true;
            if (!r.sucursales.length) {
                nombre.textContent = "No hay sucursales activas.";
                $("btn-cobrar").disabled = true;
            }
        } else if (r.sucursal && Number(r.sucursal.Activo)) {
            nombre.textContent = `Sucursal: ${r.sucursal.Sucursal}`;
        } else {
            nombre.textContent = r.sucursal
                ? `La sucursal ${r.sucursal.Sucursal} está inactiva; no puede vender.`
                : "No tiene una sucursal asignada; pida al administrador que lo asigne.";
            $("btn-cobrar").disabled = true;
        }
    }

    function agregarPago(metodo = 1) {
        const fila = crear("div", "fila-campos fila-pago");
        fila.innerHTML = `
            <select class="evento-select pago-metodo">${Object.entries(METODOS).map(([v, t]) => `<option value="${v}">${t}</option>`).join("")}</select>
            <input type="number" class="campo-texto pago-monto" min="0.01" step="0.01" placeholder="Monto" required>
            <input type="text" class="campo-texto pago-referencia" maxlength="100">
            <button type="button" class="btn-opciones btn-datafono"><i class="fa-solid fa-credit-card"></i> Simular datáfono</button>
            <button type="button" class="btn-quitar" title="Quitar"><i class="fa-solid fa-xmark"></i></button>`;
        const metodoSel = fila.querySelector(".pago-metodo"), ref = fila.querySelector(".pago-referencia");
        metodoSel.value = metodo;
        const ajustar = () => {
            ref.hidden = metodoSel.value === "1";
            ref.required = !ref.hidden;
            ref.placeholder = metodoSel.value === "2" ?  "Autorizacion · ultimos 4" : "N.º de transferencia";
            fila.querySelector(".btn-datafono").hidden = metodoSel.value !== "2";
            fila.querySelector(".pago-monto").placeholder = metodoSel.value === "1" ? "Recibido" : "Monto";
            calcularCambio();
        };
        metodoSel.addEventListener("change", ajustar);
        fila.querySelector(".pago-monto").addEventListener("input", calcularCambio);
        fila.querySelector(".btn-datafono").addEventListener("click", () => {
            ref.value = `AUT ${Math.floor(100000 + Math.random() * 900000)} · ****${Math.floor(1000 + Math.random() * 9000)}`;
        });
        fila.querySelector(".btn-quitar").hidden = !listaPagos.children.length;
        fila.querySelector(".btn-quitar").addEventListener("click", () => { fila.remove(); calcularCambio(); });
        listaPagos.appendChild(fila);
        ajustar();
    }
    $("btn-pago").addEventListener("click", () => agregarPago(2));

    function leerPagos() {
        const filas = [...listaPagos.children].map( f => ({
            metodo: Number(f.querySelector(".pago-metodo").value),
            monto: Number(f.querySelector(".pago-monto").value) || 0,
            referencia: f.querySelector(".pago-referencia").value.trim()
        }));
        const otros = filas.filter(p => p.metodo !== 1);
        const recibido = redondear(filas.filter(p => p.metodo === 1).reduce((s, p) => s + p.monto, 0));
        const restante = redondear(total - otros.reduce((s, p) => s + p.monto, 0));
        const pagos = recibido ? [...otros, { metodo: 1, monto: Math.min(recibido, restante) }] : otros;
        return { pagos, recibido, restante, cambio: redondear(recibido - restante)};
    }
    function calcularCambio() {
        const { recibido, restante, cambio} = leerPagos();
        $("cambio").textContent = restante < 0 ? "Los otros metodos superan el total."
            : cambio < 0 ? `Falta ${lempiras(-cambio)}` : recibido ? `Cambio: ${lempiras(cambio)}` : "";
    }
    $("comprador-dni").addEventListener("change", async (e) => {
        if (!/^[0-9]{13}$/.test(e.target.value)) return;
        const { comprador } = await api(`/comprador/${e.target.value}`);
        if (!comprador) return;
        $("comprador-nombre").value = comprador.Nombre;
        iti.setNumber(comprador.Telefono || "");
        $("comprador-correo").value = comprador.Correo;
    });
    $("con-rtn").addEventListener("change", (e) => {
        $("bloque-rtn").hidden = !e.target.checked;
        $("rtn").required = $("razon-social").required = e.target.checked;
    });

    function mostrarError(texto) {
        $("mensaje").textContent = texto;
        $("mensaje").hidden = !texto;
    }

    $("form-venta").addEventListener("submit", async (e) => {
        e.preventDefault();
        const { pagos, cambio, restante } = leerPagos();
        if (restante < 0 || cambio < 0) return mostrarError($("cambio").textContent);
        if ($("comprador-telefono").value.trim() && !iti.isValidNumber()) {
            return mostrarError("El teléfono del comprador no es válido para ese país.");
        }
        $("btn-cobrar").disabled = true;
        const r = await api("/ventas", {
            method: "POST",
            body: JSON.stringify({
                idEvento: selEvento.value, idZonaPrecio: selZona.value, idTipoDescuento: selDescuento.value,
                idSucursal: $("sucursal-select").value,
                cantidad: $("cantidad").value,
                acompanantes: [...listaAcomp.children].map(f => ({
                    nombre: f.querySelector(".acomp-nombre").value, dni: f.querySelector(".acomp-dni").value })),
                comprador: {
                    dni: $("comprador-dni").value.trim(), nombre: $("comprador-nombre").value.trim(),
                    telefono: iti.getNumber(), correo: $("comprador-correo").value.trim(),
                },
                rtn: $("con-rtn").checked ? $("rtn").value: "", razonSocial: $("razon-social").value,
                pagos
            })
        });
        $("btn-cobrar").disabled = false;
        if (!r.exitoso) return mostrarError(r.mensaje);
        mostrarError("");
        imprimir(r.boletos);
        const idEvento = selEvento.value, idSucursal = $("sucursal-select").value;
        e.target.reset();
        selEvento.value = idEvento;
        $("sucursal-select").value = idSucursal;
        $("bloque-rtn").hidden = true;
        listaPagos.replaceChildren();
        agregarPago();
        await cambiarEvento();
        cargarTurno();
    });

    function imprimir(boletos) {
        $("impresion").replaceChildren(...boletos.map( b => {
            const boleto = crear("article", "boleto-impreso");
            const datos = crear("div", "");
            datos.append(
                crear("h4", "", b.Titulo),
                crear("p", "", `${b.Fecha} · ${b.HoraInicio.slice(0, 5)} · ${b.NombreZona}`),
                crear("p", "", b.EsAcompanante ? `Acompañante: ${b.NombreAcompanante}` : `Titular: ${b.NombreCliente}`),
                crear("p", "boleto-codigo", b.CodigoAlfanumerico),
                crear("p", "boleto-nota", `Factura ${b.NumeroFactura || ""} · Para devoluciones escriba a devoluciones@citybox.hn`));
            const qr = crear("img", "");
            qr.src = b.qr;
            qr.alt = b.CodigoAlfanumerico;
            boleto.append(datos, qr);
            return boleto;
        }));
        setTimeout(() => window.print(), 300);
    }


    async function cargarTurno() {
        const [v, c] = await Promise.all([api("/ventas"), api("/cierre")]);
        $("lista-ventas").replaceChildren(...(v.ventas || []).map(venta => {
            const fila = crear("div", "fila-boleto");
            const datos = crear("div", "fila-datos");
            datos.append(crear("strong", "", `${venta.Hora.slice(0, 5)} · ${venta.Nombre}`),
                crear("span", "fila-codigo", `${venta.NumeroFactura} · ${lempiras(venta.Total)}`));
            const boton = crear("button", "btn-canjear", "Boletos");
            boton.type = "button";
            boton.addEventListener("click", async () => {
                const r = await api(`/ventas/${venta.IDOrden}/boletos`);
                if (r.exitoso) imprimir(r.boletos);
            });
            const enlaceFactura = crear("a", "btn-canjear", "Imprimir factura");
            enlaceFactura.href = `factura.html?idFactura=${encodeURIComponent(venta.IDFactura)}&taquilla=1`;
            enlaceFactura.target = "_blank";
            enlaceFactura.rel = "noopener";
            fila.append(datos, boton, enlaceFactura);
            return fila;
        }));
        if (!v.ventas?.length) $("lista-ventas").textContent = "Todavia no ha vendido hoy";
        const cierre = c.cierre || [];
        $("cierre").replaceChildren(...cierre.map(m => crear("div", "fila-cierre", `${m.MetodoPago} · ${m.Ventas} venta(s) · ${lempiras(m.Total)}`)));
        const suma = cierre.reduce((s, m) => s + Number(m.Total), 0);
        $("cierre").appendChild(crear("strong", "fila-cierre", `Total del turno: ${lempiras(suma)}`));
    }

    $("btn-logout").addEventListener("click", () => {
        localStorage.removeItem("token");
        window.location.href = "login.html";
    })

    agregarPago();
    cargarSucursal();
    cargarEventos();
    cargarTurno();
});