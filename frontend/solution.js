document.addEventListener("DOMContentLoaded", () => {
    const API_URL = "https://integral-ai-agent-1.onrender.com/api/solve";

    const definiteToggle = document.getElementById("definiteToggle");
    const limitsContainer = document.getElementById("limitsContainer");
    const upperLimitInput = document.getElementById("upperLimit");
    const lowerLimitInput = document.getElementById("lowerLimit");
    const expressionInput = document.querySelector(".expression-input");
    const symbolButtons = document.querySelectorAll(".sym-btn");
    const clearBtn = document.querySelector(".btn-clear");
    const computeBtn = document.querySelector(".btn-compute");
    const simulateBtn = document.getElementById("simulateBtn");
    const computeLabel = computeBtn ? computeBtn.querySelector("span") : null;
    const solutionArea = document.querySelector(".dashed-solution-area");

    let lastSolvedAnswer = null;

    const symbolInserts = {
        "x2": "x^2",
        "√x": "sqrt(x)",
        "ex": "e^x",
        "sin": "sin(",
        "cos": "cos(",
        "ln": "ln(",
        "a/b": "(a)/(b)",
        
    };

    function normalizeExpression(raw) {
        let expr = (raw || "").trim();
        expr = expr.replace(/^∫\s*/, "");
        expr = expr.replace(/\s*dx\s*$/i, "");
        expr = expr.replace(/^\((.*)\)$/, "$1");
        expr = expr.replace(/·/g, "*");
        return expr.trim();
    }

    function syncDefiniteMode() {
        if (!definiteToggle || !limitsContainer) return;
        const isDefinite = definiteToggle.checked;
        limitsContainer.style.display = isDefinite ? "flex" : "none";
        if (!isDefinite) {
            if (upperLimitInput) upperLimitInput.value = "";
            if (lowerLimitInput) lowerLimitInput.value = "";
        }
    }

    if (definiteToggle) {
        definiteToggle.addEventListener("change", syncDefiniteMode);
    }

    symbolButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            if (!expressionInput) return;
            const key = btn.textContent.trim();
            const insertion = symbolInserts[key];
            if (!insertion) return;

            const start = expressionInput.selectionStart ?? expressionInput.value.length;
            const end = expressionInput.selectionEnd ?? expressionInput.value.length;
            expressionInput.setRangeText(insertion, start, end, "end");
            expressionInput.focus();
        });
    });

    if (clearBtn) {
        clearBtn.addEventListener("click", () => {
            if (expressionInput) expressionInput.value = "";
            if (upperLimitInput) upperLimitInput.value = "";
            if (lowerLimitInput) lowerLimitInput.value = "";
            if (solutionArea) solutionArea.replaceChildren();
            lastSolvedAnswer = null;
            if (expressionInput) expressionInput.focus();
        });
    }

    if (simulateBtn) {
        simulateBtn.addEventListener("click", () => {
            const typedValue = expressionInput ? expressionInput.value.trim() : "";
            const expr = normalizeExpression(typedValue);

            const isDefinite = Boolean(definiteToggle && definiteToggle.checked);
            const lowerLimit = lowerLimitInput ? lowerLimitInput.value.trim() : "";
            const upperLimit = upperLimitInput ? upperLimitInput.value.trim() : "";

            let answerExpr = "";
            if (typeof lastSolvedAnswer === "string") {
                const candidate = lastSolvedAnswer
                    .replace(/\+\s*C\s*$/i, "")
                    .replace(/^[a-zA-Z0-9_]+\s*\(\s*x\s*\)\s*=\s*/, "")
                    .trim();
                if (candidate && !candidate.includes("\n") && candidate.length <= 120) {
                    answerExpr = candidate;
                }
            }

            const targetExpr = expr || answerExpr;

            const simPayload = {
                expression: targetExpr || "",
                integrand: expr || "",
                answer: lastSolvedAnswer ?? null,
                isDefinite,
                lowerLimit: targetExpr && isDefinite ? lowerLimit : null,
                upperLimit: targetExpr && isDefinite ? upperLimit : null
            };

            try {
                sessionStorage.setItem("integralai_simulate_payload", JSON.stringify(simPayload));
            } catch {
                // Ignore storage errors and fall back to URL query parameters
            }

            const url = new URL("simulate.html", window.location.href);
            if (targetExpr) {
                url.searchParams.set("expr", targetExpr);
                if (isDefinite && lowerLimit && upperLimit) {
                    url.searchParams.set("lower", lowerLimit);
                    url.searchParams.set("upper", upperLimit);
                }
            }
            window.location.assign(url.toString());
        });
    }

    function showStatusMessage(message, isError = false) {
        if (!solutionArea) return;
        solutionArea.replaceChildren();

        const box = document.createElement("div");
        box.style.padding = "16px";
        box.style.color = isError ? "#dc2626" : "#475569";
        box.style.fontFamily = isError ? "'Fira Code', monospace" : "'Plus Jakarta Sans', sans-serif";
        box.style.whiteSpace = "pre-wrap";
        box.textContent = message;
        solutionArea.appendChild(box);
    }

    function renderSolution(payload) {
        if (!solutionArea) return;
        solutionArea.replaceChildren();

        const rawSolution =
            (payload && payload.solution) ??
            (payload && payload.data && payload.data.solution) ??
            (payload && payload.data) ??
            payload;

        lastSolvedAnswer = rawSolution;

        const container = document.createElement("div");
        container.style.padding = "20px";
        container.style.height = "100%";
        container.style.overflowY = "auto";

        const title = document.createElement("h2");
        title.textContent = "Step-by-Step Solution";
        title.style.fontSize = "18px";
        title.style.marginBottom = "12px";
        title.style.color = "#0f172a";

        const output = document.createElement("pre");
        output.style.whiteSpace = "pre-wrap";
        output.style.wordBreak = "break-word";
        output.style.fontFamily = "'Fira Code', monospace";
        output.style.fontSize = "13.5px";
        output.style.lineHeight = "1.6";
        output.style.color = "#1e293b";
        output.textContent =
            typeof rawSolution === "string"
                ? rawSolution
                : JSON.stringify(rawSolution, null, 2);

        container.append(title, output);
        solutionArea.appendChild(container);
    }

    async function runSolve(overridePayload = null) {
        const expression = normalizeExpression(
            overridePayload && overridePayload.expression !== undefined
                ? overridePayload.expression
                : (expressionInput ? expressionInput.value : "")
        );
        const isDefinite =
            overridePayload !== null
                ? Boolean(overridePayload.isDefinite)
                : Boolean(definiteToggle && definiteToggle.checked);
        const lowerLimit =
            overridePayload !== null
                ? (overridePayload.lowerLimit ?? "")
                : (lowerLimitInput ? lowerLimitInput.value.trim() : "");
        const upperLimit =
            overridePayload !== null
                ? (overridePayload.upperLimit ?? "")
                : (upperLimitInput ? upperLimitInput.value.trim() : "");

        if (!expression) {
            showStatusMessage("Please enter a mathematical expression.", true);
            if (expressionInput) expressionInput.focus();
            return;
        }

        if (isDefinite && (!lowerLimit || !upperLimit)) {
            showStatusMessage("Please provide both lower and upper limits for a definite integral.", true);
            return;
        }

        const originalButtonText = computeLabel ? computeLabel.textContent : "Compute";

        try {
            if (computeBtn) computeBtn.disabled = true;
            if (computeLabel) computeLabel.textContent = "Computing...";
            showStatusMessage("Solving your integral...");

            const response = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    expression,
                    isDefinite,
                    lowerLimit: isDefinite ? lowerLimit : null,
                    upperLimit: isDefinite ? upperLimit : null
                })
            });

            const text = await response.text();
            let data;
            try {
                data = JSON.parse(text);
            } catch {
                throw new Error(text || `Request failed with status ${response.status}`);
            }

            if (!response.ok || (data && data.success === false)) {
                throw new Error(
                    (data && (data.message || data.detail)) || "Unable to solve the expression."
                );
            }

            renderSolution(data);
        } catch (err) {
            showStatusMessage(`Error: ${err.message}`, true);
        } finally {
            if (computeBtn) computeBtn.disabled = false;
            if (computeLabel) computeLabel.textContent = originalButtonText;
        }
    }

    if (computeBtn) {
        computeBtn.addEventListener("click", () => runSolve());
    }

    if (expressionInput) {
        expressionInput.addEventListener("keydown", (event) => {
            if (event.key === "Enter") {
                event.preventDefault();
                runSolve();
            }
        });
    }

    // Read handoff from solve.html (supports both new payload keys and legacy pending keys)
    const params = new URLSearchParams(window.location.search);
    const queryExpr = normalizeExpression(params.get("expr") || "");
    const autoSolveParam = params.get("autosolve") === "1";

    let storedPayload = null;
    try {
        const rawNewPayload = sessionStorage.getItem("integralai_solve_payload");
        if (rawNewPayload) {
            storedPayload = JSON.parse(rawNewPayload);
            sessionStorage.removeItem("integralai_solve_payload");
        }
    } catch {
        storedPayload = null;
    }

    let legacyExpr = "";
    let legacyAutoSolve = false;
    try {
        legacyExpr = normalizeExpression(sessionStorage.getItem("integralai_pending_expression") || "");
        legacyAutoSolve = sessionStorage.getItem("integralai_auto_solve") === "true";
        sessionStorage.removeItem("integralai_pending_expression");
        sessionStorage.removeItem("integralai_auto_solve");
    } catch {
        legacyExpr = "";
        legacyAutoSolve = false;
    }

    const incomingExpr =
        queryExpr ||
        normalizeExpression(storedPayload && storedPayload.expression ? storedPayload.expression : "") ||
        legacyExpr;

    if (incomingExpr && (autoSolveParam || storedPayload || queryExpr || legacyAutoSolve)) {
        const hasExplicitLimits = Boolean(
            storedPayload &&
            storedPayload.isDefinite &&
            storedPayload.lowerLimit &&
            storedPayload.upperLimit
        );
        const incomingDefinite = hasExplicitLimits;

        if (definiteToggle) definiteToggle.checked = incomingDefinite;
        syncDefiniteMode();

        if (expressionInput) expressionInput.value = incomingExpr;
        if (incomingDefinite) {
            if (lowerLimitInput) lowerLimitInput.value = storedPayload.lowerLimit;
            if (upperLimitInput) upperLimitInput.value = storedPayload.upperLimit;
        }

        runSolve({
            expression: incomingExpr,
            isDefinite: incomingDefinite,
            lowerLimit: incomingDefinite ? storedPayload.lowerLimit : null,
            upperLimit: incomingDefinite ? storedPayload.upperLimit : null
        });
    } else {
        syncDefiniteMode();
    }
});