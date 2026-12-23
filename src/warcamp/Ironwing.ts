import * as T from 'three/webgpu';
import {GeoAcc,UNIT,release,sharedMat} from '../world/Geo';
import {quad,type V3} from '../render/creatures/Sculpt';
import {smoothstep} from '../core/math';

export interface TraversalPose{
 mode:string;progress:number;handY:number;wallDistance:number;ready:boolean;bank?:number;scrambling?:boolean;lift?:number;mastery?:boolean;
}

const gold=0xd59843,light=0xffdb78,walnut=0x653326,steel=0x293544;
const mesh=(a:GeoAcc)=>{
 const m=new T.Mesh(a.build(),sharedMat);m.castShadow=m.receiveShadow=true;return m;
};
function journal(a:GeoAcc,x:number,y:number,z:number,r:number){
 for(const [s,d,c] of [[1,.096,steel],[.86,.116,gold],[.61,.126,walnut],[.38,.14,light]])
   a.prim(UNIT.cyl16,x,y,z,r*s,d,r*s,c,Math.PI/2);
 for(let n=0;n<8;n++){
   const t=n*Math.PI/4;
   a.prim(UNIT.ico,x+r*.343*Math.sin(t),y+r*.343*Math.cos(t),z+.061,.017,.017,.017,light);
 }
}
// Four articulated spars. Each sail has its own camber, scalloped hem,
// painted chevron, stitched leading edge and an underside visible in flight.
function leaf(outer:boolean){
 const a=new GeoAcc(),length=outer?1.08:1.18;
 function point(u:number,v:number):V3{
   const sweep=outer?.28*u:0;
   const chord=outer?1.08-.91*u:.83+.25*u;
   const billow=.082*Math.sin(Math.PI*v)*(.78+.22*Math.sin(Math.PI*6*u));
   return [u*length,billow+(outer?.19*u*u:0),sweep-.38+chord*v-.08*v*v*Math.abs(Math.sin(u*Math.PI*3))];
 }
 const bands=[0,.046,.076,.31,.36,.68,.74,.93,1];
 for(let n=0;n<12;n++)for(let k=1;k<bands.length;k++){
   const [u,v]=[n/12,(n+1)/12],a0=point(u,bands[k-1]),b=point(v,bands[k-1]),c=point(v,bands[k]),d=point(u,bands[k]);
   const paint=k===1?walnut:k===2||k===7?light:k===8?gold:k===4?0x8acabe:
     outer&&n>=8?0xaa3929:[0x13605b,0x257971,0x206963][Math.floor(n/4)];
   quad(a,a0,d,c,b,paint);quad(a,b,c,d,a0,paint);
 }
 for(const u of [0,1/3,2/3,1]){
   const p=point(u,0),end=point(u,1);
   a.prim(UNIT.cyl6,p[0],p[1],(p[2]+end[2])*.5,.038,end[2]-p[2]+.11,.038,walnut,Math.PI/2);
   a.prim(UNIT.ico1,...end,.07,.07,.108,gold);
 }
 for(let n=0;n<6;n++){
   const p=point(n/6,0),q=point((n+1)/6,0);
   const dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2];
   a.prim(UNIT.cyl,(p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2,.064,Math.hypot(dx,dy,dz)+.02,.064,n%3===0?gold:walnut,0,-Math.atan2(dz,dx),Math.atan2(dy,Math.hypot(dx,dz))+Math.PI/2);
 }
 journal(a,0,0,-.34,.143);
 return mesh(a);
}
export class Ironwing{
 readonly mount=new T.Group();
 private frames=new T.Group();
 private sails=[-1,1].map(side=>{
   const hub=new T.Group(),spar=leaf(false),tip=leaf(true);
   hub.scale.x=side;hub.add(spar);spar.add(tip);tip.position.x=1.18;
   return {hub,spar,tip,side};
 });
 private levers:T.Mesh;
 private openness=0;
 private flex=0;
 private eyes?:T.Mesh;
 // Only the upper control bail and the wind ribbons enter the peripheral view.
 // Keep the optical centre clear on both tall and wide screens.
 view(camera:T.PerspectiveCamera,on:boolean){
   if(!on){if(this.eyes)this.eyes.visible=false;return;}
   if(!this.eyes){
     const rig=new GeoAcc();
     for(const side of [-1,1]){
       const x=side*.8;
       rig.prim(UNIT.cyl,x,.94,0,.044,.54,.044,steel,0,0,-.27*side);
       rig.prim(UNIT.cyl,x-.042*side,.768,0,.059,.196,.059,walnut,0,0,-.27*side);
       for(const v of [-1,1])rig.prim(UNIT.cyl,x-.042*side+v*.026*side,.768+.094*v,0,.074,.023,.074,gold,0,0,-.27*side);
       journal(rig,x,.94,0,.137);
       rig.box(x+side*.082,.845,0,.062,.24,.022,0x187e71,0,0,.45*side);
       rig.box(x+side*.118,.771,0,.067,.027,.024,light,0,0,.45*side);
     }
     this.eyes=new T.Mesh(rig.build(),sharedMat);
     this.eyes.name='Ironwing · steering bails';
     camera.add(this.eyes);
   }
   const d=.45,h=d*Math.tan(camera.fov*Math.PI/360);
   this.eyes.scale.set(h*camera.aspect,h,h);
   this.eyes.position.set(0,h*(1-this.openness)*.49,-d);
   this.eyes.visible=true;
 }
 constructor(){
   const pack=new GeoAcc(),grips=new GeoAcc();
   pack.box(0,-.11,0,.284,.42,.122,walnut);
   journal(pack,0,-.05,.08,.263);
   for(const d of [-1,1]){
     pack.prim(UNIT.cyl,d*.158,-.104,0,.083,.429,.083,steel);
     for(const h of [-.27,.034])pack.prim(UNIT.cyl,d*.158,h,0,.098,.064,.098,gold);
     grips.prim(UNIT.cyl,d*.31,0,-.287,.04,.626,.04,steel,Math.PI/2);
     grips.prim(UNIT.cyl,d*.31,0,-.52,.066,.21,.066,walnut,Math.PI/2);
     grips.prim(UNIT.ico1,d*.31,0,-.634,.08,.08,.08,gold);
   }
   grips.box(0,0,0,.7,.062,.072,gold);
   this.levers=mesh(grips);
   const yoke=new GeoAcc();
   yoke.prim(UNIT.cyl,0,0,0,.093,.85,.093,walnut,0,0,Math.PI/2);
   for(const d of [-1,1]){
     yoke.prim(UNIT.cyl,d*.19,-.39,0,.072,.87,.072,gold,0,0,-d*.38);
     yoke.prim(UNIT.cyl,d*.315,0,0,.108,.136,.108,gold,0,0,Math.PI/2);
   }
   this.frames.add(mesh(yoke));
   this.mount.name='Ironwing · osprey folding frame';
   this.mount.add(mesh(pack),this.frames,this.levers);
   for(const s of this.sails)this.frames.add(s.hub);
 }
 tick(dt:number,open:boolean,ready:boolean,shoulder:number,reduced:boolean,hidden:boolean,bank=0,lift=0,mastery=false){
   this.openness=T.MathUtils.clamp(this.openness+(open?1:-1)*dt*(reduced?10:2.55),0,1);
   const t=smoothstep(0,1,this.openness);
   // The outer sail catches the load after the main spars unfold. Ease
   // that load off before the tips nest against the folded pack.
   const load=open&&!reduced&&mastery?.015*lift+.042*Math.sin(Math.PI*t):0;
   this.flex+=(load-this.flex)*(1-Math.exp(-12*dt));
   this.mount.visible=(ready||t>0)&&(!hidden||open);
   this.mount.position.set(0,shoulder-.057,.305);
   this.frames.position.set(0,.12+t*.49+this.flex*.25,.102);
   this.frames.rotation.z=reduced?0:-bank*.17*t;
   if(this.eyes)this.eyes.rotation.z=reduced?0:-bank*.32*t;
   this.frames.scale.set(.36+.64*t,.42+.58*t,.14+.86*t);
   this.levers.visible=t>.05;
   this.levers.position.y=.06+t*.14;
   this.levers.scale.z=t;
   for(const {side,spar,tip,hub} of this.sails){
     hub.position.x=side*(.27+.12*t);
     spar.rotation.z=-1.53+1.64*t+(reduced?0:side*bank*.14*t);
     tip.rotation.z=(1-smoothstep(.26,1,this.openness))*3.02-.18*t+this.flex*t;
   }
   return t;
 }
 dispose(){
   if(this.eyes){this.eyes.removeFromParent();release(this.eyes);this.eyes.geometry.dispose();}
   this.mount.removeFromParent();release(this.mount);
   this.mount.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
 }
}
