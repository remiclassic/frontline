import { Quaternion, Vector3 } from 'three/webgpu';
import { clamp, TAU } from '../../core/math';
import type { Soldier } from '../../sim/Soldier';
import { clips as original } from './ualData';
import { extra } from './ualExtra';
import { runs } from './runData';
const clips={...extra,...original};

export type MotionClip = keyof typeof clips;
export const motionClips = Object.keys(clips) as MotionClip[];
// Pelvis xyz, chest xyzw, then per side upper arm, forearm, palm xyzw,
// ankle relative to hip, thigh direction and toe direction. All in rig axes.
// Crouch also stores absolute hip and head orientation relative to bind.
const cache=new Map<MotionClip,Float32Array>();
export function clipSeconds(key:MotionClip){return (frames(key).length/(key.startsWith("Crouch_")?53:45)-1)/30;}
function frames(key:MotionClip){
  let data=cache.get(key);
  if(!data){
    const bytes=atob(clips[key]);
    data=new Float32Array(bytes.length/2);
    for(let i=0;i<data.length;i++){
      const bits=bytes.charCodeAt(i*2)|(bytes.charCodeAt(i*2+1)<<8);
      data[i]=(bits<<16>>16)/16000;
    }
    cache.set(key,data);
  }
  return data;
}
const sample=new Vector3(), target=new Vector3(), rotation=new Quaternion();
const down=new Vector3(0,-1,0),toeAxis=new Vector3(0,-.51,-Math.sqrt(1-.51*.51));
class Side {
  readonly upper=new Vector3();
  readonly lower=new Vector3();
  readonly palm=new Quaternion();
  readonly ankle=new Vector3();
  readonly knee=new Vector3();
  readonly toe=new Vector3();

  reach(hand:Vector3,shoulder:Vector3,arm:number,fore:number,weight:number,clearance=0){
    target.copy(shoulder).addScaledVector(this.upper,arm).addScaledVector(this.lower,fore);
    if(clearance)target.x=Math.sign(shoulder.x)*Math.max(Math.abs(target.x),Math.abs(shoulder.x)+clearance);
    hand.lerp(target,weight);
  }

  // Transport the source palm with the solved forearm. A different arm
  // length or elbow pole must not leave the wrist twisted in world space.
  wrist(upper:Quaternion,lower:Quaternion){
    rotation.multiplyQuaternions(upper,lower);
    target.set(0,-1,0).applyQuaternion(rotation);
    return rotation.setFromUnitVectors(this.lower,target).multiply(this.palm);
  }

  arm(chest:Quaternion,upper:Quaternion,lower:Quaternion,weight:number){
    // Recreate the source's actor-space bone rotations before converting
    // to the fox's local axes. This retains the original elbow path.
    target.copy(this.upper).applyQuaternion(chest);
    rotation.copy(chest).invert();
    upper.slerp(other.setFromUnitVectors(down,target).premultiply(rotation),weight);
    target.copy(this.lower).applyQuaternion(chest);
    rotation.multiplyQuaternions(chest,upper).invert();
    lower.slerp(other.setFromUnitVectors(down,target).premultiply(rotation),weight);
  }

  leg(hip:Quaternion,thigh:Quaternion,shin:Quaternion,boot:Quaternion,weight:number){
    rotation.copy(hip).invert();
    thigh.slerp(other.setFromUnitVectors(down,this.knee).premultiply(rotation),weight);
    rotation.multiplyQuaternions(hip,thigh).invert();
    // Subtract the mannequin's thigh vector to recover the shin direction.
    target.copy(this.ankle).addScaledVector(this.knee,-.40031).normalize();
    shin.slerp(other.setFromUnitVectors(down,target).premultiply(rotation),weight);
    rotation.premultiply(other.copy(shin).invert());
    boot.slerp(other.setFromUnitVectors(toeAxis,this.toe).premultiply(rotation),weight);
  }
}
export class LibraryPose {
  readonly pelvis=new Vector3();
  readonly chest=new Quaternion();
  readonly hipRotation=new Quaternion();
  readonly headRotation=new Quaternion();
  readonly sides=[new Side(),new Side()];
  key:MotionClip='Idle_Loop';
  private ready=false;
  private blend=1;
  weight=0;

  private sampleId='';
  read(key:MotionClip,time:number,dt:number,loop=key.endsWith('_Loop'),external?:{id:string;data:Float32Array}){
    const crouching=key.startsWith('Crouch_'),width=crouching?53:45;
    const data=external?.data??frames(key), end=data.length/width-1;
    const frame=loop?((time*30)%end+end)%end:clamp(time*30,0,end);
    const a=Math.floor(frame)*width,b=Math.ceil(frame)*width,f=frame%1;
    const id=external?.id??key;
    if(id!==this.sampleId&&this.ready)this.blend=0;
    this.sampleId=id;
    this.key=key;
    this.blend=Math.min(1,this.blend+dt*8);
    const k=this.blend===1?1:1-Math.exp(-dt*26);
    function vector(out:Vector3,o:number){
      target.fromArray(data,a+o).lerp(sample.fromArray(data,b+o),f);
      out.lerp(target,k);
    }
    function quat(out:Quaternion,o:number){
      rotation.fromArray(data,a+o).normalize().slerp(other.fromArray(data,b+o).normalize(),f);
      out.slerp(rotation,k);
    }
    vector(this.pelvis,0);quat(this.chest,3);
    if(crouching){quat(this.hipRotation,45);quat(this.headRotation,49);}
    for(let i=0;i<2;i++){
      const s=this.sides[i],o=7+i*19;
      vector(s.upper,o);vector(s.lower,o+3);quat(s.palm,o+6);
      vector(s.ankle,o+10);vector(s.knee,o+13);vector(s.toe,o+16);
      s.lower.normalize();s.upper.normalize();s.knee.normalize();s.toe.normalize();
    }
    this.ready=true;
  }

  // Keep the upper body free to aim. Sample each leg in actor space on
  // the distance clock, interpolating sectors across diagonal changes.
  direction(s:Soldier){
    const g=s.gait;
    const sector=(Math.atan2(g.lateral,g.forward)*4/Math.PI+8)%8;
    const i=Math.floor(sector),alpha=sector-i;
    const phase=(s.walkPhase/TAU%1+1)%1*18;
    const frame=Math.floor(phase),fraction=phase-frame;
    const bank=s.holstered||s.sprinting?running:strafing;
    const a=runs[bank[i]],b=runs[bank[(i+1)%8]];
    function channel(j:number){
      const x=a[frame][j]*(1-fraction)+a[frame+1][j]*fraction;
      const y=b[frame][j]*(1-fraction)+b[frame+1][j]*fraction;
      return (x+(y-x)*alpha)/10000;
    }
    for(let side=0;side<2;side++){
      const limb=this.sides[side],o=side*9;
      limb.ankle.set(channel(o),channel(o+1),channel(o+2));
      limb.knee.set(channel(o+3),channel(o+4),channel(o+5)).normalize();
      limb.toe.set(channel(o+6),channel(o+7),channel(o+8)).normalize();
    }
  }

  locomotion(s:Soldier,t:number,dt:number,move:number,stroke:number,drive:number){
    const g=s.gait;
    // Gait zero is right touchdown. UAL clips start on different feet.
    const cycle=s.walkPhase/TAU;
    this.weight=1;
    if(s.vaulting)return this.read('ClimbUp_1m',s.vaultPhase*20/30,dt);
    if(g.mode==='slide'){
      const p=g.slidePhase;
      if(p<.32)return this.read('Slide_Start',p/.32*25/30,dt);
      if(p<.72)return this.read('Slide_Loop',(p-.32)*.8,dt);
      return this.read('Slide_Exit',(p-.72)/.28*.5,dt);
    }
    if((s.carrying||s.hauling)&&!s.airborne)return this.read('Walk_Carry_Loop',cycle*2,dt);
    switch(g.mode){
      case 'walk':return this.read('Walk_Loop',(cycle+.5)*40/30,dt);
      case 'jog':return this.read('Jog_Fwd_Loop',(cycle+.46)*28/30,dt);
      case 'run':case 'sprint':return this.read('Sprint_Loop',(cycle+.4)*20/30,dt);
      case 'crouch':
        if(move<=.04)return this.read('Crouch_Idle_Loop',t,dt);
        return this.read('Crouch_Fwd_Loop',(cycle+.5)*2,dt);
      case 'takeoff':case 'air':case 'fall':
        if(g.airTime<.26)return this.read('Jump_Start',g.airTime*5,dt);
        return this.read('Jump_Loop',g.airTime-.26,dt);
      case 'land':return this.read('Jump_Land',g.landingTime*3,dt);
      case 'roll':return this.read('Roll',g.rollPhase*44/30,dt);
      case 'swim':return drive>.35?this.read('Swim_Fwd_Loop',stroke/TAU*40/30,dt):this.read('Swim_Idle_Loop',t,dt);
      case 'idle':case 'turn':return this.read('Idle_Loop',t+s.id*.37,dt);
      default:this.weight=0;
    }
  }
}
const other=new Quaternion();
const running=['Run01_Forward','Run01_ForwardRight','Run01_Right','Run01_BackwardRight','Run01_Backward','Run01_BackwardLeft','Run01_Left','Run01_ForwardLeft'] as const;
const strafing=['Run01_Forward','StrafeRun01_ForwardRight','StrafeRun01_Right','StrafeRun01_BackwardRight','Run01_Backward','StrafeRun01_BackwardLeft','StrafeRun01_Left','StrafeRun01_ForwardLeft'] as const;
