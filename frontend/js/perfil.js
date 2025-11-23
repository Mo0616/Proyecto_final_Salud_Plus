import { getSessionUser, sanitize, notify } from "./utils.js";

let datosPerfil = null;
const contenedor = document.getElementById("perfil-content");

init();

async function init() {
    const sesion = await getSessionUser();
    if (!sesion) {
        contenedor.innerHTML = "<p class='text-danger'>No hay sesión activa.</p>";
        return;
    }
    await cargarPerfil();
}

async function cargarPerfil() {
    try {
        const r = await fetch("http://localhost:3000/auth/profile", {
            credentials: "include"
        });
        if (!r.ok) {
            const { error } = await r.json();
            throw new Error(error || "No se pudo obtener el perfil.");
        }
        datosPerfil = await r.json();
        renderPerfil();
    } catch (error) {
        contenedor.innerHTML = `<p class="text-danger">${error.message}</p>`;
    }
}

function renderPerfil() {
    contenedor.innerHTML = `
        <div class="row g-4">
            <div class="col-lg-6">
                <h5 class="fw-bold text-primary mb-3">Información personal</h5>
                <form id="form-perfil">
                    <div class="mb-3">
                        <label class="form-label">Nombre completo</label>
                        <input class="form-control" id="p_nombre" value="${sanitize(datosPerfil.nombre || "")}">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Correo</label>
                        <input class="form-control" value="${sanitize(datosPerfil.email || "")}" disabled>
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Teléfono</label>
                        <input class="form-control" id="p_telefono" value="${sanitize(datosPerfil.telefono || "")}" placeholder="3001234567">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Foto de perfil</label>
                        <div class="d-flex align-items-center gap-3">
                            <img id="foto-preview" src="${datosPerfil.foto || "https://via.placeholder.com/96x96"}" class="rounded-circle border" style="width:96px;height:96px;object-fit:cover;">
                            <input type="file" id="p_foto" class="form-control" accept="image/*">
                        </div>
                    </div>
                    <button class="btn btn-primary" type="submit">Guardar cambios</button>
                </form>
            </div>

            <div class="col-lg-6">
                <h5 class="fw-bold text-primary mb-3">Cambiar contraseña</h5>
                <form id="form-password">
                    <div class="mb-3">
                        <label class="form-label">Contraseña actual</label>
                        <input type="password" class="form-control" id="pass_actual">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Nueva contraseña</label>
                        <input type="password" class="form-control" id="pass_nueva">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Confirmar contraseña</label>
                        <input type="password" class="form-control" id="pass_confirmar">
                    </div>
                    <button class="btn btn-outline-primary" type="submit">Actualizar contraseña</button>
                </form>
            </div>
        </div>
    `;

    document.getElementById("form-perfil").addEventListener("submit", guardarPerfil);
    document.getElementById("p_foto").addEventListener("change", actualizarPreview);
    document.getElementById("form-password").addEventListener("submit", cambiarPassword);
}

function actualizarPreview(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
        document.getElementById("foto-preview").src = reader.result;
    };
    reader.readAsDataURL(file);
}

async function guardarPerfil(e) {
    e.preventDefault();
    const nombre = document.getElementById("p_nombre").value.trim();
    const telefono = document.getElementById("p_telefono").value.trim();
    const file = document.getElementById("p_foto").files[0];

    const payload = { nombre, telefono };
    if (file) {
        payload.foto = await toBase64(file);
    }

    try {
        const r = await fetch("http://localhost:3000/auth/profile", {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo actualizar el perfil.");
        notify(data.mensaje, "success");
        await cargarPerfil();
    } catch (error) {
        notify(error.message, "error");
    }
}

async function cambiarPassword(e) {
    e.preventDefault();
    const actual = document.getElementById("pass_actual").value;
    const nueva = document.getElementById("pass_nueva").value;
    const confirmar = document.getElementById("pass_confirmar").value;

    if (!actual || !nueva) {
        notify("Debes completar todos los campos.", "warning");
        return;
    }
    if (nueva !== confirmar) {
        notify("La nueva contraseña no coincide con la confirmación.", "warning");
        return;
    }

    try {
        const r = await fetch("http://localhost:3000/auth/profile/password", {
            method: "PUT",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ actual, nueva })
        });
        const data = await r.json();
        if (!r.ok) throw new Error(data.error || "No se pudo actualizar la contraseña.");
        notify(data.mensaje, "success");
        document.getElementById("form-password").reset();
    } catch (error) {
        notify(error.message, "error");
    }
}

function toBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsDataURL(file);
    });
}
