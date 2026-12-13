import type { MapDef, Prop } from '../MapDef';

const rocks = (...points: [number, number][]): Prop[] => points.map(([x, z]) => ({ k: 'rocks', x, z }));

/** Each viaduct footing doubles as a small shelter with a doorway looking into the cut. */
export const signalHouses = [-96, -32, 32, 96];

const briarwood = (wood: MapDef): MapDef => ({
  ...wood, id: 'briarwood', name: 'Briarwood Cut', size: 400, biome: 'Woodland railway', season: 'Autumn',
  description: 'An iron railway spans the cut between two wooded ridges. Follow the ravine beneath the train or wind through the trenches to the signal houses.',
  terrain: {
    seed: 3151, base: 6, amp: 5, freq: .006, detail: .52, border: 64, siteMin: 6, siteMax: 9,
    hills: [-1, 1].flatMap(s => [
      { x: 0, z: s * 158, h: 25, r: 50 }, { x: -105*s, z: 108*s, h: 33, r: 45 },
      { x: 104*s, z: 76*s, h: 13, r: 44 }, { x: -36*s, z: 52*s, h: 12, r: 30 },
      { x: 150*s, z: 140*s, h: 24, r: 55 },
    ]),
  },
  palette: { grassA: 0x89944e, grassB: 0x728247, dry: 0xb49a55, dirt: 0x956f4d, forest: 0x465632, trench: 0x65503c },
  vegetation: { ...wood.vegetation, treeA: 'broad', treeB: 'fir', forest: .42, lone: .022, bushes: 1150, grass: 4400, rocks: 44, hay: false },
  groves: signalHouses.map(z => ({ x: 0, z, r: 10, clear: true })),
  hq: [{ x: -160, z: 0 }, { x: 160, z: 0 }],
  objectives: [
    { id: 'A', name: 'West Lodge', x: -86, z: 11, r: 17, site: 'outpost' },
    { id: 'B', name: 'Sawmill Ruins', x: -55, z: -77, r: 20, site: 'ruins', raise: 5 },
    { id: 'C', name: 'Under the Trestle', x: 0, z: 0, r: 17, site: 'outpost' },
    { id: 'D', name: 'Charcoal Camp', x: 55, z: 77, r: 19, site: 'outpost', raise: 5 },
    { id: 'E', name: 'East Lodge', x: 86, z: -11, r: 17, site: 'outpost' },
  ],
  koth: 2,
  roads: [
    [[-160, 0], [-119, 10], [-86, 11], [-46, -4], [0, 0], [46, 4], [86, -11], [119, -10], [160, 0]],
    ...[-1, 1].flatMap(s => [
      [[160*s, 0], [123*s, 45*s], [55*s, 77*s], [0, 66*s], [-56*s, 60*s], [-119*s, 10*s]],
      [[0, 66*s], [-12*s, 40*s], [-12*s, 24*s], [0, 0]],
      [[55*s, 77*s], [46*s, 4*s]],
    ]),
  ],
  trenches: [-1, 1].map(s => [[-91*s, 39*s], [-73*s, 30*s], [-61*s, 41*s], [-44*s, 30*s], [-33*s, 39*s], [-20*s, 29*s]]),
  fields: [],
  props: [
    ...signalHouses.map(z => ({ k: 'house' as const, x: 0, z, w: 8, d: 8, s: 4, yaw: z < 0 ? Math.PI : 0 })),
    ...[-1, 1].flatMap((s): Prop[] => [
      { k: 'bunker', x: 31*s, z: 23*s, yaw: -1.8*s }, { k: 'tent', x: 84*s, z: 50*s },
      { k: 'wreck', x: 52*s, z: -10*s, yaw: 1.24 }, { k: 'depotcrate', x: 9*s, z: 30*s },
      { k: 'crates', x: 21*s, z: -9*s, s: 4 }, { k: 'barrels', x: 73*s, z: 23*s },
      { k: 'sandbags', x: 27*s, z: 8*s, x2: 34*s, z2: 5*s },
      { k: 'wall', x: 23*s, z: 45*s, x2: 36*s, z2: 52*s },
      { k: 'fence', x: -29*s, z: 71*s, x2: -9*s, z2: 75*s },
    ]),
    ...rocks([-22, -18], [22, 18], [62, 14], [-62, -14], [-86, -64], [86, 64], [-114, 32], [114, -32]),
  ],
  vehicles: ['rover', 'rover', 'truck', 'medic', 'atv'],
  lighting: { sun: 0xffedca, sky: 0xe5ecff, fog: 1.05, exposure: 1.04 },
  weather: { ...wood.weather, time: 'morning' },
  layers: [{
    id: 'signature', name: 'The Morning Express', modes: ['koth', 'tdm', 'frontlines'],
    desc: 'On foot beneath the railway. Two trenches lead past the lodges to the signal houses above and below the central camp.',
    objectives: [0, 2, 4], order: [0, 2, 4], owners: [0, -1, 1], vehicles: 'none', battlegroups: ['light', 'light'],
    tickets: .82, weather: 'clear', time: 'morning', events: false,
  }],
});

/** The flanking walls are destructible. The hall stays in place as the foundation of the watch. */
function ridgeFort(x: number, z: number): Prop[] {
  return [
    { k: 'house', x, z: z - 17, w: 16, d: 10, s: 7, yaw: Math.PI },
    { k: 'depotcrate', x: x - 15, z: z + 7 }, { k: 'aidpost', x: x + 14, z: z - 9 },
    { k: 'crates', x: x - 11, z: z - 8, s: 4 }, { k: 'tower', x: x + 16, z: z + 16 },
    ...[-1, 1].flatMap((s): Prop[] => [
      { k: 'bastion', x: x + s*22, z: z + 11, yaw: -s*Math.PI/2 },
      { k: 'bastion', x: x + s*22, z: z - 16, yaw: -s*Math.PI/2 },
      ...[16, 10].map(dx => ({ k: 'rampart' as const, x: x + s*dx, z: z + 11 })),
      { k: 'rampart', x: x + s*22, z: z - 9, yaw: Math.PI/2 },
      { k: 'sandbags', x: x + s*8, z: z + 5, x2: x + s*6, z2: z + 9 },
    ]),
  ];
}

const greywatch = (alpine: MapDef): MapDef => ({
  ...alpine, id: 'greywatch', name: 'Greywatch Heights', size: 600, biome: 'Mountain fortresses',
  description: 'Two high forts guard the ridge above the shepherds’ village. The orchard road climbs the saddle in stages. A longer path leads around the southern crags.',
  terrain: {
    seed: 3173, base: 7, amp: 6, freq: .004, detail: .56, border: 134, siteMin: 7, siteMax: 11, peakLine: 53,
    ridge: { amp: 3, freq: .009 },
    hills: [
      { x: -106, z: -24, h: 10, r: 75 }, { x: 0, z: 18, h: 26, r: 88 },
      { x: 113, z: -14, h: 29, r: 104 }, { x: 168, z: 38, h: 17, r: 68 },
      { x: 17, z: -142, h: 64, r: 53 }, { x: 46, z: 139, h: 48, r: 41 },
      { x: -175, z: -187, h: 92, r: 73 }, { x: 211, z: -206, h: 86, r: 76 },
      { x: -121, z: 210, h: 69, r: 64 }, { x: 194, z: 193, h: 74, r: 71 },
    ],
  },
  hq: [{ x: -258, z: 40 }, { x: 258, z: 40 }],
  objectives: [
    { id: 'A', name: 'Goat Market', x: -163, z: 45, r: 24, site: 'village', raise: 3 },
    { id: 'B', name: 'Chapel Bend', x: -95, z: -43, r: 20, site: 'ruins', raise: 14 },
    { id: 'C', name: 'Fort Lark', x: -3, z: 24, r: 23, site: 'court', raise: 32 },
    { id: 'D', name: 'Slate Camp', x: 86, z: -57, r: 20, site: 'outpost', raise: 29 },
    { id: 'E', name: 'Fort Greywatch', x: 164, z: 38, r: 24, site: 'court', raise: 40 },
  ],
  koth: 2,
  roads: [
    [[-258,40],[-163,45],[-100,46],[-59,24],[-3,24],[48,24],[93,47],[164,38],[258,40]],
    [[-217,42],[-176,-25],[-95,-43],[-46,-61],[10,-51],[86,-57],[163,-44],[215,-3],[258,40]],
    [[-163,45],[-123,6],[-95,-43],[-54,-12],[-59,24]],
    [[-3,24],[34,-9],[48,-32],[86,-57],[91,1],[93,47]],
    [[-163,45],[-109,111],[-41,127],[-3,85],[33,78],[93,111],[164,99],[164,38]],
    [[-3,24],[-3,85]], [[93,47],[93,111]], [[163,-44],[164,38]],
  ],
  trenches: [
    [[-116,76],[-98,68],[-83,81],[-64,68],[-49,81],[-32,73]],
    [[-37,-27],[-21,-37],[-7,-26],[9,-36],[18,-26]],
    [[117,-26],[133,-17],[143,-26],[155,-12]],
  ],
  fields: [[-202,-150,94,132,0],[-240,-204,-85,-29,1]],
  props: [
    ...ridgeFort(-3,24), ...ridgeFort(164,38),
    { k: 'chapel', x: -92, z: -74, yaw: .1 }, { k: 'chalet', x: -138, z: -19, yaw: .37 },
    { k: 'bunker', x: -65, z: 46, yaw: 1.44 }, { k: 'bunker', x: 60, z: 8, yaw: 1.61 },
    { k: 'bunker', x: 124, z: -45, yaw: 1.15 }, { k: 'bunker', x: 119, z: 75, yaw: 1.75 },
    { k: 'ruin', x: 48, z: -61, yaw: 1.1 }, { k: 'ruin', x: -71, z: 102, yaw: .51 },
    { k: 'wreck', x: -91, z: 37, yaw: .64 }, { k: 'wreck', x: 79, z: 61, yaw: -.64 },
    { k: 'wall', x: -45, z: 42, x2: -25, z2: 56 }, { k: 'wall', x: 59, z: 48, x2: 71, z2: 55 },
    { k: 'sandbags', x: 158, z: -3, x2: 149, z2: 6 }, { k: 'tent', x: -14, z: 64 },
    ...rocks([-22,-9],[24,-13],[122,7],[-137,-57],[-191,-7],[-122,20],[204,61],[-42,109],[16,64]),
  ],
  vegetation: { ...alpine.vegetation, forest: .565, bushes: 410, rocks: 105, grass: 3500 },
  vehicles: ['rover','rover','truck','apc','atv','medic'],
  lighting: { ...alpine.lighting, fog: .76 },
  weather: { ...alpine.weather, time: 'afternoon' },
  layers: [{
    id: 'signature', name: 'The Long Ascent', modes: ['invasion','aas','conquest'],
    desc: 'Climb from Goat Market past the old chapel to Fort Lark. Follow the ridge through Slate Camp to the highest watchtower.',
    order: [0,1,2,3,4], vehicles: 'light', tickets: 1.15, battlegroups: ['light','recon'],
    weather: 'clear', time: 'afternoon', events: false,
  }],
});

/** Short terraces with doors opening onto a street. Leave narrow cuts between the rows. */
function terraces(side:number):Prop[] {
  const row = (z:number, xs:number[], face:number):Prop[] => xs.map((x,i) => ({
    k: (i + Math.abs(z))%5===0 ? 'ruin' : 'house', x:x*side, z, w:12, d:10,
    s: 6 + (i+side+3)%3*3, yaw: face < 0 ? 0 : Math.PI,
  }));
  return [
    ...row(-132,[35,51,67,83,99,115,131,147],1), ...row(-67,[102,118,150],-1),
    ...row(76,[38,54,70,86,102,118,150],-1), ...row(144,[56,72,88,104,120],-1),
    { k:'house', x:side*38, z:side*27, w:13, d:13, s:10, yaw:side>0?0:Math.PI },
    { k:'ruin', x:side*38, z:-side*29, w:12, d:14, yaw:side>0?0:Math.PI },
    { k:'house', x:side*17, z:side*55, w:7, d:12, s:6, yaw:side>0?0:Math.PI },
    { k:'depotcrate', x:side*17, z:-side*58 },
    { k:'crates', x:side*32, z:-side*9, s:3 },
    { k:'wreck', x:side*52, z:side*8, yaw:1.25 }, { k:'wreck', x:side*117, z:-97, yaw:1.8 },
    { k:'wall', x:side*69, z:39, x2:side*55, z2:39 }, { k:'crates', x:side*101, z:42, s:4 },
    { k:'barrier', x:side*19, z:-82, yaw:1.4 }, { k:'sandbags', x:side*21, z:38, x2:side*19, z2:48 },
    { k:'fountain', x:side*96, z:106 }, { k:'statue', x:side*112, z:-49 },
    { k:'ruin', x:side*128, z:47, w:11, d:9 }, { k:'aidpost', x:side*153, z:60 },
  ];
}

const mourning = (city:MapDef):MapDef => ({
  ...city, id:'mourning', name:'Mourning Bells', size:400, biome:'Brick canal district',
  description:'The carillons face each other across a rain-dark canal. The bridge links two market squares. North of it the old lock is shallow enough to cross.',
  terrain:{
    seed:3181, base:3, amp:2, freq:.004, detail:.19, border:20, siteMin:3, siteMax:4,
    river:{ x:0, a1:0, a2:0, f1:.01, f2:.01, p2:0, ford:-89 },
  },
  hq:[{x:-160,z:0},{x:160,z:0}],
  objectives:[
    { id:'A', name:'Printer Street', x:-86, z:0, r:21, site:'blocks' },
    { id:'B', name:'Lock House', x:-60, z:-89, r:19, site:'compound' },
    { id:'C', name:'Bell Bridge', x:0, z:0, r:22, site:'bridge' },
    { id:'D', name:'Glassworks', x:60, z:-89, r:19, site:'ruins' },
    { id:'E', name:'Silk Exchange', x:86, z:0, r:21, site:'blocks' },
  ],
  koth:2,
  roads:[
    [[-160,0],[-86,0],[-36,0],[36,0],[86,0],[160,0]],
    [[-160,0],[-134,-42],[-134,-89],[-60,-89],[60,-89],[134,-89],[134,-42],[160,0]],
    ...[-1,1].flatMap(s=>[
      [[134*s,-48],[26*s,-48],[26*s,-89]],
      [[86*s,-48],[86*s,54],[26*s,54],[26*s,116],[134*s,116],[134*s,54],[86*s,54]],
      [[48*s,-48],[48*s,0],[48*s,54]], [[134*s,54],[134*s,0]],
    ]),
  ],
  trenches:[[[49,95],[64,105],[76,94],[88,106]]],
  fields:[], props:[...terraces(-1), ...terraces(1)],
  buildings:{ walls:[0x8e483b,0x94594c,0xb87957,0xb98769,0xa76550,0x86665d], roofs:[0x46515d,0x53535a,0x674741], flatRoofs:true },
  palette:{ ...city.palette, grassA:0x68734c, grassB:0x79805b, dirt:0x72635d, village:0x8c8077, dry:0x957663 },
  water:{ color:0x315b67, opacity:.82 },
  vegetation:{ ...city.vegetation, treeB:'dead', bushes:100, rocks:5, grass:500, lone:.003 },
  groves:[{ x:0, z:0, r:166, clear:true }],
  vehicles:['rover','rover','truck','apc','medic'],
  weather:{ ...city.weather, default:'rain', time:'afternoon' },
  lighting:{ sun:0xffefdd, sky:0xdcecff, fog:.83, exposure:1.07 },
  layers:[{
    id:'signature', name:'Five Chimes', modes:['conquest','frontlines','skirmish'],
    desc:'Five districts in the rain. Cross at Bell Bridge or take the northern lock between the glassworks and the walled yard.',
    vehicles:'light', battlegroups:['light','light'], weather:'rain', time:'afternoon', events:false, tickets:.93,
  }],
});

export function marches(originals: Record<string, MapDef>): MapDef[] {
  return [briarwood(originals.valley), greywatch(originals.alpine), mourning(originals.capital)];
}
