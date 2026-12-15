//  Variables
let display = document.getElementById("display");  // Calculator ka display element
let displayStr = "";  // User friendly text jo display pe show hota
let calcStr = "";     // Backend calculation string
let memory = 0;       // Memory store
let isRad = true;     // Angle mode: true = Rad, false = Deg
let history = [];     // Backspace ke liye purani states

// Degree mode ke functions
const degFns = {
    sinD: x => Math.sin(x * Math.PI / 180),
    cosD: x => Math.cos(x * Math.PI / 180),
    tanD: x => (((x % 180) + 180) % 180 === 90) ? NaN : Math.tan(x * Math.PI / 180)
};

//  Helpers
function saveState() {
    history.push({ d: displayStr, c: calcStr });
}

// 0.1+0.2 jaisi values ko saaf karta hai
function cleanNumber(n) {
    if (Math.abs(n) < 1e-14) return 0;
    if (!Number.isInteger(n)) return Number(n.toPrecision(12));
    return n;
}

// Expression ke aakhri number ka sign badalta hai
function flipLastNumber(str) {
    const m = str.match(/\d*\.?\d+$|\d+\.$/);
    if (!m) return null;
    const i = str.length - m[0].length;
    const prev = str[i - 1];

    if (prev === "-") {
        const unary = i < 2 || "+-*/^%(".includes(str[i - 2]);
        return str.slice(0, i - 1) + (unary ? "" : "+") + str.slice(i);
    }
    if (prev === "+") return str.slice(0, i - 1) + "-" + str.slice(i);
    return str.slice(0, i) + "-" + str.slice(i);
}

// Wrap karne wale functions (x², 1/x ...) ke liye check
function canWrap() {
    return calcStr !== "" && !calcStr.includes("ʸ√");
}

//  Update display
function updateDisplay() {
    display.textContent = displayStr || "0";
    display.scrollLeft = display.scrollWidth;

    // Animate
    display.style.animation = "none"; // Reset animation
    void display.offsetWidth;          // Trigger reflow
    display.style.animation = "fadeIn 0.3s ease"; // Apply again
}

function showError() {
    display.textContent = "Error";
    displayStr = "";
    calcStr = "";
    history = [];
}

//  Append value
function appendValue(val, calcVal = null) {
    if (calcVal === null) calcVal = val;

    // Decimal point: ek number mein sirf ek baar
    if (val === ".") {
        const tail = calcStr.match(/[\d.]*$/)[0];
        if (tail.includes(".")) return;
        saveState();
        if (tail === "") {
            displayStr += "0";
            calcStr += "0";
        }
        displayStr += ".";
        calcStr += ".";
        updateDisplay();
        return;
    }

    // Agar user sabse pehle operator enter kare (+,*,/,% ^)
    if (["+", "*", "/", "%", "^"].includes(val) && calcStr.length === 0) {
        saveState();
        displayStr = "0" + val;
        calcStr = "0" + calcVal;
        updateDisplay();
        return;
    }

    // Prevent double operators (% ke baad operator allowed hai, jaise 8%+5)
    if (["+", "-", "*", "/", "%", "^"].includes(val) &&
        ["+", "-", "*", "/", "^"].includes(calcStr.slice(-1))) {
        return;
    }

    saveState();
    displayStr += val;
    calcStr += calcVal;
    updateDisplay();
}

//  Clear & Backspace
function clearDisplay() {
    displayStr = "";
    calcStr = "";
    history = [];
    updateDisplay();
}

function backspace() {
    if (history.length > 0) {
        const prev = history.pop();
        displayStr = prev.d;
        calcStr = prev.c;
    } else if (displayStr === calcStr) {
        displayStr = displayStr.slice(0, -1);
        calcStr = calcStr.slice(0, -1);
    } else {
        displayStr = "";
        calcStr = "";
    }
    updateDisplay();
}

//  Toggle Sign (+/-)
function toggleSign() {
    const newDisplay = flipLastNumber(displayStr);
    const newCalc = flipLastNumber(calcStr);
    if (newDisplay === null || newCalc === null) return;
    saveState();
    displayStr = newDisplay;
    calcStr = newCalc;
    updateDisplay();
}

//  Expression evaluate karna
function evaluateExpression(expr) {
    let result;

    if (expr.includes("ʸ√")) {
        // y-root:  y ʸ√ x
        const parts = expr.split("ʸ√");
        if (parts.length !== 2) throw new Error("Invalid");
        const y = evaluateExpression(parts[0]);
        const x = evaluateExpression(parts[1]);
        if (y === 0) throw new Error("Invalid");
        if (x < 0 && Number.isInteger(y) && y % 2 !== 0) {
            result = -Math.pow(-x, 1 / y);
        } else {
            result = Math.pow(x, 1 / y);
        }
    } else {
        // Power operator (keyboard ^)
        expr = expr.replace(/\^/g, "**");

        // Percentage: 8% -> (8/100)
        expr = expr.replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
        expr = expr.replace(/\)%/g, ")/100");

        // Factorial
        expr = expr.replace(/(\d+(?:\.\d+)?)!/g, (match, num) => {
            const n = parseFloat(num);
            if (!Number.isInteger(n) || n > 170) throw new Error("Invalid");
            let fact = 1;
            for (let i = 2; i <= n; i++) fact *= i;
            return fact.toString();
        });

        // Handle EE (scientific notation)
        expr = expr.replace(/EE/g, "*10**");

        // Jo brackets band nahi huye unhe khud band karo
        const open = (expr.match(/\(/g) || []).length;
        const close = (expr.match(/\)/g) || []).length;
        if (open > close) expr += ")".repeat(open - close);

        // Evaluate using Function constructor
        result = Function("sinD", "cosD", "tanD",
            `"use strict"; return (${expr})`)(degFns.sinD, degFns.cosD, degFns.tanD);
    }

    if (typeof result !== "number" || !isFinite(result)) throw new Error("Invalid");
    return result;
}

function calculate() {
    if (calcStr === "") return;
    try {
        const result = cleanNumber(evaluateExpression(calcStr));
        displayStr = result.toString();
        calcStr = result.toString();
        history = [];
        updateDisplay();
    } catch (e) {
        showError();
    }
}

// Memory Functions
function currentValue() {
    if (calcStr === "") return 0;
    try {
        return evaluateExpression(calcStr);
    } catch (e) {
        return 0;
    }
}

function memoryClear() {
    memory = 0;
}

function memoryRecall() {
    const m = memory.toString();
    appendValue(m, m);
}

function memoryAdd() {
    memory = cleanNumber(memory + currentValue());
}

function memorySubtract() {
    memory = cleanNumber(memory - currentValue());
}

// Scientific Functions
function sin() {
    appendValue("sin(", isRad ? "Math.sin(" : "sinD(");
}

function cos() {
    appendValue("cos(", isRad ? "Math.cos(" : "cosD(");
}

function tan() {
    appendValue("tan(", isRad ? "Math.tan(" : "tanD(");
}

function ln() {
    appendValue("ln(", "Math.log(");
}

function log10() {
    appendValue("log₁₀(", "Math.log10(");
}

function sqrt() {
    appendValue("√(", "Math.sqrt(");
}

function cbrt() {
    appendValue("∛(", "Math.cbrt(");
}

function sinh() {
    appendValue("sinh(", "Math.sinh(");
}

function cosh() {
    appendValue("cosh(", "Math.cosh(");
}

function tanh() {
    appendValue("tanh(", "Math.tanh(");
}

function pi() {
    appendValue("π", "Math.PI");
}

function square() {
    if (!canWrap()) return;
    saveState();
    calcStr = `Math.pow(${calcStr},2)`;
    displayStr = `(${displayStr})²`;
    updateDisplay();
}

function cube() {
    if (!canWrap()) return;
    saveState();
    calcStr = `Math.pow(${calcStr},3)`;
    displayStr = `(${displayStr})³`;
    updateDisplay();
}

function powerY() {
    appendValue("^", "**");
}

function expX() {
    if (!canWrap()) return;
    saveState();
    calcStr = `Math.exp(${calcStr})`;
    displayStr = `e^(${displayStr})`;
    updateDisplay();
}

function tenPowerX() {
    if (!canWrap()) return;
    saveState();
    calcStr = `Math.pow(10,${calcStr})`;
    displayStr = `10^(${displayStr})`;
    updateDisplay();
}

function inverse() {
    if (!canWrap()) return;
    saveState();
    calcStr = `(1/(${calcStr}))`;
    displayStr = `1/(${displayStr})`;
    updateDisplay();
}

function rootY() {
    if (calcStr === "" || calcStr.includes("ʸ√")) return;
    appendValue("√", "ʸ√");
}

function factorial() {
    if (calcStr === "") return;
    appendValue("!", "!");
}

function eValue() {
    appendValue("e", "Math.E");
}

function EE() {
    if (calcStr === "") return;
    appendValue("EE", "*10**");
}

function rand() {
    saveState();
    const r = cleanNumber(Math.random());
    displayStr = r.toString();
    calcStr = r.toString();
    updateDisplay();
}

// Angle Toggle
function toggleDegRad() {
    isRad = !isRad;
    document.getElementById("angleMode").textContent = isRad ? "Rad" : "Deg";
}

//  Toggle Scientific Functions
function toggleScientific() {
    const scientificSection = document.getElementById("scientificSection");
    const toggleBtn = document.getElementById("toggleScientificBtn");

    scientificSection.classList.toggle("visible");

    if (scientificSection.classList.contains("visible")) {
        toggleBtn.textContent = "Scientific Functions ▲";
    } else {
        toggleBtn.textContent = "Scientific Functions ▼";
    }
}

//  Keyboard Support
document.addEventListener("keydown", function (event) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const key = event.key;

    if (/^\d$/.test(key)) {                                   // Numbers
        event.preventDefault();
        appendValue(key);
    } else if (["+", "-", "*", "/", "%", "^", "(", ")"].includes(key)) { // Operators
        event.preventDefault();
        appendValue(key);
    } else if (key === ".") {
        event.preventDefault();
        appendValue(".");
    } else if (key === "Enter" || key === "=") {
        event.preventDefault();
        calculate();
    } else if (key === "Backspace") {
        backspace();
    } else if (key === "Escape") {
        clearDisplay();
    }
});

document.querySelectorAll(".scientific button, .standard button").forEach(button => {
    button.addEventListener("click", () => {
        let val = button.getAttribute("data-value") || button.textContent;

        switch (val) {
            case "C": clearDisplay(); break;
            case "=": calculate(); break;
            case "⌫": backspace(); break;
            case "+/-": case "+/−": toggleSign(); break;
            case "Rad/Deg": toggleDegRad(); break;

            // Memory
            case "mc": memoryClear(); break;
            case "m+": memoryAdd(); break;
            case "m-": memorySubtract(); break;
            case "mr": memoryRecall(); break;

            case "sin": sin(); break;
            case "cos": cos(); break;
            case "tan": tan(); break;
            case "ln": ln(); break;
            case "log₁₀": log10(); break;
            case "√x": sqrt(); break;
            case "∛x": cbrt(); break;
            case "x²": square(); break;
            case "x³": cube(); break;
            case "xʸ": powerY(); break;
            case "eˣ": expX(); break;
            case "10ˣ": tenPowerX(); break;
            case "1/x": inverse(); break;
            case "ʸ√x": rootY(); break;
            case "x!": factorial(); break;
            case "e": eValue(); break;
            case "EE": EE(); break;
            case "Rand": rand(); break;
            case "sinh": sinh(); break;
            case "cosh": cosh(); break;
            case "tanh": tanh(); break;
            case "π": pi(); break;

            default: appendValue(val); break;
        }
    });
});

//  Toggle Scientific Button Event
document.getElementById("toggleScientificBtn").addEventListener("click", toggleScientific);

//  Rotate Scientific Panel
const rotateBtn = document.getElementById("rotateBtn");
const calculator = document.querySelector(".calculator");
rotateBtn.addEventListener("click", () => {
    if (calculator.classList.contains("portrait")) {
        calculator.classList.remove("portrait");
        calculator.classList.add("landscape");
    } else {
        calculator.classList.remove("landscape");
        calculator.classList.add("portrait");
    }

    // In landscape mode, scientific functions are always visible
    if (calculator.classList.contains("landscape")) {
        document.getElementById("scientificSection").classList.add("visible");
    } else {
        document.getElementById("scientificSection").classList.remove("visible");
        document.getElementById("toggleScientificBtn").textContent = "Scientific Functions ▼";
    }
});

//  Default Portrait
window.addEventListener("load", () => {
    calculator.classList.add("portrait");
    calculator.classList.remove("landscape");
    document.getElementById("scientificSection").classList.remove("visible");
    document.getElementById("toggleScientificBtn").textContent = "Scientific Functions ▼";
});
