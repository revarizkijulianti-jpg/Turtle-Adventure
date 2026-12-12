const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const scoreElement = document.getElementById("score");
const levelElement = document.getElementById("level");
const cameraStatus = document.getElementById("cameraStatus");
const cameraLight = document.getElementById("cameraLight");
const gestureLabel = document.getElementById("gestureLabel");

const startOverlay = document.getElementById("startOverlay");
const gameOverScreen = document.getElementById("gameOver");

const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");
const finalScore = document.getElementById("finalScore");

const W = canvas.width;
const H = canvas.height;
const GROUND = 420;

// ===================================
// GAME VARIABLES
// ===================================

let running = false;
let gameOver = false;

let score = 0;
let level = 1;

let walkActive = false;
let jumpActive = false;
let previousJumpActive = false;

let lastPoll = 0;
let animationFrame = 0;
let backgroundOffset = 0;

let particles = [];

const turtle = {
    x: 150,
    y: GROUND - 70,
    width: 105,
    height: 70,
    velocityY: 0,
    gravity: 0.7,
    jumpPower: -15,
    jumping: false
};

let obstacles = [];
let coins = [];


// ===================================
// RESET GAME
// ===================================

function resetGame() {

    score = 0;
    level = 1;

    turtle.x = 150;
    turtle.y = GROUND - turtle.height;
    turtle.velocityY = 0;
    turtle.jumping = false;

    backgroundOffset = 0;
    animationFrame = 0;
    particles = [];

    walkActive = false;
    jumpActive = false;
    previousJumpActive = false;

    obstacles = [
        { x: 650, y: GROUND - 42, width: 42, height: 42 },
        { x: 1050, y: GROUND - 50, width: 50, height: 50 },
        { x: 1500, y: GROUND - 42, width: 42, height: 42 }
    ];

    coins = [
        { x: 430, y: 320, collected: false },
        { x: 760, y: 300, collected: false },
        { x: 1100, y: 350, collected: false },
        { x: 1400, y: 310, collected: false }
    ];

    scoreElement.textContent = score;
    levelElement.textContent = level;

    gameOver = false;
}


// ===================================
// BACKGROUND
// ===================================

function drawBackground() {

    const gradient = ctx.createLinearGradient(0, 0, 0, H);

    gradient.addColorStop(0, "#72D4FF");
    gradient.addColorStop(1, "#C5F5FF");

    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Sun
    ctx.fillStyle = "#FFE66D";

    ctx.beginPath();
    ctx.arc(850, 85, 45, 0, Math.PI * 2);
    ctx.fill();

    // Sun rays
    ctx.strokeStyle = "#FFE66D";
    ctx.lineWidth = 5;

    for (let i = 0; i < 8; i++) {

        const angle = i * Math.PI / 4;

        const x1 = 850 + Math.cos(angle) * 55;
        const y1 = 85 + Math.sin(angle) * 55;

        const x2 = 850 + Math.cos(angle) * 68;
        const y2 = 85 + Math.sin(angle) * 68;

        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
    }

    // Clouds
    drawCloud(120, 100);
    drawCloud(420, 150);
    drawCloud(700, 180);

    // Hills
    ctx.fillStyle = "#91E69D";

    ctx.beginPath();
    ctx.ellipse(
        150 - backgroundOffset % 1200,
        380,
        300,
        100,
        0, 0, Math.PI * 2
    );
    ctx.fill();

    ctx.fillStyle = "#71D98C";

    ctx.beginPath();
    ctx.ellipse(650, 390, 350, 110, 0, 0, Math.PI * 2);
    ctx.fill();

    // Ground
    ctx.fillStyle = "#68C96D";
    ctx.fillRect(0, GROUND, W, H - GROUND);

    ctx.fillStyle = "#A66B45";
    ctx.fillRect(0, GROUND + 18, W, H - GROUND);

    ctx.fillStyle = "#45A956";
    ctx.fillRect(0, GROUND, W, 10);

    // Grass
    for (let i = 0; i < W; i += 55) {

        const x = i - backgroundOffset % 55;

        ctx.strokeStyle = "#328C48";
        ctx.lineWidth = 3;

        ctx.beginPath();
        ctx.moveTo(x, GROUND + 5);
        ctx.lineTo(x - 7, GROUND - 7);
        ctx.stroke();

        ctx.beginPath();
        ctx.moveTo(x, GROUND + 5);
        ctx.lineTo(x + 7, GROUND - 5);
        ctx.stroke();
    }
}


function drawCloud(x, y) {

    ctx.fillStyle = "#FFFFFF";

    ctx.beginPath();
    ctx.arc(x, y, 22, 0, Math.PI * 2);
    ctx.arc(x + 25, y - 10, 28, 0, Math.PI * 2);
    ctx.arc(x + 55, y, 22, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillRect(x - 5, y, 65, 20);
}


// ===================================
// TURTLE CHARACTER
// ===================================

function drawTurtle() {

    const x = turtle.x;
    const y = turtle.y;

    const moving = walkActive && running && !gameOver;

    const legMovement = moving
        ? Math.sin(animationFrame * 0.3) * 5
        : 0;

    ctx.save();

    // Shadow
    ctx.fillStyle = "#327C5B40";

    ctx.beginPath();
    ctx.ellipse(x + 48, GROUND + 2, 45, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    // Legs
    ctx.fillStyle = "#3BAE62";

    ctx.beginPath();
    ctx.ellipse(x + 25, y + 55 + legMovement, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(x + 62, y + 55 - legMovement, 12, 10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Tail
    ctx.fillStyle = "#55C979";

    ctx.beginPath();
    ctx.moveTo(x + 10, y + 38);
    ctx.lineTo(x - 5, y + 28);
    ctx.lineTo(x, y + 48);
    ctx.closePath();
    ctx.fill();

    // Shell
    ctx.fillStyle = "#228A54";

    ctx.beginPath();
    ctx.ellipse(x + 42, y + 36, 36, 27, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    // Shell details
    ctx.strokeStyle = "#8AE69A";
    ctx.lineWidth = 3;

    ctx.beginPath();
    ctx.arc(x + 42, y + 36, 20, Math.PI, Math.PI * 2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + 42, y + 10);
    ctx.lineTo(x + 42, y + 36);
    ctx.stroke();

    // Head
    ctx.fillStyle = "#71DB83";

    ctx.beginPath();
    ctx.arc(x + 83, y + 32, 23, 0, Math.PI * 2);
    ctx.fill();

    // Eye
    ctx.fillStyle = "white";

    ctx.beginPath();
    ctx.arc(x + 90, y + 24, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#263B43";

    ctx.beginPath();
    ctx.arc(x + 93, y + 24, 4, 0, Math.PI * 2);
    ctx.fill();

    // Cheek
    ctx.fillStyle = "#FF9BB6";

    ctx.beginPath();
    ctx.arc(x + 102, y + 40, 6, 0, Math.PI * 2);
    ctx.fill();

    // Smile
    ctx.strokeStyle = "#246C47";
    ctx.lineWidth = 2;

    ctx.beginPath();
    ctx.arc(x + 95, y + 38, 8, 0.2, 1.2);
    ctx.stroke();

    ctx.restore();
}


// ===================================
// OBSTACLES
// ===================================

function drawObstacle(o) {

    ctx.fillStyle = "#8E65DC";

    roundRect(ctx, o.x, o.y, o.width, o.height, 9);
    ctx.fill();

    ctx.fillStyle = "#C9B5FF";

    roundRect(
        ctx,
        o.x + 5,
        o.y + 5,
        o.width - 10,
        9,
        4
    );

    ctx.fill();

    ctx.fillStyle = "white";

    ctx.beginPath();
    ctx.arc(o.x + 13, o.y + 24, 4, 0, Math.PI * 2);
    ctx.arc(o.x + 29, o.y + 24, 4, 0, Math.PI * 2);
    ctx.fill();
}


// ===================================
// COINS
// ===================================

function drawCoin(c) {

    if (c.collected) return;

    ctx.fillStyle = "#F5A623";

    ctx.beginPath();
    ctx.arc(c.x, c.y, 15, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFE45C";

    ctx.beginPath();
    ctx.arc(c.x, c.y, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#FFF5A8";

    ctx.beginPath();
    ctx.arc(c.x - 4, c.y - 5, 4, 0, Math.PI * 2);
    ctx.fill();
}


// ===================================
// ROUND RECTANGLE
// ===================================

function roundRect(ctx, x, y, width, height, radius) {

    ctx.beginPath();

    ctx.roundRect(
        x,
        y,
        width,
        height,
        radius
    );
}


// ===================================
// TWO-HAND GESTURE DETECTION
// ===================================

async function getGesture() {

    try {

        const response = await fetch("/gesture");

        if (!response.ok) {
            throw new Error("Koneksi kamera bermasalah");
        }

        const data = await response.json();

        // Read both hand controls from Python
        walkActive = data.walk === true;
        jumpActive = data.jump === true;

        cameraStatus.textContent = "2 HANDS CONNECTED";
        cameraLight.classList.add("active");

        gestureLabel.textContent = data.label;

    } catch (error) {

        walkActive = false;
        jumpActive = false;

        cameraStatus.textContent = "Kamera tidak terhubung";
        cameraLight.classList.remove("active");

        gestureLabel.textContent = "Periksa koneksi kamera";
    }
}


// ===================================
// JUMP
// ===================================

function jump() {

    if (!turtle.jumping) {

        turtle.velocityY = turtle.jumpPower;
        turtle.jumping = true;
    }
}


// ===================================
// PARTICLES
// ===================================

function createParticles(x, y) {

    for (let i = 0; i < 8; i++) {

        particles.push({
            x: x,
            y: y,
            vx: (Math.random() - 0.5) * 5,
            vy: (Math.random() - 0.5) * 5,
            life: 30
        });
    }
}


function updateParticles() {

    for (let i = particles.length - 1; i >= 0; i--) {

        const p = particles[i];

        p.x += p.vx;
        p.y += p.vy;
        p.life--;

        ctx.fillStyle = "#FFD84D";

        ctx.beginPath();
        ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
        ctx.fill();

        if (p.life <= 0) {
            particles.splice(i, 1);
        }
    }
}


// ===================================
// COLLISION
// ===================================

function collision(a, b) {

    return (
        a.x < b.x + b.width &&
        a.x + a.width > b.x &&
        a.y < b.y + b.height &&
        a.y + a.height > b.y
    );
}


// ===================================
// UPDATE GAME
// ===================================

function updateGame() {

    if (!running || gameOver) return;

    animationFrame++;

    // One hand fist = walk
    if (walkActive) {
        backgroundOffset += 4 + level * 0.4;
    }

    // Other hand index finger = jump
    if (jumpActive && !previousJumpActive) {
        jump();
    }

    previousJumpActive = jumpActive;

    // Gravity
    if (turtle.jumping) {

        turtle.y += turtle.velocityY;
        turtle.velocityY += turtle.gravity;

        if (turtle.y >= GROUND - turtle.height) {

            turtle.y = GROUND - turtle.height;
            turtle.velocityY = 0;
            turtle.jumping = false;
        }
    }

    // Move world
    if (walkActive) {

        const speed = 4 + level * 0.4;

        obstacles.forEach(o => {
            o.x -= speed;
        });

        coins.forEach(c => {
            if (!c.collected) {
                c.x -= speed;
            }
        });
    }

    // Recycle obstacles
    obstacles.forEach(o => {

        if (o.x + o.width < 0) {

            const farthest = Math.max(
                ...obstacles.map(item => item.x)
            );

            o.x = farthest + 300 + Math.random() * 200;
        }
    });

    // Recycle coins
    coins.forEach(c => {

        if (c.x < -30) {

            c.x = W + 150 + Math.random() * 250;
            c.y = 290 + Math.random() * 85;
            c.collected = false;
        }
    });

    // Turtle hitbox
    const turtleBox = {
        x: turtle.x + 8,
        y: turtle.y + 10,
        width: 88,
        height: 55
    };

    // Collect coins
    coins.forEach(c => {

        if (c.collected) return;

        const coinBox = {
            x: c.x - 12,
            y: c.y - 12,
            width: 24,
            height: 24
        };

        if (collision(turtleBox, coinBox)) {

            c.collected = true;

            score += 10;

            createParticles(c.x, c.y);

            scoreElement.textContent = score;

            level = Math.floor(score / 50) + 1;
            levelElement.textContent = level;
        }
    });

    // Obstacle collision
    obstacles.forEach(o => {

        if (collision(turtleBox, o)) {
            endGame();
        }
    });
}


// ===================================
// GAME OVER
// ===================================

function endGame() {

    gameOver = true;
    running = false;

    finalScore.textContent = score;

    gameOverScreen.classList.remove("hidden");
}


// ===================================
// DRAW GAME
// ===================================

function drawGame() {

    drawBackground();

    coins.forEach(drawCoin);
    obstacles.forEach(drawObstacle);

    drawTurtle();

    updateParticles();
}


// ===================================
// MAIN LOOP
// ===================================

function gameLoop(timestamp) {

    if (timestamp - lastPoll > 100) {

        getGesture();

        lastPoll = timestamp;
    }

    drawGame();
    updateGame();

    requestAnimationFrame(gameLoop);
}


// ===================================
// BUTTON EVENTS
// ===================================

startButton.addEventListener("click", () => {

    resetGame();

    startOverlay.classList.add("hidden");
    gameOverScreen.classList.add("hidden");

    running = true;
});


restartButton.addEventListener("click", () => {

    resetGame();

    gameOverScreen.classList.add("hidden");

    running = true;
});

// ==================================
// BACKGROUND MUSIC - TURTLE ADVENTURE
// ==================================

const backgroundMusic = document.getElementById("backgroundMusic");

// Volume musik
backgroundMusic.volume = 0.3;

// Fungsi memulai musik
function playBackgroundMusic() {
    backgroundMusic.play().catch(error => {
        console.log("Musik belum bisa diputar:", error);
    });
}

// Fungsi menghentikan musik
function stopBackgroundMusic() {
    backgroundMusic.pause();
}

// Fungsi mengulang musik
function restartBackgroundMusic() {
    backgroundMusic.currentTime = 0;
    playBackgroundMusic();
}

// START GAME
document.getElementById("startButton").addEventListener("click", () => {
    playBackgroundMusic();
});

// PLAY AGAIN
document.getElementById("restartButton").addEventListener("click", () => {
    restartBackgroundMusic();
});

// ===================================
// START GAME
// ===================================

resetGame();

drawGame();

requestAnimationFrame(gameLoop);