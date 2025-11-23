import { sanitize, getSessionUser, notify, avatarData } from "./utils.js";
import { showSkeleton } from "./skeleton.js";

const BASE_URL = "http://localhost:3000/citas";
let rol = "";
let correoUsuario = "";

export async function initCitas() {
    const user = await getSessionUser();
    if (!user) return (window.location = "login.html");

    rol = user.tipo;
    correoUsuario = user.email;

    if (rol === "paciente") {
        document.getElementById("filtro-medico-container")?.classList.add("d-none");
        document.getElementById("solicitud-card")?.classList.remove("d-none");
        document.getElementById("btn-crear-cita")?.classList.add("d-none");
    } else {
        document.getElementById("solicitud-card")?.classList.add("d-none");
        document.getElementById("btn-crear-cita")?.classList.remove("d-none");
    }

    cargarCitas();
}

async function cargarCitas(filtros = {}) {
    try {
        const params = new URLSearchParams();
        Object.entries(filtros).forEach(([key, value]) => {
            if (value) params.set(key, value);
        });

        let url = rol === "paciente" ? `${BASE_URL}/paciente/${correoUsuario}` : BASE_URL;
        const queryString = params.toString();
        if (queryString) url += `?${queryString}`;

        showSkeleton("tablaCitas");
        const r = await fetch(url, { credentials: "include" });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudieron cargar las citas.");

        pintarTabla(data);
    } catch (error) {
        console.error(error);
        notify(error.message, "error");
    }
}

window.crearCita = async function () {
    const paciente = sanitize(document.getElementById("c_paciente").value);
    const medico = sanitize(document.getElementById("c_medico").value);
    const fecha = document.getElementById("c_fecha").value;
    const hora = document.getElementById("c_hora").value;

    if (!paciente || !medico || !fecha || !hora) {
        notify("Completa todos los campos.", "warning");
        return;
    }

    try {
        const r = await fetch(BASE_URL, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ email: paciente, medico, fecha, hora, estado: "pendiente", origen: "medico" })
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo crear la cita.");

        ["c_paciente", "c_medico", "c_fecha", "c_hora"].forEach(id => (document.getElementById(id).value = ""));
        bootstrap.Modal.getInstance(document.getElementById("modalCrear"))?.hide();

        notify(data.mensaje, "success");
        await cargarCitas();
    } catch (error) {
        notify(error.message, "error");
    }
};

window.solicitarCita = async function () {
    const medico = sanitize(document.getElementById("sol_medico").value);
    const fecha = document.getElementById("sol_fecha").value;
    const hora = document.getElementById("sol_hora").value;

    if (!medico || !fecha || !hora) {
        notify("Completa todos los campos para solicitar la cita.", "warning");
        return;
    }

    try {
        const r = await fetch(`${BASE_URL}/solicitudes`, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ medico, fecha, hora })
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo enviar la solicitud.");

        ["sol_medico", "sol_fecha", "sol_hora"].forEach(id => (document.getElementById(id).value = ""));
        notify(data.mensaje, "success");
        await cargarCitas();
    } catch (error) {
        notify(error.message, "error");
    }
};

window.editar = function (id, fecha, hora, estado) {
    document.getElementById("e_id").value = id;
    document.getElementById("e_fecha").value = fecha;
    document.getElementById("e_hora").value = hora;
    document.getElementById("e_estado").value = estado;

    const modal = new bootstrap.Modal(document.getElementById("modalEditar"));
    modal.show();
};

window.guardarCambios = async function () {
    const id = document.getElementById("e_id").value;
    const fecha = document.getElementById("e_fecha").value;
    const hora = document.getElementById("e_hora").value;
    const estado = document.getElementById("e_estado").value;

    try {
        const r = await fetch(`${BASE_URL}/${id}`, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ fecha, hora, estado })
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo actualizar la cita.");

        bootstrap.Modal.getInstance(document.getElementById("modalEditar"))?.hide();
        notify(data.mensaje, "success");
        await cargarCitas(obtenerFiltros());
    } catch (error) {
        notify(error.message, "error");
    }
};

window.aplicarFiltros = function () {
    cargarCitas(obtenerFiltros());
};

function obtenerFiltros() {
    const filtros = {};
    const fecha = document.getElementById("f_fecha").value;
    const estado = document.getElementById("f_estado").value;
    const medico = document.getElementById("f_medico")?.value;

    if (fecha) filtros.fecha = fecha;
    if (estado) filtros.estado = estado;
    if (rol !== "paciente" && medico) filtros.medico = medico.trim();

    return filtros;
}

function pintarTabla(lista) {
    const tbody = document.getElementById("tablaCitas");
    tbody.innerHTML = "";

    if (!lista.length) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-muted">No hay citas que coincidan con los filtros.</td>
            </tr>
        `;
        return;
    }

    tbody.innerHTML = lista
        .map(c => {
            const safeEmail = sanitize(c.email || "");
            const safeMedico = sanitize(c.medico || "");
            const fecha = c.fecha || "";
            const hora = c.hora || "";
            const estado = c.estado || "pendiente";
            const pacienteAvatar = avatarData(c.email || c.paciente || "");
            const medicoAvatar = avatarData(c.medico || "");

            const accionesMedico = rol !== "paciente"
                ? `
                    <button class="btn btn-sm btn-warning" onclick="editar('${c._id}', '${fecha}', '${hora}', '${estado}')">
                        Editar
                    </button>
                    <button class="btn btn-sm btn-outline-danger" onclick="eliminarCita('${c._id}')">
                        Eliminar
                    </button>
                    ${estado === "solicitada"
                        ? `
                            <button class="btn btn-sm btn-success" onclick="confirmarSolicitud('${c._id}')">Confirmar</button>
                            <button class="btn btn-sm btn-outline-secondary" onclick="rechazarSolicitud('${c._id}')">Rechazar</button>
                          `
                        : ""
                    }
                  `
                : "";

            return `
                <tr>
                    <td>
                        <div class="d-flex align-items-center gap-2">
                            <div class="avatar avatar-sm" style="background:${pacienteAvatar.color}">${pacienteAvatar.initials}</div>
                            <div>
                                <div class="fw-semibold">${safeEmail}</div>
                                <small class="text-muted">${sanitize(c.pacienteNombre || "")}</small>
                            </div>
                        </div>
                    </td>
                    <td>
                        <div class="d-flex align-items-center gap-2">
                            <div class="avatar avatar-xs" style="background:${medicoAvatar.color}">${medicoAvatar.initials}</div>
                            <div>
                                <div class="fw-semibold">${safeMedico}</div>
                                <small class="text-muted">${c.origen === "paciente" ? "Solicitud" : "Médico"}</small>
                            </div>
                        </div>
                    </td>
                    <td>${fecha}</td>
                    <td>${hora}</td>
                    <td>
                        <span class="badge ${badge(estado)}">${estado}</span>
                    </td>
                    <td>
                        <div class="d-flex gap-2 flex-wrap">
                            ${accionesMedico}
                        </div>
                    </td>
                </tr>
            `;
        })
        .join("");
}

function badge(estado) {
    if (estado === "confirmada") return "bg-success";
    if (estado === "cancelada") return "bg-danger";
    if (estado === "solicitada") return "bg-warning text-dark";
    return "bg-secondary";
}

window.eliminarCita = async function (id) {
    const confirmar = confirm("¿Deseas eliminar esta cita?");
    if (!confirmar) return;

    try {
        const r = await fetch(`${BASE_URL}/${id}`, {
            method: "DELETE",
            credentials: "include"
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo eliminar la cita.");

        notify(data.mensaje, "success");
        await cargarCitas(obtenerFiltros());
    } catch (error) {
        notify(error.message, "error");
    }
};

window.confirmarSolicitud = async function (id) {
    try {
        const r = await fetch(`${BASE_URL}/${id}`, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ estado: "confirmada" })
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo confirmar la solicitud.");
        notify("Solicitud confirmada.", "success");
        await cargarCitas(obtenerFiltros());
    } catch (error) {
        notify(error.message, "error");
    }
};

window.rechazarSolicitud = async function (id) {
    try {
        const r = await fetch(`${BASE_URL}/${id}`, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ estado: "cancelada" })
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo rechazar la solicitud.");
        notify("Solicitud rechazada.", "success");
        await cargarCitas(obtenerFiltros());
    } catch (error) {
        notify(error.message, "error");
    }
};

export {};
