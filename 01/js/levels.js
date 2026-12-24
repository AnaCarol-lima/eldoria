// Elementos da primeira fase: Floresta Encantada.
const LEVEL = {
  width: 2200,
  height: 540,
  start: { x: 55, y: 390 },
  platforms: [
    { x: 0, y: 475, width: 440, height: 65 },
    { x: 500, y: 475, width: 340, height: 65 },
    { x: 900, y: 475, width: 390, height: 65 },
    { x: 1350, y: 475, width: 350, height: 65 },
    { x: 1760, y: 475, width: 440, height: 65 },
    { x: 190, y: 385, width: 125, height: 18 },
    { x: 385, y: 325, width: 110, height: 18 },
    { x: 600, y: 390, width: 130, height: 18 },
    { x: 790, y: 330, width: 110, height: 18 },
    { x: 1030, y: 385, width: 130, height: 18 },
    { x: 1200, y: 315, width: 110, height: 18 },
    { x: 1450, y: 385, width: 130, height: 18 },
    { x: 1630, y: 325, width: 110, height: 18 },
    { x: 1850, y: 390, width: 130, height: 18 }
  ],
  coins: [
    {x:230,y:345,taken:false},{x:270,y:345,taken:false},{x:420,y:285,taken:false},
    {x:640,y:350,taken:false},{x:830,y:290,taken:false},{x:1080,y:345,taken:false},
    {x:1235,y:275,taken:false},{x:1495,y:345,taken:false},{x:1665,y:285,taken:false},
    {x:1900,y:350,taken:false},{x:1990,y:430,taken:false}
  ],
  crystal: { x: 2110, y: 420, width: 22, height: 30, taken: false },
  enemies: [
    {x:340,y:445,width:28,height:28,min:315,max:415,direction:1,speed:1.1,alive:true},
    {x:1120,y:445,width:28,height:28,min:1000,max:1240,direction:-1,speed:1.25,alive:true},
    {x:1510,y:445,width:28,height:28,min:1400,max:1640,direction:1,speed:1.15,alive:true}
  ],
  spikes: [{x:690,y:457,width:42,height:18},{x:970,y:457,width:42,height:18},{x:1810,y:457,width:42,height:18}]
};
