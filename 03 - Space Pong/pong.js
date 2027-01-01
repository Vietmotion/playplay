const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const startScreen = document.getElementById('startScreen');

// Game state
const game = {
    isRunning: false,
    playerScore: 0,
    computerScore: 0,
    maxScore: 10,
    screenShake: 0,
    particles: [],
    powerUps: [],
    time: 0,
    pausedAfterScore: false,
    pauseTimer: 0,
    pauseDuration: 90, // frames (1.5 seconds at 60fps)
    lastScorer: null
};

// Paddle properties
const paddleWidth = 18;
const paddleHeight = 100;
const paddleSpeed = 8;
const paddleDrag = 0.85;

// Player paddle (left side)
const player = {
    x: 30,
    y: canvas.height / 2 - paddleHeight / 2,
    width: paddleWidth,
    height: paddleHeight,
    vy: 0,
    targetVy: 0
};

// Computer paddle (right side)
const computer = {
    x: canvas.width - 30 - paddleWidth,
    y: canvas.height / 2 - paddleHeight / 2,
    width: paddleWidth,
    height: paddleHeight,
    vy: 0,
    aiSpeed: 5
};

const defaultBallSpeed = 5;
const defaultBallMaxSpeed = 12;

// Ball properties
const ball = {
    x: canvas.width / 2,
    y: canvas.height / 2,
    radius: 12,
    speed: defaultBallSpeed,
    dx: 5,
    dy: 3,
    maxSpeed: defaultBallMaxSpeed,
    trail: []
};

// Background ambient particles
const backgroundParticles = [];
function generateBackgroundParticles() {
    backgroundParticles.length = 0;
    const particleCount = 120;
    for (let i = 0; i < particleCount; i++) {
        backgroundParticles.push({
            x: Math.random() * canvas.width,
            y: Math.random() * canvas.height,
            baseRadius: Math.random() * 0.7 + 0.2
        });
    }
}

// Keyboard controls
const keys = {};
let audioCtx = null;

document.addEventListener('keydown', (e) => {
    keys[e.key.toLowerCase()] = true;
    initAudio();

    // Start game with space
    if (!e.repeat && e.code === 'Space' && !game.isRunning) {
        startGame();
    }
});

document.addEventListener('keyup', (e) => {
    keys[e.key.toLowerCase()] = false;
});

function initAudio() {
    if (!audioCtx) {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        audioCtx = new AudioContext();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(type) {
    if (!audioCtx) return;

    const now = audioCtx.currentTime;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    let freq = 300;
    let duration = 0.08;
    let wave = 'sine';

    switch (type) {
        case 'perfect': freq = 880; duration = 0.14; break;
        case 'paddle':
            freq = 240;
            duration = 0.06;
            wave = 'square';
            break;
        case 'wall':
            freq = 360;
            duration = 0.05;
            wave = 'triangle';
            break;
        case 'score':
            freq = 160;
            duration = 0.18;
            wave = 'sawtooth';
            break;
        case 'powerup':
            freq = 600;
            duration = 0.12;
            wave = 'sine';
            break;
        case 'win':
            freq = 520;
            duration = 0.25;
            wave = 'triangle';
            break;
        case 'lose':
            freq = 180;
            duration = 0.25;
            wave = 'triangle';
            break;
    }

    osc.type = wave;
    osc.frequency.setValueAtTime(freq, now);

    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.25, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
}

// Particle class for visual effects
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.vx = (Math.random() - 0.5) * 8;
        this.vy = (Math.random() - 0.5) * 8;
        this.life = 1;
        this.color = color;
        this.size = Math.random() * 3 + 2;
    }

    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vy += 0.2;
        this.life -= 0.02;
    }

    draw() {
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
    }
}

// PowerUp class
class PowerUp {
    constructor(type) {
        this.x = Math.random() * (canvas.width - 220) + 110;
        this.y = Math.random() * (canvas.height - 240) + 120;
        this.radius = 15;
        this.type = type; // 'speed', 'size', 'fire', 'reverse'
        this.scale = 1;
        this.pulse = 0;
    }

    update() {
        this.pulse += 0.1;
        // Breathing scale effect (no rotation)
        this.scale = Math.sin(this.pulse) * 0.3 + 1;
    }

    getColor() {
        switch(this.type) {
            case 'speed': return '#00bcd4';
            case 'size': return '#4caf50';
            case 'fire': return '#ff9800';
            case 'reverse': return '#9c27b0';
            default: return '#fff';
        }
    }

    checkCollision(obj) {
        const dx = this.x - obj.x;
        const dy = this.y - obj.y;
        return Math.sqrt(dx * dx + dy * dy) < this.radius + obj.radius;
    }
}

function startGame() {
    resetGameState();
    startScreen.classList.add('hidden');
    document.getElementById('gameOverScreen').classList.remove('show');
    generateBackgroundParticles();
    game.isRunning = true;
    spawnPowerUp();
    nextItem = 600;
}

function resetGameState() {
    resetPoint(); best = perfectCount = 0;
    game.isRunning = false;
    game.playerScore = 0;
    game.computerScore = 0;
    game.screenShake = 0;
    game.particles = [];
    game.powerUps = [];
    game.lastScorer = null;
    game.time = 0;
    game.pausedAfterScore = false;
    game.pauseTimer = 0;

    // Reset UI
    document.getElementById('playerScore').textContent = 0;
    document.getElementById('computerScore').textContent = 0;
    document.getElementById('gameOverScreen').classList.remove('show');

    // Reset paddles
    player.y = canvas.height / 2 - paddleHeight / 2;
    player.vy = 0;
    player.targetVy = 0;
    player.height = paddleHeight;

    computer.y = canvas.height / 2 - paddleHeight / 2;
    computer.vy = 0;
    computer.height = paddleHeight;

    // Reset ball
    ball.speed = defaultBallSpeed;
    ball.maxSpeed = defaultBallMaxSpeed;
    resetBall();
}

function resetBall(targetSide = null) {
    ball.speed = sudden() ? 8 : defaultBallSpeed;
    ball.x = canvas.width / 2;
    ball.y = canvas.height / 2;
    ball.trail = [];

    if (targetSide) {
        const targetX = targetSide === 'player'
            ? player.x + player.width
            : computer.x;
        const targetY = targetSide === 'player'
            ? player.y + player.height / 2
            : computer.y + computer.height / 2;
        const baseAngle = Math.atan2(targetY - ball.y, targetX - ball.x);
        const angleJitter = (Math.random() * 2 - 1) * (Math.PI / 12); // +/- 15 degrees
        const angle = baseAngle + angleJitter;
        ball.dx = Math.cos(angle) * ball.speed;
        ball.dy = Math.sin(angle) * ball.speed;
    } else {
        // Random direction
        const angle = (Math.random() * Math.PI / 2) - Math.PI / 4;
        const direction = Math.random() > 0.5 ? 1 : -1;
        ball.dx = Math.cos(angle) * ball.speed * direction;
        ball.dy = Math.sin(angle) * ball.speed;
    }
}

function centerPaddles() {
    player.y = canvas.height / 2 - player.height / 2;
    player.vy = 0;
    player.targetVy = 0;
    computer.y = canvas.height / 2 - computer.height / 2;
    computer.vy = 0;
}

function spawnPowerUp() {
    if (!game.isRunning || sudden()) return;

    const types = ['speed', 'size', 'fire', 'reverse'];
    const type = types[Math.floor(Math.random() * types.length)];
    game.powerUps.push(new PowerUp(type));

}

function createParticles(x, y, color, count = 15) {
    for (let i = 0; i < count; i++) {
        game.particles.push(new Particle(x, y, color));
    }
}

function screenShake(intensity = 5) {
    game.screenShake = intensity;
}

function updatePlayer() {
    // Player movement with acceleration
    player.targetVy = 0;
    if (keys['w'] || keys['arrowup']) {
        player.targetVy = -paddleSpeed;
    }
    if (keys['s'] || keys['arrowdown']) {
        player.targetVy = paddleSpeed;
    }

    // Apply acceleration toward target velocity
    if (player.targetVy !== 0) {
        player.vy += (player.targetVy - player.vy) * 0.3;
    } else {
        // Apply drag when no input
        player.vy *= paddleDrag;
    }

    // Apply velocity
    player.y += player.vy;

    // Keep player in bounds
    if (player.y < 0) {
        player.y = 0;
        player.vy = 0;
    }
    if (player.y + player.height > canvas.height) {
        player.y = canvas.height - player.height;
        player.vy = 0;
    }
}

function updateComputer() {
    // Simple AI - follow the ball with velocity
    const paddleCenter = computer.y + computer.height / 2;
    const targetVy = (ball.y + 26 * Math.sin(game.time / 41) - paddleCenter) * 0.15;

    computer.vy += (targetVy - computer.vy) * 0.2;
    computer.vy = Math.max(-computer.aiSpeed, Math.min(computer.aiSpeed, computer.vy));

    computer.y += computer.vy;

    // Keep computer in bounds
    if (computer.y < 0) {
        computer.y = 0;
        computer.vy = 0;
    }
    if (computer.y + computer.height > canvas.height) {
        computer.y = canvas.height - computer.height;
        computer.vy = 0;
    }
}


function checkWin() {
    if (game.playerScore >= game.maxScore) {
        endGame('You Win!');
    } else if (game.computerScore >= game.maxScore) {
        endGame('Computer Wins!');
    }
}

function endGame(message) {
    game.isRunning = false;
    game.pausedAfterScore = false;
    const gameOverScreen = document.getElementById('gameOverScreen');
    const gameOverTitle = document.getElementById('gameOverTitle');
    const gameOverPlayerScore = document.getElementById('gameOverPlayerScore');
    const gameOverComputerScore = document.getElementById('gameOverComputerScore');

    gameOverTitle.textContent = message;
    gameOverPlayerScore.textContent = game.playerScore;
    gameOverComputerScore.textContent = game.computerScore;

    if (message.includes('You Win')) {
        gameOverScreen.classList.remove('loser');
        gameOverScreen.classList.add('winner');
        playSound('win');
    } else {
        gameOverScreen.classList.remove('winner');
        gameOverScreen.classList.add('loser');
        playSound('lose');
    }

    gameOverScreen.classList.add('show');
}

const cyan = '#52efff', pink = '#ff538f';
const stages = ['NORMAL','HEATED','OVERDRIVE','FURY','SUPERNOVA'];
const colors = ['#ffffff','#ffe16a','#ff922e','#ff384f','#cd91ff'];
const tier = () => Math.min(4, Math.floor(rally / 5));
const sudden = () => game.playerScore === 9 && game.computerScore === 9;
let rally = 0, best = 0, perfectCount = 0, nextItem = 0;
let impact, boost, fire, expand, perfect;

function resetPoint() {
    rally = boost = perfect = 0;
    fire = expand = impact = null;
    player.height = computer.height = paddleHeight;
    game.powerUps = [];
    ball.trail = [];
    centerPaddles();
}

function setSpeed() {
    const base = sudden() ? 8 : defaultBallSpeed;
    ball.speed = Math.min(ball.maxSpeed, base + rally * .23 + (boost ? 2 : 0) + (perfect ? 2 : 0));
    const scale = ball.speed / Math.hypot(ball.dx, ball.dy);
    ball.dx *= scale;
    ball.dy *= scale;
}

// Sweep the ball relative to the moving paddle. The contact region is
// two strips plus four round corners, so diagonal near misses stay misses.
function hitsPad(pad, oldY, x0, y0) {
    const r = ball.radius, w = pad.width, h = pad.height;
    const x = x0 - pad.x, y = y0 - oldY;
    const dx = ball.x - x0, dy = ball.y - pad.y - y;
    if (Math.min(x,x+dx) > w+r || Math.max(x,x+dx) < -r) return false;

    function crosses(left, right, top, bottom) {
        const a = (left-x)/dx, b = (right-x)/dx;
        const start = Math.max(0, Math.min(a,b));
        const end = Math.min(1, Math.max(a,b));
        if (start > end) return false;
        const from = y + dy*start, to = y + dy*end;
        return Math.min(from,to) <= bottom && Math.max(from,to) >= top;
    }
    if (crosses(-r,w+r,0,h) || crosses(0,w,-r,h+r)) return true;
    for (const cx of [0,w]) {
        for (const cy of [0,h]) {
            const t = Math.max(0, Math.min(1, ((cx-x)*dx + (cy-y)*dy)/(dx*dx + dy*dy)));
            if (Math.hypot(x+dx*t-cx, y+dy*t-cy) <= r) return true;
        }
    }
    return false;
}

function bounce(pad, direction) {
    const offset = Math.max(-1, Math.min(1, (ball.y - pad.y) * 2 / pad.height - 1));
    perfect = Math.abs(offset) <= .16;
    if (perfect && pad === player) perfectCount++;
    best = Math.max(best, ++rally);
    const angle = Math.max(-1, Math.min(1, offset * .88 + pad.vy * .052));
    ball.x = direction > 0 ? pad.x + pad.width + ball.radius : pad.x - ball.radius;
    ball.dx = direction * Math.cos(angle);
    ball.dy = Math.sin(angle);
    setSpeed();
    const color = direction > 0 ? cyan : pink;
    impact = {x:ball.x, y:ball.y, color, age:0, perfect};
    createParticles(ball.x, ball.y, color, perfect ? 28 : 13);
    screenShake(perfect ? 5 : 2);
    playSound(perfect ? 'perfect' : 'paddle');
}

function resizePads() {
    for (const pad of [player, computer]) {
        const center = pad.y + pad.height / 2;
        pad.height = paddleHeight + (expand?.pad === pad ? 30 : 0) - (fire?.pad === pad ? 40 : 0);
        pad.y = Math.max(0, Math.min(700 - pad.height, center - pad.height / 2));
    }
}

function applyPowerUp(type) {
    if (type === 'speed') { boost = 180; setSpeed(); }
    if (type === 'reverse') ball.dx *= -1;
    if (type === 'size') expand = {pad:ball.dx > 0 ? player : computer, left:300};
    if (type === 'fire') fire = {pad:ball.dx > 0 ? computer : player, left:300};
    resizePads();
    playSound('powerup');
}

function score(side) {
    game.lastScorer = side;
    const key = side + 'Score';
    document.getElementById(key).textContent = ++game[key];
    createParticles(ball.x, ball.y, side === 'player' ? cyan : pink, 50);
    playSound('score');
    resetPoint();
    game.pausedAfterScore = true;
    game.pauseTimer = game.pauseDuration;
    document.getElementById('stats').textContent = 'Best rally  ' + best + '   /   Perfect hits  ' + perfectCount;
    checkWin();
}

function update() {
    game.time++;
    game.screenShake *= .8;
    game.particles = game.particles.filter(p => { p.update(); return p.life > 0; });
    if (!game.isRunning) return;
    if (game.pausedAfterScore) {
        if (--game.pauseTimer <= 0) {
            game.pausedAfterScore = false;
            resetBall(game.lastScorer);
        }
        return;
    }
    if (impact && ++impact.age > 36) impact = null;
    if (boost && !--boost) setSpeed();
    if (fire && !--fire.left) { fire = null; resizePads(); }
    if (expand && !--expand.left) { expand = null; resizePads(); }
    if (!sudden() && --nextItem <= 0) {
        if (game.powerUps.length < 3) spawnPowerUp();
        nextItem = 480 + Math.floor(Math.random() * 420);
    }
    const oldPlayerY = player.y, oldComputerY = computer.y;
    const x0 = ball.x, y0 = ball.y;
    updatePlayer();
    updateComputer();
    ball.trail.push({x:ball.x,y:ball.y});
    if (ball.trail.length > 16) ball.trail.shift();
    ball.x += ball.dx;
    ball.y += ball.dy;
    if (ball.y < ball.radius || ball.y > 700 - ball.radius) {
        ball.y = Math.max(ball.radius, Math.min(700 - ball.radius, ball.y));
        ball.dy *= -1;
        playSound('wall');
        createParticles(ball.x,ball.y,'white',7);
    }
    if (ball.dx < 0 && hitsPad(player, oldPlayerY, x0, y0)) bounce(player,1);
    if (ball.dx > 0 && hitsPad(computer, oldComputerY, x0, y0)) bounce(computer,-1);
    game.powerUps = game.powerUps.filter(item => {
        item.update();
        if (!item.checkCollision(ball)) return true;
        applyPowerUp(item.type);
        createParticles(item.x,item.y,item.getColor(),25);
        return false;
    });
    if (ball.x < ball.radius) score('computer');
    else if (ball.x > 1000 - ball.radius) score('player');
}
const sprites = {};
function cache(name, src) {
    const image = new Image();
    image.onload = () => {
        const raster = document.createElement('canvas');
        const scale = name === 'sky' ? 1 : 2;
        raster.width = image.naturalWidth * scale;
        raster.height = image.naturalHeight * scale;
        raster.getContext('2d').drawImage(image,0,0,raster.width,raster.height);
        sprites[name] = raster;
    };
    image.src = src;
}
function svg(name,w,h,body) {
    cache(name,'data:image/svg+xml,' + encodeURIComponent(
        '<svg xmlns="http://www.w3.org/2000/svg" width="'+w+'" height="'+h+'">'+body+'</svg>'));
}
cache('sky','img/arena.svg');
for (const c of [cyan,pink]) {
    svg(c,18,100,`<path fill="${c}" d="M0 8L9 0L18 8V92L9 100L0 92Z"/>
    <rect x="4" y="9" width="10" height="82" rx="5" fill="#102440"/>
    <rect x="7" y="10" width="4" height="80" fill="${c}"/>
    <rect y="42" width="18" height="16" fill="white"/>`);
}
const icons = {
    speed:'M23 5L10 22H19L16 35L30 16H21Z',
    size:'M20 6L11 15H17V25H11L20 34L29 25H23V15H29Z',
    fire:'M22 5Q22 14 12 19Q4 32 20 34Q35 30 29 15L25 21Z',
    reverse:'M6 20L16 10V17H24V10L34 20L24 30V23H16V30Z'
};
for (const [type,path] of Object.entries(icons)) {
    const c = new PowerUp(type).getColor();
    svg(type,40,40,`<circle cx="20" cy="20" r="18" fill="#10152e" stroke="${c}" stroke-width="3"/><path fill="white" d="${path}"/>`);
}
function sprite(name,x,y,w,h) {
    const img = sprites[name];
    if (img) ctx.drawImage(img,x,y,w,h);
    else { ctx.fillStyle = name === 'sky' ? '#080c21' : 'white'; ctx.fillRect(x,y,w,h); }
}
function label(str,x,y,size,color) {
    ctx.fillStyle = color;
    ctx.font = '900 '+size+'px Consolas, monospace';
    ctx.textAlign = 'center';
    ctx.fillText(str,x,y);
}
function circle(x,y,r) {
    ctx.beginPath();
    ctx.arc(x,y,r,0,Math.PI*2);
}
// Keep just one frame texture. Only stage or match-point changes affect its glow.
const rim = document.createElement('canvas');
rim.width = canvas.width;
rim.height = canvas.height;
const rimCtx = rim.getContext('2d');
function draw(alpha) {
    const live = game.isRunning;
    const match = Math.max(game.playerScore,game.computerScore) === 9;
    const tint = colors[tier()];
    const edge = sudden() ? '#ff384f' : match ? (game.playerScore > game.computerScore ? cyan : pink) : tier() >= 3 ? tint : '#43517d';
    sprite('sky',0,0,1000,700);
    for (const star of backgroundParticles) {
        const r = star.baseRadius * 2;
        ctx.fillStyle = r > 1.3 ? '#d9eaff99' : '#aacaff66';
        ctx.fillRect((star.x + game.time * r * .12)%1000,star.y,r,r);
    }
    if (match) { ctx.fillStyle='#00051877'; ctx.fillRect(0,0,1000,700); }
    const thickness = match || tier() >= 3 ? 7 : 3;
    if (rimCtx.strokeStyle !== edge || rimCtx.lineWidth !== thickness) {
        rimCtx.clearRect(0,0,rim.width,rim.height);
        rimCtx.strokeStyle = rimCtx.shadowColor = edge;
        rimCtx.shadowBlur = 20;
        rimCtx.lineWidth = thickness;
        rimCtx.strokeRect(1,1,998,698);
    }
    ctx.drawImage(rim,0,0);
    if (live) {
        label(game.playerScore,385,93,86,cyan+'88');
        label(game.computerScore,615,93,86,pink+'88');
        label('RALLY '+rally,500,52,22,'white');
        label(stages[tier()],500,78,17,tint);
        if (match) label(sudden()?'SUDDEN DEATH':'MATCH POINT',500,662,26,edge);
        if (game.pausedAfterScore) label(game.lastScorer==='player'?'YOU SCORE':'CPU SCORES',500,360,42,game.lastScorer==='player'?cyan:pink);
    }
    ctx.save();
    ctx.translate((Math.random()-.5)*game.screenShake,(Math.random()-.5)*game.screenShake);
    for (const pad of [player,computer]) {
        const color = pad === player ? cyan : pink;
        ctx.shadowColor = color;
        ctx.shadowBlur = 18;
        sprite(color,pad.x,pad.y + ((pad.previousY ?? pad.y)-pad.y)*(1-alpha),18,pad.height);
    }
    for (const p of game.powerUps) {
        const r = 18 + p.scale*2;
        ctx.shadowColor = p.getColor();
        sprite(p.type,p.x-r,p.y-r,2*r,2*r);
    }
    ctx.shadowBlur = 0;
    game.particles.forEach(p => p.draw());
    if (impact) {
        ctx.globalAlpha = 1-impact.age/36;
        ctx.strokeStyle = impact.color;
        ctx.lineWidth = 3;
        circle(impact.x,impact.y,12+impact.age*2);
        ctx.stroke();
        if (impact.perfect) label('PERFECT HIT',impact.x<500?140:860,Math.max(32,impact.y-28-impact.age),20,impact.color);
        ctx.globalAlpha = 1;
    }
    if (live && !game.pausedAfterScore) {
        const glow = fire ? '#ff922e' : boost ? cyan : tint;
        ctx.fillStyle = glow;
        ball.trail.forEach((p,i) => {
            ctx.globalAlpha = (i+1)/32;
            circle(p.x,p.y,1+i*.6);
            ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.shadowColor = glow;
        ctx.shadowBlur = 24;
        const previous = ball.trail.at(-1) || ball;
        const x = previous.x + (ball.x-previous.x)*alpha;
        const y = previous.y + (ball.y-previous.y)*alpha;
        circle(x,y,12);
        ctx.fill();
        ctx.fillStyle = 'white';
        circle(x,y,7);
        ctx.fill();
    }
    ctx.restore();
}

generateBackgroundParticles();
window.addEventListener('blur', () => { for (const key in keys) keys[key] = false; });
let last = performance.now(), elapsed = 0;
document.addEventListener('visibilitychange', () => {
    last = performance.now();
    elapsed = 0;
});
function frame(now) {
    elapsed += Math.max(0, Math.min(100, now-last));
    last = now;
    const step = 1000/60;
    while (elapsed >= step/2) {
        player.previousY = player.y;
        computer.previousY = computer.y;
        update();
        elapsed -= step;
    }
    draw(0.5 + elapsed/step);
    requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
