import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import {drillRifle,meleeArt} from '../render/MeleeArt';
import {BeastView} from '../render/BeastView';
import type {BeastPose} from '../render/BeastSignals';
import {GeoAcc,UNIT,sharedMat,release} from '../world/Geo';
import {prop,supply} from './CampArt';
import {loadHunter} from '../core/Hunts';
import {capacity,worksOf,saveError} from '../core/Economy';
import {blankBook} from './FieldBook';
import {savedKit} from '../core/Kits';
import {WEAPONS} from '../config';
import {actHunt,stepHunt,newHunt,canHunt,den,bivouac,dist,type Hunt,type Intent} from './ThornHunt';

const qs=()=>new URLSearchParams(location.search);
const notes={
 tracks:'A split hoof and a broken thorn. Follow the tracks west to the abandoned fire.',
 pitch:'Camp pitched. The Thornback sleeps uphill. Dodge its sweep, then strike.',
 rest:'Recovered by the fire.',
 report:'West ridge secured. The watch records your return.'
};
export class FrontierHunt{
 private solo=newHunt(loadHunter().fieldBook?.frontierHunt);
 private readonly labShared=qs().has('gateQA');
 private get shared(){return this.labShared||!!this.g.camp?.livingOnline;}
 private enabled=false;
 private root?:T.Group;
 private camp?:T.Group;
 private beast?:BeastView;
 private pose:BeastPose={id:'thornback',rigScale:.81,state:'rest',phase:1,attack:'sweep',speed:0,
   armor:[1,1,1],pos:new T.Vector3(),target:new T.Vector3(),yaw:-Math.PI/2,progress:0};
 private previous='';
 private lastStage?:number;
 private swings=0;
 private priorItem?:string;
 private held?:{actor:Walker['actor'],mesh:T.Mesh};
 private recoil=0;
 private cooldown=0;
 private effect=new T.Vector3();
 private check={t:0,nx:0,ny:0,nz:0,mat:0};
 private kit?:ReturnType<typeof savedKit>;
 private hint=0;
 private hurt=0;
 constructor(private g:Game,private w:Walker){}
 private get gate(){return this.g.camp?.livingOnline?this.g.camp.socialStable:this.g.camp?.fieldLab?.region?.gate;}
 private get state(){return this.shared?this.gate?.expedition:this.solo;}
 private get player(){return {id:this.shared?this.gate?.huntId??'':'solo',x:this.w.x,z:this.w.z};}
 private setUp(){
   const group=this.root=new T.Group(),a=new GeoAcc(),terrain=this.g.terrain;
   // A paired, cloven trail follows the rise. Sample each toe and match the local slope.
   for(let n=0;n<26;n++){
     const x=-84-n*1.46,z=78+Math.sin(n*.47)*.63+(n%2?.26:-.26)+n*.05;
     if(Math.abs(x+94)<2||Math.abs(x+103)<2||Math.abs(x+116)<2)continue;
     for(const side of [-1,1]){
       const v=z+side*.113,y=terrain.heightAt(x,v);
       const slope=Math.atan((terrain.heightAt(x+.26,v)-terrain.heightAt(x-.26,v))/.52);
       a.prim(UNIT.ico1,x,y+.018,v,.64,.052,.21,0x51362b,0,.12*side,slope);
       a.prim(UNIT.ico1,x+.31,y+.025+.31*Math.tan(slope),v,.13,.066,.12,0xa47743);
     }
   }
   const {x,z}=bivouac;
   for(let i=0;i<12;i++){
     const q=i*Math.PI/6,u=x+.61*Math.cos(q),v=z+.61*Math.sin(q);
     a.prim(UNIT.ico1,u,terrain.heightAt(u,v)+.07,v,.37,.27,.42,i%2?0x585052:0x85765e,.1,-q);
   }
   for(const sign of [-1,1])a.prim(UNIT.cyl,x,terrain.heightAt(x,z)+.12,z,.19,1.12,.19,0x56352a,1.5,sign*.83);
   const ground=new T.Mesh(a.build(),sharedMat);
   ground.receiveShadow=true;group.add(ground);
   const place=(parent:T.Group,m:T.Mesh,x:number,z:number,y=0)=>{
     m.position.set(x,terrain.heightAt(x,z)+y,z);parent.add(m);
   };
   place(group,prop('lantern'),-89.9,76.96);
   place(group,prop('lantern'),x+.35,z-1.42);
   this.camp=new T.Group();group.add(this.camp);
   place(this.camp,prop('fire'),x,z,.15);
   place(this.camp,supply('crate'),x-.4,z-1.65);
   place(this.camp,supply('barrel'),x+.42,z-2.25);
   this.g.gr.scene.add(group);
 }
 private save(stage:number){
   const lab=this.g.camp?.fieldLab;
   if(!lab||this.shared||this.g.camp?.livingOnline||stage<1||stage>4)return false;
   const old=loadHunter(),next=structuredClone(old),book=next.fieldBook??=blankBook();
   if((book.frontierHunt??0)+1!==stage)return false;
   book.frontierHunt=stage as 1|2|3|4;
   if(stage===4){
     if((next.inventory.Thornhide??0)>=capacity(worksOf(next)))return false;
     next.inventory.Thornhide=(next.inventory.Thornhide??0)+1;
     if(!book.found.includes(26))book.found.push(26);
   }
   return lab.notes.commit(next,old);
 }
 private clearGrip(){
   if(!this.held)return;
   const {actor,mesh}=this.held;
   actor.releaseGrip(mesh);mesh.removeFromParent();
   if(actor.emoteName==='carry')actor.emote('idle',false);
   this.held=undefined;
 }
 // The camp rig supplies the shoulders and paw IK. These are cached weapon
 // geometries from melee drills. Their lifetime is shared across sessions.
 private gear(melee:boolean){
   const actor=this.w.actor;
   if(this.held&&(this.held.actor!==actor||this.w.first))this.clearGrip();
   if(this.w.first)return;
   const still=this.g.settings.data.reducedMotion;
   const geo=melee?meleeArt('sabre',0):drillRifle(this.recoil>.21&&!still);
   if(!this.held){
     const mesh=new T.Mesh(geo,sharedMat);
     actor.hold(mesh);actor.emote('carry',false);
     this.held={actor,mesh};
   }
   const m=this.held.mesh;
   m.geometry=geo;m.userData.grasp=melee?.05:.072;
   const swing=still?0:Math.sin(this.recoil/.31*Math.PI);
   m.rotation.x=melee?-.4-1.45*swing:this.w.pitch+.15*swing;
   m.rotation.y=melee?-.28+.67*swing:.04;
 }
 private putAway(){
   this.clearGrip();
   if(this.priorItem===undefined)return;
   this.w.item=this.priorItem;this.priorItem=undefined;
   this.w.rangeSwing=0;this.kit=undefined;
 }
 private weapon(melee:boolean){
   const kit=this.kit??=savedKit(this.g.choice.cls);
   return melee?kit.melee||'sabre':kit.hunt||kit.slots[0];
 }
 private strike(s:Hunt,verb:Intent){
   const w=this.w,g=this.g,melee=verb==='blade';
   if(this.cooldown>0)return '';
   const y=g.terrain.heightAt(s.x,s.z)+2.2,dx=s.x-w.x,dz=s.z-w.z,dy=y-w.y-1.15;
   const len=Math.max(.01,Math.hypot(dx,dy,dz)),yaw=Math.atan2(Math.sin(w.yaw),Math.cos(w.yaw));
   if(-dx*Math.sin(yaw)-dz*Math.cos(yaw)<dist(w,s)*(melee?.37:.90))return 'Face the Thornback';
   if(g.col.raycast(w.x,w.y+1.15,w.z,dx/len,dy/len,dz/len,len,this.check)||
      g.terrain.raycast(w.x,w.y+1.15,w.z,dx/len,dy/len,dz/len,len,.35)<len)return 'Move clear of cover';
   const id=this.weapon(melee);
   w.actor.huntStrike(melee);this.cooldown=melee?.69:.43;this.recoil=w.rangeSwing=.31;
   const end=this.pose.pos.clone();end.y=y;
   if(melee){
     g.audio.play('thud','sfx',.55,1.24,s.x,y,s.z);
     if(!g.settings.data.reducedMotion)g.effects?.accent('slash',s.x,y,s.z,.85,0xffe3a4);
   }else{
     if(!g.gr.viewmodel?.muzzleWorld(this.effect))this.effect.set(w.x,w.y+1.18,w.z);
     g.audio.shot((WEAPONS[id]??WEAPONS.rifle).snd,w.x,w.y+1,w.z,true);
     g.effects?.rangeShot(this.effect,end,true,id);
   }
   return this.perform(s,verb,yaw);
 }
 private perform(s:Hunt,verb:Intent,yaw:number){
   if(this.shared){this.gate?.issueHunt(verb,yaw);return '';}
   const next=structuredClone(s);
   if(!actHunt(next,this.player,verb,yaw))return '';
   if(next.stage!==s.stage&&!this.save(next.stage))return next.stage===4?'Check warehouse space and save status. Report again at Crown Gate.':saveError;
   this.solo=next;
   if(verb==='rifle'||verb==='blade')return !next.hp?'Carry news to Crown Gate for Thornhide.':'';
   return notes[verb]+(verb==='report'?' · Thornhide +1':'');
 }
 prompt(){
   const s=this.state;
   if(!this.enabled||!s)return;
   const p=this.player,act=canHunt(s,p);
   if(act==='tracks')return 'Inspect the split hoofprints';
   if(act==='pitch')return 'Establish a ridge camp';
   if(act==='rest')return 'Recover beside the fire';
   if(act==='report')return this.shared?'Report to the watch · Practice':'Report to the watch · Collect Thornhide';
   if(s.stage===3&&dist(p,den)<14)return 'Thornback down · Return to Crown Gate';
   if(s.stage!==2||dist(p,den)>15)return;
   if((s.seats[p.id]?.hurt??0)>=3)return 'Wounded · Rest at the ridge fire';
   const cue=s.mode==='windup'?'Evade the sweep':s.mode==='recover'||s.mode==='stagger'?'Counter now':act==='blade'?'Strike':act==='rifle'?'Shoot':'Close the distance';
   return 'Thornback · '+Math.ceil(s.hp/1.8)+'% · '+cue;
 }
 use(){
   const s=this.state;if(!this.enabled||!s)return '';
   const act=canHunt(s,this.player);if(!act)return '';
   if(act==='rifle'||act==='blade')return this.strike(s,act);
   return this.perform(s,act,0);
 }
 tick(dt:number,on:boolean){
   const {w,g}=this,s=this.state;
   const available=on&&!!s&&(!g.camp?.livingOnline||!!g.camp.socialStable);
   this.enabled=available&&!w.ride&&!g.camp?.fieldLab?.carrying;
   if(s&&available){
     if(this.shared&&this.lastStage!==undefined&&s.stage>this.lastStage){
       const news=['',notes.tracks,notes.pitch,'Thornback down. Bring word to Crown Gate.','Patrol returned · Shared practice complete'];
       g.camp?.message(news[s.stage]);
     }
     this.lastStage=s.stage;
   }
   const shown=available&&dist(w,bivouac)<56;
   if(this.root)this.root.visible=shown;
   if(!shown||!s){
     this.putAway();
     if(this.beast){this.beast.dispose();this.beast=undefined;}
     return;
   }
   if(!this.root)this.setUp();
   this.camp!.visible=s.stage>=2&&s.stage<4;
   const p=this.player;
   if(!this.shared)stepHunt(s,this.enabled?[p]:[],dt);
   this.cooldown=Math.max(0,this.cooldown-dt);this.recoil=Math.max(0,this.recoil-dt);
   if(this.enabled&&s.stage===2&&dist(w,den)<15&&(s.seats[p.id]?.hurt??0)<3){
     this.priorItem??=w.item;w.item=this.weapon(dist(w,s)<4.35);this.gear(dist(w,s)<4.35);
     if(g.input.btnPressed[0]&&!g.touch)this.use();
   }else this.putAway();
   if(s.stage===4||dist(w,den)>48){
     this.beast?.dispose();this.beast=undefined;return;
   }
   const b=this.pose;
   b.pos.set(s.x,g.terrain.heightAt(s.x,s.z),s.z);
   b.state=s.mode;b.progress=Math.min(1,s.elapsed/s.duration);b.speed=s.speed;b.phase=s.hp<80?2:1;
   b.yaw=s.yaw;b.armor[0]=s.plate;
   this.beast??=new BeastView(g.gr.scene,g.terrain,b);
   this.beast.update(dt);
   const hurt=s.seats[p.id]?.hurt??0;
   if(hurt>this.hurt)g.camp?.message('Sweep hit · '+(3-hurt)+' guard left');
   this.hurt=hurt;
   this.hint-=dt;
   if(s.mode!==this.previous){
     if(s.mode==='windup'||s.mode==='fallen'||s.mode==='stagger')g.audio.packCall(b.pos,false,true,s.mode==='fallen');
     this.previous=s.mode;
   }
   if(this.swings!==s.swings){
     this.swings=s.swings;g.audio.play('thud','sfx',.88,.65,s.x,b.pos.y+.6,s.z,9,45);
   }
   if(this.hint<0&&s.mode==='rest'){this.hint=11;g.audio.packCall(b.pos,false,false,false);}
 }
 dispose(){
   this.putAway();this.beast?.dispose();
   this.root?.removeFromParent();release(this.root);
   this.root?.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
 }
}
