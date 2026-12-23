import { Vector3 } from 'three/webgpu';
import { angleDiff, lerp } from '../core/math';
import type { Vehicle } from '../sim/Vehicle';

export type RidePose = Pick<Vehicle, 'pos'|'yaw'|'pitch'|'roll'|'speed'|'steer'|'wheelSpin'|'rotor'|'freighter'>;

function pose(): RidePose {
  return { pos:new Vector3(), yaw:0, pitch:0, roll:0, speed:0, steer:0, wheelSpin:0, rotor:0, freighter:false };
}

/** One render pose shared by the local camera, hull and every occupant.
 * Keep the simulation's vehicle untouched for contacts, aiming and replay. */
export class RideMotion {
  private readonly before=pose();
  private readonly frame=pose();
  private previous:Vehicle|null=null;
  private current:Vehicle|null=null;

  /** Called before EACH fixed tick, even when several run in one frame. */
  capture(v:Vehicle|null) {
    this.previous=v;
    if (!v) return;
    const p=this.before;
    p.pos.copy(v.pos);
    p.yaw=v.yaw; p.pitch=v.pitch; p.roll=v.roll;
    p.speed=v.speed; p.steer=v.steer;
    p.wheelSpin=v.wheelSpin; p.rotor=v.rotor;
  }

  /** Also sample on frames with no simulation tick. Never sweep a teleport. */
  sample(v:Vehicle|null, alpha:number) {
    const p=this.before, out=this.frame;
    this.current=null;
    if (!v || v!==this.previous || !v.alive || p.pos.distanceToSquared(v.pos)>4) {
      this.previous=null;
      return;
    }
    this.current=v;
    out.pos.lerpVectors(p.pos,v.pos,alpha);
    out.yaw=p.yaw+angleDiff(p.yaw,v.yaw)*alpha;
    out.pitch=lerp(p.pitch,v.pitch,alpha);
    out.roll=lerp(p.roll,v.roll,alpha);
    out.speed=lerp(p.speed,v.speed,alpha);
    out.steer=lerp(p.steer,v.steer,alpha);
    out.wheelSpin=lerp(p.wheelSpin,v.wheelSpin,alpha);
    out.rotor=lerp(p.rotor,v.rotor,alpha);
    out.freighter=v.freighter;
  }

  pose(v:Vehicle):RidePose { return v===this.current ? this.frame : v; }
}
