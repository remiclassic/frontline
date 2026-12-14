import { Euler, Quaternion, Vector3, type Group } from 'three/webgpu';
import { clamp, smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import type { RidePose } from './RideMotion';
import { gunnerPivot, seatLayout } from './SeatLayout';

const orientation = new Euler(0,0,0,'YXZ');
const hull = new Quaternion(), inverse = new Quaternion();
const origin = new Vector3(), up = new Vector3(0,1,0);

/** Chassis-space seat root and yaw shared by the rider and the camera. */
export function seatTransform(v: Vehicle, i: number, out: Vector3, yaw=v.yaw): number {
  const seat = seatLayout(v,i);
  out.set(seat.x, seat.y, seat.z);
  if (!seat.swivel) return seat.yaw;
  const pivot = gunnerPivot(v), turn = v.turretYaw - yaw;
  const dx = seat.x - pivot.x, dz = seat.z - pivot.z, c = Math.cos(turn), sn = Math.sin(turn);
  out.x = pivot.x + dx*c + dz*sn;
  out.z = pivot.z - dx*sn + dz*c;
  return seat.yaw + turn;
}

/** Render-only handover. Simulation owns seat reservations and dismount clearance.
 * Board and change seats in chassis space so a moving cabin cannot leave a rider
 * behind. Dismount in world space, starting at the last displayed transform. */
export class SeatMotion {
  private spawn = -1;
  private vehicle: Vehicle | null = null;
  private seat = -1;
  private progress = 1;
  private duration = .4;
  private arc = 0;
  private fromSeat = 0;
  private viaRear = false;
  private readonly corner = new Vector3();
  private readonly doorway = new Vector3();
  private readonly from = new Vector3();
  private readonly fromRotation = new Quaternion();
  private readonly last = new Vector3();
  private readonly lastRotation = new Quaternion();
  private readonly target = new Vector3();
  private readonly rotation = new Quaternion();
  seated = 0;

  /** A passenger lifted by another actor may be above the collision root. */
  remember(root:Group){
    this.last.copy(root.position);
    this.lastRotation.copy(root.quaternion);
  }

  update(s: Soldier, root: Group, dt: number, chassis?: Group, ride?: RidePose) {
    const v = s.vehicle;
    const fresh = s.spawnCount!==this.spawn || dt>.25 || s.state==='dead' || s.knockdownT>0;
    const switching = !!v && v===this.vehicle && s.seat!==this.seat;
    const changed = switching || v!==this.vehicle;
    this.spawn = s.spawnCount;
    if (fresh) this.progress=1;
    if (!v && !changed && this.progress===1) {
      this.remember(root);
      this.seated=0;
      return false;
    }

    if (v) {
      if (s.seat<0 || s.seat>=v.seats.length) return false;
      // Keep the freighter deck horizontal, just as VehicleView does.
      const pose = ride ?? v;
      hull.setFromEuler(orientation.set(v.freighter ? 0 : pose.pitch, pose.yaw, v.freighter ? 0 : pose.roll,'YXZ'));
      origin.copy(pose.pos);
      if (chassis) {
        origin.copy(chassis.position).applyQuaternion(hull).add(pose.pos);
        hull.multiply(chassis.quaternion);
      }
      this.rotation.setFromAxisAngle(up, seatTransform(v,s.seat,this.target,pose.yaw));
    } else {
      this.target.copy(root.position);
      this.rotation.copy(root.quaternion);
    }
    if (changed && !fresh) {
      this.from.copy(this.last);
      this.fromRotation.copy(this.lastRotation);
      if (v) {
        inverse.copy(hull).invert();
        this.from.sub(origin).applyQuaternion(inverse);
        this.fromRotation.premultiply(inverse);
      }
      const rearExit = !v && this.vehicle?.type==='medic' && this.seat>=2 && this.progress===1;
      this.viaRear = !!rearExit || (!switching && v?.type==='medic' && s.seat>=2);
      if (this.viaRear) {
        // The medic's bench is reached from behind the back corner of the van.
        const van=v ?? this.vehicle!;
        const x=v ? this.from.x : (s.pos.x-van.pos.x)*Math.cos(van.yaw)-(s.pos.z-van.pos.z)*Math.sin(van.yaw);
        const z=v ? this.from.z : (s.pos.x-van.pos.x)*Math.sin(van.yaw)+(s.pos.z-van.pos.z)*Math.cos(van.yaw);
        if (Math.abs(x)<1.08 || z>2.6) this.viaRear=false;
        else {
          this.corner.set(Math.sign(x)*2.45,.67,4.18);
          this.doorway.set(0,.91,3.35);
          if (!v) {
            hull.setFromEuler(orientation.set(van.pitch,van.yaw,van.roll,'YXZ'));
            this.corner.applyQuaternion(hull).add(van.pos);
            this.doorway.applyQuaternion(hull).add(van.pos);
          }
        }
      }
      this.duration = switching ? .32 : this.viaRear ? .65 : v ? .48 : .36;
      this.arc = switching ? .115 : v ? .31 : .16;
      this.fromSeat = this.seated;
      this.progress = 0;
    }
    this.vehicle=v; this.seat=s.seat;
    if (this.progress<1) {
      // Distant embark orders or teleports have no short path to animate.
      if (this.from.distanceToSquared(this.target)>5.5**2 || Math.abs(this.from.y-this.target.y)>2.5) this.progress=1;
      else this.progress=clamp(this.progress+dt/this.duration,0,1);
    }
    const u=smoothstep(0,1,this.progress);
    this.seated=this.fromSeat*(1-u)+(v ? u : 0);
    if (this.progress<1) {
      if (this.viaRear) {
        const t=v ? u : 1-u;
        if (t<.58) {
          const k=t/.58;
          root.position.copy(v ? this.from : this.target).multiplyScalar((1-k)**2)
            .addScaledVector(this.corner,2*k*(1-k)).addScaledVector(this.doorway,k*k);
        } else root.position.lerpVectors(this.doorway,v ? this.target : this.from,(t-.58)/.42);
      } else root.position.lerpVectors(this.from,this.target,u);
      root.position.y+=this.arc*Math.sin(Math.PI*u);
      root.quaternion.slerpQuaternions(this.fromRotation,this.rotation,u);
    } else if (v) {
      root.position.copy(this.target);
      root.quaternion.copy(this.rotation);
    }
    if (v) {
      root.position.applyQuaternion(hull).add(origin);
      root.quaternion.premultiply(hull);
    }
    this.remember(root);
    return s.state!=='dead' && (!v || v.alive) && (this.progress<1 || !!v);
  }
}
