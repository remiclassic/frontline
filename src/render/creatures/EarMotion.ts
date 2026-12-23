import * as T from 'three/webgpu';
import type { SoundCues } from '../../audio/SoundCues';
import { clamp, smoothstep } from '../../core/math';
import type { Soldier } from '../../sim/Soldier';
import { ClothFollow } from '../ClothFollow';
import { hash } from './Sculpt';

const up=new T.Vector3(0,1,0), inverse=new T.Quaternion();
const direction=new T.Vector3(), target=new T.Vector3();

/** Local pitch, swivel and cant around the sockets. Keep the source in world
 * space through the listening beat so a turning head can catch up to the ears. */
export class EarMotion {
  private readonly joints=[new ClothFollow(),new ClothFollow()];
  private readonly source=new T.Vector3();
  private readonly next:number[];
  private age=Infinity;
  private strength=0;
  private last=0;
  private lastTime?:number;

  constructor(private readonly seed:number){
    this.next=[1+hash(seed+5)*4,2+hash(seed+9)*5];
  }

  step(s:Soldier,head:T.Object3D,t:number,dt:number,sounds:SoundCues|undefined,
    mobility:number,rest:number,turn:number,enabled:boolean){
    const {x,y,z}=s.pos;
    const seek=this.lastTime!==undefined&&(t<this.lastTime||t-this.lastTime>.25);
    this.lastTime=t;
    if(!enabled||seek||dt>.25||dt<0){
      this.age=Infinity;
      target.set(0,0,0);
      for(const joint of this.joints)joint.reset(target);
      return;
    }
    if(dt===0)return;
    this.age=sounds?this.age+dt:Infinity;
    const cue=sounds?.loudest(x,y,z);
    // A run of footsteps shouldn't keep restarting the startle reflex.
    if(cue&&cue.id!==this.last&&(this.age>.34||cue.strength>this.strength+.21)){
      this.last=cue.id;
      this.age=0;
      this.strength=cue.strength;
      this.source.set(cue.x,cue.y,cue.z);
    }
    const hold=.18+.29*this.strength;
    let side=0,rear=0,height=0;
    if(this.age<hold+.45){
      const spine=head.parent!, hips=spine.parent!;
      inverse.setFromAxisAngle(up,s.yaw).multiply(hips.quaternion).multiply(spine.quaternion).multiply(head.quaternion).invert();
      direction.subVectors(this.source,s.pos);
      direction.y-=hips.position.y+spine.position.y+head.position.y+.14;
      direction.applyQuaternion(inverse).normalize();
      side=direction.x;
      rear=Math.max(0,direction.z);
      height=direction.y;
    }
    const flex=.63+mobility*1.65;
    for(let i=0;i<2;i++){
      const sign=i?-1:1, near=side*sign;
      const age=this.age-.065*Math.max(0,-near);
      const listen=age<0?0:(1-smoothstep(hold,hold+.38,age))*Math.sqrt(this.strength)*(1+.42*near);
      const flinch=age>=0&&age<.077?smoothstep(.54,.94,this.strength):0;
      this.next[i]-=dt;
      if(this.next[i]<-.12)this.next[i]=2.3+hash(this.seed*3+i+Math.floor(t))*4.7;
      const twitch=this.next[i]<0?Math.sin(-this.next[i]*Math.PI/.12):0;
      const phase=t*(i?2.17:1.83)+this.seed*2.41+i*4;
      const scan=(.54*Math.sin(phase)+.46*Math.sin(phase*.49+1.3))*rest;
      const free=1-Math.min(1,listen);
      // Prick forward, then fan toward the sound. The outer ear leads and
      // the other keeps some forward coverage even for a sound from behind.
      target.set(
        (.066*scan-.28*twitch*rest)*free+(.075+.27*rear+.1*height-.14*near)*listen-.28*flinch,
        (.19*scan+sign*.34*twitch*rest)*free-(.63*side+sign*.76*rear)*listen-.031*turn,
        sign*((.103*scan-.24*twitch*rest)*free+(.12-.38*near-.24*rear)*listen-.16*flinch)-.023*turn
      ).multiplyScalar(flex);
      this.joints[i].step(target,dt,(i?27:30)-mobility*18,.59);
    }
  }

  apply(ear:T.Object3D,i:number,weight:number){
    const angle=this.joints[i].value;
    ear.rotation.x+=weight*angle.x;
    ear.rotation.y+=weight*clamp(angle.y,-1.25,1.25);
    ear.rotation.z+=weight*angle.z;
  }
}
