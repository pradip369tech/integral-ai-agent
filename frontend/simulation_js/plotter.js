function normalizeForMathJs(raw) {
    return (raw || "")
        .trim()
        .replace(/^∫\s*/, "")
        .replace(/\s*dx\s*$/i, "")
        .replace(/·/g, "*")
        .replace(/\bln\s*\(/gi, "log(")
        .replace(/(\d|\))(?=\s*(x|sin|cos|tan|log|sqrt|e\^))/gi, "$1*")
        .replace(/\bx(?=\s*(sin|cos|tan|log|sqrt))/gi, "x*");
}

function getSimulationConfig() {
    const params = new URLSearchParams(window.location.search);
    const queryExpr = (params.get("expr") || "").trim();
    const queryLower = params.get("lower");
    const queryUpper = params.get("upper");

    let stored = null;
    try {
        const raw = sessionStorage.getItem("integralai_simulate_payload");
        if (raw) {
            stored = JSON.parse(raw);
            sessionStorage.removeItem("integralai_simulate_payload");
        }
    } catch {
        stored = null;
    }

    const rawExpression = queryExpr || ((stored && stored.expression) || "").trim();
    if (!rawExpression) {
        return {
            expressions: [],
            rawExpression: "",
            lowerLimit: null,
            upperLimit: null
        };
    }

    const lowerRaw = queryLower !== null ? queryLower : (stored ? stored.lowerLimit : null);
    const upperRaw = queryUpper !== null ? queryUpper : (stored ? stored.upperLimit : null);

    let lowerNum = null;
    let upperNum = null;
    try {
        if (lowerRaw !== null && String(lowerRaw).trim() !== "") {
            lowerNum = Number(math.evaluate(normalizeForMathJs(String(lowerRaw))));
        }
        if (upperRaw !== null && String(upperRaw).trim() !== "") {
            upperNum = Number(math.evaluate(normalizeForMathJs(String(upperRaw))));
        }
    } catch {
        lowerNum = null;
        upperNum = null;
    }

    return {
        expressions: [normalizeForMathJs(rawExpression)],
        rawExpression,
        lowerLimit: Number.isFinite(lowerNum) ? lowerNum : null,
        upperLimit: Number.isFinite(upperNum) ? upperNum : null
    };
}

const simConfig = getSimulationConfig();
const expressions = simConfig.expressions;

// Compile expressions only when provided
const compiledExpressions = expressions.map((expression) => {
    if (!expression) return null;
    try {
        const compiled = math.compile(expression);
        compiled.evaluate({ x: 1 });
        return compiled;
    } catch (error) {
        console.warn("Expression could not be plotted on graph:", expression, error);
        return null;
    }
});

function drawFunctions() {
    if (!compiledExpressions.length) return;

    ctx.save();

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;
    const originY = toScreenY(0);

    for (const compiled of compiledExpressions) {
        if (!compiled) continue;

        // Shade definite integral region if valid limits exist
        if (
            simConfig.lowerLimit !== null &&
            simConfig.upperLimit !== null &&
            simConfig.lowerLimit !== simConfig.upperLimit
        ) {
            const a = Math.min(simConfig.lowerLimit, simConfig.upperLimit);
            const b = Math.max(simConfig.lowerLimit, simConfig.upperLimit);
            const startPx = Math.max(0, Math.floor(toScreenX(a)));
            const endPx = Math.min(width, Math.ceil(toScreenX(b)));

            if (endPx > startPx) {
                ctx.beginPath();
                ctx.moveTo(startPx, originY);
                for (let pixelX = startPx; pixelX <= endPx; pixelX++) {
                    const x = toMathX(pixelX);
                    try {
                        const y = compiled.evaluate({ x });
                        const pixelY = toScreenY(y);
                        if (Number.isFinite(pixelY) && Math.abs(pixelY) <= height * 10) {
                            ctx.lineTo(pixelX, pixelY);
                        }
                    } catch {
                        // Skip undefined points
                    }
                }
                ctx.lineTo(endPx, originY);
                ctx.closePath();
                ctx.fillStyle = "rgba(79, 70, 229, 0.16)";
                ctx.fill();
            }
        }

        // Draw function curve
        ctx.strokeStyle = "#4f46e5";
        ctx.lineWidth = 2.5;
        ctx.beginPath();

        let firstPoint = true;
        let previousY = null;

        for (let pixelX = 0; pixelX <= width; pixelX++) {
            const x = toMathX(pixelX);

            try {
                const y = compiled.evaluate({ x });
                const pixelY = toScreenY(y);

                if (!Number.isFinite(pixelY) || Math.abs(pixelY) > height * 10) {
                    firstPoint = true;
                    previousY = null;
                    continue;
                }

                if (previousY !== null && Math.abs(pixelY - previousY) > height) {
                    firstPoint = true;
                }

                if (firstPoint) {
                    ctx.moveTo(pixelX, pixelY);
                    firstPoint = false;
                } else {
                    ctx.lineTo(pixelX, pixelY);
                }

                previousY = pixelY;
            } catch {
                firstPoint = true;
                previousY = null;
            }
        }

        ctx.stroke();
    }

    // Label current plotted expression in top-left corner of canvas
    ctx.fillStyle = "#0f172a";
    ctx.font = "600 13px 'Fira Code', monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`f(x) = ${simConfig.rawExpression}`, 16, 14);

    ctx.restore();
}