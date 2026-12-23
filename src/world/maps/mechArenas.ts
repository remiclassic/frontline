import { MECH_MODE_IDS } from '../../config';
import type { MapDef } from '../MapDef';

// The operations board, solid geometry and pathfinding all use these same
// metre coordinates. Rotate pairs by 180° so each team gets the same cover.
export type ArenaPiece = [x:number, z:number, width:number, depth:number, height:number, kind:'bay'|'pier'|'tower'|'wall'];
const pairs = (...pieces:ArenaPiece[]):ArenaPiece[] =>
  pieces.flatMap(([x,z,w,d,h,k])=>[[x,z,w,d,h,k],[-x,-z,w,d,h,k]] as ArenaPiece[]);

export const ARENA_PIECES:Record<string,ArenaPiece[]>={
  brassworks:pairs(
    [163,0,10,58,12,'bay'], [132,32,36,10,7,'wall'], [132,-32,36,10,7,'wall'],
    [90,0,12,20,8,'wall'], [83,47,14,19,12,'tower'], [80,-42,16,17,7,'wall'],
    [50,-19,13,23,10,'tower'], [44,28,12,15,5,'wall'], [0,24,12,10,19,'pier'],
    [28,59,20,11,7,'wall'], [51,-87,19,10,8,'wall'], [0,111,33,14,14,'tower'],
    [114,88,18,14,13,'tower'], [102,-101,19,16,8,'wall']
  ),
  starfrost:pairs(
    [166,0,10,54,11,'bay'], [134,34,26,12,9,'tower'], [134,-34,26,12,9,'tower'],
    [90,-12,16,28,11,'tower'], [84,45,16,14,5,'wall'], [69,-48,20,12,9,'wall'],
    [44,4,12,24,6,'wall'], [0,23,10,11,18,'pier'], [36,-49,12,14,10,'tower'],
    [24,102,18,15,12,'tower'], [98,93,13,26,8,'wall'], [0,136,18,15,9,'tower']
  ),
};

const brassworks:MapDef={
  id:'brassworks',name:'The Brassworks',size:400,biome:'Autumn forge',season:'Autumn',
  description:'Dodge between the furnace stacks or cut through the middle beneath the great stamping press.',
  hq:[{x:-132,z:0},{x:132,z:0}],
  objectives:[
    {id:'A',name:'North Kiln',x:0,z:-76,r:20,site:'ruins'},
    {id:'B',name:'Great Press',x:0,z:0,r:18,site:'court'},
    {id:'C',name:'South Kiln',x:0,z:76,r:20,site:'ruins'},
  ],koth:1,
  roads:[
    [[-132,0],[-108,-20],[-70,-20],[-34,0],[0,0],[34,0],[70,20],[108,20],[132,0]],
    [[-108,-20],[-102,-62],[-59,-69],[0,-76],[59,-69],[100,-68],[108,-20],[132,0]],
    [[108,20],[102,62],[59,69],[0,76],[-59,69],[-100,68],[-108,20],[-132,0]],
    [[-59,-69],[-49,-47],[-22,-37],[-20,-14],[0,0],[20,14],[22,37],[49,47],[59,69]],
    [[-108,20],[-70,20],[-65,0],[-34,0],[-22,14],[-17,36],[0,76]],
    [[108,-20],[70,-20],[65,0],[34,0],[22,-14],[17,-36],[0,-76]],
  ],
  terrain:{seed:3373,base:6,amp:4,freq:.009,detail:.36,siteMin:8,siteMax:8,border:62,
    hills:[{x:90,z:-135,h:19,r:31},{x:-90,z:135,h:19,r:31},
      {x:144,z:104,h:13,r:42},{x:-144,z:-104,h:13,r:42}]},
  palette:{grassA:0x969049,grassB:0x89813e,forest:0x62502b,dirt:0xb07853,dirtDark:0x79473c,
    dry:0xc89753,trench:0x4b3633,rock:0x614647,rockHi:0xb78c68,hq:0x796354},
  water:{color:0x677369,opacity:.86},
  vegetation:{treeA:'fir',treeB:'broad',forest:.49,lone:.021,bushes:480,grass:2800,rocks:0,tint:[1.1,.77,.53],hay:false},
  groves:[{x:0,z:0,r:160,clear:true},{x:155,z:0,r:58,clear:true},{x:-155,z:0,r:58,clear:true}],
  buildings:{walls:[0x7c493a,0x9a6554],roofs:[0x624042,0x75352c]},
  trenches:[],fields:[],props:[],vehicles:[],modes:[...MECH_MODE_IDS],
  lighting:{sun:0xffebc3,sky:0xffefde,fog:.76,exposure:1.04},audio:{ambience:'industrial'},
  weather:{allowed:['clear','overcast'],default:'clear',time:'sunset',precip:'rain'},
};

const starfrost:MapDef={
  id:'starfrost',name:'Starfrost Pass',size:400,biome:'Alpine observatory',season:'Winter',
  description:'Climb to the orrery for high ground or cross the frozen ponds to flank the outer relays.',
  hq:[{x:-136,z:0},{x:136,z:0}],
  objectives:[
    {id:'A',name:'Moon Gate',x:-30,z:-74,r:20,site:'temple'},
    {id:'B',name:'The Orrery',x:0,z:0,r:17,site:'outpost',raise:8},
    {id:'C',name:'Sun Gate',x:30,z:74,r:20,site:'temple'},
  ],koth:1,
  roads:[
    [[-136,0],[-105,-22],[-71,-28],[-34,-22],[0,0],[34,22],[71,28],[105,22],[136,0]],
    [[-105,-22],[-102,-59],[-30,-74],[9,-80],[36,-74],[50,-56],[50,-38],[60,-31],[58,0],[71,28]],
    [[105,22],[102,59],[30,74],[-9,80],[-36,74],[-50,56],[-50,38],[-60,31],[-58,0],[-71,-28]],
    [[-30,-74],[-22,-49],[-23,-16],[0,0],[23,16],[22,49],[30,74]],
    [[-136,0],[-111,29],[-105,68],[-63,94],[-36,74]],
    [[136,0],[111,-29],[105,-68],[63,-94],[36,-74]],
  ],
  terrain:{seed:8144,base:3.8,amp:5,freq:.009,detail:.55,siteMin:6,siteMax:6,border:94,peakLine:17,
    hills:[{x:0,z:0,h:8,r:42},{x:129,z:85,h:15,r:28},{x:-129,z:-85,h:15,r:28},
      {x:69,z:147,h:29,r:39},{x:-69,z:-147,h:29,r:39}],
    ponds:[{x:-70,z:87,r:22,depth:1.4},{x:70,z:-87,r:22,depth:1.4}]},
  palette:{grassA:0xa5b9c5,grassB:0x91a8bf,forest:0x5d7688,dirt:0x7188a6,dirtDark:0x535974,dry:0xbbced7,
    rock:0x657488,rockHi:0xb2c0d7,hq:0x91a2b5,peak:0xf4fbff,sand:0xdedbf1},
  water:{color:0x4f99ca,opacity:.8},
  vegetation:{treeA:'snowpine',treeB:'snowpine',forest:.48,lone:.025,bushes:165,grass:980,rocks:0,tint:[.84,.94,1],hay:false},
  groves:[{x:0,z:0,r:158,clear:true},{x:150,z:0,r:54,clear:true},{x:-150,z:0,r:54,clear:true}],
  buildings:{walls:[0x6b7e89,0xa4a6b3],roofs:[0x1d516c,0x1e3845]},
  trenches:[],fields:[],props:[],vehicles:[],modes:[...MECH_MODE_IDS],
  lighting:{sun:0xfff0e4,sky:0xddeaff,fog:.73,exposure:.97,snow:.64},audio:{ambience:'alpine'},
  weather:{allowed:['clear','overcast','rain'],default:'clear',time:'morning',precip:'snow'},
};

export const MECH_ARENAS:Record<string,MapDef>={brassworks,starfrost};
