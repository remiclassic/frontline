import { Euler, Quaternion, Vector3, type Group } from 'three/webgpu';
import { clamp, smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';

const orientation = new Euler(0,0,0,'YXZ');
const hull = new Quaternion();
const up = new Vector3(0,1,0);

/** Local root offsets measured from the meshes in VehicleView. Open positions
 * include room for a seated pelvis 50 cm above the root (56.5 on the bike).
 * Closed vehicles have solid cabs, so the last visible point is their entry
 * step or sill. Keeping the body outside it avoids ears through the roof. */
function mount(v: Vehicle, i: number, side: number, p: Vector3) {
  const pair = i%2 ? 1 : -1;
  switch (v.variant) {
    case 'sidecar':
      p.set(i ? .45 : -.45, i ? .27 : .47, i ? .29 : .17);
      return true;
    case 'amphibian':
      if (i < 2) { p.set(side*1.21,.66,-.87); return false; }
      p.set(pair*.55,1.04,i < 4 ? .28 : 1.28);
      return true;
    case 'train': p.set(side*1.43,1.05,.78+Math.floor(i/2)*1.15); return false;
    case 'airship': p.set(side*1.35,.67,1.48); return false;
    case 'plane': p.set(side*.82,1.18,.35); return false;
    case 'recovery': p.set(side*1.21,.64,-1.33); return false;
  }
  switch (v.type) {
    case 'atv': p.set(0,.57,i ? .66 : 0); return true;
    case 'boat':
      if(v.freighter){
        if(!i)p.set(0,1.53,-3.36);
        else p.set(pair*1.77,1.5,-2+Math.floor((i-1)/2)*1.17);
        return true;
      }
      if (!i) { p.set(side*1.11,.83,.88); return false; }
      if (i===1) p.set(.41,.70,2.55);
      else p.set(-1.14,.61,i===2 ? 2.5 : -.82);
      return true;
    case 'rover': p.set(side*1.02,.65,i<2 ? -.1 : .89); break;
    case 'heli': p.set(side*1.18,.63,.19); break;
    case 'truck': p.set(side*1.28,.65,i<2 ? -2.05 : 2.83); break;
    case 'medic':
      if (i<2) p.set(side*1.23,.65,-1.78);
      else p.set(pair*.56,.83,2.84);
      break;
    case 'tank': p.set(side*1.96,1.15,.81); break;
    case 'apc': p.set(side*1.78,1.18,1.74); break;
  }
  return false;
}

/** Render-only handover. The simulation owns seat reservations, position and
 * dismount clearance throughout. A seat change starts from the pose currently
 * on screen, even while the previous transition is in flight. */
export class SeatMotion {
  private spawn = -1;
  private vehicle: Vehicle | null = null;
  private seat = -1;
  private open = false;
  private side = 1;
  private progress = 1;
  private duration = .4;
  private arc = 0;
  private fromSeat = 0;
  private viaRear = false;
  private readonly corner = new Vector3();
  private readonly from = new Vector3();
  private readonly fromRotation = new Quaternion();
  private readonly last = new Vector3();
  private readonly lastRotation = new Quaternion();
  private readonly local = new Vector3();
  private readonly target = new Vector3();
  private readonly rotation = new Quaternion();
  seated = 0;

  update(s: Soldier, root: Group, dt: number, chassis?: Group) {
    const v = s.vehicle;
    const fresh = s.spawnCount!==this.spawn || dt>.25 || s.state==='dead' || s.knockdownT>0;
    const switching = !!v && v===this.vehicle && s.seat!==this.seat;
    const changed = switching || v!==this.vehicle;
    this.spawn = s.spawnCount;
    if (fresh) this.progress=1;
    if (!v && !changed && this.progress===1) {
      this.last.copy(root.position);
      this.lastRotation.copy(root.quaternion);
      this.seated=0;
      return false;
    }
    if (changed && !fresh) {
      this.from.copy(this.last);
      this.fromRotation.copy(this.lastRotation);
      this.fromSeat=this.seated;
      const rearExit=!v && this.vehicle?.type==='medic' && this.seat>=2 && this.progress===1;
      this.viaRear=!!rearExit || (v?.type==='medic' && s.seat>=2);
      // A closed vehicle can discharge on the opposite side. Use the actual
      // exit side so the character never crosses a solid cabin on departure.
      if (!v && !this.open && this.vehicle && this.progress===1) {
        const old=this.vehicle;
        const side=Math.sign((s.pos.x-old.pos.x)*Math.cos(old.yaw)-(s.pos.z-old.pos.z)*Math.sin(old.yaw)) || this.side;
        mount(old,this.seat,side,this.from);
        this.fromRotation.setFromEuler(orientation.set(old.pitch,old.yaw,old.roll,'YXZ'));
        this.from.applyQuaternion(this.fromRotation).add(old.pos);
        if (!rearExit) this.fromRotation.multiply(hull.setFromAxisAngle(up, side*Math.PI/2));
      }
      if (this.viaRear) {
        // A stretcher loaded from a flank has to clear the back corner of the
        // box body first. Route around that corner instead of cutting across it.
        const van=v ?? this.vehicle!;
        const p=v ? this.from : root.position;
        const x=(p.x-van.pos.x)*Math.cos(van.yaw)-(p.z-van.pos.z)*Math.sin(van.yaw);
        const z=(p.x-van.pos.x)*Math.sin(van.yaw)+(p.z-van.pos.z)*Math.cos(van.yaw);
        if (Math.abs(x)<1.08 || z>2.6) this.viaRear=false;
        else {
          this.corner.set(Math.sign(x)*2.26,.67,4.18);
          this.corner.applyQuaternion(hull.setFromEuler(orientation.set(van.pitch,van.yaw,van.roll,'YXZ'))).add(van.pos);
        }
      }
      this.duration = switching ? .32 : this.viaRear ? .62 : v ? .48 : .36;
      this.arc = switching ? .115 : v ? .31 : .16;
      this.progress = 0;
    }
    if (v) {
      if (changed || fresh) {
        const localX = (this.last.x-v.pos.x)*Math.cos(v.yaw)-(this.last.z-v.pos.z)*Math.sin(v.yaw);
        this.side = fresh || Math.abs(localX)<.01 ? (s.seat%2 ? 1 : -1) : Math.sign(localX);
        const wasOpen = this.open;
        this.open = mount(v,s.seat,this.side,this.local);
        if (switching && !wasOpen && !this.open) this.progress=1;
      }
      hull.setFromEuler(orientation.set(v.pitch,v.yaw,v.roll,'YXZ'));
      this.rotation.copy(hull);
      this.target.copy(this.local);
      if (chassis) {
        this.target.applyQuaternion(chassis.quaternion).add(chassis.position);
        this.rotation.multiply(chassis.quaternion);
      }
      this.target.applyQuaternion(hull).add(v.pos);
      if ((!this.open && !(v.type==='medic' && s.seat>=2)) || (v.type==='boat' && s.seat>1))
        this.rotation.multiply(hull.setFromAxisAngle(up, this.open ? -Math.PI/2 : this.side*Math.PI/2));
    } else {
      this.target.copy(root.position);
      this.rotation.copy(root.quaternion);
    }
    this.vehicle=v; this.seat=s.seat;
    // A distant embark order, emergency ejection or teleport has no short
    // path to animate. Never drag a body across the terrain to catch up.
    if (this.progress<1) {
      const distance=this.from.distanceTo(this.target);
      if (distance > 4.5 || Math.abs(this.from.y-this.target.y)>2) this.progress=1;
      else this.progress=clamp(this.progress+dt/this.duration,0,1);
    }
    const u=smoothstep(0,1,this.progress);
    this.seated=this.fromSeat*(1-u)+(v ? u : 0);
    if (this.progress<1) {
      if (this.viaRear) {
        root.position.copy(this.from).multiplyScalar((1-u)**2)
          .addScaledVector(this.corner,2*u*(1-u)).addScaledVector(this.target,u*u);
      } else root.position.lerpVectors(this.from,this.target,u);
      root.position.y+=this.arc*Math.sin(Math.PI*u);
      root.quaternion.slerpQuaternions(this.fromRotation,this.rotation,u);
    } else if (v) {
      root.position.copy(this.target);
      root.quaternion.copy(this.rotation);
    }
    this.last.copy(root.position);
    this.lastRotation.copy(root.quaternion);
    return s.state!=='dead' && (!v || v.alive) && (this.progress<1 || (!!v && this.open));
  }
}
