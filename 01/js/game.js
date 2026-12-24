const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const endScreen = document.getElementById('endScreen');
const message = document.getElementById('message');
const keys = { left: false, right: false };
let player, cameraX = 0, coins = 0, lives = 3, frame = 0;
let running = false, animationId = null, soundOn = true, jumpQueued = false;
let collectedCrystal = false;

const ui = {
  lives: document.getElementById('livesValue'),
  coins: document.getElementById('coinsValue'),
  crystals: document.getElementById('crystalsValue')
};

function resetLevel() {
  player = new Player(LEVEL.start.x, LEVEL.start.y);
  cameraX = 0; coins = 0; lives = 3; frame = 0; collectedCrystal = false;
  LEVEL.coins.forEach(c => c.taken = false);
  LEVEL.crystal.taken = false;
  LEVEL.enemies.forEach(e => { e.alive = true; e.direction = 1; });
  updateHud();
}
function updateHud() {
  ui.lives.textContent = lives;
  ui.coins.textContent = coins;
  ui.crystals.textContent = `${collectedCrystal ? 1 : 0}/1`;
}
function showScreen(screen) {
  [startScreen, gameScreen, endScreen].forEach(s => s.classList.add('hidden'));
  screen.classList.remove('hidden');
}
function startGame() {
  if (animationId) cancelAnimationFrame(animationId);
  resetLevel(); showScreen(gameScreen); running = true; message.classList.add('hidden');
  loop();
}
function finishGame(won) {
  running = false;
  if (animationId) cancelAnimationFrame(animationId);
  document.getElementById('endSymbol').textContent = won ? '✦' : '♡';
  document.getElementById('endEyebrow').textContent = won ? 'CRISTAL RECUPERADO' : 'FIM DE JOGO';
  document.getElementById('endTitle').textContent = won ? 'VOCÊ CONSEGUIU!' : 'NÃO DESISTA!';
  document.getElementById('endText').textContent = won ? 'O primeiro cristal voltou a brilhar. Eldoria agradece sua coragem!' : 'Nilo precisa de mais uma tentativa para salvar a floresta.';
  document.getElementById('finalCoins').textContent = coins;
  showScreen(endScreen);
}
function hurtPlayer() {
  if (player.invulnerable > 0) return;
  lives--; updateHud();
  if (lives <= 0) { finishGame(false); return; }
  player.invulnerable = 100;
  player.vy = -7;
  player.x = Math.max(25, player.x - player.facing * 35);
}

function update() {
  frame++;
  if (jumpQueued) { player.jump(); jumpQueued = false; }
  player.update(keys, LEVEL.platforms, LEVEL.width);
  if (player.y > canvas.height + 100) hurtPlayer();
  if (player.y > canvas.height + 100 && lives > 0) { player.x = Math.max(30, player.x - 80); player.y = 300; player.vy = 0; }

  for (const e of LEVEL.enemies) {
    if (!e.alive) continue;
    e.x += e.speed * e.direction;
    if (e.x < e.min || e.x + e.width > e.max) e.direction *= -1;
    const hit = player.x < e.x + e.width && player.x + player.width > e.x && player.y < e.y + e.height && player.y + player.height > e.y;
    if (hit) {
      if (player.vy > 1 && player.y + player.height - e.y < 19) {
        e.alive = false; player.vy = -7;
      } else hurtPlayer();
    }
  }
  for (const s of LEVEL.spikes) {
    const hit = player.x < s.x + s.width && player.x + player.width > s.x && player.y + player.height > s.y && player.y < s.y + s.height;
    if (hit) hurtPlayer();
  }
  for (const c of LEVEL.coins) {
    if (c.taken) continue;
    const dx = player.x + player.width/2 - c.x, dy = player.y + player.height/2 - c.y;
    if (Math.hypot(dx,dy) < 27) { c.taken = true; coins++; updateHud(); }
  }
  const crystal = LEVEL.crystal;
  if (!crystal.taken && player.x < crystal.x + crystal.width && player.x + player.width > crystal.x && player.y < crystal.y + crystal.height && player.y + player.height > crystal.y) {
    crystal.taken = true; collectedCrystal = true; updateHud();
  }
  cameraX = Math.max(0, Math.min(LEVEL.width - canvas.width, player.x - canvas.width * 0.38));
  if (player.x > LEVEL.width - 75) finishGame(collectedCrystal);
}

function drawBackground() {
  const sky = ctx.createLinearGradient(0,0,0,canvas.height);
  sky.addColorStop(0,'#a8dfd1'); sky.addColorStop(1,'#e1efc5');
  ctx.fillStyle = sky; ctx.fillRect(0,0,canvas.width,canvas.height);
  // Sol e nuvens em pixel art
  ctx.fillStyle = '#fff5d5'; ctx.fillRect(755 - cameraX*.15,65,75,18); ctx.fillRect(775-cameraX*.15,51,42,14); ctx.fillRect(812-cameraX*.15,58,27,13);
  ctx.fillRect(250-cameraX*.12,105,65,15); ctx.fillRect(270-cameraX*.12,92,35,13);
  // Colinas distantes
  ctx.fillStyle = '#a7d3a7';
  for(let i=0;i<7;i++){let x=i*190-(cameraX*.28%190)-25;ctx.beginPath();ctx.arc(x,430,115,Math.PI,0);ctx.fill();}
  // Árvores ao fundo
  for(let i=0;i<15;i++){
    const wx=i*175+35, x=wx-cameraX*.55;
    ctx.fillStyle='#8b7557';ctx.fillRect(x+22,310,18,130);
    ctx.fillStyle=i%2?'#72ae7c':'#65a77a';
    ctx.fillRect(x,270,62,62);ctx.fillRect(x+10,250,43,70);ctx.fillRect(x-7,292,76,42);
    ctx.fillStyle='#a6d28b';ctx.fillRect(x+12,263,13,9);ctx.fillRect(x+42,285,10,8);
  }
  // Brilhos
  for(let i=0;i<18;i++){let x=(i*83+frame*.25)%canvas.width;ctx.fillStyle=i%2?'#fff2b8':'#f7ffdf';ctx.fillRect(x,125+(i*47)%230,3,3);}
}
function drawPlatforms() {
  for (const p of LEVEL.platforms) {
    const x = Math.round(p.x-cameraX); if(x+p.width<0||x>canvas.width)continue;
    ctx.fillStyle='#805d48';ctx.fillRect(x,p.y,p.width,p.height);
    ctx.fillStyle='#75a96c';ctx.fillRect(x,p.y,p.width,9);
    ctx.fillStyle='#a6c982';ctx.fillRect(x+4,p.y+2,Math.max(0,p.width-8),3);
    ctx.fillStyle='#694d43';
    for(let bx=x+16;bx<x+p.width-8;bx+=35)ctx.fillRect(bx,p.y+22,8,5);
  }
}
function drawCoin(c) {
  const x=Math.round(c.x-cameraX), y=Math.round(c.y+Math.sin((frame+c.x)*.08)*3);
  ctx.fillStyle='#d89c39';ctx.fillRect(x-7,y-9,14,18);
  ctx.fillStyle='#ffe18a';ctx.fillRect(x-5,y-8,9,15);
  ctx.fillStyle='#fff3c2';ctx.fillRect(x-3,y-5,3,7);
}
function drawCrystal(c) {
  const x=Math.round(c.x-cameraX), y=Math.round(c.y+Math.sin(frame*.07)*3);
  ctx.fillStyle='#7898d5';ctx.beginPath();ctx.moveTo(x,y-18);ctx.lineTo(x+13,y-4);ctx.lineTo(x+8,y+16);ctx.lineTo(x-8,y+16);ctx.lineTo(x-13,y-4);ctx.closePath();ctx.fill();
  ctx.fillStyle='#c8e8ff';ctx.beginPath();ctx.moveTo(x,y-14);ctx.lineTo(x+4,y-3);ctx.lineTo(x,y+10);ctx.lineTo(x-4,y-3);ctx.closePath();ctx.fill();
}
function drawEnemies() {
  for(const e of LEVEL.enemies){if(!e.alive)continue;const x=Math.round(e.x-cameraX),y=e.y;
    ctx.fillStyle='#755e83';ctx.fillRect(x+3,y+8,22,17);ctx.fillRect(x,y+14,28,10);
    ctx.fillStyle='#a68bb2';ctx.fillRect(x+5,y+4,18,12);
    ctx.fillStyle='#fff';ctx.fillRect(x+7,y+12,5,6);ctx.fillRect(x+17,y+12,5,6);
    ctx.fillStyle='#30394b';ctx.fillRect(x+9,y+14,2,3);ctx.fillRect(x+19,y+14,2,3);
    ctx.fillStyle='#57455f';ctx.fillRect(x+5,y+25,5,3);ctx.fillRect(x+19,y+25,5,3);
  }
}
function drawSpikes(){for(const s of LEVEL.spikes){const x=s.x-cameraX;ctx.fillStyle='#8d8d83';for(let i=0;i<s.width;i+=14){ctx.beginPath();ctx.moveTo(x+i,s.y+s.height);ctx.lineTo(x+i+7,s.y);ctx.lineTo(x+i+14,s.y+s.height);ctx.fill();}}}
function drawGoal(){const x=LEVEL.width-55-cameraX;ctx.fillStyle='#765d82';ctx.fillRect(x,350,8,125);ctx.fillStyle='#f3d47b';ctx.fillRect(x-5,340,18,18);ctx.fillStyle='#fff0b8';ctx.fillRect(x-1,344,8,8);ctx.fillStyle='#8ab47b';ctx.fillRect(x-22,470,52,5);}
function render(){drawBackground();drawPlatforms();drawSpikes();drawGoal();LEVEL.coins.forEach(c=>{if(!c.taken)drawCoin(c)});if(!LEVEL.crystal.taken)drawCrystal(LEVEL.crystal);drawEnemies();player.draw(ctx,cameraX,frame);}
function loop(){if(!running)return;update();render();animationId=requestAnimationFrame(loop);}

window.addEventListener('keydown',e=>{
  if(['ArrowLeft','ArrowRight','ArrowUp',' ','a','A','d','D','w','W'].includes(e.key))e.preventDefault();
  if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')keys.left=true;
  if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')keys.right=true;
  if((e.key===' '||e.key==='ArrowUp'||e.key.toLowerCase()==='w')&&!e.repeat)jumpQueued=true;
});
window.addEventListener('keyup',e=>{
  if(e.key==='ArrowLeft'||e.key.toLowerCase()==='a')keys.left=false;
  if(e.key==='ArrowRight'||e.key.toLowerCase()==='d')keys.right=false;
});
window.addEventListener('blur',()=>{keys.left=false;keys.right=false;});

document.getElementById('startButton').addEventListener('click',startGame);
document.getElementById('restartButton').addEventListener('click',startGame);
document.getElementById('playAgainButton').addEventListener('click',startGame);
document.getElementById('homeButton').addEventListener('click',()=>{running=false;if(animationId)cancelAnimationFrame(animationId);showScreen(startScreen);});
document.getElementById('soundButton').addEventListener('click',e=>{soundOn=!soundOn;e.currentTarget.textContent=soundOn?'♫ Som: ligado':'♫ Som: desligado';});

resetLevel();render();
