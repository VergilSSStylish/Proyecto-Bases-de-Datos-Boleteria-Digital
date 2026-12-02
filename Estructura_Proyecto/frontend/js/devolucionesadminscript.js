// P06: solicitudes de devolución en Facturación del administrador
const API_DEV = "http://127.0.0.1:3000/api/devoluciones";
const CLASE_ESTADO = { 1: "pendiente", 2: "aprobado", 3: "rechazado" };

document.addEventListener("DOMContentLoaded", () => {
    const token = localStorage.getItem("token");
    const $ = (id) => document.getElementById(id);
    const lempiras = (n) => `L ${Number(n).toLocaleString("es-HN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const fecha = (f) => String(f).slice(0, 10).split("-").reverse().join("/");
    let solicitudes = [];
    let actual = null;

    async function api(ruta, opciones = {}) {
        const respuesta = await fetch(API_DEV + ruta, {
            ...opciones,
            headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" }
        });
        return respuesta.json();
    }

    // ---------- lista (se recarga al abrir la pestaña: así aparecen las nuevas) ----------
    async function cargar() {
        const r = await api("");
        solicitudes = r.solicitudes || [];
        const pendientes = solicitudes.filter(s => s.Estado === 1).length;
        $("badge-devoluciones").textContent = pendientes;
        $("badge-devoluciones").hidden = !pendientes;
        pintar();
    }

    function pintar() {
        const texto = $("buscar-devolucion").value.trim().toLowerCase();
        const estado = $("estado-devolucion").value;
        const filas = solicitudes.filter(s =>
            (!estado || s.Estado == estado) &&
            (`${s.NombreCliente} ${s.Titulo}`.toLowerCase().includes(texto)));

        $("lista-devoluciones").innerHTML = filas.length ? "" :
            `<tr><td colspan="8" class="text-center">No hay solicitudes de devolución.</td></tr>`;
        filas.forEach(s => {
            const fila = document.createElement("tr");
            fila.innerHTML = `
                <td>#${String(s.IDSolicitud).padStart(3, "0")}</td>
                <td>${s.NombreCliente}</td>
                <td>${s.Titulo}</td>
                <td>${fecha(s.FechaDevolucion)}</td>
                <td>${s.Boletos}</td>
                <td>${lempiras(s.MontoSolicitado)}</td>
                <td><span class="facturacion-estado ${CLASE_ESTADO[s.Estado]}">${s.NombreEstado}</span></td>
                <td><button class="btn btn-outline-warning btn-sm"><i class="fa-solid fa-eye"></i> Revisar</button></td>`;
            fila.querySelector("button").addEventListener("click", () => revisar(s));
            $("lista-devoluciones").appendChild(fila);
        });
    }
    $("buscar-devolucion").addEventListener("input", pintar);
    $("estado-devolucion").addEventListener("change", pintar);
    document.querySelector('[data-bs-target="#devoluciones"]').addEventListener("shown.bs.tab", cargar);

    // ---------- revisar una solicitud ----------
    async function revisar(s) {
        actual = s;
        const { boletos = [] } = await api(`/${s.IDSolicitud}`);
        const pendiente = s.Estado === 1;
        $("detalle-id-devolucion").textContent = `#${String(s.IDSolicitud).padStart(3, "0")}`;
        $("detalle-cliente-devolucion").textContent = `${s.NombreCliente} · ${s.Correo}`;
        $("detalle-evento-devolucion").textContent = `${s.Titulo} · ${fecha(s.FechaEvento)}`;
        $("detalle-zona-devolucion").textContent = [...new Set(boletos.map(b => b.NombreZona))].join(", ");
        $("detalle-boleto-devolucion").textContent = boletos.map(b =>
            b.EsAcompanante ? `${b.CodigoAlfanumerico} (acompañante: ${b.NombreAcompanante})` : b.CodigoAlfanumerico).join(" · ");
        $("detalle-fecha-devolucion").textContent = fecha(s.FechaDevolucion);
        $("detalle-monto-devolucion").textContent = pendiente ? lempiras(s.MontoSolicitado)
            : `${lempiras(s.MontoSolicitado)} (reembolsado ${lempiras(s.MontoReembolsado)})`;
        $("detalle-estado-devolucion").textContent = s.NombreEstado;
        $("detalle-estado-devolucion").className = `facturacion-estado ${CLASE_ESTADO[s.Estado]}`;
        $("motivo-devolucion").textContent = s.Motivo;
        $("monto-reembolso").max = s.MontoSolicitado;
        $("monto-reembolso").value = s.MontoSolicitado;
        // Solo las pendientes se pueden responder
        $("bloque-reembolso").hidden = $("btn-abrir-aprobar").hidden = $("btn-abrir-rechazar").hidden = !pendiente;
        mensaje("");
        bootstrap.Modal.getOrCreateInstance($("modalDevolucion")).show();
    }

    function mensaje(texto) {
        $("mensaje-devolucion").textContent = texto;
        $("mensaje-devolucion").hidden = !texto;
    }

    // ---------- aprobar o rechazar ----------
    async function responder(accion, modal) {
        const r = await api(`/${actual.IDSolicitud}/${accion}`, {
            method: "PUT",
            body: JSON.stringify({ monto: $("monto-reembolso").value })
        });
        bootstrap.Modal.getOrCreateInstance($(modal)).hide();
        await cargar();
        if (!r.exitoso) {
            await revisar(solicitudes.find(s => s.IDSolicitud === actual.IDSolicitud) || actual);
            mensaje(r.mensaje);
        }
    }
    $("aprobar-devolucion").addEventListener("click", () => responder("aprobar", "modalAprobarDevolucion"));
    $("rechazar-devolucion").addEventListener("click", () => responder("rechazar", "modalRechazarDevolucion"));

    cargar();
});