import type { HandAccent } from './Handling';
import * as T from 'three/webgpu';
import { paw, type Paw } from './Paws';
import { FingerRig } from './FingerRig';
import { fitCuff, sleeve, wardrobe, type Side } from './Tailoring';
import { GraveRune } from './GraveBracer';
import { GeoAcc } from '../../world/Geo';
import type { UndeadSkin } from '../../core/HollowNight';
import type { Stitch } from '../../core/Stitches';
import type { CharacterId } from '../creatures/Fox';
import type { Grip, Socket } from './Poses';
import type { SwimHand } from './SwimHand';

// A tucked elbow can sit directly below the shoulder. A tilted reference
// keeps the upper sleeve from spinning around its seam at that crossing.
const up=new T.Vector3(0,1,0), upperUp=new T.Vector3(0,1,-.65);
export interface ArmSupport extends HandAccent {
  prone:number;
  /** Positive as the left elbow reaches forward. */
  lead:number;
  /** Signed contact strength on the left (-) or right (+) shoulder. */
  wallSide:number;
  /** Draw the elbows in during a roll, open them on a dive. */
  fold?:number;
  transfer?:number;
  contactRotation?:T.Quaternion;
  spin?:number;
  cradle?:number;
  press?:number;
}
export class Arm {
  readonly group=new T.Group();
  readonly hand:T.SkinnedMesh;
  private readonly digits:FingerRig;
  readonly forearm:T.Mesh;
  readonly upper:T.Mesh;
  readonly rune?:GraveRune;
  readonly wrist=new T.Vector3();
  readonly elbow=new T.Vector3();
  readonly shoulder=new T.Vector3();
  private cache=new Map<Grip,Paw>();
  private basis=new T.Matrix4();
  private target=new T.Vector3();
  private axis=new T.Vector3();
  private pole=new T.Vector3();
  private rotation=new T.Quaternion();
  private angles=new T.Euler();
  pose:Paw;
  constructor(readonly side:Side,readonly id:CharacterId,material:T.Material,dye?:number[],private gloves?:number[],private undead?:UndeadSkin,stitch?:Stitch,private coat?:number,trim?:number){
    this.pose=this.getPose(side===1?'wrap':'barrel');
    this.hand=new T.SkinnedMesh(this.pose.geometry,material);
    this.digits=new FingerRig(this.hand);
    this.hand.scale.x=side;
    const fire=undead==='graveking'?new GeoAcc():undefined;
    this.forearm=new T.Mesh(sleeve(id,side,false,dye,gloves?.[1],undead,fire,stitch,coat,trim),material);
    if(fire){
      this.rune=new GraveRune(fitCuff(fire,id,side));
      this.forearm.add(this.rune);
    }
    this.upper=new T.Mesh(sleeve(id,side,true,undefined,undefined,undead,undefined,stitch,coat,trim),material);
    this.group.add(this.hand,this.forearm,this.upper);
    for(const child of this.group.children)child.frustumCulled=false;
  }
  private getPose(grip:Grip){
    let data=this.cache.get(grip);
    if(!data){
      const reach=grip==='wrap'?undefined:this.getPose('wrap');
      this.cache.set(grip,data=paw(this.id,grip,this.gloves?.[0],reach,this.undead,this.coat));
    }
    return data;
  }
  /** Studio probes use the same blend as the GPU. */
  joint(index:number,out:T.Vector3){
    return this.digits.joint(index,out);
  }
  dispose(){
    this.digits.skeleton.dispose();
    this.rune?.dispose();
    for(const p of this.cache.values())p.geometry.dispose();
    this.forearm.geometry.dispose();this.upper.geometry.dispose();
  }
  solve(mount:T.Group,socket:Socket,offset:T.Vector3,open:number,reach:number,destination:T.Vector3,palmPitch=.27,support?:ArmSupport,swim?:SwimHand){
    const s=this.side, {hand,forearm,upper,elbow,wrist,shoulder,axis,pole}=this;
    const pose=this.getPose(socket.grip);
    if(this.pose!==pose){
      this.pose=pose;
      hand.geometry=pose.geometry;hand.updateMorphTargets();
    }
    // Blend the wrist AND digits through a task change. Dropping in a
    // different palm mesh partway through used to jump the cuff by 3 cm.
    const weights=hand.morphTargetInfluences!;
    const water=(swim?.weight??0)*T.MathUtils.smoothstep(reach,.04,.94);
    const firstWater=weights.length-2;
    // Keep the heel and the finger bases on the same curve. A short ease
    // at each end leaves room for the heel to travel through a long reach.
    const travel=T.MathUtils.clamp(reach,0,1),ramp=.16;
    const end=Math.min(travel,1-travel);
    const ramped=(end<ramp?end*end/(2*ramp):end-ramp*.5)/(1-ramp);
    const extend=firstWater>2?(travel<.5?ramped:1-ramped):0;
    open=T.MathUtils.clamp(open,0,1);
    weights[0]=open*open*(1-extend)*(1-water);
    weights[1]=2*open*(1-open)*(1-extend)*(1-water);
    if(firstWater===6){
      const spin=s>0?support?.spin??0:0;
      const clear=T.MathUtils.smoothstep(spin,0,.42),fan=T.MathUtils.smoothstep(spin,.42,1);
      weights[0]*=1-clear;
      weights[1]*=1-clear;
      weights[4]=(clear-fan)*(1-extend)*(1-water);
      weights[5]=fan*(1-extend)*(1-water);
    }
    weights[firstWater+1]=water*(swim?.relax??0);
    weights[firstWater]=water-weights[firstWater+1];
    pose.wrist.copy(pose.restWrist);
    if(firstWater>2){
      weights[2]=extend*(1-open)*(1-water);
      weights[3]=extend*open*(1-water);
      if(extend||water)pose.wrist.lerp(this.getPose('wrap').restWrist,extend+(1-extend)*water);
    }
    hand.position.set(...socket.at).add(offset).applyMatrix4(mount.matrix).lerp(destination,reach);
    hand.quaternion.setFromEuler(this.angles.set(...socket.angles));
    const transfer=s<0?support?.transfer??0:0;
    this.digits.solve(pose,weights,socket.grip,open,s>0?support?.spin??0:0,
      transfer,s>0?support?.press??0:0,water);
    if(transfer&&support?.contactRotation){
      hand.quaternion.slerp(support.contactRotation,transfer);
      // Turn the wrist before closing, then match the contact exactly.
      const turn=4*transfer*(1-transfer);
      hand.quaternion.multiply(this.rotation.setFromEuler(this.angles.set(.22*turn,-.18*turn,-.25*turn,'YXZ')));
    }
    if(s<0&&support?.turn){
      hand.rotateZ(support.turn);
      hand.rotateX(-support.turn*.45);
    }
    if(s<0&&support?.cradle){
      hand.rotateY(-.93*support.cradle);
      hand.rotateX(.59*support.cradle);
      hand.rotateZ(.57*support.cradle);
    }
    hand.quaternion.premultiply(mount.quaternion);
    if(reach>0){
      const yaw=swim?T.MathUtils.lerp(-.17,swim.yaw,swim.weight):-.17;
      const roll=swim?T.MathUtils.lerp(1.49,swim.roll,swim.weight):1.49;
      this.rotation.setFromEuler(this.angles.set(palmPitch,s*yaw,s*roll,'YXZ'));
      hand.quaternion.slerp(this.rotation,reach);
    }
    hand.scale.set(s,1,1).multiplyScalar(T.MathUtils.lerp(mount.scale.x,1,water));
    wrist.copy(pose.wrist).multiply(hand.scale).applyQuaternion(hand.quaternion).add(hand.position);
    // Two-bone solve in camera space. Keep the pole on the outside of
    // the torso and centre the overlapping sleeve caps at the solved elbow.
    const bulk=wardrobe[this.id].width;
    // Splay the elbows along the ground and roll one shoulder forward
    // at a time. On a wall only the shoulder by the surface folds in.
    const low=support?.prone??0, lead=-s*(support?.lead??0);
    const tucked=Math.max(0,s*(support?.wallSide??0)), fold=support?.fold??0;
    shoulder.set(s*(.27+.035*bulk-.073*tucked-.038*fold),-.29+.103*low+.016*lead-.032*transfer,
      -.064-.041*low-.075*lead+.038*tucked+.057*transfer+.036*fold);
    axis.subVectors(shoulder,wrist);
    const distance=Math.max(.001,axis.length());
    axis.divideScalar(distance);
    // The two working reaches differ in a held pose. In the water, use
    // a symmetric pair of sleeves and lift the elbow before the wrist.
    const length=T.MathUtils.lerp(s<0?.505:.376,.385,water)*(.88+bulk*.12);
    // Let the off-camera shoulder follow a long reach. This eases into
    // extension without stretching the forearm or snapping the elbow straight.
    const extra=Math.max(0,distance-1.88*length);
    const carry=extra*extra/(extra+.12*length);
    shoulder.addScaledVector(axis,-carry);
    const half=(distance-carry)*.5;
    const bend=Math.sqrt(Math.max(.0025,length*length-half*half));
    pole.set(s*((s<0?1.2:.58)+.47*low)*(1-.58*tucked-.32*fold),-1+.69*low+.12*lead,.04);
    if(water && swim) {
      const lift=swim.elbowLift;
      pole.lerp(this.target.set(s*1.16,-.87+1.76*lift,.18+.3*lift),water);
    }
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    elbow.copy(wrist).addScaledVector(axis,half).addScaledVector(pole,bend);
    // A wide load turning across the chest can fold the supporting paw
    // back through its cuff. Guide the elbow onto a cone around the palm
    // axis, easing from 60 to 70 degrees while keeping the grip fixed.
    const palm=this.target.subVectors(wrist,hand.position).normalize();
    const arm=axis.subVectors(elbow,wrist);
    const cosine=arm.dot(palm)/length;
    if(cosine<.5){
      const k=Math.min(1,(.5-cosine)/.3);
      const limit=.5-.3*k*(1-.5*k);
      arm.addScaledVector(palm,-cosine*length);
      if(arm.lengthSq()<1e-10)arm.set(s,-1,0).projectOnPlane(palm);
      arm.setLength(length*Math.sqrt(1-limit*limit));
      elbow.copy(wrist).add(arm).addScaledVector(palm,limit*length);
      shoulder.sub(elbow).setLength(length).add(elbow);
    }
    this.segment(forearm,wrist,elbow,.375);
    this.segment(upper,elbow,shoulder,.345);
  }
  private segment(mesh:T.Mesh,from:T.Vector3,to:T.Vector3,length:number){
    mesh.position.copy(from);
    this.basis.lookAt(to,from,mesh===this.upper?upperUp:up);
    mesh.quaternion.setFromRotationMatrix(this.basis);
    mesh.scale.z=this.target.subVectors(to,from).length()/length;
  }
}
