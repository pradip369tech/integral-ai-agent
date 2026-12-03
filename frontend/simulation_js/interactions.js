
// Zoom around a specific screen position
function zoomAt(factor, pixelX, pixelY) {

    const mathX = toMathX(pixelX);
    const mathY = toMathY(pixelY);

    const newScale = Math.max(
        graph.minScale,
        Math.min(graph.maxScale, graph.scale * factor)
    );

    graph.scale = newScale;

    // Keep the point under the cursor stationary
    graph.offsetX =
        pixelX - canvas.clientWidth / 2 - mathX * newScale;

    graph.offsetY =
        pixelY - canvas.clientHeight / 2 + mathY * newScale;

    drawGraph();
}

// Zoom buttons
document.getElementById("zoomIn").addEventListener("click", () => {
    zoomAt(1.25, canvas.clientWidth / 2, canvas.clientHeight / 2);
});

document.getElementById("zoomOut").addEventListener("click", () => {
    zoomAt(0.8, canvas.clientWidth / 2, canvas.clientHeight / 2);
});

// Mouse wheel zoom
canvas.addEventListener("wheel", (event) => {

    event.preventDefault();

    const rect = canvas.getBoundingClientRect();

    const mouseX = event.clientX - rect.left;
    const mouseY = event.clientY - rect.top;

    const factor = event.deltaY < 0 ? 1.1 : 0.9;

    zoomAt(factor, mouseX, mouseY);

}, { passive: false });

// Drag to pan
let isDragging = false;
let lastX = 0;
let lastY = 0;

canvas.addEventListener("pointerdown", (event) => {

    isDragging = true;

    lastX = event.clientX;
    lastY = event.clientY;

    canvas.setPointerCapture(event.pointerId);
    canvas.style.cursor = "grabbing";
});

canvas.addEventListener("pointermove", (event) => {

    if (!isDragging) return;

    graph.offsetX += event.clientX - lastX;
    graph.offsetY += event.clientY - lastY;

    lastX = event.clientX;
    lastY = event.clientY;

    drawGraph();
});

function stopDragging() {
    isDragging = false;
    canvas.style.cursor = "grab";
}

canvas.addEventListener("pointerup", stopDragging);
canvas.addEventListener("pointercancel", stopDragging);

// Reset graph
document.getElementById("resetGraph").addEventListener("click", () => {

    graph.scale = 50;
    graph.offsetX = 0;
    graph.offsetY = 0;

    drawGraph();
});

canvas.style.cursor = "grab";
