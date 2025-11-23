export async function getSessionUser() {
    try {
        const r = await fetch("http://localhost:3000/auth/session", {
            credentials: "include"
        });
        if (!r.ok) return null;
        return await r.json();
    } catch {
        return null;
    }
}

export function logout() {
    fetch("http://localhost:3000/auth/logout", {
        method: "POST",
        credentials: "include"
    }).then(() => window.location = "login.html");
}

window.logout = logout;

export function sanitize(str) {
    const div = document.createElement("div");
    div.innerText = str;
    return div.innerHTML;
}

export function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, {
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        hour: '2-digit',
        minute: '2-digit'
    });
}

const toastHost = document.createElement("div");
toastHost.id = "toast-host";
toastHost.style.position = "fixed";
toastHost.style.top = "1rem";
toastHost.style.right = "1rem";
toastHost.style.zIndex = "9999";
toastHost.style.display = "flex";
toastHost.style.flexDirection = "column";
toastHost.style.gap = "0.5rem";
document.body.appendChild(toastHost);

export function notify(message, type = "info") {
    const colors = {
        success: "linear-gradient(120deg, #22c55e, #16a34a)",
        error: "linear-gradient(120deg, #ef4444, #dc2626)",
        info: "linear-gradient(120deg, #0ea5e9, #0284c7)",
        warning: "linear-gradient(120deg, #facc15, #eab308)"
    };

    const toast = document.createElement("div");
    toast.style.minWidth = "260px";
    toast.style.padding = "0.75rem 1rem";
    toast.style.borderRadius = "14px";
    toast.style.color = "#fff";
    toast.style.boxShadow = "0 12px 30px rgba(15,23,42,0.25)";
    toast.style.background = colors[type] || colors.info;
    toast.style.fontWeight = "500";
    toast.textContent = message;

    toastHost.appendChild(toast);
    setTimeout(() => {
        toast.style.opacity = "0";
        toast.style.transform = "translateY(-5px)";
        toast.style.transition = "all .3s ease";
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

const palette = ["#0ea5e9", "#8b5cf6", "#ec4899", "#22c55e", "#f97316", "#14b8a6", "#6366f1"];

export function avatarData(text = "") {
    const source = (text || "Salud Plus").trim();
    const parts = source.split(/\s+/).filter(Boolean);
    const initials = parts.slice(0, 2).map(part => part[0].toUpperCase()).join("") || "SP";
    let hash = 0;
    for (let i = 0; i < source.length; i++) {
        hash = source.charCodeAt(i) + ((hash << 5) - hash);
    }
    const color = palette[Math.abs(hash) % palette.length];
    return { initials, color };
}
