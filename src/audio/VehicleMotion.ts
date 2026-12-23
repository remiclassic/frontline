import { clamp, damp, smoothstep } from '../core/math';
import type { Transport, Vehicle, VehicleType } from '../sim/Vehicle';

export type Ride = Vehicle | 'airship'; // Skyfall has a moving deck without a Vehicle.
export type VehicleScene = {
  ride?: Ride | null;
  nearby?: readonly Vehicle[];
  cockpit?: boolean;
  surface?: string;
  surfaceAt?: (v:Vehicle) => string;
};

type Kind = VehicleType | Exclude<Transport, 'standard'> | 'mech' | 'freighter';
export function vehicleKind(v: Ride): Kind {
  if (v === 'airship') return v;
  if (v.mech) return 'mech';
  if (v.freighter) return 'freighter';
  return v.variant === 'standard' ? v.type : v.variant;
}

/** Audio only. Three ratios fit the short acceleration runs in the game.
 * Separate up/down thresholds prevent hunting when speed hovers near a shift. */
export class Drivetrain {
  gear = 0;
  shift = 0;
  rev = 0;
  load = 0;
  private previous = 0;
  private acceleration = 0;
  private lockout = 0;
  private started = false;
  private stopping = false;

  update(dt: number, v: Vehicle, automatic: boolean) {
    const speed = Math.abs(v.speed), reverse = v.speed < -.1;
    const fraction = clamp(speed / v.spec.maxSpeed, 0, 1);
    const braking = v.braking || v.throttle * v.speed < -.08;
    // Physics advances in 60 Hz ticks. At 120 Hz every second render sees
    // zero change. Smooth before limiting to avoid losing half the load.
    if (this.started && dt > 0) this.acceleration = damp(this.acceleration,(speed-this.previous)/dt,16,dt);
    const jolt = this.started && this.previous-speed > Math.max(2.4, dt*v.spec.accel*3) && !v.afloat;
    this.previous = speed;
    const stop = this.stopping && speed < 1.6;
    if (braking && speed > 3) this.stopping = true;
    if (!braking || stop) this.stopping = false;

    const old = this.gear;
    this.lockout = Math.max(0, this.lockout-dt);
    if (reverse || !automatic || fraction < .22) this.gear = 0;
    else if (!this.lockout) {
      if (fraction > .69) this.gear = 2;
      else if (this.gear === 2 ? fraction < .54 : fraction > .37) this.gear = 1;
    }
    const shifted = this.started && this.gear > old;
    if (shifted) this.lockout = .26;
    this.shift = shifted ? 1 : damp(this.shift, 0, 16, dt);

    // A held pedal at the speed limit draws less power than a launch.
    // Opposing input brakes through zero before reverse can take load.
    const demand = braking ? 0 : Math.max(Math.abs(v.throttle), v.convoy ? fraction : 0);
    const effort = demand * (.62 + .38*clamp(this.acceleration/v.spec.accel, 0, 1));
    const load = clamp(effort + (v.tow ? .25*demand : 0) + .16*(1-v.mob)*demand, 0, 1);
    const ratio = this.gear === 0 ? 2.42 : this.gear === 1 ? 1.32 : .93;
    const wheel = fraction * (reverse ? 1.87 : automatic ? ratio : .91);
    const target = clamp(.81*wheel + .29*load - .1*this.shift, 0, 1);
    this.rev = this.started ? damp(this.rev, target, target>this.rev ? 16 : 11, dt) : target;
    this.load = this.started ? damp(this.load, load, 12, dt) : load;
    this.started = true;
    const turn = smoothstep(.43, 1, Math.abs(v.steer)) * smoothstep(.45, .98, fraction);
    const slip = Math.max(turn, braking ? smoothstep(1, 8, speed) : 0);
    return { speed, fraction, reverse, slip, shifted, stop, jolt };
  }
}

/** Select a few audible motors, with a small preference for existing voices
 * so two cars at similar distances don't repeatedly displace each other. */
export function traffic(scene: VehicleScene, active: ReadonlyMap<Ride, unknown>,
  x: number, y: number, z: number) {
  const choices: {v:Vehicle; score:number}[] = [];
  for (const v of scene.nearby ?? []) {
    if (v === scene.ride || !v.alive || v.parked ||
        !(v.driver || v.walker || v.alt > .5 || (v.convoy && Math.abs(v.speed) > .1))) continue;
    const d2 = (v.pos.x-x)**2 + (v.pos.y-y)**2 + (v.pos.z-z)**2;
    const range = v.spec.move === 'air' ? 145 : 78;
    if (d2 >= range*range) continue;
    const score = (d2 + 36) * (active.has(v) ? .72 : 1) / (Math.abs(v.speed) > 1 || v.alt > .5 ? 3 : 1);
    choices.push({v,score});
  }
  return choices.sort((a,b) => a.score-b.score).slice(0,3).map(c => c.v);
}
