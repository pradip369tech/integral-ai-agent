
const canvas = document.getElementById("graphCanvas");
const ctx = canvas.getContext("2d");

// Shared graph settings
const graph = {
    scale: 50,
    offsetX: 0,
    offsetY: 0,
    minScale: 10,
    maxScale: 300
};

// Convert mathematical coordinates to screen coordinates
function toScreenX(x) {
    return canvas.clientWidth / 2 + graph.offsetX + x * graph.scale;
}

function toScreenY(y) {
    return canvas.clientHeight / 2 + graph.offsetY - y * graph.scale;
}

// Convert screen coordinates to mathematical coordinates
function toMathX(pixelX) {
    return (pixelX - canvas.clientWidth / 2 - graph.offsetX) / graph.scale;
}

function toMathY(pixelY) {
    return (canvas.clientHeight / 2 + graph.offsetY - pixelY) / graph.scale;
}

// Choose readable grid intervals
function getGridStep() {
    const target = 70 / graph.scale;
    const power = Math.pow(10, Math.floor(Math.log10(target)));
    const fraction = target / power;

    if (fraction <= 1) return power;
    if (fraction <= 2) return 2 * power;
    if (fraction <= 5) return 5 * power;

    return 10 * power;
}



function drawGraph() {
    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    ctx.clearRect(0, 0, width, height);

    const originX = toScreenX(0);
    const originY = toScreenY(0);

    const step = getGridStep();
    const pixelStep = step * graph.scale;

    // Calculate positive grid starting positions
    const startGridX =
        ((originX % pixelStep) + pixelStep) % pixelStep;

    const startGridY =
        ((originY % pixelStep) + pixelStep) % pixelStep;

    // Draw grid
    ctx.strokeStyle = "#e8edf5";
    ctx.lineWidth = 1;

    // Vertical grid lines
    for (let x = startGridX; x <= width; x += pixelStep) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
    }

    // Horizontal grid lines
    for (let y = startGridY; y <= height; y += pixelStep) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
    }

    // Draw axes
    ctx.strokeStyle = "#64748b";
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(0, originY);
    ctx.lineTo(width, originY);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(originX, 0);
    ctx.lineTo(originX, height);
    ctx.stroke();

    // Coordinate labels
    ctx.fillStyle = "#64748b";
    ctx.font = "12px Arial";

    // X-axis labels
    ctx.textAlign = "center";
    ctx.textBaseline = "top";

    const minX = Math.min(toMathX(0), toMathX(width));
    const maxX = Math.max(toMathX(0), toMathX(width));

    const startX = Math.ceil(minX / step) * step;

    for (
        let value = startX, i = 0;
        value <= maxX && i < 500;
        value += step, i++
    ) {
        const x = toScreenX(value);

        if (Math.abs(value) > 1e-10) {
            ctx.fillText(
                Number(value.toPrecision(5)),
                x,
                Math.max(0, Math.min(height - 16, originY + 7))
            );
        }
    }

    // Y-axis labels
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";

    const minY = Math.min(toMathY(0), toMathY(height));
    const maxY = Math.max(toMathY(0), toMathY(height));

    const startY = Math.ceil(minY / step) * step;

    for (
        let value = startY, i = 0;
        value <= maxY && i < 500;
        value += step, i++
    ) {
        const y = toScreenY(value);

        if (Math.abs(value) > 1e-10) {
            ctx.fillText(
                Number(value.toPrecision(5)),
                Math.max(30, Math.min(width - 5, originX - 8)),
                y
            );
        }
    }

    // Origin label
    if (
        originX >= 0 && originX <= width &&
        originY >= 0 && originY <= height
    ) {
        ctx.textAlign = "left";
        ctx.textBaseline = "top";

        ctx.fillText("0", originX + 7, originY + 7);
    }

    // Draw mathematical functions
    if (typeof drawFunctions === "function") {
        drawFunctions();
    }
}



// Handle high-resolution screens and resizing
function resizeCanvas() {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;

    canvas.width = Math.round(rect.width * dpr);
    canvas.height = Math.round(rect.height * dpr);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    drawGraph();
}

window.addEventListener("resize", resizeCanvas);

resizeCanvas();
