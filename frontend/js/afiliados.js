import { sanitize, getSessionUser, notify, avatarData } from "./utils.js";
import { showSkeleton } from "./skeleton.js";

const API_URL = "http://localhost:3000/afiliados/";

export function initAfiliados() {
    verificarRol();
    cargarAfiliados();

    const buscador = document.getElementById("buscar");
    buscador.addEventListener("input", () => cargarAfiliados(buscador.value));
}

async function verificarRol() {
    const user = await getSessionUser();
    if (!user) return (window.location = "login.html");

    if (user.tipo !== "medico") {
        notify("No tienes permiso para ver esta sección.", "warning");
        window.location = "index.html";
    }
}

export async function cargarAfiliados(query = "") {
    try {
        const url = new URL(API_URL);
        if (query.trim()) {
            url.searchParams.set("q", query.trim());
        }

        showSkeleton("tablaAfiliados");
        const r = await fetch(url, { credentials: "include" });
        if (!r.ok) {
            const { error } = await r.json();
            throw new Error(error || "No se pudo obtener la lista de afiliados.");
        }

        const datos = await r.json();
        const tbody = document.getElementById("tablaAfiliados");
        tbody.innerHTML = "";

        if (!datos.length) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="4" class="text-center text-muted">No hay afiliados registrados.</td>
                </tr>
            `;
            return;
        }

        datos.forEach(a => {
            const safeNombre = sanitize(a.nombre || "");
            const safeDocumento = sanitize(a.documento || "");
            const safeTelefono = sanitize(a.telefono || "");
            const avatar = avatarData(a.nombre || a.documento || a.telefono);

            tbody.innerHTML += `
                <tr>
                    <td>
                        <div class="d-flex align-items-center gap-2">
                            <div class="avatar avatar-sm" style="background:${avatar.color}">${avatar.initials}</div>
                            <div>
                                <div class="fw-semibold">${safeNombre}</div>
                                <small class="text-muted">${safeTelefono || "Sin teléfono"}</small>
                            </div>
                        </div>
                    </td>
                    <td>${safeDocumento}</td>
                    <td>${safeTelefono}</td>
                    <td>
                        <button class="btn btn-sm btn-warning" onclick="editar('${a._id}', '${encodeURIComponent(a.nombre || "")}', '${encodeURIComponent(a.documento || "")}', '${encodeURIComponent(a.telefono || "")}')">
                            Editar
                        </button>
                        <button class="btn btn-sm btn-danger" onclick="eliminar('${a._id}')">
                            Eliminar
                        </button>
                    </td>
                </tr>
            `;
        });
    } catch (error) {
        console.error(error);
        notify(error.message, "error");
    }
}

async function crearAfiliado() {
    const nombre = sanitize(document.getElementById("c_nombre").value);
    const documento = sanitize(document.getElementById("c_documento").value);
    const telefono = sanitize(document.getElementById("c_telefono").value);

    if (!nombre || !documento || !telefono) {
        notify("Completa todos los campos.", "warning");
        return;
    }

    try {
        const r = await fetch(API_URL, {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre, documento, telefono })
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo crear el afiliado.");

        document.getElementById("c_nombre").value = "";
        document.getElementById("c_documento").value = "";
        document.getElementById("c_telefono").value = "";
        bootstrap.Modal.getInstance(document.getElementById("modalCrear"))?.hide();

        notify(data.mensaje, "success");
        await cargarAfiliados();
    } catch (error) {
        notify(error.message, "error");
    }
}

window.editar = function (id, nombre, documento, telefono) {
    document.getElementById("e_id").value = id;
    document.getElementById("e_nombre").value = decodeURIComponent(nombre);
    document.getElementById("e_documento").value = decodeURIComponent(documento);
    document.getElementById("e_telefono").value = decodeURIComponent(telefono);

    const modal = new bootstrap.Modal(document.getElementById("modalEditar"));
    modal.show();
};

async function actualizarAfiliado() {
    const id = document.getElementById("e_id").value;
    const nombre = sanitize(document.getElementById("e_nombre").value);
    const documento = sanitize(document.getElementById("e_documento").value);
    const telefono = sanitize(document.getElementById("e_telefono").value);

    try {
        const r = await fetch(API_URL + id, {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nombre, documento, telefono })
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo actualizar el afiliado.");

        bootstrap.Modal.getInstance(document.getElementById("modalEditar"))?.hide();
        notify(data.mensaje, "success");
        await cargarAfiliados(document.getElementById("buscar").value);
    } catch (error) {
        notify(error.message, "error");
    }
}

async function eliminarAfiliado(id) {
    const ok = confirm("¿Seguro que deseas eliminar este afiliado?");
    if (!ok) return;

    try {
        const r = await fetch(API_URL + id, {
            method: "DELETE",
            credentials: "include"
        });

        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo eliminar el afiliado.");

        notify(data.mensaje, "success");
        await cargarAfiliados(document.getElementById("buscar").value);
    } catch (error) {
        notify(error.message, "error");
    }
}

window.crearAfiliado = crearAfiliado;
window.actualizarAfiliado = actualizarAfiliado;
window.eliminar = eliminarAfiliado;
