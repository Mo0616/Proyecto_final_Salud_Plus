export async function renderNavbar() {
    const container = document.getElementById("navbar-container");
    if (!container) return;

    const resp = await fetch("navbar.html");
    const html = await resp.text();
    container.innerHTML = html;

    await Promise.all([
        import("./roles.js"),
        import("./theme.js"),
        import("./notificaciones.js")
    ]);
}
