const PLACEHOLDER_CLASS = "lazy-img";

export function initLazyImages() {
    const images = Array.from(document.querySelectorAll(`.${PLACEHOLDER_CLASS}[data-src]`));
    if (!images.length) return;

    console.log(`?? Lazy loading iniciado. Imágenes encontradas: ${images.length}`);

    const start = performance.now();
    let loaded = 0;
    let savings = 0;

    const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const img = entry.target;
            const dataSrc = img.getAttribute("data-src");
            if (!dataSrc) return;

            const delay = performance.now() - start;
            savings += delay;

            img.onload = () => {
                loaded++;
                console.log(`? Imagen cargada: ${dataSrc} (${Math.round(delay)}ms de espera)`);
                logSummary(loaded, images.length, savings);
            };

            img.onerror = () => {
                loaded++;
                console.warn(`?? Falló la imagen ${dataSrc}`);
                logSummary(loaded, images.length, savings);
            };

            img.src = dataSrc;
            img.removeAttribute("data-src");
            observer.unobserve(img);
        });
    }, { rootMargin: "150px" });

    images.forEach(img => observer.observe(img));
}

function logSummary(loaded, total, savings) {
    if (!total) return;
    const avg = loaded ? Math.round(savings / loaded) : 0;
    console.log(`?? Lazy loading: ${loaded}/${total} imágenes descargadas. Diferido promedio ~${avg} ms.`);
}
