import type { MapDef, TreeKind } from '../MapDef';

// The airships need the full 400 m extent for their run-in. The towns inside
// it are much smaller. Keep their foundations level and random props outside.
function dropField(id:string, name:string, point:string, seed:number, trees:[TreeKind,TreeKind],
  style: Pick<MapDef,'biome'|'description'|'palette'|'water'|'roads'|'lighting'|'audio'|'buildings'|'weather'|'skyfall'>):MapDef {
  return {
    id, name, ...style, size:400, modes:['skyfall'],
    hq:[{x:-58,z:0},{x:58,z:0}],
    objectives:[{id:'A',name:point,x:0,z:0,r:12,site:'plaza'}], koth:0,
    terrain:{seed, base:4, amp:0, freq:.006, detail:0, border:105, siteMin:4, siteMax:4},
    vegetation:{treeA:trees[0],treeB:trees[1],forest:.48,lone:.02,bushes:0,grass:0,rocks:0,tint:[1,1,1],hay:false},
    groves:[{x:0,z:0,r:94,clear:true}],
    props:[], trenches:[], fields:[], vehicles:[],
  };
}

const sunspire=dropField('sunspire','Sunspire','Meridian Square',6391,['cypress','olive'],{
  biome:'Riviera port',
  description:'Open a tollhouse door for a shortcut into the square. The market leads under the clock, while the quay offers a longer view.',
  skyfall:{north:[26,26],south:[26,26],callouts:[['Clock Market',0,-27],['West Toll',-26,-6],['East Toll',26,6],['Long Quay',0,28]]},
  roads:[
    [[-58,0],[-34,0],[-28,8],[-14,8],[0,0],[14,-8],[28,-8],[34,0],[58,0]],
    [[-42,0],[-42,-25],[42,-25],[42,0]], [[0,-25],[0,0],[0,26]],
    [[-42,0],[-42,26],[42,26],[42,0]],
  ],
  palette:{grassA:0x95a868,grassB:0x869652,dirt:0xd3b88d,dirtDark:0xaf937c,hq:0xc6ae8d,village:0xcbb79c,rock:0xad9284},
  water:{color:0x1ea4b2,opacity:.88},
  buildings:{walls:[0xf1c58e,0xd97c65,0xf7ddbc,0xe6a95f,0x93c5ba],roofs:[0xb45138,0xce6044,0xac4738]},
  lighting:{sun:0xffecd0,sky:0xb5e5ff,fog:.78,exposure:1.04},
  weather:{allowed:['clear','overcast','fog','rain'],default:'clear',time:'afternoon',precip:'rain'},
  audio:{ambience:'harbour'},
});
sunspire.terrain.coast={z0:74,z1:103};
sunspire.terrain.border=67;

const bellgarden=dropField('bellgarden','Bellgarden','Bell Court',6563,['broad','fir'],{
  biome:'Mountain temple',
  skyfall:{north:[30,26],south:[30,30],callouts:[['Lantern Gallery',0,-29],['Moon Gate',0,16],['Blossom Garden',0,32]]},
  description:'Three courtyards meet beneath the bronze bell. Switch sides through the lantern gallery or slip through the moon gate from the blossom garden.',
  roads:[
    [[-58,0],[58,0]], ...[-28,28].map(z=>[[-30,z],[30,z]]),
    ...[-30,0,30].map(x=>[[x,-28],[x,28]]),
  ],
  palette:{grassA:0x71a565,grassB:0x94b576,dirt:0xceb594,dirtDark:0x9c7766,hq:0xb3a289,village:0xc6b499,rock:0x7c8b82},
  water:{color:0x477e7e,opacity:.85},
  buildings:{walls:[0xe7cdaa,0xb9442d],roofs:[0x28615b,0x254646]},
  lighting:{sun:0xffe2ba,sky:0xfff1ed,fog:1.12,exposure:1.07},
  weather:{allowed:['clear','overcast','fog','rain'],default:'clear',time:'morning',precip:'rain'},
  audio:{ambience:'birds'},
});
bellgarden.terrain.border=159;

const rimeworks=dropField('rimeworks','Rimeworks','Crystal Hoist',6779,['snowpine','snowpine'],{
  biome:'Glacial dockyard',
  skyfall:{north:[30,14],south:[31,14],callouts:[['Catwalk',0,-16],['Freight',0,24],['West Stairs',-26,-20],['East Stairs',26,-20]]},
  description:'Climb the north catwalk for a view of the hoist, run underneath it or weave between freight stacks on the south side.',
  roads:[
    [[-58,0],[58,0]], [[-38,0],[-32,-14],[32,-14],[38,0]],
    [[-38,0],[-32,14],[32,14],[38,0]], [[0,14],[0,0]],
    ...[-10,10].map(x=>[[x,-14],[x,0]]),
  ],
  palette:{grassA:0xc2d6e4,grassB:0xdce4ee,forest:0x94a8bb,rock:0x7791ab,dry:0xc6d8e1,dirt:0x9baab9,dirtDark:0x8394a7,
    hq:0xc0d0e2,village:0xbccfde,peak:0xf3fbff},
  water:{color:0x47749b,opacity:.95},
  buildings:{walls:[0xaabaca,0x324f73],roofs:[0x678398,0xd2dfeb]},
  lighting:{sun:0xffedde,sky:0xb4d7ff,fog:.86,exposure:1,snow:.42},
  weather:{allowed:['clear','overcast','fog','rain'],default:'clear',time:'morning',precip:'snow'},
  audio:{ambience:'alpine'},
});
rimeworks.season='Winter';
rimeworks.terrain.peakLine=23;

export const SKYFALL_ARENAS={sunspire,bellgarden,rimeworks};
export const SKYFALL_MAP_IDS=Object.keys(SKYFALL_ARENAS);
