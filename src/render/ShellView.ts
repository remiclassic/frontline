import * as THREE from 'three/webgpu';
import type { Shell } from '../world/Dynamic';
import { MAT_WOOD } from '../world/Colliders';
import { UNIT } from '../world/Geo';
import { shellParts, suspendedParts } from './SceneryBatch';

/** Only damaged buildings need a backup. Colour changes and the brief fall
 * write the affected LOD ranges directly, leaving adjacent houses alone. */
function capture(b:Shell) {
  // Upper floors and their trim can occupy separate ranges. They must
  // travel the same distance as the walls beneath them throughout the fall.
  let height=b.h;
  const parts=(shellParts.get(b)??[]).map(({geometry,first,end})=>{
    const position=geometry.attributes.position as THREE.BufferAttribute;
    const color=geometry.attributes.color as THREE.BufferAttribute;
    const start=first*3;
    const xyz=position.array.slice(start,end*3);
    for(let i=1;i<xyz.length;i+=3) height=Math.max(height,xyz[i]-b.y);
    return {position,color,start,xyz,rgb:color.array.slice(start,end*3)};
  });
  return {parts,height};
}
type Backups=ReturnType<typeof capture>;
const fragments=28;
const matrix=new THREE.Matrix4(),rot=new THREE.Quaternion(),angles=new THREE.Euler();
const point=new THREE.Vector3(),scale=new THREE.Vector3(),tint=new THREE.Color();
const hidden=new THREE.Matrix4().makeScale(0,0,0);

function repaint(b:Shell,{parts,height}:Backups,stage:number) {
  for(const {start,xyz,rgb,color} of parts) {
    if(!stage) color.array.set(rgb,start);
    else for(let i=0;i<rgb.length;i+=3) {
      // Broad, uneven patches of soot follow the facade across LOD cuts.
      const streak=Math.sin(xyz[i]*1.7+xyz[i+2]*.81)+Math.cos(xyz[i+2]*2.1-xyz[i+1]*.43);
      const high=Math.min(1,Math.max(0,(xyz[i+1]-b.y)/height));
      const soot=Math.min(.94,Math.max(.06,(.34+.106*streak+.13*high)*Math.min(2,stage)));
      color.array[start+i]=rgb[i]*(1-soot*.89);
      color.array[start+i+1]=rgb[i+1]*(1-soot);
      color.array[start+i+2]=rgb[i+2]*(1-soot);
    }
    color.addUpdateRange(start,rgb.length);
    color.needsUpdate=true;
  }
}

function fall(b:Shell,{parts,height}:Backups,t:number) {
  const tower=b.kind==='tower', c=Math.cos(b.yaw),s=Math.sin(b.yaw);
  const angle=t*t*(tower?.74:.29)*(b.id%2?1:-1),sin=Math.sin(angle),cos=Math.cos(angle);
  const drop=(height+1.6)*t*t;
  for(const {start,xyz,position} of parts){
    const a=position.array;
    if(t===0) a.set(xyz,start);
    else for(let i=0;i<xyz.length;i+=3) {
      const x=xyz[i],z=xyz[i+2],v=xyz[i+1]-b.y;
      const u=(x-b.x)*c-(z-b.z)*s;
      const lean=u*(cos-1)+v*sin;
      // The lower courses buckle into the foundation, then become
      // degenerate triangles beneath the persistent pieces of rubble.
      a[start+i]=t===1?b.x:x+c*lean;
      a[start+i+1]=t===1?b.y:b.y+Math.max(.025,v*cos-u*sin-drop);
      a[start+i+2]=t===1?b.z:z-s*lean;
    }
    position.addUpdateRange(start,xyz.length);
    position.needsUpdate=true;
  }
}

/** One instanced batch for split timbers, roof tiles and broken masonry.
 * Draw only allocated piles. Idle frames do no per-building work. */
export class ShellView {
  private original=new Map<Shell,Backups>();
  private slots=new Map<Shell,number>();
  private moving=new Map<Shell,number>();
  private debris:THREE.InstancedMesh;
  private stages:Uint8Array;
  private ropes=new Map<object,()=>void>();

  constructor(root:THREE.Group,private shells:Shell[],material:THREE.Material) {
    this.stages=new Uint8Array(shells.length);
    this.debris=new THREE.InstancedMesh(UNIT.box,material,Math.max(1,fragments*shells.length));
    this.debris.name='Fallen beams and masonry';
    this.debris.castShadow=this.debris.receiveShadow=true;
    this.debris.count=0;
    this.debris.visible=false;
    root.add(this.debris);
  }

  private rubble(b:Shell,stage:number,t:number){
    const mesh=this.debris;
    let slot=this.slots.get(b);
    if(slot===undefined) {
      slot=mesh.count;
      this.slots.set(b,slot);
      mesh.count+=fragments;
      mesh.visible=true;
    }
    const tower=b.kind==='tower', timber=b.material===MAT_WOOD;
    const count=stage===3?fragments:stage*5, c=Math.cos(b.yaw),s=Math.sin(b.yaw);
    for(let j=0;j<fragments;j++){
      if(j>=count){ mesh.setMatrixAt(slot+j,hidden); continue; }
      const seed=b.id*18+j*5.145, a=Math.sin(seed),n=Math.cos(seed*2.37),side=j%2?1:-1;
      const beam=timber?j%3!==1:j%5===1;
      const length=beam?(tower?2.46:1.97)+.82*n:.82+.38*n;
      const height=beam?.18:.24+.127*a;
      // Keep an open aisle between the two low shoulders of rubble.
      const u=side*b.w*(.32+.09*n),v=a*b.d*.39;
      const floor=tower?(b.ground?.(b.x+u*c+v*s,b.z-u*s+v*c)??b.y):b.y+.07;
      const p=j<10?1:Math.min(1,t*(1.29+.28*n));
      const airborne=1-p*p, scatter=.77+.23*p;
      const y=floor+height*.39+(j%3)*.045+airborne*b.h*(.62+.23*n);
      point.set(b.x+scatter*(u*c+v*s),y,b.z+scatter*(-u*s+v*c));
      scale.set(length,height,beam?.217:.54+.23*a);
      rot.setFromEuler(angles.set(.145*a,b.yaw+a*1.35+airborne*n,n*(.12+1.4*airborne),'YXZ'));
      mesh.setMatrixAt(slot+j,matrix.compose(point,rot,scale));
      const color=beam?(j%2?0x573525:0x996040):j%3?b.wall:b.roof;
      mesh.setColorAt(slot+j,tint.set(color).multiplyScalar(.61+.32*n));
    }
    mesh.boundingSphere=null;
    mesh.instanceMatrix.addUpdateRange(slot*16,fragments*16);
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor) {
      mesh.instanceColor.addUpdateRange(slot*3,fragments*3);
      mesh.instanceColor.needsUpdate=true;
    }
  }

  draw(b:Shell,stage:number,animate=false) {
    const before=this.stages[b.id];
    if(stage===before && !this.moving.has(b)) return;
    const parts=this.original.get(b)??capture(b);
    this.stages[b.id]=stage;
    // A hanging line needs both anchors, including when seeking backwards
    // through a replay in which one tower fell before the other.
    for(const part of suspendedParts.get(b)??[]) {
      const gone=this.stages[part.shell.id]===3 || this.stages[part.peer!.id]===3;
      const restore=this.ropes.get(part);
      if(gone && !restore){
        const p=part.geometry.attributes.position as THREE.BufferAttribute;
        const start=part.first*3,end=part.end*3, original=p.array.slice(start,end);
        const dirty=()=>{p.addUpdateRange(start,end-start);p.needsUpdate=true;};
        this.ropes.set(part,()=>{p.array.set(original,start);dirty();});
        p.array.fill(0,start,end);
        dirty();
      } else if(!gone && restore) {
        restore();
        this.ropes.delete(part);
      }
    }
    if(stage) this.original.set(b,parts);
    else this.original.delete(b);
    this.moving.delete(b);
    repaint(b,parts,stage);
    if(stage===3 && animate) this.moving.set(b,0);
    else if(stage===3 || before===3) fall(b,parts,stage===3?1:0);
    this.rubble(b,stage,animate?0:1);
  }

  update(dt:number) {
    for(const [b,progress] of this.moving){
      const t=Math.min(1,progress+dt/(b.kind==='tower'?1.13:.9));
      fall(b,this.original.get(b)!,t);
      this.rubble(b,3,t);
      if(t===1) this.moving.delete(b);
      else this.moving.set(b,t);
    }
  }

  sync() {
    for(const b of this.shells) this.draw(b,b.stage);
    if(!this.original.size){
      this.slots.clear();
      this.debris.count=0;
      this.debris.visible=false;
    }
  }

  dispose() {
    for(const restore of this.ropes.values()) restore();
    for(const [b,parts] of this.original) {
      repaint(b,parts,0);
      fall(b,parts,0);
    }
    this.debris.dispose();
  }
}
