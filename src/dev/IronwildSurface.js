import {Vector3,Quaternion} from 'three/webgpu';
import {smoothstep} from '../core/math';
import {solveLimb} from '../render/SoldierRig';
import {FIGURE} from '../render/creatures/Figure';

// Intersect posed triangles with the cutting plane. Work in polar
// coordinates about the grip so fitting the edge preserves blade length.

function profile(weapon,sign,pivot){
 const a=weapon.geometry.attributes.position,rows=new Map();
 for(let i=0;i<a.count;i++){
  const x=a.getX(i),y=a.getY(i);
  if(y<.23||Math.abs(a.getZ(i))>.00001)continue;
  if(!rows.has(y)||sign*x>sign*rows.get(y))rows.set(y,x);
 }
 return [...rows].sort(([a],[b])=>a-b).map(([y,x])=>[Math.hypot(x,y+pivot),x,y+pivot]);
}
export class SurfaceContact{
 constructor(a,b,sign,long=a.character==='otter'){
  this.long=long;
  this.sign=sign;
  this.pivot=this.long?.24:.10;
  this.edge=profile(a.weapon,sign,this.pivot);
  this.parts=[b.spine.children[0],b.head,...b.armU,...b.armL,...b.legU,...b.legL,...b.boot,...b.paws.map(p=>p.mesh)].filter(o=>o?.geometry);
  this.point=new Vector3();
  this.scratch=new Vector3();
  this.vertices=[];
 }
 consider(x,y){
  const edge=this.edge,r=Math.hypot(x,y+this.pivot);
  if(y<.08||r<edge[0][0]||r>edge.at(-1)[0])return;
  let j=1;
  while(edge[j][0]<r)j++;
  // Find the actual bevel segment at this radius, including the
  // tapered tip. Interpolating angles would bow a straight edge.
  const [,ax,ay]=edge[j-1],[,bx,by]=edge[j];
  const dx=bx-ax,dy=by-ay,k=dx*dx+dy*dy,d=ax*dx+ay*dy;
  const f=(Math.sqrt(Math.max(0,d*d+k*(r*r-ax*ax-ay*ay)))-d)/k;
  const bevel=Math.atan2(ax+dx*f,ay+dy*f);
  const turn=this.sign*(bevel-Math.atan2(x,y+this.pivot));
  if(turn>this.turn){
   this.turn=turn;this.point.set(x,y,0);
  }
 }
 measure(w){
  this.turn=-Infinity;this.point.set(0,0,0);
  const inv=w.matrixWorld.clone().invert();
  for(const o of this.parts){
   const geo=o.geometry,index=geo.index,attr=geo.attributes.position;
   const mat=inv.clone().multiply(o.matrixWorld);
   const verts=this.vertices;
   if(o.isSkinnedMesh){
    for(let i=0;i<attr.count;i++)o.getVertexPosition(i,verts[i]??=new Vector3()).applyMatrix4(mat);
   }else{
    for(let i=0;i<attr.count;i++)(verts[i]??=new Vector3()).fromBufferAttribute(attr,i).applyMatrix4(mat);
   }
   const n=index?index.count:attr.count;
   for(let j=0;j<n;j+=3){
    const a=verts[index?index.getX(j):j],b=verts[index?index.getX(j+1):j+1],c=verts[index?index.getX(j+2):j+2];
    if((a.z<0)===(b.z<0)&&(b.z<0)===(c.z<0))continue;
    this.cross(a,b);this.cross(b,c);this.cross(c,a);
   }
  }
  this.point.applyMatrix4(w.matrixWorld);
 }
 cross(a,b){
  if((a.z<0)===(b.z<0))return;
  const p=this.scratch.lerpVectors(a,b,a.z/(a.z-b.z));
  this.consider(p.x,p.y);
 }
 fit(r,pair){
  const t=pair.frame,drive=pair.attack.endsWith('3'),hit=drive?59:pair.impact;
  const end=drive?102:hit+3;
  const weight=smoothstep(hit-21,hit-12,t)*(1-smoothstep(end,end+8,t));
  this.touch=null;
  if(!weight)return;
  const w=r.weapon;
  this.measure(w);
  const dt=Math.max(0,t-(this.last??t-.5));
  this.last=t;
  const valid=Number.isFinite(this.turn);
  // Let the wrists carry the cut past a silhouette change rather than
  // snapping back as the last triangle leaves the cutting plane.
  const beat=t-hit;
  // Lead the wrist out around the approaching shoulder. Let the edge
  // close the final few centimetres on the synchronized hit tick.
  const early=this.long?(pair.attack.endsWith('1')?.36:1.58):1.08;
  const wind=drive?0:early*(1-smoothstep(-5,-1,beat));
  const gap=drive?.055*(1-smoothstep(-2,0,beat))+.45*smoothstep(94,102,t):
   .22*(1-smoothstep(-1.6,0,beat))+(this.long?.14:.225)*(1-smoothstep(-.5,0,beat))+.32*smoothstep(.3,1.55,beat);
  const desired=Math.max(wind,valid?Math.max(0,Math.min(1.63,this.turn+gap)):0);
  const prev=this.angle??0;
  const angle=this.angle=prev+Math.max(-dt*.38,Math.min(dt*.47,desired*weight-prev));
  const before=w.quaternion.clone();
  const center=w.position.clone().add(new Vector3(0,-this.pivot,0).applyQuaternion(before));
  w.rotateZ(this.sign*angle);
  if(this.previous)w.quaternion.copy(this.previous.rotateTowards(w.quaternion,dt*.53));
  this.previous=w.quaternion.clone();
  w.position.copy(center).add(new Vector3(0,this.pivot,0).applyQuaternion(w.quaternion));
  if(valid&&Math.abs(this.turn-angle)<.012)this.touch=this.point.clone();
  const shape=FIGURE[r.character],chest=r.hips.quaternion.clone().multiply(r.spine.quaternion);
  const inverse=chest.clone().invert();
  const delta=inverse.clone().multiply(w.quaternion).multiply(before.invert()).multiply(chest);
  for(let i=this.long?0:1;i<2;i++){
   const arm=r.armU[i],fore=r.armL[i],paw=r.paws[i].mesh;
   const palm=delta.clone().multiply(arm.quaternion).multiply(fore.quaternion).multiply(paw.quaternion);
   const hand=w.position.clone().add(new Vector3(0,i?0:-.144,0).applyQuaternion(w.quaternion));
   r.spine.worldToLocal(r.root.localToWorld(hand));
   const reach=shape.arm+shape.fore-.003;
   const near=Math.abs(shape.arm-shape.fore)+.021;
   const dist=hand.distanceTo(arm.position);
   if(i===1&&!this.long&&(dist>reach||dist<near)){
    hand.sub(arm.position).setLength(dist>reach?reach:near).add(arm.position);
    w.position.copy(r.root.worldToLocal(r.spine.localToWorld(hand.clone())));
   }
   solveLimb(arm,fore,hand,shape.arm,shape.fore,new Vector3(i?1.2:-1.2,-.77,-.55));
   paw.quaternion.multiplyQuaternions(arm.quaternion,fore.quaternion).invert().multiply(palm);
  }
  r.root.updateMatrixWorld(true);
  for(const paw of r.paws)paw.mesh.skeleton.update();
 }
}

