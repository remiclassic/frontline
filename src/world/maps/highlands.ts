import type { MapDef, Prop } from '../MapDef';

const rocks = (...points: [number, number][]): Prop[] => points.map(([x, z]) => ({ k: 'rocks', x, z }));

// Start and displacement in metres. The two sidings stop short of one another at the north platform.
export const frostbiteRail: [number, number, number, number][] = [
  [-290, 10, 252, 0], [290, 10, -252, 0],
];

/** The same hall and two breakable wings guard each end of the valley.
 * Leave a wide carriageway through the middle and a footpath behind each wing. */
function canyonKeep(side: -1 | 1): Prop[] {
  const x = side * 152, yaw = side * Math.PI / 2;
  const props: Prop[] = [
    { k: 'house', x: x + side * 19, z: -18, w: 17, d: 10, s: 6, yaw },
    { k: 'aidpost', x: x + side * 15, z: 14, yaw },
    { k: 'depotcrate', x: x + side * 7, z: 10 },
    { k: 'crates', x: x - side * 5, z: -10, s: 4 },
  ];
  for (const sign of [-1, 1]) {
    props.push({ k: 'bastion', x: x - side * 23, z: sign * 11, yaw });
    for (const z of [18, 24, 30]) props.push({ k: 'rampart', x: x - side * 23, z: sign * z, yaw });
    for (const offset of [-18.8, -12.8, -6.8]) props.push({ k: 'rampart', x: x + side * offset, z: sign * 33 });
    props.push({ k: 'tower', x: x + side * 6, z: sign * 32 });
  }
  return props;
}

/** Shared architecture, foliage and weather capabilities come from the local biomes.
 * Terrain, routes, cover, objective order and featured layers are authored for each battlefield. */
export function highlandMaps(base: Record<string, MapDef>): MapDef[] {
  const { valley, coast, dust, frost } = base;

  const ironwood: MapDef = {
    ...valley, id: 'ironwood', name: 'Ironwood Valley', size: 1000, biome: 'Forest and farmland',
    description: 'The relay overlooks seven sites among farms and fir woods. If the stone bridge falls, the road past Reed Farm crosses at the southern ford.',
    terrain: {
      seed: 2281, base: 4, amp: 13, freq: 0.0044, detail: 0.95,
      river: { x: 104, a1: 21, f1: 0.016, a2: 13, f2: 0.009, p2: 0, ford: 174 },
      hills: [
        { x: -27, z: -19, h: 13, r: 68 }, { x: -260, z: 108, h: 18, r: 75 },
        { x: 294, z: 87, h: 14, r: 80 }, { x: -42, z: -251, h: 31, r: 96 },
        { x: 250, z: -313, h: 24, r: 122 }, { x: -194, z: 348, h: 30, r: 116 },
        { x: 231, z: 352, h: 35, r: 100 },
      ],
      border: 80, siteMin: 6, siteMax: 14, peakLine: 45,
    },
    palette: { grassA: 0x789950, grassB: 0x719244, forest: 0x36583b, fieldA: 0xb9b067, fieldB: 0x87974a, fieldC: 0xa38054 },
    vegetation: { ...valley.vegetation, treeA: 'fir', forest: 0.56, bushes: 610, grass: 3400, rocks: 74 },
    groves: [{ x: -96, z: 80, r: 45 }, { x: -238, z: 126, r: 58 }, { x: 300, z: 86, r: 41 }, { x: 17, z: -138, r: 49 }],
    hq: [{ x: -440, z: 0 }, { x: 440, z: 0 }],
    objectives: [
      { id: 'A', name: 'Amber Fields', x: -294, z: -32, r: 25, site: 'farm' },
      { id: 'B', name: 'Bellwood', x: -174, z: -176, r: 28, site: 'village' },
      { id: 'C', name: 'Pine Barracks', x: -130, z: 146, r: 23, site: 'outpost' },
      { id: 'D', name: 'Ironwood Relay', x: -27, z: -19, r: 24, site: 'radio', raise: 12 },
      { id: 'E', name: 'Alder Bridge', x: 104, z: 0, r: 24, site: 'bridge' },
      { id: 'F', name: 'Reed Farm', x: 208, z: 174, r: 25, site: 'farm' },
      { id: 'G', name: 'Timber Yard', x: 296, z: -43, r: 25, site: 'depot' },
    ],
    koth: 3,
    roads: [
      [[-440, 0], [-366, -18], [-294, -32], [-204, -11], [-99, -35], [-36, 2], [0, 0], [64, 0], [152, 0], [233, -43], [296, -43], [373, -21], [440, 0]],
      [[-366, -18], [-340, 79], [-256, 171], [-130, 146], [-32, 177], [60, 174], [169, 174], [208, 174], [315, 166], [379, 75], [440, 0]],
      [[-294, -32], [-260, -121], [-174, -176], [-65, -137], [7, -70], [64, 0]],
      [[-204, -11], [-156, 60], [-130, 146], [-42, 66], [0, 0]],
      [[-42, 66], [14, 133], [60, 174]],
      [[152, 0], [184, -95], [242, -154], [338, -134], [373, -21]],
      [[152, 0], [214, 64], [208, 174]],
    ],
    trenches: [
      [[-68, -7], [-61, 26], [-74, 56]], [[44, 26], [32, 51], [39, 87]],
      [[-147, -117], [-116, -110], [-96, -87]], [[181, -64], [194, -34], [187, -8]],
      [[-54, 193], [-22, 205], [10, 199]], [[247, 128], [276, 117], [304, 125]],
    ],
    fields: [
      [-344, -286, -147, -78, 0], [-363, -298, 16, 64, 1], [-246, -189, -98, -44, 1],
      [162, 210, 224, 293, 0], [250, 311, 196, 257, 1], [263, 333, -230, -168, 0],
    ],
    props: [
      { k: 'bunker', x: -80, z: -11, yaw: -1.57 }, { k: 'bunker', x: 164, z: -24, yaw: 1.57 },
      { k: 'bunker', x: -154, z: -104, yaw: -2.2 }, { k: 'bunker', x: 151, z: 202, yaw: 1.2 },
      { k: 'bunker', x: 52, z: 147, yaw: -1.95 }, { k: 'ruin', x: -221, z: 51, yaw: 0.4 },
      { k: 'ruin', x: 242, z: 28, yaw: -0.5 }, { k: 'chapel', x: -79, z: -154, yaw: 2.4 },
      { k: 'tower', x: 47, z: -26 }, { k: 'tower', x: 180, z: 86 }, { k: 'tower', x: -175, z: 115 },
      { k: 'wreck', x: -118, z: -44, yaw: 1.1 }, { k: 'wreck', x: 168, z: 14, yaw: -0.9 },
      { k: 'wreck', x: 20, z: 184, yaw: 1.6 }, { k: 'house', x: -346, z: 118, w: 8, d: 7, yaw: 1.8 },
      { k: 'house', x: 308, z: 144, w: 8, d: 7, yaw: -2.5 }, { k: 'house', x: -25, z: 122, yaw: -0.5 },
      { k: 'fence', x: -363, z: 64, x2: -298, z2: 64 }, { k: 'fence', x: 250, z: 196, x2: 311, z2: 196 },
      { k: 'wall', x: -238, z: 36, x2: -221, z2: 33 }, { k: 'wall', x: 232, z: 13, x2: 253, z2: 12 },
      { k: 'sandbags', x: 60, z: 156, x2: 52, z2: 163 }, { k: 'sandbags', x: 148, z: 187, x2: 156, z2: 192 },
      ...rocks([-220, -182], [-55, -70], [-75, 120], [71, 67], [225, 89], [131, -114], [-271, 217], [23, -210], [-362, -176], [260, -117], [135, 262]),
    ],
    lighting: { sun: 0xfff2dc, sky: 0xe2f3ff, fog: 0.87, exposure: 1 },
    weather: { ...valley.weather, time: 'morning' },
    layers: [{
      id: 'signature', name: 'Two Crossings', modes: ['conquest', 'raas', 'territory', 'sandbox'],
      desc: 'Follow the relay mast to Alder Bridge for the shortest crossing. The wooded southern loop leads to the ford at Reed Farm.',
      tickets: 1.15, vehicles: 'standard', battlegroups: ['combined', 'combined'], time: 'morning', weather: 'clear', events: true,
    }],
  };

  const shattered: MapDef = {
    ...coast, id: 'shattered', name: 'Shattered Coast', size: 800, biome: 'Tidal inlets',
    description: 'Two lights mark the inlets on either side of Gull Quay. Follow the shore past the fishing village or take the inland road through the ruined fort.',
    terrain: {
      seed: 2694, base: 4, amp: 7, freq: 0.005, detail: 0.65, coast: { z0: 176, z1: 245 },
      hills: [{ x: -111, z: 24, h: 14, r: 62 }, { x: 130, z: 31, h: 18, r: 77 },
        { x: -170, z: 216, h: 5, r: 12 }, { x: 170, z: 204, h: 7, r: 12 },
        { x: -240, z: -132, h: 42, r: 110 }, { x: 8, z: -200, h: 32, r: 100 }, { x: 226, z: -177, h: 36, r: 97 }],
      // A chain of overlapping channels separates the two beacon rocks from the beach.
      ponds: [-1, 1].flatMap(side => [[170, 191], [147, 198], [193, 198], [136, 219], [204, 219]]
        .map(([x, z]) => ({ x: side * x, z: side < 0 ? z : z - 12, r: 17, depth: 4 }))),
      border: 48, siteMin: 3, siteMax: 7, peakLine: 49,
    },
    hq: [{ x: -344, z: 126 }, { x: 344, z: 126 }],
    objectives: [
      { id: 'A', name: 'Netmakers Row', x: -233, z: 129, r: 28, site: 'village' },
      { id: 'B', name: 'Broken Fort', x: -111, z: 24, r: 24, site: 'ruins', raise: 13 },
      { id: 'C', name: 'Gull Quay', x: 0, z: 201, r: 28, site: 'harbour' },
      { id: 'D', name: 'Signal Bluff', x: 129, z: 29, r: 24, site: 'radio', raise: 16 },
      { id: 'E', name: 'Salt Stores', x: 230, z: 130, r: 26, site: 'compound' },
    ],
    koth: 2,
    roads: [
      [[-344, 126], [-289, 143], [-233, 129], [-166, 145], [-93, 153], [-48, 170], [-38, 201], [0, 201], [38, 201], [48, 170], [93, 153], [161, 145], [230, 130], [284, 149], [344, 126]],
      [[-344, 126], [-278, 49], [-195, 8], [-111, 24], [-33, 54], [22, 49], [130, 31], [216, 17], [282, 51], [344, 126]],
      [[-233, 129], [-195, 8]], [[-111, 24], [-67, 102], [-93, 153]],
      [[-67, 102], [2, 124], [71, 102]], [[130, 31], [71, 102], [93, 153]], [[216, 17], [230, 130]],
    ],
    trenches: [[[-168, 101], [-145, 89], [-112, 92]], [[107, 103], [138, 96], [165, 101]], [[-26, 155], [0, 148], [26, 155]]],
    fields: [[-267, -210, 51, 82, 1], [236, 267, 79, 118, 0]],
    props: [
      { k: 'lighthouse', x: -170, z: 216 }, { k: 'lighthouse', x: 170, z: 204 },
      { k: 'bunker', x: -75, z: 180, yaw: 2.7 }, { k: 'bunker', x: 75, z: 180, yaw: -2.7 },
      { k: 'bunker', x: 118, z: 67, yaw: 2.2 }, { k: 'bunker', x: -119, z: 64, yaw: -2.2 },
      { k: 'hut', x: -272, z: 184, yaw: 0.4 }, { k: 'hut', x: -255, z: 191, yaw: 0.2 },
      { k: 'hut', x: 273, z: 179, yaw: -0.25 }, { k: 'hut', x: 253, z: 186, yaw: -0.55 },
      { k: 'tower', x: -47, z: 138 }, { k: 'tower', x: 48, z: 138 },
      { k: 'bastion', x: -133, z: 48 }, { k: 'bastion', x: -92, z: 51 },
      { k: 'wreck', x: -185, z: 124, yaw: 1.7 }, { k: 'wreck', x: 165, z: 128, yaw: 1.1 },
      { k: 'ruin', x: 23, z: 84, yaw: 0.3 }, { k: 'ruin', x: -11, z: 75, yaw: -0.45 },
      { k: 'wall', x: -4, z: 85, x2: 13, z2: 89 }, { k: 'wall', x: 168, z: 47, x2: 176, z2: 71 },
      { k: 'container', x: -56, z: 187, yaw: 0.2 }, { k: 'crates', x: 53, z: 193, s: 5 },
      ...rocks([-219, -72], [-257, 21], [-33, -18], [41, 6], [166, -62], [196, 74], [-191, 69], [277, -7]),
    ],
    groves: [{ x: -179, z: 65, r: 37 }, { x: 183, z: 77, r: 29 }, { x: -104, z: 196, r: 20, clear: true }, { x: 104, z: 196, r: 20, clear: true }],
    vegetation: { ...coast.vegetation, treeB: 'jungle', forest: 0.57, bushes: 760, grass: 3300 },
    water: { color: 0x217e92, opacity: 0.78 },
    layers: [{
      id: 'signature', name: 'Landfall', modes: ['invasion', 'aas', 'conquest'],
      desc: 'Three waterfront objectives. Reach Gull Quay by sea or use the hill road to bypass the beach. Both sides have boats and helicopters.',
      objectives: [0, 2, 4], order: [0, 2, 4], vehicles: 'light', battlegroups: ['airmobile', 'light'],
      weather: 'clear', time: 'sunset', events: false, tickets: 1.05,
    }],
  };

  const twinfang: MapDef = {
    ...dust, id: 'twinfang', name: 'Twinfang Canyon', size: 600, biome: 'Red sandstone gorge',
    description: 'Two stone keeps face one another across the gorge. A direct carriage road crosses the river, with a second route through the northern shallows.',
    terrain: {
      seed: 2723, base: 4, amp: 6, freq: 0.004, detail: 0.54, border: 99, siteMin: 5, siteMax: 9,
      river: { x: 0, a1: 7, f1: 0.023, a2: 4, f2: 0.013, p2: 0, ford: -122 },
      hills: [-1, 1].flatMap(side => [
        { x: side * 95, z: 116, h: 37, r: 43 }, { x: side * 175, z: 153, h: 53, r: 55 },
        { x: side * 220, z: -140, h: 48, r: 54 }, { x: side * 99, z: -207, h: 56, r: 60 },
        { x: side * 88, z: -61, h: 17, r: 26 }, { x: side * 239, z: 92, h: 31, r: 46 },
      ]),
    },
    palette: { ...dust.palette, rock: 0xa45f40, rockHi: 0xcf8c51, grassA: 0xc89355, dirt: 0xbb7947, dry: 0xd6945c },
    vegetation: { ...dust.vegetation, treeA: 'dead', forest: 0.71, lone: 0.012, rockTint: [1.26, 0.83, 0.59] },
    hq: [{ x: -258, z: 0 }, { x: 258, z: 0 }],
    objectives: [
      { id: 'A', name: 'Ember Keep', x: -152, z: 0, r: 24, site: 'court' },
      { id: 'B', name: 'Red Step', x: -115, z: -117, r: 20, site: 'outpost' },
      { id: 'C', name: 'Fang Bridge', x: 0, z: 0, r: 23, site: 'bridge' },
      { id: 'D', name: 'White Step', x: 115, z: -117, r: 20, site: 'outpost' },
      { id: 'E', name: 'Ash Keep', x: 152, z: 0, r: 24, site: 'court' },
    ],
    koth: 2,
    roads: [
      [[-258, 0], [-152, 0], [-77, -8], [-40, 0], [40, 0], [77, 8], [152, 0], [258, 0]],
      [[-258, 0], [-206, -58], [-115, -117], [-51, -122], [51, -122], [115, -117], [206, -58], [258, 0]],
      [[-206, -58], [-197, 0], [-150, 57], [-93, 47], [-40, 0]],
      [[206, -58], [197, 0], [150, 57], [93, 47], [40, 0]],
      [[-51, -122], [-40, 0]], [[51, -122], [40, 0]],
    ],
    trenches: [[[-106, 15], [-76, 21], [-58, 32]], [[106, -15], [76, -21], [58, -32]]], fields: [],
    props: [
      ...canyonKeep(-1), ...canyonKeep(1),
      { k: 'arch', x: -88, z: 49, yaw: 1.8 }, { k: 'arch', x: 88, z: 49, yaw: 1.34 },
      { k: 'wreck', x: -79, z: -24, yaw: 1.1 }, { k: 'wreck', x: 79, z: 24, yaw: -1.4 },
      { k: 'ruin', x: -62, z: -85, yaw: 0.2 }, { k: 'ruin', x: 67, z: -92, yaw: -0.2 },
      { k: 'sandbags', x: -53, z: -103, x2: -56, z2: -112 }, { k: 'sandbags', x: 63, z: -104, x2: 65, z2: -113 },
      ...rocks([-188, 69], [188, 69], [-186, -84], [186, -84], [-69, -42], [69, -42], [-44, 53], [44, 53]),
    ],
    vehicles: ['rover', 'rover', 'truck', 'apc', 'tank', 'atv', 'medic'],
    layers: [{
      id: 'signature', name: 'Keep to Keep', modes: ['frontlines', 'aas', 'territory'],
      desc: 'Fang Bridge links the two keeps. If the span gives way, a second crossing lies between the northern outposts.',
      objectives: [0, 2, 4], owners: [0, -1, 1], order: [0, 2, 4], battlegroups: ['mechanized', 'mechanized'],
      vehicles: 'standard', tickets: 0.9, time: 'sunset', weather: 'clear', events: false,
    }],
  };

  const frostbite: MapDef = {
    ...frost, id: 'frostbite', name: 'Frostbite Pass', size: 800, biome: 'Snowbound railway',
    description: 'The railway cuts through a mountain pass between two chalet villages. A fortress overlooks the station and a frozen lake opens a southern shortcut.',
    season: 'Winter',
    terrain: {
      seed: 2843, base: 5, amp: 6, freq: 0.0032, detail: 0.36, border: 120, siteMin: 6, siteMax: 11, peakLine: 29,
      hills: [
        { x: -110, z: -185, h: 56, r: 69 }, { x: 82, z: -143, h: 24, r: 64 },
        { x: -248, z: 159, h: 51, r: 83 }, { x: 239, z: -152, h: 53, r: 81 },
        { x: -295, z: -276, h: 56, r: 83 }, { x: 120, z: 235, h: 60, r: 74 },
        { x: -102, z: 271, h: 51, r: 84 }, { x: 82, z: -295, h: 59, r: 84 },
      ],
      ponds: [{ x: -4, z: 145, r: 62, depth: 4 }],
    },
    hq: [{ x: -350, z: 0 }, { x: 350, z: 0 }],
    objectives: [
      { id: 'A', name: 'Snowbell', x: -215, z: -97, r: 25, site: 'lodge' },
      { id: 'B', name: 'Icehouse', x: -106, z: 110, r: 23, site: 'outpost' },
      { id: 'C', name: 'Switchback Station', x: 0, z: 42, r: 28, site: 'depot' },
      { id: 'D', name: 'Fort Rime', x: 82, z: -143, r: 26, site: 'court', raise: 22 },
      { id: 'E', name: 'Whitepines', x: 219, z: 102, r: 25, site: 'lodge' },
    ],
    koth: 2,
    roads: [
      [[-350, 0], [350, 0]],
      [[-298, 10], [298, 10]],
      [[-350, 0], [-289, -51], [-215, -97], [-138, -85], [-61, -69], [7, -88], [82, -143], [149, -95], [213, -57], [291, -45], [350, 0]],
      [[-350, 0], [-274, 54], [-195, 63], [-106, 110], [-29, 145], [53, 145], [141, 107], [219, 102], [298, 43], [350, 0]],
      [[-215, -97], [-180, 0], [-195, 63]], [[219, 102], [183, 0], [149, -95]],
      [[-106, 110], [-64, 64], [-47, 34], [-45, 0], [-61, -69]],
      [[7, -88], [44, -44], [45, 0], [46, 44], [141, 107]],
    ],
    trenches: [[[-109, -19], [-81, -29], [-57, -21]], [[97, 21], [124, 31], [149, 28]], [[-32, -56], [3, -48], [25, -56]]],
    fields: [],
    props: [
      { k: 'bastion', x: 61, z: -131, yaw: 1.57 }, { k: 'bastion', x: 103, z: -131, yaw: -1.57 },
      ...[67, 73, 91, 97].map(x => ({ k: 'rampart' as const, x, z: -131 })),
      { k: 'house', x: 82, z: -161, yaw: Math.PI, w: 17, d: 10, s: 6 }, { k: 'aidpost', x: 96, z: -146 },
      { k: 'tower', x: 109, z: -163 }, { k: 'crates', x: 69, z: -150, s: 4 },
      { k: 'chalet', x: -136, z: 133, yaw: -0.5 }, { k: 'chalet', x: 107, z: 78, yaw: 2.9 },
      { k: 'pylon', x: -247, z: -13 }, { k: 'pylon', x: -161, z: -13 }, { k: 'pylon', x: -75, z: -13 },
      { k: 'pylon', x: 75, z: -13 }, { k: 'pylon', x: 161, z: -13 }, { k: 'pylon', x: 247, z: -13 },
      { k: 'bunker', x: -127, z: 22, yaw: -1.57 }, { k: 'bunker', x: 123, z: -25, yaw: 1.57 },
      { k: 'container', x: -67, z: 19, yaw: 1.57 }, { k: 'container', x: 83, z: 19, yaw: 1.57 },
      { k: 'wreck', x: -191, z: 21, yaw: 0.7 }, { k: 'wreck', x: 239, z: 26, yaw: -0.6 },
      { k: 'ruin', x: -37, z: -90 }, { k: 'fence', x: 172, z: 70, x2: 209, z2: 67 },
      ...rocks([-139, -102], [-45, -138], [7, -180], [158, -155], [-296, 98], [268, -68], [-164, 107], [75, 169]),
    ],
    lighting: { ...frost.lighting, snow: 0.84 },
    weather: { ...frost.weather, default: 'rain', time: 'afternoon' },
    vegetation: { ...frost.vegetation, forest: 0.565, rocks: 112 },
    groves: [{ x: -330, z: 46, r: 25, clear: true }, { x: 330, z: -46, r: 25, clear: true }],
    layers: [{
      id: 'signature', name: 'Snowbound Freight', modes: ['convoy', 'raas'],
      desc: 'Snow falls across the rail corridor. The fort road climbs above the station while the ice offers a flat crossing between the villages.',
      vehicles: 'light', battlegroups: ['logistics', 'recon'], tickets: 1.1, events: false, time: 'afternoon', weather: 'rain',
    }],
  };

  return [ironwood, shattered, twinfang, frostbite];
}
