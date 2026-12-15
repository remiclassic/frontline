import { clamp } from '../core/math';
import { survey } from '../world/Layout';
import type { Ladder } from '../world/Dynamic';
import type { Match } from './Match';
import type { Soldier } from './Soldier';

/** Persistent controller velocity plus this tick's proposed displacement.
 * The gait samples the collision-resolved displacement separately. */
export interface FootMotion {
  velX: number;
  velZ: number;
  stepX: number;
  stepZ: number;
}

export function planFootMotion(m: Match, s: Soldier, q: FootMotion, x: number, z: number, dt: number, agile = false, carry = false) {
  s.gait.requestedX = x;
  s.gait.requestedZ = z;
  const speed2 = x*x + z*z;
  const air = s.airborne && !s.swimming;
  if (carry && !s.swimming) {
    // A chained launch carries the *remaining* speed through the arc.
    // Don't re-create speed lost to a wall or allow unlimited acceleration.
    const speed=Math.hypot(q.velX,q.velZ);
    const target=Math.sqrt(speed2);
    const response=agile ? airResponse(target<=.1,true) : target>.1 ? 3.9 : .75;
    if (target>.1) {
      // Scale drag by the integrated steering response so a straight
      // launch loses the same fraction of speed per second on all devices.
      const drag=dt>0?Math.expm1(-.11*dt)/Math.expm1(-response*dt):0;
      const k=Math.max(1,speed*(1-drag)/target);
      x*=k;z*=k;
    }
    integrateStride(q,x,z,response,dt);
    return;
  }
  let scale = 1;
  if (speed2 > 0.01 && !s.swimming && !air) {
    // Sample only when supported by terrain. Bridges, floors and stairs must
    // not inherit the slope of a hillside or riverbed underneath them.
    const p = s.pos, h = m.terrain.heightAt(p.x, p.z);
    if (Math.abs(p.y - h) < 0.05) {
      const reach = 0.65 / Math.sqrt(speed2);
      const grade = (m.terrain.heightAt(p.x + reach*x, p.z + reach*z) - h) / 0.65;
      scale -= clamp((Math.abs(grade) - 0.06) * (grade > 0 ? 0.33 : 0.15), 0, 0.24);
      if (survey) scale*=survey.footing(p.x,p.z);
    }
  }
  x *= scale; z *= scale;
  const braking = speed2 < 0.0001;
  const along = q.velX*x + q.velZ*z;
  const response = s.swimming ? 6.5 : air ? airResponse(braking, agile) : m.pace.response *
    (braking ? 27 : s.sprinting ? 13.5 : 17);
  if (!braking && !air && !s.swimming && along<0) {
    // On a reversal the fast braking response ends as soon as velocity
    // crosses zero along the new heading. Split the exact solution there
    // instead of extending the boost to the end of a long frame.
    const rate=28*m.pace.response;
    const stop=Math.log1p(-along/(x*x + z*z))/rate;
    integrateStride(q,x,z,rate,Math.min(dt,stop));
    if (stop<dt) {
      const dx=q.stepX, dz=q.stepZ;
      integrateStride(q,x,z,response,dt-stop);
      q.stepX+=dx;
      q.stepZ+=dz;
    }
    return;
  }
  // Integrate dv/dt = response * (target - v) exactly. Using the end velocity
  // for the entire frame makes stops short on slow devices and long at 120 Hz.
  integrateStride(q,x,z,response,dt);
  if (braking && q.velX*q.velX + q.velZ*q.velZ < 0.0004) q.velX = q.velZ = 0;
}

// Preserve momentum on release, but give a deliberate change of direction
// more control than passive drag. Camp and matches use the same response.
export function airResponse(braking: boolean, agile = false) {
  if (agile) return braking ? 14 : 19;
  return braking ? 2.5 : 5.6;
}

export function integrateStride(q: FootMotion, x: number, z: number, response: number, dt: number) {
  const alpha = -Math.expm1(-response * dt);
  q.stepX = x*dt + (q.velX - x) * alpha / response;
  q.stepZ = z*dt + (q.velZ - z) * alpha / response;
  q.velX += (x - q.velX)*alpha;
  q.velZ += (z - q.velZ)*alpha;
}

/** A contact cancels momentum into the wall, preserving the parallel component.
 * Separation and moving hulls cannot add energy to the next walking step. */
export function clipFootMotion(q: FootMotion, dx: number, dz: number) {
  const nx = q.stepX - dx, nz = q.stepZ - dz;
  const length2 = nx*nx + nz*nz, into = q.velX*nx + q.velZ*nz;
  if (length2 > 1e-10 && into > 0) {
    q.velX -= nx * (into/length2);
    q.velZ -= nz * (into/length2);
  }
}

/** Move onto the climb line, then transfer across the lip only after clearing
 * the platform. Reversing on the lip retraces that path before descending. */
export function traverseLadder(s: Soldier, l: Ladder, climb: number, dt: number) {
  const p = s.pos, fx = -Math.sin(l.yaw), fz = -Math.cos(l.yaw);
  const x = l.x, z = l.z;
  if (p.y >= l.y1) {
    // When a player starts a descent from the side of a landing, approach
    // the ladder opening along the deck instead of snapping to its centre.
    const goal = climb > 0 ? 1.15 : 0;
    const dx = x + fx*goal - p.x, dz = z + fz*goal - p.z;
    const distance = Math.hypot(dx,dz);
    if (climb > 0 || distance > 0.01) {
      const k = Math.min(1, Math.abs(climb)*dt*1.9 / Math.max(1e-6,distance));
      p.x += dx*k; p.z += dz*k;
      const d = clamp((p.x-x)*fx + (p.z-z)*fz,0,1.15);
      p.y = l.y1 + 0.03 + 0.09*Math.sin(Math.PI*d/1.15);
      return climb > 0 && k >= 1;
    }
  }
  const k = 1 - Math.exp(-14*dt);
  p.x += (x - p.x)*k; p.z += (z - p.z)*k;
  p.y = Math.min(l.y1, p.y + climb*dt);
  return false;
}
