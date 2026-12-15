import type { PerspectiveCamera } from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { Match } from '../sim/Match';
import type { Vehicle } from '../sim/Vehicle';
import { rayBox, type Collider, type OrientedBox } from '../world/Colliders';

/** Include all four near-plane corners, even with free look or camera roll. */
export function lensRadius(camera: PerspectiveCamera) {
  const p = camera.projectionMatrix.elements;
  return Math.max(.2, camera.near * Math.hypot(1, 1/p[0], 1/p[5]) + .01);
}

/** Shared presentation weight. A studio may provide only a test ray.
 * In a live match the sweep considers solid scenery and vehicle hulls,
 * excluding characters who may briefly cross in front of the player. */
export function equipmentContact(sweep:CameraSweep, m:Match, x:number,y:number,z:number,
                                 dx:number,dy:number,dz:number, reach:number) {
  const distance = m.col ? sweep.distance(m,x,y,z,dx,dy,dz,reach,.105)
    : m.trace?.(m.player.team,x,y,z,dx,dy,dz,reach,null).t ?? reach;
  return 1-smoothstep(.32, reach, distance);
}

/** A camera or a held item needs clearance over the *entire* segment.
 * Expand each solid by the probe radius. The square corners of expanded
 * boxes err on the safe side, keeping the lens clear on diagonal passes.
 * The simulation's collision shapes are never modified. */
export class CameraSweep {
  private readonly candidates: Collider[] = [];
  private readonly box: OrientedBox = { x:0, z:0, hx:0, hz:0, c:1, s:0, y0:0, y1:0 };
  private readonly hit = { t:0, nx:0, ny:0, nz:0, mat:0 };

  /** Direction is normalised. The result is distance from the pivot in metres. */
  distance(m: Match, x:number, y:number, z:number, dx:number, dy:number, dz:number,
           length:number, radius:number, owner?:Vehicle, chase=false) {
    if (length <= 0) return 0;
    const half = length * .5, b = this.box;
    const reach = half * Math.max(Math.abs(dx), Math.abs(dz)) + radius * Math.SQRT2;
    m.col.near(x + half*dx, z + half*dz, reach, this.candidates);
    let limit = length;
    const minY = y + Math.min(0, dy*length) - radius;
    const maxY = y + Math.max(0, dy*length) + radius;
    for (const c of this.candidates) {
      if (c.y1 < minY || c.y0 > maxY || (chase && c.fadeForChase)) continue;
      if (c.kind === 1) {
        // Intersect the horizontal disc interval with both cap planes.
        const u = x-c.x, v = z-c.z, r = c.r+radius;
        const a = dx*dx + dz*dz, dot = u*dx + v*dz, d = u*u + v*v - r*r;
        const det = dot*dot - a*d;
        if (det < 0 || (a < 1e-10 && d > 0)) continue;
        const root = Math.sqrt(det);
        let enter = a < 1e-10 ? -Infinity : (-dot-root)/a;
        let exit = a < 1e-10 ? Infinity : (-dot+root)/a;
        if (Math.abs(dy) > 1e-10) {
          const t0 = (c.y0-radius-y)/dy, t1 = (c.y1+radius-y)/dy;
          enter = Math.max(enter, Math.min(t0,t1));
          exit = Math.min(exit, Math.max(t0,t1));
        }
        if (enter <= exit && exit >= 0 && (enter >= 0 || exit > -enter))
          limit = Math.max(0, Math.min(limit, enter));
        continue;
      }
      b.x=c.x; b.z=c.z; b.hx=c.hx+radius; b.hz=c.hz+radius;
      b.y0=c.y0-radius; b.y1=c.y1+radius; b.c=c.c; b.s=c.s;
      limit = this.clipBox(x,y,z,dx,dy,dz,limit);
    }
    for (const v of m.vehicles) {
      if (!v.alive || owner === v || v.pos.y > maxY || v.pos.y+v.spec.height < minY) continue;
      const pad = limit + v.spec.hx + v.spec.hz + radius*2;
      if (Math.abs(v.pos.x-x) > pad || Math.abs(v.pos.z-z) > pad) continue;
      b.x=v.pos.x; b.z=v.pos.z; b.hx=v.spec.hx+radius; b.hz=v.spec.hz+radius;
      b.y0=v.pos.y-radius; b.y1=v.pos.y+v.spec.height+radius;
      b.c=Math.cos(v.yaw); b.s=Math.sin(v.yaw);
      limit = this.clipBox(x,y,z,dx,dy,dz,limit);
    }
    const ground = m.terrain.raycast(x,y-radius,z,dx,dy,dz,limit,.24);
    return ground < length ? Math.max(0,ground-.015) : length;
  }

  private clipBox(x:number,y:number,z:number,dx:number,dy:number,dz:number,limit:number) {
    const b = this.box;
    // The world ray test deliberately ignores an origin inside a solid.
    // When the eye starts in a padded margin, let it move away, never in.
    if (y >= b.y0 && y <= b.y1) {
      const u = (x-b.x)*b.c - (z-b.z)*b.s, v = (x-b.x)*b.s + (z-b.z)*b.c;
      const du = b.hx - Math.abs(u), dv = b.hz - Math.abs(v);
      if (du >= 0 && dv >= 0) {
        const depth = Math.min(du,dv,y-b.y0,b.y1-y);
        const approach = depth === du ? u*(dx*b.c-dz*b.s)
          : depth === dv ? v*(dx*b.s+dz*b.c) : (2*y-b.y0-b.y1)*dy;
        return approach < -1e-8 ? 0 : limit;
      }
    }
    return Math.min(limit, rayBox(b,x,y,z,dx,dy,dz,limit,this.hit));
  }
}
