import { smoothstep } from '../core/math';
import type { FootMotion } from './FootMotion';
import type { Gait } from './Gait';
import type { CharacterId } from './CreatureMovement';
import { Traversal } from './Traversal';
import { WallTravel } from './WallTravel';

// One planted push, a low bound and a decelerating catch. Distance is about
// three metres on open ground, regardless of frame rate or diagonal input.
export const DODGE = { push: .05, catch: .205, duration: .36, speed: 11.7, cooldown: .95 } as const;
const JUMP_BUFFER = .12, LEDGE_GRACE = .09;
const SPRING_DELAY = .14, SLIDE = .4;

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
  readonly travel = new Traversal();
  readonly wall = new WallTravel();
  private elapsed: number = DODGE.duration;
  private cooldown = 0;
  private dx = 0;
  private dz = 0;
  private buffered = 0;
  private grace = 0;
  private supported = false;
  private springDelay = 0;
  private queuedSpring = false;
  private second?: CharacterId;
  private diving = false;
  private kickTime = Infinity;
  private slide = 0;
  get dodging() { return this.elapsed < DODGE.duration; }
  get powerDive() { return this.diving; }
  get usedTailKick() { return this.kickTime<Infinity; }
  get evadeReady() { return this.cooldown<=1e-6 && !this.dodging; }
  reserveEvade(hero?:CharacterId) { this.cooldown=hero==='beaver'?.72:DODGE.cooldown; }

  cancel(gait: Gait) {
    this.travel.reset(gait);
    this.wall.reset(gait);
    this.elapsed = DODGE.duration;
    this.buffered = this.grace = 0;
    this.supported = this.queuedSpring = this.diving = false;
    this.kickTime = Infinity;
    gait.dive = gait.kick = gait.slide = 0;
    this.second = undefined;
    this.slide = this.springDelay = 0;
    gait.dodgePhase = 1;
    gait.dodge = gait.dodgeSide = gait.dodgeForward = 0;
  }
  reset(gait: Gait) {
    this.cancel(gait);
    this.cooldown = 0;
  }

  /** Jump edges are independent of how long Jump is held. An early second
   * tap waits for lift-off, so two quick taps still give a visible rebound.
   * Only real support can refill it. A vault, seat or ladder cancels it. */
  begin(dt: number, grounded: boolean, jump: boolean, hero: CharacterId = 'fox', canSpring = true) {
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.slide = Math.max(0, this.slide - dt);
    this.springDelay = Math.max(0, this.springDelay - dt);
    if(this.wall.active) {
      this.queuedSpring=false;
      this.grace=this.buffered=0;
      return;
    }
    if (grounded) {
      if (this.second === 'otter' && !this.travel.kind) this.slide = SLIDE;
      this.second = undefined;
      this.queuedSpring = this.diving = false;
      this.kickTime = Infinity;
      this.supported = !this.dodging;
      this.grace = this.supported ? LEDGE_GRACE : 0;
    } else {
      this.grace = Math.max(0, this.grace-dt);
      if (this.supported && !this.second && !this.grace && !this.diving && canSpring) {
        if (jump) this.queuedSpring = true;
        if (this.queuedSpring && this.springDelay <= 1e-6) {
          this.queuedSpring = false;
          this.buffered = 0;
          this.second = hero;
          return 'air';
        }
        return;
      }
      this.queuedSpring = false;
    }
    if (jump) this.buffered = JUMP_BUFFER;
    // Catch the back half of the dodge. An early tap can wait 70 ms
    // for the plant, but a simultaneous dodge + jump stays a plain jump.
    if (this.dodging && grounded && canSpring && this.elapsed>=.22-1e-6 && this.buffered>=JUMP_BUFFER-.07-1e-6) {
      this.elapsed=DODGE.duration;
      this.supported=true;
      this.grace=this.buffered=this.slide=0;
      this.springDelay=SPRING_DELAY;
      return 'bound';
    }
    if (this.buffered > 0 && this.grace > 0 && !this.dodging) {
      this.grace = this.buffered = this.slide = 0;
      this.springDelay = SPRING_DELAY;
      return 'ground';
    }
    this.buffered = Math.max(0, this.buffered-dt);
  }

  get jumpSpeed() { return this.second === 'rabbit' ? 6.8 : 5.5; }

  /** A horizontal impulse enters the usual collision-clipped velocity.
   * Zero input leaves a vertical fox jump alone. A neutral kick backs up. */
  impulse(q: FootMotion, yaw: number, right: number, forward: number, kick = false) {
    if (!kick && this.second !== 'fox') return;
    if (!right && !forward) {
      if (!kick) return;
      forward = -1;
    }
    const k = (kick ? forward<-.5?14:12 : 10.8) / Math.hypot(right,forward);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    q.velX = (right*c - forward*s)*k;
    q.velZ = (-right*s - forward*c)*k;
  }

  airDodge(hero: CharacterId, q: FootMotion, yaw: number, right: number, forward: number, tap?: {x:number; y:number}) {
    if (!this.supported || this.diving || this.kickTime < Infinity || this.dodging || this.queuedSpring) return false;
    if (hero === 'badger') {
      this.diving = true;
      q.velX = q.velZ = 0;
    } else if (hero === 'beaver') {
      this.kickTime = 0;
      if (!right && !forward && tap) { right = tap.x; forward = tap.y; }
      this.impulse(q,yaw,right,forward,true);
    } else return false;
    return true;
  }

  /** Scale the requested pace, never the resolved displacement. Releasing
   * movement ends a slide and steering away ends the stag's forward boost. */
  pace(speed: number, right: number, forward: number) {
    if (this.diving) return 0;
    if (this.second === 'stag' && forward > .5) return Math.min(11.6, speed*1.75);
    if (this.slide && Math.hypot(right,forward) < .2) this.slide = 0;
    return this.slide ? Math.min(11.6, speed*(1 + .8*smoothstep(0,SLIDE,this.slide))) : speed;
  }

  /** Split at the apex and speed cap so glide and dive distances remain
   * consistent across different frame rates and collision substeps. */
  rise(body: {velY:number}, dt: number) {
    const v = body.velY;
    if(this.wall.scrambling)return v*dt;
    if(this.wall.running){
      body.velY=v-2.8*dt;
      return (v-1.4*dt)*dt;
    }
    const glide = this.second === 'owl'||this.wall.gliding;
    const up = glide ? Math.min(dt, Math.max(0,v/17)) : 0;
    const start = v - 17*up;
    const gravity = glide ? 5.5 : this.diving ? 48 : 17;
    const limit = glide ? -2.1 : this.diving ? -10 : -Infinity;
    const t = Math.min(dt-up, Math.max(0,(start-limit)/gravity));
    body.velY = start - gravity*t;
    return (v-8.5*up)*up + (start-.5*gravity*t)*t + body.velY*(dt-up-t);
  }

  start(yaw: number, right: number, forward: number, tap?: {x:number; y:number}) {
    if (!this.evadeReady) return false;
    if (!right && !forward && tap) { right = tap.x; forward = tap.y; }
    if (!right && !forward) forward = -1;
    const length = Math.hypot(right,forward), c = Math.cos(yaw), s = Math.sin(yaw);
    this.dx = (right*c-forward*s)/length;
    this.dz = (-right*s-forward*c)/length;
    this.cooldown = DODGE.cooldown;
    this.elapsed = this.buffered = this.grace = this.slide = 0;
    this.supported = false;
    return true;
  }

  /** True once when the leading boot catches, independently of walk cadence. */
  blend(q: FootMotion, gait: Gait, yaw: number, dt: number) {
    const approach = (value: number, target: number) =>
      value + Math.max(-dt*9,Math.min(dt*12,target-value));
    this.kickTime += dt;
    gait.kick = approach(gait.kick,1-smoothstep(.12,.32,this.kickTime));
    gait.dive = approach(gait.dive,this.diving ? 1 : 0);
    if (this.travel.kind) this.slide=0;
    gait.slide = approach(gait.slide,smoothstep(0,.29,this.slide));
    this.travel.pose(gait,yaw,dt);
    if (!this.dodging && gait.dodgePhase<1) {
      gait.dodgePhase=1;
      gait.dodge=gait.dodgeForward=gait.dodgeSide=0;
    }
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
