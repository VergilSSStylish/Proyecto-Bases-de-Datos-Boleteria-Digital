document.addEventListener("DOMContentLoaded", () => {
    const API = "http://127.0.0.1:3000/api/sucursales";
    const API_RECINTOS = "http://127.0.0.1:3000/api/recintos";
    const token = localStorage.getItem("token");
    const $ = (id) => document.getElementById(id);
    const esc = (t) => String(t ?? "").replace(/[&<>"']/g, c =>
        ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
    const lempiras = (n) => `L ${Number(n || 0).toLocaleString("es-HN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
    const hora = (h) => String(h).slice(0, 5);
    const modal = (id) => bootstrap.Modal.getOrCreateInstance($(id));
    let sucursales = [];
    let idEditar = null;
    let idEstado = null;

    async function api(url, opciones = {}) {
        const respuesta = await fetch(url, {
            ...opciones,
            headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" }
        });
        return respuesta.json();
    }

    const mensaje = (id, texto) => {
        $(id).textContent = texto;
        $(id).hidden = !texto;
    };

    function camposSAR(contenedor, prefijo) {
        $(contenedor).innerHTML = `
            <div class="col-md-8 mb-3">
                <label class="form-label" for="${prefijo}-cai">CAI</label>
                <input type="text" class="form-control" id="${prefijo}-cai" maxlength="37" required>
            </div>
            <div class="col-md-4 mb-3">
                <label class="form-label" for="${prefijo}-punto">Punto de emisión</label>
                <input type="text" class="form-control" id="${prefijo}-punto" maxlength="3" pattern="[0-9]{3}" placeholder="002" required>
            </div>
            <div class="col-md-4 mb-3">
                <label class="form-label" for="${prefijo}-inicial">Rango inicial</label>
                <input type="number" class="form-control" id="${prefijo}-inicial" min="1" value="1" required>
            </div>
            <div class="col-md-4 mb-3">
                <label class="form-label" for="${prefijo}-final">Rango final</label>
                <input type="number" class="form-control" id="${prefijo}-final" min="1" required>
            </div>
            <div class="col-md-4 mb-3">
                <label class="form-label" for="${prefijo}-limite">Fecha límite</label>
                <input type="date" class="form-control" id="${prefijo}-limite" required>
            </div>`;
    }
    camposSAR("campos-sar", "sar");
    camposSAR("campos-cai", "cai");

    const leerSAR = (prefijo) => ({
        cai: $(`${prefijo}-cai`).value.trim(), puntoEmision: $(`${prefijo}-punto`).value.trim(),
        rangoInicial: $(`${prefijo}-inicial`).value, rangoFinal: $(`${prefijo}-final`).value,
        fechaLimite: $(`${prefijo}-limite`).value
    });

    async function cargar() {
        const r = await api(API);
        sucursales = r.sucursales || [];
        pintar();
    }

    function pintar() {
        const texto = $("buscar-sucursal").value.trim().toLowerCase();
        const estado = $("filtro-estado").value;
        const filas = sucursales.filter(s =>
            (estado === "" || Number(s.Activo) === Number(estado)) &&
            `${s.Nombre} ${s.Municipio}`.toLowerCase().includes(texto));

        $("lista-sucursales").innerHTML = filas.length ? "" :
            `<tr><td colspan="10" class="text-center">No hay sucursales.</td></tr>`;
        filas.forEach(s => {
            const activa = Number(s.Activo) === 1;
            const fila = document.createElement("tr");
            fila.innerHTML = `
                <td>${s.IDSucursal}</td>
                <td>${esc(s.Nombre)}</td>
                <td>${esc(s.Municipio)}</td>
                <td>${esc(s.NombreRecinto) || "—"}</td>
                <td>${hora(s.HoraApertura)} - ${hora(s.HoraCierre)}</td>
                <td>${s.PuntoEmision ? `${s.PuntoEmision} · vence ${String(s.FechaLimiteEmision).slice(0, 10)}` : "Sin CAI"}</td>
                <td>${s.Taquilleros}</td>
                <td>${lempiras(s.VentasHoy)}</td>
                <td><span class="event-status ${activa ? "" : "inactive"}">${activa ? "Activa" : "Inactiva"}</span></td>
                <td>
                    <div class="recinto-actions">
                        <button class="btn btn-outline-primary btn-sm" title="Editar sucursal"><i class="fa-solid fa-pen"></i></button>
                        <button class="btn btn-outline-warning btn-sm" title="Nuevo CAI"><i class="fa-solid fa-file-invoice"></i></button>
                        <button class="btn btn-outline-${activa ? "danger" : "success"} btn-sm" title="${activa ? "Desactivar" : "Activar"}">
                            <i class="fa-solid fa-${activa ? "ban" : "check"}"></i>
                        </button>
                    </div>
                </td>`;
            const [editar, cai, estadoBtn] = fila.querySelectorAll("button");
            editar.addEventListener("click", () => abrirSucursal(s));
            cai.addEventListener("click", () => abrirCAI(s));
            estadoBtn.addEventListener("click", () => abrirEstado(s));
            $("lista-sucursales").appendChild(fila);
        });
    }
    $("buscar-sucursal").addEventListener("input", pintar);
    $("filtro-estado").addEventListener("change", pintar);

    const opciones = (lista, valor, texto, primera) =>
        `<option value="">${primera}</option>` + lista.map(x => `<option value="${x[valor]}">${esc(x[texto])}</option>`).join("");

    async function cargarCatalogos() {
        const [departamentos, recintos] = await Promise.all([
            api(`${API_RECINTOS}/departamentos`), api(API_RECINTOS)
        ]);
        $("suc-departamento").innerHTML = opciones(departamentos, "IDDpto", "NombreDpt", "Seleccionar departamento");
        $("suc-recinto").innerHTML = opciones(recintos, "IDRecinto", "NombreRecinto", "Ninguno (fuera de un recinto)");
    }

    async function cargarMunicipios(idDpto, seleccionado = "") {
        const municipios = idDpto ? await api(`${API_RECINTOS}/municipios/${idDpto}`) : [];
        $("suc-municipio").innerHTML = opciones(municipios, "IDMunicipio", "Nombre", "Seleccionar municipio");
        $("suc-municipio").value = seleccionado;
    }
    $("suc-departamento").addEventListener("change", (e) => cargarMunicipios(e.target.value));


    async function abrirSucursal(s = null) {
        idEditar = s ? s.IDSucursal : null;
        $("form-sucursal").reset();
        mensaje("mensaje-sucursal", "");
        $("titulo-sucursal").textContent = s ? `Editar ${s.Nombre}` : "Crear sucursal";
        $("bloque-sar").hidden = !!s;
        $("bloque-sar").querySelectorAll("input").forEach(i => i.disabled = !!s);
        if (s) {
            $("suc-nombre").value = s.Nombre;
            $("suc-telefono").value = s.Telefono;
            $("suc-apertura").value = hora(s.HoraApertura);
            $("suc-cierre").value = hora(s.HoraCierre);
            $("suc-recinto").value = s.IDRecinto || "";
            $("suc-departamento").value = s.IDDpto;
            await cargarMunicipios(s.IDDpto, s.IDMunicipio);
            $("suc-colonia").value = s.Colonia;
            $("suc-calle").value = s.Calle;
            $("suc-referencia").value = s.Referencia;
        } else {
            await cargarMunicipios("");
        }
        modal("modalSucursal").show();
    }
    $("btn-crear-sucursal").addEventListener("click", () => abrirSucursal());

    $("guardar-sucursal").addEventListener("click", async () => {
        if (!$("form-sucursal").reportValidity()) return;
        const datos = {
            nombre: $("suc-nombre").value, telefono: $("suc-telefono").value,
            horaApertura: $("suc-apertura").value, horaCierre: $("suc-cierre").value,
            idRecinto: $("suc-recinto").value, idMunicipio: $("suc-municipio").value,
            colonia: $("suc-colonia").value, calle: $("suc-calle").value, referencia: $("suc-referencia").value,
            ...(idEditar ? {} : leerSAR("sar"))
        };
        const r = await api(idEditar ? `${API}/${idEditar}` : API, {
            method: idEditar ? "PUT" : "POST",
            body: JSON.stringify(datos)
        });
        if (!r.exitoso) return mensaje("mensaje-sucursal", r.mensaje);
        modal("modalSucursal").hide();
        cargar();
    });


    function abrirCAI(s) {
        idEditar = s.IDSucursal;
        $("form-cai").reset();
        mensaje("mensaje-cai", "");
        $("cai-actual").textContent = s.CAI
            ? `CAI actual: ${s.CAI} · punto ${s.PuntoEmision} · siguiente factura ${s.CorrelativoActual} de ${s.RangoFinal}. Al registrar uno nuevo, este deja de usarse.`
            : "Esta sucursal no tiene un CAI vigente.";
        $("cai-punto").value = s.PuntoEmision || "";
        modal("modalCAI").show();
    }

    $("guardar-cai").addEventListener("click", async () => {
        if (!$("form-cai").reportValidity()) return;
        const r = await api(`${API}/${idEditar}/sar`, { method: "PUT", body: JSON.stringify(leerSAR("cai")) });
        if (!r.exitoso) return mensaje("mensaje-cai", r.mensaje);
        modal("modalCAI").hide();
        cargar();
    });

    function abrirEstado(s) {
        idEstado = s;
        const activa = Number(s.Activo) === 1;
        $("titulo-estado").textContent = activa ? "Desactivar sucursal" : "Activar sucursal";
        $("texto-estado").textContent = activa
            ? `${s.Nombre} dejará de vender. Sus ventas y facturas se conservan.`
            : `${s.Nombre} podrá volver a vender.`;
        modal("modalEstado").show();
    }

    $("confirmar-estado").addEventListener("click", async () => {
        await api(`${API}/${idEstado.IDSucursal}/estado`, {
            method: "PATCH",
            body: JSON.stringify({ activo: Number(idEstado.Activo) !== 1 })
        });
        modal("modalEstado").hide();
        cargar();
    });

    $("btn-taquilleros").addEventListener("click", async () => {
        const r = await api(`${API}/taquilleros`);
        const activas = sucursales.filter(s => Number(s.Activo) === 1);
        mensaje("mensaje-taquilleros", "");
        $("lista-taquilleros").innerHTML = (r.taquilleros || []).length ? "" :
            `<tr><td colspan="3" class="text-center">No hay usuarios de taquilla.</td></tr>`;
        (r.taquilleros || []).forEach(t => {
            const fila = document.createElement("tr");
            fila.innerHTML = `
                <td>${esc(t.Nombre)}</td>
                <td>${esc(t.Correo)}</td>
                <td><select class="form-select form-select-sm">${opciones(activas, "IDSucursal", "Nombre", "Sin sucursal")}</select></td>`;
            const select = fila.querySelector("select");
            select.value = t.IDSucursal || "";
            select.addEventListener("change", async () => {
                const g = await api(`${API}/taquilleros/${t.IDUsuario}`, {
                    method: "PUT",
                    body: JSON.stringify({ idSucursal: select.value })
                });
                mensaje("mensaje-taquilleros", g.exitoso ? `${t.Nombre}: ${g.mensaje}` : g.mensaje);
                cargar();
            });
            $("lista-taquilleros").appendChild(fila);
        });
        modal("modalTaquilleros").show();
    });

    async function cargarVentas() {
        const r = await api(`${API}/ventas?desde=${$("ventas-desde").value}&hasta=${$("ventas-hasta").value}`);
        const porSucursal = {};
        (r.ventas || []).forEach(v => {
            const s = porSucursal[v.IDSucursal] ||= { nombre: v.Sucursal, ventas: 0, Efectivo: 0, Tarjeta: 0, Transferencia: 0, total: 0 };
            s.ventas += Number(v.Ventas);
            s[v.MetodoPago] = (s[v.MetodoPago] || 0) + Number(v.Total);
            s.total += Number(v.Total);
        });
        const filas = Object.values(porSucursal);
        $("lista-ventas").innerHTML = filas.length ? filas.map(s => `
            <tr>
                <td>${esc(s.nombre)}</td>
                <td>${s.ventas}</td>
                <td>${lempiras(s.Efectivo)}</td>
                <td>${lempiras(s.Tarjeta)}</td>
                <td>${lempiras(s.Transferencia)}</td>
                <td><strong>${lempiras(s.total)}</strong></td>
            </tr>`).join("") : `<tr><td colspan="6" class="text-center">Sin ventas en ese rango.</td></tr>`;
    }
    const hoy = new Date().toISOString().slice(0, 10);
    $("ventas-desde").value = hoy.slice(0, 8) + "01";
    $("ventas-hasta").value = hoy;
    $("btn-ventas").addEventListener("click", cargarVentas);

    cargarCatalogos();
    cargar();
    cargarVentas();
});