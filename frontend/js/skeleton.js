export function showSkeleton(targetId, rows = 3, type = "table") {
    const target = document.getElementById(targetId);
    if (!target) return;

    if (type === "timeline") {
        target.innerHTML = Array.from({ length: rows })
            .map(
                () => `
                <div class="skeleton p-3 mb-3">
                    <div class="skeleton-line" style="width:70%"></div>
                    <div class="skeleton-line" style="width:40%"></div>
                    <div class="skeleton-line" style="width:55%"></div>
                </div>`
            )
            .join("");
        return;
    }

    const columns = target.closest("table")?.tHead?.rows[0]?.cells.length || 3;
    target.innerHTML = Array.from({ length: rows })
        .map(
            () => `
            <tr>
                <td colspan="${columns}">
                    <div class="skeleton p-3">
                        <div class="skeleton-line" style="width:60%"></div>
                        <div class="skeleton-line" style="width:40%"></div>
                        <div class="skeleton-line" style="width:30%"></div>
                    </div>
                </td>
            </tr>`
        )
        .join("");
}
