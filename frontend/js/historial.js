import { getSessionUser, sanitize, notify, avatarData } from "./utils.js";
import { showSkeleton } from "./skeleton.js";

let usuario = null;
let esMedico = false;
let filtrosActuales = {};

async function init() {
    usuario = await getSessionUser();
    if (!usuario) return (window.location = "login.html");

    esMedico = usuario.tipo === "medico";

    if (!esMedico) {
        document.getElementById("filtros-card").style.display = "none";
        document.getElementById("form-medico").style.display = "none";
        filtrosActuales = { paciente: usuario.email };
    } else {
        document.getElementById("form-medico").style.display = "block";
        document.getElementById("h_fecha").value = new Date().toISOString().slice(0, 10);
    }

    await cargarHistoriales();
}

async function cargarHistoriales() {
    try {
        const params = new URLSearchParams();
        Object.entries(filtrosActuales).forEach(([key, value]) => {
            if (value) params.set(key, value);
        });

        let url = "http://localhost:3000/historiales";
        if (!esMedico) {
            url = `http://localhost:3000/historiales/paciente/${encodeURIComponent(usuario.email)}`;
        }
        const qs = params.toString();
        if (qs) url += `?${qs}`;

        showSkeleton("historial-list", 4, "timeline");
        const r = await fetch(url, { credentials: "include" });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo obtener el historial.");

        pintarHistorial(data);
    } catch (error) {
        console.error(error);
        notify(error.message, "error");
    }
}

function pintarHistorial(lista) {
    const contenedor = document.getElementById("historial-list");
    const contador = document.getElementById("contador-registros");

    if (!lista.length) {
        contador.innerText = "0 registros";
        contenedor.innerHTML = `
            <div class="timeline-item">
                <div class="fw-semibold">Sin registros disponibles</div>
                <small class="text-muted">Utiliza los filtros o crea un nuevo ingreso.</small>
            </div>
        `;
        return;
    }

    contador.innerText = `${lista.length} registros`;
    contenedor.innerHTML = lista
        .map(item => {
            const fecha = item.fecha || item.creadoEl?.slice(0, 10) || "-";
            const medico = sanitize(item.medicoNombre || item.medicoEmail || "Desconocido");
            const avatar = avatarData(item.medicoNombre || item.medicoEmail || item.pacienteEmail || "");
            const diagnostico = item.diagnostico
                ? `<div class="text-muted mb-1"><strong>Diagnóstico:</strong> ${sanitize(item.diagnostico)}</div>`
                : "";
            const tratamiento = item.tratamiento
                ? `<div class="text-muted"><strong>Tratamiento:</strong> ${sanitize(item.tratamiento)}</div>`
                : "";
            const acciones = esMedico
                ? `<button class="btn btn-sm btn-outline-danger" onclick="eliminarRegistro('${item._id}')">
                        <i class="bi bi-trash"></i>
                   </button>`
                : "";

            const documentos = (item.documentos || []).map(doc => {
                const safeName = sanitize(doc.nombre || "Documento");
                const encodedName = encodeURIComponent(doc.nombre || "documento");
                return `
                    <li class="list-group-item d-flex justify-content-between align-items-center">
                        <div>
                            <i class="bi bi-file-earmark-text me-2"></i>${safeName}
                            <small class="text-muted d-block">${doc.mimetype || ""} · ${formatBytes(doc.size)}</small>
                        </div>
                        <div class="d-flex gap-2">
                            <button class="btn btn-sm btn-outline-primary" onclick="descargarDocumento('${doc.docId}', '${encodedName}')">
                                <i class="bi bi-download"></i>
                            </button>
                            ${esMedico ? `<button class="btn btn-sm btn-outline-danger" onclick="eliminarDocumento('${item._id}', '${doc.docId}')">
                                <i class="bi bi-x-lg"></i>
                            </button>` : ""}
                        </div>
                    </li>
                `;
            }).join("") || `<li class="list-group-item text-muted">Sin documentos adjuntos</li>`;

            const uploader = esMedico
                ? `
                    <div class="mt-2">
                        <input type="file" id="doc-${item._id}" class="form-control form-control-sm" accept="application/pdf,image/*">
                        <button class="btn btn-sm btn-primary mt-2" onclick="subirDocumento('${item._id}')">
                            <i class="bi bi-paperclip"></i> Adjuntar
                        </button>
                    </div>`
                : "";

            return `
                <div class="timeline-item glass p-3 rounded-3">
                    <div class="d-flex justify-content-between align-items-start">
                        <div class="d-flex align-items-center gap-3">
                            <div class="avatar avatar-xs" style="background:${avatar.color}">${avatar.initials}</div>
                            <div>
                                <div class="fw-bold text-primary">${sanitize(item.titulo || "Sin título")}</div>
                                <small class="text-muted">${fecha} • ${medico}</small>
                            </div>
                        </div>
                        ${acciones}
                    </div>
                    <p class="mt-2 mb-2">${sanitize(item.descripcion || "")}</p>
                    ${diagnostico}
                    ${tratamiento}
                    <div class="mt-3">
                        <h6 class="fw-semibold">Documentos</h6>
                        <ul class="list-group list-group-flush mb-2">
                            ${documentos}
                        </ul>
                        ${uploader}
                    </div>
                </div>
            `;
        })
        .join("");
}

window.aplicarFiltros = function () {
    if (!esMedico) return;

    filtrosActuales = {
        paciente: document.getElementById("f_paciente").value.trim() || undefined,
        desde: document.getElementById("f_desde").value || undefined,
        hasta: document.getElementById("f_hasta").value || undefined,
        q: document.getElementById("f_q").value.trim() || undefined
    };

    cargarHistoriales();
};

window.crearRegistro = async function () {
    if (!esMedico) return;

    const payload = {
        pacienteEmail: document.getElementById("h_paciente").value.trim(),
        titulo: document.getElementById("h_titulo").value.trim(),
        descripcion: document.getElementById("h_descripcion").value.trim(),
        diagnostico: document.getElementById("h_diagnostico").value.trim(),
        tratamiento: document.getElementById("h_tratamiento").value.trim(),
        fecha: document.getElementById("h_fecha").value
    };

    if (!payload.pacienteEmail || !payload.titulo || !payload.descripcion || !payload.fecha) {
        notify("Completa los datos del formulario.", "warning");
        return;
    }

    try {
        const r = await fetch("http://localhost:3000/historiales", {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo crear el registro.");

        notify("Registro guardado correctamente.", "success");
        filtrosActuales = { paciente: payload.pacienteEmail };
        document.getElementById("f_paciente").value = payload.pacienteEmail;
        await cargarHistoriales();
    } catch (error) {
        notify(error.message, "error");
    }
};

window.eliminarRegistro = async function (id) {
    if (!esMedico) return;
    const ok = confirm("¿Deseas eliminar este registro?");
    if (!ok) return;

    try {
        const r = await fetch(`http://localhost:3000/historiales/${id}`, {
            method: "DELETE",
            credentials: "include"
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo eliminar el registro.");

        notify(data.mensaje || "Registro eliminado.", "success");
        await cargarHistoriales();
    } catch (error) {
        notify(error.message, "error");
    }
};

init();

window.subirDocumento = async function (historialId) {
    const input = document.getElementById(`doc-${historialId}`);
    if (!input || !input.files.length) {
        notify("Selecciona un archivo para adjuntar.", "warning");
        return;
    }

    const formData = new FormData();
    formData.append("archivo", input.files[0]);

    try {
        const r = await fetch(`http://localhost:3000/historiales/${historialId}/documentos`, {
            method: "POST",
            credentials: "include",
            body: formData
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo adjuntar el documento.");
        notify(data.mensaje, "success");
        input.value = "";
        await cargarHistoriales();
    } catch (error) {
        notify(error.message, "error");
    }
};

window.descargarDocumento = async function (docId, encodedName) {
    try {
        const r = await fetch(`http://localhost:3000/historiales/documentos/${docId}`, {
            credentials: "include"
        });
        if (!r.ok) {
            const data = await r.json();
            throw new Error(data.error || "No se pudo descargar el documento.");
        }
        const blob = await r.blob();
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = decodeURIComponent(encodedName);
        link.click();
        URL.revokeObjectURL(url);
    } catch (error) {
        notify(error.message, "error");
    }
};

window.eliminarDocumento = async function (historialId, docId) {
    if (!confirm("¿Deseas eliminar este documento?")) return;
    try {
        const r = await fetch(`http://localhost:3000/historiales/${historialId}/documentos/${docId}`, {
            method: "DELETE",
            credentials: "include"
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo eliminar el documento.");
        notify(data.mensaje, "success");
        await cargarHistoriales();
    } catch (error) {
        notify(error.message, "error");
    }
};

function formatBytes(bytes = 0) {
    if (!bytes) return "0 KB";
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    const value = bytes / Math.pow(1024, i);
    return `${value.toFixed(1)} ${sizes[i]}`;
}
