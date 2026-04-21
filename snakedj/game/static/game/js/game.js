/* =============================================
   NEON SNAKE - Game Logic (PROFESSIONAL EDITION)
   ============================================= */

// === SOUND SYSTEM ===
const sounds = {
    eat: new Audio('/static/sounds/eat.wav'),
    gameover: new Audio('/static/sounds/gameover.wav'),
    click: new Audio('/static/sounds/click.wav'),
    background: null
};

let soundSettings = {
    enabled: true,
    volumes: { click: 0.3, eat: 0.4, gameover: 0.5, background: 0.2 }
};

function loadSoundSettings() {
    const saved = localStorage.getItem('soundSettings');
    if (saved) {
        try { soundSettings = JSON.parse(saved); } catch (e) {}
    }
    applyVolumeSettings();
}

function saveSoundSettings() {
    localStorage.setItem('soundSettings', JSON.stringify(soundSettings));
}

function applyVolumeSettings() {
    Object.keys(sounds).forEach(key => {
        if (sounds[key]) {
            sounds[key].volume = soundSettings.enabled ? soundSettings.volumes[key] : 0;
        }
    });
}

function initSounds() {
    Object.keys(sounds).forEach(key => {
        if (sounds[key]) sounds[key].load();
    });
    
    const bgMusic = new Audio('/static/sounds/background.wav');
    bgMusic.loop = true;
    bgMusic.addEventListener('canplaythrough', () => {
        sounds.background = bgMusic;
        sounds.background.volume = soundSettings.enabled ? soundSettings.volumes.background : 0;
    });
    bgMusic.addEventListener('error', () => {});
    
    loadSoundSettings();
}

function playSound(type) {
    if (!soundSettings.enabled || !sounds[type]) return;
    try {
        sounds[type].currentTime = 0;
        sounds[type].play().catch(() => {});
    } catch (e) {}
}

function startBackgroundMusic() {
    if (sounds.background && soundSettings.enabled) {
        sounds.background.play().catch(() => {});
    }
}

function stopBackgroundMusic() {
    if (sounds.background) {
        sounds.background.pause();
        sounds.background.currentTime = 0;
    }
}

function toggleSound(enabled) {
    soundSettings.enabled = enabled;
    applyVolumeSettings();
    saveSoundSettings();
    if (!enabled) stopBackgroundMusic();
    updateSoundUI();
}

function setVolume(type, value) {
    soundSettings.volumes[type] = value;
    if (sounds[type]) sounds[type].volume = soundSettings.enabled ? value : 0;
    saveSoundSettings();
}

function updateSoundUI() {
    const toggle = document.getElementById('soundToggle');
    const sliders = document.querySelectorAll('.volume-slider');
    if (toggle) toggle.checked = soundSettings.enabled;
    sliders.forEach(slider => slider.classList.toggle('disabled', !soundSettings.enabled));
}

function initSoundControls() {
    const toggle = document.getElementById('soundToggle');
    if (toggle) {
        toggle.checked = soundSettings.enabled;
        toggle.addEventListener('change', (e) => toggleSound(e.target.checked));
    }
    
    const sliders = [
        { id: 'volumeClick', type: 'click' },
        { id: 'volumeEat', type: 'eat' },
        { id: 'volumeGameover', type: 'gameover' },
        { id: 'volumeBackground', type: 'background' }
    ];
    
    sliders.forEach(({ id, type }) => {
        const slider = document.getElementById(id);
        const valueDisplay = document.getElementById(id + 'Value');
        if (slider) {
            slider.value = soundSettings.volumes[type] * 100;
            if (valueDisplay) valueDisplay.textContent = Math.round(soundSettings.volumes[type] * 100) + '%';
            slider.addEventListener('input', (e) => {
                const value = e.target.value / 100;
                setVolume(type, value);
                if (valueDisplay) valueDisplay.textContent = Math.round(value * 100) + '%';
            });
        }
    });
    updateSoundUI();
}

function openSoundModal() {
    playSound('click');
    document.getElementById('soundModal').classList.add('active');
}

function closeSoundModal() {
    document.getElementById('soundModal').classList.remove('active');
}

// === PARTICLES ===
function initParticles() {
    const container = document.getElementById('particles');
    if (!container) return;
    for (let i = 0; i < 30; i++) {
        const particle = document.createElement('div');
        particle.className = 'particle';
        particle.style.left = Math.random() * 100 + '%';
        particle.style.top = Math.random() * 100 + '%';
        particle.style.animationDelay = Math.random() * 20 + 's';
        container.appendChild(particle);
    }
}

// === GAME VARIABLES ===
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const gridSize = 20;
const tileCount = canvas.width / gridSize;

let snake = [{x: 10, y: 10}];
let velocity = {x: 0, y: 0};
let nextDirection = {x: 0, y: 0}; // Zapobiega cofaniu się
let food = {x: 15, y: 15, type: 'apple'};
let score = 0;
let gameRunning = false;
let gamePaused = false;
let bestScore = parseInt(localStorage.getItem('bestScore')) || 0;
let animationFrameId = null;
let lastFrameTime = 0;
let gameSpeed = 100; // ms per frame
let bonusItem = null;
let bonusTimeout = null;
let bonusSpawnTimeout = null;

// Snake colors
const snakeColors = [
    {name: 'Neon Green', primary: '#39ff14', secondary: '#00ff87'},
    {name: 'Hot Pink', primary: '#ff1493', secondary: '#ff69b4'},
    {name: 'Electric Blue', primary: '#00bfff', secondary: '#1e90ff'},
    {name: 'Sunset Orange', primary: '#ff4500', secondary: '#ff8c00'},
    {name: 'Royal Purple', primary: '#8a2be2', secondary: '#9400d3'},
    {name: 'Golden Yellow', primary: '#ffd700', secondary: '#ffec8b'},
    {name: 'Ice White', primary: '#e0ffff', secondary: '#b0e0e6'},
    {name: 'Blood Red', primary: '#dc143c', secondary: '#ff6347'}
];

let currentSnakeColor = snakeColors[0];

const foodTypes = [
    {type: 'apple', emoji: '🍎', points: 10, color: '#ff2c4c'},
    {type: 'diamond', emoji: '💎', points: 25, color: '#00f6ff'},
    {type: 'star', emoji: '⭐', points: 50, color: '#ffd700'}
];

const bonusType = {type: 'crown', emoji: '👑', points: 100, color: '#ff00ff', duration: 5000};

// === INITIALIZATION ===
function init() {
    initParticles();
    initSounds();
    initColorPicker();
    initSoundControls();
    updateBestScoreDisplay();
    checkAuth();
    loadLeaderboard('alltime');
    setupEventListeners();
    drawInitialCanvas();
}

function drawInitialCanvas() {
    ctx.fillStyle = '#0a0e1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    ctx.fillStyle = 'rgba(0, 246, 255, 0.3)';
    ctx.font = '20px Orbitron, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Press PLAY to start', canvas.width / 2, canvas.height / 2);
}

function drawGrid() {
    ctx.strokeStyle = 'rgba(0, 246, 255, 0.1)';
    ctx.lineWidth = 0.5;
    for (let i = 0; i <= tileCount; i++) {
        ctx.beginPath();
        ctx.moveTo(i * gridSize, 0);
        ctx.lineTo(i * gridSize, canvas.height);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i * gridSize);
        ctx.lineTo(canvas.width, i * gridSize);
        ctx.stroke();
    }
}

function initColorPicker() {
    const container = document.getElementById('colorOptions');
    if (!container) return;
    snakeColors.forEach((color, index) => {
        const option = document.createElement('div');
        option.className = 'color-option' + (index === 0 ? ' active' : '');
        option.style.background = `linear-gradient(135deg, ${color.primary}, ${color.secondary})`;
        option.title = color.name;
        option.addEventListener('click', () => selectSnakeColor(index));
        container.appendChild(option);
    });
}

function selectSnakeColor(index) {
    currentSnakeColor = snakeColors[index];
    document.querySelectorAll('.color-option').forEach((el, i) => {
        el.classList.toggle('active', i === index);
    });
    playSound('click');
}

function updateBestScoreDisplay() {
    document.getElementById('bestScore').textContent = bestScore;
}

// === MODAL MANAGEMENT ===
function closeAllModals() {
    document.querySelectorAll('.modal.active').forEach(modal => modal.classList.remove('active'));
}

function isAnyModalOpen() {
    return document.querySelector('.modal.active') !== null;
}

// === GAME LOGIC ===
function startGame() {
    closeAllModals();
    playSound('click');
    
    // Scroll to game section
    const gameSection = document.getElementById('gameSection');
    if (gameSection) {
        gameSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    
    if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
        animationFrameId = null;
    }
    clearBonusItem();
    
    // Reset game state
    snake = [{x: 12, y: 12}];
    velocity = {x: 1, y: 0};
    nextDirection = {x: 1, y: 0};
    score = 0;
    gameSpeed = 100;
    lastFrameTime = 0;
    
    document.getElementById('currentScore').textContent = score;
    gameRunning = true;
    gamePaused = false;
    
    hideGameOverModal();
    spawnFood();
    scheduleBonusSpawn();
    startBackgroundMusic();
    
    // Start game loop
    animationFrameId = requestAnimationFrame(gameLoop);
}

function gameLoop(currentTime) {
    if (!gameRunning || gamePaused) return;
    
    // Control game speed
    if (currentTime - lastFrameTime < gameSpeed) {
        animationFrameId = requestAnimationFrame(gameLoop);
        return;
    }
    
    lastFrameTime = currentTime;
    
    // Update velocity from queued direction
    velocity = {...nextDirection};
    
    // Update game state
    updateGame();
    
    // Draw everything
    drawGame();
    
    // Continue loop
    animationFrameId = requestAnimationFrame(gameLoop);
}

function updateGame() {
    // Calculate new head position
    const head = {
        x: snake[0].x + velocity.x,
        y: snake[0].y + velocity.y
    };
    
    // Check wall collision
    if (head.x < 0 || head.x >= tileCount || head.y < 0 || head.y >= tileCount) {
        gameOver();
        return;
    }
    
    // Check self collision
    for (let i = 0; i < snake.length; i++) {
        if (head.x === snake[i].x && head.y === snake[i].y) {
            gameOver();
            return;
        }
    }
    
    // Add new head
    snake.unshift(head);
    
    // Check food collision
    if (head.x === food.x && head.y === food.y) {
        const foodType = foodTypes.find(f => f.type === food.type);
        score += foodType.points;
        document.getElementById('currentScore').textContent = score;
        playSound('eat');
        spawnFood();
        
        // Increase speed slightly every 50 points
        if (score % 50 === 0 && gameSpeed > 50) {
            gameSpeed = Math.max(50, gameSpeed - 5);
        }
    } 
    // Check bonus collision
    else if (bonusItem && head.x === bonusItem.x && head.y === bonusItem.y) {
        score += bonusType.points;
        document.getElementById('currentScore').textContent = score;
        playSound('eat');
        clearBonusItem();
        scheduleBonusSpawn();
    } 
    // No food eaten - remove tail
    else {
        snake.pop();
    }
}

function drawGame() {
    // Clear canvas
    ctx.fillStyle = '#0a0e1a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    drawGrid();
    
    // Draw game elements
    drawSnake();
    drawFood();
    if (bonusItem) drawBonusItem();
}

function drawSnake() {
    snake.forEach((segment, index) => {
        const alpha = 1 - (index / snake.length) * 0.5;
        const gradient = ctx.createLinearGradient(
            segment.x * gridSize, segment.y * gridSize,
            (segment.x + 1) * gridSize, (segment.y + 1) * gridSize
        );
        gradient.addColorStop(0, hexToRgba(currentSnakeColor.primary, alpha));
        gradient.addColorStop(1, hexToRgba(currentSnakeColor.secondary, alpha));
        ctx.fillStyle = gradient;
        
        const x = segment.x * gridSize + 2;
        const y = segment.y * gridSize + 2;
        const size = gridSize - 4;
        const radius = 4;
        
        ctx.beginPath();
        ctx.moveTo(x + radius, y);
        ctx.lineTo(x + size - radius, y);
        ctx.quadraticCurveTo(x + size, y, x + size, y + radius);
        ctx.lineTo(x + size, y + size - radius);
        ctx.quadraticCurveTo(x + size, y + size, x + size - radius, y + size);
        ctx.lineTo(x + radius, y + size);
        ctx.quadraticCurveTo(x, y + size, x, y + size - radius);
        ctx.lineTo(x, y + radius);
        ctx.quadraticCurveTo(x, y, x + radius, y);
        ctx.closePath();
        ctx.fill();
        
        // Draw eyes on head
        if (index === 0) {
            ctx.fillStyle = '#0a0e1a';
            const eyeSize = 3;
            
            // Eye position based on direction
            if (velocity.x > 0) { // Moving right
                ctx.fillRect(x + size - eyeSize - 3, y + size/3, eyeSize, eyeSize);
                ctx.fillRect(x + size - eyeSize - 3, y + 2*size/3 - eyeSize, eyeSize, eyeSize);
            } else if (velocity.x < 0) { // Moving left
                ctx.fillRect(x + 3, y + size/3, eyeSize, eyeSize);
                ctx.fillRect(x + 3, y + 2*size/3 - eyeSize, eyeSize, eyeSize);
            } else if (velocity.y > 0) { // Moving down
                ctx.fillRect(x + size/3, y + size - eyeSize - 3, eyeSize, eyeSize);
                ctx.fillRect(x + 2*size/3 - eyeSize, y + size - eyeSize - 3, eyeSize, eyeSize);
            } else if (velocity.y < 0) { // Moving up
                ctx.fillRect(x + size/3, y + 3, eyeSize, eyeSize);
                ctx.fillRect(x + 2*size/3 - eyeSize, y + 3, eyeSize, eyeSize);
            }
            
            // Glow effect on head
            ctx.shadowBlur = 15;
            ctx.shadowColor = currentSnakeColor.primary;
        }
    });
    ctx.shadowBlur = 0;
}

function drawFood() {
    const foodType = foodTypes.find(f => f.type === food.type);
    const foodX = food.x * gridSize;
    const foodY = food.y * gridSize;
    const pulse = Math.sin(Date.now() / 200) * 2 + 2;
    
    ctx.shadowBlur = 15 + pulse;
    ctx.shadowColor = foodType.color;
    ctx.font = `${gridSize - 2}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(foodType.emoji, foodX + gridSize/2, foodY + gridSize/2);
    ctx.shadowBlur = 0;
}

function drawBonusItem() {
    const bonusX = bonusItem.x * gridSize;
    const bonusY = bonusItem.y * gridSize;
    const pulse = Math.sin(Date.now() / 100) * 4 + 4;
    const scale = 1 + Math.sin(Date.now() / 150) * 0.1;
    
    ctx.save();
    ctx.shadowBlur = 25 + pulse;
    ctx.shadowColor = bonusType.color;
    ctx.font = `${gridSize * scale}px Arial`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(bonusType.emoji, bonusX + gridSize/2, bonusY + gridSize/2);
    ctx.restore();
    ctx.shadowBlur = 0;
}

function spawnFood() {
    const randomType = foodTypes[Math.floor(Math.random() * foodTypes.length)];
    let newFood;
    do {
        newFood = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount),
            type: randomType.type
        };
    } while (
        snake.some(s => s.x === newFood.x && s.y === newFood.y) ||
        (bonusItem && bonusItem.x === newFood.x && bonusItem.y === newFood.y)
    );
    food = newFood;
}

// === BONUS ITEM ===
function scheduleBonusSpawn() {
    if (bonusSpawnTimeout) clearTimeout(bonusSpawnTimeout);
    const delay = 10000 + Math.random() * 10000;
    bonusSpawnTimeout = setTimeout(() => {
        if (gameRunning && !gamePaused) spawnBonusItem();
    }, delay);
}

function spawnBonusItem() {
    if (!gameRunning || bonusItem) return;
    let newBonus;
    do {
        newBonus = {
            x: Math.floor(Math.random() * tileCount),
            y: Math.floor(Math.random() * tileCount)
        };
    } while (
        snake.some(s => s.x === newBonus.x && s.y === newBonus.y) ||
        (food.x === newBonus.x && food.y === newBonus.y)
    );
    bonusItem = newBonus;
    bonusTimeout = setTimeout(() => {
        bonusItem = null;
        if (gameRunning) scheduleBonusSpawn();
    }, bonusType.duration);
}

function clearBonusItem() {
    if (bonusTimeout) { clearTimeout(bonusTimeout); bonusTimeout = null; }
    if (bonusSpawnTimeout) { clearTimeout(bonusSpawnTimeout); bonusSpawnTimeout = null; }
    bonusItem = null;
}

function gameOver() {
    gameRunning = false;
    playSound('gameover');
    stopBackgroundMusic();
    clearBonusItem();
    
    if (score > bestScore) {
        bestScore = score;
        localStorage.setItem('bestScore', bestScore);
        updateBestScoreDisplay();
    }
    
    saveScore(score);
    showGameOverModal();
}

function showGameOverModal() {
    document.getElementById('finalScore').textContent = score;
    document.getElementById('gameOverModal').classList.add('active');
}

function hideGameOverModal() {
    document.getElementById('gameOverModal').classList.remove('active');
    document.getElementById('saveMessage').textContent = '';
}

function restartGame() {
    hideGameOverModal();
    startGame();
}

function pauseGame() {
    if (!gameRunning || isAnyModalOpen()) return;
    gamePaused = !gamePaused;
    if (!gamePaused) {
        animationFrameId = requestAnimationFrame(gameLoop);
        startBackgroundMusic();
    } else {
        stopBackgroundMusic();
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = '#00f6ff';
        ctx.font = '28px Orbitron, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED', canvas.width / 2, canvas.height / 2);
    }
}

// === HELPERS ===
function hexToRgba(hex, alpha) {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function scrollToRanking() {
    playSound('click');
    document.getElementById('rankingSection').scrollIntoView({ behavior: 'smooth' });
}

// === EVENT LISTENERS ===
function setupEventListeners() {
    document.addEventListener('keydown', handleKeyDown);
    
    // Pause game when modal opens
    document.querySelectorAll('.modal').forEach(modal => {
        const observer = new MutationObserver((mutations) => {
            mutations.forEach((mutation) => {
                if (mutation.attributeName === 'class') {
                    if (modal.classList.contains('active') && gameRunning && !gamePaused) {
                        gamePaused = true;
                        stopBackgroundMusic();
                    }
                }
            });
        });
        observer.observe(modal, { attributes: true });
    });
}

function handleKeyDown(e) {
    // Check if user is typing in an input field
    const activeElement = document.activeElement;
    const isTyping = activeElement && (
        activeElement.tagName === 'INPUT' || 
        activeElement.tagName === 'TEXTAREA' ||
        activeElement.isContentEditable
    );
    
    // If user is typing, don't process ANY game keys
    if (isTyping) {
        return;
    }
    
    // Check if any modal is open (except game over)
    const isModalOpen = isAnyModalOpen();
    const isGameOverModalOpen = document.getElementById('gameOverModal').classList.contains('active');
    
    // Game Over - Enter/R to restart
    if (isGameOverModalOpen) {
        if (e.key === 'Enter' || e.key.toLowerCase() === 'r') {
            e.preventDefault();
            restartGame();
            return;
        }
    }
    
    // If any modal is open (login, register, sound), don't process game keys
    if (isModalOpen && !isGameOverModalOpen) {
        return;
    }
    
    // Game controls
    switch(e.key.toLowerCase()) {
        case 'w':
        case 'arrowup':
            if (gameRunning && velocity.y === 0) {
                nextDirection = {x: 0, y: -1};
                e.preventDefault();
            }
            break;
        case 's':
        case 'arrowdown':
            if (gameRunning && velocity.y === 0) {
                nextDirection = {x: 0, y: 1};
                e.preventDefault();
            }
            break;
        case 'a':
        case 'arrowleft':
            if (gameRunning && velocity.x === 0) {
                nextDirection = {x: -1, y: 0};
                e.preventDefault();
            }
            break;
        case 'd':
        case 'arrowright':
            if (gameRunning && velocity.x === 0) {
                nextDirection = {x: 1, y: 0};
                e.preventDefault();
            }
            break;
        case ' ':
            if (gameRunning) {
                pauseGame();
                e.preventDefault();
            }
            break;
        case 'r':
            if (gameRunning && !isGameOverModalOpen) {
                restartGame();
                e.preventDefault();
            }
            break;
    }
}

document.addEventListener('DOMContentLoaded', init);