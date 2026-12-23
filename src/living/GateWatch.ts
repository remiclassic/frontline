import {grottoSection} from '../warcamp/GrottoPath';
import {accountSeat} from './Traits';
import type {AccountQA} from '../warcamp/AccountQA';
import type {Hunt,Intent} from './ThornHunt';
import {Mesh} from 'three/webgpu';
import {sharedMat} from '../world/Geo';
import {drillRifle,meleeArt} from '../render/MeleeArt';
import {Grip,carryProp} from '../warcamp/CampProps';
import {trails} from './Trails';
import {CampActor} from '../warcamp/CampActor';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import {prop} from './CampArt';
import {verticalQA,expeditionQA} from './TraversalFlags';
import type {TrailTraversal} from './TrailTraversal';

type Flight=ReturnType<TrailTraversal['snapshot']>&{y:number};
const modes=['swim','dive','slide','walk','climb','hang','mantle','glide','fall'];
function validPose(s:Flight,x:number,z:number){
 return !!s&&modes.includes(s.mode)&&typeof s.ready==='boolean'&&
   [x,z,s.y,s.stamina,s.progress,s.yaw,s.handY,s.wallDistance].every(Number.isFinite)&&
   Math.abs(x)<=145&&z<=145&&(z>=-145||z>=-168&&Math.abs(x-grottoSection(z).x)<=grottoSection(z).r+.001)&&Math.abs(s.y)<100&&Math.abs(s.handY)<100&&
   Math.abs(s.yaw)<=Math.PI&&s.progress>=0&&s.progress<=1&&s.stamina>=0&&s.stamina<=1&&
   s.wallDistance>=-.47&&s.wallDistance<=1.05;
}

// Loopback only. The public LiveCamp transport never enters this diagnostic room.
export class GateWatch{
 private ws?:WebSocket;
 private account?:AccountQA;
 private readonly vertical=verticalQA();
 readonly integrated=expeditionQA();
 finds:{cairn?:boolean,press?:boolean,arch?:boolean,ledger?:boolean,chime?:boolean,notes?:number,last?:number}={};
 readonly huntRoom=import.meta.env.DEV&&location.origin==='http://127.0.0.1:35183'&&!this.vertical&&accountSeat()===undefined&&
   new URLSearchParams(location.search).has('huntQA')&&new URLSearchParams(location.search).has('hunt')&&!new URLSearchParams(location.search).has('browserHostQA');
 readonly sharedFrontier=this.huntRoom&&new URLSearchParams(location.search).has('frontierQA');
 stable?:{x:number,z:number,yaw:number,phase:'broken'|'ready'|'ridden',owner?:string};
 riverLine:'ready'|'waiting'|'bite'='ready';
 riverRest=0;
 lastFish?:{name:string,cm:number,angler:string};
 private trailRevision=0;
 issueTrail(verb:'repair'|'ride'|'park'|'cast'|'reel'|'cairn'|'press'|'arch'|'ledger'|'chime'){
   if(!this.sharedFrontier||!this.stable||!this.epoch)return;
   this.send({t:'trail',verb,seq:++this.seq,revision:this.trailRevision,epoch:this.epoch});
 }
 expedition?:Hunt;
 get huntId(){return this.id;}
 issueHunt(verb:Intent,yaw:number){
   if(!this.huntRoom||!this.expedition||!this.epoch)return;
   this.send({t:'hunt',verb,yaw,stage:this.expedition.stage,seq:++this.seq,epoch:this.epoch});
 }
 private readonly ticket=this.integrated?'masteryGateTicket':this.sharedFrontier?'frontierGateTicket':this.huntRoom?'huntGateTicket':this.vertical?'verticalGateTicket':'gateTicket';
 private lastY=0;
 private diverged=0;
 corrections=0;
 private motionSeq=0;
 authority?:Flight&{x:number,z:number};
 private bell=prop('bell');
 // The same seat can briefly leave the interest radius or lose its socket.
 // Never show a dormant actor or lend a rig to a different Captain.
 private dormant=new Map<string,{actor:CampActor,until:number}>();
 private nextActor=1600;
 private lookAt=0;
 private weapons=new Map<CampActor,{mesh:Mesh,blade:boolean,start:number}>();
 private holster(actor:CampActor){
   const kit=this.weapons.get(actor);
   if(!kit)return;
   actor.releaseGrip(kit.mesh);kit.mesh.removeFromParent();
   if(actor.emoteName==='carry')actor.emote('idle',false);
   this.weapons.delete(actor);
 }
 private peers=new Map<string,{actor:CampActor,x:number,z:number,flight?:Flight,yaw?:number,pitch?:number,strike?:number}>();
 readonly sites=new Map<string,{revision:number,state:string,stage?:number}>();
 stone?:Mesh;
 private grip=new Grip();
 private rock?:{x:number,y:number,z:number,owner:string|null,expires:number,landAt?:number,path?:number[][],revision:number};
 private landed=-1;
 private id='';
 private seq=0;
 private clock=0;
 private next=0;
 private targetX=Infinity;
 private targetZ=Infinity;
 private resend=0;
 private resumeSeat=false;
 private strike=-9;
 private retry=0;
 private closed=false;
 epoch=0;
 revision=-1;
 bytes=0;
 constructor(private g:Game,private w:Walker){
   this.bell.position.set(1.25,4,24);g.gr.scene.add(this.bell);
   this.connect();
 }
 private send(data:object){
   if(this.ws?.readyState!==1||this.ws.bufferedAmount>8192)return;
   const msg=JSON.stringify(data);this.bytes+=msg.length;this.ws.send(msg);
 }
 private async connect(){
   const qa=import.meta.env.DEV&&location.origin==='http://127.0.0.1:35183'
     ?new URLSearchParams(location.search).get('browserHostQA'):null;
   const path='/server/live/browserRegionLab.mjs';
   const browser=qa?await import(/* @vite-ignore */ path):undefined;
   if(this.closed)return;
   const seat=accountSeat();
   const account=this.account=import.meta.env.DEV&&seat!==undefined
     ?new (await import('../warcamp/AccountQA')).AccountQA(seat):undefined;
   if(this.closed)return;
   const ws:WebSocket=this.ws=account?new WebSocket('ws://127.0.0.1:35185/live'):browser?new browser.BrowserRegionLab(qa):new WebSocket('ws://127.0.0.1:35184');
   ws.onopen=()=>{if(account)this.send(account.hello());else if(!browser)this.send({t:'join',ticket:sessionStorage.getItem(this.ticket),mastery:this.integrated||undefined,vertical:this.vertical||undefined,hunt:this.huntRoom||undefined,frontier:this.sharedFrontier||undefined});};
   ws.onmessage=e=>{
     if(this.closed||this.ws!==ws)return;
     this.bytes+=e.data.length;
     const raw=JSON.parse(e.data);
     const m=account?account.receive(raw,p=>this.send(p)):raw;
     if(!m)return;
     if(m.ticket){if(!browser)sessionStorage.setItem(this.ticket,m.ticket);this.id=m.id;this.seq=m.seq;this.resumeSeat=this.huntRoom&&!this.integrated;return;}
     if(this.sharedFrontier&&m.trail){
       if(this.integrated&&m.trail.finds){
         const f=m.trail.finds;
         if(this.stable&&f.last&&f.last!==this.finds.last)this.g.audio.play('bronze','sfx',.75,.86,120.3,2,-164.35,5,40);
         this.finds=f;
       }
       this.stable=m.trail.stable;this.trailRevision=m.trail.revision;
       this.riverLine=m.trail.line;this.riverRest=m.trail.restUntil;
       this.lastFish=m.trail.lastFish;
     }
     if(this.huntRoom&&m.expedition)this.expedition=m.expedition;
     if(m.view){
       for(const obj of m.view.objects){
         const prev=this.sites.get(obj.id);
         this.sites.set(obj.id,obj);
         if(obj.id==='stone'){
           this.rock=obj;
           if(m.view.full)this.landed=obj.revision;
           continue;
         }
         if(obj.id==='gate'||!prev||prev.revision===obj.revision)continue;
         const [x,z,k]=trails[Number(obj.id.slice(4))];
         const y=this.g.terrain.heightAt(x,z);
         if(k==='bell')this.g.audio.play('bronze','sfx',.7,.78,x,y+1,z,6,58);
         else if(k==='cache')this.g.audio.smash(x,y,z,false);
         else if(k==='frame')this.g.audio.propImpact('barrel',x,y,z,6,false);
         else if(Math.hypot(x-this.w.x,z-this.w.z)<4)this.g.audio.award();
       }
       const next=this.sites.get('gate')?.revision??-1;
       if(next>this.revision&&this.revision>=0){
         this.strike=this.clock;this.g.audio.play('bronze','sfx',.7,.78,1.25,5,24,6,58);
       }
       this.revision=next;this.epoch=m.view.epoch;
     }
     const seen=new Set<string>();
     for(const [id,x,z,flight] of m.rows){
       if((this.vertical||this.integrated)&&!validPose(flight,x,z))continue;
       if(id===this.id){
         if(this.vertical||this.integrated&&this.stable?.owner!==id)this.reconcile(x,z,flight);
         if(this.resumeSeat){
           this.resumeSeat=false;
           // Rebind to the host checkpoint before sending a stale local target.
           if(Math.hypot(this.w.x-x,this.w.z-z)>.5)this.w.teleport(x,z,this.w.yaw);
           this.targetX=x;this.targetZ=z;this.resend=0;
         }
         continue;
       }
       seen.add(id);
       let q=this.peers.get(id);
       const cls=this.huntRoom&&flight?.cls?flight.cls:this.vertical||this.sharedFrontier?'medic':'leader';
       if(this.huntRoom&&q&&q.actor.soldier.cls!==cls){
         this.holster(q.actor);q.actor.dispose();this.peers.delete(id);q=undefined;
       }
       if(!q){
         const parked=this.dormant.get(id)?.actor;
         const reuse=parked&&(!this.huntRoom||parked.soldier.cls===cls);
         if(parked&&!reuse)parked.dispose();
         const actor=reuse?parked:new CampActor(this.g,this.nextActor++,cls);
         this.dormant.delete(id);
         q={actor,x,z};this.peers.set(id,q);
       }
       q.x=x;q.z=z;if(this.vertical||this.integrated)q.flight=flight;
       if(this.huntRoom&&Number.isFinite(flight?.yaw)&&Number.isFinite(flight.pitch)){
         q.yaw=flight.yaw;q.pitch=flight.pitch;
         if(Number.isSafeInteger(flight.seq)&&flight.seq>(q.strike??0)&&(flight.verb==='blade'||flight.verb==='rifle')){
           q.strike=flight.seq;
           const blade=flight.verb==='blade';
           const kit=this.weapons.get(q.actor)??{mesh:new Mesh(blade?meleeArt('sabre',0):drillRifle(false),sharedMat),blade,start:this.clock};
           kit.blade=blade;kit.start=this.clock;kit.mesh.userData.grasp=blade?.05:.072;
           if(!this.weapons.has(q.actor)){q.actor.hold(kit.mesh);q.actor.emote('carry',false);this.weapons.set(q.actor,kit);}
           q.actor.huntStrike(blade);
         }
       }
     }
     for(const [id,q] of this.peers)if(!seen.has(id))this.retire(id,q.actor);
   };
   ws.onclose=()=>{
     if(this.closed||this.ws!==ws)return;
     this.authority=undefined;this.expedition=undefined;this.stable=undefined;this.riverLine='ready';
     if(account)this.sites.clear();
     for(const [id,q] of this.peers)this.retire(id,q.actor);
     this.retry=window.setTimeout(()=>this.connect(),1500);
   };
 }
 private reconcile(x:number,z:number,flight:Flight){
   const w=this.w,t=w.traversal;
   if(!t)return;
   const initial=!this.authority;
   this.authority={x,z,...flight};
   // Leave ordinary prediction alone within the 10 Hz interpolation budget.
   // A persistent disagreement or rejoin resolves on certified support.
   const error=Math.hypot(x-w.x,z-w.z,flight.y-w.y);
   this.diverged=error>2?this.diverged+1:0;
   if(initial||Math.abs(t.stamina-flight.stamina)>.15)t.stamina=flight.stamina;
   if(flight.mode==='walk'&&((initial&&(error>.5||t.attached||t.mode==='glide'))||this.diverged>=4)){
     this.corrections++;t.reset();w.teleport(x,z,w.yaw,flight.y);if(this.integrated&&z< -145)w.z=z;this.diverged=0;
   }
 }
 private steer(){
   const w=this.w,t=w.traversal;
   if(!t||!this.authority)return;
   const yaw=t.attached?t.yaw:w.yaw;
   const action=this.integrated&&t.mode==='dive'?'dive':this.integrated&&t.mode==='swim'?'swim':
     this.integrated&&t.mode==='slide'?'slide':this.integrated&&t.scrambling?'scramble':t.mode==='glide'?'wing':t.mode==='mantle'?'pull':
     t.mode==='hang'?'rise':t.mode==='climb'?(w.y>this.lastY+.001?'rise':w.y<this.lastY-.001?'lower':'grip'):
     !w.isGrounded&&w.velY>0?'jump':'stride';
   this.lastY=w.y;
   this.send({t:'move',tx:w.x,tz:w.z,action,ready:t.ready,pitch:w.pitch,...(this.integrated?{sprint:w.expeditionSprint}:{}),
     yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),seq:++this.motionSeq});
 }
 private retire(id:string,actor:CampActor){
   this.holster(actor);this.peers.delete(id);
   actor.root.visible=false;
   if(this.dormant.size<3)this.dormant.set(id,{actor,until:performance.now()+3500});
   else actor.dispose();
 }
 private rockVerb(){
   const q=this.rock,w=this.w,now=Date.now()*.03;
   if(!q||!this.stone||(q.landAt??0)>now)return;
   if(q.owner&&q.expires>now){
     if(q.owner===this.id)return w.x< -26&&w.x> -58&&w.z< -43&&w.z> -72?'throw':'release';
     return;
   }
   if(Math.hypot(w.x-q.x,w.z-q.z)<2.25)return 'take';
 }
 private updateStone(on:boolean){
   const q=this.rock,m=this.stone,now=Date.now()*.03;
   if(!m)return;
   if(!q||!on){this.grip.clear();m.visible=false;return;}
   if(q.owner===this.id&&q.expires>now){
     carryProp(this.w,m,this.clock);this.grip.show(this.w,m);return;
   }
   this.grip.clear();m.visible=true;
   if(q.owner&&q.expires>now){
     const actor=this.peers.get(q.owner)?.actor;
     if(!actor?.root.visible){m.visible=false;return;}
     m.position.copy(actor.root.position);m.position.y+=1.05;m.position.z-=.55;return;
   }
   if(q.path&&q.landAt&&now<q.landAt){
     const i=Math.max(0,q.path.length-1-(q.landAt-now)),a=q.path[Math.floor(i)],b=q.path[Math.ceil(i)];
     const f=i%1;
     m.position.set(a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+f*(b[2]-a[2]));
     m.rotation.x=-i*.25;return;
   }
   m.position.set(q.x,this.g.terrain.heightAt(q.x,q.z)+.14,q.z);
   if(q.path&&this.landed!==q.revision){
     this.landed=q.revision;
     this.g.cues.noise(q.x,q.z,13);
     this.g.audio.play('thud','sfx',.7,.8,q.x,m.position.y,q.z);
   }
 }
 private target(){
   for(let i=0;i<trails.length;i++){
     const [x,z,k,name]=trails[i],id='site'+i,obj=this.sites.get(id);
     if(!obj||Math.hypot(this.w.x-x,this.w.z-z)>2.25)continue;
     const verb={herb:'harvest',scrap:'salvage',fire:'cook',frame:'repair',bell:'ring',watch:'discover',cache:'break',cairn:'dig'}[k];
     return {id,verb,name,obj};
   }
 }
 prompt(){
   if(this.vertical||this.ws?.readyState!==1)return;
   const stone=this.rockVerb();
   if(stone)return stone==='take'?'Pick up shared stone':stone==='throw'?'Throw shared stone':'Return shared stone';
   const t=this.target();
   if(t&&this.account){
     if(t.obj.state!=='ready')return t.name+' · '+t.obj.state;
     if(t.id==='site1'&&!this.sites.get('site0')?.revision)return 'Gather herbs at the supper patch';
     if(t.id==='site3'&&!this.sites.get('site2')?.revision)return 'Salvage parts from the tow cart';
     if(t.id==='site4'&&this.sites.get('site3')?.stage!==3)return 'Finish repairing the tow frame';
     if(!this.account.near(this.w.x,this.w.z))return 'Confirming position…';
   }
   if(t)return t.name+' · '+(t.obj.state==='ready'?t.verb:t.obj.state)+' · '+t.obj.revision;
   if(Math.hypot(this.w.x-1.25,this.w.z-24)<2.35&&this.ws?.readyState===1&&this.revision>=0)
     return 'Ring the gate bell · '+this.revision;
 }
 use(){
   if(!this.prompt())return '';
   const verb=this.rockVerb();
   if(verb&&this.rock){
     this.send({t:'input',environment:{id:'stone',verb,yaw:this.w.yaw,pitch:this.w.pitch,seq:++this.seq,epoch:this.epoch,revision:this.rock.revision}});
     return '';
   }
   const t=this.target();
   if(this.account){
     if(!this.account.near(this.w.x,this.w.z)||!this.ws||this.ws.bufferedAmount>8192)return '';
     const action=t&&this.account.action(t.id,t.verb);
     if(action)this.send(action);
     return '';
   }
   this.send({t:'input',environment:{id:t?.id??'gate',verb:t?.verb??'ring',seq:++this.seq,epoch:this.epoch,revision:t?.obj.revision??this.revision}});
   return '';
 }
 tick(dt:number,on:boolean){
   this.updateStone(!this.vertical&&on&&this.ws?.readyState===1);
   this.clock+=dt;this.bell.visible=on&&!this.vertical&&!this.account;
   if(this.dormant.size){
     const now=performance.now();
     for(const [id,q] of this.dormant)if(now>=q.until){q.actor.dispose();this.dormant.delete(id);}
   }
   const t=this.clock-this.strike;
   this.bell.rotation.z=this.g.settings.data.reducedMotion?0:.08*Math.sin(15*t)*Math.exp(-2*t);
   if(this.huntRoom&&this.clock>=this.lookAt){
     this.lookAt=this.clock+1.2;
     this.send({t:'appearance',cls:this.w.actor.soldier.cls});
   }
   if(this.clock>=this.next){
     this.next=this.clock+.08;
     if(this.vertical||this.integrated&&this.stable?.owner!==this.id){if(on)this.steer();}
     else if(this.account){
       const move=on&&this.account.move(this.w.x,this.w.z);
       if(move)this.send(move);
     }
     else if(on&&(this.clock>=this.resend||Math.hypot(this.w.x-this.targetX,this.w.z-this.targetZ)>.025)){
       this.targetX=this.w.x;this.targetZ=this.w.z;this.resend=this.clock+.28;
       const heading=this.w.heading;
       this.send({t:'move',tx:this.targetX,tz:this.targetZ,...(this.huntRoom?{
         yaw:Math.atan2(Math.sin(heading),Math.cos(heading)),pitch:this.w.pitch*.48,sprint:this.w.expeditionSprint
       }:{})});
     }
   }
   for(const [id,q] of this.peers){
     if(!on){q.actor.root.visible=false;continue;}
     const pos=q.actor.root.position;
     const x=q.actor.root.visible?pos.x:q.x,z=q.actor.root.visible?pos.z:q.z;
     const a=1-Math.exp(-15*dt);
     const s=q.flight;
     if(s){q.actor.traversal=s;q.actor.soldier.swimming=s.mode==='swim'||s.mode==='dive';}
     const y=s?(q.actor.root.visible?pos.y+(s.y-pos.y)*a:s.y):undefined;
     const ride=this.stable?.owner===id&&this.stable.phase==='ridden';
     if(this.sharedFrontier)q.actor.mounted=ride;
     const kit=this.weapons.get(q.actor);
     if(kit){
       if(ride||this.expedition?.stage!==2||this.clock-kit.start>1.5)this.holster(q.actor);
       else{
         const age=this.clock-kit.start,still=this.g.settings.data.reducedMotion;
         const arc=still?0:Math.sin(Math.min(1,age/.31)*Math.PI);
         kit.mesh.geometry=kit.blade?meleeArt('sabre',0):drillRifle(age<.1&&!still);
         kit.mesh.rotation.set(kit.blade?-.4-1.45*arc:(q.pitch??0)+.15*arc,kit.blade?-.28+.67*arc:.04,0);
       }
     }
     const seat=ride?this.g.camp?.expeditionSaddle:undefined;
     const yaw=seat?.rotation.y??s?.yaw??q.yaw??0;
     const old=q.actor.root.rotation.y,delta=yaw-old;
     const facing=ride||s||!q.actor.root.visible?yaw:old+Math.atan2(Math.sin(delta),Math.cos(delta))*a;
     q.actor.tick(dt,seat?.position.x??x+(q.x-x)*a,seat?.position.z??z+(q.z-z)*a,facing,
       Math.min(ride?12.6:4.6,Math.hypot(x-q.x,z-q.z)*12),seat?seat.position.y+1.32:y,q.pitch??0,!!s&&!['walk','slide','swim','dive'].includes(s.mode));
   }
 }
 dispose(){
   this.grip.clear();
   for(const actor of this.weapons.keys())this.holster(actor);
   this.closed=true;clearTimeout(this.retry);this.ws?.close();
   this.bell.removeFromParent();this.bell.geometry.dispose();
   for(const q of this.peers.values())q.actor.dispose();
   for(const q of this.dormant.values())q.actor.dispose();
   this.peers.clear();this.dormant.clear();
 }
}
