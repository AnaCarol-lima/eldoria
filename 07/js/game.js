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
const shopScreen = document.getElementById('shopScreen');
const mapScreen = document.getElementById('mapScreen');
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
let maxUnlockedLevel = 0;
let wonLevel = false;
let selectedCharacter = 'nino';
let totalCoins = 0;
let ownedItems = new Set();
let equippedPet = 'none';
let equippedOutfit = 'none';
let shopCategory = 'pets';
let LEVEL = LEVELS[currentLevelIndex];

// Progresso salvo no navegador: as chaves não somem quando o jogador troca de fase.
const PROGRESS_STORAGE_KEY = 'eldoria-progress-v2';
let collectedKeyIds = new Set();
let keysCount = 0;
let petUnlocked = false;
let secretMapUnlocked = false;
let lumaUnlocked = false;
let floatingTexts = [];
let achievementTimer = null;

try {
  const saved = JSON.parse(localStorage.getItem(PROGRESS_STORAGE_KEY) || '{}');
  collectedKeyIds = new Set(saved.collectedKeyIds || []);
  keysCount = collectedKeyIds.size;
  totalCoins = Number(saved.totalCoins || 0);
  selectedCharacter = saved.selectedCharacter || 'nino';
  ownedItems = new Set(saved.ownedItems || []);
  equippedPet = saved.equippedPet || 'none';
  equippedOutfit = saved.equippedOutfit || 'none';
  maxUnlockedLevel = Math.max(0, Math.min(4, Number(saved.maxUnlockedLevel || 0)));
} catch (error) {
  // Se o navegador bloquear o armazenamento, o jogo continua funcionando normalmente.
}

const SHOP_ITEMS = {
  pets: [
    { id:'pet-pip', name:'Pip, o companheiro', emoji:'🐾', description:'O amiguinho roxo que acompanha sua jornada.', cost:0, keys:3 },
    { id:'pet-fox', name:'Faísca, a raposinha', emoji:'🦊', description:'Uma raposinha curiosa e veloz.', cost:35, keys:6 },
    { id:'pet-crystal', name:'Cristalito', emoji:'🐉', description:'Um dragãozinho com escamas de cristal.', cost:80, keys:12 },
    { id:'pet-gold', name:'Sol, a corujinha', emoji:'🦉', description:'Uma coruja dourada muito rara.', cost:120, keys:18 }
  ],
  characters: [
    { id:'character-nino', name:'Nino', emoji:'🧝', description:'Guardião aprendiz · sempre disponível.', cost:0, keys:0, character:'nino' },
    { id:'character-nina', name:'Nina', emoji:'🧙‍♀️', description:'Exploradora mágica · sempre disponível.', cost:0, keys:0, character:'nina' },
    { id:'character-luma', name:'Luma', emoji:'✨', description:'Guardiã da luz · desbloqueada com 9 chaves.', cost:0, keys:9, character:'luma' },
    { id:'character-ayla', name:'Ayla', emoji:'🌙', description:'Guardião das estrelas · personagem especial.', cost:0, keys:15, character:'ayla' },
    { id:'character-theo', name:'Theo', emoji:'🛡️', description:'Explorador dourado · personagem lendário.', cost:0, keys:18, character:'theo' }
  ],
  outfits: [
    { id:'outfit-glitter', name:'Capa Glitter', emoji:'✨', description:'Uma capa que brilha com pequenas estrelas.', cost:25, keys:3 },
    { id:'outfit-crown', name:'Coroa Real', emoji:'👑', description:'Uma coroa para aventureiros da realeza.', cost:45, keys:6 },
    { id:'outfit-crystal', name:'Armadura de Cristal', emoji:'💎', description:'Um traje inspirado no mundo cristalino.', cost:70, keys:12 },
    { id:'outfit-gold', name:'Traje Dourado', emoji:'🌟', description:'Uma roupa especial do Mundo de Ouro.', cost:90, keys:15 }
  ]
};

const SECRET_WORLDS = [
  { index:5, name:'Jardim das Fadas', emoji:'🧚', keys:6 },
  { index:6, name:'Mundo Glitter', emoji:'✨', keys:9 },
  { index:7, name:'Mundo de Pirita', emoji:'🌟', keys:12 },
  { index:8, name:'Mundo de Cristal', emoji:'💎', keys:15 },
  { index:9, name:'Mundo de Ouro', emoji:'👑', keys:18 }
];

function saveProgress() {
  try {
    localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify({
      collectedKeyIds: [...collectedKeyIds], totalCoins,
      ownedItems: [...ownedItems], equippedPet, equippedOutfit, selectedCharacter, maxUnlockedLevel
    }));
  } catch (error) {
    // O jogo continua jogável mesmo sem armazenamento local.
  }
}

function refreshUnlocks() {
  petUnlocked = keysCount >= 3;
  secretMapUnlocked = keysCount >= 6;
  lumaUnlocked = keysCount >= 9;
  if (petUnlocked && !ownedItems.has('pet-pip')) ownedItems.add('pet-pip');
  if (lumaUnlocked) ownedItems.add('character-luma');
  if (keysCount >= 15) ownedItems.add('character-ayla');
  if (keysCount >= 18) ownedItems.add('character-theo');
  if (!petUnlocked) equippedPet = 'none';
  else if (equippedPet === 'none') equippedPet = 'pet-pip';
  document.getElementById('chooseLuma').classList.toggle('hidden', !lumaUnlocked);
  document.getElementById('chooseAyla').classList.toggle('hidden', keysCount < 15);
  document.getElementById('chooseTheo').classList.toggle('hidden', keysCount < 18);
  document.getElementById('achievementStatus').textContent =
    `CHAVES: ${keysCount} · ${petUnlocked ? 'PET PIP' : '3: PET'} · ${secretMapUnlocked ? 'JARDIM SECRETO' : '6: MAPA EXTRA'} · ${lumaUnlocked ? 'LUMA' : '9: NOVA PERSONAGEM'}`;
  renderSecretWorldButtons();
  saveProgress();
}

function renderSecretWorldButtons() {
  const container = document.getElementById('secretWorldButtons');
  if (!container) return;
  container.innerHTML = SECRET_WORLDS.map(world => {
    const unlocked = keysCount >= world.keys;
    return `<button class="secret-world-button ${unlocked ? 'unlocked' : ''}" data-world="${world.index}" ${unlocked ? '' : 'disabled'}>
      ${world.emoji} ${world.name}<br><small>${unlocked ? 'ENTRAR NO PORTAL' : `🔒 ${world.keys} chaves`}</small>
    </button>`;
  }).join('');
}

function renderWorldMap() {
  const container = document.getElementById('mapNodes');
  if (!container) return;
  const mainWorlds = [
    { name:'Floresta Encantada', emoji:'🌳', subtitle:'O começo da jornada' },
    { name:'Reino Congelado', emoji:'❄️', subtitle:'Uma terra de gelo' },
    { name:'Cavernas de Lava', emoji:'🌋', subtitle:'Calor e coragem' },
    { name:'Ilhas Flutuantes', emoji:'☁️', subtitle:'Acima das nuvens' },
    { name:'Castelo das Sombras', emoji:'🏰', subtitle:'O último cristal' }
  ];
  container.innerHTML = mainWorlds.map((world, index) => {
    const unlocked = index <= maxUnlockedLevel;
    const completed = index < maxUnlockedLevel;
    return `<button class="map-node ${unlocked ? 'unlocked' : 'locked'} ${completed ? 'completed' : ''}" data-map-level="${index}" ${unlocked ? '' : 'disabled'}>
      <span class="map-node-icon">${unlocked ? world.emoji : '🔒'}</span><strong>${index + 1}. ${world.name}</strong><small>${completed ? '✓ CONCLUÍDO' : unlocked ? world.subtitle : 'BLOQUEADO'}</small>
    </button>`;
  }).join('');
  renderSecretWorldButtons();
}

function renderShop() {
  const wallet = document.getElementById('bankCoinsValue');
  if (!wallet) return;
  wallet.textContent = totalCoins;
  document.getElementById('shopKeysValue').textContent = keysCount;
  document.querySelectorAll('[data-shop-tab]').forEach(button => {
    button.classList.toggle('selected', button.dataset.shopTab === shopCategory);
  });
  const items = SHOP_ITEMS[shopCategory];
  document.getElementById('shopItems').innerHTML = items.map(item => {
    const owned = ownedItems.has(item.id);
    const unlocked = keysCount >= item.keys;
    const equipped = item.id === equippedPet || item.id === equippedOutfit ||
      (item.character && item.character === selectedCharacter);
    const label = equipped ? 'Equipado ✓' : owned ? 'Equipar' : !unlocked ? `🔒 ${item.keys} chaves` : `Comprar · ${item.cost} 🪙`;
    const disabled = !unlocked || (!owned && totalCoins < item.cost) || equipped;
    return `<article class="shop-card"><span class="shop-emoji">${item.emoji}</span><strong>${item.name}</strong><small>${item.description}<br>Requisito: ${item.keys} chaves</small><button data-shop-item="${item.id}" ${disabled ? 'disabled' : ''}>${label}</button></article>`;
  }).join('');
}

function handleShopItem(itemId) {
  const item = Object.values(SHOP_ITEMS).flat().find(entry => entry.id === itemId);
  if (!item || keysCount < item.keys) return;
  const alreadyOwned = ownedItems.has(item.id);
  if (!alreadyOwned) {
    if (totalCoins < item.cost) {
      document.getElementById('shopFeedback').textContent = 'Você ainda não tem moedas suficientes. Complete fases para juntar mais!';
      return;
    }
    totalCoins -= item.cost;
    ownedItems.add(item.id);
  }
  if (item.character) {
    selectedCharacter = item.character;
    chooseCharacter(item.character);
  } else if (item.id.startsWith('pet-')) {
    equippedPet = item.id;
  } else if (item.id.startsWith('outfit-')) {
    equippedOutfit = item.id;
  }
  saveProgress();
  document.getElementById('shopFeedback').textContent = `${item.name} ${alreadyOwned ? 'equipado' : 'desbloqueado e equipado'}! ✨`;
  renderShop();
}

function showFloatingText(text, x, y, color = '#fff4a3') {
  floatingTexts.push({ text, x, y, color, life: 55 });
}

function showAchievement(text) {
  const toast = document.getElementById('achievementToast');
  toast.textContent = text;
  toast.classList.remove('hidden');
  if (achievementTimer) clearTimeout(achievementTimer);
  achievementTimer = setTimeout(() => toast.classList.add('hidden'), 2600);
}

function collectKey(key) {
  if (key.taken) return;
  key.taken = true;
  if (collectedKeyIds.has(key.id)) return;
  collectedKeyIds.add(key.id);
  keysCount = collectedKeyIds.size;
  saveProgress();
  refreshUnlocks();
  updateHud();
  playKeySound();
  showFloatingText('CHAVE +1', key.x, key.y - 15, '#ffe58a');

  if (keysCount === 3) showAchievement('CONQUISTA! PET PIP DESBLOQUEADO!');
  if (keysCount === 6) showAchievement('MAPA SECRETO DESBLOQUEADO!');
  if (keysCount === 9) showAchievement('NOVA AVENTUREIRA DESBLOQUEADA: LUMA!');
}

// ÁUDIO: os efeitos são sintetizados pelo navegador, então não precisamos de arquivos MP3.
let audioContext = null;
let musicTimer = null;
let musicStep = 0;

function initAudio() {
  const AudioEngine = window.AudioContext || window.webkitAudioContext;
  if (!AudioEngine) return false;
  if (!audioContext) audioContext = new AudioEngine();
  if (audioContext.state === 'suspended') audioContext.resume();
  return true;
}

// Toca uma nota curta. Osciladores simples dão um som retrô de videogame.
function playTone(frequency, duration = 0.12, wave = 'square', volume = 0.035) {
  if (!soundOn || !initAudio()) return;
  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();
  oscillator.type = wave;
  oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
  gain.gain.setValueAtTime(volume, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, audioContext.currentTime + duration);
  oscillator.connect(gain);
  gain.connect(audioContext.destination);
  oscillator.start();
  oscillator.stop(audioContext.currentTime + duration);
}

// "Plim!" em duas notas ascendentes quando uma moeda ou prêmio é coletado.
function playCoinSound() {
  playTone(880, 0.09, 'square', 0.045);
  if (soundOn) setTimeout(() => playTone(1320, 0.13, 'square', 0.035), 65);
}

function playBumpSound() {
  playTone(190, 0.09, 'triangle', 0.045);
}

function playJumpSound() {
  playTone(420, 0.08, 'square', 0.018);
}

function playKeySound() {
  playTone(660, 0.12, 'triangle', 0.04);
  if (soundOn) setTimeout(() => playTone(990, 0.2, 'triangle', 0.04), 85);
}

// Pequena melodia em loop para dar vida aos mundos.
function startMusic() {
  if (!soundOn || musicTimer !== null || !initAudio()) return;
  const melody = [392, 494, 587, 494, 440, 523, 659, 523, 392, 494, 587, 784, 659, 587, 494, 440];
  musicStep = 0;
  musicTimer = setInterval(() => {
    if (!soundOn) return;
    playTone(melody[musicStep % melody.length], 0.18, 'square', 0.009);
    musicStep++;
  }, 230);
}

function stopMusic() {
  if (musicTimer !== null) {
    clearInterval(musicTimer);
    musicTimer = null;
  }
}

const ui = {
  lives: document.getElementById('livesValue'),
  coins: document.getElementById('coinsValue'),
  crystals: document.getElementById('crystalsValue'),
  playerName: document.getElementById('playerNameValue'),
  keys: document.getElementById('keysValue')
};

// Atualiza os números e o nome que aparecem na parte superior do jogo.
function updateHud() {
  ui.lives.textContent = lives;
  ui.coins.textContent = coins;
  ui.crystals.textContent = `${collectedCrystal ? 1 : 0}/1`;
  ui.playerName.textContent = selectedCharacter.toUpperCase();
  ui.keys.textContent = keysCount;
  document.getElementById('levelNumber').textContent = currentLevelIndex < 5 ? `FASE ${currentLevelIndex + 1}/5` : 'MUNDO SECRETO';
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
  LEVEL.keys.forEach(key => { key.taken = collectedKeyIds.has(key.id); });
  LEVEL.crystal.taken = false;
  floatingTexts = [];
  LEVEL.enemies.forEach(enemy => { enemy.alive = true; enemy.direction = 1; });
  LEVEL.blocks.forEach(block => { block.hits = 0; block.used = false; });
  updateHud();
}

// Esconde todas as telas e mostra apenas a tela solicitada.
function showScreen(screen) {
  [startScreen, gameScreen, endScreen, shopScreen, mapScreen].forEach(item => item.classList.add('hidden'));
  screen.classList.remove('hidden');
}

// Inicia o jogo com o personagem escolhido no menu.
function startGame() {
  refreshUnlocks();
  if (soundOn) startMusic();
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
  stopMusic();
  wonLevel = won;
  if (won) { totalCoins += coins; if (currentLevelIndex < 5) maxUnlockedLevel = Math.max(maxUnlockedLevel, Math.min(4, currentLevelIndex + 1)); saveProgress(); renderWorldMap(); }
  if (animationId) cancelAnimationFrame(animationId);
  document.getElementById('endSymbol').textContent = won ? '✦' : '♡';
  document.getElementById('endEyebrow').textContent = won ? (currentLevelIndex >= 4 ? 'MUNDO CONCLUÍDO' : 'CRISTAL RECUPERADO') : 'FIM DE JOGO';
  document.getElementById('endTitle').textContent = won ? (currentLevelIndex >= 4 ? 'VOCÊ CONSEGUIU!' : 'MUNDO CONCLUÍDO!') : 'NÃO DESISTA!';
  const heroName = selectedCharacter.charAt(0).toUpperCase() + selectedCharacter.slice(1);
  document.getElementById('endText').textContent = won
    ? (currentLevelIndex >= 4 ? `${heroName} concluiu este mundo! Volte ao mapa para escolher outro caminho.` : 'O cristal voltou a brilhar. Um novo caminho foi revelado no mapa!')
    : `${heroName} precisa de mais uma tentativa para continuar a aventura.`;
  document.getElementById('finalCoins').textContent = coins;
  document.getElementById('endButtonLabel').textContent = won ? (currentLevelIndex >= 4 ? 'VOLTAR AO MAPA' : 'PRÓXIMA FASE') : 'TENTAR NOVAMENTE';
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
  floatingTexts.forEach(item => { item.y -= 0.65; item.life--; });
  floatingTexts = floatingTexts.filter(item => item.life > 0);
  if (jumpQueued) {
    if (player.jump()) playJumpSound();
    jumpQueued = false;
  }
  const previousPlayerY = player.y;
  player.update(keys, LEVEL.platforms, LEVEL.width);

  // Bater a cabeça em um bloco conta um toque. No segundo toque, ele libera moedas.
  for (const block of LEVEL.blocks) {
    const overlapsX = player.x + player.width > block.x && player.x < block.x + block.size;
    const hitFromBelow = player.vy < 0 && previousPlayerY >= block.y + block.size &&
      player.y <= block.y + block.size && overlapsX;
    if (hitFromBelow && !block.used) {
      block.hits++;
      player.y = block.y + block.size;
      player.vy = 1;
      playBumpSound();
      if (block.hits >= block.hitsRequired) {
        block.used = true;
        coins += block.rewardCoins;
        showFloatingText(`+${block.rewardCoins}`, block.x + block.size / 2, block.y - 8, '#fff078');
        playCoinSound();
        updateHud();
      } else {
        showFloatingText('MAIS 1!', block.x + block.size / 2, block.y - 8, '#ffffff');
      }
    }
  }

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
    if (Math.hypot(dx, dy) < 29) { coin.taken = true; coins++; playCoinSound(); updateHud(); }
  }

  // As chaves são colecionáveis especiais que contam para conquistas permanentes.
  for (const key of LEVEL.keys) {
    if (key.taken) continue;
    const dx = player.x + player.width / 2 - key.x;
    const dy = player.y + player.height / 2 - key.y;
    if (Math.hypot(dx, dy) < 31) collectKey(key);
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

// Desenha TODAS as plataformas como peças quadradas, inclusive o chão.
function drawPlatforms() {
  for (const platform of LEVEL.platforms) {
    const screenX = Math.round(platform.x - cameraX);
    if (screenX + platform.width < 0 || screenX > VIEW_WIDTH) continue;

    // Cada plataforma é montada com ladrilhos de 36x36 pixels.
    for (let bx = 0; bx < platform.width; bx += 36) {
      for (let by = 0; by < platform.height; by += 36) {
        const x = screenX + bx;
        const y = platform.y + by;
        ctx.fillStyle = LEVEL.palette.ground;
        ctx.fillRect(x, y, 36, 36);
        ctx.fillStyle = LEVEL.palette.grass;
        ctx.fillRect(x, y, 36, 8);
        ctx.fillStyle = LEVEL.palette.accent;
        ctx.fillRect(x + 4, y + 3, 8, 3);
        ctx.fillRect(x + 20, y + 3, 7, 3);
        ctx.fillStyle = '#00000018';
        ctx.fillRect(x + 32, y + 8, 4, 28);
        ctx.fillRect(x + 4, y + 30, 28, 4);
        // Pequenas marcas de pedra tornam os blocos diferentes entre si.
        ctx.fillStyle = '#ffffff22';
        if ((Math.floor(platform.x / 36) + Math.floor(bx / 36) + Math.floor(by / 36)) % 2 === 0) {
          ctx.fillRect(x + 8, y + 17, 7, 4);
        } else {
          ctx.fillRect(x + 22, y + 20, 6, 5);
        }
      }
    }
  }
}

// Blocos de prêmio: amarelos com ? ou azuis com cristal. Piscam após o primeiro toque.
function drawBlocks() {
  for (const block of LEVEL.blocks) {
    const x = Math.round(block.x - cameraX);
    const y = block.y;
    if (x < -40 || x > VIEW_WIDTH + 40) continue;
    if (block.used) {
      ctx.fillStyle = '#796b61';
      ctx.fillRect(x, y, block.size, block.size);
      ctx.fillStyle = '#a99a87';
      ctx.fillRect(x + 5, y + 5, block.size - 10, 5);
      ctx.fillStyle = '#554b49';
      ctx.fillRect(x + 7, y + 19, 22, 5);
    } else if (block.type === 'gem') {
      ctx.fillStyle = '#286d91'; ctx.fillRect(x, y, block.size, block.size);
      ctx.fillStyle = '#69d8e5'; ctx.fillRect(x + 4, y + 4, block.size - 8, block.size - 8);
      ctx.fillStyle = '#e9ffff'; ctx.fillRect(x + 13, y + 8, 10, 8);
      ctx.fillStyle = '#2586a5'; ctx.fillRect(x + 10, y + 17, 16, 10);
    } else {
      ctx.fillStyle = '#a86a24'; ctx.fillRect(x, y, block.size, block.size);
      ctx.fillStyle = block.hits === 1 ? '#ffdc68' : '#f5b938';
      ctx.fillRect(x + 4, y + 4, block.size - 8, block.size - 8);
      ctx.fillStyle = '#fff4c2';
      ctx.font = 'bold 25px monospace';
      ctx.fillText('?', x + 10, y + 27);
    }
    // Pequenos quadrados nos cantos reforçam o visual pixel art.
    ctx.fillStyle = '#fff4c2';
    ctx.fillRect(x + 3, y + 3, 4, 4);
    ctx.fillRect(x + block.size - 7, y + 3, 4, 4);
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

// Chave dourada em pixel art. As três chaves de cada mundo contam para as conquistas.
function drawKey(key) {
  const x = Math.round(key.x - cameraX);
  const y = Math.round(key.y + Math.sin(frame * 0.08 + key.x) * 2);
  if (x < -30 || x > VIEW_WIDTH + 30) return;
  ctx.fillStyle = '#a66b25';
  ctx.fillRect(x - 8, y - 4, 18, 8);
  ctx.fillRect(x + 5, y - 1, 8, 13);
  ctx.fillStyle = '#ffe58a';
  ctx.fillRect(x - 7, y - 7, 9, 14);
  ctx.fillRect(x + 1, y - 4, 17, 7);
  ctx.fillRect(x + 11, y + 2, 5, 8);
  ctx.fillStyle = '#fff9d6';
  ctx.fillRect(x - 5, y - 5, 3, 4);
}

// Texto flutuante para mostrar +2, +5 e chaves coletadas.
function drawFloatingTexts() {
  for (const item of floatingTexts) {
    ctx.globalAlpha = Math.min(1, item.life / 18);
    ctx.fillStyle = '#493b35';
    ctx.font = 'bold 22px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(item.text, Math.round(item.x - cameraX) + 2, Math.round(item.y) + 2);
    ctx.fillStyle = item.color;
    ctx.fillText(item.text, Math.round(item.x - cameraX), Math.round(item.y));
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'left';
}

// O pet equipado acompanha o jogador. Cada espécie tem uma cor e silhueta própria.
function drawPet() {
  if (!petUnlocked || equippedPet === 'none') return;
  const x = Math.round(player.x - cameraX - (player.facing === 1 ? 24 : -player.width - 8));
  const y = Math.round(player.y + 27 + Math.sin(frame * 0.12) * 2);
  if (equippedPet === 'pet-fox') {
    ctx.fillStyle = '#bd6b3c'; ctx.fillRect(x + 4, y + 5, 20, 15);
    ctx.fillRect(x + 4, y - 1, 7, 9); ctx.fillRect(x + 17, y - 1, 7, 9);
    ctx.fillStyle = '#ffe0a8'; ctx.fillRect(x + 9, y + 10, 11, 8);
    ctx.fillStyle = '#493b35'; ctx.fillRect(x + 10, y + 8, 3, 3); ctx.fillRect(x + 18, y + 8, 3, 3);
  } else if (equippedPet === 'pet-crystal') {
    ctx.fillStyle = '#4b9eb8'; ctx.fillRect(x + 5, y + 6, 20, 15);
    ctx.fillStyle = '#b8f4ff'; ctx.fillRect(x + 8, y, 7, 9); ctx.fillRect(x + 17, y + 2, 7, 8);
    ctx.fillStyle = '#eaffff'; ctx.fillRect(x + 10, y + 9, 4, 4); ctx.fillRect(x + 19, y + 9, 4, 4);
  } else if (equippedPet === 'pet-gold') {
    ctx.fillStyle = '#c99b37'; ctx.fillRect(x + 5, y + 5, 20, 16);
    ctx.fillRect(x + 2, y + 1, 8, 9); ctx.fillRect(x + 20, y + 1, 8, 9);
    ctx.fillStyle = '#fff0a8'; ctx.fillRect(x + 9, y + 10, 4, 4); ctx.fillRect(x + 18, y + 10, 4, 4);
  } else {
    ctx.fillStyle = '#7c68a8'; ctx.fillRect(x + 4, y + 5, 18, 15);
    ctx.fillStyle = '#b9a4e8'; ctx.fillRect(x + 7, y + 1, 12, 7);
    ctx.fillStyle = '#f4d4a6'; ctx.fillRect(x + 8, y + 9, 3, 3); ctx.fillRect(x + 16, y + 9, 3, 3);
    ctx.fillStyle = '#fff1a6'; ctx.fillRect(x + 10, y + 15, 6, 4);
  }
}

// A roupa equipada aparece por cima do personagem durante a fase.
function drawPlayerOutfit() {
  const x = Math.round(player.x - cameraX), y = Math.round(player.y);
  if (equippedOutfit === 'outfit-glitter') {
    ctx.fillStyle = '#d879c4'; ctx.fillRect(x + 3, y + 28, 7, 13); ctx.fillRect(x + 23, y + 28, 7, 13);
    ctx.fillStyle = '#fff2ff'; ctx.fillRect(x + 5, y + 30, 3, 3); ctx.fillRect(x + 25, y + 34, 3, 3);
  } else if (equippedOutfit === 'outfit-crown') {
    ctx.fillStyle = '#d6a536'; ctx.fillRect(x + 8, y - 2, 17, 5);
    ctx.fillRect(x + 8, y - 6, 4, 5); ctx.fillRect(x + 15, y - 8, 4, 7); ctx.fillRect(x + 21, y - 6, 4, 5);
    ctx.fillStyle = '#fff0a8'; ctx.fillRect(x + 15, y - 6, 3, 3);
  } else if (equippedOutfit === 'outfit-crystal') {
    ctx.fillStyle = '#75d4e8'; ctx.fillRect(x + 10, y + 28, 13, 9);
    ctx.fillStyle = '#eaffff'; ctx.fillRect(x + 14, y + 29, 5, 5);
  } else if (equippedOutfit === 'outfit-gold') {
    ctx.fillStyle = '#e5b84f'; ctx.fillRect(x + 9, y + 28, 17, 9);
    ctx.fillStyle = '#fff2ad'; ctx.fillRect(x + 15, y + 29, 5, 5);
  }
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
  drawBlocks();
  drawGoal();
  LEVEL.coins.forEach(coin => { if (!coin.taken) drawCoin(coin); });
  LEVEL.keys.forEach(key => { if (!key.taken) drawKey(key); });
  if (!LEVEL.crystal.taken) drawCrystal(LEVEL.crystal);
  drawEnemies();
  player.draw(ctx, cameraX, frame);
  drawPlayerOutfit();
  drawPet();
  drawFloatingTexts();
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
  if (typeof saveProgress === 'function') saveProgress();
  const ids = ['nino', 'nina', 'luma', 'ayla', 'theo'];
  ids.forEach(id => {
    const button = document.getElementById(`choose${id.charAt(0).toUpperCase()}${id.slice(1)}`);
    if (!button) return;
    button.classList.toggle('selected', character === id);
    button.setAttribute('aria-pressed', String(character === id));
  });
  const descriptions = {
    nino: 'Nino usa seu capuz verde e amuleto para explorar Eldoria.',
    nina: 'Nina usa seu capuz lilás e amuleto para explorar Eldoria.',
    luma: 'Luma é uma aventureira luminosa, desbloqueada com nove chaves!',
    ayla: 'Ayla é a guardiã das estrelas, desbloqueada com quinze chaves!',
    theo: 'Theo é um explorador dourado, desbloqueado com dezoito chaves!'
  };
  document.getElementById('characterDescription').textContent = descriptions[character] || descriptions.nino;
  document.getElementById('selectedCharacterName').textContent = character.toUpperCase();
  const portrait = document.getElementById('selectedCharacterPortrait');
  portrait.className = `selected-character-portrait ${character}-sprite`;
  if (document.getElementById('shopItems')) renderShop();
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

document.getElementById('openCharacterPicker').addEventListener('click', () => document.getElementById('characterPicker').classList.remove('hidden'));
document.getElementById('closeCharacterPicker').addEventListener('click', () => document.getElementById('characterPicker').classList.add('hidden'));
document.getElementById('chooseNino').addEventListener('click', () => chooseCharacter('nino'));
document.getElementById('chooseNina').addEventListener('click', () => chooseCharacter('nina'));
document.getElementById('chooseLuma').addEventListener('click', () => { if (lumaUnlocked) chooseCharacter('luma'); });
document.getElementById('chooseAyla').addEventListener('click', () => { if (keysCount >= 15) chooseCharacter('ayla'); });
document.getElementById('chooseTheo').addEventListener('click', () => { if (keysCount >= 18) chooseCharacter('theo'); });
document.getElementById('secretWorldButtons').addEventListener('click', event => {
  const button = event.target.closest('[data-world]');
  if (!button || button.disabled) return;
  const index = Number(button.dataset.world);
  const world = SECRET_WORLDS.find(item => item.index === index);
  if (!world || keysCount < world.keys) return;
  currentLevelIndex = index;
  startGame();
});
document.getElementById('startButton').addEventListener('click', () => { renderWorldMap(); showScreen(mapScreen); });
document.getElementById('mapNodes').addEventListener('click', event => {
  const button = event.target.closest('[data-map-level]');
  if (!button || button.disabled) return;
  currentLevelIndex = Number(button.dataset.mapLevel);
  startGame();
});
document.getElementById('mapBackButton').addEventListener('click', () => showScreen(startScreen));
document.getElementById('restartButton').addEventListener('click', startGame);
document.getElementById('playAgainButton').addEventListener('click', () => {
  if (!wonLevel) {
    // Versão 4: ao perder as três vidas, Tentar Novamente reinicia a fase atual do início.
    startGame();
  } else if (currentLevelIndex < 4) {
    currentLevelIndex++;
    startGame();
  } else {
    refreshUnlocks();
    renderWorldMap();
    showScreen(mapScreen);
  }
});
document.getElementById('homeButton').addEventListener('click', () => {
  running = false;
  if (animationId) cancelAnimationFrame(animationId);
  renderWorldMap();
  showScreen(mapScreen);
});
document.getElementById('exitGameButton').addEventListener('click', () => {
  running = false;
  keys.left = false; keys.right = false; jumpQueued = false;
  if (animationId) cancelAnimationFrame(animationId);
  stopMusic();
  renderWorldMap();
  showScreen(mapScreen);
});
document.getElementById('openShopButton').addEventListener('click', () => {
  shopCategory = 'pets'; renderShop(); showScreen(shopScreen);
});
document.getElementById('closeShopButton').addEventListener('click', () => showScreen(startScreen));
document.querySelector('.shop-tabs').addEventListener('click', event => {
  const tab = event.target.closest('[data-shop-tab]');
  if (!tab) return;
  shopCategory = tab.dataset.shopTab; renderShop();
});
document.getElementById('shopItems').addEventListener('click', event => {
  const button = event.target.closest('[data-shop-item]');
  if (button && !button.disabled) handleShopItem(button.dataset.shopItem);
});

document.getElementById('soundButton').addEventListener('click', event => {
  soundOn = !soundOn;
  event.currentTarget.textContent = soundOn ? '♫ Som: ligado' : '♫ Som: desligado';
  if (soundOn) {
    initAudio();
    if (running) startMusic();
  } else {
    stopMusic();
  }
});

// Prepara a primeira cena e deixa o menu pronto para a escolha do personagem.
refreshUnlocks();
chooseCharacter(selectedCharacter);
renderWorldMap();
renderShop();
resetLevel();
render();
