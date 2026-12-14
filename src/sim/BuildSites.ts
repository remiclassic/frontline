import type { StructDef } from '../config';
import { resolveCircleBox, type Collider, type OrientedBox } from '../world/Colliders';
import { MAP_HALF, WATER_Y } from '../world/Layout';
import type { Match } from './Match';

/** Metres, measured from the camp centre except for truck range (from the builder). */
export const CAMP = { reach: 7.5, truck: 25, delivery: 30, hq: 90, spacing: 80, enemy: 35 };

// The sandbags extend to -3.4 and the tent to +5.2 in local Z.
export const CAMP_GROUNDS = { hx: 4.2, hz: 4.3, h: 4, offset: 0.9 };
const nearby: Collider[] = [];
const point = { x: 0, z: 0 };

function touchesCircle(a: OrientedBox, x: number, z: number, r: number) {
  point.x = x; point.z = z;
  return resolveCircleBox(point, r, a);
}

/** Separating axes of both boxes. Thin walls can meet end to end without overlapping. */
function overlaps(a: OrientedBox, b: OrientedBox) {
  const x = b.x - a.x, z = b.z - a.z;
  const c = Math.abs(a.c * b.c + a.s * b.s), s = Math.abs(a.c * b.s - a.s * b.c);
  return Math.abs(x * a.c - z * a.s) < a.hx + c * b.hx + s * b.hz &&
         Math.abs(x * a.s + z * a.c) < a.hz + s * b.hx + c * b.hz &&
         Math.abs(x * b.c - z * b.s) < b.hx + c * a.hx + s * a.hz &&
         Math.abs(x * b.s + z * b.c) < b.hz + s * a.hx + c * a.hz;
}

/** Both the live preview and placement test the complete rotated footprint. */
export function siteObstacle(m: Match, x: number, z: number, yaw: number, def?: StructDef): string {
  if (!Number.isFinite(x + z + yaw) || Math.max(Math.abs(x), Math.abs(z)) > MAP_HALF - 6) return 'Outside the battlefield';
  const y = m.terrain.heightAt(x, z);
  const { hx, hz, h } = def ?? CAMP_GROUNDS;
  const offset = def ? 0 : CAMP_GROUNDS.offset, c = Math.cos(yaw), s = Math.sin(yaw);
  if (y < WATER_Y + 0.2) return 'Move the whole footprint onto dry land';
  const box = { x: x + offset * s, z: z + offset * c, hx, hz, c, s, y0: y - 0.4, y1: y + h };
  // Keep the approach clear even while the case is closed for restocking.
  for (const cache of m.caches) {
    if (touchesCircle(box, cache.x, cache.z, 1.35)) return 'Leave room around the field cache';
  }
  const steps = def ? 1 : 2;
  for (let i = -steps; i <= steps; i++) for (let j = -steps; j <= steps; j++) {
    const u = i * hx / steps, v = j * hz / steps;
    const px = box.x + u * c + v * s, pz = box.z - u * s + v * c;
    if (Math.max(Math.abs(px), Math.abs(pz)) > MAP_HALF) return 'Outside the battlefield';
    const height = m.terrain.heightAt(px, pz);
    if (height < WATER_Y + 0.2) return 'Move the whole footprint onto dry land';
    if (Math.abs(height - y) > (def ? 0.6 : 1.1)) return 'The ground is too steep · find flatter ground';
  }
  const r = Math.hypot(hx, hz);
  for (const obstacle of m.col.near(box.x, box.z, r, nearby)) {
    if (obstacle.y0 >= box.y1 || obstacle.y1 <= y + 0.1) continue;
    if (obstacle.kind ? touchesCircle(box, obstacle.x, obstacle.z, obstacle.r) : overlaps(box, obstacle)) {
      if (m.built.some(st => st.col === obstacle)) return 'Too close to another structure';
      return 'Something is in the way · move to open ground';
    }
  }
  if (m.nav.isBlocked(x, z) && def?.id !== 'wall' && def?.id !== 'barrier') return 'Move to open ground';
  for (const v of m.vehicles) {
    if (!v.alive || v.pos.y >= box.y1 || v.pos.y + v.spec.height <= box.y0) continue;
    if (Math.abs(v.pos.x - x) > r + v.spec.hx + v.spec.hz + offset ||
        Math.abs(v.pos.z - z) > r + v.spec.hx + v.spec.hz + offset) continue;
    if (overlaps(box, { x: v.pos.x, z: v.pos.z, hx: v.spec.hx, hz: v.spec.hz,
        c: Math.cos(v.yaw), s: Math.sin(v.yaw), y0: v.pos.y, y1: v.pos.y + v.spec.height })) return 'A vehicle is in the way · step clear';
  }
  for (const soldier of m.soldiers) {
    if (soldier.state === 'dead' || soldier.vehicle || soldier.pos.y >= box.y1 || soldier.pos.y + soldier.bodyHeight <= box.y0) continue;
    if (touchesCircle(box, soldier.pos.x, soldier.pos.z, 0.45)) return 'Somebody is standing there';
  }
  return '';
}
