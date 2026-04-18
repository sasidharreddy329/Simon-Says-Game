const levelEl = document.getElementById('level');
const highScoreEl = document.getElementById('high-score');
const messageEl = document.getElementById('message');
const startBtn = document.getElementById('start-btn');
const pads = Array.from(document.querySelectorAll('.pad'));
const gameBoard = document.getElementById('game-board');
const boardShell = document.querySelector('.board-shell');

const colors = ['red', 'blue', 'green', 'yellow'];
const toneMap = {
    red: 260,
    blue: 392,
    green: 330,
    yellow: 523
};

let sequence = [];
let playerSequence = [];
let level = 0;
let highScore = 0;
let acceptingInput = false;
let isGameActive = false;

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

function init() {
    const stored = Number(localStorage.getItem('simonHighScore'));
    highScore = Number.isFinite(stored) ? stored : 0;
    highScoreEl.textContent = highScore;
    setMessage('Press any key or tap START to begin');
}

function setMessage(text) {
    messageEl.textContent = text;
}

function updateHUD() {
    levelEl.textContent = level > 0 ? level : '--';
    highScoreEl.textContent = highScore;
}

function saveHighScore() {
    if (level > highScore) {
        highScore = level;
        localStorage.setItem('simonHighScore', highScore);
        highScoreEl.textContent = highScore;
    }
}

function startGame() {
    audioCtx.resume();
    sequence = [];
    playerSequence = [];
    level = 0;
    isGameActive = true;
    acceptingInput = false;
    startBtn.textContent = 'RESTART';
    gameBoard.classList.remove('shake');
    nextRound();
}

function nextRound() {
    level += 1;
    playerSequence = [];
    updateHUD();
    setMessage('Watch closely...');
    sequence.push(colors[Math.floor(Math.random() * colors.length)]);
    playSequence();
}

function playSequence() {
    acceptingInput = false;
    gameBoard.classList.remove('shake');

    sequence.forEach((color, index) => {
        setTimeout(() => {
            flashPad(color);
        }, 700 * index + 500);
    });

    setTimeout(() => {
        acceptingInput = true;
        setMessage('Your turn — repeat the pattern');
    }, sequence.length * 700 + 500);
}

function flashPad(color) {
    const pad = document.querySelector(`.pad-${color}`);
    if (!pad) return;
    pad.classList.add('active');
    playTone(color);
    setTimeout(() => pad.classList.remove('active'), 260);
}

function playTone(color) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = toneMap[color] || 220;
    osc.type = 'sine';
    gain.gain.setValueAtTime(0.18, audioCtx.currentTime);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    setTimeout(() => {
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.2);
        osc.stop(audioCtx.currentTime + 0.22);
    }, 0);
}

function playErrorTone() {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = 110;
    osc.type = 'triangle';
    gain.gain.setValueAtTime(0.22, audioCtx.currentTime);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    setTimeout(() => {
        gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.25);
        osc.stop(audioCtx.currentTime + 0.28);
    }, 0);
}

function handlePadClick(e) {
    if (!acceptingInput || !isGameActive) return;
    const color = e.currentTarget.dataset.color;
    if (!color) return;

    activatePad(color);
    playerSequence.push(color);

    const expectedColor = sequence[playerSequence.length - 1];
    if (color !== expectedColor) {
        return gameOver();
    }

    if (playerSequence.length === sequence.length) {
        saveHighScore();
        acceptingInput = false;
        setMessage('Nice! Next level loading...');
        setTimeout(nextRound, 900);
    }
}

function activatePad(color) {
    const pad = document.querySelector(`.pad-${color}`);
    if (!pad) return;
    pad.classList.add('active');
    playTone(color);

    setTimeout(() => {
        pad.classList.remove('active');
    }, 200);
}

function gameOver() {
    isGameActive = false;
    acceptingInput = false;
    gameBoard.classList.add('shake');
    playErrorTone();
    setMessage('Wrong move. Press START to try again.');
    saveHighScore();
}

function handleStartRequest() {
    if (!isGameActive) {
        startGame();
    } else {
        startGame();
    }
}

function createRipple(event) {
    const button = event.currentTarget;
    const circle = document.createElement('span');
    const diameter = Math.max(button.clientWidth, button.clientHeight);
    const radius = diameter / 2;
    circle.style.width = circle.style.height = `${diameter}px`;
    circle.style.left = `${event.clientX - button.getBoundingClientRect().left - radius}px`;
    circle.style.top = `${event.clientY - button.getBoundingClientRect().top - radius}px`;
    circle.className = 'ripple';
    button.appendChild(circle);
    setTimeout(() => circle.remove(), 600);
}

function tiltBoard(event) {
    const rect = boardShell.getBoundingClientRect();
    const xPos = (event.clientX - rect.left) / rect.width - 0.5;
    const yPos = (event.clientY - rect.top) / rect.height - 0.5;
    const rotateX = yPos * 9;
    const rotateY = xPos * -9;
    gameBoard.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
}

function resetTilt() {
    gameBoard.style.transform = 'rotateX(0deg) rotateY(0deg)';
}

pads.forEach(pad => {
    pad.addEventListener('click', handlePadClick);
    pad.addEventListener('click', createRipple);
});

startBtn.addEventListener('click', handleStartRequest);
window.addEventListener('keydown', () => {
    if (!isGameActive) {
        handleStartRequest();
    }
});

boardShell.addEventListener('mousemove', tiltBoard);
boardShell.addEventListener('mouseleave', resetTilt);

init();

