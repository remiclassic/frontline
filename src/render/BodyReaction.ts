import { Quaternion, Vector3, type Group, type Mesh } from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';

const up=new Vector3(0,1,0), down=new Vector3(0,-1,0);
const axis=new Vector3(), tip=new Vector3(), turn=new Quaternion(), parent=new Quaternion();

/** Impulse response of a damped angular spring. Sample at event age so that
 * losing a render frame or entering view late cannot restart a hit. */
export function response(age:number, frequency:number) {
  return age<0||age>.85?0:Math.sin(frequency*age)*Math.exp(-frequency*.77*age)*2.6;
}

/** Physical animation stays inside the original movement volume. Each free
 * joint swings under gravity about its animated rest pose during a collapse.
 * The support pose takes over as the limbs approach the ground. */
export class BodyReaction {
  weight=0;
  private side=0;
  private back=0;
  private fallTime=0;
  private lastTime=-Infinity;
  private readonly angles=new Float32Array(8);
  private readonly speeds=new Float32Array(8);

  apply(s:Soldier,I:RigInput,spine:Group) {
    const age=I.t-s.impactAt;
    const free=(1-I.lie)*(1-I.prone*.72)*(1-(I.seated??0))*(I.reviving||s.dragging||s.climbing||s.swimming?0:1);
    const force=free*response(age,s.blast?12:17)*(s.blast?1.25:1);
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    this.side=(s.impactX*c-s.impactZ*sn)*force;
    this.back=(s.impactX*sn+s.impactZ*c)*force;
    this.weight=Math.min(1,Math.hypot(this.side,this.back));
    spine.rotation.z-=.205*this.side;
    spine.rotation.y+=.118*this.side;
    spine.rotation.x+=.19*this.back-.065*this.weight;
  }

  /** The slower pelvic response follows the chest. Apply before solving
   * either leg so the impact cannot drag loaded soles across the floor. */
  recoil(s:Soldier,I:RigInput,hips:Group) {
    const age=I.t-s.impactAt;
    if(age<0||age>.85||s.dragging||I.reviving)return 0;
    const push=response(age,s.blast?9:13)*(s.blast?.089:.044);
    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    hips.position.x+=(s.impactX*c-s.impactZ*sn)*push;
    hips.position.z+=(s.impactX*sn+s.impactZ*c)*push;
    return Math.hypot(s.impactX,s.impactZ)*Math.abs(push)*.86;
  }

  settle(s:Soldier,I:RigInput,arms:Mesh[],forearms:Mesh[],thighs:Mesh[],shins:Mesh[],head:Mesh) {
    if(this.weight>0){
      head.rotateZ(.103*this.side);
      head.rotateX(-.072*this.back);
    }
    const falling=(s.state!=='alive'||s.knockdownT>0)&&!s.vehicle&&!s.draggedBy;
    const reset=I.t<this.lastTime||I.t-this.lastTime>.27;
    this.lastTime=I.t;
    if(!falling||reset||I.lie>=.985||I.dt>.25){
      if(this.fallTime){this.angles.fill(0);this.speeds.fill(0);this.fallTime=0;}
      return;
    }
    this.fallTime+=I.dt;
    const k=smoothstep(0,.2,I.lie)*(1-smoothstep(.65,.985,I.lie));
    if(!k||I.medium)return;
    const steps=Math.max(1,Math.ceil(I.dt*120)),dt=I.dt/steps;
    // Proximal before distal. Transform gravity into the parent frame then
    // limit angular excursion and retain the actual length of each segment.
    for(let j=0;j<8;j++){
      const part=(j<2?arms:j<4?forearms:j<6?thighs:shins)[j%2];
      part.parent!.getWorldQuaternion(parent).invert();
      tip.copy(down).applyQuaternion(part.quaternion);
      axis.copy(up).applyQuaternion(parent).cross(tip);
      const torque=axis.length();
      if(torque<1e-5)continue;
      axis.divideScalar(torque);
      const max=j<4?.32:.18;
      let angle=this.angles[j],speed=this.speeds[j];
      for(let n=0;n<steps;n++){
        speed+=(torque*(j<4?38:25)-angle*145-speed*14)*dt;
        angle+=speed*dt;
        if(angle>=max){angle=max;speed=Math.min(0,speed);}
      }
      this.angles[j]=angle;this.speeds[j]=speed;
      part.quaternion.premultiply(turn.setFromAxisAngle(axis,angle*k));
    }
  }
}
