import { notify } from "./utils.js";

function limpiar(input) {
    const div = document.createElement("div");
    div.innerText = input;
    return div.innerHTML.trim();
}

function login() {
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!email || !password) {
        notify("Completa correo y contraseña.", "warning");
        return;
    }

    fetch("http://localhost:3000/auth/login", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password })
    })
        .then(async response => {
            if (!response.ok) {
                const { error } = await response.json();
                throw new Error(error || "Credenciales incorrectas");
            }
            return response.json();
        })
        .then(() => {
            notify("¡Bienvenido de nuevo!", "success");
            setTimeout(() => (window.location = "index.html"), 600);
        })
        .catch(err => {
            notify(err.message, "error");
        });
}

window.login = login;

export async function registrar() {
    const nombre = limpiar(document.getElementById("nombre").value);
    const email = limpiar(document.getElementById("email").value);
    const password = limpiar(document.getElementById("password").value);
    const tipo = limpiar(document.getElementById("tipo").value);

    if (!nombre || !email || !password) {
        notify("Todos los campos son obligatorios.", "warning");
        return;
    }

    const r = await fetch("http://localhost:3000/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ nombre, email, password, tipo })
    });

    if (r.ok) {
        notify("Usuario registrado, inicia sesión.", "success");
        setTimeout(() => (window.location = "login.html"), 800);
    } else {
        const { error } = await r.json();
        notify(error || "Error al registrar", "error");
    }
}
