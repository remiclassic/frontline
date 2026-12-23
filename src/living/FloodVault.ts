import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import {GeoAcc,UNIT,release,sharedMat} from '../world/Geo';
import {MAT_STONE,type Collider} from '../world/Colliders';
import {mulberry32} from '../core/math';
import {prop,supply} from './CampArt';
import {lifts} from './TrailTraversal';
import {ornament} from './Ornaments';
import {blankBook,keepsakes} from './FieldBook';
import {collect,describe,saveError} from '../core/Economy';
import {loadHunter} from '../core/Hunts';

const stones=[0x284b58,0x396379,0x445466,0x314959,0x495765];
const wet={x:108.25,z:-94};
const dry={x:120.3,z:-164.35};
const gold=0xf4bb60;
function reeds(a:GeoAcc,x:number,y:number,z:number,seed:number){
 const r=mulberry32(seed);
 for(let i=0;i<11;i++){
   const h=.24+r()*.68;
   const lean=r()-.5;
   const tint=[0x59c197,0x68ab79,0x33937f,0x8fb772][i%4];
   a.prim(UNIT.ico1,x-lean*.48,y+.34*h,z+r()*.3,.075,.98*h,.13,tint,.16,r(),lean);
   if(i%4===0)a.prim(UNIT.ico1,x-lean*.54,y+.74*h,z+.13,.079,.15,.079,0xf5bd66,.1,0,lean);
 }
}
function lamp(a:GeoAcc,x:number,y:number,z:number){
 for(let i=0;i<7;i++){
   const u=i-3,h=.36+.48*Math.cos(u*.51);
   a.prim(UNIT.cyl6,x+.11*u,y+h*.34,z,.143,.73*h,.144,0x238993,.03,.23,-u*.19);
   a.prim(UNIT.cone4,x+.11*u+.13*h*u,y+h*.77,z,.18,.37*h,.18,0x8bffec,.03,.23,-u*.19);
 }
}

// Washed-out supply arch below the bend. Both ends and the crown are
// open so an exhausted swimmer always has a clear route to the surface.
export class FloodVault{
 private hit:Collider[]=[];
 private shoal=new T.Group();
 private post=new T.Group();
 private mark=ornament(12,4);
 private veil=document.createElement('div');
 private currents:T.Mesh[]=[];
 private gear:T.Mesh;
 private bell=prop('bell');
 private time=0;
 private struck=0;
 private idle=0;
 private contact=false;
 constructor(private g:Game,private w:Walker,host:HTMLElement){
   const r=mulberry32(7842),bed=g.terrain.heightAt(wet.x,wet.z);
   const a=new GeoAcc(),b=new GeoAcc();
   this.shoal.name='The breached crossing';
   this.shoal.position.set(wet.x,bed,wet.z);
   for(const side of [-1,1]){
     for(let j=0;j<9;j++){
       const z=4.8-j*1.22,x=side*(3.48+Math.sin(j)*.38);
       const floor=g.terrain.heightAt(wet.x+x,wet.z+z)-bed;
       a.prim(UNIT.ico,x,floor+.22,z,1.84,.87+r(),2.6,stones[j%5],r()*.32,r(),.18*side);
       reeds(a,x*.69,Math.max(.06,floor*.6),z,j+33*side);
       if(j===1||j===6)lamp(a,x*.68,floor+.14,z);
     }
     for(const z of [-2.5,2.7]){
       this.hit.push(g.col.addCyl(wet.x+side*2.69,wet.z+z,.77,bed,bed+2.39,MAT_STONE));
       for(let i=0;i<5;i++){
         a.prim(UNIT.ico,side*(2.75-.051*i*i),i*.64,z,2.04,1.31,1.96,stones[i],r()*.24,r(),side*.12*i);
       }
       a.prim(UNIT.ico,side*1.37,3.03,z,1.98,.83,1.83,0x536772,0,.11,.12*side);
     }
     a.box(side*.78,.24,0,.14,.12,2.25,0x71472c,.07,.16*side);
   }
   for(let i=0;i<32;i++){
     const x=r()*3.6-1.8,z=r()*6-3;
     a.prim(UNIT.ico1,x,.09,z,.17+r()*.35,.13,.34,stones[i%5],0,r(),.02);
   }
   const crate=supply('crate');crate.scale.setScalar(.77);crate.position.set(0,.17,0);this.shoal.add(crate);
   this.mark.position.set(0,1.15,0);this.shoal.add(this.mark);
   this.gear=prop('scrap');this.gear.position.set(.88,.28,.52);this.gear.scale.setScalar(2.1);
   this.shoal.add(this.gear);
   lamp(a,-.93,.15,-.42);
   for(let i=0;i<3;i++)a.box((i-1)*.124,.55,.52,.062,.17,.06,gold);
   // Side chamber tucked inside the original waterfall room. Its old
   // crane has three red ferrules matching the submerged supply stamp.
   this.post.name='Quartermaster’s bell chamber';
   this.post.position.set(dry.x,1.15,dry.z);
   this.hit.push(g.col.addBox(dry.x+1.91,dry.z+.29,.69,3.63,0,1.15,4.8,MAT_STONE));
   this.hit.push(g.col.addCyl(dry.x-1.58,dry.z-1.3,.65,1.15,4.44,MAT_STONE));
   for(let i=0;i<9;i++){
     const x=1.92+r()*.23,z=3.5-i*.81;
     b.prim(UNIT.ico,x,1.43,z,1.67,3.7,2.2,stones[i%5],.1,r(),.07);
     b.prim(UNIT.ico,.41,3.49,z,4.24,1.15,2.34,stones[(i+2)%5],.21,r()*.26,.02);
   }
   for(let i=0;i<4;i++){
     b.prim(UNIT.ico,-1.58,.31+i*.77,-1.3,1.49,1.62,1.51,stones[i],r(),.16,.07);
   }
   lamp(b,1.11,0,.22);lamp(b,-1.05,0,-.59);
   this.bell.position.z=-.62;this.post.add(this.bell);
   for(let i=0;i<3;i++)b.box(-.61,1.05+i*.18,-.62,.195,.078,.19,0xbd4243);
   for(const [root,geo] of [[this.shoal,a],[this.post,b]] as const){
     const mesh=new T.Mesh(geo.build(),sharedMat);mesh.receiveShadow=true;
     root.add(mesh);root.visible=false;g.gr.scene.add(root);
   }
   for(const [x,z,radius] of lifts){
     const leaves=new GeoAcc();
     for(let i=0;i<64;i++){
       const angle=r()*6.28,d=(.33+.58*r())*radius;
       leaves.prim(UNIT.ico1,Math.cos(angle)*d,r()*13,Math.sin(angle)*d,.16,.034,.063,i%2?0xffcf72:0xe89953,i,angle,.19);
     }
     const m=new T.Mesh(leaves.build(),sharedMat);
     m.position.set(x,g.terrain.heightAt(x,z)+1,z);m.visible=false;g.gr.scene.add(m);this.currents.push(m);
   }
   this.veil.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:1;background:radial-gradient(ellipse at 50% 31%,#4bfdd91c,#04829658 69%,#032a43a6);display:none';
   host.append(this.veil);
 }
 prompt(){
   const camp=this.g.camp;
   if(!camp?.fieldLab?.notes||camp.livingOnline||(camp.fieldLab.region?.gate&&!camp.fieldLab.region.gate.integrated)||this.w.ride)return;
   if(this.w.traversal?.mode==='dive'&&this.w.y< -2.45&&Math.hypot(this.w.x-wet.x,this.w.z-wet.z)<2.05)return 'Inspect the drowned supply box';
   if(this.w.isGrounded&&Math.hypot(this.w.x-dry.x,this.w.z-dry.z)<1.48)return 'Sound the quartermaster’s bell';
 }
 use(){
   const notes=this.g.camp?.fieldLab?.notes;
   if(!notes||!this.prompt())return '';
   const under=this.w.traversal?.mode==='dive';
   const gate=this.g.camp?.fieldLab?.region?.gate;
   if(gate){
     if(!under&&!gate.finds.arch)return 'Look beneath the broken arch downstream.';
     if(!under)this.struck=.55;
     if(!gate.finds[under?'arch':'chime'])gate.issueTrail(under?'arch':'chime');
     return under?'Three strokes behind the falls, east of the ledger.':gate.finds.chime?'Thirteen fares paid.':'Listen for the third note.';
   }
   const id=under?12:29;
   if(!under){
     this.g.audio.play('bronze','sfx',.75,.86,dry.x,2,dry.z,5,40);
     this.struck=.55;
     if(this.idle<=0)this.contact=false;
     this.idle=8;
     if(!((notes.book.observations??0)&256))return 'A supply star fits the lock. Look beneath the broken arch downstream.';
     if(!this.contact){this.contact=true;this.count=0;}
     if(++this.count<3)return this.count===1?'One note. Three red bands on the post.':'Two notes. Something shifts in the stone.';
     this.contact=false;
   }
   const story=under?'Three strokes behind the falls, east of the ledger. The last boat left a bell to guide the next.':'The ferryman paid for twelve seats and hid a thirteenth fare behind the bell.';
   const bit=under?256:512;
   if((notes.book.observations??0)&bit)return story;
   const old=loadHunter(),ore=under?null:collect(old,'ore','flood-vault');
   const next=ore?.next??structuredClone(old),book=next.fieldBook??=blankBook();
   if((book.observations??0)&bit)return story;
   book.observations=(book.observations??0)|bit;
   if(!book.found.includes(id))book.found.push(id);
   if(!notes.commit(next,old))return saveError;
   this.g.audio.award();return keepsakes[id][0]+' · '+story+(ore?' · '+describe(ore.loot):'');
 }
 private count=0;
 tick(dt:number,on:boolean){
   const w=this.w;
   this.time+=dt;this.idle-=dt;this.struck=Math.max(0,this.struck-dt);
   this.veil.style.display=on&&w.traversal?.mode==='dive'?'block':'none';
   const gate=this.g.camp?.fieldLab?.region?.gate;
   this.mark.visible=gate?.integrated?!gate.finds.arch:!((this.g.camp?.fieldLab?.notes.book.observations??0)&256);
   this.shoal.visible=on&&Math.hypot(w.x-wet.x,w.z-wet.z)<36;
   this.post.visible=on&&w.z< -135&&w.x>106;
   if(!this.g.settings.data.reducedMotion){
     this.bell.rotation.z=this.struck*.22*Math.sin(this.struck*21);
     this.mark.rotation.y=this.time*.85;
   }
   for(const m of this.currents){
     const p=m.position;m.visible=on&&Math.hypot(w.x-p.x,w.z-p.z)<46;
     if(m.visible&&!this.g.settings.data.reducedMotion){
       m.rotation.y+=dt*.86;
       p.y=this.g.terrain.heightAt(p.x,p.z)+2+1.4*Math.sin(this.time*1.8);
     }
   }
 }
 dispose(){
   this.veil.remove();
   for(const c of this.hit)this.g.col.remove(c);this.hit.length=0;
   for(const root of [this.shoal,this.post,...this.currents]){
     root.removeFromParent();release(root);
     root.traverse(o=>{if(o instanceof T.Mesh)o.geometry.dispose();});
   }
 }
}
