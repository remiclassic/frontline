import { clamp, damp } from '../core/math';
import type { RayHit } from '../world/Colliders';
import { MAP_HALF, WATER_Y } from '../world/Layout';
import { turnToward } from './Facing';
import type { Match } from './Match';
import type { Soldier } from './Soldier';

// Each pair occupies opposite sides of the player. Leave the centre open.
// Distances are lateral, forward, then the change in depth at a run.
const pairs = [
  [3.1, 6.2, 1.7],
  [4.8, 0.6, 1.0],
  [6.4, 6.4, 2.2],
  [3.3, -3.6, 0.5],
] as const;

/** One shared heading keeps the group from orbiting on every glance.
 * The two wings trade the lead as ground is covered, never on an idle timer. */
export class SquadFormation {
  private members: Soldier[] = [];
  private leader?: Soldier;
  private yaw = 0;
  private moving = 0;
  private distance = 0;
  private hit: RayHit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
  private point = { x: 0, z: 0 };

  update(m: Match, dt: number) {
    const p = m.player;
    this.members.length = 0;
    if (p.state === 'dead' || p.vehicle || m.commanding) {
      this.leader = undefined;
      return;
    }
    // Fill gaps from the same side so one casualty or reassignment doesn't
    // make every other member cross in front of the player.
    let slot = 0;
    for (const s of m.squad) {
      if (s === p) continue;
      let i = slot++ % 2;
      if (s.state !== 'alive' || s.vehicle || (s.ai?.order !== 'follow' && s.ai?.order !== 'regroup')) continue;
      while (this.members[i]) i += 2;
      this.members[i] = s;
    }
    if (p !== this.leader) {
      this.leader = p;
      this.yaw = p.yaw;
      this.moving = this.distance = 0;
    }
    const speed = p.speed / m.pace.speed;
    this.moving = damp(this.moving, clamp(speed / 5, 0, 1), 3, dt);
    this.distance += speed * dt;
    this.yaw = turnToward(this.yaw, p.yaw, dt, 1.6 + this.moving, 3);
  }

  /** Try a shorter or narrower position on the same side before falling in
   * on the player's path through a doorway or a gap between obstacles. */
  post(m: Match, s: Soldier) {
    const i = this.members.indexOf(s);
    if (i < 0) return;
    const pair = i >> 1, side = i % 2 ? 1 : -1;
    const [width, depth, advance] = pairs[pair];
    const tight = s.ai!.order === 'regroup';
    const lateral = side * (width - this.moving * .45) * (tight ? .74 : 1);
    const stagger = Math.cos(this.distance / 9) * side * (pair % 2 ? 1 : -1);
    const role = s.cls === 'scout' ? .9 : s.cls === 'medic' || s.cls === 'support' ? -.5 : 0;
    const forward = (depth + advance * this.moving + stagger + role) * (tight ? .8 : 1);
    const c = Math.cos(this.yaw), sn = Math.sin(this.yaw);
    const p = m.player.pos, q = this.point;
    for (let attempt = 0; attempt < 3; attempt++) {
      const x = attempt === 1 ? side * 1.65 : lateral;
      const z = attempt === 2 ? forward * .35 : forward;
      const dx = x * c - z * sn, dz = -x * sn - z * c;
      q.x = p.x + dx; q.z = p.z + dz;
      if (Math.abs(q.x) > MAP_HALF - 2 || Math.abs(q.z) > MAP_HALF - 2 || m.nav.isBlocked(q.x, q.z)) continue;
      const y = m.groundAt(q.x, q.z, p.y), dy = y - p.y;
      if (y < WATER_Y && !m.player.swimming || Math.abs(dy) > 2.5 || m.col.resolveCircle(q, .45, y, 1.8)) continue;
      const d = Math.hypot(dx, dy, dz);
      if (!m.col.raycast(p.x, p.y + 1, p.z, dx / d, dy / d, dz / d, d, this.hit)) return q;
    }
  }

  /** Close the gap at speed, then match the moving post without repeated
   * stops. A stationary player lets the squad settle and look outwards. */
  pace(m: Match, s: Soldier, gap: number) {
    const stride = m.player.speed / m.pace.speed;
    const pace = Math.max(gap * 1.6, stride + (gap - 1.5) * 1.6);
    return Math.min(9, pace / s.classSpeed);
  }

  lookout(s: Soldier) {
    const i = this.members.indexOf(s);
    if (i < 0) return this.yaw;
    return this.yaw - (i % 2 ? 1 : -1) * (i < 2 ? .35 : i < 6 ? 1 : 2.3);
  }
}
