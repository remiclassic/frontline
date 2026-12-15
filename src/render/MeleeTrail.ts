import * as THREE from 'three/webgpu';
import type { Fighter } from '../sim/Melee';
import { sabreCurve, tipHeight } from './MeleeArt';

const slots=18, life=.107;
const trailMaterial=new THREE.MeshBasicMaterial({
  transparent:true, vertexColors:true, side:THREE.DoubleSide,
  depthWrite:false, forceSinglePass:true, toneMapped:false,
});
const tint=[new THREE.Color(0xb1e6ff),new THREE.Color(0xffb285)];
const frame=new THREE.Matrix4(), direction=new THREE.Vector3(), point=new THREE.Vector3();

/** The ribbon remembers both edges of the sweep in arena space so that
 * lunging and turning do not drag the last few samples along with the body. */
export class MeleeTrail {
  private readonly samples=Array.from({length:slots},()=>({
    a:new THREE.Vector3(),b:new THREE.Vector3(),t:0
  }));
  private readonly xyz=new THREE.BufferAttribute(new Float32Array(slots*9),3);
  private readonly rgba=new THREE.BufferAttribute(new Float32Array(slots*12),4);
  private count=0;
  readonly mesh=new THREE.Mesh(new THREE.BufferGeometry(),trailMaterial);
  constructor(){
    this.mesh.visible=false;
    this.mesh.name='Strike trail';
    this.mesh.frustumCulled=false;
    const g=this.mesh.geometry, indices:number[]=[];
    for(let i=0;i<slots-1;i++)for(let j=0;j<2;j++){
      const k=3*i+j;
      indices.push(k,k+1,k+3,k+1,k+4,k+3);
    }
    g.setIndex(indices);
    g.setAttribute('position',this.xyz.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color',this.rgba.setUsage(THREE.DynamicDrawUsage));
  }
  step(f:Fighter,root:THREE.Group,item:THREE.Mesh,t:number,clear:boolean){
    if(!clear&&this.count&&t===this.samples[0].t)return;
    if(clear)this.count=0;
    while(this.count && t-this.samples[this.count-1].t>=life)this.count--;
    if(!clear&&f.phase==='release'&&f.strike!=='thrust'){
      const s=this.samples.pop()!;
      this.samples.unshift(s);
      const h=tipHeight[f.weapon];
      direction.set(f.weapon==='sabre'?sabreCurve:0,h,0).applyQuaternion(item.quaternion).applyQuaternion(root.quaternion);
      point.copy(item.position).applyQuaternion(root.quaternion).add(root.position);
      s.a.copy(point).addScaledVector(direction,.392);
      s.b.copy(point).addScaledVector(direction,.995);
      s.t=t;
      this.count=Math.min(slots,this.count+1);
    }
    this.mesh.visible=this.count>1;
    if(!this.mesh.visible)return;
    root.updateMatrix();
    frame.copy(root.matrix).invert();
    const color=tint[f.team];
    for(let i=0;i<this.count;i++){
      const s=this.samples[i],k=3*i;
      const fade=(1-(t-s.t)/life)**2*(i===this.count-1?0:1);
      point.copy(s.a).applyMatrix4(frame);
      this.xyz.setXYZ(k,point.x,point.y,point.z);
      point.lerpVectors(s.a,s.b,.952).applyMatrix4(frame);
      this.xyz.setXYZ(k+1,point.x,point.y,point.z);
      point.copy(s.b).applyMatrix4(frame);
      this.xyz.setXYZ(k+2,point.x,point.y,point.z);
      this.rgba.setXYZW(k,color.r,color.g,color.b,0);
      this.rgba.setXYZW(k+1,color.r,color.g,color.b,.34*fade);
      this.rgba.setXYZW(k+2,1,1,1,.86*fade);
    }
    this.xyz.needsUpdate=this.rgba.needsUpdate=true;
    this.mesh.geometry.setDrawRange(0,(this.count-1)*12);
  }
}
