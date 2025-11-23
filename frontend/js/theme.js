const THEME_KEY = "salud-theme";
const root = document.documentElement;
let toggleBtn = null;
let observer = null;

const storedTheme = localStorage.getItem(THEME_KEY);
const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
const initialTheme = storedTheme || (prefersDark ? "dark" : "light");

applyTheme(initialTheme);
initToggleWatcher();

function initToggleWatcher() {
    toggleBtn = document.getElementById("theme-toggle");
    if (toggleBtn) {
        bindToggle();
        updateToggleIcon(root.dataset.theme || initialTheme);
        disconnectObserver();
        return;
    }
    observer = new MutationObserver(() => {
        toggleBtn = document.getElementById("theme-toggle");
        if (!toggleBtn) return;
        bindToggle();
        updateToggleIcon(root.dataset.theme || initialTheme);
        disconnectObserver();
    });
    observer.observe(document.body, { childList: true, subtree: true });
}

function bindToggle() {
    toggleBtn.addEventListener("click", () => {
        const nextTheme = root.dataset.theme === "dark" ? "light" : "dark";
        applyTheme(nextTheme);
    });
}

function disconnectObserver() {
    if (!observer) return;
    observer.disconnect();
    observer = null;
}

function applyTheme(mode) {
    root.dataset.theme = mode;
    localStorage.setItem(THEME_KEY, mode);
    updateToggleIcon(mode);
}

function updateToggleIcon(mode) {
    if (!toggleBtn) return;
    toggleBtn.innerHTML = mode === "dark"
        ? '<i class="bi bi-sun"></i>'
        : '<i class="bi bi-moon-stars"></i>';
    toggleBtn.setAttribute("aria-label", mode === "dark" ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
}
