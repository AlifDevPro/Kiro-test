// ========================
// iOS Scientific Calculator
// ========================

// State
let currentInput = '0';
let expression = '';
let previousResult = null;
let isNewInput = true;
let useRadians = true;
let isSecondFunction = false;
let memory = 0;
let hasMemory = false;
let openParens = 0;
let lastOperator = null;
let waitingForOperand = false;

// DOM Elements
const display = document.getElementById('display');
const expressionDisplay = document.getElementById('expression');
const degRadIndicator = document.getElementById('degRadIndicator');
const memoryIndicator = document.getElementById('memoryIndicator');
const btnClear = document.getElementById('btnClear');
const btnSecond = document.getElementById('btnSecond');
const btnDeg = document.getElementById('btnDeg');

// Scientific function button references for 2nd mode
const btnSin = document.getElementById('btnSin');
const btnCos = document.getElementById('btnCos');
const btnTan = document.getElementById('btnTan');
const btnLn = document.getElementById('btnLn');
const btnLg = document.getElementById('btnLg');
const btnSqrt = document.getElementById('btnSqrt');
const btnCube = document.getElementById('btnCube');
const btnXSquared = document.getElementById('btnXSquared');
const btnXCubed = document.getElementById('btnXCubed');
const btnExp = document.getElementById('btnExp');
const btnTenPow = document.getElementById('btnTenPow');
const btnXPowY = document.getElementById('btnXPowY');

// ========================
// Display Functions
// ========================

function updateDisplay() {
    let displayText = currentInput;
    
    // Format number for display
    if (!isNaN(parseFloat(displayText)) && isFinite(displayText)) {
        let num = parseFloat(displayText);
        
        // Handle very large or very small numbers
        if (Math.abs(num) > 1e15 || (Math.abs(num) < 1e-15 && num !== 0)) {
            displayText = num.toExponential(8);
        } else if (displayText.indexOf('.') === -1 && !displayText.includes('e')) {
            // Format integer with commas
            displayText = formatWithCommas(displayText);
        }
    }
    
    display.textContent = displayText;
    
    // Adjust font size for long numbers
    if (displayText.length > 9) {
        display.classList.add('small');
    } else {
        display.classList.remove('small');
    }
    
    // Update AC/C button
    btnClear.textContent = currentInput === '0' && expression === '' ? 'AC' : 'C';
}

function formatWithCommas(numStr) {
    const parts = numStr.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
    return parts.join('.');
}

function updateExpression() {
    let displayExpr = expression
        .replace(/\*/g, ' \u00D7 ')
        .replace(/\//g, ' \u00F7 ')
        .replace(/\+/g, ' + ')
        .replace(/\-/g, ' \u2212 ')
        .replace(/\^/g, ' ^ ');
    expressionDisplay.textContent = displayExpr;
}

// ========================
// Input Functions
// ========================

function inputDigit(digit) {
    if (isNewInput || currentInput === '0') {
        currentInput = digit;
        isNewInput = false;
    } else {
        if (currentInput.replace(/[^0-9]/g, '').length >= 15) return;
        currentInput += digit;
    }
    waitingForOperand = false;
    updateDisplay();
}

function inputDecimal() {
    if (isNewInput) {
        currentInput = '0.';
        isNewInput = false;
    } else if (currentInput.indexOf('.') === -1) {
        currentInput += '.';
    }
    waitingForOperand = false;
    updateDisplay();
}

function inputOperator(op) {
    if (expression !== '' && !waitingForOperand && !isNewInput) {
        calculate(true);
    }
    
    if (isNewInput && previousResult !== null) {
        expression = formatNumber(previousResult) + op;
    } else {
        expression = currentInput + op;
    }
    
    previousResult = parseFloat(currentInput);
    isNewInput = true;
    waitingForOperand = true;
    lastOperator = op;
    
    // Highlight active operator
    highlightOperator(op);
    
    updateExpression();
    updateDisplay();
}

function highlightOperator(op) {
    document.querySelectorAll('.btn.operator').forEach(btn => {
        btn.classList.remove('active');
    });
    
    const opMap = { '/': '\u00F7', '*': '\u00D7', '-': '\u2212', '+': '+' };
    document.querySelectorAll('.btn.operator').forEach(btn => {
        if (btn.textContent === opMap[op]) {
            btn.classList.add('active');
        }
    });
}

function clearOperatorHighlight() {
    document.querySelectorAll('.btn.operator').forEach(btn => {
        btn.classList.remove('active');
    });
}

function inputPercent() {
    let current = parseFloat(currentInput);
    if (previousResult !== null && lastOperator) {
        current = previousResult * (current / 100);
    } else {
        current = current / 100;
    }
    currentInput = formatNumber(current);
    updateDisplay();
}

function inputParen(paren) {
    if (paren === '(') {
        if (!isNewInput && currentInput !== '0') {
            expression += currentInput + '*';
        }
        expression += '(';
        openParens++;
        isNewInput = true;
        currentInput = '0';
    } else if (paren === ')' && openParens > 0) {
        if (!isNewInput) {
            expression += currentInput;
        }
        expression += ')';
        openParens--;
        isNewInput = true;
        
        // Try to evaluate the expression so far
        try {
            let evalExpr = expression.replace(/\^/g, '**');
            let result = Function('"use strict"; return (' + evalExpr + ')')();
            if (isFinite(result)) {
                currentInput = formatNumber(result);
            }
        } catch(e) {
            // Expression not complete yet
        }
    }
    updateExpression();
    updateDisplay();
}

function inputConstant(constant) {
    if (constant === 'pi') {
        currentInput = formatNumber(Math.PI);
    } else if (constant === 'e') {
        currentInput = formatNumber(Math.E);
    }
    isNewInput = false;
    waitingForOperand = false;
    updateDisplay();
}

// ========================
// Operations
// ========================

function calculate(intermediate) {
    clearOperatorHighlight();
    
    if (expression === '' && !intermediate) {
        return;
    }
    
    let expr = expression;
    
    if (!waitingForOperand && !isNewInput) {
        expr += currentInput;
    } else if (waitingForOperand) {
        // Remove trailing operator
        expr = expr.slice(0, -1);
    }
    
    // Handle parentheses - close any open ones
    for (let i = 0; i < openParens; i++) {
        expr += ')';
    }
    
    try {
        // Replace ^ with **
        let evalExpr = expr.replace(/\^/g, '**');
        
        let result = Function('"use strict"; return (' + evalExpr + ')')();
        
        if (!isFinite(result)) {
            currentInput = 'Error';
            expression = '';
            isNewInput = true;
            updateDisplay();
            updateExpression();
            return;
        }
        
        currentInput = formatNumber(result);
        previousResult = result;
        
        if (!intermediate) {
            expression = '';
            openParens = 0;
        }
        
        isNewInput = true;
        waitingForOperand = false;
        lastOperator = null;
        
    } catch (e) {
        currentInput = 'Error';
        expression = '';
        isNewInput = true;
    }
    
    updateDisplay();
    updateExpression();
}

function toggleSign() {
    if (currentInput === '0' || currentInput === 'Error') return;
    
    if (currentInput.charAt(0) === '-') {
        currentInput = currentInput.slice(1);
    } else {
        currentInput = '-' + currentInput;
    }
    updateDisplay();
}

function clearAll() {
    if (currentInput !== '0' || expression !== '') {
        // First press: Clear current (C behavior)
        if (btnClear.textContent === 'C') {
            currentInput = '0';
            isNewInput = true;
            btnClear.textContent = 'AC';
            updateDisplay();
            return;
        }
    }
    // AC - clear everything
    currentInput = '0';
    expression = '';
    previousResult = null;
    isNewInput = true;
    openParens = 0;
    lastOperator = null;
    waitingForOperand = false;
    clearOperatorHighlight();
    updateDisplay();
    updateExpression();
}

// ========================
// Scientific Functions
// ========================

function scientificFunc(func) {
    let current = parseFloat(currentInput);
    let result;
    
    switch(func) {
        // Trigonometric
        case 'sin':
            if (isSecondFunction) {
                result = useRadians ? Math.asin(current) : Math.asin(current) * (180 / Math.PI);
            } else {
                result = useRadians ? Math.sin(current) : Math.sin(current * Math.PI / 180);
            }
            break;
        case 'cos':
            if (isSecondFunction) {
                result = useRadians ? Math.acos(current) : Math.acos(current) * (180 / Math.PI);
            } else {
                result = useRadians ? Math.cos(current) : Math.cos(current * Math.PI / 180);
            }
            break;
        case 'tan':
            if (isSecondFunction) {
                result = useRadians ? Math.atan(current) : Math.atan(current) * (180 / Math.PI);
            } else {
                result = useRadians ? Math.tan(current) : Math.tan(current * Math.PI / 180);
            }
            break;
            
        // Hyperbolic (available in 2nd mode via different approach)
        case 'sinh':
            result = Math.sinh(current);
            break;
        case 'cosh':
            result = Math.cosh(current);
            break;
        case 'tanh':
            result = Math.tanh(current);
            break;
            
        // Logarithmic
        case 'log':
            if (isSecondFunction) {
                result = Math.pow(10, current);
            } else {
                result = Math.log10(current);
            }
            break;
        case 'ln':
            if (isSecondFunction) {
                result = Math.pow(Math.E, current);
            } else {
                result = Math.log(current);
            }
            break;
            
        // Roots and powers
        case 'sqrt':
            result = Math.sqrt(current);
            break;
        case 'cbrt':
            result = Math.cbrt(current);
            break;
        case 'square':
            result = current * current;
            break;
        case 'cube':
            result = current * current * current;
            break;
        case 'reciprocal':
            if (current === 0) {
                currentInput = 'Error';
                isNewInput = true;
                updateDisplay();
                return;
            }
            result = 1 / current;
            break;
            
        // Exponential
        case 'exp':
            result = Math.exp(current);
            break;
        case 'tenPow':
            result = Math.pow(10, current);
            break;
            
        // Factorial
        case 'factorial':
            if (current < 0 || current > 170 || current !== Math.floor(current)) {
                if (current < 0 || current > 170) {
                    currentInput = 'Error';
                    isNewInput = true;
                    updateDisplay();
                    return;
                }
                // Use gamma function for non-integers
                result = gamma(current + 1);
            } else {
                result = factorial(Math.floor(current));
            }
            break;
            
        // Random
        case 'rand':
            result = Math.random();
            break;
            
        default:
            return;
    }
    
    if (result === undefined || !isFinite(result)) {
        currentInput = 'Error';
    } else {
        currentInput = formatNumber(result);
    }
    
    isNewInput = true;
    previousResult = result;
    updateDisplay();
}

function factorial(n) {
    if (n <= 1) return 1;
    let result = 1;
    for (let i = 2; i <= n; i++) {
        result *= i;
    }
    return result;
}

// Stirling's approximation for gamma function (non-integer factorials)
function gamma(z) {
    if (z < 0.5) {
        return Math.PI / (Math.sin(Math.PI * z) * gamma(1 - z));
    }
    z -= 1;
    const g = 7;
    const c = [
        0.99999999999980993,
        676.5203681218851,
        -1259.1392167224028,
        771.32342877765313,
        -176.61502916214059,
        12.507343278686905,
        -0.13857109526572012,
        9.9843695780195716e-6,
        1.5056327351493116e-7
    ];
    
    let x = c[0];
    for (let i = 1; i < g + 2; i++) {
        x += c[i] / (z + i);
    }
    
    const t = z + g + 0.5;
    return Math.sqrt(2 * Math.PI) * Math.pow(t, z + 0.5) * Math.exp(-t) * x;
}

// ========================
// Mode Toggles
// ========================

function toggleSecond() {
    isSecondFunction = !isSecondFunction;
    btnSecond.classList.toggle('active', isSecondFunction);
    
    // Update button labels
    if (isSecondFunction) {
        btnSin.textContent = 'sin\u207B\u00B9';
        btnCos.textContent = 'cos\u207B\u00B9';
        btnTan.textContent = 'tan\u207B\u00B9';
        btnLn.textContent = 'e\u02E3';
        btnLg.textContent = '10\u02E3';
        btnXSquared.innerHTML = 'x<sup>3</sup>';
        btnSqrt.innerHTML = 'y&radic;x';
    } else {
        btnSin.textContent = 'sin';
        btnCos.textContent = 'cos';
        btnTan.textContent = 'tan';
        btnLn.textContent = 'ln';
        btnLg.textContent = 'log';
        btnXSquared.innerHTML = 'x<sup>2</sup>';
        btnSqrt.innerHTML = '&radic;x';
    }
}

function toggleDegRad() {
    useRadians = !useRadians;
    degRadIndicator.textContent = useRadians ? 'Rad' : 'Deg';
    btnDeg.textContent = useRadians ? 'Rad' : 'Deg';
}

// ========================
// Memory Functions
// ========================

function memoryClear() {
    memory = 0;
    hasMemory = false;
    memoryIndicator.classList.add('hidden');
}

function memoryRecall() {
    if (hasMemory) {
        currentInput = formatNumber(memory);
        isNewInput = false;
        updateDisplay();
    }
}

function memoryAdd() {
    memory += parseFloat(currentInput);
    hasMemory = true;
    memoryIndicator.classList.remove('hidden');
    isNewInput = true;
}

function memorySubtract() {
    memory -= parseFloat(currentInput);
    hasMemory = true;
    memoryIndicator.classList.remove('hidden');
    isNewInput = true;
}

function memoryStore() {
    memory = parseFloat(currentInput);
    hasMemory = true;
    memoryIndicator.classList.remove('hidden');
    isNewInput = true;
}

// ========================
// Utility Functions
// ========================

function formatNumber(num) {
    if (!isFinite(num)) return 'Error';
    
    // Handle very small numbers that are essentially zero
    if (Math.abs(num) < 1e-15) return '0';
    
    // For very large/small numbers, use exponential
    if (Math.abs(num) > 1e15 || (Math.abs(num) < 1e-10 && num !== 0)) {
        return num.toExponential(10).replace(/\.?0+e/, 'e');
    }
    
    // Round to avoid floating point issues
    let str = parseFloat(num.toPrecision(12)).toString();
    
    // Limit decimal places
    if (str.includes('.') && str.split('.')[1].length > 10) {
        str = parseFloat(num.toFixed(10)).toString();
    }
    
    return str;
}

// ========================
// Keyboard Support
// ========================

document.addEventListener('keydown', function(e) {
    e.preventDefault();
    
    const key = e.key;
    
    if (key >= '0' && key <= '9') {
        inputDigit(key);
    } else if (key === '.') {
        inputDecimal();
    } else if (key === '+') {
        inputOperator('+');
    } else if (key === '-') {
        inputOperator('-');
    } else if (key === '*') {
        inputOperator('*');
    } else if (key === '/') {
        inputOperator('/');
    } else if (key === '^') {
        inputOperator('^');
    } else if (key === 'Enter' || key === '=') {
        calculate();
    } else if (key === 'Escape' || key === 'c' || key === 'C') {
        clearAll();
    } else if (key === 'Backspace') {
        backspace();
    } else if (key === '%') {
        inputPercent();
    } else if (key === '(') {
        inputParen('(');
    } else if (key === ')') {
        inputParen(')');
    } else if (key === '!') {
        scientificFunc('factorial');
    }
});

function backspace() {
    if (isNewInput || currentInput === 'Error') {
        currentInput = '0';
        isNewInput = true;
    } else if (currentInput.length === 1 || (currentInput.length === 2 && currentInput.charAt(0) === '-')) {
        currentInput = '0';
        isNewInput = true;
    } else {
        currentInput = currentInput.slice(0, -1);
    }
    updateDisplay();
}

// ========================
// Initialize
// ========================

updateDisplay();
updateExpression();
