import { getSessionUser, sanitize, notify, avatarData } from "./utils.js";

let chartEstados = null;
const heroRefs = {
    label: document.getElementById("hero-label"),
    title: document.getElementById("hero-title"),
    description: document.getElementById("hero-description"),
    tags: document.getElementById("hero-tags"),
    actions: document.getElementById("hero-actions")
};

export async function initDashboard() {
    const user = await getSessionUser();
    if (!user) return (window.location = "login.html");

    const cardAfiliados = document.getElementById("card-afiliados");
    const ultAfiliados = document.getElementById("ult-afiliados");
    const analyticsRow = document.getElementById("analytics-row");
    const cardHistorial = document.getElementById("card-historial");

    if (user.tipo === "paciente") {
        cardAfiliados.style.display = "none";
        ultAfiliados.style.display = "none";
        analyticsRow.style.display = "none";
        if (cardHistorial) cardHistorial.style.display = "block";
        updateHero({
            label: "Panel paciente",
            title: `Hola, ${sanitize(user.nombre)}`,
            description: "Consulta tus próximas citas, revisa tu historial clínico y mantente al día con recomendaciones de bienestar.",
            tags: ["Historial personal", "Citas activas"],
            actions: ["Revisa tu siguiente cita", "Visita tu historial clínico"]
        });
        await cargarResumenPaciente(user.email);
        return;
    }

    cardAfiliados.style.display = "block";
    ultAfiliados.style.display = "block";
    analyticsRow.style.display = "flex";
    if (cardHistorial) cardHistorial.style.display = "block";
    updateHero({
        label: "Panel médico",
        title: `Bienvenido, Dr(a). ${sanitize(user.nombre)}`,
        description: "Gestiona tu agenda diaria, confirma citas pendientes y consulta los últimos registros clínicos desde un solo lugar.",
        tags: ["Agenda al día", "Alertas rápidas"],
        actions: ["Confirma las citas pendientes", "Revisa los últimos historiales"]
    });
    await cargarResumenGeneral();
}

async function cargarResumenGeneral() {
    try {
        const r = await fetch("http://localhost:3000/stats/overview", {
            credentials: "include"
        });
        if (!r.ok) throw new Error("No se pudieron obtener las estadisticas");

        const stats = await r.json();
        document.getElementById("count-afiliados").innerText = stats.totalAfiliados;
        document.getElementById("count-citas").innerText = stats.totalCitas;

        renderLista(
            "lista-afiliados",
            stats.ultimosAfiliados,
            "Aún no hay afiliados registrados.",
            item => {
                const avatar = avatarData(item.nombre || item.documento || "");
                return `
                    <li class="list-group-item d-flex align-items-center gap-3">
                        <div class="avatar avatar-sm" style="background:${avatar.color}">${avatar.initials}</div>
                        <div>
                            <strong>${sanitize(item.nombre)}</strong><br>
                            <span class="text-muted">${sanitize(item.documento || "Sin documento")}</span>
                        </div>
                    </li>
                `;
            }
        );

        renderLista(
            "lista-citas",
            stats.proximasCitas,
            "No hay citas programadas.",
            cita => plantillaCita(cita)
        );

        renderInsights(stats);
        renderChart(stats.citasPorEstado);
        renderHeroMedico(stats);
    } catch (error) {
        console.error(error);
        notify(error.message, "error");
    }
}

async function cargarResumenPaciente(email) {
    try {
        const r = await fetch(`http://localhost:3000/citas/paciente/${email}`, {
            credentials: "include"
        });
        if (!r.ok) throw new Error("No se pudieron obtener tus citas.");

        const citas = await r.json();
        document.getElementById("count-citas").innerText = citas.length;

        const proximas = ordenarPorFecha(citas).slice(0, 5);

        renderLista(
            "lista-citas",
            proximas,
            "Aun no tienes citas.",
            cita => plantillaCita(cita)
        );
        renderHeroPaciente(proximas);
    } catch (error) {
        console.error(error);
        notify(error.message, "error");
    }
}

function renderLista(id, items, emptyText, templateFn) {
    const lista = document.getElementById(id);
    if (!lista) return;

    if (!items || !items.length) {
        lista.innerHTML = `<li class="list-group-item text-muted">${emptyText}</li>`;
        return;
    }

    lista.innerHTML = items.map(templateFn).join("");
}

function plantillaCita(cita) {
    const paciente = sanitize(cita.email || "Sin paciente");
    const medico = sanitize(cita.medico || "Sin medico");
    const fecha = cita.fecha || "-";
    const hora = cita.hora || "-";
    const estado = cita.estado || "pendiente";
    const avatar = avatarData(cita.email || cita.paciente || "");
    return `
        <li class="list-group-item d-flex justify-content-between align-items-start">
            <div class="d-flex align-items-center gap-3">
                <div class="avatar avatar-xs" style="background:${avatar.color}">${avatar.initials}</div>
                <div>
                    <strong>${paciente}</strong><br>
                    <span class="text-muted">con ${medico}</span><br>
                    <small>${fecha} - ${hora}</small>
                </div>
            </div>
            <span class="badge ${badge(estado)}">${estado}</span>
        </li>
    `;
}

function renderInsights(stats) {
    const lista = document.getElementById("lista-insights");
    if (!lista) return;

    const { citasPorEstado, proximasCitas, totalCitas } = stats;
    const confirmadas = citasPorEstado.confirmada || 0;
    const pendientes = citasPorEstado.pendiente || 0;
    const canceladas = citasPorEstado.cancelada || 0;
    const proxima = proximasCitas[0];

    const insights = [
        `Confirmadas: ${confirmadas} (${porcentaje(confirmadas, totalCitas)}%)`,
        `Pendientes: ${pendientes} (${porcentaje(pendientes, totalCitas)}%)`,
        `Canceladas: ${canceladas}`,
        proxima
            ? `Pr&oacute;xima cita: ${sanitize(proxima.email)} el ${proxima.fecha} a las ${proxima.hora}`
            : "No hay citas programadas"
    ];

    lista.innerHTML = insights
        .map(text => `<li class="list-group-item">${text}</li>`)
        .join("");
}

function renderChart(data) {
    const canvas = document.getElementById("chart-estados");
    if (!canvas || !window.Chart) return;

    if (chartEstados) {
        chartEstados.destroy();
    }

    chartEstados = new Chart(canvas, {
        type: "doughnut",
        data: {
            labels: ["Pendiente", "Confirmada", "Cancelada"],
            datasets: [
                {
                    data: [data.pendiente || 0, data.confirmada || 0, data.cancelada || 0],
                    backgroundColor: ["#facc15", "#22c55e", "#ef4444"]
                }
            ]
        },
        options: {
            plugins: {
                legend: { position: "bottom" }
            }
        }
    });
}

function ordenarPorFecha(citas = []) {
    return [...citas].sort((a, b) => {
        const fechaHoraA = `${a.fecha || ""} ${a.hora || ""}`;
        const fechaHoraB = `${b.fecha || ""} ${b.hora || ""}`;
        return fechaHoraA.localeCompare(fechaHoraB);
    });
}

function porcentaje(parcial, total) {
    if (!total) return 0;
    return Math.round((parcial / total) * 100);
}

function badge(estado) {
    if (estado === "confirmada") return "badge bg-success";
    if (estado === "cancelada") return "badge bg-danger";
    return "badge bg-warning text-dark";
}

export {};

function updateHero({ label, title, description, tags = [], actions = [] }) {
    if (heroRefs.label) heroRefs.label.textContent = label;
    if (heroRefs.title) heroRefs.title.textContent = title;
    if (heroRefs.description) heroRefs.description.textContent = description;

    if (heroRefs.tags) {
        heroRefs.tags.innerHTML = tags
            .map(tag => `<span class="pill bg-white text-primary-dark">${tag}</span>`)
            .join("");
    }

    if (heroRefs.actions) {
        heroRefs.actions.innerHTML = actions.length
            ? actions.map(item => `<li class="list-group-item">${item}</li>`).join("")
            : `<li class="list-group-item">Sin recomendaciones por el momento.</li>`;
    }
}

function renderHeroMedico(stats) {
    if (!stats) return;
    const pendientes = stats.citasPorEstado?.pendiente || 0;
    const proximas = stats.proximasCitas?.length || 0;
    const ultimoAfiliado = stats.ultimosAfiliados?.[0]?.nombre;

    updateHero({
        label: "Panel médico",
        title: `Agenda activa: ${pendientes} pendientes`,
        description: pendientes
            ? `Tienes ${pendientes} citas por confirmar y ${proximas} agendadas para los próximos días.`
            : `No hay citas pendientes por confirmar. ${proximas ? `Tienes ${proximas} citas próximas.` : ""}`,
        tags: [
            `Pendientes: ${pendientes}`,
            `Próximas: ${proximas}`,
            ultimoAfiliado ? `Nuevo afiliado: ${sanitize(ultimoAfiliado)}` : "Al día con afiliados"
        ],
        actions: [
            pendientes ? "Confirma las citas pendientes" : "Revisa la agenda del día",
            "Consulta historiales clínicos recientes",
            "Sigue el seguimiento de tus afiliados"
        ]
    });
}

function renderHeroPaciente(proximas = []) {
    const proxima = proximas[0];
    const tips = [
        "Mantén tus datos actualizados en el perfil",
        "Revisa tu historial antes de cada cita",
        "Descansa 15 minutos antes de una consulta virtual"
    ];

    updateHero({
        label: "Panel paciente",
        title: proxima
            ? `Próxima cita: ${proxima.fecha} a las ${proxima.hora}`
            : "No tienes citas agendadas",
        description: proxima
            ? `Te atenderá ${sanitize(proxima.medico || "tu médico de confianza")}. Llega con 10 minutos de anticipación.`
            : "Agenda una cita o revisa tu historial clínico para mantenerte al día.",
        tags: proxima
            ? [`Estado: ${proxima.estado}`, `Médico: ${sanitize(proxima.medico || "")}`]
            : ["Tiempo libre", "Sin citas próximas"],
        actions: tips
    });
}
