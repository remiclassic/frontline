import type { MapDef } from './MapDef';
import type { Terrain } from './Terrain';
import type { NavGrid } from './NavGrid';
import { MAP_HALF } from './Layout';

/** `marks` pin a message to a place on the map so the editor can show it and jump to it. */
export interface Validation { errors: string[]; warnings: string[]; marks?: { x: number; z: number; level: 'error' | 'warning'; msg: string }[]; }

/** Rough radius each asset occupies on the ground, in metres (0 = nothing to collide with). */
export const FOOT: Record<string, number> = { bastion:4.4, gatehouse:4.8, rampart:3, drawbridge:3.7, aidpost:3.5, depotcrate:1.25, house: 5, ruin: 5, tower: 3, checkpoint: 5, tent: 3.5, container: 4, barrier: 2, crates: 2.2, barrels: 1.6, wreck: 3.5, rocks: 3, 'v:rover': 3.5, 'v:atv': 2.5, 'v:medic': 4, 'v:truck': 5, 'v:apc': 5, 'v:tank': 5.5, 'v:heli': 8, 'v:boat': 5 };

/**
 * Why an asset should not go at (x, z): water, slope or something already standing there. Empty string when the spot is fine.
 * `ignore` is the index of the prop or spawn being checked, so it does not collide with itself.
 */
export function placementIssue(def: MapDef, asset: string, x: number, z: number, height: (x: number, z: number) => number, ignore: { kind: 'prop' | 'spawn'; i: number } | null = null): string {
  const r = FOOT[asset] ?? 0;
  if (!r) return '';
  const h = height(x, z);
  if (asset === 'v:boat') return h > -0.8 ? 'A boat needs open water at least a metre deep.' : '';
  if (h < 0.35) return 'That spot is under water.';
  let steep = 0;
  for (let k = 0; k < 4; k++) steep = Math.max(steep, Math.abs(height(x + (k === 0 ? r : k === 1 ? -r : 0), z + (k === 2 ? r : k === 3 ? -r : 0)) - h) / r);
  if (steep > (asset.startsWith('v:') ? 0.4 : 0.55)) return 'The ground is too steep here.';
  for (let i = 0; i < def.props.length; i++) {
    const p = def.props[i], pr = FOOT[p.k] ?? 0;
    if (!pr || p.x2 !== undefined || (ignore?.kind === 'prop' && ignore.i === i)) continue;
    // A bridge deck meets the shallow face of the gate, inside its circular placement radius.
    if ((p.k==='gatehouse' && asset==='drawbridge' || p.k==='drawbridge' && asset==='gatehouse') &&
        Math.abs((p.x-x)*Math.sin(p.yaw??0)+(p.z-z)*Math.cos(p.yaw??0))>=4.95) continue;
    if (Math.hypot(p.x - x, p.z - z) < (r + pr) * 0.8) return `Overlaps the ${p.k} already here.`;
  }
  const sp = def.spawns ?? [];
  for (let i = 0; i < sp.length; i++) {
    if (ignore?.kind === 'spawn' && ignore.i === i) continue;
    if (Math.hypot(sp[i].x - x, sp[i].z - z) < (r + (FOOT['v:' + sp[i].type] ?? 4)) * 0.8) return `Overlaps the ${sp[i].type} spawn already here.`;
  }
  return '';
}

/** Checks a map definition against its generated terrain and navigation. Used by the editor and the test suite. */
export function validateMap(def: MapDef, terrain: Terrain, nav: NavGrid): Validation {
  const errors: string[] = [], warnings: string[] = [];
  const lim = MAP_HALF - 10;
  if (def.hq.length !== 2) errors.push('A map needs exactly two headquarters.');
  else {
    if (def.hq[0].x >= def.hq[1].x - 200) errors.push('Headquarters must be at least 200 m apart, with the first on the west side.');
    def.hq.forEach((h, i) => {
      if (Math.abs(h.x) > lim - 28 || Math.abs(h.z) > lim - 36) errors.push(`Headquarters ${i + 1} is too close to the map edge.`);
      if (terrain.heightAt(h.x, h.z) < 0.5) errors.push(`Headquarters ${i + 1} is under water.`);
    });
  }
  if (def.objectives.length < 1) errors.push('Place at least one capture point.');
  if (def.objectives.length > 7) errors.push('A map supports at most seven capture points.');
  const ids = new Set<string>();
  def.objectives.forEach((o) => {
    if (ids.has(o.id)) errors.push(`Capture point ${o.id} is used twice.`);
    ids.add(o.id);
    if (Math.abs(o.x) > lim || Math.abs(o.z) > lim) errors.push(`Capture point ${o.id} is outside the playable area.`);
    else if (o.site !== 'bridge' && terrain.heightAt(o.x, o.z) < 0.5) errors.push(`Capture point ${o.id} is under water.`);
    for (const h of def.hq) if (Math.hypot(o.x - h.x, o.z - h.z) < 70) errors.push(`Capture point ${o.id} is inside a headquarters.`);
    for (const p of def.objectives) if (p !== o && p.id < o.id && Math.hypot(o.x - p.x, o.z - p.z) < 55) warnings.push(`Capture points ${p.id} and ${o.id} are very close together.`);
    if (o.site === 'bridge' && !def.terrain.river) errors.push(`Capture point ${o.id} is a bridge but the map has no river.`);
  });
  if (def.objectives.filter((o) => o.site === 'bridge').length > 1) errors.push('Only one bridge site is supported.');
  if (def.koth >= def.objectives.length) warnings.push('King of the Hill objective index is out of range; the last capture point is used.');
  if (!errors.length && def.hq.length === 2) {
    for (const [i, h] of def.hq.entries()) for (const o of def.objectives) for (const veh of [false, true]) {
      const p = nav.findPath(h.x, h.z, o.x, o.z, veh);
      const end = Math.hypot(p[p.length - 2] - o.x, p[p.length - 1] - o.z);
      let len = 0, x = h.x, z = h.z;
      for (let k = 0; k < p.length; k += 2) { len += Math.hypot(p[k] - x, p[k + 1] - z); x = p[k]; z = p[k + 1]; }
      const direct = Math.hypot(o.x - h.x, o.z - h.z);
      if (end > (veh ? 30 : 12) || (p.length <= 2 && direct > 80 && len > direct * 1.01 === false && nav.isBlocked(o.x, o.z))) (veh ? warnings : errors).push(`${veh ? 'Vehicles' : 'Infantry'} from headquarters ${i + 1} cannot reach capture point ${o.id}.`);
    }
  }
  // vehicle spawns need level, dry, open ground with room to drive away
  const marks: NonNullable<Validation['marks']> = [];
  const at = (x: number, z: number) => `(${Math.round(x)}, ${Math.round(z)})`;
  const H = (x: number, z: number) => terrain.heightAt(x, z);
  (def.spawns ?? []).forEach((s, i) => {
    const name = `${s.type[0].toUpperCase()}${s.type.slice(1)} spawn for team ${s.team + 1} at ${at(s.x, s.z)}`;
    const issue = placementIssue(def, 'v:' + s.type, s.x, s.z, H, { kind: 'spawn', i });
    let msg = issue ? `${name}: ${issue}` : '';
    if (!msg && s.type !== 'boat') {
      const r = (FOOT['v:' + s.type] ?? 4) + 1.5;
      let hit = 0;
      for (let k = 0; k < 12; k++) { const a = (k / 12) * Math.PI * 2; if (nav.isBlocked(s.x + Math.cos(a) * r, s.z + Math.sin(a) * r)) hit++; }
      if (nav.isBlocked(s.x, s.z) || hit >= 4) msg = `${name} is boxed in: clear about ${Math.round(r)} m around it.`;
    }
    if (msg) { warnings.push(msg); marks.push({ x: s.x, z: s.z, level: 'warning', msg }); }
  });
  // buildings and large props standing in water, on cliffs or inside each other
  def.props.forEach((p, i) => {
    if (p.x2 !== undefined || !FOOT[p.k]) return;
    const issue = placementIssue(def, p.k, p.x, p.z, H, { kind: 'prop', i });
    // an overlap is reported once, by the later of the two
    if (!issue || (issue.startsWith('Overlaps') && def.props.findIndex((q, j) => j > i && q.x2 === undefined && FOOT[q.k] && Math.hypot(q.x - p.x, q.z - p.z) < (FOOT[q.k] + FOOT[p.k]) * 0.8) >= 0)) return;
    const msg = `${p.k[0].toUpperCase()}${p.k.slice(1)} at ${at(p.x, p.z)}: ${issue}`;
    if (marks.length < 40) { warnings.push(msg); marks.push({ x: p.x, z: p.z, level: 'warning', msg }); }
  });
  if (!def.roads.length) warnings.push('The map has no roads; vehicles will drive cross-country.');
  if (!def.vehicles.length) warnings.push('No vehicles are available on this map.');
  return { errors, warnings, marks };
}
