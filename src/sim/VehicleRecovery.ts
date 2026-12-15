import { MAP_HALF, WATER_Y } from '../world/Layout';
import type { Match } from './Match';
import type { Vehicle } from './Vehicle';
import { blocksLane } from './VehicleContact';

const probe = { x: 0, z: 0 };

/** Check behind the rear axle, including enough room to brake before a moving obstruction. */
export function canBackUp(m: Match, v: Vehicle) {
  const r = v.spec.hx + .15;
  const reach = v.spec.hz * .55 + .35 + Math.min(v.speed, 0) ** 2 / (4 * v.spec.accel);
  const x = v.pos.x + Math.sin(v.yaw) * reach, z = v.pos.z + Math.cos(v.yaw) * reach;
  if (Math.max(Math.abs(x), Math.abs(z)) > MAP_HALF - 1 ||
      v.variant !== 'amphibian' && m.groundAt(x, z, v.pos.y + .6) < WATER_Y - .45) return false;
  for (const o of m.vehicles) {
    if (o !== v && blocksLane(o, x, v.pos.y, z, r, v.spec.height)) return false;
  }
  for (const s of m.soldiers) {
    if (!s.vehicle && s.state !== 'dead' && Math.abs(s.pos.y - v.pos.y) < 2 &&
        (s.pos.x - x) ** 2 + (s.pos.z - z) ** 2 < (r + .6) ** 2) return false;
  }
  return true;
}

// The road grid may close a whole grove even when there is space between
// trunks. A stalled driver or a van on final approach can search this patch
// at vehicle width without replanning the entire trip.
const STEP = 1.5, R = 16, N = 2 * R + 1, MID = R * N + R;
const queue = new Int16Array(N * N), parent = new Int16Array(N * N);
const moves = [1, -1, N, -N];

/** By default, return the closest point on a partial route. When a pickup
 * radius is given, only return a route that actually reaches that radius. */
export function vehicleDetour(m: Match, v: Vehicle, tx: number, tz: number, pickupRadius?: number) {
  const { x, y, z } = v.pos, radius = v.spec.hx + .45;
  if (pickupRadius && Math.max(Math.abs(tx-x), Math.abs(tz-z)) > R * STEP + pickupRadius) return [];
  const goalSq = (pickupRadius ?? 1) ** 2;
  const traffic = m.vehicles.filter(o => o !== v && o !== v.tow && o.alive &&
    Math.max(Math.abs(o.pos.x - x), Math.abs(o.pos.z - z)) < R * STEP + o.spec.hz + radius);
  const people = m.teams[v.team].filter(s => !s.vehicle && s.state !== 'dead' &&
    Math.max(Math.abs(s.pos.x - x), Math.abs(s.pos.z - z)) < R * STEP + radius + 1);
  const clear = (px: number, pz: number) => {
    if (Math.max(Math.abs(px), Math.abs(pz)) > MAP_HALF - 4) return false;
    const floor = m.groundAt(px, pz, y + .6);
    if (floor < WATER_Y - .45 && v.variant !== 'amphibian') return false;
    probe.x = px; probe.z = pz;
    if (m.col.resolveCircle(probe, radius, floor, v.spec.height, .6)) return false;
    for (const o of traffic) if (blocksLane(o, px, floor, pz, radius, v.spec.height)) return false;
    for (const s of people) if (Math.abs(s.pos.y - floor) < 2 &&
        (s.pos.x - px) ** 2 + (s.pos.z - pz) ** 2 < (radius + .5) ** 2) return false;
    return true;
  };
  const xAt = (k: number) => x + (k % N - R) * STEP;
  const zAt = (k: number) => z + (Math.floor(k / N) - R) * STEP;
  parent.fill(-1);
  parent[MID] = queue[0] = MID;
  let tail = 1, closest = MID, best = (x - tx) ** 2 + (z - tz) ** 2;
  for (let i = 0; i < tail; i++) {
    const k = queue[i], d = (xAt(k) - tx) ** 2 + (zAt(k) - tz) ** 2;
    if (d < best) { best = d; closest = k; }
    if (d < goalSq) break;
    for (const move of moves) {
      const j = k + move;
      if (parent[j] !== -1 || Math.abs(j % N - k % N) > 1) continue;
      if (!clear(xAt(j), zAt(j))) { parent[j] = -2; continue; }
      parent[j] = k;
      queue[tail++] = j;
    }
  }

  if (pickupRadius && best >= goalSq) return [];

  // Pull the route straight where the chassis fits. Keep close bends for
  // the driver to take at low speed, then return to normal road navigation.
  const cells: number[] = [], path: number[] = [];
  for (let k = closest; k !== MID; k = parent[k]) cells.push(k);
  let ax = x, az = z;
  while (cells.length) {
    let i = 0;
    segment: for (; i < cells.length - 1; i++) {
      const dx = xAt(cells[i]) - ax, dz = zAt(cells[i]) - az;
      const steps = Math.ceil(Math.hypot(dx, dz) / .75);
      for (let j = 1; j < steps; j++) {
        if (!clear(ax + dx * j / steps, az + dz * j / steps)) continue segment;
      }
      break;
    }
    ax = xAt(cells[i]); az = zAt(cells[i]);
    path.push(ax, az);
    cells.length = i;
  }
  return path;
}
