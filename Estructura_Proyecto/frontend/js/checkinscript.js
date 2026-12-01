const TEXTO_SITUACION = {
    Valido: "Puede entrar", Utilizado: "Utilizado", Cancelado: "Cancelado",
    DevolucionTitular: "Titular en devolucion", DevolucionPendiente: "Devolucion en proceso",
    FueraHorario: "Fuera de horario"
};

const AYUDA = { codigo: "Codigo del boleto", correo: "Correo del cliente", dni: "DNI del invitado",
                dniTaquilla: "DNI del comprador en taquilla" };

document.addEventListener("DOMContentLoaded", () => {
    const API = "http://127.0.0.1:3000/api/puerta";
    const token = localStorage.getItem("token");
    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const tipo = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).tipo;
    document.getElementById("link-panel").hidden = tipo !== "Administrador";
    const select = document.getElementById("evento-select");
    const campoEscaner = document.getElementById("codigo-escaner");
    const textoBusqueda = document.getElementById("texto-busqueda");
    const lista = document.getElementById("lista-boletos");
    let modo = "codigo";
    let eventos = [];
    let ultimoCodigo = "";
    let ultimoMomento = 0;

    async function api(ruta, opciones = {}) {
        const respuesta = await fetch(API + ruta, {
            ...opciones,
            headers: { "Authorization": `Bearer ${token}`, "Content-Type": "application/json" }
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

    function mostrarContador(datos) {
        document.getElementById("contador-ingresados").textContent = datos.Ingresados;
        document.getElementById("contador-vendidos").textContent = datos.Vendidos;
    }

    async function cargarEventos() {
        const resultado = await api("/eventos");
        eventos = resultado.eventos || [];
        select.replaceChildren(...eventos.map(e => {
            const opcion = crear("option", "", `${e.Titulo} · ${e.NombreRecinto} · puerta ${e.HoraIngreso.slice(0, 5)}`);
            opcion.value = e.IDEvento;
            return opcion;
        }));
        if (!eventos.length) {
            select.appendChild(crear("option", "", "No hay eventos hoy"));
            select.disabled = campoEscaner.disabled = true;
            return;
        }
        mostrarContador(eventos[0]);
    }
    select.addEventListener("change", () => {
        mostrarContador(eventos.find(e => e.IDEvento == select.value));
        lista.replaceChildren();
        document.getElementById("resultado").hidden = true;
    });

    async function validar(codigo) {
        codigo = codigo.trim();
        if (!codigo || select.disabled) return;
        const resultado = await api("/validar", {
            method: "POST",
            body: JSON.stringify({ idEvento: select.value, codigo})
        });
        const caja = document.getElementById("resultado");
        caja.className = `resultado ${resultado.color || "rojo"}`;
        document.getElementById("resultado-titulo").textContent = resultado.titulo || resultado.mensaje;
        document.getElementById("resultado-detalle").textContent = resultado.detalle || "";
        document.getElementById("resultado-persona").textContent =
            resultado.persona ? `${resultado.persona} · ${resultado.zona}` : codigo;
        caja.hidden = false;
        if (resultado.resumen) {
            mostrarContador(resultado.resumen);
            Object.assign(eventos.find(e => e.IDEvento == select.value), resultado.resumen);
        }
    }


    campoEscaner.addEventListener("keydown", (e) => {
        if (e.key !== "Enter") return;
        validar(campoEscaner.value);
        campoEscaner.value = "";
    });


    if (window.Html5Qrcode) {
        new Html5Qrcode("lector-camara")
            .start({ facingMode: "environment" }, { fps: 10, qrbox:220 }, (texto) => {
                if (texto === ultimoCodigo && Date.now() -ultimoMomento < 3000) return;
                ultimoCodigo = texto;
                ultimoMomento = Date.now();
                validar(texto);
            })
            .catch(() => {document.getElementById("camara-aviso").hidden = false;})
    } else {
        document.getElementById("camara-aviso").hidden = false;
    }
    campoEscaner.focus();


    document.getElementById("btn-opciones").addEventListener("click", () => {
        const panel = document.getElementById("panel-opciones");
        panel.hidden = !panel.hidden;
        (panel.hidden ? campoEscaner : textoBusqueda).focus();
    });
    document.querySelectorAll(".tab-opcion").forEach(tab => tab.addEventListener("click", () => {
        document.querySelectorAll(".tab-opcion").forEach(t => t.classList.remove("active"));
        tab.classList.add("active");
        modo = tab.dataset.modo;
        textoBusqueda.placeholder = AYUDA[modo];
        textoBusqueda.value = "";
        document.querySelector(".btn-buscar").textContent = modo === "codigo" ? "Validar" : "Buscar";
        lista.replaceChildren();
        textoBusqueda.focus();
    }));

    document.getElementById("form-busqueda").addEventListener("submit", async (e) => {
        e.preventDefault();
        if (modo === "codigo") return validar(textoBusqueda.value);
        buscar();
    });

    async function buscar() {
        const parametro = `${modo}=${encodeURIComponent(textoBusqueda.value.trim())}`;
        const resultado = await api(`/boletos?idEvento=${select.value}&${parametro}`);
        lista.replaceChildren();
        if (!resultado.exitoso || !resultado.boletos.length) {
            lista.textContent = resultado.mensaje || "No hay boletos para este evento con ese dato.";
            return;
        }
                //P05: la compra de taquilla solo vale con el comprador presente
        if (modo === "dniTaquilla") lista.appendChild(crear("p", "aviso-taquilla", "Verifique la identificación del comprador: debe estar presente."));
        
        resultado.boletos.forEach(b => {
            const fila = crear("div", "fila-boleto");
            const quien = b.EsAcompanante ? `Acompañante: ${b.NombreAcompanante} · DNI ${b.DNIAcompanante}` : 
                          `Titular: ${b.NombreCliente}`;
            const datos = crear("div", "fila-datos");
            datos.append(crear("strong", "", `${b.NombreZona} · ${quien}`), crear("span", "fila-codigo", `Codigo: ${b.CodigoAlfanumerico}`));
            fila.append(datos, crear("span", `situacion ${b.Situacion}`, TEXTO_SITUACION[b.Situacion]));
            if (b.Situacion === "Valido") {
                const boton = crear("button", "btn-canjear", "Canjear");
                boton.type = "button";
                boton.addEventListener("click", async () => { await validar(b.CodigoAlfanumerico); buscar(); });
                fila.appendChild(boton);
            }
            lista.appendChild(fila);
        });
    }

    document.getElementById("btn-logout").addEventListener("click", () => {
        localStorage.removeItem("token");
        window.location.href = "login.html";
    });

    cargarEventos();
});
