document.addEventListener("DOMContentLoaded", () => {
    const mathInput = document.querySelector(".math-input");
    const computeBtn = document.querySelector(".compute-btn");
    const clearBtn = document.querySelector(".sym-badge.clear-btn");
    const symbolButtons = document.querySelectorAll(".sym-badge:not(.clear-btn)");

    const symbolMap = {
        "x": "x",
        "x2": "x^2",
        "√x": "sqrt(x)",
        "ex": "e^x",
        "sin": "sin(",
        "cos": "cos(",
        "ln": "ln(",
        "a/b": "(/)" ,
        
    };

    function normalizeExpression(raw) {
        let expr = (raw || "").trim();
        expr = expr.replace(/^∫\s*/, "");
        expr = expr.replace(/\s*dx\s*$/i, "");
        expr = expr.replace(/^\((.*)\)$/, "$1");
        expr = expr.replace(/·/g, "*");
        return expr.trim();
    }

    symbolButtons.forEach((btn) => {
        btn.addEventListener("click", () => {
            if (!mathInput) return;
            const label = (btn.querySelector(".badge-text")?.textContent || btn.textContent).trim();
            const value = symbolMap[label];
            if (!value) return;

            const start = mathInput.selectionStart ?? mathInput.value.length;
            const end = mathInput.selectionEnd ?? mathInput.value.length;
            mathInput.setRangeText(value, start, end, "end");
            mathInput.focus();
        });
    });

    clearBtn?.addEventListener("click", () => {
        if (!mathInput) return;
        mathInput.value = "";
        mathInput.focus();
    });

    function handleCompute() {
        const cleaned = normalizeExpression(mathInput?.value || "");
        if (!cleaned) {
            alert("Please enter an integral expression.");
            mathInput?.focus();
            return;
        }

        sessionStorage.setItem("integralai_pending_expression", cleaned);
        sessionStorage.setItem("integralai_auto_solve", "true");

        const url = new URL("solution.html", window.location.href);
        url.searchParams.set("expr", cleaned);
        window.location.href = url.toString();
    }

    computeBtn?.addEventListener("click", handleCompute);

    mathInput?.addEventListener("keydown", (event) => {
        if (event.key === "Enter") {
            event.preventDefault();
            handleCompute();
        }
    });
});