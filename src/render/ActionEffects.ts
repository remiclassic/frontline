import { clamp, smoothstep, TAU } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import { WATER_Y } from '../world/Layout';
import type { Effects } from './Effects';

const GOLD = 0xffd78e;
const CREAM = 0xffedc6;
const MINT = 0x9cecd7;
const VIOLET = 0xbcc8fa;

interface Movement {
  air: boolean;
  relaunch: boolean;
  dodge: boolean;
  slide: boolean;
}

interface Ride {
  x: number;
  z: number;
  distance: number;
  fast: boolean;
  skid: boolean;
}

/** Short cues around the actor, using the same pools as combat and ambient effects. */
export class ActionEffects {
  private actors = new WeakMap<Soldier, Movement>();
  private rides = new WeakMap<Vehicle, Ride>();

  constructor(private readonly fx: Pick<Effects, 'accent' | 'spawn'>, private readonly density: () => number) {}

  clear() {
    this.actors = new WeakMap();
    this.rides = new WeakMap();
  }

  /** Take the wall normal at the instant of contact, before the launch
   * carries the foot clear. Keep the spray on the player's side. */
  wallContact(s:Soldier,kick:boolean,reduced:boolean) {
    if(reduced||this.density()<=0)return;
    const {wallSide,wallForward}=s.gait,c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    const nx=-wallSide*c+wallForward*sn,nz=wallSide*sn+wallForward*c;
    const x=s.pos.x-.38*nx,y=s.pos.y+.36,z=s.pos.z-.38*nz;
    if(kick)this.fx.accent('slash',x,y,z,.7,MINT,nx,0,nz);
    const count=Math.ceil((kick?5:2)*Math.min(1,this.density()));
    for(let i=0;i<count;i++){
      const out=.58+.16*i,across=(i%2?-.47:.47)*(1+.27*i);
      this.fx.spawn(x,y,z,nx*out+nz*across,.42+.18*i,nz*out-nx*across,
        .28+.03*i,.055,.012,CREAM,kick?MINT:GOLD,3.7,1.3,.73);
    }
  }

  track(s: Soldier, reduced: boolean) {
    if (reduced || s.state !== 'alive' || s.vehicle || s.swimming || s.climbing || s.draggedBy) {
      this.actors.delete(s);
      return;
    }
    const gait = s.gait;
    const air = s.airborne, relaunch = air && Number.isFinite(gait.relaunchTime);
    const dodge = (air ? Math.max(gait.kick,gait.dive) : gait.dodge) > .04, slide = gait.slide > .14;
    const previous = this.actors.get(s);
    if (!previous) {
      this.actors.set(s, { air, relaunch, dodge, slide });
      return;
    }
    const { x, y, z } = s.pos;
    const foreX = -Math.sin(s.yaw), foreZ = -Math.cos(s.yaw);
    if ((air && !previous.air && gait.vy > 1.2) || (relaunch && !previous.relaunch)) {
      const color = relaunch ? VIOLET : MINT;
      const lift = relaunch ? .24 : .07;
      this.fx.accent('ring', x, y + lift, z, relaunch ? .95 : .53, color, 0, 1, 0);
      this.motes(x, y + lift, z, relaunch ? 7 : 4, color, .44, .7);
    }
    if (!air && previous.air && gait.landing > .26) {
      const slam=gait.dive>.08;
      this.fx.accent('ring', x, y + .045, z, slam?1.58:.44+gait.landing*.67, slam?GOLD:CREAM, 0, 1, 0);
      if(slam)this.motes(x,y+.085,z,9,GOLD,.39,1.23);
    }
    if (dodge && !previous.dodge) {
      const rightX = -foreZ, rightZ = foreX;
      const dx = air ? gait.vx / Math.max(1,gait.speed) : foreX * gait.dodgeForward + rightX * gait.dodgeSide;
      const dz = air ? gait.vz / Math.max(1,gait.speed) : foreZ * gait.dodgeForward + rightZ * gait.dodgeSide;
      this.fx.accent('slash', x - dx * .28, y + (air ? .34 : .22), z - dz * .28,
        .88, air ? VIOLET : MINT, dx * .35, gait.dive > .04 ? 0 : 1, dz * .35);
      this.fx.spawn(x - dx * .39, y + .19, z - dz * .39,
        -dx * 1.7, .42, -dz * 1.7, .33, .09, .025, CREAM, MINT, .4, 2, .8);
    }
    if (slide && !previous.slide) {
      this.fx.accent('slash', x - foreX * .28, y + .10, z - foreZ * .28, .66, GOLD, 0, 1, 0);
    }
    previous.air = air; previous.relaunch = relaunch; previous.dodge = dodge; previous.slide = slide;
  }

  ride(v: Vehicle, y: number, reduced: boolean) {
    if (reduced || !v.alive) {
      this.rides.delete(v);
      return;
    }
    const { x, z } = v.pos;
    const previous = this.rides.get(v);
    if (!previous) {
      this.rides.set(v, { x, z, distance: 0, fast: false, skid: false });
      return;
    }
    const traveled = Math.hypot(x - previous.x, z - previous.z);
    previous.x = x; previous.z = z;
    if (traveled > 6) {
      previous.distance = 0; previous.fast = previous.skid = false;
      return;
    }
    const speed = Math.abs(v.speed);
    const ratio = speed / v.spec.maxSpeed;
    const water = v.spec.move === 'water' || v.afloat;
    const air = v.spec.move === 'air';
    const fast = speed > 5 && ratio > (previous.fast ? .57 : .68);
    const skid = !air && !water && speed > 4.8 && (v.braking || Math.abs(v.steer) > .67);
    const direction = Math.sign(v.speed);
    const sideX = Math.cos(v.yaw), sideZ = -Math.sin(v.yaw);
    const rearX = x + Math.sin(v.yaw) * direction * v.spec.hz * .79;
    const rearZ = z + Math.cos(v.yaw) * direction * v.spec.hz * .79;

    previous.distance = fast ? previous.distance + traveled : 0;
    if (skid && !previous.skid) {
      const side = v.steer < 0 ? -1 : 1;
      this.fx.accent('slash', rearX + sideX * v.spec.hx * side, y + .19,
        rearZ + sideZ * v.spec.hx * side, .72, GOLD, 0, 1, 0);
    }
    if (fast && previous.distance >= (air ? 4.2 : 2.7)) {
      previous.distance = 0;
      if (water) {
        this.fx.accent('ring', rearX, WATER_Y + .075, rearZ, .77 + .6 * ratio, MINT, 0, 1, 0);
      } else if (air) {
        const side = Math.floor(v.wheelSpin + x + z) % 2 === 0 ? 1 : -1;
        const spread = v.spec.hx * 1.16;
        this.fx.accent('slash', rearX + sideX * spread * side, y + .39,
          rearZ + sideZ * spread * side, .65 + .26 * ratio, VIOLET, sideX, .38, sideZ);
      } else if (skid) {
        this.fx.spawn(rearX, y + .13, rearZ, sideX * .75, .65, sideZ * .75,
          .32, .105, .015, GOLD, CREAM, 3.6, 1.2, .95);
      }
    }
    previous.fast = fast; previous.skid = skid;
  }

  reward(x: number, y: number, z: number, color: number, strength: number, reduced: boolean) {
    const size = clamp(strength, .35, 2.8);
    this.fx.accent('star', x, y + .54, z, size * .45, color);
    if (reduced) return;
    this.fx.accent('ring', x, y + .08, z, size * .9, color, 0, 1, 0);
    this.motes(x, y + .16, z, 9, color, .55 + size * .25, size);
  }

  private motes(x: number, y: number, z: number, count: number, color: number, life: number, strength: number) {
    const amount = Math.max(2, Math.round(count * Math.min(1, this.density())));
    for (let i = 0; i < amount; i++) {
      const angle = (i + .2) * TAU / amount;
      const dx = Math.cos(angle), dz = Math.sin(angle);
      const drift = (.6 + .82 * (i % 3) / 2) * strength;
      const rise = (.74 + smoothstep(0, amount, i) * .95) * strength;
      this.fx.spawn(x + dx * .15, y, z + dz * .15, dx * drift, rise, dz * drift,
        life - .07 * (i % 3), .08, .018, i % 3 === 0 ? CREAM : color, color, .9, 1.35, .9);
    }
  }
}
