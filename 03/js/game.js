// game.js — conecta as telas, lê os comandos e atualiza o mundo a cada quadro.
// O canvas tem resolução baixa (480x270) e desenha coordenadas maiores para criar pixels grandes.
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;
ctx.scale(0.5, 0.5); // comprime o desenho lógico 960x540 na resolução interna 480x270.
const VIEW_WIDTH = 960;
const VIEW_HEIGHT = 540;

const startScreen = document.getElementById('startScreen');
const gameScreen = document.getElementById('gameScreen');
const endScreen = document.getElementById('endScreen');
const message = document.getElementById('message');
const keys = { left: false, right: false };

let player;
let cameraX = 0;
let coins = 0;
let lives = 3;
let frame = 0;
let running = false;
let animationId = null;
let soundOn = true;
let jumpQueued = false;
let collectedCrystal = false;
let currentLevelIndex = 0;
let wonLevel = false;
let selectedCharacter = 'nino';
let LEVEL = LEVELS[currentLevelIndex];

const ui = {
  lives: document.getElementById('livesValue'),
  coins: document.getElementById('coinsValue'),
  crystals: document.getElementById('crystalsValue'),
  playerName: document.getElementById('playerNameValue')
};

// Atualiza os números e o nome que aparecem na parte superior do jogo.
function updateHud() {
  ui.lives.textContent = lives;
  ui.coins.textContent = coins;
  ui.crystals.textContent = `${collectedCrystal ? 1 : 0}/1`;
  ui.playerName.textContent = selectedCharacter === 'nina' ? 'NINA' : 'NINO';
  document.getElementById('levelNumber').textContent = `FASE ${currentLevelIndex + 1}/${LEVELS.length}`;
  document.getElementById('levelTitle').textContent = LEVEL.name;
}

// Prepara o início da fase: posiciona o personagem e reinicia os itens coletáveis.
function resetLevel() {
  LEVEL = LEVELS[currentLevelIndex];
  player = new Player(LEVEL.start.x, LEVEL.start.y, selectedCharacter);
  cameraX = 0;
  coins = 0;
  lives = 3;
  frame = 0;
  collectedCrystal = false;
  LEVEL.coins.forEach(coin => { coin.taken = false; });
  LEVEL.crystal.taken = false;
  LEVEL.enemies.forEach(enemy => { enemy.alive = true; enemy.direction = 1; });
  updateHud();
}

// Esconde todas as telas e mostra apenas a tela solicitada.
function showScreen(screen) {
  [startScreen, gameScreen, endScreen].forEach(item => item.classList.add('hidden'));
  screen.classList.remove('hidden');
}

// Inicia o jogo com o personagem escolhido no menu.
function startGame() {
  if (animationId) cancelAnimationFrame(animationId);
  resetLevel();
  showScreen(gameScreen);
  running = true;
  message.classList.add('hidden');
  loop();
}

// Mostra a tela de resultado quando a fase é concluída ou quando as vidas acabam.
function finishGame(won) {
  running = false;
  wonLevel = won;
  if (animationId) cancelAnimationFrame(animationId);
  document.getElementById('endSymbol').textContent = won ? '✦' : '♡';
  document.getElementById('endEyebrow').textContent = won ? (currentLevelIndex === LEVELS.length - 1 ? 'ELDORIA RESTAURADA' : 'CRISTAL RECUPERADO') : 'FIM DE JOGO';
  document.getElementById('endTitle').textContent = won ? (currentLevelIndex === LEVELS.length - 1 ? 'VOCÊ SALVOU ELDORIA!' : 'MUNDO CONCLUÍDO!') : 'NÃO DESISTA!';
  const heroName = selectedCharacter === 'nina' ? 'Nina' : 'Nino';
  document.getElementById('endText').textContent = won
    ? (currentLevelIndex === LEVELS.length - 1 ? `${heroName} recuperou todos os cristais. A magia voltou ao reino!` : 'O cristal voltou a brilhar. Um novo mundo espera por você!')
    : `${heroName} precisa de mais uma tentativa para continuar a aventura.`;
  document.getElementById('finalCoins').textContent = coins;
  document.getElementById('endButtonLabel').textContent = won ? (currentLevelIndex === LEVELS.length - 1 ? 'JOGAR NOVAMENTE' : 'PRÓXIMO MUNDO') : 'TENTAR NOVAMENTE';
  showScreen(endScreen);
}

// Diminui uma vida ao tocar em um perigo e dá alguns instantes de proteção.
function hurtPlayer() {
  if (player.invulnerable > 0) return;
  lives--;
  updateHud();
  if (lives <= 0) { finishGame(false); return; }
  player.invulnerable = 100;
  player.vy = -7;
  player.x = Math.max(25, player.x - player.facing * 35);
}

// Atualiza física, inimigos, moedas, cristais e a posição da câmera.
function update() {
  frame++;
  if (jumpQueued) { player.jump(); jumpQueued = false; }
  player.update(keys, LEVEL.platforms, LEVEL.width);

  if (player.y > VIEW_HEIGHT + 100) {
    hurtPlayer();
    if (lives > 0) { player.x = Math.max(30, player.x - 80); player.y = 300; player.vy = 0; }
  }

  // Inimigos andam de um lado para o outro dentro de uma área definida na fase.
  for (const enemy of LEVEL.enemies) {
    if (!enemy.alive) continue;
    enemy.x += enemy.speed * enemy.direction;
    if (enemy.x < enemy.min || enemy.x + enemy.width > enemy.max) enemy.direction *= -1;
    const hit = player.x < enemy.x + enemy.width && player.x + player.width > enemy.x && player.y < enemy.y + enemy.height && player.y + player.height > enemy.y;
    if (hit) {
      if (player.vy > 1 && player.y + player.height - enemy.y < 19) {
        enemy.alive = false;
        player.vy = -7;
      } else hurtPlayer();
    }
  }

  // Espinhos causam dano quando o personagem encosta neles.
  for (const spike of LEVEL.spikes) {
    if (player.x < spike.x + spike.width && player.x + player.width > spike.x && player.y + player.height > spike.y && player.y < spike.y + spike.height) hurtPlayer();
  }

  // Coleta moedas quando Nino ou Nina chegam perto delas.
  for (const coin of LEVEL.coins) {
    if (coin.taken) continue;
    const dx = player.x + player.width / 2 - coin.x;
    const dy = player.y + player.height / 2 - coin.y;
    if (Math.hypot(dx, dy) < 29) { coin.taken = true; coins++; updateHud(); }
  }

  // O cristal principal precisa ser coletado antes de chegar ao fim da fase.
  const crystal = LEVEL.crystal;
  if (!crystal.taken && player.x < crystal.x + crystal.width && player.x + player.width > crystal.x && player.y < crystal.y + crystal.height && player.y + player.height > crystal.y) {
    crystal.taken = true;
    collectedCrystal = true;
    updateHud();
  }

  cameraX = Math.max(0, Math.min(LEVEL.width - VIEW_WIDTH, player.x - VIEW_WIDTH * 0.38));
  if (player.x > LEVEL.width - 75) {
    if (collectedCrystal) finishGame(true);
    else {
      player.x = LEVEL.width - 110;
      message.textContent = 'ENCONTRE O CRISTAL!';
      message.classList.remove('hidden');
      setTimeout(() => message.classList.add('hidden'), 1200);
    }
  }
}

// Fundo em blocos e formas quadradas: mantém a aparência retrô e combina com o canvas de baixa resolução.
function drawBackground() {
  const p = LEVEL.palette;
  ctx.fillStyle = p.sky1; ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT / 2);
  ctx.fillStyle = p.sky2; ctx.fillRect(0, VIEW_HEIGHT / 2, VIEW_WIDTH, VIEW_HEIGHT / 2);

  // Sol ou lua e nuvens desenhados com retângulos, sem gradientes suaves.
  ctx.fillStyle = p.accent;
  ctx.fillRect(760 - cameraX * 0.13, 65, 48, 16);
  ctx.fillRect(776 - cameraX * 0.13, 49, 16, 16);
  ctx.fillStyle = '#f8fff0';
  ctx.fillRect(245 - cameraX * 0.1, 110, 64, 12);
  ctx.fillRect(261 - cameraX * 0.1, 98, 32, 12);

  // Morros ao fundo em degraus para parecerem montanhas de pixel art.
  ctx.fillStyle = p.hill;
  for (let i = 0; i < 8; i++) {
    const x = i * 190 - (cameraX * 0.25 % 190) - 25;
    ctx.fillRect(x, 390, 150, 100);
    ctx.fillRect(x + 24, 360, 102, 30);
    ctx.fillRect(x + 48, 340, 55, 20);
  }

  // Decoração temática de cada mundo.
  for (let i = 0; i < 14; i++) {
    const x = i * 180 + 40 - cameraX * 0.52;
    if (LEVEL.decorations === 'trees') {
      ctx.fillStyle = '#745b49'; ctx.fillRect(x + 20, 310, 17, 135);
      ctx.fillStyle = i % 2 ? '#5f9b70' : '#70ad78';
      ctx.fillRect(x, 265, 58, 70); ctx.fillRect(x + 8, 245, 43, 75); ctx.fillRect(x - 7, 290, 72, 45);
    } else if (LEVEL.decorations === 'ice') {
      ctx.fillStyle = '#e9fbff'; ctx.fillRect(x + 15, 290, 12, 150); ctx.fillRect(x + 2, 290, 38, 12); ctx.fillRect(x + 9, 265, 24, 25);
    } else if (LEVEL.decorations === 'lava') {
      ctx.fillStyle = '#4d354b'; ctx.fillRect(x + 15, 280, 28, 160);
      ctx.fillStyle = '#e9824f'; ctx.fillRect(x + 5, 300, 10, 18); ctx.fillRect(x + 42, 330, 9, 16);
    } else if (LEVEL.decorations === 'clouds') {
      ctx.fillStyle = '#f5fbff'; ctx.fillRect(x, 300, 70, 18); ctx.fillRect(x + 15, 285, 40, 18); ctx.fillRect(x + 25, 273, 20, 12);
    } else {
      ctx.fillStyle = '#51445f'; ctx.fillRect(x + 8, 260, 55, 180); ctx.fillRect(x - 2, 245, 75, 18);
      ctx.fillStyle = '#e4c5ff'; ctx.fillRect(x + 20, 295, 8, 20); ctx.fillRect(x + 45, 295, 8, 20);
    }
  }

  // Pequenos pontos luminosos simulam estrelas quadradas.
  for (let i = 0; i < 20; i++) {
    const x = (i * 71 + frame * 0.22) % VIEW_WIDTH;
    ctx.fillStyle = i % 2 ? '#fff2c8' : '#f7ffdf';
    ctx.fillRect(x, 120 + (i * 43) % 260, 4, 4);
  }
}

// Desenha o chão e as plataformas com bordas em blocos.
function drawPlatforms() {
  for (const platform of LEVEL.platforms) {
    const x = Math.round(platform.x - cameraX);
    if (x + platform.width < 0 || x > VIEW_WIDTH) continue;
    ctx.fillStyle = LEVEL.palette.ground; ctx.fillRect(x, platform.y, platform.width, platform.height);
    ctx.fillStyle = LEVEL.palette.grass; ctx.fillRect(x, platform.y, platform.width, 9);
    ctx.fillStyle = LEVEL.palette.accent; ctx.fillRect(x + 4, platform.y + 2, Math.max(0, platform.width - 8), 3);
    ctx.fillStyle = '#ffffff';
    for (let bx = x + 16; bx < x + platform.width - 8; bx += 35) ctx.fillRect(bx, platform.y + 22, 8, 5);
  }
}

// Moedas quadradas com brilho, desenhadas em tamanho grande para ficarem fáceis de enxergar.
function drawCoin(coin) {
  const x = Math.round(coin.x - cameraX);
  const y = Math.round(coin.y + Math.sin((frame + coin.x) * 0.08) * 2);
  ctx.fillStyle = '#a96d25'; ctx.fillRect(x - 8, y - 9, 16, 18);
  ctx.fillStyle = '#ffe18a'; ctx.fillRect(x - 5, y - 7, 10, 14);
  ctx.fillStyle = '#fff8d4'; ctx.fillRect(x - 3, y - 5, 3, 6);
}

// Cristal que representa o objetivo principal da fase.
function drawCrystal(crystal) {
  const x = Math.round(crystal.x - cameraX);
  const y = Math.round(crystal.y + Math.sin(frame * 0.07) * 2);
  ctx.fillStyle = LEVEL.palette.accent;
  ctx.fillRect(x - 7, y - 18, 14, 8); ctx.fillRect(x - 12, y - 10, 24, 18); ctx.fillRect(x - 7, y + 8, 14, 8);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3, y - 12, 5, 15);
}

// Inimigos simples em pixel art.
function drawEnemies() {
  for (const enemy of LEVEL.enemies) {
    if (!enemy.alive) continue;
    const x = Math.round(enemy.x - cameraX), y = enemy.y;
    ctx.fillStyle = LEVEL.decorations === 'lava' ? '#bd604c' : LEVEL.decorations === 'ice' ? '#6d9fc2' : '#755e83';
    ctx.fillRect(x + 3, y + 8, 24, 18); ctx.fillRect(x, y + 14, 30, 11);
    ctx.fillStyle = '#ffffff'; ctx.fillRect(x + 7, y + 12, 5, 6); ctx.fillRect(x + 19, y + 12, 5, 6);
    ctx.fillStyle = '#30394b'; ctx.fillRect(x + 9, y + 14, 2, 3); ctx.fillRect(x + 21, y + 14, 2, 3);
    ctx.fillStyle = '#493b55'; ctx.fillRect(x + 5, y + 27, 6, 3); ctx.fillRect(x + 21, y + 27, 6, 3);
  }
}

// Espinhos do cenário.
function drawSpikes() {
  for (const spike of LEVEL.spikes) {
    const x = spike.x - cameraX;
    ctx.fillStyle = LEVEL.palette.accent;
    for (let i = 0; i < spike.width; i += 14) {
      ctx.fillRect(x + i + 5, spike.y, 5, 7);
      ctx.fillRect(x + i + 2, spike.y + 7, 11, 6);
      ctx.fillRect(x + i, spike.y + 13, 14, 5);
    }
  }
}

// Bandeira no fim do caminho.
function drawGoal() {
  const x = LEVEL.width - 55 - cameraX;
  ctx.fillStyle = '#765d82'; ctx.fillRect(x, 350, 8, 125);
  ctx.fillStyle = LEVEL.palette.accent; ctx.fillRect(x - 5, 340, 18, 18);
  ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 1, 344, 8, 8);
  ctx.fillStyle = LEVEL.palette.grass; ctx.fillRect(x - 22, 470, 52, 5);
}

// Junta todos os desenhos da fase em uma única cena.
function render() {
  drawBackground();
  drawPlatforms();
  drawSpikes();
  drawGoal();
  LEVEL.coins.forEach(coin => { if (!coin.taken) drawCoin(coin); });
  if (!LEVEL.crystal.taken) drawCrystal(LEVEL.crystal);
  drawEnemies();
  player.draw(ctx, cameraX, frame);
}

// Loop principal: atualiza a lógica e redesenha a tela continuamente.
function loop() {
  if (!running) return;
  update();
  render();
  if (running) animationId = requestAnimationFrame(loop);
}

// Seleção do personagem no menu. O cartão escolhido ganha uma borda destacada.
function chooseCharacter(character) {
  selectedCharacter = character;
  const ninoButton = document.getElementById('chooseNino');
  const ninaButton = document.getElementById('chooseNina');
  ninoButton.classList.toggle('selected', character === 'nino');
  ninaButton.classList.toggle('selected', character === 'nina');
  ninoButton.setAttribute('aria-pressed', String(character === 'nino'));
  ninaButton.setAttribute('aria-pressed', String(character === 'nina'));
  document.getElementById('characterDescription').textContent = character === 'nina'
    ? 'Nina usa seu capuz lilás e amuleto para explorar Eldoria.'
    : 'Nino usa seu capuz verde e amuleto para explorar Eldoria.';
}

// Teclas do teclado: setas ou A/D movimentam; Espaço, W ou seta para cima pulam.
window.addEventListener('keydown', event => {
  if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' ', 'a', 'A', 'd', 'D', 'w', 'W'].includes(event.key)) event.preventDefault();
  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') keys.left = true;
  if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') keys.right = true;
  if ((event.key === ' ' || event.key === 'ArrowUp' || event.key.toLowerCase() === 'w') && !event.repeat) jumpQueued = true;
});
window.addEventListener('keyup', event => {
  if (event.key === 'ArrowLeft' || event.key.toLowerCase() === 'a') keys.left = false;
  if (event.key === 'ArrowRight' || event.key.toLowerCase() === 'd') keys.right = false;
});
window.addEventListener('blur', () => { keys.left = false; keys.right = false; });

document.getElementById('chooseNino').addEventListener('click', () => chooseCharacter('nino'));
document.getElementById('chooseNina').addEventListener('click', () => chooseCharacter('nina'));
document.getElementById('startButton').addEventListener('click', () => { currentLevelIndex = 0; startGame(); });
document.getElementById('restartButton').addEventListener('click', startGame);
document.getElementById('playAgainButton').addEventListener('click', () => {
  if (wonLevel) currentLevelIndex = (currentLevelIndex + 1) % LEVELS.length;
  startGame();
});
document.getElementById('homeButton').addEventListener('click', () => {
  running = false;
  if (animationId) cancelAnimationFrame(animationId);
  showScreen(startScreen);
});
document.getElementById('soundButton').addEventListener('click', event => {
  soundOn = !soundOn;
  event.currentTarget.textContent = soundOn ? '♫ Som: ligado' : '♫ Som: desligado';
});

// Prepara a primeira cena e deixa o menu pronto para a escolha do personagem.
chooseCharacter('nino');
resetLevel();
render();
