import type {Game} from '../Game';
import type {CampActor} from '../warcamp/CampActor';
import type {Walker} from '../warcamp/Walker';
import {Sparring} from '../warcamp/AcademySparring';
import {forestMask} from '../world/Layout';
import {policy} from './Trails';

export function suspicion(value:number,dt:number,visible:boolean,quiet:boolean,covered:boolean){
 const rate=visible?(quiet?.57:1.25)*(covered?.38:1):-.67;
 return Math.min(1,Math.max(0,value+dt*rate));
}
export function guardWindow(time:number,open:number){
 return time<open?'Counter now':time%2.4>=1.6?'Parry now':'Watch the sabre';
}

export class TrailPatrol{
 private spar?:Sparring;
 private prior?:{first:boolean,item:string};
 private time=0;
 private finish=0;
 private ready=false;
 private approach=0;
 private hit={t:0,nx:0,ny:0,nz:0,mat:0};
 get fighting(){return !!this.prior;}
 sees(g:Game,w:Walker,x:number,z:number,yaw:number){
   const dx=w.x-x,dz=w.z-z,d=Math.hypot(dx,dz);
   if(d>11||policy(w.x,w.z)!=='training'||(d>1.65&&(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)<.48*d))return false;
   const y=g.terrain.heightAt(x,z)+1.5,dy=w.y+1.03-y,r=Math.max(.001,Math.hypot(dx,dy,dz));
   return !g.col.raycast(x,y,z,dx/r,dy/r,dz/r,r,this.hit)&&g.terrain.raycast(x,y,z,dx/r,dy/r,dz/r,r,.45)>=r;
 }
 covered(w:Walker){return forestMask(w.x,w.z)>.56;}
 prompt(){
   if(!this.fighting)return 'Challenge watch · Practice sabres';
   if(this.finish)return this.spar!.against?'Watch wins · One touch':'Bout won · One touch';
   return this.ready?guardWindow(this.time,this.spar!.open):'Face the instructor';
 }
 use(g:Game,w:Walker,q:{x:number,z:number,actor:CampActor},pulse:(p:number)=>void){
   const spar=this.spar??=new Sparring(g.gr.scene);
   if(!this.prior){
     this.prior={first:w.first,item:w.item};
     this.ready=false;this.approach=this.finish=this.time=0;
     w.poseFirst(true);w.item='sabre';spar.begin();spar.x=q.x;spar.z=q.z;
     q.actor.atHome();q.actor.emote('idle',false);
     return 'First touch wins. Parry the swing, then counter. Walk away to leave.';
   }
   if(!this.ready||this.finish)return this.prompt();
   const phase=guardWindow(this.time,spar.open);
   if(phase==='Counter now'){
     w.rangeSwing=.31;
     const dx=spar.x-w.x,dz=spar.z-w.z;
     if(Math.hypot(dx,dz)>2.6||-Math.sin(w.yaw)*dx-Math.cos(w.yaw)*dz<.45*Math.hypot(dx,dz))return 'Face the instructor';
     this.finish=.8;pulse(.48);
     g.audio.hit(true,false);
     if(!g.settings.data.reducedMotion)g.effects?.accent('slash',spar.x,q.actor.root.position.y+1.1,spar.z,.64,0xffe3a4);
     return 'Clean touch · Bout won';
   }
   spar.guard();
   if(phase!=='Parry now'||spar.distance(w)>2.6)return 'Wait for the swing';
   spar.open=this.time+2.4-this.time%2.4+1.37;
   pulse(.31);g.audio.play('thud','sfx',.54,1.45,spar.x,w.y+1,spar.z);
   return 'Parried · Counter now';
 }
 advance(g:Game,w:Walker,q:{x:number,z:number,actor:CampActor},dt:number){
   const spar=this.spar!;
   if(!w.first||w.item!=='sabre'||Math.hypot(w.x+38,w.z+59)>2.65||this.time>18){this.stop(w);return;}
   if(this.finish>0&&(this.finish-=dt)<=0){this.stop(w);return;}
   // Walk the instructor into the lane. The first attack starts only after arrival.
   if(!this.ready){
     this.approach+=dt;
     if(this.approach>8){this.stop(w);return;}
     const dx=w.x-1.95*Math.sin(w.yaw)-spar.x,dz=w.z-1.95*Math.cos(w.yaw)-spar.z;
     const r=Math.hypot(dx,dz);
     if(r<.16)this.ready=true;
     else{
       const a=Math.min(1,dt*3.8/r);
       q.x=spar.x+=dx*a;q.z=spar.z+=dz*a;
       q.actor.tick(dt,q.x,q.z,Math.atan2(q.x-w.x,q.z-w.z),3.8,g.terrain.heightAt(q.x,q.z));
       return;
     }
   }
   const cycle=Math.floor(this.time/2.4);
   this.time+=dt;
   spar.animate(w,g.gr.camera,dt,this.time,g.settings.data.reducedMotion,q.actor,(x,z)=>({x,z,y:g.terrain.heightAt(x,z)}));
   q.x=spar.x;q.z=spar.z;
   if(!this.finish&&cycle!==Math.floor(this.time/2.4)&&this.time>=spar.open&&spar.distance(w)<1.68){
     spar.against=1;this.finish=1.25;g.audio.play('thud','sfx',.5,.95,q.x,w.y+1,q.z);
   }
 }
 stop(w:Walker){
   if(this.prior&&w.item==='sabre'){
     w.item=this.prior.item;w.rangeSwing=0;w.poseFirst(this.prior.first);
   }
   this.prior=undefined;this.spar?.stop();this.spar?.dispose();this.spar=undefined;
 }
}
