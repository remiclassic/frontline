import {Vector3,Matrix4,Triangle} from 'three/webgpu';

// Sweep strips along both bevels and the spine between the previous
// and current samples. Contacts only position effects for resolved hits.
export class BladeSweep{
 constructor(curved){
  this.samples=[];
  const profile=curved?[[.17,.05],[.42,.059],[.64,.075],[.76,.079],[.905,.046],[1,0]]:
   [[.114,.065],[.52,.055],[.83,.049],[.91,.038],[1,0]];
  for(const [t,r] of profile){
   const x=curved?.158*t**3:0,y=.11+t*(curved?.852:1.16);
   for(const side of [-1,0,1])this.samples.push(new Vector3(x+side*r,y,0));
  }
  this.current=this.samples.map(()=>new Vector3());
  this.last=this.samples.map(()=>new Vector3());
  this.local=this.samples.map(()=>new Vector3());
  this.old=this.samples.map(()=>new Vector3());
  this.inverse=new Matrix4();this.tri=new Triangle();
  this.motion=new Vector3();this.cross=new Vector3();this.point=new Vector3();
 }
 sample(r){
  const hold=this.last;
  this.last=this.current;this.current=hold;
  this.samples.forEach((p,i)=>this.current[i].copy(p).applyMatrix4(r.weapon.matrixWorld));
  if(!this.ready)this.current.forEach((p,i)=>this.last[i].copy(p));
  this.ready=true;
 }
 contact(receiver,guard){
  const parts=guard?[receiver.shield.visible?receiver.shield:receiver.weapon]:
   [receiver.spine.children[0],receiver.head,...receiver.armU,...receiver.armL,...receiver.legU,...receiver.legL];
  let first=Infinity;
  for(const part of parts){
   if(!part.geometry)continue;
   this.inverse.copy(part.matrixWorld).invert();
   const g=part.geometry;
   if(!g.boundingBox)g.computeBoundingBox();
   const box=g.boundingBox;
   let possible=false;
   for(let i=0;i<this.current.length;i++){
    const a=this.old[i].copy(this.last[i]).applyMatrix4(this.inverse);
    const b=this.local[i].copy(this.current[i]).applyMatrix4(this.inverse);
    if(box.containsPoint(a)||box.containsPoint(b))possible=true;
    if(i>=3){
     this.tri.set(this.old[i-3],a,b);
     possible||=box.intersectsTriangle(this.tri);
     this.tri.set(this.old[i-3],b,this.local[i-3]);
     possible||=box.intersectsTriangle(this.tri);
    }
   }
   if(!possible)continue;
   const pos=g.attributes.position,idx=g.index;
   for(let k=0;k<(idx?.count??pos.count);k+=3){
    const tri=this.tri;
    tri.a.fromBufferAttribute(pos,idx?idx.getX(k):k);
    tri.b.fromBufferAttribute(pos,idx?idx.getX(k+1):k+1);
    tri.c.fromBufferAttribute(pos,idx?idx.getX(k+2):k+2);
    tri.getNormal(this.motion);
    for(let i=0;i<this.current.length;i++){
     const a=this.old[i],b=this.local[i];
     const gap=this.motion.dot(tri.a)-this.motion.dot(a);
     const span=this.motion.dot(b)-this.motion.dot(a);
     const u=gap/span;
     if(u>=0&&u<first&&u<=1&&tri.containsPoint(this.cross.lerpVectors(a,b,u))){
      first=u;this.point.copy(this.cross).applyMatrix4(part.matrixWorld);
     }
     if(i>=3&&first>1){
      const c=this.local[i-3],v=(this.motion.dot(tri.a)-this.motion.dot(c))/(this.motion.dot(b)-this.motion.dot(c));
      if(v>=0&&v<=1&&tri.containsPoint(this.cross.lerpVectors(c,b,v))){
       first=1;this.point.copy(this.cross).applyMatrix4(part.matrixWorld);
      }
     }
    }
   }
  }
  return first<=1?this.point.clone():null;
 }
 rail(){
  for(let i=this.current.length-1;i>=0;i--){
   const a=this.last[i],b=this.current[i];
   for(const [axis,bound] of [['x',10.6],['z',8.6]]){
    if(Math.abs(a[axis])>=bound||Math.abs(b[axis])<bound)continue;
    const t=(Math.sign(b[axis])*bound-a[axis])/(b[axis]-a[axis]);
    const p=this.point.lerpVectors(a,b,t);
    if(Math.abs(p.y-.46)<.13||Math.abs(p.y-.77)<.13)return p.clone();
   }
  }
  return null;
 }
}

