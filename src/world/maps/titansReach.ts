import { lerp, smoothstep, vnoise } from '../../core/math';
import type { MapDef, Prop } from '../MapDef';

/** The pass is cut through two shelves. Keep the approaches and the servicing
 * pads level, including either end of both transports. The ascending freight
 * road loops around the south end of the citadel instead of climbing the wall. */
export function reachGround(x:number, z:number, raw:number) {
  const side = Math.abs(z);
  const ascent = lerp(smoothstep(205,215,x), smoothstep(137,283,x), smoothstep(45,94,side));
  const floor = 32+27*ascent;
  const spur = vnoise(x*.009,z*.006,418);
  const rock = Math.abs(vnoise(x*.017,z*.012,521)-.5);
  const foot = 97 + 66*spur;
  const mass = smoothstep(foot,foot+130,side) + smoothstep(735,860,Math.abs(x));
  const ridge = (54+spur*106+rock*86)*Math.min(1,mass);
  const apron = smoothstep(51,foot,side);
  let y = floor + (raw-32)*apron + ridge;
  // Rolling ground either side of the convoy road between the defended sites.
  const gap = Math.min(Math.abs(x+490),Math.abs(x+306),Math.abs(x-134),Math.abs(x-515));
  y += (1-smoothstep(11,43,gap))*smoothstep(7,39,side)*(6*spur-2+rock*2);
  // Taper the Divide into the waterfall bowls. The sappers' old switchback
  // crosses a narrow granite saddle south of the broken bridge.
  if (x>-300 && x<-110 && side<214) {
    const channel = Math.abs(x+205+smoothstep(27,80,side)*(spur-.5)*16);
    const saddle = smoothstep(10,19,Math.abs(z-88));
    const bank = 25 + smoothstep(18,101,side)*(8+rock*17);
    const cut = smoothstep(bank,bank-9,channel)*saddle*smoothstep(206,160,side);
    y = lerp(y, -4.7+rock*2, cut);
  }
  if (x>530 && x<675 && z<-65) {
    const tarn = smoothstep(47,32,Math.hypot(x-606,(z+119)*.92));
    y=lerp(y,-5,tarn);
  }
  // The ruined laundry's sunken passage runs under the city block.
  const drain = smoothstep(6,3,Math.abs(z+27))*smoothstep(-48,-25,x)*smoothstep(52,29,x);
  return y-3.9*drain;
}

const east = Math.PI/2;
const props:Prop[] = [
  // A. The open repair apron and two supply lines under the travelling cranes.
  {k:'depotcrate',x:-578,z:11}, {k:'aidpost',x:-556,z:16},
  {k:'crane',x:-573,z:36,yaw:east}, {k:'crane',x:-558,z:-45,yaw:-east},
  {k:'barrels',x:-587,z:14}, {k:'tower',x:-535,z:18}, {k:'wreck',x:-497,z:-28,yaw:1.2},
  {k:'sandbags',x:-533,z:5,x2:-531,z2:14}, {k:'sandbags',x:-539,z:-17,x2:-531,z2:-7},
  // B. Two fortified cuts, a command dugout and a forward field hospital.
  {k:'bunker',x:-414,z:-36,yaw:east}, {k:'bunker',x:-361,z:40,yaw:-east},
  {k:'tower',x:-338,z:-34,yaw:east}, {k:'wreck',x:-426,z:12,yaw:.4},
  {k:'house',x:-383,z:-39,w:11,d:8,s:3.4,yaw:Math.PI},
  {k:'depotcrate',x:-377,z:-31}, {k:'aidpost',x:-370,z:-52},
  {k:'sandbags',x:-392,z:-31,x2:-387,z2:-32}, {k:'crates',x:-392,z:-17},
  {k:'barrels',x:-357,z:-7}, {k:'sandbags',x:-319,z:4,x2:-318,z2:12},
  // C. Collapsed viaduct. A rock-cut road remains open around the far lip.
  {k:'wreck',x:-265,z:10,yaw:1.18}, {k:'tower',x:-254,z:-24}, {k:'crates',x:-251,z:16},
  {k:'bunker',x:-142,z:-19,yaw:east}, {k:'depotcrate',x:-140,z:14},
  {k:'sandbags',x:-156,z:8,x2:-151,z2:15}, {k:'sandbags',x:-134,z:-7,x2:-132,z2:-14},
  {k:'ruin',x:-152,z:43,w:14,d:11}, {k:'checkpoint',x:-126,z:57,yaw:.4},
  {k:'wreck',x:-198,z:82,yaw:-.77},
  // D. Toppled smelter and the covered overflow channel behind the foundries.
  {k:'chapel',x:46,z:64,yaw:east}, {k:'tank',x:-48,z:-49,s:6},
  {k:'tank',x:-35,z:-49,s:5}, {k:'crane',x:7,z:-58,yaw:-.68},
  {k:'wreck',x:66,z:20,yaw:.5}, {k:'depotcrate',x:27,z:16}, {k:'aidpost',x:43,z:36},
  {k:'barrels',x:54,z:30}, {k:'crates',x:-19,z:33}, {k:'statue',x:39,z:14},
  {k:'wall',x:11,z:35,x2:19,z2:35}, {k:'wall',x:51,z:10,x2:54,z2:16},
  {k:'sandbags',x:-24,z:13,x2:-17,z2:15}, {k:'sandbags',x:24,z:27,x2:29,z2:29},
  // E. The high courtyard overlooks two terraces and the freight route.
  {k:'depotcrate',x:185,z:12}, {k:'bastion',x:243,z:25}, {k:'bastion',x:233,z:-27},
  {k:'house',x:268,z:18,w:17,d:10,s:6,yaw:east}, {k:'aidpost',x:255,z:-15},
  {k:'wall',x:232,z:-9,x2:237,z2:-13}, {k:'crates',x:240,z:13},
  {k:'tower',x:273,z:-26}, {k:'ruin',x:303,z:38,w:13,d:11},
  // F. Outer pickets, bastion and inner ward. The portcullis is a ReachWork.
  {k:'wreck',x:323,z:11,yaw:1.3}, {k:'depotcrate',x:341,z:19}, {k:'aidpost',x:327,z:-29},
  {k:'sandbags',x:356,z:8,x2:358,z2:16}, {k:'sandbags',x:357,z:-7,x2:355,z2:-15},
  {k:'tower',x:415,z:-21}, {k:'crates',x:407,z:14}, {k:'barrels',x:425,z:-11},
  {k:'bunker',x:436,z:21,yaw:1.7}, {k:'wall',x:433,z:-9,x2:441,z2:-12},
  {k:'ruin',x:473,z:-21,w:12,d:13}, {k:'wreck',x:508,z:11,yaw:.7},
  // G. Keep the axial nave clear for the escort and defending creature.
  {k:'depotcrate',x:563,z:-11}, {k:'aidpost',x:568,z:19},
  {k:'ruin',x:538,z:28,w:16,d:12,yaw:.34}, {k:'fountain',x:610,z:24},
  {k:'crates',x:598,z:-11}, {k:'sandbags',x:593,z:9,x2:599,z2:13},
  {k:'sandbags',x:621,z:-11,x2:625,z2:-6}, {k:'depotcrate',x:616,z:-16},
];
for (const s of [-1,1]) {
  for (const x of [-601,-591,-581]) props.push({k:'tent',x,z:s<0?-60:23,yaw:s<0?Math.PI:0});
  for (const x of [-470,-326,-275,118,511]) props.push({k:'rocks',x,z:s*45});
  for (const x of [234,252,270]) props.push({k:'rampart',x,z:s*37});
  props.push({k:'arch',x:551,z:s*34,yaw:east}, {k:'statue',x:590,z:s*27,yaw:east});
}
for (const [x,z,w,d,h,yaw] of [
  [-67,13,12,11,5,0],[-48,41,16,10,0,.12],[-24,44,18,10,5,0],[-19,5,14,11,5,Math.PI],
  [0,3,15,15,0,Math.PI],[20,3,14,12,4,Math.PI],[41,-4,13,16,0,.2],[69,5,18,14,6,Math.PI],
  [1,44,16,14,0,0],[25,46,14,12,4,0],[64,44,17,13,0,.1],[87,32,16,14,5,east],
  [95,-8,13,16,0,.41],[56,-46,17,16,5,Math.PI],[25,-48,13,10,0,.18],[-12,-46,11,15,6,Math.PI],
]) props.push({k:h?'house':'ruin',x,z,w,d,s:h||undefined,yaw});

export const TITANS_REACH:MapDef = {
  id:'titans-reach', name:'Titan’s Reach', size:2000, biome:'Alpine foundries',
  description:'Wake the Iron Colossus beneath the gantries. Cross the falls, ascend the Hanging Citadel and tear through the Iron Gate to reach the ancient clockwork sanctuary.',
  modes:['breakthrough','duel'], koth:3,
  hq:[{x:-650,z:0},{x:700,z:0}],
  objectives:[
    {id:'A',name:'Forward Encampment',x:-570,z:0,r:25,site:'depot'},
    {id:'B',name:'Shattered Trenches',x:-385,z:-24,r:26,site:'outpost'},
    {id:'C',name:'Great Divide',x:-145,z:0,r:24,site:'outpost'},
    {id:'D',name:'Broken City',x:38,z:24,r:24,site:'blocks'},
    {id:'E',name:'Hanging Citadel',x:245,z:0,r:23,site:'court',raise:27},
    {id:'F',name:'Iron Gate',x:415,z:0,r:25,site:'compound',raise:27},
    {id:'G',name:'Titan Sanctuary',x:610,z:0,r:31,site:'plaza',raise:27},
  ],
  terrain:{seed:37121,base:25,amp:14,freq:.009,detail:2,border:115,siteMin:32,siteMax:32,peakLine:156},
  roads:[
    [[-650,0],[-570,0],[-500,-5],[-460,0],[-385,-7],[-292,0],[-235,0]],
    [[-175,0],[-122,0],[-75,25],[38,24],[100,13],[155,0],[201,0]],
    [[218,0],[245,0],[312,-4],[362,0],[415,0],[476,5],[523,-4],[554,0],[700,0]],
    [[-315,0],[-282,51],[-248,88],[-172,88],[-111,39],[-99,12]],
    [[-570,9],[-476,61],[-385,40],[-329,58],[-282,51]],
    [[-110,5],[-57,-27],[62,-27],[100,13]],
    [[-64,25],[-60,64],[25,64],[95,50],[104,15]],
    [[102,13],[152,82],[180,96],[244,96],[290,74],[295,-3]],
    [[300,-4],[352,-62],[380,-76],[414,-61],[464,3]],
    [[492,2],[576,-41],[624,-41],[662,0]],
  ],
  trenches:[
    [[-473,-19],[-453,-24],[-442,-16],[-422,-16],[-412,-24],[-396,-24],[-385,-24],[-372,-24],[-362,-16],[-346,-16],[-330,-25],[-309,-21]],
    [[-474,20],[-452,25],[-442,16],[-425,21],[-410,16],[-392,16],[-385,24],[-373,21],[-362,16],[-345,22],[-326,18]],
    [[-442,-16],[-442,16]],[[-362,-16],[-362,16]],
    // Keep the exposed communication trenches clear of the supply road.
    [[-396,-24],[-400,-13]],[[-393,10],[-392,16]],
    [[-494,17],[-486,10]],[[-489,-12],[-473,-19],[-461,-36],[-438,-44],[-413,-51],[-398,-44],[-396,-24]],
    [[-303,16],[-292,21],[-280,16],[-266,22],[-251,23]],
    [[310,-21],[323,-16],[332,-20],[347,-18],[355,-23]],
  ], fields:[], props,
  palette:{grassA:0x647342,grassB:0x90914e,dry:0xc6a065,forest:0x394832,dirt:0xb78b62,dirtDark:0x644634,
    rock:0x646570,rockHi:0xada7a0,peak:0xe1e3ef,hq:0x9c7b5b,depot:0x948371,village:0xa38e7a,trench:0x614535},
  buildings:{walls:[0x977e70,0x877c72,0xb9aa8f,0x8f8881],roofs:[0x644238,0x464b57,0x416271],flatRoofs:true},
  vegetation:{treeA:'pine',treeB:'fir',forest:.565,lone:.015,grass:860,bushes:145,rocks:22,tint:[.94,1.02,1.03],hay:false},
  groves:[{x:-554,z:-17,r:58,clear:true},{x:-240,z:0,r:38,clear:true},{x:-8,z:2,r:85,clear:true},
    {x:187,z:0,r:39,clear:true},{x:-519,z:60,r:30},{x:-428,z:-95,r:36},{x:-295,z:-60,r:31}],
  vehicles:['rover','truck','medic','atv'],
  water:{color:0x327c90,opacity:.88},
  lighting:{sun:0xffddb1,sky:0xd8e6ff,fog:1.12,exposure:1.04},
  weather:{allowed:['clear','overcast','rain','fog'],default:'clear',time:'morning',precip:'rain'},
  audio:{ambience:'wind'},
};
