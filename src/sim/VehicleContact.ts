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

/** Test a driving lane against a live hull without pushing either vehicle. */
export function blocksLane(v: Vehicle, x: number, y: number, z: number, r: number, height: number) {
  if (!nearby(v, x, z, r) || y >= v.pos.y + v.spec.height || y + height <= v.pos.y) return false;
  candidate.x = x; candidate.z = z;
  return resolveCircleBox(candidate, r, hull(v));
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
  const deck=m.scenario?.journey&&m.vehicles.find(q=>q.walker===m.player&&q.alive);
  if(deck){
    const c=Math.cos(deck.yaw),s=Math.sin(deck.yaw);
    const x=p.x+dx-deck.pos.x,z=p.z+dz-deck.pos.z;
    const side=clamp(x*c-z*s,1.88,2.65),ahead=clamp(x*s+z*c,-2.08,2.08);
    p.x=deck.pos.x+c*side+s*ahead;p.z=deck.pos.z-s*side+c*ahead;
    return;
  }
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
    // Respect the ferry cargo and wheelhouse, leaving both midship gangways open.
    if(m.scenario?.journey?.carrier)for(const v of m.vehicles){
      if(!v.freighter||!v.alive||p.y<v.pos.y+v.spec.height-.12||p.y>v.pos.y+v.spec.height+.78)continue;
      const c=Math.cos(v.yaw),s=Math.sin(v.yaw);
      const lx=(candidate.x-v.pos.x)*c-(candidate.z-v.pos.z)*s;
      const lz=(candidate.x-v.pos.x)*s+(candidate.z-v.pos.z)*c;
      if(Math.abs(lx)<1.06&&Math.abs(lz+3.98)<.63)return;
      if(lz>2.08&&lz<6.12&&Math.abs(lx)> .68&&Math.abs(lx)<2.62&&v.cargo>(lx<0?0:v.cargoCap/2))return;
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
  if(v.walker===s){
    const lx=p.x-x,lz=p.z-z;
    p.x=v.pos.x+lx*Math.cos(turn)+lz*Math.sin(turn);
    p.z=v.pos.z-lx*Math.sin(turn)+lz*Math.cos(turn);p.y+=dy;
    return;
  }
  // A vehicle returning to base mustn't sweep the entire map.
  if (travel > v.spec.maxSpeed * dt + 2 || !nearby(v, p.x, p.z, travel + radius)) return;
  if(v.freighter && p.y>=y+v.spec.height-.12){
    const lx=p.x-x,lz=p.z-z,c=Math.cos(yaw),sn=Math.sin(yaw);
    // Ride the deck in local coordinates through turns and wave motion.
    if(Math.abs(lx*c-lz*sn)<v.spec.hx+.16&&Math.abs(lx*sn+lz*c)<v.spec.hz+.16&&p.y<y+v.spec.height+.15){
      p.x=v.pos.x+lx*Math.cos(turn)+lz*Math.sin(turn);
      p.z=v.pos.z-lx*Math.sin(turn)+lz*Math.cos(turn);
      p.y+=dy;
    }
    return;
  }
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
