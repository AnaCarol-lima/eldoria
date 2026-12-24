// levels.js — os dados de cada mundo: plataformas quadradas, moedas, chaves e blocos.
function makeLevel(name, theme, palette, width, layout) {
  // O chão continua seguro, mas é desenhado como uma sequência de quadradinhos.
  const platforms = [
    { x: 0, y: 475, width: 420, height: 65, kind: 'ground' },
    { x: 480, y: 475, width: 330, height: 65, kind: 'ground' },
    { x: 870, y: 475, width: 390, height: 65, kind: 'ground' },
    { x: 1320, y: 475, width: 350, height: 65, kind: 'ground' },
    { x: 1730, y: 475, width: width - 1730, height: 65, kind: 'ground' }
  ];

  // Cada entrada de steps é [posição X, altura Y, quantidade de quadradinhos].
  // Assim, as plataformas suspensas parecem degraus e pequenos blocos, não linhas retas.
  layout.steps.forEach(([x, y, count]) => {
    for (let i = 0; i < count; i++) {
      platforms.push({ x: x + i * 38, y, width: 36, height: 36, kind: 'floating' });
    }
  });

  // Grupos de moedas mudam de posição e altura em cada mapa.
  const coins = [];
  layout.coinGroups.forEach(([startX, y, amount = 4, spacing = 25]) => {
    for (let i = 0; i < amount; i++) {
      coins.push({ x: startX + i * spacing, y, taken: false });
    }
  });

  // Três chaves por mundo. Elas ficam em trechos acessíveis e recompensam a exploração.
  const keys = layout.keyPositions.map((position, index) => ({
    id: `${theme}-${index + 1}`,
    x: position[0], y: position[1], taken: false
  }));

  // Caixinhas misteriosas. Ao acertar duas vezes por baixo, liberam +2 ou +5 moedas.
  const blocks = layout.blocks.map(block => ({
    x: block.x, y: block.y, size: 36,
    type: block.type || 'question',
    hits: 0, hitsRequired: 2,
    rewardCoins: block.rewardCoins || 2,
    used: false
  }));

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
    platforms, coins, keys, blocks,
    crystal: { x: width - 150, y: 420, width: 24, height: 32, taken: false },
    enemies,
    spikes: layout.spikes.map(x => ({ x, y: 457, width: 35, height: 18 })),
    decorations: layout.decorations
  };
}

// A dificuldade aumenta aos poucos. As moedas e chaves não ficam sobre espinhos.
const LEVELS = [
  makeLevel('FLORESTA ENCANTADA', 'forest', { sky1:'#9bd9c5', sky2:'#e4efbd', hill:'#8fc28b', ground:'#76563f', grass:'#6da66c', accent:'#d9ef9b' }, 2200,
    { steps:[[175,405,2],[350,365,2],[625,410,3],[920,375,2],[1190,405,2],[1450,365,3],[1810,405,2]],
      coinGroups:[[105,430,4],[275,350,3],[535,430,4],[845,430,3],[1110,360,3],[1570,430,4],[1870,350,3]],
      keyPositions:[[390,430],[1000,430],[1740,430]],
      blocks:[{x:235,y:365,rewardCoins:5},{x:1040,y:365,type:'gem',rewardCoins:2},{x:1510,y:325,rewardCoins:5}],
      spikes:[1120], enemyPositions:[760], enemySpeed:0.7, decorations:'trees' }),
  makeLevel('REINO CONGELADO', 'ice', { sky1:'#9bc9e8', sky2:'#e8f5ff', hill:'#b3d9e9', ground:'#66899c', grass:'#c7edf2', accent:'#ffffff' }, 2200,
    { steps:[[220,400,3],[510,350,2],[790,405,2],[1030,335,3],[1390,390,2],[1660,340,3],[1940,400,2]],
      coinGroups:[[145,430,3],[365,370,3],[620,430,4],[925,380,3],[1190,430,4],[1510,355,3],[1810,430,4]],
      keyPositions:[[300,430],[1160,430],[1870,430]],
      blocks:[{x:410,y:365,type:'gem',rewardCoins:2},{x:1180,y:295,rewardCoins:5},{x:1740,y:305,rewardCoins:2}],
      spikes:[760,1510], enemyPositions:[650,1450], enemySpeed:0.88, decorations:'ice' }),
  makeLevel('CAVERNAS DE LAVA', 'lava', { sky1:'#593e58', sky2:'#d27b59', hill:'#9c554e', ground:'#51404b', grass:'#d4774f', accent:'#ffd078' }, 2200,
    { steps:[[160,405,2],[390,350,3],[700,400,2],[950,335,2],[1190,385,3],[1510,330,2],[1790,390,3]],
      coinGroups:[[95,430,3],[285,320,3],[570,430,4],[850,370,3],[1080,430,3],[1400,350,4],[1850,430,3]],
      keyPositions:[[330,430],[1050,430],[1770,430]],
      blocks:[{x:285,y:345,rewardCoins:5},{x:965,y:345,type:'gem',rewardCoins:2},{x:1600,y:345,rewardCoins:5}],
      spikes:[450,820,1280,1690], enemyPositions:[620,1120,1810], enemySpeed:1.02, decorations:'lava' }),
  makeLevel('ILHAS FLUTUANTES', 'sky', { sky1:'#83cce5', sky2:'#e6f5ff', hill:'#b5d9ed', ground:'#806c9c', grass:'#9bd7bb', accent:'#fff1a8' }, 2200,
    { steps:[[190,400,2],[455,325,3],[760,390,2],[1010,300,3],[1350,370,2],[1600,300,3],[1900,380,2]],
      coinGroups:[[120,430,3],[310,360,3],[600,285,3],[840,430,4],[1150,260,3],[1450,430,3],[1770,340,4],[2010,430,3]],
      keyPositions:[[370,430],[1200,430],[1840,430]],
      blocks:[{x:410,y:345,type:'gem',rewardCoins:2},{x:1020,y:265,rewardCoins:5},{x:1780,y:345,type:'gem',rewardCoins:2}],
      spikes:[620,1060,1510,1900], enemyPositions:[600,1200,1740], enemySpeed:1.12, decorations:'clouds' }),
  makeLevel('CASTELO DAS SOMBRAS', 'castle', { sky1:'#353b68', sky2:'#9b78a9', hill:'#665b86', ground:'#51445f', grass:'#8d79a7', accent:'#e7c8ff' }, 2400,
    { steps:[[180,405,2],[420,345,2],[680,390,3],[970,315,2],[1190,375,2],[1450,300,3],[1770,370,2],[2020,320,2]],
      coinGroups:[[100,430,3],[300,305,3],[560,430,3],[850,350,4],[1090,430,3],[1370,330,3],[1630,430,4],[1900,350,3],[2180,430,3]],
      keyPositions:[[360,430],[1130,430],[2080,430]],
      blocks:[{x:300,y:365,rewardCoins:5},{x:980,y:345,type:'gem',rewardCoins:2},{x:1450,y:265,rewardCoins:5},{x:2050,y:285,type:'gem',rewardCoins:2}],
      spikes:[500,850,1210,1590,1970,2180], enemyPositions:[560,950,1390,1810], enemySpeed:1.25, decorations:'castle' }),
  // Mapa bônus, liberado ao conquistar seis chaves: um jardim secreto mais colorido.
  makeLevel('JARDIM DAS FADAS', 'fairy', { sky1:'#b8d8f0', sky2:'#f8d9eb', hill:'#b9c99a', ground:'#80634f', grass:'#a4c978', accent:'#ffe6a6' }, 2300,
    { steps:[[150,400,3],[440,345,2],[700,390,3],[1010,315,3],[1350,370,2],[1600,300,3],[1930,365,3]],
      coinGroups:[[90,430,4],[280,350,3],[570,430,4],[850,350,3],[1150,270,4],[1450,430,4],[1770,340,3],[2070,430,4]],
      keyPositions:[[350,430],[1230,430],[2010,430]],
      blocks:[{x:320,y:305,rewardCoins:5},{x:900,y:275,type:'gem',rewardCoins:2},{x:1700,y:260,rewardCoins:5}],
      spikes:[620,1320,1840], enemyPositions:[600,1120,1760], enemySpeed:1.05, decorations:'fairy' })
];

// Quatro variações extras do mundo secreto. Elas reutilizam o percurso do Jardim,
// mas têm paletas, nomes, chaves e identidade visual próprias.
const secretLayout = {
  steps:[[150,400,3],[440,345,2],[700,390,3],[1010,315,3],[1350,370,2],[1600,300,3],[1930,365,3]],
  coinGroups:[[90,430,4],[280,350,3],[570,430,4],[850,350,3],[1150,270,4],[1450,430,4],[1770,340,3],[2070,430,4]],
  keyPositions:[[350,430],[1230,430],[2010,430]],
  blocks:[{x:320,y:305,rewardCoins:5},{x:900,y:275,type:'gem',rewardCoins:2},{x:1700,y:260,rewardCoins:5}],
  spikes:[620,1320,1840], enemyPositions:[600,1120,1760], enemySpeed:1.08, decorations:'fairy'
};
LEVELS.push(
  makeLevel('MUNDO GLITTER', 'glitter', { sky1:'#f4b9df', sky2:'#f8e2fa', hill:'#d6a6db', ground:'#76517e', grass:'#d77ec2', accent:'#fff0ff' }, 2300, secretLayout),
  makeLevel('MUNDO DE PIRITA', 'pyrite', { sky1:'#c9a45f', sky2:'#f5e4b4', hill:'#b68a43', ground:'#68502f', grass:'#d2a94f', accent:'#fff0a8' }, 2300, secretLayout),
  makeLevel('MUNDO DE CRISTAL', 'crystal', { sky1:'#91cde5', sky2:'#e0f7ff', hill:'#8ab9d5', ground:'#456c91', grass:'#8bd8e8', accent:'#e4ffff' }, 2300, secretLayout),
  makeLevel('MUNDO DE OURO', 'gold', { sky1:'#e7bd63', sky2:'#fff0bd', hill:'#d8a84d', ground:'#77502b', grass:'#e9c45d', accent:'#fff5bd' }, 2300, secretLayout)
);
