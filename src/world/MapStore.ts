import { AMBIENCES } from '../audio/Audio';
import { MODE_IDS } from '../config';
import { cleanLayer, type MapLayer } from './Layers';
import type { MapDef } from './MapDef';
import { mapSize, DEFAULT_MAP_SIZE } from './Layout';

const KEY = 'frontline.maps.v1';

/** Editor maps saved in this browser, by name. */
export function loadCustomMaps(): Record<string, MapDef> {
  try { const raw = globalThis.localStorage?.getItem(KEY); if (raw) return JSON.parse(raw); } catch { /* storage unavailable */ }
  return {};
}
export function saveCustomMap(def: MapDef) {
  const all = loadCustomMaps();
  all[def.name] = def;
  try { localStorage.setItem(KEY, JSON.stringify(all)); return true; } catch { return false; }
}
export function deleteCustomMap(name: string) {
  const all = loadCustomMaps();
  delete all[name];
  try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* ignore */ }
}

const num = (v: unknown, def: number, lo = -1e9, hi = 1e9) => (typeof v === 'number' && isFinite(v) ? Math.min(hi, Math.max(lo, v)) : def);
const txt = (v: unknown, def: string, max = 80) => (typeof v === 'string' ? v.replace(/[<>&"'`]/g, '').slice(0, max).trim() || def : def);
const arr = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const PROPS = ['aidpost','depotcrate','bastion','rampart','gatehouse','drawbridge','tower', 'wreck', 'checkpoint', 'house', 'ruin', 'wall', 'fence', 'sandbags', 'crates', 'barrels', 'container', 'tent', 'barrier', 'rocks', 'cooling', 'pylon', 'tank', 'crane', 'chapel', 'lighthouse', 'hut', 'statue', 'fountain', 'bunker', 'arch', 'boat', 'chalet'];
const SITES = ['court','farm', 'radio', 'village', 'bridge', 'depot', 'outpost', 'compound', 'blocks', 'ruins', 'plant', 'harbour', 'temple', 'plaza', 'lodge'];
const TREES = ['pine', 'broad', 'snowpine', 'palm', 'cactus', 'dead', 'fir', 'olive', 'cypress', 'jungle'];
const VEHS = ['rover', 'apc', 'truck', 'tank', 'atv', 'medic', 'heli', 'boat'];
// Imported maps have no surveyed bridge anchors or siege works.
const MODE_LIST: readonly string[] = MODE_IDS.filter(mode => !['breakthrough','duel'].includes(mode));
const PAL = ['grassA', 'grassB', 'dry', 'forest', 'dirt', 'dirtDark', 'rock', 'rockHi', 'sand', 'wet', 'fieldA', 'fieldB', 'fieldC', 'hq', 'village', 'depot', 'farm', 'trench', 'peak'];
const pick = <T extends string>(v: unknown, list: string[], def: T) => (typeof v === 'string' && list.includes(v) ? (v as T) : def);

/** A small, valid starting battlefield for the editor. */
export function blankMap(name = 'New Battlefield', seed = 101): MapDef {
  return {
    id: 'custom', name, biome: 'Custom', description: 'A battlefield made in the editor.',
    terrain: { seed, base: 5, amp: 12, freq: 0.005, detail: 1.1, hills: [], ponds: [], border: 50, siteMin: 5, siteMax: 16 },
    palette: {}, water: { color: 0x3c7c8a, opacity: 0.8 },
    hq: [{ x: -240, z: 0 }, { x: 240, z: 0 }],
    objectives: [{ id: 'A', name: 'West Post', x: -110, z: 30, r: 22, site: 'outpost' }, { id: 'B', name: 'Crossroads', x: 0, z: -20, r: 24, site: 'village' }, { id: 'C', name: 'East Post', x: 110, z: 30, r: 22, site: 'outpost' }],
    koth: 1,
    roads: [[[-240, 0], [-110, 30], [0, -20], [110, 30], [240, 0]]],
    trenches: [], fields: [], props: [],
    vegetation: { treeA: 'pine', treeB: 'broad', forest: 0.55, lone: 0.012, bushes: 600, grass: 4000, rocks: 70, tint: [1, 1, 1], hay: false },
    buildings: { walls: [0xd9d0bd, 0xcfc3a8, 0xbfb7a6, 0xd6c7b0], roofs: [0x9c4a38, 0x8a5a3c, 0x6b6f76] },
    vehicles: ['rover', 'apc', 'truck'],
    lighting: { sun: 0xffffff, sky: 0xffffff, fog: 1, exposure: 1 },
    audio: { ambience: 'birds' },
    weather: { allowed: ['clear', 'overcast', 'fog', 'rain'], default: 'clear', time: 'afternoon', precip: 'rain' },
    modes: [...MODE_LIST], paint: [], groves: [], spawns: [],
  };
}

/**
 * Turn untrusted JSON (an imported file, or something saved by an older version) into a well-formed map definition.
 * Unknown fields are dropped, numbers are clamped to the playable area, text is stripped of markup. Returns null if it is not a map at all.
 */
/**
 * Give a battlefield a new side length and scale everything on it to match, so the layout keeps its shape: headquarters,
 * capture points, roads, trenches, fields, assets, hills, ponds, river, coast, paint, groves and extra spawns.
 * Sizes of buildings and capture radii stay as they are. The sculpt layer covers the playable area, so it stretches.
 */
export function resizeMap(def: MapDef, size: number) {
  const from = mapSize(def), to = mapSize({ size });
  if (from === to) return;
  const k = to / from, xz = (o: { x: number; z: number }) => { o.x *= k; o.z *= k; };
  def.size = to;
  def.hq.forEach(xz); def.objectives.forEach(xz);
  for (const line of [...def.roads, ...def.trenches]) for (const p of line) { p[0] *= k; p[1] *= k; }
  for (const f of def.fields) { f[0] *= k; f[1] *= k; f[2] *= k; f[3] *= k; }
  for (const p of def.props) { xz(p); if (p.x2 !== undefined) p.x2 *= k; if (p.z2 !== undefined) p.z2 *= k; }
  const t = def.terrain;
  for (const h of t.hills ?? []) { xz(h); h.r *= k; }
  for (const p of t.ponds ?? []) xz(p);
  if (t.river) { t.river.x *= k; if (t.river.ford !== undefined) t.river.ford *= k; t.river.f1 /= k; t.river.f2 /= k; }
  if (t.coast) { const w = t.coast.z1 - t.coast.z0; t.coast.z0 *= k; t.coast.z1 = t.coast.z0 + w; }
  for (const p of def.paint ?? []) { xz(p); p.r *= k; }
  for (const g of def.groves ?? []) { xz(g); g.r *= k; }
  for (const s of def.spawns ?? []) xz(s);
}

export function normalizeMap(raw: unknown): MapDef | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, any>;
  if (!r.terrain || typeof r.terrain !== 'object' || !Array.isArray(r.hq) || !Array.isArray(r.objectives)) return null;
  const b = blankMap(), t = r.terrain, bt = b.terrain;
  // battlefields from before 0.6 have no size: they are the standard 600 m square
  const size = mapSize(r), LIM = size / 2 - 10;
  const xz = (o: any) => ({ x: num(o?.x, 0, -LIM, LIM), z: num(o?.z, 0, -LIM, LIM) });
  const def: MapDef = {
    id: 'custom', ...(size !== DEFAULT_MAP_SIZE ? { size } : {}), name: txt(r.name, 'Imported Battlefield', 40), biome: txt(r.biome, 'Custom', 40), description: txt(r.description, '', 240),
    terrain: {
      seed: Math.round(num(t.seed, bt.seed, 0, 999999)), base: num(t.base, bt.base, 0, 40), amp: num(t.amp, bt.amp, 0, 60), freq: num(t.freq, bt.freq, 0.001, 0.03), detail: num(t.detail, bt.detail, 0, 6),
      border: num(t.border, bt.border, 0, 120), siteMin: num(t.siteMin, bt.siteMin, 1, 60), siteMax: num(t.siteMax, bt.siteMax, 1, 80),
      hills: arr(t.hills).slice(0, 200).map((h: any) => ({ ...xz(h), h: num(h?.h, 5, -30, 60), r: num(h?.r, 40, 5, 200) })),
      ponds: arr(t.ponds).slice(0, 40).map((p: any) => ({ ...xz(p), r: num(p?.r, 20, 5, 120), depth: num(p?.depth, 3, 0.5, 12) })),
      // sculpt layer: kept only when it is exactly the size and alphabet the game writes
      ...(t.sculpt && t.sculpt.n === 97 && typeof t.sculpt.d === 'string' && t.sculpt.d.length === 25092 && /^[A-Za-z0-9+/]+=*$/.test(t.sculpt.d) ? { sculpt: { n: 97, d: t.sculpt.d } } : {}),
    },
    palette: {}, water: { color: num(r.water?.color, b.water.color, 0, 0xffffff), opacity: num(r.water?.opacity, 0.8, 0.2, 1) },
    hq: [xz(r.hq[0]), xz(r.hq[1])],
    objectives: arr(r.objectives).slice(0, 7).map((o: any, i) => ({ id: 'ABCDEFG'[i], name: txt(o?.name, 'Objective ' + 'ABCDEFG'[i], 30), ...xz(o), r: num(o?.r, 22, 12, 40), site: pick(o?.site, SITES, 'outpost'), ...(typeof o?.raise === 'number' ? { raise: num(o.raise, 0, 0, 30) } : {}) })),
    koth: Math.round(num(r.koth, 0, 0, 6)),
    roads: arr(r.roads).slice(0, 40).map((road) => arr(road).slice(0, 60).map((p: any) => [num(p?.[0], 0, -LIM, LIM), num(p?.[1], 0, -LIM, LIM)])).filter((road) => road.length >= 2),
    trenches: arr(r.trenches).slice(0, 20).map((road) => arr(road).slice(0, 40).map((p: any) => [num(p?.[0], 0, -LIM, LIM), num(p?.[1], 0, -LIM, LIM)])).filter((road) => road.length >= 2),
    fields: arr(r.fields).slice(0, 40).map((f: any) => [num(f?.[0], 0, -LIM, LIM), num(f?.[1], 0, -LIM, LIM), num(f?.[2], 0, -LIM, LIM), num(f?.[3], 0, -LIM, LIM), Math.round(num(f?.[4], 0, 0, 2))]).filter((f) => f[1] > f[0] && f[3] > f[2]),
    props: arr(r.props).slice(0, 400).filter((p: any) => p && PROPS.includes(p.k)).map((p: any) => {
      const o: any = { k: p.k, ...xz(p) };
      if (p.k==='gatehouse' || p.k==='rampart') o.damage=Math.round(num(p.damage,0,0,3));
      if (typeof p.yaw === 'number') o.yaw = num(p.yaw, 0, -7, 7);
      if (typeof p.x2 === 'number' && typeof p.z2 === 'number') { o.x2 = num(p.x2, 0, -LIM, LIM); o.z2 = num(p.z2, 0, -LIM, LIM); }
      if (typeof p.w === 'number') o.w = num(p.w, 6, 3, 20);
      if (typeof p.d === 'number') o.d = num(p.d, 6, 3, 20);
      if (typeof p.s === 'number') o.s = num(p.s, 1, 0.3, 6);
      return o;
    }),
    vegetation: {
      treeA: pick(r.vegetation?.treeA, TREES, 'pine'), treeB: pick(r.vegetation?.treeB, TREES, 'broad'), forest: num(r.vegetation?.forest, 0.55, 0.3, 0.9), lone: num(r.vegetation?.lone, 0.012, 0, 0.08),
      bushes: Math.round(num(r.vegetation?.bushes, 600, 0, 2000)), grass: Math.round(num(r.vegetation?.grass, 4000, 0, 8000)), rocks: Math.round(num(r.vegetation?.rocks, 70, 0, 300)),
      tint: [num(r.vegetation?.tint?.[0], 1, 0.3, 1.6), num(r.vegetation?.tint?.[1], 1, 0.3, 1.6), num(r.vegetation?.tint?.[2], 1, 0.3, 1.6)], hay: !!r.vegetation?.hay,
    },
    buildings: {
      walls: arr(r.buildings?.walls).slice(0, 8).map((c) => num(c, 0xd9d0bd, 0, 0xffffff)), roofs: arr(r.buildings?.roofs).slice(0, 8).map((c) => num(c, 0x9c4a38, 0, 0xffffff)),
      ...(r.buildings?.flatRoofs ? { flatRoofs: true } : {}), ...(typeof r.buildings?.urban === 'number' ? { urban: num(r.buildings.urban, 30, 18, 60) } : {}),
    },
    vehicles: arr(r.vehicles).filter((v) => VEHS.includes(v as string)).slice(0, 9) as MapDef['vehicles'],
    lighting: { sun: num(r.lighting?.sun, 0xffffff, 0, 0xffffff), sky: num(r.lighting?.sky, 0xffffff, 0, 0xffffff), fog: num(r.lighting?.fog, 1, 0.2, 3), exposure: num(r.lighting?.exposure, 1, 0.5, 1.6), ...(typeof r.lighting?.snow === 'number' ? { snow: num(r.lighting.snow, 0.55, 0, 1) } : {}) },
    audio: { ambience: pick(r.audio?.ambience, AMBIENCES, 'birds') },
    weather: {
      allowed: ['clear', 'overcast', 'fog', 'rain'], default: pick(r.weather?.default, ['clear', 'overcast', 'fog', 'rain'], 'clear'),
      time: pick(r.weather?.time, ['morning', 'afternoon', 'sunset', 'night'], 'afternoon'), precip: pick(r.weather?.precip, ['rain', 'snow', 'dust'], 'rain'),
    },
    modes: arr(r.modes).filter((m) => MODE_LIST.includes(m as string)) as string[],
    paint: arr(r.paint).slice(0, 260).map((p: any) => ({ ...xz(p), r: num(p?.r, 30, 5, 150), key: pick(p?.key, PAL, 'dirt') })),
    groves: arr(r.groves).slice(0, 260).map((p: any) => ({ ...xz(p), r: num(p?.r, 30, 5, 150), ...(p?.clear ? { clear: true } : {}) })),
    spawns: arr(r.spawns).slice(0, 24).filter((s: any) => s && VEHS.includes(s.type)).map((s: any) => ({ team: s.team === 1 ? 1 : 0, type: s.type, ...xz(s), yaw: num(s.yaw, 0, -7, 7) })),
  };
  if (!def.buildings.walls.length) def.buildings.walls = b.buildings.walls;
  if (!def.buildings.roofs.length) def.buildings.roofs = b.buildings.roofs;
  if (!def.modes.length) def.modes = ['conquest'];
  if (['Spring','Summer','Autumn','Winter'].includes(r.season)) def.season = r.season;
  // layers are optional: maps from 0.4 have none, and an empty list is not written back
  const layers = arr(r.layers).slice(0, 24).map((l) => cleanLayer(l, def.objectives.length)).filter((l): l is MapLayer => !!l);
  if (layers.length) def.layers = layers;
  for (const k of PAL) if (typeof r.palette?.[k] === 'number') (def.palette as Record<string, number>)[k] = num(r.palette[k], 0, 0, 0xffffff);
  if (t.ridge) def.terrain.ridge = { amp: num(t.ridge.amp, 10, 0, 60), freq: num(t.ridge.freq, 0.01, 0.002, 0.04) };
  if (t.dunes) def.terrain.dunes = { amp: num(t.dunes.amp, 1, 0, 6), len: num(t.dunes.len, 14, 4, 60) };
  if (t.river) def.terrain.river = { x: num(t.river.x, 0, -LIM * 0.7, LIM * 0.7), a1: num(t.river.a1, 14, 0, 60), f1: num(t.river.f1, 0.02, 0, 0.1), a2: num(t.river.a2, 8, 0, 40), f2: num(t.river.f2, 0.008, 0, 0.1), p2: num(t.river.p2, 1, -7, 7), ...(typeof t.river.ford === 'number' ? { ford: num(t.river.ford, 0, -LIM, LIM) } : {}) };
  if (t.coast) { const z0 = num(t.coast.z0, 200, -LIM, LIM); def.terrain.coast = { z0, z1: num(t.coast.z1, z0 + 60, z0 + 10, LIM + 110) }; }
  if (typeof t.peakLine === 'number') def.terrain.peakLine = num(t.peakLine, 44, 5, 120);
  return def;
}
