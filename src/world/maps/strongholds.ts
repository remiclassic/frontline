import type { MapDef, Prop } from '../MapDef';

const east = Math.PI / 2;

/** Siege opens the gates in order of distance from the western camp. Each
 * gate sits between the preceding flag and the courtyard it protects. */
function kingsfall(base: MapDef): MapDef {
  const props: Prop[] = [
    { k: 'arch', x: -104, z: 10, yaw: east },
    { k: 'tower', x: -96, z: -46 },
    { k: 'ruin', x: -70, z: 69, w: 11, d: 7, yaw: 0.24 },
    { k: 'fence', x: -52, z: 72, x2: -26, z2: 72 },
    { k: 'house', x: -39, z: 22, w: 12, d: 8, s: 3.7 },
    { k: 'fountain', x: -44, z: -2 },
    { k: 'wall', x: -25, z: 16, x2: -8, z2: 16 },
    { k: 'ruin', x: 2, z: -97, w: 12, d: 8, yaw: 2.7 },
    { k: 'chapel', x: 60, z: -57, yaw: Math.PI },
    { k: 'statue', x: 49, z: -49, yaw: east },
    { k: 'tower', x: 82, z: -32, yaw: 0.2 },
    { k: 'house', x: 77, z: -12, w: 10, d: 7, yaw: Math.PI },
    { k: 'ruin', x: 94, z: 57, w: 11, d: 9, yaw: 0.45 },
    { k: 'tower', x: 109, z: -77 },
    { k: 'house', x: 172, z: 8, w: 17, d: 10, s: 6, yaw: east },
    { k: 'statue', x: 161, z: -2, yaw: east },
    { k: 'statue', x: 161, z: 18, yaw: east },
  ];
  // The short wing alternates sides. A damaged wall marks the other way in.
  for (const [x, z, flank] of [[-38, 8, 1], [58, -42, -1], [153, 8, 1]]) {
    const gx = x - 24;
    props.push(
      { k: 'gatehouse', x: gx, z, yaw: east },
      { k: 'drawbridge', x: gx - 5, z, yaw: east },
      { k: 'depotcrate', x: x - 6, z: z + 8 * flank },
      { k: 'aidpost', x: x + 5, z: z - 14 * flank, yaw: flank > 0 ? Math.PI : 0 },
    );
    for (const side of [-1, 1]) {
      props.push({ k: 'bastion', x: gx, z: z + side * 9.2, yaw: east });
      const count = side === flank ? 2 : 4;
      for (let i = 0; i < count; i++) {
        const wall: Prop = { k: 'rampart', x: gx, z: z + side * (16.2 + i * 6), yaw: east };
        if (side !== flank && i === 1) wall.damage = 2;
        props.push(wall);
      }
      const corner = z + side * (13.2 + count * 6);
      // The last courtyard has two return walls. Earlier ones open onto the side roads.
      if (x === 153 || side !== flank) {
        const depth = x === 153 ? 6 : 3;
        for (let j = 0; j < depth; j++) {
          props.push({ k: 'rampart', x: gx + 4.1 + j * 6, z: corner });
        }
        props.push({ k: 'bastion', x: gx + 5.1 + depth * 6, z: corner, yaw: -side * east });
      }
      props.push({ k: 'crates', x: x - 13, z: z + side * 11 });
    }
  }
  return {
    ...base, id: 'kingsfall', name: 'Kingsfall Citadel', size: 600, biome: 'Orchard fortress',
    description: 'Three gatehouses climb from the market to Crown Hall. The orchard track and a sunken path behind the chapel bypass the walls.',
    terrain: {
      seed: 3607, base: 6, amp: 5, freq: 0.005, detail: 0.55, border: 58, siteMin: 8, siteMax: 8,
      hills: [{ x: -70, z: -155, h: 21, r: 56 }, { x: 95, z: 143, h: 26, r: 60 }, { x: 169, z: -134, h: 18, r: 52 }],
    },
    hq: [{ x: -246, z: 36 }, { x: 246, z: -18 }],
    objectives: [
      { id: 'A', name: 'Pilgrim Market', x: -150, z: 36, r: 22, site: 'village' },
      { id: 'B', name: 'Orchard Gate', x: -38, z: 8, r: 18, site: 'court', raise: 1.5 },
      { id: 'C', name: 'Chapel Court', x: 58, z: -42, r: 18, site: 'court', raise: 3 },
      { id: 'D', name: 'Crown Hall', x: 153, z: 8, r: 17, site: 'court', raise: 4.5 },
    ],
    koth: 1,
    roads: [
      [[-246, 36], [-150, 36], [-94, 8], [-38, 8], [0, -42], [58, -42], [94, 8], [153, 8]],
      [[-206, 36], [-176, -42], [-116, -74], [-36, -84], [4, -84], [58, -94], [132, -95], [206, -68], [246, -18]],
      [[-150, 36], [-113, 89], [-80, 54], [-38, 54], [5, 64], [65, 40], [128, 64], [201, 65], [246, -18]],
      [[-38, -84], [-38, 8], [-21, 54]], [[58, -94], [82, -80], [94, 8], [65, 40]],
      [[153, 8], [153, -12], [197, -18], [246, -18]],
    ],
    trenches: [[[-10, -61], [18, -73], [31, -88], [57, -81]], [[70, 24], [85, 32], [112, 32], [121, 45]]],
    fields: [[-110, -76, 96, 146, 0], [-59, -18, 78, 118, 1], [-186, -129, -127, -88, 1]],
    props, groves: [{ x: -52, z: 142, r: 33 }, { x: -100, z: -18, r: 22 }],
    vegetation: { ...base.vegetation, treeA: 'broad', treeB: 'cypress', forest: 0.57 },
    vehicles: ['rover', 'apc', 'medic', 'truck', 'tank', 'atv'],
    weather: { ...base.weather, default: 'overcast', time: 'morning' },
    layers: [{
      id: 'signature', name: 'Three Bells', modes: ['siege', 'invasion', 'crowns'],
      desc: 'Follow the bells uphill at first light. Look for cracked stone beside the gatehouses or circle through the orchards.',
      objectives: [0, 1, 2, 3], order: [0, 1, 2, 3], owners: [1, 1, 1, 1],
      time: 'morning', weather: 'overcast', vehicles: 'standard', battlegroups: ['mechanized', 'logistics'], tickets: 1.2, events: false,
    }],
  };
}

function ashwick(base: MapDef): MapDef {
  // Bridge construction already supplies paired towers, checkpoints and a working mill.
  // Hand-place the riverfront so the urban generator cannot build over the ford.
  const props: Prop[] = [
    { k: 'chapel', x: -31, z: 102, yaw: east },
    { k: 'arch', x: 67, z: -121, yaw: Math.PI },
    { k: 'fountain', x: 44, z: -100 },
    { k: 'crane', x: 21, z: 91, yaw: -east },
    { k: 'boat', x: -4, z: 75, yaw: 0.1 },
    { k: 'house', x: -31, z: -115, w: 13, d: 10, s: 6, yaw: -east },
    { k: 'statue', x: -31, z: -84, yaw: -east },
  ];
  for (const side of [-1, 1]) {
    props.push(
      { k: 'house', x: side * 98, z: side * 18, w: 13, d: 7, yaw: -side * east },
      { k: 'house', x: side * 46, z: side * 14, w: 12, d: 9, s: 3.8, yaw: side > 0 ? 0 : Math.PI },
      { k: 'house', x: side * 50, z: -side * 16, w: 14, d: 11, s: 5, yaw: side > 0 ? Math.PI : 0 },
      { k: 'ruin', x: side * 71, z: -side * 16, w: 12, d: 9, yaw: side * east },
      { k: 'house', x: side * 28, z: -42, w: 8, d: 9, s: 3.6, yaw: -side * east },
      { k: 'wall', x: side * 15, z: -28, x2: side * 15, z2: -49 },
      { k: 'crates', x: side * 20, z: 48, s: 4 },
      { k: 'barrier', x: side * 51, z: side * 4, yaw: 0.22 },
      { k: 'wreck', x: side * 78, z: side * 5, yaw: 1.26 },
      { k: 'barrels', x: side * 40, z: 25 },
      { k: 'wall', x: side * 16, z: 32, x2: side * 16, z2: 51 },
      { k: 'tower', x: side * 28, z: -77, yaw: side * 0.3 },
      { k: 'sandbags', x: side * 27, z: 52, x2: side * 34, z2: 48 },
    );
  }
  return {
    ...base, id: 'ashwick', name: 'Ashwick City', size: 400, biome: 'Canal district',
    description: 'Trade houses crowd the mill canal. Cut through their courtyards to the bridge, or cross the shallows south of the mill if the span falls.',
    terrain: {
      seed: 3823, base: 2.2, amp: 1.4, freq: 0.005, detail: 0.2, border: 35, siteMin: 2.5, siteMax: 3,
      river: { x: 0, a1: 0, a2: 0, f1: 0, f2: 0, p2: 0, ford: 62 },
    },
    hq: [{ x: -122, z: -18 }, { x: 122, z: 18 }],
    objectives: [
      { id: 'A', name: 'Dyers’ Row', x: -64, z: 66, r: 17, site: 'blocks' },
      { id: 'B', name: 'Customs House', x: -68, z: -98, r: 18, site: 'compound' },
      { id: 'C', name: 'Mill Bridge', x: 0, z: 0, r: 23, site: 'bridge' },
      { id: 'D', name: 'Brassworks', x: 68, z: 98, r: 18, site: 'depot' },
      { id: 'E', name: 'Tanners’ Row', x: 64, z: -66, r: 17, site: 'blocks' },
    ],
    koth: 2,
    roads: [
      [[-122, -18], [-90, 0], [90, 0], [122, 18]],
      [[-122, -18], [-96, -66], [-24, -66]], [[24, -66], [96, -66], [122, -22], [122, 18]],
      [[-122, -18], [-122, 32], [-96, 66], [-24, 62], [39, 62], [83, 42], [122, 18]],
      [[-24, 62], [-24, 36], [-34, 24], [-34, 0], [-39, -66]],
      [[122, 18], [104, 56], [102, 98], [68, 98], [39, 79], [36, 0], [39, -66]],
      [[-96, -66], [-112, -98], [-68, -98], [-42, -98], [-39, -66]],
      [[-64, 66], [-64, 0], [-64, -66]], [[64, 0], [64, -66], [64, -109]],
    ],
    props, fields: [], trenches: [], groves: [],
    palette: { ...base.palette, dirt: 0x9a8374, dirtDark: 0x7b635b, forest: 0x566b56 },
    buildings: { walls: [0xb7795c, 0xf0dbb8, 0xbfa18b, 0xc19c78], roofs: [0x864534, 0x42555d, 0x627477] },
    vehicles: ['rover', 'atv', 'medic', 'truck'],
    layers: [{
      id: 'signature', name: 'Bellwater Crossing', modes: ['tdm', 'koth', 'frontlines'],
      desc: 'Infantry meet in the mill district at sunset. The two watchtowers overlook the bridge. The southern ford leads behind them.',
      objectives: [0, 2, 4], order: [0, 2, 4], owners: [0, -1, 1],
      vehicles: 'none', tickets: 0.7, time: 'sunset', weather: 'clear', events: false,
    }],
  };
}

function blackhammer(base: MapDef): MapDef {
  return {
    ...base, id: 'blackhammer', name: 'Blackhammer Works', size: 400, biome: 'Foundry yards',
    description: 'Two loading bays face a crowded freight yard. Follow the yellow crane along the north lane or take the service trench past the storage tanks.',
    terrain: {
      seed: 3877, base: 4, amp: 2, freq: 0.004, detail: 0.25, border: 38, siteMin: 5, siteMax: 5,
      hills: [{ x: -127, z: 115, h: 10, r: 37 }, { x: 140, z: -131, h: 14, r: 45 }],
    },
    hq: [{ x: -116, z: 10 }, { x: 116, z: -10 }],
    objectives: [
      { id: 'A', name: 'Turbine Hall', x: -44, z: -90, r: 18, site: 'plant' },
      { id: 'B', name: 'Loading Yard', x: 0, z: 0, r: 16, site: 'depot' },
      { id: 'C', name: 'Dispatch Office', x: 44, z: 90, r: 18, site: 'compound' },
    ],
    koth: 1,
    roads: [
      [[-116, 10], [-76, 10], [-42, 5], [-15, 5], [0, 0], [47, 0], [72, -10], [116, -10]],
      [[-116, 10], [-100, -16], [-89, -46], [82, -46], [116, -10]],
      [[-116, 10], [-86, 49], [-64, 70], [-19, 86], [44, 90], [87, 66], [116, -10]],
      [[-89, -46], [-99, -88], [-44, -90], [-10, -80], [12, -46]],
      [[-44, -90], [-44, -46], [-42, 5], [-44, 42], [-64, 70]],
      [[47, -46], [47, 0], [44, 46], [44, 90]],
    ],
    fields: [], groves: [],
    trenches: [[[-69, 28], [-53, 35], [-26, 35], [-16, 46], [18, 46], [31, 37], [55, 33], [70, 25]]],
    props: [
      { k: 'crane', x: -17, z: -30, yaw: east },
      { k: 'cooling', x: 39, z: -98, s: 0.85 },
      { k: 'cooling', x: 65, z: -122, s: 1.1 },
      { k: 'pylon', x: -93, z: -131 }, { k: 'pylon', x: -59, z: 106 },
      { k: 'tank', x: -33, z: 55, s: 6 }, { k: 'tank', x: -15, z: 64, s: 6 },
      { k: 'tank', x: 65, z: -59, s: 5 }, { k: 'tank', x: 76, z: -59, s: 5 },
      { k: 'house', x: -66, z: -32, w: 16, d: 10, s: 5 },
      { k: 'house', x: 65, z: 47, w: 15, d: 10, s: 5, yaw: Math.PI },
      { k: 'house', x: -92, z: 10, w: 13, d: 7, yaw: east },
      { k: 'house', x: 92, z: -10, w: 13, d: 7, yaw: -east },
      { k: 'ruin', x: 6, z: -67, w: 10, d: 8, yaw: 2.86 },
      { k: 'container', x: -63, z: -4, yaw: east },
      { k: 'container', x: -52, z: -19 },
      { k: 'container', x: -41, z: -26, yaw: east },
      { k: 'container', x: -36, z: 21, yaw: east },
      { k: 'container', x: -54, z: 18 },
      { k: 'container', x: 35, z: -20 },
      { k: 'container', x: 49, z: -27, yaw: east },
      { k: 'container', x: 56, z: 12, yaw: east },
      { k: 'container', x: 69, z: 6 },
      { k: 'wreck', x: 26, z: -38, yaw: 1.7 },
      { k: 'wreck', x: -76, z: -53, yaw: -1.25 },
      { k: 'barrier', x: -48, z: 1, yaw: 0.6 }, { k: 'barrier', x: 53, z: -9, yaw: -0.4 },
      { k: 'crates', x: -57, z: 23, s: 4 }, { k: 'crates', x: 69, z: 17, s: 5 },
      { k: 'barrels', x: 35, z: 29 }, { k: 'barrels', x: -31, z: -20 },
      { k: 'fence', x: -86, z: -69, x2: -59, z2: -69 },
      { k: 'fence', x: 24, z: -63, x2: 52, z2: -63 },
      { k: 'tower', x: 78, z: -32 }, { k: 'tower', x: -75, z: 58 },
    ],
    buildings: { walls: [...base.buildings.walls], roofs: [...base.buildings.roofs], flatRoofs: true },
    vehicles: ['rover', 'atv', 'medic', 'truck'],
    layers: [{
      id: 'signature', name: 'Shift Change', modes: ['skirmish', 'tdm', 'survival'],
      desc: 'Infantry only. Cross the loading yard through the open bays or loop around the containers under the crane.',
      objectives: [1], vehicles: 'none', tickets: 0.6, time: 'afternoon', weather: 'overcast', events: false,
    }],
  };
}

export function strongholdMaps(base: Record<string, MapDef>): MapDef[] {
  return [kingsfall(base.oakheart), ashwick(base.capital), blackhammer(base.iron)];
}
