import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import {button,grid} from '../warcamp/Guide';
import {angleDiff,clamp,damp,yawTo} from '../core/math';
import {loadHunter} from '../core/Hunts';
import {saveError} from '../core/Economy';
import {Suspension} from '../sim/Suspension';
import {turnToward} from '../sim/Facing';
import {WATER_Y} from '../world/Layout';
import {blankBook,keepsakes,stagNames,tackDyes} from './FieldBook';
import {policy} from './Trails';
import {StagRig} from './StagRig';
import {fitTack,StagPace} from './StagPace';

export class ClockworkMount{
 private rig:StagRig;
 get saddle(){return this.rig.root;}
 private ready=false;
 private time=0;
 private enabled=false;
 private wait=0;
 private readonly label=typeof document!=='undefined'?document.getElementById('wc-use'):null;
 private shifted=false;
 private alignPrompt(offset:boolean){
  if(!this.label||this.shifted===offset)return;
  this.shifted=offset;
  this.label.style.left=offset?'min(76%, 100% - 185px)':'';
 }
 private kneel=1;
 private phase=0;
 private pace=new StagPace();
 private sprung=new Suspension('tinstride');
 private v={type:'tinstride' as const,pos:new T.Vector3(),yaw:1.29,pitch:0,roll:0,steer:0,speed:0,passengers:0,driver:null,tow:null};
 private park=new T.Vector3();
 private hit={t:0,nx:0,ny:0,nz:0,mat:0};
 private get notes(){return this.g.camp?.fieldLab?.notes;}
 // Gate rooms have no local save fallback, including while joining or reconnecting.
 private readonly network=typeof location!=='undefined'&&new URLSearchParams(location.search).has('gateQA');
 private get gate(){return this.g.camp?.fieldLab?.region?.gate;}
 private get online(){return !!(this.network||this.g.camp?.livingOnline||this.gate);}
 private get shared(){return this.g.camp?.livingOnline?this.g.camp.socialStable:!this.g.camp?.livingOnline&&this.gate?.sharedFrontier?this.gate:undefined;}
 private get tack(){return this.online?undefined:this.notes?.book.mount;}
 constructor(private g:Game,private w:Walker){
  this.kneel=this.tack?0:1;
  this.park.set(1.6,g.terrain.heightAt(1.6,42),42);
  this.v.pos.copy(this.park);
  this.rig=new StagRig(this.tack);
  this.rig.root.position.copy(this.park);
  this.rig.root.visible=false;g.gr.scene.add(this.rig.root);
 }
 panel(){
  if(this.online)return '';
  const m=this.tack;
  if(!m)return '<h3>Southwatch remounts</h3><p>The road crew heard a spring ticking just beyond Crown Gate. Look before the supper patch.</p>';
  return '<h3>Clockwork stag · '+m.name+'</h3><p>Returns to Southwatch on your next visit. Keep moving to trot, sprint to wind down the spring. Rest or slow down to recharge.</p>'+
   grid(...stagNames.map((n,i)=>button('tack:n'+i,n,'Bridle plate',undefined,m.name===n)))+
   grid(...tackDyes.map((n,i)=>button('tack:d'+i,n,'Enamel and bedroll',undefined,m.dye===i)))+
   grid(...this.notes!.book.found.map(i=>button('tack:c'+i,keepsakes[i][0],m.charm===i?'Remove from saddle':'Hang on saddle',undefined,m.charm===i)));
 }
 select(arg:string){
  if(this.online||!this.tack)return '';
  const old=loadHunter(),next=structuredClone(old);
  if(!next.fieldBook||!fitTack(next.fieldBook,arg))return '';
  if(!this.notes?.commit(next,old))return saveError;
  if(arg[0]!=='n'){
   const prev=this.rig;
   this.rig=new StagRig(this.tack);
   this.g.gr.scene.add(this.rig.root);
   this.rig.root.position.copy(prev.root.position);this.rig.root.rotation.copy(prev.root.rotation);
   this.rig.root.visible=prev.root.visible;prev.dispose();
  }
  return this.tack.name+' · '+tackDyes[this.tack.dye];
 }
 private clear(x:number,z:number){
  const w=this.w,d=Math.hypot(x-w.x,z-w.z);
  return d<.05||!this.g.col.raycast(w.x,w.y+1,w.z,(x-w.x)/d,0,(z-w.z)/d,d,this.hit);
 }
 prompt(){
  const w=this.w,p=this.v.pos;
  const shared=this.shared,stable=shared?.stable;
  if(!this.enabled||this.online&&!stable||!this.notes)return;
  if(stable?.phase==='ridden'&&(!w.ride||stable.owner!==shared?.huntId))return;
  if(w.ride)return 'Dismount · '+this.pace.gait+' · '+Math.round(this.pace.stamina*100)+'% spring';
  if(w.item||this.g.camp?.fieldLab?.carrying||!w.isGrounded||w.traversal?.attached||w.actor.soldier.swimming||
    Math.hypot(p.x-w.x,p.z-w.z)>2.15||Math.abs(p.y-w.y)>.66||!this.clear(p.x,p.z))return;
  if(stable)return stable.phase==='broken'?'Repair the expedition stag':'Ride the expedition stag';
  return this.tack?'Ride '+this.tack.name:this.ready?'Reseat the spring and wind the key':'Inspect the stalled clockwork stag';
 }
 private ground=(x:number,z:number)=>Math.max(this.g.terrain.heightAt(x,z),this.g.col.groundTop(x,z,this.v.pos.y,.34));
 private leave(){
  const w=this.w;
  for(const offset of [1,-1,0,2]){
   const a=this.v.yaw+offset*Math.PI/2,x=w.x+1.3*Math.sin(a),z=w.z+1.3*Math.cos(a),y=this.ground(x,z);
   if(Math.abs(x)>144||Math.abs(z)>144||y<WATER_Y-.15||Math.abs(y-w.y)>.35||!this.clear(x,z)||
      this.g.col.resolveCircle({x,z},.59,y,2.38))continue;
   this.park.set(x,y,z);w.ride=undefined;return true;
  }
  return false;
 }
 use(){
  if(!this.prompt()||this.wait>0)return '';
  const w=this.w;
  this.wait=.45;
  if(this.online){
   const gate=this.shared,stable=gate?.stable;
   if(!gate||!stable)return '';
   if(stable.phase==='broken'){w.emote('tinker');gate.issueTrail('repair');}
   else if(stable.phase==='ready')gate.issueTrail('ride');
   else if(stable.owner===gate.huntId&&w.isGrounded)gate.issueTrail('park');
   return '';
  }
  if(w.ride){
   if(!w.isGrounded||!this.leave())return 'Find level ground with room beside the saddle.';
   return this.tack!.name+' will wait here.';
  }
  if(!this.tack){
   w.emote('tinker');
   this.g.audio.play('clack','sfx',.66,this.ready?1.18:.74,w.x,w.y+1,w.z,3,20,.18);
   if(!this.ready){this.ready=true;return 'The return spring has jumped its slot. The winding key is still in the saddlebag.';}
   const old=loadHunter(),next=structuredClone(old),book=next.fieldBook??=blankBook();
   if(book.mount||this.online)return saveError;
   book.mount={name:stagNames[0],dye:0};
   if(!this.notes?.commit(next,old))return saveError;
   this.wait=1.1;this.g.audio.award();
   return 'Tinstride rises. Change the name and tack in Ironwild keepsakes.';
  }
  if(this.g.col.resolveCircle({x:w.x,z:w.z},.49,w.y,2.68))return 'Step into the open to ride.';
  w.emote('idle');w.cancelActions();
  w.ride={speed:0,height:0,yaw:this.v.yaw,bob:0};
  return 'Hold your stride to trot · Sprint for a burst of speed';
 }
 tick(dt:number,on:boolean){
  const w=this.w,v=this.v,p=v.pos,m=this.rig.root;
  const gate=this.shared,stable=gate?.stable;
  const local=stable?.phase==='ridden'&&!!gate?.huntId&&stable.owner===gate.huntId;
  const remote=stable?.phase==='ridden'&&!local;
  this.enabled=on&&(!this.online||!!stable);
  if(stable&&!local){
   this.park.set(stable.x,this.g.terrain.heightAt(stable.x,stable.z),stable.z);
   if(Math.hypot(p.x-stable.x,p.z-stable.z)>3.5){p.copy(this.park);this.sprung.reset();}
  }
  if(local&&!w.ride&&this.enabled&&w.visible&&w.isGrounded&&!w.keep&&!w.actor.soldier.swimming&&
    Math.hypot(w.x-stable.x,w.z-stable.z)<3.5){
   w.emote('idle');w.cancelActions();p.set(w.x,w.y,w.z);
   w.ride={speed:0,height:0,yaw:stable.yaw,bob:0};
  }
  const d=Math.hypot(w.x-p.x,w.z-p.z);
  if(this.online&&!local||w.keep||w.actor.soldier.swimming||d>3.5||!w.visible){
   if(w.ride){w.ride=undefined;p.copy(this.park);this.sprung.reset();}
  }
  m.visible=(!this.online||!!stable)&&d<55&&!w.keep&&w.visible;
  this.alignPrompt(!!this.label&&!this.g.touch&&window.innerWidth>=850&&m.visible&&d<2.2&&!!this.prompt());
  if(!this.enabled||!m.visible)return;
  this.time+=dt;this.wait-=dt;
  const r=w.ride,t=r?w:this.park,dx=t.x-p.x,dz=t.z-p.z;
  const speed=remote?Math.min(13,Math.hypot(dx,dz)*12):r&&r.height>1.27?Math.min(14,Math.hypot(dx,dz)/Math.max(.001,dt)):0;
  this.pace.step(dt,speed,!!r?.sprint,policy(w.x,w.z)==='social');
  const yaw=stable&&!local?stable.yaw:speed>.45?yawTo(dx,dz):r?w.yaw:v.yaw;
  v.steer=clamp(angleDiff(v.yaw,yaw),-1,1);
  v.yaw=turnToward(v.yaw,yaw,dt,5,12);
  v.speed=speed;
  const shift=r&&r.height>1.1?1:1-Math.exp(-(remote?15:12)*dt);
  p.x+=dx*shift;p.z+=dz*shift;
  if(Math.abs(p.y-t.y)>.5)p.y=t.y;
  this.sprung.step(v,dt,this.ground,t.y-.24);
  const stalled=stable?stable.phase==='broken':!this.tack;
  this.kneel=damp(this.kneel,stalled?1:0,4.8,dt);
  const old=this.phase;
  this.phase+=dt*Math.min(19,speed*3.12);
  const amp=Math.min(1,speed*.27),bob=amp*(.021*Math.cos(2*this.phase)-.018);
  if(Math.floor(this.phase/Math.PI)!==Math.floor(old/Math.PI)){
   this.g.audio.play('clack','sfx',.26,.65+.05*Math.sin(old/2),p.x,p.y+.27,p.z,3,18,.085);
   if(speed>8&&!stable)this.g.cues.noise(p.x,p.z,11);
  }
  if(r){
   r.height=Math.min(1.32,r.height+dt*3.6);r.speed=r.height<1.3?0:this.pace.speed;
   r.yaw=v.yaw;r.bob=bob+clamp(p.y-w.y,-.16,.16);
  }
  m.position.set(p.x,p.y+bob-this.kneel*.27,p.z);
  m.rotation.set(clamp(v.pitch,-.32,.32),v.yaw,clamp(v.roll,-.22,.22),'YXZ');
  this.rig.pose(this.phase,this.sprung.travel,amp,bob,this.kneel,this.time);
 }
 dispose(){this.alignPrompt(false);this.w.ride=undefined;this.rig.dispose();}
}
