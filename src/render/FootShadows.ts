import { CircleGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { RigInput, SoldierRig } from './SoldierRig';
import type { Soldier } from '../sim/Soldier';

const up = new Vector3(0,1,0);
const pose = new Matrix4(), rotation = new Quaternion(), yaw = new Quaternion();
const point = new Vector3(), scale = new Vector3();

/** A small, soft occlusion mark under each weight-bearing sole. Directional
 * shadow maps can be several frames old, or disabled on a lower tier. */
export class FootShadows {
  readonly mesh: InstancedMesh<CircleGeometry,MeshBasicMaterial>;
  constructor(capacity: number) {
    const disc=new CircleGeometry(1,14).rotateX(-Math.PI/2);
    const rgba=new Float32Array(disc.attributes.position.count*4).fill(1);
    for (let i=7;i<rgba.length;i+=4) rgba[i]=0;
    disc.setAttribute('color',new Float32BufferAttribute(rgba,4));
    const mat=new MeshBasicMaterial({color:0x20180f,transparent:true,vertexColors:true,opacity:.56,depthWrite:false});
    this.mesh=new InstancedMesh(disc,mat,Math.max(1,capacity*5));
    this.mesh.userData.inkContact='baked';
    this.mesh.frustumCulled=false;
    this.mesh.count=0;
  }
  add(rig: SoldierRig, distanceSquared: number, contacts:readonly {planted:boolean}[]=rig.support) {
    const k=1-smoothstep(81,196,distanceSquared);
    if (k<.01) return;
    for (let i=0;i<rig.support.length;i++) {
      const q=rig.support[i];
      if (!contacts[i].planted || this.mesh.count>=this.mesh.instanceMatrix.count) continue;
      rotation.setFromUnitVectors(up,q.normal).multiply(yaw.setFromAxisAngle(up,q.yaw));
      point.set(0,.009,-.051).applyQuaternion(rotation).add(q.world);
      scale.set(.158*k,1,.25*k);
      this.mesh.setMatrixAt(this.mesh.count++,pose.compose(point,rotation,scale));
    }
  }
  /** Transfer contact shading to the torso, knees and elbows. A raised
   * elbow loses its shadow as the other side takes the weight. */
  crawl(rig: SoldierRig, s: Soldier, frame: RigInput, distanceSquared: number) {
    const k=smoothstep(.09,.78,frame.prone)*(1-smoothstep(81,196,distanceSquared));
    if(k<.01 || frame.platform || s.airborne || s.swimming || frame.lie>.09)return;
    rotation.setFromUnitVectors(up,rig.crawlNormal).premultiply(yaw.setFromAxisAngle(up,s.yaw));
    point.copy(s.pos);
    point.y+=.009;
    scale.set(.42*k,1,.83*k);
    this.mesh.setMatrixAt(this.mesh.count++,pose.compose(point,rotation,scale));
    const joints=rig.joints;
    for(let i=0;i<4;i++) {
      const knee=i<2;
      (knee?joints.legL[i]:joints.armL[i-2]).getWorldPosition(point);
      const y=frame.ground(point.x,point.z,s.pos.y);
      const weight=k*(1-smoothstep(knee?.13:.08,.28,point.y-y));
      if(weight<.01 || y>point.y+.03)continue;
      point.y=y+.009;
      scale.set(.17*weight,1,(knee?.32:.22)*weight);
      this.mesh.setMatrixAt(this.mesh.count++,pose.compose(point,rotation,scale));
    }
  }
  wheel(x:number,y:number,z:number,heading:number,k:number) {
    if(k<=0 || this.mesh.count>=this.mesh.instanceMatrix.count)return;
    point.set(x,y+.014,z);
    rotation.setFromAxisAngle(up,heading);
    scale.set(.32*k,1,.45*k);
    this.mesh.setMatrixAt(this.mesh.count++,pose.compose(point,rotation,scale));
  }
  finish() {
    this.mesh.visible=this.mesh.count>0;
    if(this.mesh.visible)this.mesh.instanceMatrix.needsUpdate=true;
  }
  dispose() {
    this.mesh.removeFromParent();
    this.mesh.dispose();
    this.mesh.geometry.dispose();
    this.mesh.material.dispose();
  }
}
