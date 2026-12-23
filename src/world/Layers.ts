import { mechMode, MODE_IDS, type GameMode, type TimeOfDay, type Weather } from '../config';
import type { MapDef } from './MapDef';
import { mapSize } from './Layout';
import type { Scenario } from '../sim/Scenario';
import { FACTIONS, factionPair } from '../sim/Factions';
import { BATTLEGROUP_IDS, type BattlegroupId } from '../sim/Battlegroups';

/**
 * A layer is one way to fight on a map: which capture points are in play and who holds them at the start, which way
 * round the sides are, how many tickets and vehicles there are, which battlegroups suit it, the light and weather, the
 * modes it supports and whether optional events run. Layers sit on top of the terrain: the same ground, a different battle.
 * Every field is optional; whatever is left out comes from the battle settings, exactly as before layers existed.
 */
export interface MapLayer {
  id: string;
  name: string;
  desc: string;
  /** objectives in play, as indices into the map's objective list; omitted = all of them */
  objectives?: number[];
  /** owner of each objective at the start (-1 nobody, 0 west, 1 east), same length as `objectives` */
  owners?: number[];
  /** take capture points in this order (Advance and Secure, Invasion, Frontlines); omitted = west to east */
  order?: number[];
  /** each side starts at the other's headquarters */
  swap?: boolean;
  /** multiplies the starting tickets */
  tickets?: number;
  /** vehicle allocation: none, light (no armour), standard, heavy (more armour) */
  vehicles?: 'none' | 'light' | 'standard' | 'heavy';
  /** suggested battlegroups, west and east */
  battlegroups?: [BattlegroupId, BattlegroupId];
  /** the battlegroups this layer is meant for; empty = any */
  compatible?: BattlegroupId[];
  weather?: Weather;
  time?: TimeOfDay;
  /** modes the layer works with; omitted = every mode the map supports */
  modes?: GameMode[];
  events?: boolean;
}

const WEST = (m: MapDef) => m.hq[0] ?? { x: -mapSize(m) / 2 + 38, z: 0 };
const EAST = (m: MapDef) => m.hq[1] ?? { x: mapSize(m) / 2 - 38, z: 0 };
const dist = (a: { x: number; z: number }, b: { x: number; z: number }) => Math.hypot(a.x - b.x, a.z - b.z);
/** objective indices from west to east, by how much closer they are to the west headquarters */
function westToEast(m: MapDef) { const w = WEST(m), e = EAST(m); return m.objectives.map((_, i) => i).sort((a, b) => (dist(m.objectives[a], w) - dist(m.objectives[a], e)) - (dist(m.objectives[b], w) - dist(m.objectives[b], e))); }
function centreFirst(m: MapDef) { return m.objectives.map((_, i) => i).sort((a, b) => Math.hypot(m.objectives[a].x, m.objectives[a].z) - Math.hypot(m.objectives[b].x, m.objectives[b].z)); }
const pickTime = (m: MapDef, want: TimeOfDay): TimeOfDay => want;
const pickWeather = (m: MapDef, want: Weather[]): Weather | undefined => want.find((w) => m.weather.allowed.includes(w));

/**
 * The six standard layers, worked out from each map's own layout so that every battlefield (custom ones included) has
 * them. Maps can add their own on top in the editor.
 */
export function standardLayers(m: MapDef): MapLayer[] {
  const n = m.objectives.length, we = westToEast(m), mid = centreFirst(m);
  const L: MapLayer[] = [{ id: 'standard', name: 'Standard', desc: 'Every objective, the battle settings as chosen.' }];
  if (n >= 3) {
    const three = mid.slice(0, 3).sort((a, b) => we.indexOf(a) - we.indexOf(b));
    L.push({ id: 'centre', name: 'Central Clash', desc: 'Only the three objectives nearest the middle, all neutral. Light vehicles, a short, sharp fight.', objectives: three, owners: three.map(() => -1), tickets: 0.75, vehicles: 'light', battlegroups: ['light', 'recon'], compatible: ['light', 'recon', 'airmobile', 'combined'], modes: ['conquest', 'aas', 'frontlines', 'convoy', 'survival', 'sandbox'] });
    const own = we.map((_, k) => (k < Math.floor(n / 2) ? 0 : k >= n - Math.floor(n / 2) ? 1 : -1));
    L.push({ id: 'armour', name: 'Armoured Push', desc: 'Each side starts holding its half of the map. Heavy vehicles and deep reserves.', objectives: we, owners: own, order: we, tickets: 1.25, vehicles: 'heavy', battlegroups: ['armored', 'mechanized'], compatible: ['armored', 'mechanized', 'combined'], modes: ['conquest', 'aas', 'frontlines', 'sandbox'] });
    L.push({ id: 'dawn', name: 'Dawn Patrol', desc: 'Morning mist over every objective, nobody holds anything yet. Scouts against light infantry.', objectives: we, owners: we.map(() => -1), weather: pickWeather(m, ['fog', 'overcast', 'clear']), time: pickTime(m, 'morning'), vehicles: 'light', battlegroups: ['recon', 'light'], compatible: ['recon', 'light', 'airmobile', 'combined'] });
    const hold = we.map((_, k) => (k === 0 ? 0 : 1));
    L.push({ id: 'night', name: 'Night Assault', desc: 'East holds everything but the first objective. West attacks in the dark, one sector at a time.', objectives: we, owners: hold, order: we, time: pickTime(m, 'night'), tickets: 1.1, battlegroups: ['airmobile', 'combined'], modes: ['conquest', 'aas', 'invasion', 'siege', 'frontlines', 'sandbox'] });
    L.push({ id: 'supply', name: 'Supply Lines', desc: 'Every objective, sides swapped, no battle events. Logistics decides it: outposts and trucks matter more than armour.', objectives: we, swap: true, events: false, vehicles: 'standard', battlegroups: ['logistics', 'logistics'], compatible: ['logistics', 'combined', 'mechanized'] });
  } else {
    // tiny custom maps: variations of time, sides and vehicles only
    L.push({ id: 'swap', name: 'Sides Swapped', desc: 'Each side starts at the other headquarters.', swap: true });
    L.push({ id: 'light', name: 'Light Forces', desc: 'No armour, more tickets.', vehicles: 'light', tickets: 1.2, battlegroups: ['light', 'light'] });
    L.push({ id: 'dawn', name: 'Dawn', desc: 'Morning light.', time: 'morning', weather: pickWeather(m, ['fog', 'overcast', 'clear']) });
    L.push({ id: 'night', name: 'Night', desc: 'Fought in the dark.', time: 'night' });
    L.push({ id: 'heavy', name: 'Heavy Armour', desc: 'More armour, deeper reserves.', vehicles: 'heavy', tickets: 1.25, battlegroups: ['armored', 'armored'] });
  }
  return L;
}

/** Standard layers plus the map's own, with the map's own winning where an id is used twice. */
export function layersFor(m: MapDef): MapLayer[] {
  const out = standardLayers(m);
  // Preserve fixed arena layouts and the escort route on Titan's Reach.
  if (m.id === 'titans-reach' || m.modes.some(mechMode) || m.skyfall) return out.slice(0, 1);
  for (const l of m.layers ?? []) { const i = out.findIndex((q) => q.id === l.id); if (i >= 0) out[i] = l; else out.push(l); }
  return out;
}
export function layerFits(l: MapLayer, mode: GameMode) { return !l.modes || l.modes.length === 0 || l.modes.includes(mode); }
/** The layer a battle uses: by id, 'random' for a seeded pick among those that suit the mode, '' or unknown for Standard. */
export function pickLayer(m: MapDef, id: string | undefined, mode: GameMode, rnd = Math.random): MapLayer {
  const all = layersFor(m);
  if (id === 'random') { const ok = all.filter((l) => layerFits(l, mode)); return ok[Math.floor(rnd() * ok.length)] ?? all[0]; }
  return all.find((l) => l.id === id && layerFits(l, mode)) ?? all[0];
}

/** Vehicle bays a layer keeps or changes: light drops armour, heavy upgrades light transports, none empties them. */
export function layerSpawns<T extends { type: string }>(spawns: T[], l: MapLayer): T[] {
  if (!l.vehicles || l.vehicles === 'standard') return spawns;
  if (l.vehicles === 'none') return [];
  if (l.vehicles === 'light') return spawns.flatMap((s) => (s.type === 'tank' ? [{ ...s, type: 'rover' }] : s.type === 'apc' ? [{ ...s, type: 'rover' }] : [s]));
  let up = 0;
  return spawns.map((s) => (s.type === 'rover' && up++ % 2 === 0 ? { ...s, type: 'apc' } : s.type === 'atv' ? { ...s, type: 'tank' } : s));
}

const WEATHERS: Weather[] = ['clear', 'overcast', 'fog', 'rain'];
const TIMES: TimeOfDay[] = ['morning', 'afternoon', 'sunset', 'night'];

/**
 * Check and clean a layer from a saved or imported map. Unknown fields are dropped, numbers are clamped and objective
 * indices that do not exist are removed. Returns null when nothing usable is left.
 */
export function cleanLayer(raw: unknown, objectiveCount: number): MapLayer | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  const str = (v: unknown, n: number) => (typeof v === 'string' ? v.replace(/[<>&"]/g, '').trim().slice(0, n) : '');
  const id = str(r.id, 24).replace(/[^a-z0-9_-]/gi, '').toLowerCase();
  if (!id) return null;
  const l: MapLayer = { id, name: str(r.name, 32) || id, desc: str(r.desc, 160) };
  const idx = (v: unknown) => (Array.isArray(v) ? v.filter((x) => Number.isInteger(x) && x >= 0 && x < objectiveCount) as number[] : undefined);
  const objs = idx(r.objectives);
  if (objs) l.objectives = [...new Set(objs)];
  if (Array.isArray(r.owners) && l.objectives) l.owners = l.objectives.map((_, i) => { const o = (r.owners as unknown[])[i]; return o === 0 || o === 1 ? o : -1; });
  const order = idx(r.order);
  if (order && order.length) l.order = [...new Set(order)];
  if (r.swap === true) l.swap = true;
  if (typeof r.tickets === 'number' && isFinite(r.tickets)) l.tickets = Math.max(0.25, Math.min(3, r.tickets));
  if (r.vehicles === 'none' || r.vehicles === 'light' || r.vehicles === 'standard' || r.vehicles === 'heavy') l.vehicles = r.vehicles;
  if (Array.isArray(r.battlegroups) && r.battlegroups.length === 2 && r.battlegroups.every((b) => BATTLEGROUP_IDS.includes(b as BattlegroupId))) l.battlegroups = r.battlegroups as [BattlegroupId, BattlegroupId];
  if (Array.isArray(r.compatible)) l.compatible = r.compatible.filter((b) => BATTLEGROUP_IDS.includes(b as BattlegroupId)) as BattlegroupId[];
  if (WEATHERS.includes(r.weather as Weather)) l.weather = r.weather as Weather;
  if (TIMES.includes(r.time as TimeOfDay)) l.time = r.time as TimeOfDay;
  if (Array.isArray(r.modes)) { const ms = r.modes.filter((x) => MODE_IDS.includes(x as GameMode)) as GameMode[]; if (ms.length) l.modes = ms; }
  if (typeof r.events === 'boolean') l.events = r.events;
  return l;
}

/** Only show the flags visible before deployment. Keep random routes and hidden caches secret. */
export function previewLayout(m: MapDef, l: MapLayer, mode: GameMode, playerTeam: number): MapLayer {
  if (['mechclash', 'tdm', 'convoy', 'territory', 'caches', 'raas'].includes(mode))
    return { ...l, objectives: [], owners: [], order: undefined };
  if (['koth', 'skirmish', 'survival', 'skyfall'].includes(mode)) {
    const side = l.swap ? 1 - playerTeam : playerTeam;
    return { ...l, objectives: [m.koth], owners: [mode === 'survival' ? side : -1], order: undefined };
  }
  const all = m.objectives.map((_, i) => i);
  const west = WEST(m), east = EAST(m), start = l.swap ? east : west;
  const chain = all.slice().sort((a,b) => dist(m.objectives[a], start) - dist(m.objectives[b], start));
  let objectives = l.objectives ?? all;
  if (mode === 'crowns') {
    const last = chain.slice(-3), keep = last.filter(i => objectives.includes(i));
    objectives = keep.length ? keep : last;
  }
  if (['siege', 'invasion', 'crowns'].includes(mode))
    return { ...l, objectives, owners: objectives.map(() => l.swap ? 0 : 1) };
  if (l.owners && l.objectives) return l;
  if (mode === 'breakthrough') {
    return {...l, objectives, owners:objectives.map(i=>i===chain[0] ? -1 : 1)};
  }
  if (mode === 'frontlines' || mode === 'duel') {
    const half = Math.floor(chain.length / 2);
    const owners = objectives.map(i => {
      const k = chain.indexOf(i);
      if (k < half) return l.swap ? 1 : 0;
      if (k >= chain.length - half) return l.swap ? 0 : 1;
      return -1;
    });
    return { ...l, objectives, owners };
  }
  if ((mode === 'conquest' || mode === 'aas') && all.length >= 3) {
    const nearest = (p: typeof west) => all.reduce((a,b) => dist(m.objectives[b], p) < dist(m.objectives[a], p) ? b : a);
    const a = nearest(west), b = nearest(east);
    return { ...l, objectives, owners: objectives.map(i => i === a ? 0 : i === b ? 1 : -1) };
  }
  return l;
}

/** A small picture of a layer for the selector: the map with its objectives coloured by starting owner and the HQs. */
export function layerPreview(base: CanvasImageSource | null, m: MapDef, l: MapLayer, size = 160): string {
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const S = mapSize(m), ctx = cv.getContext('2d')!, k = size / S, X = (x: number) => (x + S / 2) * k, Y = (z: number) => (z + S / 2) * k;
  if (base) ctx.drawImage(base, 0, 0, size, size); else { ctx.fillStyle = '#29321f'; ctx.fillRect(0, 0, size, size); }
  ctx.fillStyle = 'rgba(8,11,13,0.35)'; ctx.fillRect(0, 0, size, size);
  const col = ['#5aa9e6', '#e8894a'], hq = l.swap ? [EAST(m), WEST(m)] : [WEST(m), EAST(m)];
  for (let t = 0; t < 2; t++) { ctx.fillStyle = col[t]; ctx.fillRect(X(hq[t].x) - 6, Y(hq[t].z) - 4, 12, 8); }
  const objs = l.objectives ?? m.objectives.map((_, i) => i);
  if (l.order && l.order.length > 1) {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.setLineDash([3, 3]); ctx.beginPath();
    l.order.filter((i) => objs.includes(i)).forEach((i, j) => { const o = m.objectives[i]; if (j) ctx.lineTo(X(o.x), Y(o.z)); else ctx.moveTo(X(o.x), Y(o.z)); });
    ctx.stroke(); ctx.setLineDash([]);
  }
  objs.forEach((i, j) => {
    const o = m.objectives[i], own = l.owners?.[j] ?? -1;
    if (!o) return;
    ctx.beginPath(); ctx.arc(X(o.x), Y(o.z), 6, 0, 6.283);
    ctx.fillStyle = own < 0 ? '#d8dcdf' : col[l.swap ? 1 - own : own]; ctx.fill();
    ctx.fillStyle = '#0a0e12'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.id, X(o.x), Y(o.z) + 0.5);
  });
  return cv.toDataURL();
}

/**
 * Picture of a scenario: the battlefield with each side's headquarters in its faction colour, objectives coloured by
 * who holds them at the start, and rings on the ones its goals name (solid for the player's side, dashed if optional,
 * red for the enemy's). A star marks the player's headquarters.
 */
export function scenarioPreview(base: CanvasImageSource | null, m: MapDef, sc: Scenario, size = 160): string {
  const l = previewLayout(m, pickLayer(m, sc.layer, sc.mode), sc.mode, sc.playerTeam);
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const S = mapSize(m), ctx = cv.getContext('2d')!, k = size / S, X = (x: number) => (x + S / 2) * k, Y = (z: number) => (z + S / 2) * k;
  if (base) ctx.drawImage(base, 0, 0, size, size); else { ctx.fillStyle = '#29321f'; ctx.fillRect(0, 0, size, size); }
  ctx.fillStyle = 'rgba(8,11,13,0.4)'; ctx.fillRect(0, 0, size, size);
  const f = factionPair(sc.factions), col = [FACTIONS[f[0]].css, FACTIONS[f[1]].css], hq = l.swap ? [EAST(m), WEST(m)] : [WEST(m), EAST(m)];
  for (let t = 0; t < 2; t++) {
    ctx.fillStyle = col[t]; ctx.fillRect(X(hq[t].x) - 6, Y(hq[t].z) - 4, 12, 8);
    if (t === sc.playerTeam) { ctx.fillStyle = '#f2b33d'; ctx.font = 'bold 11px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('★', X(hq[t].x), Y(hq[t].z) - 11); }
  }
  const keep = l.objectives ?? m.objectives.map((_, i) => i);
  keep.forEach((i, j) => {
    const o = m.objectives[i];
    if (!o) return;
    const side = l.owners?.[j] ?? -1;
    const own = sc.owners?.[o.id] ?? (l.swap && side >= 0 ? 1 - side : side);
    const x = X(o.x), y = Y(o.z);
    for (const g of sc.goals.filter((q) => q.obj === o.id)) {
      ctx.lineWidth = 2; ctx.strokeStyle = g.team === sc.playerTeam ? '#f2b33d' : '#e0574a';
      if (g.optional) ctx.setLineDash([2, 2]);
      ctx.beginPath(); ctx.arc(x, y, g.team === sc.playerTeam ? 10 : 12.5, 0, 6.283); ctx.stroke(); ctx.setLineDash([]);
    }
    ctx.beginPath(); ctx.arc(x, y, 6, 0, 6.283);
    ctx.fillStyle = own === 0 || own === 1 ? col[own] : '#d8dcdf'; ctx.fill();
    ctx.fillStyle = '#0a0e12'; ctx.font = 'bold 8px sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(o.id, x, y + 0.5);
  });
  return cv.toDataURL();
}
