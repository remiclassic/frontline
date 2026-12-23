import { sounding } from '../atlas/Sounding';
import { whirlpool } from '../atlas/Whirlpool';
import { fleet } from '../atlas/Fleet';
import { farlantern } from '../atlas/FarLantern';
import { chainhaven } from '../atlas/Chainhaven';
import { windlass } from '../atlas/Windlass';
import { loft } from '../atlas/Loft';
import { vale } from '../atlas/Vale';
import { exchange } from '../atlas/Exchange';
import { understep } from '../atlas/Understep';
import { glacier } from '../atlas/Glacier';
import { cairns } from '../atlas/Cairns';
import { hollow } from '../atlas/Hollow';
import { reedlight } from '../atlas/Reedlight';
import { longnight } from '../atlas/LongNight';
import { cinder } from '../atlas/Cinder';
import { oathstone } from '../atlas/Oathstone';
import { vermilion } from '../atlas/Vermilion';
import { silt } from '../atlas/Silt';
import { meridian } from '../atlas/Meridian';
import type { MapDef } from '../MapDef';
import { MODE_IDS } from '../../config';
import { strongholdMaps } from './strongholds';
import { curtain } from './curtain';
import { highlandMaps } from './highlands';
import { wildlandMaps } from './wildlands';
import { ravenspike } from './ravenspike';
import { marches } from './marches';
import { TITANS_REACH } from './titansReach';
import { amber, amberPieces } from '../atlas/Amber';
import { ARENA_PIECES, MECH_ARENAS } from './mechArenas';
import { SKYFALL_ARENAS, SKYFALL_MAP_IDS } from './skyfall';
export { SKYFALL_MAP_IDS };

import { ALPINE_DIVIDE, REACTOR_ZONE, MEDITERRANEAN_COAST, EMERALD_JUNGLE, CAPITAL_DISTRICT } from './frontiers';

const ALL_MODES = MODE_IDS.filter(mode => !['siege','breakthrough','duel'].includes(mode));
const W = 0xffffff;

export const GREEN_VALLEY: MapDef = {
  id: 'valley', name: 'Green Valley', biome: 'Temperate farmland',
  description: 'Rolling farmland split by a river. A stone bridge and a shallow ford are the only crossings.',
  terrain: { seed: 11, base: 4.5, amp: 17, freq: 0.0055, detail: 1.3, hills: [{ x: -45, z: 135, h: 13, r: 55 }], river: { x: 84, a1: 14, f1: 0.021, a2: 8, f2: 0.0083, p2: 1.3, ford: 150 }, border: 55, siteMin: 6, siteMax: 15 },
  palette: {},
  water: { color: 0x3c7c8a, opacity: 0.8 },
  hq: [{ x: -262, z: 0 }, { x: 262, z: 0 }],
  objectives: [
    { id: 'A', name: 'Farmstead', x: -158, z: -45, r: 22, site: 'farm' },
    { id: 'B', name: 'Radio Tower', x: -45, z: 135, r: 20, site: 'radio', raise: 12.5 },
    { id: 'C', name: 'Central Village', x: 0, z: -10, r: 27, site: 'village' },
    { id: 'D', name: 'River Crossing', x: 0, z: -95, r: 24, site: 'bridge' },
    { id: 'E', name: 'Industrial Depot', x: 172, z: 40, r: 24, site: 'depot' },
  ],
  koth: 2,
  roads: [
    [[-262, 0], [-215, -20], [-158, -45], [-100, -38], [-45, -18], [0, -10], [32, -48], [52, -95], [98, -95], [130, -70], [158, -12], [172, 40], [215, 22], [262, 0]],
    [[-215, -20], [-190, 50], [-120, 105], [-45, 135], [20, 150], [88.4, 150], [130, 115], [172, 40]],
    [[0, -10], [-18, 60], [-45, 135]],
    [[-158, -45], [-120, -140], [-20, -170], [52, -95]],
  ],
  trenches: [
    [[-82, 96], [-50, 88], [-18, 99]],
    [[-56, -58], [-50, -22], [-58, 12]],
    [[112, -128], [120, -95], [113, -64]],
    [[134, 12], [138, 44], [150, 72]],
  ],
  fields: [[-140, -88, -112, -64, 0], [-222, -180, -100, -52, 1], [-150, -96, -14, 36, 1], [188, 244, -92, -42, 0], [196, 250, 62, 118, 1]],
  props: [
    { k: 'checkpoint', x: -100, z: -38, yaw: 0.1 }, { k: 'checkpoint', x: 130, z: -70, yaw: Math.PI - 0.7 },
    { k: 'tower', x: -66, z: -20 }, { k: 'tower', x: 126, z: -98 }, { k: 'tower', x: -22, z: 112, yaw: 0.5 },
    { k: 'wreck', x: -70, z: -31, yaw: 1.2 }, { k: 'wreck', x: 110, z: -86, yaw: -0.4 }, { k: 'wreck', x: -110, z: 108, yaw: 0.9 },
    { k: 'ruin', x: -96, z: -92, w: 7, d: 6, yaw: 0.6 }, { k: 'ruin', x: 30, z: 92, w: 6.5, d: 6, yaw: 2.2 }, { k: 'ruin', x: 142, z: 118, w: 7, d: 6, yaw: -0.8 },
    { k: 'house', x: -205, z: 62, w: 6.5, d: 5.5, yaw: 1.1 }, { k: 'house', x: 214, z: -62, w: 7, d: 6, yaw: -1.9 }, { k: 'ruin', x: -30, z: -150, w: 6, d: 5.5, yaw: 0.2 },
    { k: 'wall', x: -88, z: -100, x2: -74, z2: -96 }, { k: 'wall', x: 40, z: 84, x2: 44, z2: 98 },
    { k: 'fence', x: -150, z: 36, x2: -96, z2: 36 }, { k: 'fence', x: 188, z: -42, x2: 244, z2: -42 }, { k: 'fence', x: 196, z: 62, x2: 196, z2: 118 },
    ...[[-100, 62], [-62, -112], [32, 78], [38, -152], [132, -150], [150, 152], [-200, 124], [-232, -140], [112, 58], [-12, 204], [232, -152], [-150, 190], [-250, 80], [250, 150], [10, -230], [-110, -200], [205, -10]].map(([x, z]) => ({ k: 'rocks' as const, x, z })),
  ],
  vegetation: { treeA: 'pine', treeB: 'broad', forest: 0.535, lone: 0.014, bushes: 800, grass: 5200, rocks: 90, tint: [1, 1, 1], hay: true },
  buildings: { walls: [0xd9d0bd, 0xcfc3a8, 0xbfb7a6, 0xd6c7b0, 0xc9b79c, 0xb9ad9a], roofs: [0x9c4a38, 0x8a5a3c, 0x6b6f76, 0xa8553e, 0x7d4a3a] },
  vehicles: ['rover', 'rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli'],
  lighting: { sun: W, sky: W, fog: 1, exposure: 1 },
  audio: { ambience: 'birds' },
  weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'clear', time: 'afternoon', precip: 'rain' },
  modes: ALL_MODES,
};

export const DUST_BASIN: MapDef = {
  id: 'dust', name: 'Dust Basin', biome: 'Desert',
  description: 'Open dunes around a walled market town. Long sight lines, little cover, one oasis.',
  terrain: { seed: 207, base: 5, amp: 11, freq: 0.0048, detail: 0.6, dunes: { amp: 0.9, len: 9 }, hills: [{ x: -40, z: -130, h: 12, r: 48 }, { x: 150, z: 170, h: 16, r: 60 }, { x: -190, z: -190, h: 14, r: 70 }], ponds: [{ x: -30, z: 112, r: 20, depth: 1.3 }], border: 42, siteMin: 5, siteMax: 13, peakLine: 60 },
  palette: { grassA: 0xd3b57e, grassB: 0xc9a86c, dry: 0xdcc391, forest: 0xbf9f66, dirt: 0xb08e5c, dirtDark: 0x94764a, rock: 0xa98263, rockHi: 0xc09a78, sand: 0xe0c996, wet: 0x7d7a52, hq: 0xb59a6c, village: 0xbfa987, depot: 0xa3957e, farm: 0xb39563, trench: 0x8a6e48, fieldA: 0xb7a35c, fieldB: 0x9a9a52, fieldC: 0x8a6c44 },
  water: { color: 0x3f8f8a, opacity: 0.78 },
  hq: [{ x: -262, z: 0 }, { x: 262, z: 0 }],
  objectives: [
    { id: 'A', name: 'Caravan Fort', x: -150, z: 38, r: 22, site: 'compound' },
    { id: 'B', name: 'Relay Hill', x: -40, z: -130, r: 20, site: 'radio', raise: 11 },
    { id: 'C', name: 'Old Market', x: 8, z: -4, r: 27, site: 'village' },
    { id: 'D', name: 'Sunken Ruins', x: 108, z: 112, r: 23, site: 'ruins' },
    { id: 'E', name: 'Pump Station', x: 168, z: -52, r: 24, site: 'depot' },
  ],
  koth: 2,
  roads: [
    [[-262, 0], [-205, 22], [-150, 38], [-80, 20], [8, -4], [90, -30], [168, -52], [220, -24], [262, 0]],
    [[-80, 20], [-60, -60], [-40, -130]],
    [[8, -4], [50, 60], [108, 112], [180, 80], [220, -24]],
    [[-150, 38], [-90, 100], [-30, 140], [50, 60]],
  ],
  trenches: [[[-70, -40], [-62, -8], [-72, 24]], [[84, -86], [92, -52], [84, -20]]],
  fields: [[-130, -86, 96, 136, 0]],
  props: [
    { k: 'checkpoint', x: -205, z: 22, yaw: 0.3 }, { k: 'checkpoint', x: 220, z: -24, yaw: Math.PI + 0.4 },
    { k: 'tower', x: -104, z: 14 }, { k: 'tower', x: 120, z: -40 }, { k: 'tower', x: 56, z: 84, yaw: 0.6 },
    { k: 'wreck', x: -44, z: 14, yaw: 0.4 }, { k: 'wreck', x: 132, z: 20, yaw: 2.1 }, { k: 'wreck', x: -120, z: -80, yaw: 1.1 }, { k: 'wreck', x: 40, z: -110, yaw: -0.7 },
    { k: 'ruin', x: -100, z: -150, w: 7, d: 6, yaw: 0.4 }, { k: 'ruin', x: 60, z: -160, w: 6, d: 6, yaw: 1.4 }, { k: 'ruin', x: -200, z: 130, w: 7, d: 5.5, yaw: 2.0 }, { k: 'ruin', x: 200, z: 150, w: 6.5, d: 6, yaw: 0.2 },
    { k: 'house', x: -10, z: 150, w: 6.5, d: 5.5, yaw: 0.8 }, { k: 'tent', x: -46, z: 132, yaw: 0.4 }, { k: 'tent', x: -12, z: 96, yaw: 1.9 },
    { k: 'wall', x: -30, z: 60, x2: -8, z2: 66 }, { k: 'wall', x: 60, z: -70, x2: 78, z2: -62 }, { k: 'wall', x: -170, z: -40, x2: -150, z2: -48 }, { k: 'wall', x: 150, z: 40, x2: 168, z2: 34 },
    { k: 'sandbags', x: 40, z: 40, x2: 52, z2: 36 }, { k: 'sandbags', x: -112, z: -20, x2: -100, z2: -26 },
    ...[[-120, 150], [-200, -90], [70, -200], [210, 60], [-30, -40], [120, 190], [-230, 200], [240, -170], [20, 210], [-160, -150], [150, -150], [-80, 200]].map(([x, z]) => ({ k: 'rocks' as const, x, z })),
  ],
  vegetation: { treeA: 'palm', treeB: 'cactus', forest: 0.66, lone: 0.022, bushes: 260, grass: 900, rocks: 170, tint: [1.5, 1.25, 0.7], hay: false, rockTint: [1.2, 1.0, 0.82] },
  buildings: { walls: [0xd9c7a0, 0xcdb98c, 0xe0d2b0, 0xc4ad82, 0xd2bd96], roofs: [0xb9a47c, 0xa8936c, 0xc2b08a], flatRoofs: true },
  vehicles: ['rover', 'rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli'],
  lighting: { sun: 0xfff0d2, sky: 0xffe9c8, fog: 1.1, exposure: 1.08 },
  audio: { ambience: 'wind' },
  weather: { allowed: ['clear', 'overcast', 'fog'], default: 'clear', time: 'afternoon', precip: 'dust' },
  modes: ALL_MODES,
};

export const FROSTLINE: MapDef = {
  id: 'frost', name: 'Frostline', biome: 'Snowy mountains',
  description: 'A frozen pass between steep ridges. The river is only crossed at the ice bridge or the northern shallows.',
  terrain: { seed: 419, base: 6, amp: 20, freq: 0.006, detail: 1.1, ridge: { amp: 9, freq: 0.009 }, hills: [{ x: -30, z: -140, h: 16, r: 55 }, { x: 190, z: 170, h: 20, r: 70 }, { x: -200, z: 180, h: 18, r: 70 }], river: { x: 92, a1: 16, f1: 0.017, a2: 7, f2: 0.009, p2: 0.4, ford: -150 }, border: 75, siteMin: 7, siteMax: 17, peakLine: 30 },
  palette: { grassA: 0xe9eef2, grassB: 0xdfe6ec, dry: 0xcfd8df, forest: 0xc5d0d6, dirt: 0xa59a8c, dirtDark: 0x857a6d, rock: 0x7f8488, rockHi: 0xf4f7fa, sand: 0xcdd8de, wet: 0x8fa5b0, hq: 0xb9b6ae, village: 0xc4c5c3, depot: 0xa9adb0, farm: 0xbdb8ac, trench: 0x8a7d6c, fieldA: 0xdfe3e4, fieldB: 0xd3d9dc, fieldC: 0xc2c4c0, peak: 0xffffff },
  water: { color: 0x7fb0c4, opacity: 0.86 },
  hq: [{ x: -262, z: 0 }, { x: 262, z: 0 }],
  objectives: [
    { id: 'A', name: 'Ranger Camp', x: -160, z: 62, r: 22, site: 'outpost' },
    { id: 'B', name: 'Summit Relay', x: -30, z: -140, r: 20, site: 'radio', raise: 14 },
    { id: 'C', name: 'Pinewatch', x: -18, z: 12, r: 27, site: 'village' },
    { id: 'D', name: 'Ice Bridge', x: 0, z: 96, r: 24, site: 'bridge' },
    { id: 'E', name: 'Mine Works', x: 176, z: -42, r: 24, site: 'depot' },
  ],
  koth: 2,
  roads: [
    [[-262, 0], [-210, 30], [-160, 62], [-90, 40], [-18, 12], [30, 60], [58, 96], [104, 96], [140, 40], [176, -42], [222, -20], [262, 0]],
    [[-18, 12], [-40, -60], [-30, -140], [40, -160], [92.4, -150], [140, -110], [176, -42]],
    [[-160, 62], [-150, -40], [-100, -110], [-30, -140]],
  ],
  trenches: [[[-70, -20], [-62, 14], [-70, 46]], [[126, 60], [134, 92], [126, 124]]],
  fields: [],
  props: [
    { k: 'checkpoint', x: -90, z: 40, yaw: 0.2 }, { k: 'checkpoint', x: 140, z: 40, yaw: 2.2 },
    { k: 'tower', x: -60, z: 60 }, { k: 'tower', x: 130, z: -20 }, { k: 'tower', x: -110, z: -100, yaw: 0.4 },
    { k: 'wreck', x: -40, z: 50, yaw: 0.9 }, { k: 'wreck', x: 120, z: 110, yaw: -0.5 }, { k: 'wreck', x: 10, z: -100, yaw: 2.0 },
    { k: 'house', x: -200, z: -60, w: 6.5, d: 5.5, yaw: 0.9 }, { k: 'house', x: 210, z: 70, w: 7, d: 6, yaw: -2.0 }, { k: 'ruin', x: 30, z: 150, w: 6.5, d: 6, yaw: 0.3 }, { k: 'ruin', x: -120, z: 150, w: 6, d: 6, yaw: 1.3 }, { k: 'ruin', x: 150, z: -170, w: 7, d: 6, yaw: 0.7 },
    { k: 'tent', x: -150, z: -30, yaw: 0.6 }, { k: 'tent', x: 216, z: -70, yaw: 1.2 },
    { k: 'wall', x: -50, z: -40, x2: -34, z2: -46 }, { k: 'wall', x: 30, z: 30, x2: 36, z2: 46 }, { k: 'fence', x: -190, z: 96, x2: -140, z2: 100 },
    ...[[-110, 20], [-70, 120], [40, -60], [150, 150], [-220, 120], [230, -150], [-240, -150], [20, 220], [200, 10], [-150, -180], [120, -60], [-10, -220], [60, 190], [-60, -90]].map(([x, z]) => ({ k: 'rocks' as const, x, z })),
  ],
  vegetation: { treeA: 'snowpine', treeB: 'dead', forest: 0.52, lone: 0.012, bushes: 160, grass: 0, rocks: 190, tint: [1, 1, 1], hay: false, rockTint: [0.95, 0.98, 1.05] },
  buildings: { walls: [0x8a6a4c, 0x9b7a58, 0xb9ad9a, 0x7c5e44, 0xa8a49a], roofs: [0xe8edf0, 0xdfe5ea, 0x5e625f, 0xeef2f4] },
  vehicles: ['rover', 'rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli'],
  lighting: { sun: 0xeaf2ff, sky: 0xe6f0ff, fog: 0.9, exposure: 0.9 },
  audio: { ambience: 'wind' },
  weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'overcast', time: 'morning', precip: 'snow' },
  modes: ALL_MODES,
};

export const IRON_DISTRICT: MapDef = {
  id: 'iron', name: 'Iron District', biome: 'Urban industrial',
  description: 'Tight streets, tall tenements and rail yards. Fights happen at close range from block to block.',
  terrain: { seed: 733, base: 5, amp: 4.5, freq: 0.004, detail: 0.3, ponds: [{ x: 70, z: 176, r: 26, depth: 1.6 }, { x: -210, z: -170, r: 22, depth: 1.4 }], border: 30, siteMin: 5, siteMax: 8, peakLine: 80 },
  palette: { grassA: 0x7d8468, grassB: 0x8a8e70, dry: 0x8f8a74, forest: 0x646e55, dirt: 0x6e6c68, dirtDark: 0x595854, rock: 0x7a7874, rockHi: 0x95938f, sand: 0x8e8a7c, wet: 0x55594c, hq: 0x86837a, village: 0x8a8985, depot: 0x7b7d7f, farm: 0x837d72, trench: 0x5d564a, fieldA: 0x8a8570, fieldB: 0x7c8068, fieldC: 0x70695a },
  water: { color: 0x4a6a6c, opacity: 0.88 },
  hq: [{ x: -262, z: 0 }, { x: 262, z: 0 }],
  objectives: [
    { id: 'A', name: 'Rail Yard', x: -152, z: -64, r: 24, site: 'depot' },
    { id: 'B', name: 'Tenements', x: -46, z: 118, r: 26, site: 'blocks' },
    { id: 'C', name: 'Foundry Square', x: 4, z: -12, r: 28, site: 'blocks' },
    { id: 'D', name: 'Power Plant', x: 118, z: -128, r: 24, site: 'depot' },
    { id: 'E', name: 'East Gate', x: 166, z: 72, r: 22, site: 'compound' },
  ],
  koth: 2,
  roads: [
    [[-262, 0], [-200, 0], [-120, 0], [-60, 0], [4, -12], [70, 0], [140, 0], [200, 0], [262, 0]],
    [[-200, 0], [-200, -64], [-152, -64], [-90, -64], [-60, 0]],
    [[-120, 0], [-120, 70], [-46, 118], [40, 118], [70, 60], [70, 0]],
    [[70, 0], [70, -70], [118, -128], [200, -100], [200, 0]],
    [[140, 0], [166, 72], [100, 140], [40, 118]],
    [[-152, -64], [-100, -150], [0, -170], [118, -128]],
  ],
  trenches: [],
  fields: [],
  props: [
    { k: 'checkpoint', x: -200, z: 0, yaw: 0 }, { k: 'checkpoint', x: 200, z: 0, yaw: Math.PI }, { k: 'checkpoint', x: 70, z: -70, yaw: 1.57 },
    { k: 'container', x: -110, z: -30, yaw: 0.2 }, { k: 'container', x: -106, z: -34, yaw: 0.2, s: 1 }, { k: 'container', x: 50, z: -30, yaw: 1.5 }, { k: 'container', x: 96, z: 70, yaw: 0.6 }, { k: 'container', x: -70, z: 76, yaw: 1.1 }, { k: 'container', x: 20, z: 74, yaw: 0.1 }, { k: 'container', x: 150, z: 20, yaw: 1.7 },
    { k: 'wreck', x: -50, z: 4, yaw: 1.5 }, { k: 'wreck', x: 72, z: 30, yaw: 0.2 }, { k: 'wreck', x: -122, z: 40, yaw: 0.1 }, { k: 'wreck', x: 120, z: -4, yaw: 1.4 }, { k: 'wreck', x: 10, z: 120, yaw: 1.6 }, { k: 'wreck', x: 66, z: -100, yaw: 0.3 },
    { k: 'barrier', x: -64, z: -6, yaw: 0.2 }, { k: 'barrier', x: -58, z: 6, yaw: -0.3 }, { k: 'barrier', x: 74, z: -8, yaw: 0.4 }, { k: 'barrier', x: 66, z: 8, yaw: 0.1 }, { k: 'barrier', x: -120, z: 30, yaw: 1.5 }, { k: 'barrier', x: 136, z: 6, yaw: 0.2 }, { k: 'barrier', x: 20, z: 112, yaw: 1.4 },
    { k: 'wall', x: -180, z: -100, x2: -130, z2: -100 }, { k: 'wall', x: 90, z: -160, x2: 150, z2: -160 }, { k: 'wall', x: -80, z: 150, x2: -20, z2: 150 }, { k: 'wall', x: 190, z: 40, x2: 190, z2: 100 },
    { k: 'sandbags', x: -30, z: -30, x2: -18, z2: -34 }, { k: 'sandbags', x: 30, z: 10, x2: 34, z2: 22 }, { k: 'sandbags', x: -70, z: 100, x2: -60, z2: 92 }, { k: 'sandbags', x: 96, z: -110, x2: 104, z2: -100 },
    { k: 'crates', x: -40, z: 30, s: 4 }, { k: 'crates', x: 50, z: -50, s: 4 }, { k: 'barrels', x: 90, z: 10, s: 4 }, { k: 'barrels', x: -140, z: 20, s: 3 },
    { k: 'tower', x: -170, z: -110 }, { k: 'tower', x: 150, z: -90 },
  ],
  vegetation: { treeA: 'broad', treeB: 'dead', forest: 0.7, lone: 0.006, bushes: 140, grass: 700, rocks: 20, tint: [0.85, 0.9, 0.8], hay: false },
  buildings: { walls: [0x8a4f3d, 0x9a5a44, 0x8d8d88, 0x7a7c80, 0xa08a70, 0x6f6a64], roofs: [0x4a4c50, 0x5a5550, 0x3f4246], flatRoofs: true, urban: 25 },
  vehicles: ['rover', 'rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli'],
  lighting: { sun: 0xf2ece0, sky: 0xe4e6e8, fog: 0.8, exposure: 0.95 },
  audio: { ambience: 'industrial' },
  weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'overcast', time: 'afternoon', precip: 'rain' },
  modes: ALL_MODES,
};

export const BROKEN_COAST: MapDef = {
  id: 'coast', name: 'Broken Coast', biome: 'Tropical coast',
  description: 'A jungle shoreline with a harbour, a fishing village and a lighthouse point. The sea closes the southern flank.',
  terrain: { seed: 911, base: 5.5, amp: 15, freq: 0.006, detail: 1.2, hills: [{ x: -52, z: 122, h: 10, r: 46 }, { x: 90, z: -150, h: 14, r: 60 }, { x: -200, z: -170, h: 15, r: 70 }], ponds: [{ x: 70, z: 40, r: 18, depth: 1.2 }], coast: { z0: 180, z1: 262 }, border: 48, siteMin: 5, siteMax: 13, peakLine: 60 },
  palette: { grassA: 0x4f9440, grassB: 0x6aa844, dry: 0x93a850, forest: 0x35692f, dirt: 0xa88f62, dirtDark: 0x86704a, rock: 0x7f7a6c, rockHi: 0x9c978a, sand: 0xe6d9a8, wet: 0x6f7850, hq: 0xa3936c, village: 0xb5a98a, depot: 0x97989a, farm: 0x8f8552, trench: 0x6e5a3e, fieldA: 0x86a84a, fieldB: 0x6f9a3e, fieldC: 0x7a6a40 },
  water: { color: 0x2f9aa8, opacity: 0.74 },
  hq: [{ x: -262, z: -20 }, { x: 262, z: -20 }],
  objectives: [
    { id: 'A', name: 'Plantation', x: -156, z: -72, r: 22, site: 'farm' },
    { id: 'B', name: 'Lighthouse Point', x: -52, z: 122, r: 20, site: 'radio', raise: 9 },
    { id: 'C', name: 'Fishing Village', x: 8, z: 14, r: 27, site: 'village' },
    { id: 'D', name: 'Old Fort', x: 92, z: -122, r: 23, site: 'ruins' },
    { id: 'E', name: 'Harbour', x: 170, z: 84, r: 24, site: 'depot' },
  ],
  koth: 2,
  roads: [
    [[-262, -20], [-210, -50], [-156, -72], [-90, -40], [8, 14], [80, 80], [170, 84], [224, 30], [262, -20]],
    [[8, 14], [-20, 70], [-52, 122]],
    [[-90, -40], [-20, -110], [92, -122], [170, -70], [224, 30]],
    [[-156, -72], [-170, 40], [-110, 100], [-52, 122]],
  ],
  trenches: [[[-74, -8], [-64, 24], [-72, 56]], [[112, -30], [120, 4], [112, 36]]],
  fields: [[-214, -170, -130, -92, 1], [-136, -96, -120, -84, 0], [-200, -160, -40, 0, 0]],
  props: [
    { k: 'checkpoint', x: -90, z: -40, yaw: 0.5 }, { k: 'checkpoint', x: 224, z: 30, yaw: 2.4 },
    { k: 'tower', x: -40, z: -30 }, { k: 'tower', x: 120, z: 60 }, { k: 'tower', x: -120, z: 60, yaw: 0.5 },
    { k: 'wreck', x: -30, z: -12, yaw: 0.5 }, { k: 'wreck', x: 130, z: -40, yaw: 1.8 }, { k: 'wreck', x: -150, z: 80, yaw: 0.2 },
    { k: 'house', x: -100, z: 20, w: 6.5, d: 5.5, yaw: 0.7 }, { k: 'house', x: 110, z: 130, w: 7, d: 6, yaw: 2.4 }, { k: 'house', x: 30, z: 120, w: 6, d: 5.5, yaw: 1.2 },
    { k: 'ruin', x: 40, z: -70, w: 6.5, d: 6, yaw: 0.9 }, { k: 'ruin', x: 200, z: -120, w: 7, d: 6, yaw: 0.1 }, { k: 'ruin', x: -220, z: 60, w: 6, d: 5.5, yaw: 1.7 },
    { k: 'container', x: 150, z: 120, yaw: 0.3 }, { k: 'container', x: 196, z: 110, yaw: 1.3 }, { k: 'crates', x: 140, z: 100, s: 4 }, { k: 'barrels', x: 30, z: 60, s: 3 },
    { k: 'fence', x: -214, z: -92, x2: -170, z2: -92 }, { k: 'wall', x: 60, z: -150, x2: 76, z2: -140 }, { k: 'sandbags', x: 40, z: 50, x2: 52, z2: 44 },
    ...[[-100, -150], [150, -190], [-230, 120], [20, -200], [230, -100], [-30, -60], [130, 10], [-190, 150], [60, 150], [-140, 10], [200, 150], [-60, 160]].map(([x, z]) => ({ k: 'rocks' as const, x, z })),
  ],
  vegetation: { treeA: 'palm', treeB: 'broad', forest: 0.5, lone: 0.02, bushes: 1300, grass: 5200, rocks: 110, tint: [0.9, 1.1, 0.85], hay: false },
  buildings: { walls: [0xe6dcc0, 0xd8e0d8, 0xe8cfa8, 0xcfd8dc, 0xd9c49a], roofs: [0xa8553e, 0x4f7a8a, 0x8a5a3c, 0x7d8a4a] },
  vehicles: ['rover', 'rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli', 'boat'],
  lighting: { sun: 0xfff6e0, sky: 0xe6fbff, fog: 1.05, exposure: 1.04 },
  audio: { ambience: 'surf' },
  weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'clear', time: 'morning', precip: 'rain' },
  modes: ALL_MODES,
};

/** Site coordinates are authored per fortress. Generate ordinary editable props. */
function fortress(base:MapDef,id:string,name:string,description:string,points:number[][]):MapDef {
  const yaw=Math.PI/2;
  const props:MapDef['props']=[];
  const objectives=points.map(([x,z],i)=>({
    id:'ABCD'[i], name:['Outer Village','Castle Grounds','Courtyard','High Keep'][i],
    x,z,r:19,site:i===0?'village' as const:'court' as const,raise:i*1.35
  }));
  const road=[[-262,0],points[0]], flanks:number[][][]=[];
  for(let i=1;i<points.length;i++) {
    const [x,z]=points[i], gx=x-23;
    const flank=(i===2?1:-1)*(id==='frostwatch'?-1:1);
    const bay=id==='sunstone'?3:id==='frostwatch'?2:1;
    const weak=curtain(props,gx,z,flank,(base.size??600)/2,bay);
    // Give the switchbacks a straight final approach over each bridge.
    road.push([gx-19,z],[x,z]);
    const [prevX,prevZ]=points[i-1];
    const fork=[(gx-19)*.7+prevX*.3,z*.7+prevZ*.3];
    flanks.push([fork,[gx-20,weak],[gx+7,weak],[x,z+flank*7]]);
    for (const side of [-1,1]) {
      props.push({k:'crates',x:x-8,z:z+side*12,s:3});
    }
    props.push({k:'depotcrate',x:x+4,z:z+8},{k:'aidpost',x:x+3,z:z-13,yaw:Math.PI},{k:'house',x:x+(i===3?4:9),z:z+(i===3?15:12),w:10,d:7});
    if(id==='sunstone') props.push({k:'fountain',x:x-7,z:z+8});
    if(id==='oakheart' && i<3) props.push({k:'tower',x:x+20,z:z-17});
    if(i===3) {
      props.push({k:'house',x:x+19,z,w:17,d:10,s:6,yaw});
      for(const sign of [-1,1]) props.push({k:'bastion',x:x+19,z:z+sign*12.5,yaw});
    }
  }
  return {...base,id,name,description,
    terrain:{...base.terrain,river:undefined,ponds:undefined,seed:base.terrain.seed+123,
      siteMin:8,siteMax:9,hills:[{x:30,z:-175,h:25,r:66},{x:164,z:156,h:32,r:79}]},
    objectives, koth:2, props,trenches:[],fields:[],
    roads:[[...road,[262,0]],...flanks],
    vegetation:{...base.vegetation,forest:base.vegetation.forest-0.065},
    groves:points.slice(1).map(([x,z])=>({x,z,r:50,clear:true})),
    vehicles:[...GREEN_VALLEY.vehicles],modes:['siege',...ALL_MODES]};
}
export const oakheart=fortress(GREEN_VALLEY,'oakheart','Oakheart Keep','Three walls cross the wooded valley. Force each bridge or follow the orchard tracks to cracked stone.',[[-160,-24],[-58,0],[46,21],[151,0]]);
export const frostwatch=fortress(FROSTLINE,'frostwatch','Frostwatch Citadel','A switchback climbs through three snowbound courts. Look for split gold seals between the watchtowers.',[[-162,50],[-57,-30],[46,39],[152,-21]]);
export const sunstone=fortress(DUST_BASIN,'sunstone','Sunstone Fortress','Wide sandstone walls guard the fountain courts. Break the gates or take the longer track to the weakest stone.',[[-168,-58],[-57,-52],[39,-16],[135,46]]);

const originals = {
  valley: GREEN_VALLEY, dust: DUST_BASIN, frost: FROSTLINE, iron: IRON_DISTRICT, coast: BROKEN_COAST,
  alpine: ALPINE_DIVIDE, reactor: REACTOR_ZONE, medcoast: MEDITERRANEAN_COAST, jungle: EMERALD_JUNGLE,
  capital: CAPITAL_DISTRICT, oakheart, frostwatch, sunstone,
};
const additions = [...highlandMaps(originals), ...strongholdMaps(originals), ...wildlandMaps(originals),
  ravenspike(GREEN_VALLEY), ...marches(originals), TITANS_REACH];
// Campaigns and the editor use the general fields. Custom Battle and queues
// also offer the purpose-built infantry arenas. Mechs have a separate picker.
const fields = { ...originals, ...Object.fromEntries(additions.map(m => [m.id, m])) };
export const MAP_IDS = Object.keys(fields);
// Standalone battles only. Do not change campaign indices or editor templates.
const atlasFields = [
  oathstone(frostwatch),vermilion(oakheart),silt(DUST_BASIN),meridian(DUST_BASIN),
  longnight(FROSTLINE),reedlight(BROKEN_COAST),cinder(DUST_BASIN),hollow(BROKEN_COAST),
  glacier(FROSTLINE),cairns(FROSTLINE),understep(FROSTLINE),exchange(IRON_DISTRICT),
  vale(BROKEN_COAST,false),vale(BROKEN_COAST,true),
  loft(BROKEN_COAST),windlass(BROKEN_COAST),chainhaven(BROKEN_COAST),fleet(BROKEN_COAST),farlantern(BROKEN_COAST),
  whirlpool(BROKEN_COAST),sounding(BROKEN_COAST)];
export const ATLAS_MAP_IDS = atlasFields.map(field=>field.id);
export const BATTLE_MAP_IDS = [...MAP_IDS, ...SKYFALL_MAP_IDS, ...ATLAS_MAP_IDS];
ARENA_PIECES.amber=amberPieces;
export const MECH_MAP_IDS = [...Object.keys(MECH_ARENAS),'amber'];
export const MAPS: Record<string, MapDef> = { ...fields, ...Object.fromEntries(atlasFields.map(field=>[field.id,field])), ...SKYFALL_ARENAS, ...MECH_ARENAS, amber:amber(MECH_ARENAS.brassworks) };
