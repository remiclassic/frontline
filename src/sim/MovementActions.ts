import { smoothstep } from '../core/math';
import type { FootMotion } from './FootMotion';
import type { Gait } from './Gait';

// One planted push, a low bound and a decelerating catch. Distance is about
// three metres on open ground, regardless of frame rate or diagonal input.
export const DODGE = { push: .05, catch: .205, duration: .36, speed: 11.7, cooldown: .95 } as const;
const JUMP_BUFFER = .12, LEDGE_GRACE = .09;

// Integral of smoothstep(0,1,u) over [0,u], with u in [0,1].
function rampArea(u: number) { return u*u*u*(1-u*.5); }
function burstArea(t: number) {
  if (t < DODGE.push) return DODGE.push * rampArea(t / DODGE.push);
  const tail = DODGE.duration - DODGE.catch;
  const braking = t <= DODGE.catch ? 0 : tail * rampArea((t-DODGE.catch)/tail);
  return t - DODGE.push * .5 - braking;
}

/** Shared, controller-owned action timing. Displacements go through the same
 * collision solve as walking. The burst never enters persistent velocity. */
export class MovementActions {
  private elapsed: number = DODGE.duration;
  private cooldown = 0;
  private dx = 0;
  private dz = 0;
  private buffered = 0;
  private grace = 0;
  get dodging() { return this.elapsed < DODGE.duration; }

  cancel(gait: Gait) {
    this.elapsed = DODGE.duration;
    this.buffered = this.grace = 0;
    gait.dodgePhase = 1;
    gait.dodge = gait.dodgeSide = gait.dodgeForward = 0;
  }
  reset(gait: Gait) {
    this.cancel(gait);
    this.cooldown = 0;
  }

  /** Called once before movement. Spending grace at launch prevents an
   * extra jump on the first airborne frame. Late presses survive touchdown. */
  begin(dt: number, grounded: boolean, jump: boolean) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    if (grounded && !this.dodging) this.grace = LEDGE_GRACE;
    else this.grace = Math.max(0, this.grace-dt);
    if (jump) this.buffered = JUMP_BUFFER;
    if (this.buffered > 0 && this.grace > 0 && !this.dodging) {
      this.grace = this.buffered = 0;
      return true;
    }
    this.buffered = Math.max(0, this.buffered-dt);
    return false;
  }

  start(yaw: number, right: number, forward: number, tap?: {x:number; y:number}) {
    if (this.cooldown > 1e-6 || this.dodging) return false;
    if (!right && !forward && tap) { right = tap.x; forward = tap.y; }
    if (!right && !forward) forward = -1;
    const length = Math.hypot(right,forward), c = Math.cos(yaw), s = Math.sin(yaw);
    this.dx = (right*c-forward*s)/length;
    this.dz = (-right*s-forward*c)/length;
    this.cooldown = DODGE.cooldown;
    this.elapsed = this.buffered = this.grace = 0;
    return true;
  }

  /** True once when the leading boot catches, independently of walk cadence. */
  blend(q: FootMotion, gait: Gait, yaw: number, dt: number) {
    if (!this.dodging || dt <= 0) return false;
    const from = this.elapsed, t = this.elapsed = Math.min(DODGE.duration, from+dt);
    const area = burstArea(t) - burstArea(from);
    // Keep updating the underlying walk so holding a direction carries the
    // player out of the catch without a dead frame or a second launch.
    const walk = 1 - area/dt;
    q.stepX = q.stepX*walk + this.dx*DODGE.speed*area;
    q.stepZ = q.stepZ*walk + this.dz*DODGE.speed*area;
    const c = Math.cos(yaw), s = Math.sin(yaw);
    gait.dodgePhase = t / DODGE.duration;
    gait.dodge = smoothstep(0,.055,t) * (1-smoothstep(DODGE.catch,DODGE.duration,t));
    // World direction is fixed, even when turning the camera mid-bound.
    gait.dodgeSide = this.dodging ? this.dx*c - this.dz*s : 0;
    gait.dodgeForward = this.dodging ? -this.dx*s - this.dz*c : 0;
    return from < DODGE.duration*.72 && t >= DODGE.duration*.72;
  }
}
