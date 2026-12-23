import {regional} from './Trails';
import type {Region} from './Region';
import {FieldNotes} from './FieldNotes';
import {keepsakes} from './FieldBook';
import {ornament} from './Ornaments';
import {GATHER_SITES} from '../warcamp/GatherSites';
import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import {Grip,carryProp,launch,flyProp,DIG_SITE} from '../warcamp/CampProps';
import {release} from '../world/Geo';
import {loadHunter,saveHunter} from '../core/Hunts';
import {debit,draft,gather,cooldown,saveError} from '../core/Economy';
import {EventBus} from '../core/Events';
import {FirePatch} from './FirePatch';
import {prop,supply} from './CampArt';
import {catalog,type Trait} from './Traits';
import type {Collider} from '../world/Colliders';

type Kind='rock'|'crate'|'barrel'|'lantern'|'bell'|'hive'|'boulder';
type Item={tag?:string,kind:Kind,mesh:T.Mesh,label:string,until:number,collider?:Collider};
const labels={rock:'Pick up stone',crate:'Break supply crate',barrel:'Break supply barrel',bell:'Ring the practice bell',lantern:'Light the kindling',hive:'Disturb the hive',boulder:'Push by walking'};
const distance=(a:{x:number,z:number},b:{x:number,z:number})=>Math.hypot(a.x-b.x,a.z-b.z);

export class LivingCamp{
 region?:Region;
 private disposed=false;
 readonly notes:FieldNotes;
 private belt?:T.Mesh;
 private wheel=new T.Vector2();
 private loose:{id:number,mesh:T.Mesh,y:number}[]=[];
 private meal?:T.Mesh;
 private impactClock=0;
 private deflected=false;
 private root=new T.Group();
 private items:Item[]=[];
 private grip=new Grip();
 private held?:Item;
 get carrying(){return !!this.held&&this.enabled&&!this.online;}
 private flying?:Item;
 private velocity=new T.Vector3();
 private hit={t:0,nx:0,ny:0,nz:0,mat:0};
 private events=new EventBus();
 private fire=new FirePatch((x,z)=>this.g.cues.noise(x,z,5));
 private fuels:{grass:T.Mesh,flame:T.Mesh}[]=[];
 private cargo:{mesh:T.Mesh,v:T.Vector3,key:string}[]=[];
 private bees:T.Mesh[]=[];
 private seconds=0;
 private step=0;
 private log:string[]=[];
 private overlay?:HTMLElement;
 private debug=false;
 private sounds=true;
 private ignition=true;
 private push=true;
 private enabled=true;
 private last=0;
 private online=false;
 private cpu=0;
 private origin={x:0,z:0};
 private hare:{x:number,z:number,trust:number,seen:number,food?:{x:number,z:number}}={x:-35.5,z:11.3,trust:0,seen:-100};
 private add(kind:Kind,x:number,z:number){
   const mesh=kind==='crate'||kind==='barrel'?supply(kind):prop(kind);
   const item:Item={kind,mesh,label:labels[kind],until:0};
   if(kind==='barrel')item.collider=this.g.col.addBox(-34.73,-16.16,.425,.43,0,4,5.11,1);
   if(kind!=='crate'&&kind!=='barrel'){
     const y=this.g.terrain.heightAt(x,z);
     mesh.position.set(x,y+(kind==='rock'?.13:kind==='boulder'?.47:0),z);
   }
   if(kind==='rock')mesh.scale.setScalar(.42);
   if(kind==='boulder')mesh.scale.setScalar(1.45);
   mesh.name='Warcamp · '+kind;mesh.castShadow=mesh.receiveShadow=true;
   this.items.push(item);this.root.add(mesh);return item;
 }
 constructor(private g:Game,private w:Walker){
   this.notes=new FieldNotes(()=>!!g.camp?.livingOnline,()=>this.refresh());
   this.root.name='Warcamp · Living World';g.gr.scene.add(this.root);
   this.add('crate',0,0);this.add('barrel',0,0);
   this.add('rock',-42,-4);this.add('rock',-43.5,-10.6);
   this.add('bell',-43.6,-3.6);this.add('hive',-34.1,14.4);
   this.add('lantern',-40,2);this.add('boulder',-32,6);
   for(let i=0;i<5;i++){
     const x=-40+i*.55,z=2.72+Math.sin(i)*.21;
     this.fire.register('grass',x,z);
     const grass=prop('grass'),flame=prop('fire');
     grass.position.set(x,g.terrain.heightAt(x,z),z);grass.scale.setScalar(1.6);
     flame.position.copy(grass.position);flame.visible=false;
     this.root.add(grass,flame);this.fuels.push({grass,flame});
   }
   for(let i=0;i<12;i++){
     const mesh=prop('scrap');mesh.visible=false;this.root.add(mesh);
     this.cargo.push({mesh,v:new T.Vector3(),key:''});
   }
   for(let i=0;i<12;i++){const bee=prop('bee');bee.visible=false;this.root.add(bee);this.bees.push(bee);}
   // Small stacks on the fall line and the boulder verge use the Academy kit.
   for(const [name,x,z] of [['timber',-40.9,7],['verge',-34.65,6]] as const){
     const box=this.add('crate',0,0);box.tag=name;
     box.mesh.position.set(x,g.terrain.heightAt(x,z),z);box.mesh.scale.setScalar(.78);
   }
   const trail=[[0,31],[0,53],[-56,6.4],[-60,33],[-60,70],[-31.7,-37],[31.5,-28],[90,-27],[88,36],[47,41.4]];
   trail.forEach(([x,z],i)=>{
     const id=20+i;
     if(this.notes.book.found.includes(id))return;
     const mesh=ornament(id,2.5),y=g.terrain.heightAt(x,z)+.46;
     mesh.position.set(x,y,z);mesh.visible=false;
     this.loose.push({mesh,id,y});this.root.add(mesh);
   });
   if(regional())void import('./Region').then(({Region})=>{
     if(this.disposed)return;
     this.region=new Region(g,w,this.notes,p=>this.pulse(p));
     const rock=this.add('rock',-32.6,-51);
     if(this.region.gate)this.region.gate.stone=rock.mesh;
   });
   this.notes.recover();this.refresh();
   g.cues.groveHare=this.hare;
   g.cues.onImpact=p=>{if(this.enabled&&!this.online)this.events.emit('impact',p);};
   g.cues.onSound=(x,z,radius)=>this.events.emit('noise',{x,z,radius});
   this.events.on('noise',({x,z,radius})=>{
     if(!this.enabled||this.online||!this.sounds)return;
     this.note('Sound '+x.toFixed(1)+' / '+z.toFixed(1)+' · '+radius+' m');
     this.region?.hear(x,z,radius);
     g.camp?.hearPractice(x,z,radius);
   });
   this.events.on('impact',(point:T.Vector3)=>{
     if(this.online||this.g.camp?.livingOnline||!this.enabled)return;
     for(const q of this.items)if(q.mesh.visible&&q.kind!=='rock'&&q.kind!=='boulder'&&distance(q.mesh.position,point)<1.04&&Math.abs(q.mesh.position.y-point.y)<2.4){
       if(q.kind==='bell')this.discover(14);
       this.act(q);
     }
   });
   if(import.meta.env.DEV&&new URLSearchParams(location.search).has('livingDebug'))this.tools();
 }
 private refresh(){
   this.belt?.removeFromParent();this.belt?.geometry.dispose();
   const id=this.notes.book.display.belt;
   this.belt=id===undefined?undefined:ornament(id,1.9);
   this.belt?.position.set(-.2,.06,.19);
   this.w.clearHands?.();
 }
 discover(id:number){
   if(this.notes.find(id)){
     this.note(keepsakes[id][0]);
     this.g.camp?.message?.('Keepsake · '+keepsakes[id][0]);
     this.g.audio.award?.();
   }
 }
 gathered(key:string){
   const i=GATHER_SITES.findIndex(q=>q.key===key);
   if(i>=0)this.discover(i);
 }
 timber(x:number,z:number,dx:number,dz:number){
   if(this.online||this.g.camp?.livingOnline||!this.enabled)return;
   const y=this.g.terrain.heightAt(x,z);
   this.g.audio.propImpact('pine',x,y,z,10,true);
   this.g.effects?.propImpact('pine',x,y,z,dx*6,dz*6,true);
   for(let i=1;i<=4;i++)this.events.emit('impact',{x:x+i*dx,y,z:z+i*dz});
   this.g.cues.noise(x+3*dx,z+3*dz,16);
   this.pulse(.5);
 }
 private pulse(power:number){
   const g=this.g;
   if(g.settings?.data.reducedMotion||typeof navigator==='undefined')return;
   if(g.input?.padActive){
     const pad=Array.from(navigator.getGamepads?.()??[]).find(p=>p?.connected);
     void pad?.vibrationActuator?.playEffect('dual-rumble',{duration:75,strongMagnitude:power,weakMagnitude:power*.48}).catch(()=>{});
   }else if(g.touch)navigator.vibrate?.(Math.round(24*power));
 }
 private note(s:string){this.log.unshift(s);this.log.length=Math.min(this.log.length,4);}
 private choice(){
   if(!this.enabled||!this.root.visible||this.online||this.g.camp?.livingOnline)return;
   if(this.region?.gate)return;
   if(this.held)return {label:'Throw stone',item:this.held};
   for(const q of this.loose)if(q.mesh.visible&&distance(this.w,q.mesh.position)<1.65&&Math.abs(q.y-this.w.y)<2)
     return {label:'Take '+keepsakes[q.id][0],find:q};
   for(const c of this.cargo)if(c.mesh.visible&&distance(this.w,c.mesh.position)<1.65&&Math.abs(this.w.y-c.mesh.position.y)<2)
     return {label:'Collect scattered parts',cargo:c};
   let item:Item|undefined,r=1.92;
   for(const q of this.items){
     if(!q.mesh.visible||q===this.flying||q.kind==='boulder'||q.kind==='rock'&&this.flying)continue;
     const d=distance(this.w,q.mesh.position);
     if(d<r&&(!q.tag||d<1.25)&&Math.abs(this.w.y-q.mesh.position.y)<2){item=q;r=d;}
   }
   if(item)return {label:item.kind==='lantern'&&this.fire.burning?'Kindling burning':item.label,item};
   if(this.g.cues.time-this.hare.seen<.25&&distance(this.hare,this.w)<1.55&&distance(this.w,DIG_SITE)>2.36)
     return {label:this.hare.trust?'Watch the hare':'Feed hare · 1 berry',hare:true};
 }
 prompt(){return this.choice()?.label??this.region?.prompt();}
 use(){
   const a=this.choice();if(!a)return this.region?.use()??'';
   if(a.find){
     this.discover(a.find.id);a.find.mesh.visible=!this.notes.book.found.includes(a.find.id);
     return a.find.mesh.visible?saveError:keepsakes[a.find.id][0]+' · Camp discoveries';
   }
   if(a.hare){
     if(this.hare.trust)return 'The hare knows you. Look under the marked tree.';
     if(this.hare.food)return 'The hare is watching the berry.';
     const h=loadHunter(),next=draft(h);
     if(!debit(next,{Berries:1}))return 'Find berries in Sorrel’s Garden.';
     if(!saveHunter(next,h))return saveError;
     if(!this.meal){this.meal=prop('berry');this.root.add(this.meal);}
     const x=(this.w.x+this.hare.x)/2,z=(this.w.z+this.hare.z)/2;
     this.meal.position.set(x,this.g.terrain.heightAt(x,z)+.08,z);this.meal.visible=true;
     this.hare.food={x,z};return 'Berry left on the grass.';
   }
   if(a.cargo){
     const key=a.cargo.key;
     if(cooldown(key)>0){
       for(const c of this.cargo)if(c.key===key)c.mesh.visible=false;
       return 'These parts have already been collected.';
     }
     const result=gather('scrap',key);
     if(cooldown(key)>0){
       for(const c of this.cargo)if(c.key===key)c.mesh.visible=false;
       this.g.audio.award();this.g.fieldwork.harvest('scrap');
       if(key==='academy-crate'||key==='academy-barrel')this.discover(key==='academy-crate'?15:16);
     }
     return result;
   }
   if(this.held){
     this.grip.clear();this.held.mesh.visible=true;
     this.flying=this.held;this.held=undefined;
     this.deflected=false;
     launch(this.w,this.velocity,9);
     this.pulse(.27);
     this.g.audio.play('whiz','sfx',.23,.82,this.w.x,this.w.y+1,this.w.z,3,13);
     return 'Stone thrown';
   }
   if(a.item)return this.act(a.item);
   return '';
 }
 private act(q:Item){
   const k=q.kind,p=q.mesh.position,g=this.g;
   const has=(t:Trait)=>(catalog[k] as Trait[]).includes(t);
   if(has('throwable')){this.pulse(.17);this.held=q;carryProp(this.w,q.mesh,this.seconds);return 'Aim and use again to throw';}
   if(has('noisy'))g.cues.noise(p.x,p.z,k==='bell'?18:10);
   if(has('breakable')){
     const key='academy-'+(q.tag??k);
     if(cooldown(key))return 'Supplies return in '+cooldown(key)+' s';
     q.mesh.visible=false;
     if(q.collider&&g.col.all.includes(q.collider))g.col.remove(q.collider);
     g.audio.smash(p.x,p.y,p.z,k==='barrel');
     this.pulse(.64);
     if(k==='crate'||k==='barrel')g.effects?.propImpact(k,p.x,p.y+.3,p.z,-5*Math.sin(this.w.yaw),-5*Math.cos(this.w.yaw),true);
     for(let i=0;i<3;i++){
       const c=this.cargo.find(c=>!c.mesh.visible);if(!c)break;
       c.key=key;c.mesh.visible=true;c.mesh.position.copy(p);c.mesh.position.y+=.66;
       c.v.set(Math.sin(i*2.4)*1.9,2+i*.4,1+Math.cos(i*2.4));
     }
     return 'Salvage scattered nearby';
   }
   q.until=this.seconds+3;
   if(k==='bell'){this.pulse(.33);g.audio.play('bronze','sfx',.68,.67,p.x,p.y+1.12,p.z,6,58);return 'The practice bell rings across the grounds.';}
   if(k==='lantern'){
     if(!this.ignition)return 'Ignition disabled';
     if(g.wx==='rain')return 'The kindling is soaked.';
     this.fire.rain=false;
     return this.fire.light()?'Kindling lit':'The brush is already burning.';
   }
   this.discover(13);this.g.camp?.startleBees?.(p.x,p.z);
   g.audio.chitter(p,true,false,false);return 'The hive is stirring!';
 }
 private physics(dt:number){
   if(this.wheel.lengthSq()>.0025&&this.push){
     const q=this.items.find(q=>q.kind==='boulder')!,p=q.mesh.position;
     const dx=this.wheel.x*dt,dz=this.wheel.y*dt,x=p.x+dx,z=p.z+dz,y=this.g.terrain.heightAt(x,z);
     if(Math.hypot(x+32,z-6)>4||Math.abs(y+.47-p.y)>.24||this.g.col.resolveCircle({x,z},.67,y,1.2))this.wheel.set(0,0);
     else{
       p.set(x,y+.47,z);q.mesh.rotation.z-=dx/.65;q.mesh.rotation.x+=dz/.65;
       if(Math.hypot(x+32,z-6)>2)this.discover(18);
       if(this.wheel.length()>1.2&&this.impactClock<=this.seconds){
         this.impactClock=this.seconds+.24;this.events.emit('impact',p);
         this.g.audio.play('thud','sfx',.18,.54,x,y,z,4,24);this.g.cues.noise(x,z,6);
       }
       this.wheel.multiplyScalar(Math.exp(-2.65*dt));
     }
   }
   if(this.flying){
     const q=this.flying,p=q.mesh.position;
     if(flyProp(this.g,q.mesh,this.velocity,dt,this.hit,.15)){
       this.flying=undefined;p.y=this.g.terrain.heightAt(p.x,p.z)+.14;
       this.g.effects?.propImpact('fence',p.x,p.y,p.z,this.velocity.x*.4,this.velocity.z*.4,false);
       this.g.audio.play('thud','sfx',.7,.8,p.x,p.y,p.z);
       this.g.cues.noise(p.x,p.z,13);
       if(!this.deflected)this.events.emit('impact',p);
     }else if(!this.deflected){
       // At the fixed 25 ms step a stone advances less than a bell diameter.
       for(const target of this.items){
         if(!target.mesh.visible||target.kind==='rock'||target.kind==='boulder')continue;
         const stack=target.kind==='crate'||target.kind==='barrel';
         const base=target.mesh.position,h=p.y-base.y;
         if(h<(stack?0:.72)||h>(stack?1.05:1.68)||distance(base,p)>(stack?.64:.44))continue;
         this.deflected=true;
         this.events.emit('impact',p);
         this.velocity.multiplyScalar(-.24);this.velocity.y=.75;
         break;
       }
     }
   }
   for(const c of this.cargo)if(c.mesh.visible&&c.v.lengthSq()&&flyProp(this.g,c.mesh,c.v,dt,this.hit,.06)){
     c.v.set(0,0,0);c.mesh.rotation.set(0,this.seconds,0);
     const p=c.mesh.position;p.y=this.g.terrain.heightAt(p.x,p.z)+.04;
   }
   if(!this.fire.burning)return;
   this.fire.rain=this.g.wx==='rain';this.fire.advance(dt);
   if(this.fire.rain)this.discover(17);
   this.fuels.forEach(({grass,flame},i)=>{
     const b=this.fire.objects[i];grass.visible=!b.used;flame.visible=!!b.fire;
     if(b.fire)flame.scale.setScalar(2.4+.28*Math.sin(this.seconds*15+i));
   });
 }
 tick(dt:number,outside:boolean){
   const start=performance.now();
   this.online=!!this.g.camp?.livingOnline;
   this.g.cues.groveHare=outside&&this.enabled&&!this.online?this.hare:undefined;
   this.root.visible=outside;
   this.region?.tick(dt,outside&&this.enabled&&(!this.online||!!this.g.camp?.socialTrails));
   const bonus=outside&&this.enabled&&!this.online?this.notes.bonus:undefined;
   this.w.fieldPace=bonus==='stride'?1.1:1;
   if(this.belt&&this.w.actor){
     if(this.belt.parent!==this.w.actor.beltSocket)this.w.actor.beltSocket.add(this.belt);
     const v=this.w.strideVelocity;
     const sway=v&&!this.g.settings.data.reducedMotion?Math.min(.24,Math.hypot(v.velX,v.velZ)*.032)*Math.sin(9*this.seconds):0;
     this.belt.rotation.z=T.MathUtils.damp(this.belt.rotation.z,sway,16,dt);
   }
   if(this.overlay){
     this.overlay.hidden=!outside;
     if(start-this.last>250){
       this.last=start;
       this.overlay.querySelector('pre')!.textContent=[this.online?'Live room · locked':'Local · '+this.g.gr.backend,
        'Frame '+this.g.frameMs.toFixed(1)+' ms · GPU '+(this.g.gr.gpuTiming?this.g.gr.gpuMs.toFixed(1)+' ms':'unavailable'),
        'Living '+this.cpu.toFixed(3)+' ms · '+this.items.length+' props · '+this.fire.burning+' fires',
        this.debug?'Velocity '+(this.flying?this.velocity.length():0).toFixed(2)+' m/s · '+this.w.x.toFixed(1)+', '+this.w.z.toFixed(1):'',...this.log].join('\n');
     }
   }
   if(!outside||!this.enabled||this.online){
     this.grip.clear();
     if(this.fire.burning){this.fire.rain=true;this.fire.advance(0);for(const q of this.fuels)q.flame.visible=false;}
     return;
   }
   if(!dt)return;
   this.seconds+=dt;
   if(this.hare.food&&distance(this.hare.food,this.hare)<.25){
     this.hare.food=undefined;this.hare.trust++;
     if(this.meal)this.meal.visible=false;
     this.discover(11);this.g.cues.noise(DIG_SITE.x,DIG_SITE.z,5);
   }
   for(const q of this.loose){
     const p=q.mesh.position,d=distance(p,this.w);
     q.mesh.visible=d<(bonus==='sight'?30:bonus==='glow'?18:9)&&!this.notes.book.found.includes(q.id);
     if(!q.mesh.visible)continue;
     const t=this.g.settings?.data.reducedMotion?0:this.seconds;
     q.mesh.rotation.y=t*1.25;p.y=q.y+.07*Math.sin(t*2);
     if(bonus&&Math.floor(this.seconds)!==Math.floor(this.seconds-dt))this.g.actionEffects?.reward(p.x,p.y,p.z,bonus==='glow'?0xce76ff:0xffdf77,.55,!!this.g.settings?.data.reducedMotion);

   }
   if(this.held){
     carryProp(this.w,this.held.mesh,this.seconds);
     this.grip.show(this.w,this.held.mesh);
   }
   if(this.push){
     const q=this.items.find(q=>q.kind==='boulder')!,p=q.mesh.position;
     const d=distance(p,this.w),dx=this.w.x-this.origin.x,dz=this.w.z-this.origin.z;
     const moved=Math.hypot(dx,dz);
     if(Math.abs(this.w.y-p.y)<1.2&&d<1.08&&d>.01&&moved<1&&dx*(p.x-this.w.x)+dz*(p.z-this.w.z)>0){
       const scale=Math.min(4.6,moved/dt)/Math.max(.001,moved),blend=1-Math.exp(-dt*16);
       this.wheel.x+=(dx*scale-this.wheel.x)*blend;
       this.wheel.y+=(dz*scale-this.wheel.y)*blend;
     }
   }
   this.step+=Math.min(dt,.15);
   while(this.step>=.025){this.step-=.025;this.physics(.025);}
   for(const q of this.items){
     const p=q.mesh.position;
     if(!q.mesh.visible&&q!==this.held&&!this.cargo.some(c=>c.key==='academy-'+(q.tag??q.kind)&&c.mesh.visible)&&distance(p,this.w)>3&&this.seconds>=q.until){
       q.until=this.seconds+2;
       if(!cooldown('academy-'+(q.tag??q.kind))){
         q.mesh.visible=true;
         if(q.collider&&!this.g.col.all.includes(q.collider))this.g.col.restore(q.collider);
       }
     }
     if(q.kind==='bell'||q.kind==='hive'){
       const age=3-(q.until-this.seconds);
       q.mesh.rotation.z=q.until>this.seconds&&!(this.g.settings?.data.reducedMotion)?Math.sin(age*13)*Math.exp(-age*2)*.045:0;
     }
     if(q.kind==='hive')this.bees.forEach((bee,i)=>{
       bee.visible=q.until>this.seconds;
       if(bee.visible){const a=this.seconds*5+i*2.4;bee.position.set(p.x+Math.sin(a)*.83,p.y+1.24+.48*Math.sin(a*1.7),p.z+Math.cos(a)*.83);}
     });
   }
   this.origin.x=this.w.x;this.origin.z=this.w.z;
   this.cpu=.92*this.cpu+.08*(performance.now()-start);
 }
 private tools(){
   const panel=this.overlay=document.createElement('details');
   panel.style.cssText='position:fixed;top:12%;right:12px;z-index:999;background:#16242bee;color:#ffe2a3;padding:10px;font:13px system-ui';
   panel.innerHTML='<summary>Living World</summary><pre></pre>';
   const control=(label:string,fn:()=>void)=>{
     const b=document.createElement('button');b.textContent=label;b.onclick=fn;panel.append(b);
   };
   control('Interactions',()=>{this.enabled=!this.enabled;this.note(this.enabled?'Enabled':'Disabled');});
   control('Physics',()=>this.debug=!this.debug);
   control('Yew',()=>{this.sounds=!this.sounds;this.note('Investigate '+this.sounds);});
   control('Fire',()=>{this.ignition=!this.ignition;this.note('Ignition '+this.ignition);});
   control('Boulder',()=>{this.push=!this.push;this.note('Push '+this.push);});
   control('Rain / clear',()=>{if(!this.online)this.g.camp?.alpine.set(this.g.gr.hour,this.g.wx==='rain'?'clear':'rain');});
   control('Day / night',()=>{if(!this.online)this.g.camp?.alpine.set(this.g.gr.hour>18?13:22,this.g.wx);});
   control('Stone',()=>{if(!this.online&&this.items.length<20)this.add('rock',this.w.x-Math.sin(this.w.yaw),this.w.z-Math.cos(this.w.yaw));});
   document.body.append(panel);
 }
 dispose(){
   this.disposed=true;this.region?.dispose();
   this.belt?.removeFromParent();this.belt?.geometry.dispose();
   this.grip.clear();this.g.cues.onImpact=undefined;
   this.g.cues.onSound=undefined;this.g.cues.groveHare=undefined;
   for(const q of this.items)if(q.collider&&this.g.col.all.includes(q.collider))this.g.col.remove(q.collider);
   this.overlay?.remove();this.events.clear();this.root.removeFromParent();release(this.root);
   for(const m of this.root.children)(m as T.Mesh).geometry.dispose();
 }
}
