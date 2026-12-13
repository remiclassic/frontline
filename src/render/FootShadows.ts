import { CircleGeometry, Float32BufferAttribute, InstancedMesh, Matrix4, MeshBasicMaterial, Quaternion, Vector3 } from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { SoldierRig } from './SoldierRig';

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
    this.mesh=new InstancedMesh(disc,mat,Math.max(1,capacity*2));
    this.mesh.frustumCulled=false;
    this.mesh.count=0;
  }
  add(rig: SoldierRig, distanceSquared: number) {
    const k=1-smoothstep(81,196,distanceSquared);
    if (k<.01) return;
    for (const q of rig.support) {
      if (!q.planted || this.mesh.count>=this.mesh.instanceMatrix.count) continue;
      rotation.setFromUnitVectors(up,q.normal).multiply(yaw.setFromAxisAngle(up,q.yaw));
      point.set(0,.009,-.051).applyQuaternion(rotation).add(q.world);
      scale.set(.158*k,1,.25*k);
      this.mesh.setMatrixAt(this.mesh.count++,pose.compose(point,rotation,scale));
    }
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
