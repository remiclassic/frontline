import {masteryEnabled} from './TraversalFlags';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import type {Collider,RayHit} from '../world/Colliders';
import {WATER_Y} from '../world/Layout';
import {STAMINA} from '../config';
import {clamp,smoothstep} from '../core/math';
import {LOOK} from '../render/Look';

export type TrailMode='walk'|'hang'|'climb'|'mantle'|'glide'|'swim'|'fall'|'dive'|'slide';
// Warm air off the Crownpine limestone and the high western shelf.
export {lifts} from './AirCurrents';
import {thermal} from './AirCurrents';
const reach=1.60, grip=.36, radius=.34;
const wild=(x:number,z:number)=>Math.abs(x)<=144&&Math.abs(z)<=144&&
 (Math.abs(x)>83||z>42||z< -48)&&!(x>106&&z< -133);

// Project onto the nearest point of the original collider in its local frame.
// A rounded path around convex box corners keeps the same hand clearance.
function nearest(c:Collider,x:number,z:number,out:{x:number,z:number}){
 const dx=x-c.x,dz=z-c.z;
 if(c.kind===1){
   const s=c.r/(Math.hypot(dx,dz)||1);
   out.x=c.x+dx*s;out.z=c.z+dz*s;
 }else{
   const u=clamp(dx*c.c-dz*c.s,-c.hx,c.hx),v=clamp(dx*c.s+dz*c.c,-c.hz,c.hz);
   out.x=c.x+u*c.c+v*c.s;out.z=c.z-u*c.s+v*c.c;
 }
}

/** Additional support constraints on Walker. Ordinary locomotion, landings,
 * equipment, stride integration and collision remain owned by Walker. */
export class TrailTraversal{
 readonly mastery=masteryEnabled();
 breath=1;
 bank=0;
 lift=0;
 slideSpeed=0;
 private surfacing=false;
 private depthRate=0;
 private lastYaw=0;
 mode:TrailMode='walk';
 progress=0;
 stamina=1;
 yaw=0;
 handY=0;
 wallDistance=grip;
 hint='';
 ready=true;
 wingEquipped=true;
 swimPace=3.1;
 glideX=0;
 glideZ=0;
 private spent=false;
 private delay=0;
 private hangTime=0;
 private retry=0;
 private check=0;
 private elapsed=0;
 private face?:Collider;
 private slope=false;
 private fromY=0;
 private fromX=0;
 private fromZ=0;
 private across=0;
 private vault=false;
 private approved=new WeakSet<Collider>();
 private nearby:Collider[]=[];
 private hit:RayHit={t:0,nx:0,ny:0,nz:0,mat:0};
 private probe={x:0,z:0};
 get scrambling(){return this.mastery&&this.mode==='climb'&&this.slope;}
 get attached(){return this.mode==='climb'||this.mode==='hang'||this.mode==='mantle';}
 registerClimb(c:Collider){this.approved.add(c);return ()=>this.approved.delete(c);}
 snapshot(){
   const {mode,progress,yaw,handY,stamina,wallDistance,ready}=this;
   return {mode,progress,yaw,handY,stamina,wallDistance,ready};
 }
 reset(){
   this.mode='walk';this.bank=this.lift=this.slideSpeed=0;this.surfacing=false;this.slope=false;this.face=undefined;this.hint='';
   this.progress=this.hangTime=this.check=this.retry=0;this.nearby.length=0;
 }
 private exert(n:number){
   this.stamina=Math.max(0,this.stamina-n);this.delay=STAMINA.delay;
   if(!this.stamina)this.spent=true;
 }
 private clear(g:Game,x:number,y:number,z:number){
   if(Math.abs(x)>144.95||Math.abs(z)>144.95||g.terrain.heightAt(x,z)>y+.04)return false;
   this.probe.x=x;this.probe.z=z;
   return !g.col.resolveCircle(this.probe,radius,y,1.76,.005);
 }
 private top(g:Game,w:Walker){
   return Math.max(g.terrain.heightAt(w.x,w.z),g.col.groundTop(w.x,w.z,w.y,0),WATER_Y-1.14);
 }
 private pick(w:Walker,g:Game,grounded:boolean){
   const fx=-Math.sin(w.yaw),fz=-Math.cos(w.yaw);
   for(const h of [.43,1.25,.12]){
     if(!g.col.raycast(w.x,w.y+h,w.z,fx,0,fz,1.04,this.hit))continue;
     const c=this.hit.collider;
     if(!c||this.hit.t<.25||c.y1<w.y+.12||this.hit.nx*fx+this.hit.nz*fz>-.53)continue;
     if(!this.approved.has(c)&&!(wild(w.x,w.z)&&wild(c.x,c.z)&&
       (c.trunk||c.surface==='rock'||this.mastery&&['sandstone','moss','gravel'].includes(c.surface??''))))continue;
     if(c.y0>w.y+1.1||c.y1-w.y>25)continue;
     if(!c.trunk&&Math.min(c.hx,c.hz)<.31&&(!this.approved.has(c)||c.kind===1||c.y1-w.y>1.15))continue;
     return c;
   }
   if(!grounded&&!w.actor.soldier.swimming||!wild(w.x,w.z))return;
   const rise=g.terrain.heightAt(w.x+fx,w.z+fz)-w.y;
   if(rise>(this.mastery?.46:.58)&&rise<3.3&&(!w.actor.soldier.swimming||rise>.85))return 'slope';
 }
 private release(w:Walker){
   this.reset();this.mode='fall';this.retry=.28;
   w.velY=Math.min(0,w.velY);
 }
 private pull(w:Walker,g:Game,c:Collider){
   if(c.trunk||this.stamina<STAMINA.vault)return false;
   const fx=-Math.sin(this.yaw),fz=-Math.cos(this.yaw);
   const depth=2*(Math.abs(fx*c.c-fz*c.s)*c.hx+Math.abs(fx*c.s+fz*c.c)*c.hz);
   this.vault=c.kind===0&&depth<.8&&c.y1-w.y<1.16;
   this.across=this.vault?2*grip+depth:grip+Math.min(.46,c.hx*.8,c.hz*.8);
   const x=w.x+fx*this.across,z=w.z+fz*this.across;
   if(this.vault){
     const end=Math.max(g.terrain.heightAt(x,z),g.col.groundTop(x,z,c.y1,0));
     if(end<w.y-.65||!this.clear(g,x,end,z))return false;
   }
   if((!this.vault&&Math.abs(g.col.groundTop(x,z,c.y1,0)-c.y1)>.01)||
      g.col.ceiling(w.x,w.z,radius,w.y+1.76,c.y1+1.84)<c.y1+1.84)return false;
   for(let j=0;j<=6;j++)if(!this.clear(g,w.x+fx*this.across*j/6,c.y1,w.z+fz*this.across*j/6))return false;
   this.fromX=w.x;this.fromY=w.y;this.fromZ=w.z;
   this.progress=0;this.mode='mantle';this.exert(STAMINA.vault);
   return true;
 }
 private mantle(g:Game,w:Walker,c:Collider,dt:number){
   const step=c.y1-this.fromY;
   this.progress=Math.min(1,this.progress+dt/(.37+.24*step));
   const p=this.progress,d=this.across*smoothstep(.48,1,p);
   const y=this.fromY+step*smoothstep(0,.54,p)+.07*Math.sin(Math.PI*p);
   const x=this.fromX-Math.sin(this.yaw)*d,z=this.fromZ-Math.cos(this.yaw)*d;
   if(!this.clear(g,x,y,z)){this.release(w);return;}
   w.x=x;w.y=y;w.z=z;this.handY=c.y1;
   this.wallDistance=grip-d;
   if(p>=1){if(this.vault)this.release(w);else this.reset();}
 }
 private wall(w:Walker,g:Game,c:Collider,dt:number,right:number,up:number,jump:boolean){
   g.col.near(w.x,w.z,1.2,this.nearby);
   if(!this.nearby.includes(c)){this.release(w);return;}
   if(this.mode==='mantle'){this.mantle(g,w,c,dt);return;}
   const factor=g.wx==='rain'?.78:1;
   const dx=Math.cos(this.yaw)*right*dt*1.46*factor,dz=-Math.sin(this.yaw)*right*dt*1.46*factor;
   nearest(c,w.x+dx,w.z+dz,this.probe);
   const nx=w.x+dx-this.probe.x,nz=w.z+dz-this.probe.z,length=Math.hypot(nx,nz)||1;
   const a=Math.max(grip,length-4.6*dt)/length;
   const x=this.probe.x+nx*a,z=this.probe.z+nz*a;
   const aligned=length*a<.385;
   const target=c.y1-reach;
   const vy=aligned&&w.y<target-.005?up*dt*2.05*factor:Math.min(0,up)*dt*2.05;
   const y=vy>0?Math.min(target,w.y+vy):w.y+vy;
   if(this.clear(g,x,y,z)){
     this.yaw=Math.atan2(nx,nz);this.wallDistance=length*a;
     w.x=x;w.y=y;w.z=z;
   }else if(up<0||!aligned){this.release(w);return;}
   if(w.y<c.y0-.2||up<0&&w.y<=this.top(g,w)+.035){this.release(w);return;}
   this.handY=Math.min(c.y1,w.y+reach);
   const lip=w.y>=target-.01&&!c.trunk&&aligned;
   this.mode=lip?'hang':'climb';
   this.progress=(this.progress+dt*Math.min(1,Math.hypot(right,up))*1.48)%1;
   this.hangTime=lip&&up>.2?this.hangTime+dt:0;
   this.exert(dt*(.022+.068*Math.min(1,Math.abs(right)+Math.abs(up)))/factor);
   this.hint=lip?'Jump · Pull up   /   Dodge · Drop':'Move · Climb   /   Dodge · Drop';
   if(lip&&(c.y1-w.y<1.16||jump||this.hangTime>.36)){
     if(!this.pull(w,g,c))this.hint='No clear landing · Move sideways or drop';
     else this.hint='';
   }
 }
 private incline(w:Walker,g:Game,dt:number,right:number,up:number){
   const c=Math.cos(this.yaw),s=Math.sin(this.yaw);
   const dx=(c*right-s*up)*dt*1.95,dz=(-s*right-c*up)*dt*1.95;
   const x=w.x+dx,z=w.z+dz,y=g.terrain.heightAt(x,z);
   if(!wild(x,z)||Math.abs(w.y-y)>.64||!this.clear(g,x,y,z)){this.release(w);return;}
   w.x=x;w.y=y;w.z=z;this.handY=y+1.22;this.wallDistance=.48;
   this.progress=(this.progress+dt*Math.hypot(up,right)*1.45)%1;
   this.exert(dt*(.012+.048*Math.min(1,Math.hypot(up,right)))*(g.wx==='rain'?1.32:1));
   this.hint='Move · Scramble   /   Dodge · Release';
   if(this.mastery){
     const gx=g.terrain.heightAt(x-.35,z)-g.terrain.heightAt(x+.35,z);
     const gz=g.terrain.heightAt(x,z-.35)-g.terrain.heightAt(x,z+.35);
     const delta=Math.atan2(gx,gz)-this.yaw;
     if(gx*gx+gz*gz>.04)this.yaw+=clamp(Math.atan2(Math.sin(delta),Math.cos(delta)),-dt*1.6,dt*1.6);
   }
   if(g.terrain.heightAt(x-s,z-c)-y<(this.mastery?.32:.42)||this.spent)this.reset();
 }
 private openSky(w:Walker,g:Game){
   if(!wild(w.x,w.z)||g.col.ceiling(w.x,w.z,.72,w.y+1.5,w.y+2.9)<w.y+2.9)return false;
   const c=Math.cos(w.yaw),s=Math.sin(w.yaw);
   for(const side of [-1,1])if(g.col.raycast(w.x,w.y+1.96,w.z,side*c,0,-side*s,2.12,this.hit))return false;
   return true;
 }
 // The existing swimmer remains active throughout a dive, including ascent.
 diveStep(w:Walker,dt:number,bed:number){
   const water=WATER_Y-1.14;
   const target=this.surfacing?2.75:this.depthRate;
   w.velY+=(target-w.velY)*(1-Math.exp(-9*dt));
   w.y=clamp(w.y+w.velY*dt,Math.min(water,bed+.12),water);
   if(w.y>=water-.001&&(this.surfacing||target>=0||bed>=water-.13)){
     this.mode='swim';this.surfacing=false;w.velY=0;
   }
 }
 private descent(w:Walker,g:Game,dt:number,right:number,forward:number,dodge:boolean){
   const x=w.x,z=w.z;
   const gx=g.terrain.heightAt(x-.5,z)-g.terrain.heightAt(x+.5,z);
   const gz=g.terrain.heightAt(x,z-.5)-g.terrain.heightAt(x,z+.5);
   const steep=Math.hypot(gx,gz);
   const c=Math.cos(w.yaw),s=Math.sin(w.yaw);
   if(this.mode!=='slide'){
     if(!dodge||steep<.37||steep>1.35||gx*(c*right-s*forward)+gz*(-s*right-c*forward)<.1)return false;
     w.cancelActions();this.slideSpeed=5.4;
   }else if(dodge||steep<.19||steep>1.5||forward<-.5){this.reset();return true;}
   this.mode='slide';
   this.slideSpeed=Math.min(10,this.slideSpeed+dt*(steep*7+(g.wx==='rain'?1:0)));
   this.glideX=gx/steep*this.slideSpeed+c*right*2;
   this.glideZ=gz/steep*this.slideSpeed-s*right*2;
   this.yaw=Math.atan2(-this.glideX,-this.glideZ);
   this.hint='Steer · Slide   /   Back · Brake';
   return true;
 }
 private currents(w:Walker,g:Game,dt:number,right:number){
   this.lift=0;
   const turn=this.lastYaw-w.yaw;
   this.lastYaw=w.yaw;
   const roll=clamp(right*.28+Math.atan2(Math.sin(turn),Math.cos(turn))*3,-.42,.42);
   this.bank+=(roll-this.bank)*(1-Math.exp(-6*dt));
   this.lift=thermal(w.x,w.y,w.z,g.wx==='rain');
   if(this.lift>2)this.hint='Rising air · Bank to circle';
 }
 // Called just before the normal input edges. A consumed edge must not also
 // trigger a species double jump or dodge on the same simulation step.
 prepare(w:Walker,g:Game,dt:number,grounded:boolean,right:number,up:number,jump:boolean,dodge:boolean,sprint:boolean){
   this.elapsed+=dt;this.delay-=dt;this.retry-=dt;this.check-=dt;
   const swimmer=w.actor.soldier.swimming;
   const restricted=!!(w.ride||g.camp?.livingOnline&&!g.camp.socialTrails||w.keep||w.item||w.usingBinoculars||w.intro||!w.visible||w.actor.soldier.duty||w.carryWeight);
   this.ready=this.wingEquipped&&!restricted;
   if(restricted){this.reset();this.swimPace=3.1;return false;}
   const moving=Math.hypot(right,up);
   if(this.mastery){
     if(this.mode!=='glide'){this.bank*=Math.exp(-8*dt);this.lift=0;this.lastYaw=w.yaw;}
     if(this.mode!=='dive')this.breath=Math.min(1,this.breath+dt*.23);
     if(swimmer&&(this.mode==='dive'||jump&&this.breath>.3&&g.terrain.heightAt(w.x,w.z)<WATER_Y-2.1)){
       if(this.mode!=='dive'){this.mode='dive';w.cancelActions();w.velY=-2;this.surfacing=false;}
       else if(jump||dodge)this.surfacing=true;
       this.breath=Math.max(0,this.breath-dt*(sprint?1/19:1/26));
       if(this.breath<=.09)this.surfacing=true;
       this.depthRate=clamp((WATER_Y-3.52-w.y)*2.4,-2.3,1.35)+Math.sin(w.pitch)*up*3.2;
       this.swimPace=sprint?3.8:2.55;
       this.hint=this.surfacing?'Surfacing':this.breath<.28?'Low breath · Jump to surface':'Breath · Jump to surface';
       return true;
     }
     if(this.mode==='dive')this.reset();
     if(!jump&&grounded&&!this.attached&&(dodge||this.mode==='slide')&&wild(w.x,w.z)&&this.descent(w,g,dt,right,up,dodge))return true;
     if(this.mode==='slide')this.reset();
   }
   if(this.delay<=0&&(grounded||swimmer&&moving<.2)&&!this.attached){
     this.stamina=Math.min(1,this.stamina+dt/STAMINA.recover);
     if(this.stamina>=STAMINA.again)this.spent=false;
   }
   this.swimPace=this.spent?1.95:sprint?4.65:3.1;
   if(this.mode==='glide'){
     if(jump||dodge||this.spent||!this.ready||grounded||swimmer||!this.openSky(w,g)){
       this.release(w);return true;
     }
   }
   if(this.attached){
     if(dodge||this.spent&&this.mode!=='mantle'){this.release(w);return true;}
     if(this.face)this.wall(w,g,this.face,dt,right,up,jump);
     else if(this.slope)this.incline(w,g,dt,right,up);
     return true;
   }
   this.yaw=w.yaw;
   if(this.check<=0||up<=.1||jump)this.hint='';
   if(this.mode!=='glide'){
     this.mode=swimmer?'swim':grounded?'walk':'fall';
     if(swimmer&&moving>.15&&!this.spent)this.exert(dt*(sprint?.099:.024));
     if(!this.spent&&this.retry<=0&&(jump||this.check<=0&&up>.1)){
       this.check=.14;
       const target=this.pick(w,g,grounded);
       if(target){
         this.hint=target==='slope'?'Jump · Scramble':'Jump · Take hold';
         if(jump&&this.stamina>STAMINA.vault+.02){
           w.cancelActions();w.velY=0;
           this.mode='climb';this.progress=0;this.wallDistance=grip;this.handY=w.y+reach;
           this.exert(.02);
           if(target==='slope')this.slope=true;
           else{this.face=target;this.wall(w,g,target,dt,0,0,false);}
           return true;
         }
       }
     }
     if(!grounded&&!swimmer&&w.velY<=0&&this.ready&&!this.spent&&this.retry<=0&&w.y-this.top(g,w)>.95&&this.openSky(w,g)){
       this.hint='Jump · Open Ironwing';
       if(jump&&this.stamina>.08){w.cancelActions();this.mode='glide';this.progress=0;this.exert(.025);}
     }
   }
   if(this.mode==='glide'){
     this.progress=Math.min(1,this.progress+dt*2.7);
     const speed=6.55+2.35*up,wind=LOOK.wind.value;
     this.glideX=-Math.sin(w.yaw)*speed+Math.cos(w.yaw)*right*3.5+wind*(.42+.19*Math.sin(this.elapsed*.73));
     this.glideZ=-Math.cos(w.yaw)*speed-Math.sin(w.yaw)*right*3.5+wind*.14;
     this.exert(dt*.053);
     this.hint='Steer · Ironwing   /   Jump · Fold';
     if(this.mastery)this.currents(w,g,dt,right);
     return true;
   }
   return false;
 }
 glideRise(w:Walker,dt:number){
   const rate=1.96-.43*w.pitch-this.lift;
   w.velY+=(-rate-w.velY)*(1-Math.exp(-13*dt));
   return w.velY*dt;
 }
 finish(w:Walker,grounded:boolean){
   if(this.mode==='slide'&&!grounded)this.mode='fall';
   if(this.mode!=='dive'&&this.mode!=='slide'&&!this.attached&&(grounded||w.actor.soldier.swimming)){
     if(this.mode==='glide'){this.hint='';this.progress=0;}
     this.mode=w.actor.soldier.swimming?'swim':'walk';
   }
   if(this.mastery&&this.mode==='swim'&&w.z> -135&&w.x>100&&this.breath>.3)this.hint='Jump · Dive in deep water';
   w.actor.soldier.stamina=this.stamina;
 }
}
