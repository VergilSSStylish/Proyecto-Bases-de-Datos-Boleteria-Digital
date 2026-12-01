const PANEL_PERSONAL = { Administrador: "dashboard.html", Taquilla: "taquilla.html", Validador: "checkin.html" };

(() => {
    const token = localStorage.getItem("token");
    const cuenta = document.getElementById("link-cuenta");
    if (!token || !cuenta) return;
    const tipo = JSON.parse(atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).tipo;
    if (!PANEL_PERSONAL[tipo]) return;

    const item = document.createElement("li");
    item.className = "nav-item px-3 px-lg-2 py-1 py-lg-4";
    item.innerHTML = `<a class="nav-links" href="${PANEL_PERSONAL[tipo]}"><i class="fa-solid fa-gauge"></i> Panel</a>`;
    cuenta.closest(".nav-item").before(item);
})();