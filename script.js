//  Variables 
let display = document.getElementById("display");  // Calculator ka display element
let displayStr = "";  // User friendly text jo display pe show hota
let calcStr = "";     // Backend calculation string
let memory = 0;       // Memory store
let isRad = true;     // Angle mode: true = Rad, false = Deg

//  Update display 
function updateDisplay() {
    display.textContent = displayStr || "0";
    display.scrollLeft = display.scrollWidth;
    
    // Animate
    display.style.animation = "none"; // Reset animation
    void display.offsetWidth;          // Trigger reflow
    display.style.animation = "fadeIn 0.3s ease"; // Apply again
}


//  Append value 
function appendValue(val, calcVal = null) {
    // Agar user sabse pehle operator enter kare (+,*,/,% ^)
    if (["+", "*", "/", "%", "^"].includes(val) && calcStr.length === 0) {
        displayStr = "0" + val;
        calcStr = "0" + (calcVal || val);
        updateDisplay();
        return;
    }

    // Prevent double operators
    if (["+", "-", "*", "/", "%", "^"].includes(val) &&
        ["+", "-", "*", "/", "%", "^"].includes(calcStr.slice(-1))) {
        return;
    }

    displayStr += val;
    if (calcVal === null) calcVal = val;
    calcStr += calcVal;
    updateDisplay();
}

//  Clear & Backspace 
function clearDisplay() {
    displayStr = "";
    calcStr = "";
    updateDisplay();
}

function backspace() {
    displayStr = displayStr.slice(0, -1);
    calcStr = calcStr.slice(0, -1);
    updateDisplay();
}

//  Toggle Sign (+/-) 
function toggleSign() {
    if (displayStr.startsWith("-")) {
        displayStr = displayStr.slice(1);
        calcStr = calcStr.slice(1);
    } else {
        displayStr = "-" + displayStr;
        calcStr = "-" + calcStr;
    }
    updateDisplay();
}

//  
function calculate() {
    try {
        let expression = calcStr;

        // Handle y-root ʸ√
        if (expression.includes("ʸ√")) {
            let parts = expression.split("ʸ√");
            let y = parseFloat(parts[0]);
            let x = parseFloat(parts[1]);
            if (isNaN(x) || isNaN(y)) throw "Error";
            let result = Math.pow(x, 1 / y);
            displayStr = result.toString();
            calcStr = result.toString();
            updateDisplay();
            return;
        }

        // Replace scientific functions with Math equivalents
        expression = expression
            .replace(/ln\(/g, "Math.log(")
            .replace(/log₁₀\(/g, "Math.log10(")
            .replace(/√\(/g, "Math.sqrt(")
            .replace(/∛\(/g, "Math.cbrt(")
            .replace(/\^/g, "**"); // Power operator

        // Factorial
        if (expression.includes("!")) {
            expression = expression.replace(/(\d+)!/g, (match, n) => {
                n = parseInt(n);
                if (n < 0) throw "Error";
                let fact = 1;
                for (let i = 1; i <= n; i++) fact *= i;
                return fact.toString();
            });
        }

        // Handle EE (scientific notation)
        expression = expression.replace(/EE/g, "*10**");

        // Evaluate safely using Function constructor
        let result = Function(`"use strict"; return (${expression})`)();
        displayStr = result.toString();
        calcStr = result.toString();
        updateDisplay();

    } catch {
        display.textContent = "Error";
        displayStr = "";
        calcStr = "";
    }
}

// Memory Functions
function memoryClear() {
    memory = 0;
}

function memoryRecall() {
    appendValue(memory.toString(), memory.toString());
}

function memoryAdd() {
    memory += parseFloat(calcStr) || 0;
}

function memorySubtract() {
    memory -= parseFloat(calcStr) || 0;
}

// Scientific Functions
function sin() {
    appendValue("sin(", isRad ? "Math.sin(" : "Math.sin(Math.PI/180*");
}

function cos() {
    appendValue("cos(", isRad ? "Math.cos(" : "Math.cos(Math.PI/180*");
}

function tan() {
    appendValue("tan(", isRad ? "Math.tan(" : "Math.tan(Math.PI/180*");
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
    calcStr = `Math.pow(${calcStr || 0},2)`;
    displayStr = `(${displayStr || 0})²`;
    updateDisplay();
}

function cube() {
    calcStr = `Math.pow(${calcStr || 0},3)`;
    displayStr = `(${displayStr || 0})³`;
    updateDisplay();
}

function powerY() {
    appendValue("^", "**");
}

function expX() {
    calcStr = `Math.exp(${calcStr || 0})`;
    displayStr = `e^(${displayStr || 0})`;
    updateDisplay();
}

function tenPowerX() {
    calcStr = `Math.pow(10,${calcStr || 0})`;
    displayStr = `10^(${displayStr || 0})`;
    updateDisplay();
}

function inverse() {
    calcStr = `(1/(${calcStr || 1}))`;
    displayStr = `1/(${displayStr || 0})`;
    updateDisplay();
}

function rootY() {
    appendValue("√", "ʸ√");
}

function factorial() {
    appendValue("!", "!");
}

function eValue() {
    appendValue("e", "Math.E");
}

function EE() {
    appendValue("EE", "*10**");
}

function rand() {
    let r = Math.random();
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
    let key = event.key;
    if (!isNaN(key)) appendValue(key);                  // Numbers
    if (["+", "-", "*", "/", "%", "^"].includes(key)) appendValue(key); // Operators
    if (key === ".") appendValue(".");
    if (key === "Enter" || key === "=") { event.preventDefault(); calculate(); }
    if (key === "Backspace") backspace();
    if (key === "Escape") clearDisplay();
});

document.querySelectorAll(".scientific button, .standard button").forEach(button => {
    button.addEventListener("click", () => {
        let val = button.getAttribute("data-value") || button.textContent;

        switch (val) {
            case "C": clearDisplay(); break;
            case "=": calculate(); break;
            case "⌫": backspace(); break;
            case "+/−": toggleSign(); break;
            case "Rad": case "Deg": toggleDegRad(); break;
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