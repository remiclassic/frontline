import {MAT_METAL,type Collider} from '../world/Colliders';
import {dressTrail,undressTrail} from './TrailArt';
import {GateWatch} from './GateWatch';
import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import {CampActor} from '../warcamp/CampActor';
import {gatherShape} from '../warcamp/Gathering';
import {GeoAcc,sharedMat,release} from '../world/Geo';
import {hearth} from '../world/CampDetails';
import {DEFAULT_MECH} from '../core/Mechs';
import {machineryV1} from '../warcamp/IronwildMachinery';
import {MechView} from '../render/MechView';
import {TrailPatrol,suspicion} from './TrailPatrol';
import {AIBrain} from '../sim/AI';
import {loadHunter} from '../core/Hunts';
import {collect,cooldown,craft,debit,describe,saveError} from '../core/Economy';
import {blankBook,keepsakes} from './FieldBook';
import type {FieldNotes} from './FieldNotes';
import {prop,supply} from './CampArt';
import {ornament} from './Ornaments';
import {trails,policy} from './Trails';

const repair=['Inspect the recovery frame','Fit a gear and two scrap','Prime with one mechanical component','Open the lifted strongbox'];
const cell=(x:number,z:number)=>Math.floor(x/32)*100+Math.floor(z/32);
const grid=new Map<number,number[]>();
trails.forEach(([x,z],i)=>{const k=cell(x,z);grid.set(k,[...grid.get(k)??[],i]);});
type Scout={actor:CampActor,brain:AIBrain,x:number,z:number,mode:string,notice:number};
export class Region{
 gate?:GateWatch;
 private visitor={x:-91,z:79,wet:false,fedUntil:0};
 private replenishes=new Map<number,number>();
 private active=false;
 private nearby=new Map<number,T.Group>();
 private scouts:Scout[]=[];
 private frame?:MechView;
 private jack?:Collider;
 private clock=0;
 private next=0;

 private assembly=0;
 private ambienceAt=7;
 private revealAt=0;
 private clink=0;
 private posed=-1;
 private alarm=0;
 private patrol=new TrailPatrol();

 private lastTick=0;
 private cooldown=0;
 constructor(private g:Game,private w:Walker,private notes:FieldNotes,private pulse:(p:number)=>void){
   if(import.meta.env.DEV&&location.origin==='http://127.0.0.1:35183'&&new URLSearchParams(location.search).has('gateQA'))
     this.gate=new GateWatch(g,w);
 }
 private get tow(){return this.gate?(this.gate.sites.get('site3')?.stage??0):(this.notes.book.tow??0);}
 private build(i:number){
   const [x,z,k,name]=trails[i],group=new T.Group();
   const y=this.g.terrain.heightAt(x,z);
   group.name=name;group.position.set(x,y,z);
   const place=(mesh:T.Object3D,a=0,b=0,h=0)=>{
     mesh.position.set(a,this.g.terrain.heightAt(x+a,z+b)-y+h,b);
     group.add(mesh);return mesh;
   };
   if(k==='fire'||k==='watch'){
     const kit=new GeoAcc();hearth(kit,0,0,0);
     place(new T.Mesh(kit.build(),sharedMat));
     place(prop('fire'),0,0,.18).name='embers';
     place(prop('lantern'),-1.4,.72).rotation.y=.8;
     place(supply('barrel'),-1.42,-.79).scale.setScalar(.76);
   }else if(k==='herb'||k==='scrap'){
     const shape=gatherShape(k);
     place(new T.Mesh(shape.base,sharedMat));place(new T.Mesh(shape.full,sharedMat)).name='crop';
     this.replenishes.set(i,Date.now()+1000*cooldown('trail-'+i));
     if(k==='scrap')place(supply('crate'),1.08,.24).rotation.y=.52;
   }else if(k==='frame'){
     this.frame=new MechView({...DEFAULT_MECH,paint:'ochre',frame:'support'});
     place(this.frame.root,-1.15,0).rotation.y=-1.05;
     this.assembly=this.tow/3;
     this.posed=-1;
     // Reuse the foundry hydraulics and the landing suspension. A disabled
     // recovery frame is braced on its feet with its hull still attached.
     const jack=new GeoAcc(),kit=machineryV1(jack);
     for(const side of [-1,1])kit.ram(-.34,0,.29*side,1.45);
     place(new T.Mesh(jack.build(),sharedMat)).name='hydraulics';
     place(supply('crate'),0,0).name='lift';
     place(ornament(9,4),0,0,.39).name='rotor';
     place(ornament(8,4),.34,.38,.52).name='socket';
     place(ornament(28,2.4),.21,-.22,.36).name='seal';
   }else if(k==='bell')place(prop('bell'));
   else{
     if(k==='cache'){
       const box=place(supply('crate'));box.name='cache';box.rotation.y=.45;
     }
     else for(const [a,b,s] of [[-.42,0,.81],[.38,.07,1],[0,.48,.66],[0,-.38,.5]]){
       const rock=place(prop('boulder'),a,b,s*.21);rock.scale.setScalar(s);rock.rotation.y=s*8;
     }
     if(i===4)place(ornament(28,3.2),.44,-.56,.28).name='insignia';
     place(ornament(trails[i][5],3),0,0,k==='cache'?1.09:.63).name='token';
   }
   dressTrail(i,group,this.g);
   group.traverse(q=>{if(q instanceof T.Mesh&&!this.frame?.root.getObjectById(q.id)){q.receiveShadow=true;q.castShadow=q.name!=='embers';}});
   this.nearby.set(i,group);this.g.gr.scene.add(group);
 }
 private drop(i:number,group:T.Group){
   if(i===3){if(this.jack){this.g.col.remove(this.jack);this.jack=undefined;}this.frame?.dispose();this.frame?.root.removeFromParent();this.frame=undefined;}
   undressTrail(group,this.g);group.removeFromParent();release(group);
   group.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
   this.nearby.delete(i);
 }
 private distance(i:number){const [x,z]=trails[i];return Math.hypot(this.w.x-x,this.w.z-z);}
 private target(){
   if(!this.active||this.g.camp?.livingOnline)return -1;
   let best=2.65,id=-1;
   for(const i of this.nearby.keys()){
     const d=this.distance(i);
     if(d<best&&Math.abs(this.w.y-this.nearby.get(i)!.position.y)<2.3){best=d;id=i;}
   }
   return id;
 }
 private canFeed(){
   const t=this.visitor,h=this.g.gr.hour;
   return h>=5&&h<9&&t.fedUntil<=this.g.cues.time&&Math.hypot(t.x-this.w.x,t.z-this.w.z)<2.35;
 }
 repairKit(){
   if(!this.fireName||this.gate||this.g.camp?.livingOnline)return '';
   const old=loadHunter(),next=craft(old,'repair');
   if(!next)return 'A repair kit needs two scrap metal and one fish oil, plus room in your pack.';
   next.fieldBook??=blankBook();
   if(!this.notes.commit(next,old))return saveError;
   this.g.audio.award();this.pulse(.3);
   return 'Repair kit ready. Pack it for the next expedition.';
 }
 get fireName(){const t=trails[this.target()];return t?.[2]==='fire'?t[3]:undefined;}
 prompt(){
   if(this.active&&this.gate)return this.gate.prompt();
   if(this.active&&this.canFeed())return 'Offer the dawn hare a berry';
   const i=this.target();if(i<0)return;
   const [,,k,name]=trails[i];
   if(k==='watch'){
     if(this.notes.book.sites?.includes(i))return this.patrol.prompt();
     if(this.scouts.some(q=>q.mode==='alert'))return 'Watch alerted · Break sight';
     if(this.scouts.some(q=>q.mode==='suspicious'))return 'Read ledger · Watch suspicious';
   }
   const roll=this.notes.book.roll;
   if(i===4&&roll===1)return 'Dig beside the thirteenth stone';
   if(i===5&&roll===2)return 'Ring for the missing Captain';
   if(k==='fire'&&this.g.wx==='rain')return 'Rain-soaked hearth · '+name;
   if(k==='frame'&&!this.notes.book.sites?.includes(i))return repair[this.notes.book.tow??0];
   return ({herb:'Gather',scrap:'Salvage',watch:'Read',bell:'Ring',fire:'Cook',frame:'Inspect',cairn:'Search',cache:'Open'})[k]+' · '+name;
 }
 use(){
   if(this.g.camp?.livingOnline)return '';
   if(this.active&&this.gate)return this.gate.use();
   if(!this.active)return '';
   if(this.canFeed()){
     const old=loadHunter(),next=structuredClone(old);
     if(!debit(next,{Berries:1}))return 'Bring a berry from the supper patch.';
     next.fieldBook??=blankBook();
     if(!this.notes.commit(next,old))return saveError;
     this.visitor.fedUntil=this.g.cues.time+40;
     return 'The hare sniffs the berry, then turns towards the stones.';
   }
   const i=this.target();if(i<0||this.clock<this.cooldown)return '';
   this.cooldown=this.clock+.38;
   const [x,z,k,name,story,id]=trails[i],y=this.g.terrain.heightAt(x,z);
   if(k==='fire'&&this.g.wx==='rain')return 'The fire is out. The Copper Acorn keeps a dry kitchen.';
   const old=loadHunter(),result=k==='herb'||k==='scrap'?collect(old,k,'trail-'+i):undefined;
   if(result===null)return 'Restocking or pack full · '+name;
   const next=result?.next??structuredClone(old),b=next.fieldBook??=blankBook();
   const sites=b.sites??=[],known=sites.includes(i);
   if(k==='watch'&&known&&this.scouts[0])return this.patrol.use(this.g,this.w,this.scouts[0],this.pulse);
   if(k==='watch'&&!known&&!this.alarm&&this.scouts.some(q=>q.mode==='alert'||q.notice>=1))
     return 'The watch spots you. Try a thrown stone or wait for the patrol to leave.';
   if(k==='frame'&&(b.tow??0)<3){
     const n=b.tow??0;
     if(n===1&&!debit(next,{'Scrap metal':2,Gears:1})||n===2&&!debit(next,{'Mechanical components':1}))return 'Salvage the broken cart downhill first.';
     b.tow=n+1;
     if(!this.notes.commit(next,old))return saveError;
     if(n===2)this.clink=this.clock;
     this.g.cues.noise(x,z,9);
     this.g.effects?.propImpact('barrel',x,y+.8,z,1,1,false);
     this.w.emote('tinker');
     this.g.audio.play('clack','sfx',.57,.75+.12*n,x,y+1,z,3,22,.19);
     if(n===2)this.g.audio.play('mechBrake','sfx',.39,.86,x,y+1,z,3,29,.24);
     this.pulse(.24+.14*n);
     return [story,'Drive gear seated. The pump needs a component.','Pressure restored. The jack lifts the crate.'][n];
   }
   if(k==='frame'&&this.assembly<.99)return 'The jack is still rising.';
   // The optional roll call can also be completed on a V3 save with all sites visited.
   const stage=b.roll??0;
   if((i===2||i===3)&&!stage&&b.tow===3&&[2,3].every(n=>n===i||sites.includes(n)))b.roll=1;
   if(i===4&&stage===1)b.roll=2;
   if(i===5&&stage===2){b.roll=3;if(!b.found.includes(28))b.found.push(28);}
   const advanced=(b.roll??0)>stage;
   const award=!known&&!b.found.includes(id)&&k!=='fire';
   if(!known)sites.push(i);
   if(award)b.found.push(id);
   if((!known||result||advanced)&&!this.notes.commit(next,old))return saveError;
   this.pulse(.28);
   if(advanced&&b.roll===1)return 'Inside the winch case · “I stayed with the last stretcher.” Search the stones uphill for the missing name.';
   if(advanced&&b.roll===2){
     this.g.fieldwork.harvest('ore');this.g.audio.play('clack','sfx',.55,.82,x,y,z,3,20,.24);
     this.g.effects?.propImpact('hay',x,y,z,.45,.73,false);
     this.revealAt=this.clock+.8;
     return 'A buried sunburst fits the broken insignia. Take the Captain’s name to the bell above the stones.';
   }
   if(advanced&&b.roll===3){
     this.g.audio.play('bronze','sfx',.62,.66,x,y+1,z,6,58);this.g.cues.noise(x,z,21);
     this.g.audio.play('bronze','sfx',.38,.82,x,y+1,z,6,58,1.12);
     return 'Thirteen names answered · Captain’s sunburst · A second toll comes back from the valley.';
   }
   if(k==='fire'){this.g.camp?.open('kitchen');return '';}
   if(k==='bell'){this.g.audio.play('bronze','sfx',.7,.8,x,y+1,z,6,58);this.g.cues.noise(x,z,21);}
   if(result){
     this.replenishes.set(i,Date.now()+1000*cooldown('trail-'+i));
     this.g.cues.noise(x,z,k==='herb'?4:12);
     this.g.actionEffects?.reward(x,y+.54,z,k==='herb'?0x80ce61:0xe7ae4b,1,this.g.settings.data.reducedMotion);
     this.g.fieldwork.harvest(k==='herb'?'herb':'scrap');this.g.audio.award();
   }
   else if(award)this.g.audio.award();
   return (award?keepsakes[id][0]+' · ':'')+story+(result?' '+describe(result.loot):'');
 }
 hear(x:number,z:number,r:number){
   if(!this.active||!this.scouts.length||policy(x,z)!=='training')return;
   if(!this.scouts.some(q=>Math.hypot(q.x-x,q.z-z)<=r))return;
   this.alarm=7;
   for(const q of this.scouts){
     q.notice=0;
     const b=q.brain,d=Math.max(1,Math.hypot(x-b.homeX,z-b.homeZ)/6);
     b.lkx=b.homeX+(x-b.homeX)/d;b.lkz=b.homeZ+(z-b.homeZ)/d;b.reactT=.18+this.scouts.indexOf(q)*.6;
   }
 }
 private watch(dt:number){
   if(!this.active||this.distance(11)>34){
     this.patrol.stop(this.w);
     for(const q of this.scouts)q.actor.dispose();
     this.scouts=[];this.alarm=0;return;
   }
   if(this.scouts.length<2){
     const i=this.scouts.length,brain=new AIBrain(),actor=new CampActor(this.g,710+i,i?'medic':'rifleman');
     brain.homeX=-36-i*4;brain.homeZ=-57-i*3;brain.passive=true;
     this.scouts.push({brain,actor,x:brain.homeX,z:brain.homeZ,mode:'',notice:0});
   }
   this.alarm=Math.max(0,this.alarm-dt);
   const hour=this.g.gr.hour;
   this.scouts.forEach((q,i)=>{
     const b=q.brain;b.reactT-=dt;
     if(i===0&&this.patrol.fighting){
       q.mode='spar';this.patrol.advance(this.g,this.w,q,dt);return;
     }
     const routine=this.g.wx==='rain'?'shelter':
       i&&(hour<6||hour>=21)?'sleep':(['guard','patrol','gather','eat','return'] as const)[(Math.floor(this.clock/8)+i*2)%5];
     b.thinkT-=dt;
     if(b.thinkT<=0){
       b.thinkT=.14;
       b.seen=!this.alarm&&!this.patrol.fighting&&routine!=='sleep'&&this.patrol.sees(this.g,this.w,q.x,q.z,b.lookYaw);
       const v=this.w.strideVelocity;
       q.notice=suspicion(q.notice,.14,b.seen,Math.hypot(v.velX,v.velZ)<1.3,this.patrol.covered(this.w));
       if(b.seen){
         b.lkx=this.w.x;b.lkz=this.w.z;
         if(q.notice>=1){
           b.holdT=2.5;
           for(const ally of this.scouts)if(ally!==q&&Math.hypot(ally.x-q.x,ally.z-q.z)<10){
             ally.brain.holdT=1.3;ally.brain.lkx=b.lkx;ally.brain.lkz=b.lkz;
           }
         }
       }
     }
     b.holdT=this.alarm?0:Math.max(0,b.holdT-dt);
     const mode=this.alarm&&b.reactT<=0?(this.alarm>2?'investigate':'search'):
       b.holdT>0?(b.seen?'alert':'search'):q.notice>.25?'suspicious':routine;
     b.gx=mode==='investigate'?b.lkx:mode==='shelter'||mode==='eat'?-39.7:mode==='gather'?-39.3:b.homeX;
     b.gz=mode==='investigate'?b.lkz:mode==='patrol'?b.homeZ-4:mode==='shelter'||mode==='eat'?-58+i*1.4:b.homeZ;
     if(mode==='search'||mode==='alert'||mode==='suspicious'){
       b.lookYaw=Math.atan2(q.x-b.lkx,q.z-b.lkz)+(mode==='search'?.8*Math.sin(this.clock*3):0);
       b.gx=q.x;b.gz=q.z;
     }
     const dx=b.gx-q.x,dz=b.gz-q.z,d=Math.hypot(dx,dz),v=Math.min(d/dt,mode==='investigate'?2.6:1.12);
     // Walk to the bedroll or supper spot before adopting a stationary pose.
     const pose=d>.14&&(mode==='sleep'||mode==='eat')?'return':mode;
     if(pose!==q.mode){
       q.mode=pose;q.actor.atHome(pose==='sleep'?'sleep':undefined);
       q.actor.emote(pose==='alert'?'signal':pose==='suspicious'||pose==='guard'?'listen':pose==='eat'?'sit':pose==='gather'?'carry':'idle',false);
     }
     if(d<=.14&&pose==='guard')b.lookYaw=Math.PI+.48*Math.sin(this.clock*.65+i);
     if(d>.14){
       b.lookYaw=Math.atan2(-dx,-dz);
       const p={x:q.x+v*dt*dx/d,z:q.z+v*dt*dz/d};
       this.g.col.resolveCircle(p,.34,this.g.terrain.heightAt(q.x,q.z),1.8);
       if(policy(p.x,p.z)==='training'){q.x=p.x;q.z=p.z;}
     }
     q.actor.tick(dt,q.x,q.z,b.lookYaw,d>.14?v:0,this.g.terrain.heightAt(q.x,q.z),0);
   });
 }
 tick(dt:number,on:boolean){
   this.gate?.tick(dt,on);
   this.visitor.wet=this.g.wx==='rain';
   this.g.cues.trailHare=on&&!this.gate?this.visitor:undefined;
   this.active=on&&!this.g.camp?.livingOnline;this.clock+=dt;
   if(!on){for(const group of this.nearby.values())group.visible=false;this.watch(dt);this.next=0;return;}
   if(this.clock>=this.next){
     this.next=this.clock+.14;
     for(const [i,group] of this.nearby)if(this.distance(i)>57)this.drop(i,group);
     let build=-1,dist=48;
     for(const dx of [-64,-32,0,32,64])for(const dz of [-64,-32,0,32,64])
       for(const i of grid.get(cell(this.w.x+dx,this.w.z+dz))??[]){
         const d=this.distance(i);if(!this.nearby.has(i)&&d<dist){dist=d;build=i;}
       }
     if(build>=0)this.build(build);
     for(const [i,group] of this.nearby){
       group.visible=true;
       const shared=this.gate?.sites.get('site'+i);
       const cache=group.getObjectByName('cache');if(cache)cache.visible=shared?.state!=='spent'&&shared?.state!=='open';
       const insignia=group.getObjectByName('insignia');
       if(insignia)insignia.visible=!this.gate&&this.notes.book.roll===2&&this.clock>=this.revealAt;
       if(i===3){
         group.getObjectByName('socket')!.visible=this.tow>=2;
         group.getObjectByName('seal')!.visible=this.assembly>=.99&&(this.gate?true:!this.notes.book.roll);
         group.getObjectByName('rotor')!.visible=this.assembly>=.99&&(this.gate?true:!this.notes.book.sites?.includes(3));
       }
       const crop=group.getObjectByName('crop');if(crop)crop.visible=this.gate?!shared?.revision:Date.now()>=(this.replenishes.get(i)??0);
       const t=group.getObjectByName('token');if(t)t.visible=this.g.camp?.livingOnline?false:this.gate?!shared?.revision:!this.notes.book.sites?.includes(i);
       const f=group.getObjectByName('embers');if(f)f.visible=this.g.wx!=='rain';
     }
   }
   if(this.clock>=this.ambienceAt&&!this.gate){
     this.ambienceAt=this.clock+13+Math.random()*13;
     for(const [i,q] of this.nearby){
       if(this.distance(i)>16||![2,3,7,12,15,18].includes(i))continue;
       const {x,y,z}=q.position,metal=i===3||i===15;
       if(this.g.wx!=='rain')this.g.audio.play(metal?'clack':'wood','amb',.13,metal?.64:.52,x,y+.5,z,2,19);
       break;
     }
   }
   if(this.frame&&this.posed!==this.tow/3){
     const target=this.tow/3;
     this.assembly=Math.min(target,this.assembly+dt*.5);
     if(this.g.settings.data.reducedMotion)this.assembly=target;
     this.posed=this.assembly;
     this.frame.update(0,0,0,0,false,0,.16+.64*this.assembly);
     this.frame.assembly(.94+.06*this.assembly);
     const group=this.nearby.get(3)!;
     const stroke=Math.max(0,this.assembly*3-2);
     const extension=stroke*stroke*(3-2*stroke);
     if(extension===1&&this.clink&&this.clock-this.clink<2){
       const p=group.position;this.g.audio.play('clack','sfx',.6,.63,p.x,p.y+1,p.z,3,18);this.pulse(.52);
     }
     group.getObjectByName('hydraulics')!.scale.y=Math.max(.08,extension);
     group.getObjectByName('lift')!.position.y=1.45*extension;
     group.getObjectByName('rotor')!.visible=this.assembly>=.99&&(!!this.gate||!this.notes.book.sites?.includes(3));
   }
   // The repaired jack locks at full extension. Never stand a player on
   // the moving crate or create a foothold in a shared room.
   if(this.jack&&this.g.camp?.livingOnline){this.g.col.remove(this.jack);this.jack=undefined;}
   if(this.frame&&this.assembly===1&&this.w.traversal?.mastery&&!this.gate&&!this.jack&&!this.g.camp?.livingOnline&&this.distance(3)>1.4){
     const lift=this.nearby.get(3)?.getObjectByName('lift');
     if(lift){
       const {min,max}=new T.Box3().setFromObject(lift);
       const x=(min.x+max.x)/2,z=(min.z+max.z)/2;
       if(Math.hypot(x-this.w.x,z-this.w.z)>1.35){
         this.jack=this.g.col.addBox(x,z,(max.x-min.x)/2,(max.z-min.z)/2,0,min.y-1.45,max.y,MAT_METAL);
         this.w.traversal.registerClimb(this.jack);
       }
     }
   }
   if(this.clock-this.lastTick>1/30){this.watch(Math.min(.1,this.clock-this.lastTick));this.lastTick=this.clock;}
 }
 dispose(){this.g.cues.trailHare=undefined;this.gate?.dispose();this.active=false;this.watch(0);for(const [i,q] of this.nearby)this.drop(i,q);}
}
