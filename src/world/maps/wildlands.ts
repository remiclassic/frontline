import type { MapDef, Prop } from '../MapDef';

const rocks = (...points: [number, number][]): Prop[] => points.map(([x, z]) => ({ k: 'rocks', x, z }));
const across = Math.PI / 2;

/** The three wilderness maps use the same terrain, paths and buildings in
 * ordinary battles and expeditions. Only the latter populate monster dens. */
export function wildlandMaps(base: Record<string, MapDef>): MapDef[] {
  const hollowlands: MapDef = {
    id: 'hollowlands', name: 'The Hollowlands', size: 800, biome: 'Old-growth basin',
    description: 'A mountain lodge looks over the old hunting grounds. The high trail climbs to Antler Shrine. The low road winds between pools and the ruins of Sunken Court.',
    terrain: {
      seed: 3061, base: 5, amp: 11, freq: .005, detail: 1.1, border: 83, siteMin: 7, siteMax: 12,
      hills: [
        { x: -45, z: -179, r: 82, h: 22 }, { x: -139, z: -87, r: 50, h: 21 },
        { x: 100, z: -93, r: 55, h: 16 }, { x: -180, z: 164, r: 60, h: 17 },
        { x: 165, z: 132, r: 53, h: 24 }, { x: 0, z: 0, r: 70, h: 7 },
        { x: 42, z: 266, r: 63, h: 26 }, { x: 172, z: -253, r: 74, h: 32 },
      ],
      ponds: [{ x: -74, z: 87, r: 35, depth: 2.6 }, { x: 74, z: 80, r: 31, depth: 2.1 }],
    },
    hq: [{ x: -324, z: 0 }, { x: 324, z: 0 }],
    objectives: [
      { id: 'A', name: 'Bracken Camp', x: -213, z: 32, r: 24, site: 'outpost' },
      { id: 'B', name: 'Antler Shrine', x: -45, z: -179, r: 24, site: 'temple', raise: 20 },
      { id: 'C', name: 'Hollow Lodge', x: 0, z: 0, r: 32, site: 'lodge', raise: 6 },
      { id: 'D', name: 'Sunken Court', x: 30, z: 172, r: 23, site: 'ruins' },
      { id: 'E', name: 'Rangers’ Post', x: 213, z: -32, r: 24, site: 'outpost' },
    ],
    koth: 2,
    roads: [
      [[-324, 0], [-268, 20], [-213, 32], [-129, 25], [-50, 28], [0, 0], [55, -24], [130, -12], [213, -32], [270, -22], [324, 0]],
      [[-268, 20], [-241, -95], [-160, -159], [-45, -159], [43, -177], [144, -157], [213, -32]],
      [[-213, 32], [-154, 98], [-108, 157], [30, 172], [101, 193], [215, 143], [256, 65], [270, -22]],
      [[-45, -179], [-45, -119], [-19, -45], [0, 0], [-21, 61], [1, 119], [30, 172]],
      [[-129, 25], [-154, 98]], [[130, -12], [121, 75], [101, 193]],
    ],
    trenches: [[[-108, -8], [-72, -18], [-45, -11]], [[58, 19], [97, 30], [124, 22]]],
    fields: [],
    props: [
      { k: 'arch', x: -45, z: -121 }, { k: 'statue', x: -72, z: -130 },
      { k: 'tower', x: -78, z: 20 }, { k: 'tower', x: 79, z: -28 },
      { k: 'hut', x: -135, z: 91, yaw: 1.3 }, { k: 'hut', x: 124, z: 66, yaw: -1.1 },
      { k: 'wreck', x: -132, z: 137 },
      { k: 'tent', x: 81, z: 169, yaw: .6 }, { k: 'crates', x: 72, z: 166, s: 3 },
      { k: 'ruin', x: -63, z: 146, w: 8, d: 6, yaw: -.3 },
      { k: 'ruin', x: 81, z: -153, w: 9, d: 7, yaw: .4 },
      { k: 'wall', x: -42, z: 154, x2: -24, z2: 149 },
      { k: 'wall', x: 46, z: -160, x2: 59, z2: -151 },
      { k: 'wreck', x: 162, z: -23, yaw: -1.4 }, { k: 'wreck', x: -153, z: 18, yaw: 1.4 },
      { k: 'depotcrate', x: -27, z: 12 }, { k: 'aidpost', x: 27, z: -8 },
      ...rocks([-161, -4], [-109, 54], [-114, -145], [-80, -60], [-4, -94], [16, 70], [59, -89], [123, 112], [165, 19], [-34, 215], [206, -140]),
    ],
    groves: [{ x: -155, z: -70, r: 49 }, { x: 180, z: 87, r: 47 }, { x: 6, z: 96, r: 26, clear: true }],
    vegetation: { treeA: 'fir', treeB: 'broad', forest: .53, lone: .011, bushes: 870, grass: 4800, rocks: 85, tint: [.84, .97, .81], hay: false },
    buildings: { walls: [0xbaa685, 0xa99371, 0xd0b589], roofs: [0x4b6052, 0x775243, 0x734332] },
    palette: { grassA: 0x738951, grassB: 0x849350, forest: 0x415e40, dirt: 0x977856, wet: 0x52624d },
    water: { color: 0x336763, opacity: .85 },
    vehicles: ['rover', 'rover', 'truck', 'atv', 'apc', 'medic', 'heli'],
    lighting: { sun: 0xffe7be, sky: 0xe2f0e8, fog: 1, exposure: 1.02 },
    audio: { ambience: 'birds' },
    weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'overcast', time: 'morning', precip: 'rain' },
    modes: [...base.valley.modes],
    layers: [{
      id: 'signature', name: 'Hollow Watch', modes: ['caches', 'survival', 'koth'],
      desc: 'Morning mist hides the trails. Follow the pylons to Hollow Lodge or cross the low ground between the pools.',
      vehicles: 'light', battlegroups: ['recon', 'light'], time: 'morning', weather: 'fog', events: false,
    }],
  };

  const dreadmarsh: MapDef = {
    id: 'dreadmarsh', name: 'Dreadmarsh', size: 600, biome: 'Tidal wetland',
    description: 'Lanterns mark the road across a drowned settlement. Cross the bridge, take the shallows below the northern bell tower or sail the southern estuary.',
    terrain: {
      seed: 3119, base: 2.2, amp: 3.7, freq: .006, detail: .48, border: 33, siteMin: 2, siteMax: 4,
      river: { x: 0, a1: 10, f1: .022, a2: 6, f2: .038, p2: 0, ford: -123 },
      coast: { z0: 181, z1: 246 },
      ponds: [
        { x: -102, z: -54, r: 29, depth: .9 }, { x: 102, z: 55, r: 29, depth: .9 },
        { x: -72, z: 82, r: 26, depth: 1.2 }, { x: 72, z: -79, r: 25, depth: 1.1 },
        { x: -180, z: 110, r: 32, depth: .8 }, { x: 176, z: -116, r: 29, depth: 1.1 },
      ],
    },
    hq: [{ x: -252, z: 0 }, { x: 252, z: 0 }],
    objectives: [
      { id: 'A', name: 'Reed Hamlet', x: -163, z: 14, r: 25, site: 'village' },
      { id: 'B', name: 'Bell Tower', x: -62, z: -137, r: 21, site: 'outpost' },
      { id: 'C', name: 'Lantern Bridge', x: 0, z: 0, r: 21, site: 'bridge' },
      { id: 'D', name: 'Drowned Priory', x: 63, z: 137, r: 22, site: 'ruins' },
      { id: 'E', name: 'Salt Works', x: 163, z: -14, r: 25, site: 'depot' },
    ],
    koth: 2,
    roads: [
      [[-252, 0], [-163, 14], [-98, 7], [-55, 0], [55, 0], [98, -7], [163, -14], [252, 0]],
      [[-218, 5], [-172, -80], [-137, -125], [-62, -137], [-27, -123], [32, -123], [115, -117], [140, -65], [163, -14]],
      [[-98, 7], [-49, -44], [-44, -110], [-62, -137]],
      [[98, -7], [47, 42], [43, 91], [63, 137], [140, 133], [173, 73], [209, -7]],
      [[-163, 14], [-127, 73], [-113, 143], [-48, 167], [-31, 196]],
      [[63, 137], [42, 191]], [[140, 133], [158, 193]],
    ],
    fields: [], trenches: [],
    props: [
      { k: 'chapel', x: -69, z: -169, yaw: .18 }, { k: 'lighthouse', x: -45, z: 177 },
      { k: 'ruin', x: -118, z: 116, w: 8, d: 7, yaw: 1.1 },
      { k: 'ruin', x: 132, z: -89, w: 7, d: 6, yaw: -.8 },
      { k: 'hut', x: -63, z: 30, yaw: .6 }, { k: 'hut', x: 61, z: -34, yaw: -2 },
      { k: 'hut', x: 121, z: 126, yaw: .3 }, { k: 'hut', x: -83, z: 161, yaw: .8 },
      { k: 'wreck', x: -88, z: -5, yaw: 1.3 }, { k: 'wreck', x: 87, z: 6, yaw: -1.1 },
      { k: 'boat', x: -102, z: -53, yaw: .5 }, { k: 'boat', x: 106, z: 59, yaw: 1.9 },
      { k: 'crates', x: -43, z: -9, s: 3 }, { k: 'barrels', x: 42, z: 9, s: 3 },
      { k: 'fence', x: -77, z: 17, x2: -62, z2: 21 }, { k: 'fence', x: 78, z: -14, x2: 56, z2: -23 },
      // Unpaired decks rest on the dry causeway. Their lamps pick out the two approaches in fog.
      ...[-1, 1].flatMap(sign => [36, 43.6, 51.2].map(x => ({ k: 'drawbridge' as const, x: sign * x, z: 0, yaw: across }))),
      ...rocks([37, -112], [99, -165], [178, 113], [-164, -161], [-113, 54], [-62, 134]),
    ],
    groves: [{ x: 113, z: -60, r: 23 }, { x: -152, z: 68, r: 27 }, { x: -62, z: 121, r: 20 }],
    vegetation: { treeA: 'cypress', treeB: 'dead', forest: .56, lone: .016, bushes: 1080, grass: 5400, rocks: 32, tint: [.81, .97, .86], hay: false },
    buildings: { walls: [0x9b987e, 0xbabc9a, 0x93856c], roofs: [0x555945, 0x53635b, 0x754c3c] },
    palette: { grassA: 0x718348, grassB: 0x80835c, forest: 0x475d42, dry: 0x96905d, dirt: 0x857654, dirtDark: 0x564834, sand: 0x898062, wet: 0x3c4e3d },
    water: { color: 0x355a50, opacity: .91 },
    vehicles: ['rover', 'rover', 'truck', 'atv', 'medic', 'apc'],
    // Moor out in the estuary so automatic bay placement never strands a boat in an inland pool.
    spawns: [{ team: 0, type: 'boat', x: -155, z: 252, yaw: -across }, { team: 1, type: 'boat', x: 155, z: 252, yaw: across }],
    lighting: { sun: 0xffeedc, sky: 0xc5ded5, fog: .9, exposure: 1.04 },
    audio: { ambience: 'surf' },
    weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'fog', time: 'morning', precip: 'rain' },
    modes: [...base.valley.modes],
    layers: [{
      id: 'signature', name: 'Lantern Crossing', modes: ['aas', 'frontlines', 'conquest'],
      desc: 'Three flags along the causeway. If the centre span falls, follow the bell tower north to the ford.',
      objectives: [0, 2, 4], order: [0, 2, 4], owners: [0, -1, 1], tickets: .85,
      vehicles: 'light', battlegroups: ['recon', 'recon'], time: 'sunset', weather: 'fog',
    }],
  };

  const emberfall: MapDef = {
    id: 'emberfall', name: 'Emberfall', size: 600, biome: 'Volcanic caldera',
    description: 'Twin stone arches frame the steps of Ashen Temple. Follow the old quarry road around the crater or cut through the black rock below the ramparts.',
    terrain: {
      seed: 3323, base: 6, amp: 10, freq: .005, detail: .85, border: 104, siteMin: 7, siteMax: 13, peakLine: 49,
      hills: [
        { x: 0, z: -242, r: 66, h: 57 }, { x: -94, z: -224, r: 53, h: 39 }, { x: 94, z: -232, r: 49, h: 45 },
        { x: 0, z: 0, r: 67, h: 9 }, { x: -132, z: -61, r: 40, h: 15 }, { x: 136, z: 59, r: 39, h: 18 },
        { x: 55, z: -90, r: 34, h: 10 }, { x: -60, z: 92, r: 40, h: 16 }, { x: 0, z: 239, r: 59, h: 35 },
      ],
    },
    hq: [{ x: -252, z: 0 }, { x: 252, z: 0 }],
    objectives: [
      { id: 'A', name: 'Quarry Camp', x: -167, z: 40, r: 23, site: 'outpost' },
      { id: 'B', name: 'Fumarole', x: -52, z: -132, r: 22, site: 'radio', raise: 5 },
      { id: 'C', name: 'Ashen Temple', x: 0, z: 0, r: 26, site: 'temple', raise: 9 },
      { id: 'D', name: 'Broken Kiln', x: 52, z: 132, r: 23, site: 'ruins' },
      { id: 'E', name: 'Slag Yard', x: 167, z: -40, r: 23, site: 'depot' },
    ],
    koth: 2,
    roads: [
      [[-252, 0], [-167, 40], [-85, 12], [-45, 0], [-29, 0], [-18, -15], [15, -16], [30, 0], [45, 0], [85, -12], [167, -40], [252, 0]],
      [[-221, 12], [-183, -85], [-128, -139], [-52, -132], [2, -117], [97, -138], [167, -40]],
      [[-167, 40], [-98, 149], [1, 131], [52, 132], [153, 142], [202, 67], [216, -17]],
      [[2, -117], [-11, -65], [0, -30], [0, -15]], [[0, 15], [0, 38], [16, 87], [1, 131]],
      [[-85, 12], [-87, -45], [-52, -132]], [[85, -12], [91, 54], [52, 132]],
    ],
    trenches: [[[-113, 16], [-108, 46], [-74, 54]], [[112, -20], [108, -46], [72, -54]]],
    fields: [],
    props: [
      { k: 'arch', x: -45, z: 0, yaw: across }, { k: 'arch', x: 45, z: 0, yaw: across },
      ...[-1, 1].flatMap(sign => [-6, 0, 6].map(z => ({ k: 'rampart' as const, x: 60 * sign, z, yaw: across }))),
      { k: 'ruin', x: -66, z: -35, w: 9, d: 8, yaw: -.3 },
      { k: 'ruin', x: 72, z: 38, w: 8, d: 7, yaw: -.6 },
      { k: 'statue', x: -14, z: 42, yaw: .8 }, { k: 'statue', x: 13, z: -44, yaw: -2.3 },
      { k: 'tower', x: -132, z: -61 }, { k: 'tower', x: 136, z: 59 },
      { k: 'wall', x: -80, z: 31, x2: -66, z2: 21 }, { k: 'wall', x: 77, z: -30, x2: 65, z2: -21 },
      { k: 'wreck', x: -34, z: -65, yaw: .3 }, { k: 'wreck', x: 39, z: 84, yaw: 1.8 },
      { k: 'wreck', x: -123, z: 112, yaw: .5 }, { k: 'wreck', x: 101, z: -119, yaw: -.5 },
      { k: 'bunker', x: 68, z: -74, yaw: 2.6 }, { k: 'bunker', x: -63, z: 75, yaw: -.3 },
      ...rocks([-97, -109], [-77, -22], [-37, 63], [53, 67], [32, -77], [121, -93], [-131, 86], [108, 38], [70, -157], [28, 166]),
    ],
    // Scorched fingers on the flanks of the cone, leaving roads legible.
    paint: [-1, 1].flatMap(sign => [0, 1, 2, 3, 4, 5, 6].map(i =>
      ({ x: sign * (21 + i * 7 + 6 * Math.sin(i)), z: -224 + 21 * i, r: 21 - i, key: 'fieldC' as const }))),
    vegetation: { treeA: 'dead', treeB: 'pine', forest: .72, lone: .006, bushes: 125, grass: 650, rocks: 174, tint: [.91, .69, .52], rockTint: [.61, .55, .56], hay: false },
    buildings: { walls: [0xa59083, 0x73635c, 0xb6a491], roofs: [0x45403c, 0x6e3830, 0x814635] },
    palette: { grassA: 0x65574d, grassB: 0x786456, dry: 0x996444, forest: 0x50463f, dirt: 0x9c7d63, dirtDark: 0x604a3e, rock: 0x443c39, rockHi: 0x756a65, peak: 0x352d2b, fieldC: 0xcd5426, trench: 0x483731 },
    water: { color: 0x655853, opacity: .9 },
    vehicles: ['rover', 'rover', 'truck', 'atv', 'apc', 'medic'],
    lighting: { sun: 0xffd3ac, sky: 0xffdfca, fog: .94, exposure: 1.07 },
    audio: { ambience: 'wind' },
    weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'overcast', time: 'sunset', precip: 'dust' },
    modes: [...base.valley.modes],
    layers: [{
      id: 'signature', name: 'Cinder Crown', modes: ['koth', 'survival', 'conquest'],
      desc: 'Foot patrols race up the north and south stairs to Ashen Temple. Breach the ramparts for a shorter route.',
      objectives: [1, 2, 3], vehicles: 'none', battlegroups: ['light', 'light'], tickets: .75,
      time: 'sunset', weather: 'overcast', events: false,
    }],
  };
  return [hollowlands, dreadmarsh, emberfall];
}
