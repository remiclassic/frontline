import type { MapDef, Prop } from '../MapDef';

const east = Math.PI / 2;

/** Four rings with a short spur into each courtyard. Shared junctions are
 * explicit so the timber lining can leave the full width of each turn open.
 * The central roads stay at grade between the last pairs of approach cuts. */
function trenchline() {
  const lines: number[][][] = [];
  for (const side of [-1, 1]) {
    const reflect = (points: number[][], end = 1) => points.map(([x,z]) => [x * side, z * end]);
    for (const end of [-1, 1]) {
      lines.push(
        reflect([[60,49],[74,49],[81,43],[96,46],[104,54],[104,67],[110,74],[103,86],
          [88,86],[81,92],[67,87],[60,77],[60,65],[54,58],[60,49]], end),
        reflect([[60,65],[70,65],[76,59]], end),
        reflect([[48,15],[36,15],[31,8],[23,8]], end),
      );
    }
    // Covered communication trench and an outer support route on either side.
    lines.push(
      reflect([[60,-49],[48,-38],[55,-27],[48,-15],[48,15],[55,27],[48,38],[60,49]]),
      reflect([[104,-54],[117,-42],[109,-28],[116,-16],[108,0],[116,16],[109,28],[117,42],[104,54]]),
    );
  }
  for (const end of [-1,1]) {
    lines.push([[-67,87],[-54,94],[-41,86],[-29,96],[-20,90],[-12,100],
      [12,100],[20,90],[29,96],[41,86],[54,94],[67,87]].map(([x,z]) => [x,z * end]));
  }
  return lines;
}

export function ravenspike(base: MapDef): MapDef {
  // Each blockhouse has a working door and a rear bay that can open during play.
  // Leave a through route between the buildings even with every door closed.
  const props: Prop[] = [
    { k: 'tower', x: -70, z: -77, yaw: -east },
    { k: 'house', x: -93, z: -66, w: 12, d: 8, s: 3.4, yaw: -east },
    { k: 'aidpost', x: -85, z: -79 },
    { k: 'crates', x: -81, z: -53 },
    { k: 'sandbags', x: -79, z: -73, x2: -75, z2: -74 },
    { k: 'sandbags', x: -88, z: -59, x2: -87, z2: -54 },
    { k: 'bunker', x: 70, z: -76, yaw: east },
    { k: 'house', x: 93, z: -65, w: 12, d: 9, s: 4, yaw: east },
    { k: 'depotcrate', x: 83, z: -54 },
    { k: 'barrels', x: 93, z: -77 },
    { k: 'crates', x: 88, z: -74 },
    { k: 'sandbags', x: 77, z: -76, x2: 83, z2: -76 },
    { k: 'sandbags', x: 79, z: -70, x2: 76, z2: -67 },
    { k: 'house', x: -93, z: 65, w: 14, d: 9, s: 4.3, yaw: -east },
    { k: 'house', x: -80, z: 79, w: 13, d: 7, s: 3.7 },
    { k: 'aidpost', x: -70, z: 75, yaw: east },
    { k: 'barrels', x: -84, z: 54 },
    { k: 'sandbags', x: -86, z: 73, x2: -82, z2: 70 },
    { k: 'house', x: 93, z: 66, w: 16, d: 9, s: 4.4, yaw: east },
    { k: 'house', x: 76, z: 78, w: 14, d: 8, s: 4.4 },
    { k: 'bunker', x: 86, z: 54, yaw: Math.PI },
    { k: 'sandbags', x: 72, z: 70, x2: 76, z2: 70 },
    { k: 'depotcrate', x: 86, z: 77 },
    // The nave has an eight metre opening. The two ruined aisles have gaps
    // back into the churchyard, with an intact vestry to the north.
    { k: 'arch', x: 0, z: 0, yaw: east },
    { k: 'ruin', x: -12, z: -9, w: 10, d: 8, yaw: Math.PI },
    { k: 'ruin', x: 12, z: 9, w: 10, d: 8 },
    { k: 'house', x: 10, z: -17, w: 11, d: 7, s: 3.8, yaw: Math.PI },
    { k: 'wall', x: 9, z: -7, x2: 16, z2: -7 },
    { k: 'wall', x: -6, z: 9, x2: -16, z2: 9 },
    { k: 'wall', x: -15, z: 9, x2: -15, z2: 15 },
    { k: 'barrels', x: 5, z: 12 },
    { k: 'crates', x: -5, z: -11 },
    { k: 'wreck', x: -23, z: -2, yaw: -1.1 },
    { k: 'sandbags', x: 23, z: 1, x2: 26, z2: -2 },
    { k: 'ruin', x: -6, z: 24, w: 12, d: 9, yaw: -0.28 },
    { k: 'fence', x: -12, z: -21, x2: -1, z2: -21 },
    { k: 'wreck', x: 22, z: 28, yaw: -0.64 },
    { k: 'wreck', x: -17, z: -45, yaw: 0.48 },
    { k: 'ruin', x: -33, z: 55, w: 10, d: 8, yaw: -1.2 },
    { k: 'ruin', x: 30, z: -58, w: 12, d: 9, yaw: 1.29 },
    { k: 'rocks', x: 4, z: 80 },
    { k: 'rocks', x: -3, z: -73 },
  ];
  for (const sign of [-1,1]) {
    props.push(
      { k: 'ruin', x: 91 * sign, z: 13 * sign, w: 9, d: 7, yaw: -sign * 1.72 },
      { k: 'wreck', x: 74 * sign, z: -5 * sign, yaw: sign * 0.6 },
      { k: 'rocks', x: 64 * sign, z: 11 * sign },
      { k: 'sandbags', x: 88 * sign, z: -15 * sign, x2: 93 * sign, z2: -11 * sign },
      { k: 'wall', x: 65 * sign, z: -19 * sign, x2: 65 * sign, z2: -30 * sign },
      { k: 'fence', x: 13 * sign, z: -36 * sign, x2: 5 * sign, z2: -30 * sign },
      { k: 'fence', x: 44 * sign, z: 52 * sign, x2: 46 * sign, z2: 72 * sign },
      { k: 'crates', x: 40 * sign, z: -4 * sign },
      { k: 'ruin', x: 47 * sign, z: 114 * sign, w: 13, d: 8, yaw: 0.31 },
      { k: 'tower', x: 116 * sign, z: -91 * sign, yaw: sign * east },
    );
  }
  return {
    ...base, id: 'ravenspike', name: 'Ravenspike Trenches', biome: 'Churned woodland', size: 400,
    description: 'A broken bell tower rises over flooded craters. Timber trenches link four strongpoints around the chapel. Look for lanterns at the covered passages.',
    hq: [{ x: -161, z: 0 }, { x: 161, z: 0 }],
    objectives: [
      { id: 'A', name: 'Forward Trench Post', x: -82, z: -66, r: 19, site: 'outpost' },
      { id: 'B', name: 'Mortar Redoubt', x: 82, z: -66, r: 19, site: 'depot' },
      { id: 'C', name: 'Ruined Chapel', x: 0, z: 0, r: 21, site: 'ruins' },
      { id: 'D', name: 'Dugout Complex', x: -82, z: 66, r: 19, site: 'compound' },
      { id: 'E', name: 'Bunker Bastion', x: 82, z: 66, r: 19, site: 'compound' },
    ],
    koth: 2,
    terrain: {
      seed: 4171, base: 2.8, amp: 2, freq: 0.006, detail: 0.32, border: 60, siteMin: 3.8, siteMax: 3.8,
      hills: [{ x: -119, z: 153, h: 16, r: 42 }, { x: 92, z: -157, h: 19, r: 43 },
        { x: -106, z: -156, h: 15, r: 48 }, { x: 132, z: 126, h: 9, r: 37 }],
    },
    paint: [
      [-91,-25,7],[-75,-31,5],[-71,22,8],[-97,31,6],[79,18,7],[95,30,6],[80,-24,8],[95,-7,5],
      [-31,-30,8],[-25,-63,9],[-5,-51,6],[7,-76,5],[24,-31,7],[36,-42,5],[0,50,10],
      [31,52,7],[27,74,8],[-15,72,6],[-24,33,8],[-37,26,4],[15,59,5],[-47,-68,5],
      [16,-119,9],[-26,123,7],[121,65,6],[-125,-65,7],
    ].map(([x,z,r]) => ({ x,z,r,key: 'wet' })),
    roads: [
      [[-156,0],[-105,0],[-80,-1],[-57,-15],[-40,-15],[-24,3],[0,0],[21,-3],[40,15],[57,15],[80,1],[105,0],[156,0]],
      [[-125,0],[-136,-48],[-82,-66],[-40,-66],[-11,-78],[16,-69],[47,-67],[82,-66],[136,-48],[125,0]],
      [[-125,0],[-136,48],[-82,66],[-46,66],[-9,58],[17,71],[42,68],[82,66],[136,48],[125,0]],
    ],
    fields: [], trenches: trenchline(), props,
    palette: {
      grassA: 0x77704b, grassB: 0x666541, dry: 0x927457, forest: 0x444631, dirt: 0x785c45, dirtDark: 0x513b31,
      rock: 0x75675b, rockHi: 0x9e9280, wet: 0x39332e, hq: 0x87735a, trench: 0x483427, depot: 0x7b6652, village: 0x89715a,
    },
    water: { color: 0x586359, opacity: 0.86 },
    vegetation: { treeA: 'dead', treeB: 'fir', forest: 0.58, lone: 0.013, grass: 1800, bushes: 300,
      rocks: 42, tint: [0.8,0.71,0.6], hay: false },
    buildings: { walls: [0x8a7e6a,0x8a8876,0x6c6a60,0x816f5c], roofs: [0x494641,0x5d5142], flatRoofs: true },
    vehicles: ['rover','atv','medic','truck'],
    lighting: { sun: 0xffe0b1, sky: 0xcddae6, fog: 1.07, exposure: 1.06 },
    weather: { ...base.weather, default: 'overcast', time: 'morning' },
    audio: { ambience: 'wind' },
    layers: [
      {
        id: 'signature', name: 'Trenchline', modes: ['frontlines','conquest','koth','tdm'],
        desc: 'Both sides hold two posts at dawn. The chapel stands between them. Cross the churchyard or follow the lanterns around the flanks.',
        objectives: [0,1,2,3,4], owners: [0,1,-1,0,1], order: [0,3,2,1,4],
        vehicles: 'none', tickets: 0.85, weather: 'overcast', time: 'morning', events: false,
      },
      {
        id: 'breakthrough', name: 'Breakthrough', modes: ['invasion'],
        desc: 'Take the trench post, then the dugouts. Open a way through the eastern bunker and turn back to secure the chapel.',
        objectives: [0,3,4,2], order: [0,3,4,2], owners: [1,1,1,1],
        vehicles: 'none', tickets: 1.15, weather: 'rain', time: 'afternoon', events: false,
      },
      {
        id: 'three-lanes', name: 'Three Lanes', modes: ['conquest'],
        desc: 'Hold the trench post, chapel and bunker. The north and south passages skirt the craters and lead behind the opposing line.',
        objectives: [0,2,4], owners: [0,-1,1], vehicles: 'none', tickets: 0.75, weather: 'clear', time: 'sunset', events: false,
      },
    ],
  };
}
