import { archiveBasin, meridianBasin, palaceBasin } from './atlas/Basins';
import { amberHeight } from './atlas/AmberTerrain';
import { cairnsHeight } from './atlas/CairnsTerrain';
import { siltHeight } from './atlas/SiltTerrain';
import { glacierHeight } from './atlas/GlacierTerrain';
import { oathstoneHeight } from './atlas/Oathstone';
import { soundingHeight } from './atlas/Sounding';
import { whirlpoolHeight } from './atlas/Whirlpool';
import { lanternHeight } from './atlas/FarLantern';
import { fbm, vnoise, smoothstep, lerp, clamp, polyDist } from '../core/math';
import type { MapDef, ObjectiveDef, Site } from './MapDef';
import { TrenchSurvey, surveyedTrenches } from './MarchTerrain';
import { reachGround } from './maps/titansReach';
import { pilgrimGrade } from './PilgrimGrade';
import { FROSTFALL, frostGrade } from './Frostfall';
export type { ObjectiveDef, Site } from './MapDef';

/**
 * The active battlefield layout. Everything here is derived from one MapDef by setActiveMap();
 * the exported arrays are mutated in place so importers always see the current map.
 */
/** Side lengths a battlefield can have, in metres. 600 is the size every battlefield had before 0.6. */
export const MAP_SIZES = [400, 600, 800, 1000, 1200, 2000];
export const DEFAULT_MAP_SIZE = 600;
const surveyedSizes:Record<string,number>={
  reedlight:500,hollow:700,amber:900,longnight:350,meridian:550,vermilion:650,silt:750,
  understep:700,exchange:650,glacier:1500,ledger:350,loft:220,chainhaven:1500,lanternfleet:1800,
  whirlpool:3000,
};
/** The playable square is ±MAP_HALF; beyond it, out to ±WORLD_HALF, rises a ring of scenery mountains. Set by setActiveMap. */
export let MAP_HALF = 300;
export let WORLD_HALF = 400;
/** A map's side length, snapped to the nearest supported size. */
export function mapSize(def: { size?: number; id?: string } | null | undefined) {
  const v = def?.size ?? DEFAULT_MAP_SIZE;
  // Preserve surveyed extents without changing the editor's snapping rules.
  if (def?.id && surveyedSizes[def.id]===v) return v;
  let best = DEFAULT_MAP_SIZE;
  for (const s of MAP_SIZES) if (Math.abs(s - v) < Math.abs(best - v)) best = s;
  return best;
}
/** Scale factor of a map against the 600 m standard (1 for every battlefield made before 0.6). */
export const mapScale = () => (MAP_HALF * 2) / DEFAULT_MAP_SIZE;
export let WATER_Y = 0;
/** The surface used by movement and by the renderer is driven by simulation time. */
export function updateTide(seconds:number){
  if(MAP.id==='ebbgate') WATER_Y=1.9*(1-Math.cos(seconds*Math.PI/90));
  else if(MAP.id==='ledger'){
    const phase=seconds%150;
    WATER_Y=3.7*smoothstep(70,94,phase)*smoothstep(150,132,phase);
  }
}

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
export let survey: TrenchSurvey | undefined;
export const trenchDist = (x: number, z: number) => survey ? survey.distance(x,z) : (TRENCHES.length ? polyDist(TRENCHES, x, z) : FAR);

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

/** A few broad folds lead out of the basin. Erosion follows narrow saddles
 * across each fold. Keep the settled centre and authored routes gentle. */
function uplands(x: number, z: number, edge: number) {
  const t = MAP.terrain;
  const strength = smoothstep(MAP_HALF * 0.53, MAP_HALF + 60, edge);
  if (!strength || !t.border) return 0;
  const bend = vnoise(x * 0.007, z * 0.007, t.seed + 29) - 0.5;
  const u = x * 0.83 - z * 0.56;
  const v = x * 0.56 + z * 0.83;
  const crest = vnoise(u * 0.011 + bend, v * 0.004, t.seed + 31);
  const cut = Math.abs(2 * vnoise(u * 0.016 + bend, v * 0.025, t.seed + 38) - 1);
  const shelf = smoothstep(0.38, 0.52, crest) * 0.28 + smoothstep(0.57, 0.69, crest) * 0.42;
  return strength * Math.min(15, t.border * 0.15) * (0.49 * crest + shelf - 0.35 * smoothstep(0.29, 0, cut));
}

/** 0 on land, 1 in open sea. */
export function seaAt(x: number, z: number) {
  const c = MAP.terrain.coast;
  if (!c) return 0;
  return smoothstep(c.z0, c.z1, z + (fbm(x * 0.012, z * 0.012, 3, MAP.terrain.seed + 17) - 0.5) * 70);
}

/** Open a pass behind each headquarters. The near terraces drop to reveal
 * the far snow line. Keep the edges crooked and taper back into the hills. */
export function passAt(x: number, z: number) {
  const hq = (x < 0) === (HQ[0].x < HQ[1].x) ? HQ[0] : HQ[1];
  const turn = vnoise(x * 0.012, z * 0.011, MAP.terrain.seed + 37);
  const lateral = z - hq.z + 33 * (turn - 0.5);
  return smoothstep(MAP_HALF * 0.62, MAP_HALF, Math.abs(x)) * smoothstep(185, 29, Math.abs(lateral));
}

export function heightFn(x: number, z: number) {
  if(MAP.id==='sounding')return soundingHeight(x,z);
  if(MAP.id==='whirlpool')return whirlpoolHeight(x,z);
  if(MAP.id==='farlantern')return lanternHeight(x,z);
  const t = MAP.terrain;
  const edge = Math.max(Math.abs(x), Math.abs(z));
  const sea = seaAt(x, z);
  let h = base(x, z) + hills(x, z) + uplands(x, z, edge) * smoothstep(0.4, 0.08, sea);
  if (SCULPT) h += sculptAt(x, z);
  const dr = Math.abs(x - riverX(z));
  // river valley
  if (t.river && dr < 90) {
    // The floodplain spreads into a patchwork of terraces and marshes. The
    // ford, channel and bank under the bridge stay tied to the map anchors.
    const bank = vnoise(x * 0.023, z * 0.017, t.seed + 28);
    const inset = (bank - 0.5) * 18;
    h = lerp(h, 1.6, smoothstep(78 + inset, 18 + inset * 0.4, dr) * 0.9);
    const wash = smoothstep(44, 14, dr) * smoothstep(12, 18, dr);
    h -= wash * smoothstep(0.5, 0.11, bank) * 1.55;
  }
  if (sea > 0) {
    const bluff = smoothstep(0.48, 0.79, vnoise(x * 0.011, z * 0.003, t.seed + 19));
    // Leave the shore and the launch channels at their surveyed depths.
    h = lerp(h, -4.5, sea) + 12 * bluff * smoothstep(0, 0.25, sea) * smoothstep(0.48, 0.35, sea);
  }
  // flatten sites
  for (let i = 0; i < SITES.length; i++) {
    const s = SITES[i];
    const dx = x - s.x, dz = z - s.z;
    const d2 = dx * dx + dz * dz;
    const outer = s.r + 24;
    // a harbour is only levelled on its landward side: the quay drops straight into the sea towards +z
    if (d2 < outer * outer) h = lerp(h, s.h, smoothstep(outer, s.r * 0.75, Math.sqrt(d2)) * (s.kind === 'harbour' ? smoothstep(29, 17, dz) : 1));
  }
  // Below Sunspire's sea wall the paved quay drops straight into the bay.
  // Keep the rolling coastline on either side of the harbour.
  if (MAP.id==='sunspire' && z>37.5)
    h=lerp(h,-4.5,smoothstep(37.5,40,z)*smoothstep(114,88,Math.abs(x)));
  // Keep the pedestrian square, range and proving ground on a common
  // foundation. The east apron meets the timber deck at the river.
  if (MAP.id==='warcamp') {
    const d=Math.max((x-90)/7.5,(-x-90)/24,(Math.abs(z)-50)/24);
    h=lerp(4,h,smoothstep(0,1,d));
    // The incline beneath the royal stair and the upper bailey must remain
    // part of the actual heightfield for fast travel, foot IK and camera rays.
    const stair=clamp((-z-10)/7.5,0,1);
    const plateau=smoothstep(10,7.5,Math.abs(x))*smoothstep(-42.5,-35,z);
    h+=3.75*stair*plateau;
  }
  if (MAP.id === 'titans-reach') h = reachGround(x, z, h);
  if (MAP.id === 'kingsfall') h = pilgrimGrade(x,z,h,roadDist);
  if (MAP === FROSTFALL) h = frostGrade(x,z);
  // trenches
  if (survey) h = survey.ground(x,z,h);
  else if (TRENCHES.length && Math.abs(x) < MAP_HALF && Math.abs(z) < MAP_HALF) {
    const td = trenchDist(x, z);
    if (td < 3.4) h -= 1.5 * smoothstep(3.4, 1.7, td);
  }
  // river channel (shallower at the ford)
  if (dr < 16) {
    const fd = Math.hypot(x - FORD.x, z - FORD.z);
    // Spring runoff widens the channel without removing the marked ford.
    const flood=MAP.season==='Spring'?smoothstep(12,32,Math.min(fd,Math.abs(z-BRIDGE.z))):0;
    // Leave the ford, bridge supports and walkable banks at their original heights.
    const channel = smoothstep(5.4,1.2,dr)*smoothstep(16,36,Math.min(fd,Math.abs(z-BRIDGE.z)));
    const bed = lerp(-0.35, -1.4, smoothstep(8, 20, fd))-.23*flood
      - channel*(2.2+1.25*vnoise(x*.031,z*.047,t.seed+68));
    const shore = vnoise(x * 0.032, z * 0.061, t.seed + 57) - 0.4;
    const widen = smoothstep(12, 28, Math.min(fd,Math.abs(z-BRIDGE.z))) * shore;
    h = lerp(h, bed, smoothstep(12.5 + 5*widen+1.2*flood, 5.5 + 1.7*widen+flood, dr));
  }
  if (t.ponds) for (const p of t.ponds) {
    const d = Math.hypot(x - p.x, z - p.z);
    if (d < p.r + 18) {
      const delta = (vnoise(x * 0.047, z * 0.047, t.seed + 43) - 0.5) * Math.min(8, p.r * 0.33);
      h = lerp(h, -p.depth, smoothstep(p.r + 14, p.r * 0.55, d + delta));
    }
  }
  // The fort's western entrance runs in from the pier below the local
  // plateau. Its ceiling and the walkable battlement are static world solids.
  if(MAP.pearlSound && x>-45 && x<-8 && Math.abs(z-220)<6){
    const mouth=smoothstep(-45,-40,x)*smoothstep(-8,-17.5,x)*smoothstep(6,2.5,Math.abs(z-220));
    h=lerp(h,1.22,mouth);
  }
  // The same ice surface drives the mesh, collision, navigation and map.
  // Leave salt water and the shipping lanes open.
  if(MAP.season==='Winter'&&!t.coast&&(t.river||t.ponds)&&h<.14)h=.14;
  // border mountains (none out to sea)
  const e = edge - MAP_HALF;
  if (e > 0) {
    const mass = fbm(x * 0.009, z * 0.009, 3, t.seed + 35);
    const fault = vnoise(x * 0.031, z * 0.034, t.seed + 44) - 0.5;
    const shelf = e + (mass - 0.5) * 66 + fault * 10;
    const escarpment = 0.36 * smoothstep(0, 93, e) + 0.48 * smoothstep(37, 49, shelf) + 0.16 * smoothstep(68, 86, shelf);
    const relief = (0.32 + mass * 0.73 + fault * 0.15) * escarpment * (1 - passAt(x,z) * .89);
    h += t.border * relief * smoothstep(12, 52, dr) * (1 - sea);
    // Break the upstream valley at a rock sill under the waterfall.
    if (t.river && t.border > 0 && z < -MAP_HALF-56 && dr < 53) {
      const apron = smoothstep(53, 15, dr) * smoothstep(56, 65, e);
      h = lerp(h, cascadeHeight() - 1.5 + 8*fault + 13*smoothstep(5,21,dr), apron);
    }
  }
  if(MAP.id==='meridian'){
    const radius=Math.hypot(x,z);
    const rise=Math.hypot(x+24,z+105);
    const hill=12*smoothstep(77,46,rise)+12*smoothstep(44,22,rise)+7*smoothstep(29,13,rise);
    h=lerp(h,9+hill,smoothstep(117,74,radius));
    h=lerp(h,9+hill,smoothstep(77,45,rise));
    // Recess the archive floor below the gardens, leaving approaches at both ends.
    h=lerp(h,9-7*smoothstep(43,21,Math.abs(x-157)),smoothstep(24,10,Math.abs(z+50))*smoothstep(58,42,Math.abs(x-157)));
    return meridianBasin(x,z,lerp(h,12,smoothstep(55,38,radius)));
  }
  if(MAP.id==='ledger'){
    const stairs=1+Math.max(0,Math.min(14,(-x-41)*.32));
    const pool=smoothstep(-43,-32,x)*smoothstep(39,26,x)*smoothstep(16,10,Math.abs(z));
    const landing=1+13*smoothstep(35,63,x);
    return archiveBasin(x,z,lerp(h,Math.max(stairs,landing)-2.25*pool,smoothstep(48,24,Math.abs(z))*smoothstep(134,100,Math.abs(x))));
  }
  if(MAP.id==='ebbgate'){
    const dock=smoothstep(13,7,Math.abs(Math.abs(z)-46))*smoothstep(303,264,Math.abs(x));
    const heights=smoothstep(66,150,-z)*(23+14*Math.cos(x*.026)+15*smoothstep(148,177,-z));
    const crossing=smoothstep(11,7,Math.abs(z))*smoothstep(35,21,Math.abs(x));
    return palaceBasin(x,z,h+heights-3.6*dock-2.35*crossing);
  }
  if(MAP.id==='oathstone')return oathstoneHeight(x,z,h);
  // Furnace pits sit below the gratings, after the automatic site flattening.
  if(MAP.id==='exchange')return h-6.43*smoothstep(6.1,4.3,Math.abs(Math.abs(x)-17))*smoothstep(10.4,8.3,Math.abs(z-21));
  if(MAP.id==='amber')return amberHeight(x,z,h);
  if(MAP.id==='cairns')return cairnsHeight(x,z,h);
  if(MAP.id==='silt')return siltHeight(x,z,h);
  if(MAP.id==='glacier')return glacierHeight(x,z,h);
  return h;
}

export function cascadeHeight() {
  return clamp(MAP.terrain.border * (MAP.vegetation.treeA === 'jungle' ? .89 : .62), 18, 44);
}

/** Deterministic forest mask in [0,1]; > 0.5 means trees grow here. */
export function forestMask(x: number, z: number) {
  return fbm(x * 0.011 + 40, z * 0.011 - 17, 3, MAP.terrain.seed + 22);
}

export function siteDist(x: number, z: number) {
  let m = MAP.id==='warcamp' ? Math.max(Math.abs(x)-83,z-36,-z-48) : 1e9;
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
  WATER_Y = 0;
  survey = surveyedTrenches(def.id) ? new TrenchSurvey(def) : undefined;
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
