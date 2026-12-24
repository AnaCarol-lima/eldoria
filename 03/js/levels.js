// levels.js — cria os cinco mundos, suas plataformas, moedas, inimigos e cristais.
// A dificuldade aumenta aos poucos: mais espinhos e inimigos nos mundos avançados.
function makeLevel(name, theme, palette, width, layout) {
  // Plataformas principais no chão: os pequenos intervalos entre elas são os saltos básicos.
  const platforms = [
    { x: 0, y: 475, width: 420, height: 65 },
    { x: 480, y: 475, width: 330, height: 65 },
    { x: 870, y: 475, width: 390, height: 65 },
    { x: 1320, y: 475, width: 350, height: 65 },
    { x: 1730, y: 475, width: width - 1730, height: 65 }
  ];

  // Plataformas elevadas para variar o caminho, mas sem exigir saltos impossíveis.
  layout.heights.forEach((height, index) => {
    platforms.push({ x: 190 + index * 205, y: height, width: 115, height: 18 });
  });

  // Moedas em grupos próximos e em alturas baixas, principalmente sobre o caminho seguro.
  // Cada grupo tem quatro moedas: é mais fácil perceber e coletar todas de uma vez.
  const coins = [];
  const safeGroups = [
    [105, 435], [535, 435], [925, 435], [1375, 435], [1785, 435], [1900, 435]
  ];
  safeGroups.forEach(([startX, y]) => {
    for (let i = 0; i < 4; i++) coins.push({ x: startX + i * 25, y, taken: false });
  });

  // Um pequeno grupo extra em uma plataforma baixa para incentivar a exploração.
  coins.push({ x: 225, y: layout.heights[0] - 28, taken: false });
  coins.push({ x: 250, y: layout.heights[0] - 28, taken: false });

  // A quantidade e a velocidade dos inimigos são definidas em cada mundo.
  const enemies = layout.enemyPositions.map((x, index) => ({
    x, y: 445, width: 30, height: 30,
    min: x - 45, max: x + 75,
    direction: index % 2 === 0 ? 1 : -1,
    speed: layout.enemySpeed,
    alive: true
  }));

  return {
    name, theme, palette, width, height: 540,
    start: { x: 55, y: 390 },
    platforms,
    coins,
    crystal: { x: width - 150, y: 420, width: 24, height: 32, taken: false },
    enemies,
    spikes: layout.spikes.map(x => ({ x, y: 457, width: 35, height: 18 })),
    decorations: layout.decorations
  };
}

// Mundo 1: poucos perigos e espaço para aprender os comandos.
const LEVELS = [
  makeLevel('FLORESTA ENCANTADA', 'forest', { sky1:'#9bd9c5', sky2:'#e4efbd', hill:'#8fc28b', ground:'#76563f', grass:'#6da66c', accent:'#d9ef9b' }, 2200,
    { heights:[390,350,390,345,390,350,390,350], spikes:[1120], enemyPositions:[700], enemySpeed:0.75, decorations:'trees' }),
  makeLevel('REINO CONGELADO', 'ice', { sky1:'#9bc9e8', sky2:'#e8f5ff', hill:'#b3d9e9', ground:'#66899c', grass:'#c7edf2', accent:'#ffffff' }, 2200,
    { heights:[390,330,385,320,390,330,380,325], spikes:[760,1510], enemyPositions:[650,1450], enemySpeed:0.9, decorations:'ice' }),
  makeLevel('CAVERNAS DE LAVA', 'lava', { sky1:'#593e58', sky2:'#d27b59', hill:'#9c554e', ground:'#51404b', grass:'#d4774f', accent:'#ffd078' }, 2200,
    { heights:[370,310,390,300,370,310,390,320], spikes:[450,820,1280,1690], enemyPositions:[620,1120,1810], enemySpeed:1.05, decorations:'lava' }),
  makeLevel('ILHAS FLUTUANTES', 'sky', { sky1:'#83cce5', sky2:'#e6f5ff', hill:'#b5d9ed', ground:'#806c9c', grass:'#9bd7bb', accent:'#fff1a8' }, 2200,
    { heights:[370,290,350,270,365,285,350,290], spikes:[620,1060,1510,1900], enemyPositions:[600,1200,1740], enemySpeed:1.15, decorations:'clouds' }),
  makeLevel('CASTELO DAS SOMBRAS', 'castle', { sky1:'#353b68', sky2:'#9b78a9', hill:'#665b86', ground:'#51445f', grass:'#8d79a7', accent:'#e7c8ff' }, 2400,
    { heights:[390,320,370,285,380,300,360,290], spikes:[500,850,1210,1590,1970,2180], enemyPositions:[560,950,1390,1810], enemySpeed:1.3, decorations:'castle' })
];
