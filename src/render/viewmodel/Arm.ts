import * as T from 'three/webgpu';
import { paw, type Paw } from './Paws';
import { sleeve, wardrobe, type Side } from './Tailoring';
import type { CharacterId } from '../creatures/Fox';
import type { Grip, Socket } from './Poses';

const up=new T.Vector3(0,1,0);
export class Arm {
  readonly group=new T.Group();
  readonly hand:T.Mesh;
  readonly forearm:T.Mesh;
  readonly upper:T.Mesh;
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
  constructor(readonly side:Side,readonly id:CharacterId,material:T.Material,dye?:number[],private gloves?:number[]){
    this.pose=this.getPose(side===1?'wrap':'barrel');
    this.hand=new T.Mesh(this.pose.geometry,material);
    this.hand.scale.x=side;
    this.forearm=new T.Mesh(sleeve(id,side,false,dye,gloves?.[1]),material);
    this.upper=new T.Mesh(sleeve(id,side,true),material);
    this.group.add(this.hand,this.forearm,this.upper);
    for(const child of this.group.children)child.frustumCulled=false;
  }
  private getPose(grip:Grip){
    let data=this.cache.get(grip);
    if(!data)this.cache.set(grip,data=paw(this.id,grip,this.gloves?.[0]));
    return data;
  }
  dispose(){
    for(const p of this.cache.values())p.geometry.dispose();
    this.forearm.geometry.dispose();this.upper.geometry.dispose();
  }
  solve(mount:T.Group,socket:Socket,offset:T.Vector3,open:number,reach:number,destination:T.Vector3,palmPitch=.27){
    const s=this.side, {hand,forearm,upper,elbow,wrist,shoulder,axis,pole}=this;
    // The carrying paw's fingers unfold across the load. Once the palm
    // releases, switch to the forward-reaching finger and wrist geometry.
    const pose=this.getPose(reach>.16?'wrap':socket.grip);
    if(this.pose!==pose){
      this.pose=pose;
      hand.geometry=pose.geometry;hand.updateMorphTargets();
    }
    hand.morphTargetInfluences![0]=open;
    hand.position.set(...socket.at).add(offset).applyMatrix4(mount.matrix).lerp(destination,reach);
    hand.quaternion.setFromEuler(this.angles.set(...socket.angles)).premultiply(mount.quaternion);
    if(reach>0){
      // Lay the open palms flat, fingertips leading the stroke.
      this.rotation.setFromEuler(this.angles.set(palmPitch,-s*.17,s*1.49,'YXZ'));
      hand.quaternion.slerp(this.rotation,reach);
    }
    hand.scale.set(s,1,1).multiplyScalar(mount.scale.x);
    wrist.copy(pose.wrist).multiply(hand.scale).applyQuaternion(hand.quaternion).add(hand.position);
    // Two-bone solve in camera space. Keep the pole on the outside of
    // the torso and centre the overlapping sleeve caps at the solved elbow.
    const bulk=wardrobe[this.id].width;
    shoulder.set(s*(.27+.035*bulk),-.29,-.064);
    axis.subVectors(shoulder,wrist);
    const distance=Math.max(.001,axis.length());
    axis.divideScalar(distance);
    const length=(s<0?.505:.376)*(.88+bulk*.12);
    const half=distance*.5;
    const bend=Math.sqrt(Math.max(.0025,length*length-half*half));
    pole.set(s*(s<0?1.2:.58),-1,.04);
    pole.addScaledVector(axis,-pole.dot(axis)).normalize();
    elbow.copy(wrist).addScaledVector(axis,half).addScaledVector(pole,bend);
    this.segment(forearm,wrist,elbow,.375);
    this.segment(upper,elbow,shoulder,.345);
  }
  private segment(mesh:T.Mesh,from:T.Vector3,to:T.Vector3,length:number){
    mesh.position.copy(from);
    this.basis.lookAt(to,from,up);
    mesh.quaternion.setFromRotationMatrix(this.basis);
    mesh.scale.z=this.target.subVectors(to,from).length()/length;
  }
}
