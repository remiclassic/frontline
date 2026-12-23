import type { PerspectiveCamera } from 'three/webgpu';
import { damp, smoothstep } from '../core/math';
import type { Match } from '../sim/Match';
import { LEAN_DROP, LEAN_REACH, PRONE_REACH, type Soldier } from '../sim/Soldier';
import { resolveCircleBox, type Collider } from '../world/Colliders';
import { CameraSweep, lensRadius } from './CameraSweep';

const WALL_REACH = .85;
const LEAN_LENGTH = Math.hypot(LEAN_REACH, LEAN_DROP);

/** Resolve contact after movement. Bracing is independent of view pitch and
 * lateral clearance. Pressing into a wall can support a shoulder even when
 * there isn't enough space to move the head any farther sideways. */
export class CombatStance {
  private readonly nearby: Collider[] = [];
  private readonly probe = { x: 0, z: 0 };
  private forward = 0;

  reset() { this.forward = 0; }

  brace(m: Match, s: Soldier, leaning: boolean, dt: number) {
    let contact = 0, side = 0;
    if (leaning) {
      const { x, y, z } = s.pos;
      const shoulder = y + s.eye - .38;
      m.col.near(x, z, WALL_REACH, this.nearby);
      const q = this.probe;
      for (const wall of this.nearby) {
        if (wall.kind !== 0 || wall.y0 > shoulder || wall.y1 < shoulder ||
            Math.max(wall.hx,wall.hz) < .32) continue;
        // The pushout gives both proximity and the closest face normal,
        // including at the end of an angled piece of cover.
        q.x = x; q.z = z;
        if (!resolveCircleBox(q, WALL_REACH, wall)) continue;
        const dx = x-q.x, dz = z-q.z, depth = Math.hypot(dx,dz);
        if (depth <= contact) continue;
        side = (dx*Math.cos(s.yaw)-dz*Math.sin(s.yaw))/depth;
        contact = depth;
      }
    }
    s.wallSide = damp(s.wallSide, side, 17, dt);
    s.wallBrace = damp(s.wallBrace, smoothstep(0,.32,contact), 14, dt);
    if (!contact && s.wallBrace < .001) s.wallBrace = s.wallSide = 0;
  }

  /** Sweep from the collision column at the actual eye height, including
   * steps and stance changes. Both the reticle and shots use this position. */
  placeEye(m: Match, s: Soldier, camera: PerspectiveCamera, sweep: CameraSweep,
           y: number, lean: number, dt: number) {
    const { x, z } = s.pos, c = Math.cos(s.yaw), sn = Math.sin(s.yaw);
    const radius = lensRadius(camera);
    if (s.prone) lean = 0;
    if (Math.abs(lean) > .0001) {
      const side = Math.sign(lean), scale = side*LEAN_REACH/LEAN_LENGTH;
      const free = sweep.distance(m,x,y,z,c*scale,-LEAN_DROP/LEAN_LENGTH,-sn*scale,
        LEAN_LENGTH,Math.max(.3,radius));
      s.lean = side*Math.min(Math.abs(lean),free/LEAN_LENGTH);
    } else s.lean = 0;

    const eye = camera.position.set(x+s.leanX, y-s.leanDrop, z+s.leanZ);
    // Fold the head back immediately at a wall. Ease forward again as the
    // path clears. On standing, keep checking the remaining offset.
    if (s.prone || this.forward > .001) {
      const free = sweep.distance(m,eye.x,eye.y,eye.z,-sn,0,-c,PRONE_REACH,radius);
      this.forward = Math.min(free,damp(this.forward,s.prone ? PRONE_REACH : 0,10,dt));
      eye.x -= sn*this.forward;
      eye.z -= c*this.forward;
    } else this.forward = 0;
    s.proneReach = s.prone ? this.forward : PRONE_REACH;
    return s.lean;
  }
}
