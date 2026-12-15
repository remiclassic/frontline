import { Euler, Quaternion, Vector3, type Group, type Mesh } from 'three/webgpu';
import { clamp, lerp, smoothstep, TAU } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { InteractionPose } from './InteractionPose';

const angles=new Euler(0,0,0,'YXZ'), pose=new Quaternion(), target=new Vector3();
const headFrame=new Quaternion();

/** Contact targets for the existing two-bone solver. The wall clock measures
 * distance travelled, so extending a run adds steps without stretching them. */
export class WallPose {
  private stride=0;
  private run=0;
  private kick=0;
  private pull=0;
  private phase=0;
  private ledge=0;
  private height=0;
  private side=1;
  private kickLeg=1;
  private normalX=0;
  private normalZ=0;
  private yaw=0;
  private readonly facing=new Quaternion();

  release() { this.kick=0; }

  sample(s:Soldier,height:number) {
    const g=s.gait;
    this.height=height;
    this.stride=g.wallPhase*TAU;
    this.pull=g.scramble;
    this.phase=g.scramblePhase;
    this.ledge=g.ledgeHeight;
    const launching=!this.kick && g.wallKick>0;
    this.run=g.wallRun;
    this.normalX=g.wallSide;
    this.normalZ=-g.wallForward;
    // The wall may be directly ahead of the camera. Use its side relative
    // to travel, then preserve the last tangent while the launch turns away.
    if(g.onWall){
      this.side=Math.sign(g.wallSide*g.travelForward-g.wallForward*g.travelSide)||this.side;
      this.yaw=Math.atan2(this.side*g.wallForward,this.side*g.wallSide);
    } else if(!this.run && this.pull){
      this.yaw=Math.atan2(-g.wallSide,g.wallForward);
    } else if(!this.run)this.yaw=0;
    // On a tight curve the hips can face away from the view. Give them
    // time to unwind before blending in the launch pose.
    this.kick=g.wallKick*(1-this.run*smoothstep(.8,2.4,Math.abs(this.yaw)));
    // Launch from the last supporting boot, even if the camera swings
    // across the surface normal while the legs are separating.
    if(launching)this.kickLeg=this.run?(Math.cos(this.stride)>0?this.side:-this.side):Math.sign(g.wallSide)||g.airLead;
    this.facing.setFromEuler(angles.set(0,this.yaw,0));
    return this;
  }

  foot(sign:number,lead:boolean,sole:Vector3,rotation:Quaternion) {
    const {side,run,kick,height,phase}=this;
    const inside=sign===side;
    if(run) {
      const c=Math.cos(this.stride)*sign*side, sn=Math.sin(this.stride)*sign*side;
      const plant=smoothstep(-.54,.84,c);
      // At mid-stance the derivative of this sweep is the full 3.36 m
      // stride. Ease it off near the limits of the hip's range of motion.
      const back=.35*Math.tanh(sn*3.36/(TAU*.35));
      const x=lerp(sign*.16,side*.406,plant);
      // Leave the folded heel below the free hip as it passes under the
      // body. Short-legged rigs need this clearance to keep the knee stable.
      const y=height*(lerp(.36,inside?.385:.56,plant)-sn*.076);
      target.set(x,y,back).applyQuaternion(this.facing);
      sole.lerp(target,run);
      pose.setFromEuler(angles.set(-.45*(1-plant),0,side*lerp(.36,Math.PI/2,plant)));
      rotation.slerp(pose.premultiply(this.facing),run);
    }
    if(kick) {
      const push=sign===this.kickLeg;
      const x=sign*.17+(push?.36*this.normalX:0);
      const z=push?.14+.41*this.normalZ:-.23;
      sole.lerp(target.set(x,height*(push?.26:.48),z),kick);
      rotation.slerp(pose.setFromEuler(angles.set(push?-.22-.68*this.normalZ:.1,
        -sign*.12,push?this.normalX*.96:0)),kick);
    }
    if(this.pull) {
      // First boot steps onto the lip, second boot trails until the hips
      // have crossed. Avoid extending into the face of the obstacle.
      const lift=smoothstep(lead?.13:.39,lead?.54:.76,phase);
      const lower=smoothstep(lead?.51:.71,lead?.8:.96,phase);
      const over=smoothstep(.46,.71,phase);
      const y=height*((lead?.16:.11)+lift*(lead?.13:.16))*(1-lower);
      const z=lead?lerp(-.09,-.35,over):.25-.11*over;
      sole.lerp(target.set(sign*(.143+.057*(lift-lower)),y,z).applyQuaternion(this.facing),this.pull);
      rotation.slerp(pose.setFromEuler(angles.set((lead?-.8:-.48)*(1-over),this.yaw-sign*.1,0)),this.pull);
    }
  }

  knee(sign:number,pole:Vector3) {
    pole.x-=this.side*this.run*.38;
    pole.x+=this.pull*sign*.76;
  }

  body(hips:Group,spine:Group) {
    const {side,run,kick,height,pull}=this;
    if(run) {
      const drive=Math.sin(this.stride)*side;
      // Bank the whole body away from the wall and counter-rotate the
      // shoulders. This keeps the pelvis over the alternating soles.
      hips.position.lerp(target.set(-.042*side,height*(.9-.021*Math.cos(this.stride*2)),0)
        .applyQuaternion(this.facing),run);
      hips.quaternion.slerp(pose.setFromEuler(angles.set(0,this.yaw+.17*drive,side*.42)),run);
      // Limit the twist as the route turns behind the camera. A fraction
      // of atan2's signed angle would snap the shoulders at a half turn.
      spine.quaternion.slerp(pose.setFromEuler(angles.set(-.26,-Math.sin(this.yaw)*.66-.21*drive,side*.106)),run);
    }
    if(kick) {
      hips.position.x-=this.normalX*.048*kick;
      hips.quaternion.slerp(pose.setFromEuler(angles.set(0,-this.kickLeg*.21,this.normalX*.31)),kick);
      spine.quaternion.slerp(pose.setFromEuler(angles.set(-.29-.23*this.normalZ,this.kickLeg*.34,-this.normalX*.04)),kick);
    }
    if(pull) {
      const crest=1-smoothstep(.04,1.25,this.ledge);
      const rise=smoothstep(.58,.93,this.phase);
      const y=lerp(clamp(.23+this.ledge*.66,height*.65,height*1.03),height*.9,rise);
      hips.position.lerp(target.set(0,y,-.049*(1-rise)).applyQuaternion(this.facing),pull);
      hips.quaternion.slerp(this.facing,pull);
      spine.quaternion.slerp(pose.setFromEuler(angles.set(-.26-.85*crest*(1-rise),0,0)),pull);
    }
  }

  grip(s:Soldier,hips:Group,spine:Group,item:Mesh,hands:Vector3[],contact:InteractionPose,width:number) {
    if(!this.pull)return;
    // Free both paws before taking weight. The carried item hangs beside
    // the pack until the trailing arm lets go.
    item.position.lerp(target.set(.084,.19,.258),this.pull);
    item.position.x+=(width+.044)*Math.sin(Math.PI*this.pull);
    item.quaternion.slerp(pose.setFromEuler(angles.set(1.19,-1.27,.49)),this.pull);
    const lip=s.vaultPoint, c=Math.cos(s.yaw), sn=Math.sin(s.yaw);
    const x=lip?(lip.x-s.pos.x)*c-(lip.z-s.pos.z)*sn:0;
    const z=lip?(lip.x-s.pos.x)*sn+(lip.z-s.pos.z)*c:-.51+.99*smoothstep(.56,1,this.phase);
    pose.multiplyQuaternions(hips.quaternion,spine.quaternion).invert();
    for(let i=0;i<2;i++){
      const w=this.pull*(1-smoothstep(i?.42:.5,i?.73:.81,this.phase));
      const sign=i?1:-1;
      // On release, draw the wrist back toward the strap before the
      // equipment returns to its ordinary grip in front of the torso.
      const gather=this.pull*smoothstep(i?.48:.56,i?.72:.8,this.phase);
      hands[i].lerp(target.set(sign*(width+.036),.22,i?.008:-.19),gather);
      target.set(sign*width,0,0).applyQuaternion(this.facing);
      target.x+=x;target.y=this.ledge+.046;target.z+=z;
      target.sub(hips.position).applyQuaternion(pose);
      hands[i].lerp(target,w);
      contact.press[i]=w;
      contact.release[i]=Math.max(contact.release[i],w,gather);
    }
  }

  gaze(head:Mesh,hips:Group,spine:Group,pitch:number) {
    const w=Math.max(this.run,this.kick,this.pull);
    pose.multiplyQuaternions(hips.quaternion,spine.quaternion).invert();
    // Eyes stay on the route through the bank. Lead the climb with a glance
    // over the top, then lower the chin as the hands press down.
    const look=.21*this.pull*(1-smoothstep(.18,.5,this.phase));
    const turn=(this.yaw-Math.sin(this.yaw))*this.run*(1-this.kick);
    pose.multiply(headFrame.setFromEuler(angles.set(pitch*.76+look,turn,this.side*.095*this.run)));
    head.quaternion.slerp(pose,w);
  }
}
