import { fbm, vnoise, smoothstep, lerp, clamp, polyDist } from '../core/math';
import type { MapDef, ObjectiveDef, Site } from './MapDef';
export type { ObjectiveDef, Site } from './MapDef';

/**
 * The active battlefield layout. Everything here is derived from one MapDef by setActiveMap();
 * the exported arrays are mutated in place so importers always see the current map.
 */
/** Side lengths a battlefield can have, in metres. 600 is the size every battlefield had before 0.6. */
export const MAP_SIZES = [400, 600, 800, 1000, 1200];
export const DEFAULT_MAP_SIZE = 600;
/** The playable square is ±MAP_HALF; beyond it, out to ±WORLD_HALF, rises a ring of scenery mountains. Set by setActiveMap. */
export let MAP_HALF = 300;
export let WORLD_HALF = 400;
/** A map's side length, snapped to the nearest supported size. */
export function mapSize(def: { size?: number } | null | undefined) {
  const v = def?.size ?? DEFAULT_MAP_SIZE;
  let best = DEFAULT_MAP_SIZE;
  for (const s of MAP_SIZES) if (Math.abs(s - v) < Math.abs(best - v)) best = s;
  return best;
}
/** Scale factor of a map against the 600 m standard (1 for every battlefield made before 0.6). */
export const mapScale = () => (MAP_HALF * 2) / DEFAULT_MAP_SIZE;
export const WATER_Y = 0;

export let MAP: MapDef;
export const HQ = [{ x: -262, z: 0 }, { x: 262, z: 0 }];
export const OBJ_DEFS: ObjectiveDef[] = [];
export const BRIDGE = { on: false, x: 1e6, z: 1e6, half: 17, halfW: 3.6, y: 2.15 };
export const FORD = { x: 1e6, z: 1e6 };
export const ROADS: number[][][] = [];
export const TRENCHES: number[][][] = [];
/** Farmland rectangles: [x0, x1, z0, z1, stripeAxis(0 = stripes along x, 1 = along z)] */
export const FIELDS: number[][] = [];
export const SITES: Site[] = [];

const FAR = 1e6;
export function riverX(z: number) {
  const r = MAP.terrain.river;
  return r ? r.x + r.a1 * Math.sin(z * r.f1) + r.a2 * Math.sin(z * r.f2 + r.p2) : FAR;
}

export const roadDist = (x: number, z: number) => (ROADS.length ? polyDist(ROADS, x, z) : FAR);
export const trenchDist = (x: number, z: number) => (TRENCHES.length ? polyDist(TRENCHES, x, z) : FAR);

export function fieldAt(x: number, z: number) {
  for (let i = 0; i < FIELDS.length; i++) {
    const f = FIELDS[i];
    if (x > f[0] && x < f[1] && z > f[2] && z < f[3]) return i;
  }
  return -1;
}

function base(x: number, z: number) {
  const t = MAP.terrain;
  let h = t.base + fbm(x * t.freq, z * t.freq, 4, t.seed) * t.amp + (vnoise(x * 0.045, z * 0.045, t.seed - 6) - 0.5) * t.detail;
  if (t.ridge) h += Math.abs(fbm(x * t.ridge.freq + 31, z * t.ridge.freq - 12, 3, t.seed + 4) - 0.5) * 2 * t.ridge.amp;
  if (t.dunes) h += Math.sin((x * 0.8 + z * 0.6) / t.dunes.len + fbm(x * 0.01, z * 0.01, 2, t.seed + 9) * 6) * t.dunes.amp;
  return h;
}

/** Free-form sculpt layer: a coarse grid of height offsets laid over the generated terrain. */
export const SCULPT_N = 97;
const SCULPT_STEP = 0.02;
let SCULPT: Float32Array | null = null;
/** The live grid heightFn reads. The editor paints into it directly while a stroke is in progress. */
export function sculptGrid(create = false) { if (!SCULPT && create) SCULPT = new Float32Array(SCULPT_N * SCULPT_N); return SCULPT; }
export function decodeSculpt(s: { n: number; d: string } | undefined): Float32Array | null {
  if (!s || s.n !== SCULPT_N || typeof s.d !== 'string') return null;
  try {
    const bin = atob(s.d), n = SCULPT_N * SCULPT_N;
    if (bin.length !== n * 2) return null;
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) { let v = bin.charCodeAt(i * 2) | (bin.charCodeAt(i * 2 + 1) << 8); if (v & 0x8000) v -= 0x10000; out[i] = v * SCULPT_STEP; }
    return out;
  } catch { return null; }
}
/** Undefined when the grid is flat, so untouched maps carry no extra data. */
export function encodeSculpt(a: Float32Array | null): { n: number; d: string } | undefined {
  if (!a) return undefined;
  let any = false, s = '';
  for (let i = 0; i < a.length; i++) { const v = Math.max(-32000, Math.min(32000, Math.round(a[i] / SCULPT_STEP))); if (v) any = true; s += String.fromCharCode(v & 255, (v >> 8) & 255); }
  return any ? { n: SCULPT_N, d: btoa(s) } : undefined;
}
function sculptAt(x: number, z: number) {
  const g = SCULPT!, n = SCULPT_N, k = (n - 1) / (MAP_HALF * 2);
  let fx = (x + MAP_HALF) * k, fz = (z + MAP_HALF) * k;
  if (fx <= 0 || fz <= 0 || fx >= n - 1 || fz >= n - 1) return 0;
  const i = fx | 0, j = fz | 0;
  fx -= i; fz -= j;
  const o = j * n + i;
  return (g[o] * (1 - fx) + g[o + 1] * fx) * (1 - fz) + (g[o + n] * (1 - fx) + g[o + n + 1] * fx) * fz;
}

function hills(x: number, z: number) {
  const hs = MAP.terrain.hills;
  if (!hs) return 0;
  let h = 0;
  for (const k of hs) { const d2 = (x - k.x) * (x - k.x) + (z - k.z) * (z - k.z); h += k.h * Math.exp(-d2 / (k.r * k.r)); }
  return h;
}

/** 0 on land, 1 in open sea. */
export function seaAt(x: number, z: number) {
  const c = MAP.terrain.coast;
  if (!c) return 0;
  return smoothstep(c.z0, c.z1, z + (fbm(x * 0.012, z * 0.012, 3, MAP.terrain.seed + 17) - 0.5) * 70);
}

export function heightFn(x: number, z: number) {
  const t = MAP.terrain;
  let h = base(x, z) + hills(x, z);
  if (SCULPT) h += sculptAt(x, z);
  const dr = Math.abs(x - riverX(z));
  // river valley
  if (t.river) h = lerp(h, 1.6, smoothstep(78, 18, dr) * 0.9);
  const sea = seaAt(x, z);
  if (sea > 0) h = lerp(h, -4.5, sea);
  // flatten sites
  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i];
    const dx = x - s.x, dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    const outer = s.r + 24;
    // a harbour is only levelled on its landward side: the quay drops straight into the sea towards +z
    if (d2 < outer * outer) h = lerp(h, s.h, smoothstep(outer, s.r * 0.75, Math.sqrt(d2)) * (s.kind === 'harbour' ? smoothstep(29, 17, dz) : 1));
  }
  // trenches
  if (TRENCHES.length && Math.abs(x) < MAP_HALF && Math.abs(z) < MAP_HALF) {
    const td = trenchDist(x, z);
    if (td < 3.4) h -= 1.5 * smoothstep(3.4, 1.7, td);
  }
  // river channel (shallower at the ford)
  if (dr < 13) {
    const fd = Math.hypot(x - FORD.x, z - FORD.z);
    const bed = lerp(-0.35, -1.4, smoothstep(8, 20, fd));
    h = lerp(h, bed, smoothstep(12.5, 5.5, dr));
  }
  if (t.ponds) for (const p of t.ponds) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 14) h = lerp(h, -p.depth, smoothstep(p.r + 14, p.r * 0.55, d));
  }
  // border mountains (none out to sea)
  const e = smoothstep(MAP_HALF + 4, WORLD_HALF - 8, Math.max(Math.abs(x), Math.abs(z)));
  if (e > 0) {
    const foothill = 0.22 + 0.86 * fbm(x * 0.018, z * 0.018, 3, t.seed + 35);
    h += e * e * t.border * foothill * smoothstep(14, 60, dr) * (1 - sea);
  }
  return h;
}

/** Deterministic forest mask in [0,1]; > 0.5 means trees grow here. */
export function forestMask(x: number, z: number) {
  return fbm(x * 0.011 + 40, z * 0.011 - 17, 3, MAP.terrain.seed + 22);
}

export function siteDist(x: number, z: number) {
  let m = 1e9;
  for (const s of SITES) {
    const d = Math.hypot(x - s.x, z - s.z) - s.r;
    if (d < m) m = d;
  }
  return m;
}

const SITE_R: Record<string, number> = { court: 54, farm: 34, radio: 17, village: 46, bridge: 26, depot: 38, outpost: 24, compound: 34, blocks: 50, ruins: 28, plant: 44, harbour: 30, temple: 30, plaza: 54, lodge: 42 };
const fill = <T>(dst: T[], src: T[]) => { dst.length = 0; for (const v of src) dst.push(v); };

/** Make a map definition the active layout. Call before generating terrain. */
/** Which way a side faces: +1 when its headquarters is the western one. */
export const sideSign = (team: number) => (HQ[team].x <= HQ[1 - team].x ? 1 : -1);
/** true while the sides start at each other's headquarters (a map layer can ask for it) */
export let SIDES_SWAPPED = false;

export function setActiveMap(def: MapDef, swapped = false) {
  MAP = def;
  MAP_HALF = mapSize(def) / 2;
  // the scenery ring stays 100 m deep whatever the size
  WORLD_HALF = MAP_HALF + 100;
  SIDES_SWAPPED = swapped;
  SCULPT = decodeSculpt(def.terrain.sculpt);
  const h0 = def.hq[swapped ? 1 : 0], h1 = def.hq[swapped ? 0 : 1];
  HQ[0].x = h0.x; HQ[0].z = h0.z; HQ[1].x = h1.x; HQ[1].z = h1.z;
  fill(OBJ_DEFS, def.objectives.map((o) => ({ ...o })));
  fill(ROADS, def.roads); fill(TRENCHES, def.trenches); fill(FIELDS, def.fields);
  BRIDGE.on = false; BRIDGE.x = BRIDGE.z = FAR; FORD.x = FORD.z = FAR;
  const r = def.terrain.river;
  if (r) {
    if (r.ford !== undefined) { FORD.z = r.ford; FORD.x = riverX(r.ford); }
    const b = OBJ_DEFS.find((o) => o.site === 'bridge');
    if (b) { b.x = riverX(b.z); BRIDGE.on = true; BRIDGE.x = b.x; BRIDGE.z = b.z; }
  }
  SITES.length = 0;
  SITES.push({ x: HQ[0].x, z: HQ[0].z, r: 36, h: 0, kind: 'hq' }, { x: HQ[1].x, z: HQ[1].z, r: 36, h: 0, kind: 'hq' });
  for (const o of OBJ_DEFS) SITES.push({ x: o.x, z: o.z, r: SITE_R[o.site ?? 'outpost'], h: 0, kind: o.site ?? 'outpost' });
  const t = def.terrain;
  SITES.forEach((s, i) => {
    if (s.kind === 'bridge') { s.h = 2.0; return; }
    s.h = clamp(base(s.x, s.z), t.siteMin, t.siteMax) + (i >= 2 ? OBJ_DEFS[i - 2].raise ?? 0 : 0);
  });
}
