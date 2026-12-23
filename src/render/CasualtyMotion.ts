import { Quaternion, Vector3, type Group } from 'three/webgpu';
import { clamp, smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';

/** A simulation handover can move a casualty a full body height in one
 * tick. Carry the last displayed transform into the new support frame.
 * Retarget even during an unfinished pickup or release. */
export class CasualtyMotion {
  private mode=-1;
  private spawn=-1;
  private age=0;
  private duration=0;
  private readonly last=new Vector3();
  private readonly orientation=new Quaternion();
  private readonly offset=new Vector3();
  private readonly twist=new Quaternion();

  update(s:Soldier,root:Group,dt:number,reset=false) {
    const carrier=s.draggedBy;
    const mode=carrier?(carrier.carrying?2:1):0;
    if(mode===2&&carrier){
      root.position.copy(carrier.pos);
      root.position.y+=(carrier.crouch?.92:1.32)+Math.sin(carrier.walkPhase*2)*.018*Math.min(1,carrier.gait.speed/3);
      root.rotation.set(0,carrier.yaw+Math.PI/2,-.092,'YXZ');
      root.position.x+=Math.sin(carrier.yaw)*.103;
      root.position.z+=Math.cos(carrier.yaw)*.103;
    }else if(carrier){
      root.rotation.y=Math.atan2(carrier.pos.x-s.pos.x,carrier.pos.z-s.pos.z)+(s.id%2?0:Math.PI);
    }
    if(reset||this.mode<0||s.spawnCount!==this.spawn||dt>.25||s.vehicle||
        this.last.distanceToSquared(root.position)>4.5**2){
      this.duration=0;
    }else if(mode!==this.mode){
      this.offset.subVectors(this.last,root.position);
      this.twist.copy(root.quaternion).invert().multiply(this.orientation);
      this.duration=clamp(.24+this.offset.length()*.133,.28,.66);
      this.age=0;
    }
    this.spawn=s.spawnCount;
    this.mode=mode;
    if(this.age<this.duration){
      this.age=Math.min(this.duration,this.age+dt);
      const u=smoothstep(0,this.duration,this.age);
      root.position.addScaledVector(this.offset,1-u);
      root.position.y+=4*u*(1-u)*.045;
      this.orientation.copy(root.quaternion).multiply(this.twist);
      root.quaternion.slerp(this.orientation,1-u);
    }
    this.last.copy(root.position);
    this.orientation.copy(root.quaternion);
  }
}
