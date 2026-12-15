import type { MapDef } from './MapDef';
import { MAPS } from './maps';

// Dedicated terrain keeps the original campaign maps and progression keys intact.
// Camp, three waypoints and the den follow a different route through each range.
export const passes={
  frostfang:[[-178,55],[-102,34],[-17,-50],[92,-17],[135,-8]],
  stonemaw:[[-175,-79],[-99,-48],[-22,58],[76,21],[125,0]],
} as const;
function clearings(frost:boolean){
  return passes[frost?'frostfang':'stonemaw'].map(([x,z],i)=>({x,z,r:i>=3?52:24,clear:true}));
}
const ice=MAPS.frost,rock=MAPS.alpine;
export const EMBER_PASS:MapDef={
  ...ice,id:'ember-pass',name:'Ember Pass',size:600,
  description:'Three frozen beacons mark the old caravan trail across the snow line.',
  hq:[{x:-246,z:0},{x:246,z:0}],
  terrain:{...ice.terrain,base:10,amp:14,detail:.74,river:undefined,ridge:{amp:4,freq:.008},
    hills:[{x:-105,z:-125,h:45,r:86},{x:27,z:115,h:49,r:102},{x:90,z:-144,h:54,r:105},
      {x:-64,z:140,h:32,r:86},{x:-56,z:8,h:10,r:64},{x:175,z:88,h:19,r:75}]},
  roads:[[[-246,0],[-178,55],[-104,36],[-68,-8],[-17,-50],[37,-45],[92,-17],[135,-8],[246,0]],
    [[-178,55],[-129,101],[-49,116],[27,115],[135,83],[171,89],[204,-18]]],
  objectives:[{id:'A',name:'Drovers’ rest',x:-135,z:109,r:22,site:'lodge'},
    {id:'B',name:'The watch',x:22,z:117,r:19,site:'outpost'},
    {id:'C',name:'Icefall',x:162,z:-119,r:21,site:'ruins'}],koth:1,
  trenches:[],fields:[],groves:clearings(true),vehicles:[],
  props:[{k:'chalet',x:-161,z:78,yaw:1.14},{k:'tent',x:-196,z:39},{k:'tower',x:-74,z:70},
    {k:'rocks',x:-130,z:-9},{k:'rocks',x:31,z:-79},{k:'arch',x:51,z:-36,yaw:1.12},
    {k:'chalet',x:-34,z:-89,yaw:-.9},{k:'ruin',x:130,z:54}],
  vegetation:{...ice.vegetation,forest:.53,lone:.036,rocks:55},
  lighting:{...ice.lighting,snow:.91,sky:0xa4c5e3,fog:0xb7cde0},
};
export const SHATTERPEAKS:MapDef={
  ...rock,id:'shatterpeaks',name:'The Shatterpeaks',size:600,
  description:'A path over a ridge leads past the broken gates of a mountain quarry.',
  hq:[{x:-246,z:0},{x:246,z:0}],
  terrain:{...rock.terrain,base:11,amp:11,detail:.8,ridge:{amp:5,freq:.008},ponds:undefined,
    hills:[{x:-96,z:115,h:50,r:96},{x:12,z:-95,h:51,r:93},{x:139,z:138,h:47,r:95},
      {x:-172,z:-180,h:37,r:90},{x:172,z:-145,h:63,r:102},{x:-40,z:36,h:9,r:76}]},
  roads:[[[-246,0],[-175,-79],[-99,-48],[-55,13],[-22,58],[23,58],[76,21],[125,0],[246,0]],
    [[-100,-48],[-89,-131],[22,-97],[135,-79],[195,17]]],
  objectives:[{id:'A',name:'Lower quarry',x:-91,z:-135,r:22,site:'ruins'},
    {id:'B',name:'The high chapel',x:23,z:-103,r:23,site:'temple'},
    {id:'C',name:'Sun gate',x:193,z:69,r:21,site:'ruins'}],koth:1,
  trenches:[],fields:[],groves:clearings(false),vehicles:[],
  props:[{k:'arch',x:-140,z:-65,yaw:1.27},{k:'tent',x:-162,z:-96},{k:'ruin',x:-117,z:-1},
    {k:'arch',x:19,z:58,yaw:-1.25},{k:'statue',x:4,z:81},{k:'tower',x:-55,z:87},
    {k:'rocks',x:48,z:-43},{k:'rocks',x:-70,z:-76},{k:'ruin',x:72,z:88},{k:'rocks',x:144,z:55}],
  palette:{...rock.palette,dirt:0xb47d49,grassA:0x8c9048,grassB:0x9aaf60,rock:0x716775,rockHi:0xb19e85},
  vegetation:{...rock.vegetation,forest:.65,lone:.015,rocks:120},
};
