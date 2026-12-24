// levels.js — define os mundos, plataformas, moedas, blocos de prêmio e inimigos.
// Cada mundo possui posições próprias para moedas e blocos, deixando os mapas diferentes.
function makeLevel(name, theme, palette, width, layout) {
  // Chão dividido em trechos. Os vãos são pequenos desafios de pulo.
  const platforms = [
    { x: 0, y: 475, width: 420, height: 65 },
    { x: 480, y: 475, width: 330, height: 65 },
    { x: 870, y: 475, width: 390, height: 65 },
    { x: 1320, y: 475, width: 350, height: 65 },
    { x: 1730, y: 475, width: width - 1730, height: 65 }
  ];

  // Plataformas elevadas mudam de altura em cada mundo.
  layout.heights.forEach((height, index) => {
    platforms.push({ x: 190 + index * 205, y: height, width: 115, height: 18 });
  });

  // Cada mundo informa seus próprios grupos de moedas.
  // Os grupos ficam perto do caminho principal e em alturas alcançáveis.
  const coins = [];
  layout.coinGroups.forEach(([startX, y, amount = 4]) => {
    for (let i = 0; i < amount; i++) {
      coins.push({ x: startX + i * 24, y, taken: false });
    }
  });

  // Blocos especiais: precisam ser atingidos por baixo duas vezes para liberar prêmio.
  const blocks = layout.blocks.map(block => ({
    x: block.x, y: block.y, size: 36,
    type: block.type || 'question',
    hits: 0,
    hitsRequired: 2,
    rewardCoins: block.rewardCoins || 5,
    used: false
  }));

  // Inimigos patrulham uma área pequena.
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
    blocks,
    crystal: { x: width - 150, y: 420, width: 24, height: 32, taken: false },
    enemies,
    spikes: layout.spikes.map(x => ({ x, y: 457, width: 35, height: 18 })),
    decorations: layout.decorations
  };
}

// A dificuldade cresce aos poucos: o primeiro mundo ensina; os últimos exigem mais precisão.
const LEVELS = [
  makeLevel('FLORESTA ENCANTADA', 'forest', { sky1:'#9bd9c5', sky2:'#e4efbd', hill:'#8fc28b', ground:'#76563f', grass:'#6da66c', accent:'#d9ef9b' }, 2200,
    { heights:[390,350,390,345,390,350,390,350], coinGroups:[[115,430],[315,430],[545,430],[930,430],[1400,430],[1810,430]], blocks:[{x:245,y:365,rewardCoins:5},{x:1040,y:365,type:'gem',rewardCoins:3}], spikes:[1120], enemyPositions:[760], enemySpeed:0.7, decorations:'trees' }),
  makeLevel('REINO CONGELADO', 'ice', { sky1:'#9bc9e8', sky2:'#e8f5ff', hill:'#b3d9e9', ground:'#66899c', grass:'#c7edf2', accent:'#ffffff' }, 2200,
    { heights:[390,330,385,320,390,330,380,325], coinGroups:[[165,430],[565,430],[840,430],[1090,430],[1515,430],[1900,430]], blocks:[{x:370,y:365,type:'gem',rewardCoins:3},{x:1190,y:330,rewardCoins:5},{x:1740,y:365,rewardCoins:5}], spikes:[760,1510], enemyPositions:[650,1450], enemySpeed:0.88, decorations:'ice' }),
  makeLevel('CAVERNAS DE LAVA', 'lava', { sky1:'#593e58', sky2:'#d27b59', hill:'#9c554e', ground:'#51404b', grass:'#d4774f', accent:'#ffd078' }, 2200,
    { heights:[370,310,390,300,370,310,390,320], coinGroups:[[105,430],[520,430],[910,430],[1190,430],[1430,430],[1815,430]], blocks:[{x:285,y:345,rewardCoins:5},{x:965,y:345,type:'gem',rewardCoins:3},{x:1600,y:345,rewardCoins:5}], spikes:[450,820,1280,1690], enemyPositions:[620,1120,1810], enemySpeed:1.02, decorations:'lava' }),
  makeLevel('ILHAS FLUTUANTES', 'sky', { sky1:'#83cce5', sky2:'#e6f5ff', hill:'#b5d9ed', ground:'#806c9c', grass:'#9bd7bb', accent:'#fff1a8' }, 2200,
    { heights:[370,290,350,270,365,285,350,290], coinGroups:[[145,430],[490,430],[875,430],[1135,430],[1510,430],[1940,430]], blocks:[{x:410,y:345,type:'gem',rewardCoins:3},{x:1020,y:325,rewardCoins:5},{x:1780,y:345,type:'gem',rewardCoins:3}], spikes:[620,1060,1510,1900], enemyPositions:[600,1200,1740], enemySpeed:1.12, decorations:'clouds' }),
  makeLevel('CASTELO DAS SOMBRAS', 'castle', { sky1:'#353b68', sky2:'#9b78a9', hill:'#665b86', ground:'#51445f', grass:'#8d79a7', accent:'#e7c8ff' }, 2400,
    { heights:[390,320,370,285,380,300,360,290], coinGroups:[[130,430],[545,430],[900,430],[1150,430],[1490,430],[1810,430],[2150,430]], blocks:[{x:300,y:365,rewardCoins:5},{x:980,y:345,type:'gem',rewardCoins:3},{x:1450,y:345,rewardCoins:5},{x:2050,y:345,type:'gem',rewardCoins:3}], spikes:[500,850,1210,1590,1970,2180], enemyPositions:[560,950,1390,1810], enemySpeed:1.25, decorations:'castle' })
];
