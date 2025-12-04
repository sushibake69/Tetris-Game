const COLS = 10;
const ROWS = 20;
const BLOCK_SIZE = 30;

const TETROMINO_SHAPES = [
    { shape: [[1, 1, 1, 1]], color: '#FF0000' },                    // I
    { shape: [[1, 1], [1, 1]], color: '#00FF00' },                  // O
    { shape: [[0, 1, 0], [1, 1, 1]], color: '#0000FF' },            // T
    { shape: [[1, 0, 0], [1, 1, 1]], color: '#FFFF00' },            // L
    { shape: [[0, 0, 1], [1, 1, 1]], color: '#FF00FF' },            // J
    { shape: [[0, 1, 1], [1, 1, 0]], color: '#00FFFF' },            // S
    { shape: [[1, 1, 0], [0, 1, 1]], color: '#FFA500' }             // Z
];

let board = [];
let currentPiece = null;
let nextPiece = null;
let holdPiece = null;
let canHold = true;
let score = 0;
let gameRunning = true;
let gamePaused = false;
let dropSpeed = 600; // ms - initial speed
let baseDropSpeed = 600; // ms - starting speed
let lastDropTime = 0;

// Input tracking for smooth movement
const keysPressed = {};
let lastMoveTime = 0;
let moveDelay = 100; // ms between movements

// Difficulty progression
let lastScoreCheck = 0;
const scoreThreshold = 1000; // Increase speed every 1000 points
const speedIncrement = 50; // Decrease drop speed by 50ms per level
const minDropSpeed = 150; // Minimum drop speed (max difficulty)// Animation tracking
let animatingCells = new Set();
let clearingLines = new Set();

// Sound effects
let stackSound = null;
let lineClearSound = null;

// Create sound effects using Web Audio API
function createSounds() {
    const audioContext = new (window.AudioContext || window.webkitAudioContext)();
    
    // Stack sound - short beep
    stackSound = () => {
        const now = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.frequency.setValueAtTime(400, now);
        osc.frequency.exponentialRampToValueAtTime(300, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.1);
        
        osc.start(now);
        osc.stop(now + 0.1);
    };
    
    // Line clear sound - ascending tone
    lineClearSound = () => {
        const now = audioContext.currentTime;
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.frequency.setValueAtTime(600, now);
        osc.frequency.exponentialRampToValueAtTime(1000, now + 0.2);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.exponentialRampToValueAtTime(0.01, now + 0.2);
        
        osc.start(now);
        osc.stop(now + 0.2);
    };
}

class Tetromino {
    constructor(shapeIndex = null) {
        if (shapeIndex === null) {
            shapeIndex = Math.floor(Math.random() * TETROMINO_SHAPES.length);
        }
        const tetromino = TETROMINO_SHAPES[shapeIndex];
        this.shape = tetromino.shape.map(row => [...row]);
        this.color = tetromino.color;
        this.x = Math.floor(COLS / 2) - Math.floor(this.shape[0].length / 2);
        this.y = 0;
    }

    rotate() {
        const rotated = [];
        for (let i = 0; i < this.shape[0].length; i++) {
            const newRow = [];
            for (let j = this.shape.length - 1; j >= 0; j--) {
                newRow.push(this.shape[j][i]);
            }
            rotated.push(newRow);
        }
        this.shape = rotated;
    }

    getGhost() {
        let ghostY = this.y;
        while (canMoveTo(this.x, ghostY + 1, this.shape)) {
            ghostY++;
        }
        return ghostY;
    }
}

function updateDifficulty() {
    // Increase difficulty based on score
    const currentLevel = Math.floor(score / scoreThreshold);
    const newDropSpeed = Math.max(baseDropSpeed - (currentLevel * speedIncrement), minDropSpeed);
    
    if (newDropSpeed !== dropSpeed) {
        dropSpeed = newDropSpeed;
    }
}

function initBoard() {
    board = Array(ROWS).fill(null).map(() => Array(COLS).fill(0));
}

function canMoveTo(x, y, shape) {
    for (let row = 0; row < shape.length; row++) {
        for (let col = 0; col < shape[row].length; col++) {
            if (shape[row][col]) {
                const newX = x + col;
                const newY = y + row;
                if (newX < 0 || newX >= COLS || newY >= ROWS) {
                    return false;
                }
                if (newY >= 0 && board[newY][newX] !== 0) {
                    return false;
                }
            }
        }
    }
    return true;
}

function placePiece() {
    const stackedPositions = [];
    for (let row = 0; row < currentPiece.shape.length; row++) {
        for (let col = 0; col < currentPiece.shape[row].length; col++) {
            if (currentPiece.shape[row][col]) {
                const x = currentPiece.x + col;
                const y = currentPiece.y + row;
                if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
                    board[y][x] = currentPiece.color;
                    stackedPositions.push({ x, y });
                }
            }
        }
    }
    
    // Play stack sound
    if (stackSound) stackSound();
    
    // Mark cells for stacking animation
    stackedPositions.forEach(pos => {
        if (!animatingCells) animatingCells = new Set();
        animatingCells.add(`${pos.y}-${pos.x}`);
    });
    
    checkLines();
    currentPiece = nextPiece;
    nextPiece = new Tetromino();
    canHold = true;
    if (!canMoveTo(currentPiece.x, currentPiece.y, currentPiece.shape)) {
        endGame();
    }
}

function checkLines() {
    let linesCleared = 0;
    for (let row = ROWS - 1; row >= 0; row--) {
        if (board[row].every(cell => cell !== 0)) {
            // Mark cells for line clear animation
            for (let col = 0; col < COLS; col++) {
                clearingLines.add(`${row}-${col}`);
            }
            board.splice(row, 1);
            board.unshift(Array(COLS).fill(0));
            score += 100;
            linesCleared++;
            row++;
        }
    }
    
    // Play line clear sound if lines were cleared
    if (linesCleared > 0 && lineClearSound) {
        lineClearSound();
    }
}

function endGame() {
    gameRunning = false;
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOver').style.display = 'block';
}

function draw() {
    const gameBoard = document.getElementById('gameBoard');
    gameBoard.innerHTML = '';

    for (let row = 0; row < ROWS; row++) {
        for (let col = 0; col < COLS; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            const cellId = `${row}-${col}`;
            
            if (board[row][col] !== 0) {
                cell.classList.add('filled');
                cell.style.backgroundColor = board[row][col];
                
                // Apply animations
                if (clearingLines.has(cellId)) {
                    cell.classList.add('line-clear-animation');
                } else if (animatingCells.has(cellId)) {
                    cell.classList.add('stack-animation');
                }
            }
            gameBoard.appendChild(cell);
        }
    }
    
    // Clear animation tracking after a delay
    setTimeout(() => {
        animatingCells.clear();
        clearingLines.clear();
    }, 400);

    if (currentPiece) {
        // Draw ghost piece
        const ghostY = currentPiece.getGhost();
        for (let row = 0; row < currentPiece.shape.length; row++) {
            for (let col = 0; col < currentPiece.shape[row].length; col++) {
                if (currentPiece.shape[row][col]) {
                    const x = currentPiece.x + col;
                    const y = ghostY + row;
                    if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
                        const cellIndex = y * COLS + x;
                        const cells = gameBoard.querySelectorAll('.cell');
                        if (!cells[cellIndex].classList.contains('filled')) {
                            cells[cellIndex].style.opacity = '0.3';
                        }
                    }
                }
            }
        }

        // Draw current piece
        for (let row = 0; row < currentPiece.shape.length; row++) {
            for (let col = 0; col < currentPiece.shape[row].length; col++) {
                if (currentPiece.shape[row][col]) {
                    const x = currentPiece.x + col;
                    const y = currentPiece.y + row;
                    if (y >= 0 && y < ROWS && x >= 0 && x < COLS) {
                        const cellIndex = y * COLS + x;
                        const cells = gameBoard.querySelectorAll('.cell');
                        cells[cellIndex].classList.add('active');
                        cells[cellIndex].style.backgroundColor = currentPiece.color;
                    }
                }
            }
        }
    }

    document.getElementById('score').textContent = score;
    drawHoldPiece();
    drawNextPiece();
}

function drawHoldPiece() {
    const holdPreview = document.getElementById('holdPreview');
    holdPreview.innerHTML = '';
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            if (holdPiece && row < holdPiece.shape.length && col < holdPiece.shape[row].length && holdPiece.shape[row][col]) {
                cell.classList.add('filled');
                cell.style.backgroundColor = holdPiece.color;
            }
            holdPreview.appendChild(cell);
        }
    }
}

function drawNextPiece() {
    const nextPreview = document.getElementById('nextPreview');
    nextPreview.innerHTML = '';
    for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
            const cell = document.createElement('div');
            cell.className = 'cell';
            if (row < nextPiece.shape.length && col < nextPiece.shape[row].length && nextPiece.shape[row][col]) {
                cell.classList.add('filled');
                cell.style.backgroundColor = nextPiece.color;
            }
            nextPreview.appendChild(cell);
        }
    }
}

function update(timestamp) {
    if (!gameRunning || gamePaused) {
        requestAnimationFrame(update);
        return;
    }

    const now = Date.now();
    
    // Update difficulty based on score
    updateDifficulty();
    
    // Handle continuous movement input
    if (now - lastMoveTime > moveDelay) {
        if (keysPressed['ArrowLeft']) {
            if (canMoveTo(currentPiece.x - 1, currentPiece.y, currentPiece.shape)) {
                currentPiece.x--;
                lastMoveTime = now;
            }
        }
        if (keysPressed['ArrowRight']) {
            if (canMoveTo(currentPiece.x + 1, currentPiece.y, currentPiece.shape)) {
                currentPiece.x++;
                lastMoveTime = now;
            }
        }
        if (keysPressed['ArrowDown']) {
            if (canMoveTo(currentPiece.x, currentPiece.y + 1, currentPiece.shape)) {
                currentPiece.y++;
                score += 1;
                lastMoveTime = now;
            }
        }
    }
    
    // Handle auto-drop
    if (now - lastDropTime > dropSpeed) {
        if (canMoveTo(currentPiece.x, currentPiece.y + 1, currentPiece.shape)) {
            currentPiece.y++;
        } else {
            placePiece();
        }
        lastDropTime = now;
    }

    draw();
    requestAnimationFrame(update);
}

function handleKeyDown(e) {
    if (!gameRunning) return;

    // Track key presses for smooth movement
    keysPressed[e.key] = true;

    switch (e.key.toLowerCase()) {
        case 'arrowleft':
            if (canMoveTo(currentPiece.x - 1, currentPiece.y, currentPiece.shape)) {
                currentPiece.x--;
                lastMoveTime = Date.now();
            }
            break;
        case 'arrowright':
            if (canMoveTo(currentPiece.x + 1, currentPiece.y, currentPiece.shape)) {
                currentPiece.x++;
                lastMoveTime = Date.now();
            }
            break;
        case 'arrowup':
            const oldShape = currentPiece.shape.map(row => [...row]);
            currentPiece.rotate();
            if (!canMoveTo(currentPiece.x, currentPiece.y, currentPiece.shape)) {
                currentPiece.shape = oldShape;
            }
            break;
        case ' ':
            while (canMoveTo(currentPiece.x, currentPiece.y + 1, currentPiece.shape)) {
                currentPiece.y++;
                score += 2;
            }
            placePiece();
            break;
        case 'h':
            if (canHold) {
                const temp = currentPiece;
                if (holdPiece) {
                    currentPiece = new Tetromino();
                    currentPiece.shape = holdPiece.shape.map(row => [...row]);
                    currentPiece.color = holdPiece.color;
                    currentPiece.x = Math.floor(COLS / 2) - Math.floor(currentPiece.shape[0].length / 2);
                    currentPiece.y = 0;
                } else {
                    currentPiece = nextPiece;
                    nextPiece = new Tetromino();
                }
                holdPiece = temp;
                canHold = false;
            }
            break;
        case 'p':
            gamePaused = !gamePaused;
            document.getElementById('pauseBtn').textContent = gamePaused ? 'Resume' : 'Pause';
            break;
    }
    e.preventDefault();
}

function handleKeyUp(e) {
    keysPressed[e.key] = false;
}

function startNewGame() {
    // Initialize sounds on first game start
    if (!stackSound) {
        createSounds();
    }
    
    initBoard();
    score = 0;
    dropSpeed = baseDropSpeed; // Reset to starting speed
    gameRunning = true;
    gamePaused = false;
    holdPiece = null;
    canHold = true;
    document.getElementById('gameOver').style.display = 'none';
    document.getElementById('pauseBtn').textContent = 'Pause';
    currentPiece = new Tetromino();
    nextPiece = new Tetromino();
    lastDropTime = Date.now();
    requestAnimationFrame(update);
}

document.getElementById('pauseBtn').addEventListener('click', () => {
    if (gameRunning) {
        gamePaused = !gamePaused;
        document.getElementById('pauseBtn').textContent = gamePaused ? 'Resume' : 'Pause';
    }
});

document.getElementById('resetBtn').addEventListener('click', startNewGame);
document.addEventListener('keydown', handleKeyDown);
document.addEventListener('keyup', handleKeyUp);

startNewGame();
