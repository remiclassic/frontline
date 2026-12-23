import { Quaternion, Vector3, type Group, type Mesh } from 'three/webgpu';
import { damp, smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';

const up=new Vector3(0,1,0), down=new Vector3(0,-1,0);
const axis=new Vector3(), tip=new Vector3(), turn=new Quaternion(), parent=new Quaternion();
const prior=new Vector3();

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
  lie=0;
  guard=0;
  care=0;
  buckle=0;
  rising=0;
  bank=0;
  twist=0;
  private spawn=-1;
  private previous=0;
  private stage:'fall'|'rise'|'rest'|'upright'='upright';
  private elapsed=0;
  private from=0;
  private lateral=0;
  private depth=0;
  private duration=0;
  private swivel=0;
  private transition?:{
    hands:Vector3[]; feet:Vector3[]; hips:Vector3; spine:Quaternion; head:Quaternion;
  };
  private side=0;
  private back=0;
  private fallTime=0;
  private lastTime=-Infinity;
  private readonly angles=new Float32Array(8);
  private readonly speeds=new Float32Array(8);

  /** The view supplies the gameplay blend for LOD and replay. On a live
   * transition, start from the last visible pose, including a running step.
   * The knees give way before the torso. On recovery the chest leads. */
  posture(s:Soldier,I:RigInput,hips:Group,spine:Group,head:Mesh,hands:Vector3[],feet:Vector3[]) {
    const raw=I.lie,knocked=s.knockdownT>0;
    // Knockdown recovery begins before locomotion is re-enabled. The
    // decreasing blend supplied by the view marks that handoff.
    const down=s.state!=='alive'||(knocked&&(raw>this.previous||
      (raw===this.previous&&this.stage!=='rise')));
    const reset=this.spawn!==s.spawnCount||I.t<this.lastTime||I.t-this.lastTime>.27||I.dt>.25;
    this.previous=raw;
    this.spawn=s.spawnCount;
    this.buckle=this.rising=this.bank=this.twist=0;
    this.swivel=0;
    if(!reset&&!down&&!raw&&this.stage==='upright'&&!this.lie&&this.elapsed>=this.duration+.4) {
      this.guard=this.care=0;
      return 0;
    }
    const injured=Number(s.state==='down');
    this.guard=reset?injured:damp(this.guard,injured,11,I.dt);
    const aid=injured*smoothstep(.18,.93,s.reviveProg);
    this.care=reset?aid:damp(this.care,aid,12,I.dt);
    if(reset||s.vehicle||s.draggedBy||I.seated||I.medium) {
      this.stage=down?'rest':'upright';
      this.lie=raw;
      this.elapsed=this.duration+.4;
      return raw;
    }
    if(down!==(this.stage==='fall'||this.stage==='rest')) {
      const q=this.transition??={
        hands:[new Vector3(),new Vector3()],feet:[new Vector3(),new Vector3()],
        hips:new Vector3(),spine:new Quaternion(),head:new Quaternion(),
      };
      for(let i=0;i<2;i++){q.hands[i].copy(hands[i]);q.feet[i].copy(feet[i]);}
      q.hips.copy(hips.position);q.spine.copy(spine.quaternion);q.head.copy(head.quaternion);
      this.from=this.lie;
      this.elapsed=0;
      this.stage=down?'fall':'rise';
      this.duration=down?(knocked?.267:s.blast?.34:.389):knocked?.31:.465;
      if(down){
        const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
        const recent=I.t>=s.impactAt&&I.t-s.impactAt<.45;
        this.lateral=recent?s.impactX*c-s.impactZ*sn:(s.id&2?.36:-.36);
        this.depth=recent?s.impactX*sn+s.impactZ*c:0;
      }
    }
    this.elapsed+=I.dt;
    // Let the elbows catch up to the final pose even on a rapid fall.
    if(this.elapsed<this.duration+.4)this.swivel=I.dt*11;
    if(this.stage==='upright')return this.lie=Math.min(this.lie,raw);
    if(this.stage==='rest')return this.lie=Math.max(this.lie,raw);
    const k=Math.min(1,this.elapsed/this.duration);
    const falling=this.stage==='fall';
    const u=smoothstep(0,1,k);
    const weight=falling ? 1-this.from : this.from;
    this.lie=this.from+(falling?1:-1)*weight*u;
    if(falling) {
      this.buckle=weight*smoothstep(0,.32,k)*(1-smoothstep(.32,.84,k));
      const turn=weight*smoothstep(0,.3,k)*(1-smoothstep(.41,1,k));
      this.bank=this.lateral*turn;
      this.twist=this.depth*turn;
    }else{
      this.rising=weight*smoothstep(0,.41,k)*(1-smoothstep(.41,1,k));
    }
    if(k===1)this.stage=falling?'rest':'upright';
    return this.lie;
  }

  /** Preserve the outgoing reach only during the first part of the
   * handoff. New foot locks and gameplay targets always take precedence. */
  inherit(hips:Group,spine:Group,feet:Vector3[],grounded:boolean) {
    const q=this.transition;
    if(!q||(this.stage!=='fall'&&this.stage!=='rise')||this.elapsed>.165)return;
    const mix=1-smoothstep(0,.165,this.elapsed);
    if(!grounded){
      hips.position.lerp(q.hips,mix);
      for(let i=0;i<2;i++)feet[i].lerp(q.feet[i],mix);
    }
    spine.quaternion.slerp(q.spine,mix);
  }
  reach(hands:Vector3[]) {
    const q=this.transition;
    if(!q||(this.stage!=='fall'&&this.stage!=='rise')||this.elapsed>.2)return;
    for(let i=0;i<2;i++)hands[i].lerp(q.hands[i],1-smoothstep(0,.2,this.elapsed));
  }

  /** When a recovering wrist crosses the elbow pole the joint can
   * swivel a half-turn in one frame. Project the preceding humerus
   * into the new bend plane and limit only that swivel, leaving the
   * end effector and arm lengths unchanged. */
  elbow(arm:Mesh,hand:Vector3,pole:Vector3) {
    if(!this.swivel)return;
    tip.subVectors(hand,arm.position).normalize();
    prior.copy(down).applyQuaternion(arm.quaternion);
    prior.addScaledVector(tip,-tip.dot(prior));
    if(prior.lengthSq()<1e-6)return;
    prior.normalize();
    const angle=Math.atan2(axis.crossVectors(prior,pole).dot(tip),prior.dot(pole));
    if(Math.abs(angle)>this.swivel)
      pole.copy(prior).applyAxisAngle(tip,Math.sign(angle)*this.swivel);
  }

  apply(s:Soldier,I:RigInput,spine:Group) {
    const age=I.t-s.impactAt;
    const free=(1-this.lie)*(1-I.prone*.72)*(1-(I.seated??0))*(I.reviving||s.dragging||s.climbing||s.swimming?0:1);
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
    if(this.transition&&(this.stage==='fall'||this.stage==='rise')&&this.elapsed<.13)
      head.quaternion.slerp(this.transition.head,1-smoothstep(0,.13,this.elapsed));
    if(this.care>0)head.rotateX((s.id%2?-.16:.16)*this.care*this.lie);
    if(this.weight>0){
      head.rotateZ(.103*this.side);
      head.rotateX(-.072*this.back);
    }
    const falling=(s.state!=='alive'||s.knockdownT>0)&&!s.vehicle&&!s.draggedBy&&this.stage!=='rise';
    const reset=I.t<this.lastTime||I.t-this.lastTime>.27;
    this.lastTime=I.t;
    if(!falling||reset||this.lie>=.985||I.dt>.25){
      if(this.fallTime){this.angles.fill(0);this.speeds.fill(0);this.fallTime=0;}
      return;
    }
    this.fallTime+=I.dt;
    const k=smoothstep(0,.2,this.lie)*(1-smoothstep(.65,.985,this.lie));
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
