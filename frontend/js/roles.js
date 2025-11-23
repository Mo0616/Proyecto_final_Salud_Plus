import { getSessionUser, logout } from "./utils.js";

const navItems = document.getElementById("nav-items");
const publicPages = new Set(["", "login.html", "registro.html"]);
const currentPage = window.location.pathname.split("/").pop() ?? "";

(async () => {
    const user = await getSessionUser();

    if (!user) {
        if (publicPages.has(currentPage)) {
            navItems.innerHTML = `
                <li class="nav-item">
                    <a class="nav-link" href="login.html">Iniciar sesión</a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" href="registro.html">Registrarme</a>
                </li>
                <li class="nav-item">
                    <a class="nav-link" href="about.html">Acerca de</a>
                </li>
            `;
            const dropdown = document.querySelector("#notifDropdown")?.parentElement;
            dropdown?.classList.add("d-none");
            return;
        }
        window.location = "login.html";
        return;
    }

    let html = `
        <li class="nav-item">
            <a class="nav-link" href="index.html">Inicio</a>
        </li>
    `;

    if (user.tipo === "medico") {
        html += `
            <li class="nav-item">
                <a class="nav-link" href="afiliados.html">Afiliados</a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="citas.html">Citas</a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="historial.html">Historiales</a>
            </li>
        `;
    }

    if (user.tipo === "paciente") {
        html += `
            <li class="nav-item">
                <a class="nav-link" href="citas.html">Mis Citas</a>
            </li>
            <li class="nav-item">
                <a class="nav-link" href="historial.html">Mi Historial</a>
            </li>
        `;
    }

    html += `
        <li class="nav-item">
            <a class="nav-link" href="perfil.html">Mi Perfil</a>
        </li>
        <li class="nav-item">
            <a class="nav-link" href="about.html">Acerca de</a>
        </li>
        <li class="nav-item">
            <a class="nav-link text-warning fw-bold" style="cursor:pointer;" onclick="logout()">Cerrar sesión</a>
        </li>
    `;

    navItems.innerHTML = html;
})();
