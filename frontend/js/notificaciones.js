import { notify } from "./utils.js";

let list;
let badge;
let pollingId = null;
let observer = null;

initNotifications();

function initNotifications() {
    list = document.getElementById("notif-list");
    badge = document.getElementById("notif-count");

    if (list && badge) {
        startPolling();
        disconnectObserver();
        return;
    }

    observer = new MutationObserver(() => {
        list = document.getElementById("notif-list");
        badge = document.getElementById("notif-count");
        if (!(list && badge)) return;
        startPolling();
        disconnectObserver();
    });
    observer.observe(document.body, { childList: true, subtree: true });
}

function startPolling() {
    loadNotificaciones();
    if (pollingId) clearInterval(pollingId);
    pollingId = setInterval(loadNotificaciones, 60000);
}

function disconnectObserver() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
}

async function loadNotificaciones() {
    if (!(list && badge)) return;
    try {
        const response = await fetch("http://localhost:3000/notificaciones", {
            credentials: "include"
        });
        if (!response.ok) throw new Error("No se pudieron cargar las notificaciones.");
        const data = await response.json();
        renderNotificaciones(data);
    } catch (error) {
        console.error(error);
        list.innerHTML = `<div class="p-3 text-muted text-center">No se pudieron cargar.</div>`;
    }
}

function renderNotificaciones(nots) {
    const noLeidas = nots.filter(n => !n.leido).length;
    if (noLeidas > 0) {
        badge.classList.remove("d-none");
        badge.textContent = noLeidas.toString();
    } else {
        badge.classList.add("d-none");
    }

    if (!nots.length) {
        list.innerHTML = `<div class="p-3 text-muted text-center">Sin notificaciones</div>`;
        return;
    }

    list.innerHTML = nots
        .map(
            n => `
            <button class="dropdown-item d-flex justify-content-between align-items-start gap-2 ${n.leido ? "text-muted" : ""}"
                onclick="marcarNotificacion('${n._id}')">
                <div>
                    <div class="fw-semibold">${n.mensaje}</div>
                    <small class="text-muted">${new Date(n.fecha).toLocaleString()}</small>
                </div>
                ${n.leido ? "" : '<span class="badge bg-primary">Nuevo</span>'}
            </button>
        `
        )
        .join("");
}

window.marcarNotificacion = async function (id) {
    try {
        const response = await fetch(`http://localhost:3000/notificaciones/${id}/leida`, {
            method: "PATCH",
            credentials: "include"
        });
        if (!response.ok) {
            const data = await response.json();
            throw new Error(data.error || "No se pudo marcar la notificación.");
        }
        notify("Notificación marcada como leída.", "success");
        loadNotificaciones();
    } catch (error) {
        notify(error.message, "error");
    }
};
