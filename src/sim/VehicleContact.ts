import { angleDiff, clamp } from '../core/math';
import { MAP_HALF } from '../world/Layout';
import { rayBox, resolveCircleBox, type OrientedBox } from '../world/Colliders';
import type { Match } from './Match';
import type { Vehicle } from './Vehicle';

const radius = 0.4;
const box: OrientedBox = { x: 0, z: 0, hx: 0, hz: 0, c: 1, s: 0, y0: 0, y1: 0 };
const hit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
const candidate = { x: 0, z: 0 };

// Live hulls move independently of the world grid. Wrecks already belong to it.
function hull(v: Vehicle, x = v.pos.x, y = v.pos.y, z = v.pos.z, yaw = v.yaw) {
  box.x = x; box.z = z;
  box.hx = v.spec.hx; box.hz = v.spec.hz;
  box.y0 = y; box.y1 = y + v.spec.height;
  box.c = Math.cos(yaw); box.s = Math.sin(yaw);
  return box;
}

function nearby(v: Vehicle, x: number, z: number, margin: number) {
  const reach = v.spec.hx + v.spec.hz + margin;
  return v.alive && Math.abs(v.pos.x - x) < reach && Math.abs(v.pos.z - z) < reach;
}

export function vehicleClearance(vehicles: Vehicle[], x: number, y: number, z: number,
                                 dx: number, dy: number, dz: number, reach: number) {
  for (const v of vehicles) {
    if (!nearby(v, x, z, reach)) continue;
    reach = Math.min(reach, rayBox(hull(v), x, y, z, dx, dy, dz, reach, hit));
  }
  return reach;
}

function resolveHulls(m: Match, height: number, ignore?: Vehicle) {
  const y = m.player.pos.y;
  let moved = false;
  for (const v of m.vehicles) {
    if (v === ignore || !nearby(v, candidate.x, candidate.z, radius)) continue;
    if (y >= v.pos.y + v.spec.height || y + height <= v.pos.y) continue;
    if (resolveCircleBox(candidate, radius, hull(v))) moved = true;
  }
  return moved;
}

/** Apply walking or knockback in short steps so a long frame can't skip a narrow hull. */
export function moveOnFoot(m: Match, dx: number, dz: number, height: number) {
  const p = m.player.pos, edge = MAP_HALF - 1.5;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / radius));
  for (let i = 0; i < steps; i++) {
    candidate.x = clamp(p.x + dx / steps, -edge, edge);
    candidate.z = clamp(p.z + dz / steps, -edge, edge);
    m.col.resolveCharacter(candidate, radius, p.y, height);
    if (resolveHulls(m, height)) {
      // If the gap is too narrow for the player, keep the last valid position.
      m.col.resolveCharacter(candidate, radius, p.y, height);
      const x = candidate.x, z = candidate.z;
      if (resolveHulls(m, height) && Math.hypot(candidate.x - x, candidate.z - z) > 1e-5) break;
    }
    p.x = candidate.x; p.z = candidate.z;
  }
}

/** Sweep the vehicle too. A stationary player never supplies a walking delta. */
export function moveAgainstPlayer(m: Match, v: Vehicle, dt: number, x: number, y: number,
                                  z: number, yaw: number, railDistance: number) {
  const s = m.player, p = s.pos;
  if (s.vehicle || s.state !== 'alive' || !v.alive || dt <= 0) return;
  const dx = v.pos.x - x, dy = v.pos.y - y, dz = v.pos.z - z, turn = angleDiff(yaw, v.yaw);
  const travel = Math.hypot(dx, dz);
  // A vehicle returning to base mustn't sweep the entire map.
  if (travel > v.spec.maxSpeed * dt + 2 || !nearby(v, p.x, p.z, travel + radius)) return;
  const height = s.bodyHeight;
  const steps = Math.max(1, Math.ceil((travel + Math.abs(turn) * v.spec.hz) / radius));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps, by = y + dy * t;
    if (p.y >= by + v.spec.height || p.y + height <= by) continue;
    const bx = x + dx * t, bz = z + dz * t, heading = yaw + turn * t;
    candidate.x = p.x; candidate.z = p.z;
    if (!resolveCircleBox(candidate, radius, hull(v, bx, by, bz, heading))) continue;
    const pushX = candidate.x - p.x, pushZ = candidate.z - p.z, depth = Math.hypot(pushX, pushZ);
    if (depth < 1e-7) continue;
    const nx = pushX / depth, nz = pushZ / depth;
    // Measure motion into the contact face, so driving past someone's shoulder is safe.
    const speed = ((dx + turn * (p.z - bz)) * nx + (dz - turn * (p.x - bx)) * nz) / dt;
    if (speed >= 4 && s.knockdownT <= 0 && m.time - s.lastKnockdown > 1.6) {
      if (s.dragging) m.dropCasualty(s);
      s.knockdownT = 0.85;
      s.lastKnockdown = m.time;
      s.speed = 0;
      // Deflect toward the nearer edge to let the vehicle continue past.
      const side = (p.x - bx) * nz - (p.z - bz) * nx >= 0 ? 1 : -1;
      m.ev.emit('vehicleImpact', { x: 4 * nx + 10 * side * nz, z: 4 * nz - 10 * side * nx });
    }
    m.col.resolveCircle(candidate, radius, p.y, height);
    resolveHulls(m, height, v);
    const edge = MAP_HALF - 1.5;
    if (Math.abs(candidate.x) > edge || Math.abs(candidate.z) > edge ||
        resolveCircleBox(candidate, radius - 1e-5, hull(v, bx, by, bz, heading))) {
      // Pinned against a wall or another vehicle. Brake instead of pushing through it.
      v.pos.set(x, y, z); v.yaw = yaw; v.railDistance = railDistance; v.speed = 0;
      for (const occupant of v.seats) if (occupant) { occupant.pos.copy(v.pos); occupant.yaw = yaw; }
      return;
    }
    p.x = candidate.x; p.z = candidate.z;
  }
}
