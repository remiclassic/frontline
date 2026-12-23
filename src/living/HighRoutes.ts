import {socialFrontier} from './Traits';
import {FloodVault} from './FloodVault';
import * as T from 'three/webgpu';
import type {Game} from '../Game';
import type {Walker} from '../warcamp/Walker';
import {GeoAcc,UNIT,sharedMat,release} from '../world/Geo';
import {standard} from '../world/CampDetails';
import {MAT_STONE,type Collider} from '../world/Colliders';
import {loadHunter} from '../core/Hunts';
import {collect,describe,saveError} from '../core/Economy';
import {blankBook,keepsakes} from './FieldBook';
import {ornament} from './Ornaments';
import {supply,prop} from './CampArt';
import {mulberry32} from '../core/math';

const brass=0xeeb552, wood=0x694030, iron=0x384259;
const south={x:-4,z:94,y:22.15};
const cave={x:116.4,z:-165,y:1.15};
type Outcrop={x:number,z:number,y:number};
type Site={root:T.Group,hit:Collider[],mark?:T.Mesh,id?:number};

// Ruined courses on an existing crest. The copings match the exact collision
// planes. Buttresses are kept behind the climbing face and the landing lane.
function masonry(a:GeoAcc,w:number,d:number,h:number,seed:number){
 const rand=mulberry32(seed),rows=Math.ceil(h/.55);
 a.box(0,-h*.5,0,w-.08,h-.04,d-.08,0x554954);
 for(let j=0;j<rows;j++){
  const dy=h/rows,top=j===0;
  for(let side=0;side<4;side++){
   const yaw=side*Math.PI/2,span=side%2?d-.44:w,depth=side%2?w:d;
   const n=Math.max(2,Math.ceil(span/1.39)+(j%2)),width=span/n;
   for(let k=0;k<n;k++){
    const x=width*(k+.5-n/2),z=depth/2-.12-rand()*.028;
    const c=top?[0xdab78b,0xc39b7b,0xbf997f]:[0x907982,0x796977,0x836e74,0x988078,0x746675];
    const tint=c[Math.floor(rand()*c.length)];
    const place=(u:number,y:number,v:number,s:number,t:number,l:number,col:number)=>
     a.box(u*Math.cos(yaw)+v*Math.sin(yaw),y,v*Math.cos(yaw)-u*Math.sin(yaw),s,t,l,col,0,yaw);
    place(x,-(j+.5)*dy,z,width-.019,dy-.022,.24,tint);
    if(top||rand()<.25)place(x,-j*dy-.045,z+.104,width-.04,.064,.056,top?0xe0ba89:0x878343);
   }
  }
 }
}
export class HighRoutes {
 private sites:Site[]=[];
 private bar=document.createElement('div');
 private label=document.createElement('span');
 private fill=document.createElement('i');
 private active=false;
 private vault?:FloodVault;
 private cooldown=0;
 private add(p:Outcrop,id?:number){
  const root=new T.Group();root.position.set(p.x,p.y,p.z);
  root.visible=false;this.g.gr.scene.add(root);
  const site:Site={root,hit:[],id};this.sites.push(site);
  if(id!==undefined){
   const m=site.mark=ornament(id,4);m.position.set(0,.86,0);root.add(m);
  }
  return site;
 }
 private slab(q:Site,a:GeoAcc,z:number,w:number,d:number,h:number,drop=0){
  const start=a.pos.length;
  masonry(a,w,d,h,178+start);
  for(let j=start;j<a.pos.length;j+=3){a.pos[j+1]-=drop;a.pos[j+2]+=z;}
  const p=q.root.position;
  q.hit.push(this.g.col.addBox(p.x,p.z+z,w/2,d/2,0,p.y-drop-h,p.y-drop,MAT_STONE));
 }
 private draw(q:Site,a:GeoAcc){
  const m=new T.Mesh(a.build(),sharedMat);
  m.receiveShadow=m.castShadow=true;q.root.add(m);
 }
 constructor(private g:Game,private w:Walker,host:HTMLElement){
  const tower=this.add(south,25),a=new GeoAcc();
  tower.root.name='The signal runners · Windward cairn';
  this.slab(tower,a,0,4.4,4,9.1);
  this.slab(tower,a,-3.1,3.3,2.2,2.8,5.76);
  for(const s of [-1,1]){
   const x=s*1.94;
   a.box(x,-3.65,0,.54,7.42,4.06,0x66576a);
   for(let k=0;k<12;k++)a.box(x,-.35-k*.61,2.02,.58,.58,.26,k%3===0?0xc79a6f:0x967873);
   for(const z of [-1.87,1.87]){
    a.box(x,-.26,z,.61,.52,.49,0xb58a69);
    a.box(x,-.15,z,.62,.09,.52,brass);
   }
   const x1=s*1.69;
   a.prim(UNIT.cyl,x1,.96,.86,.103,2.05,.103,wood);
   for(const h of [.15,1.2,1.89])a.prim(UNIT.cyl,x1,h,.86,.137,.09,.137,brass);
   a.prim(UNIT.ico1,x1,2.07,.86,.23,.35,.23,brass);
   standard(a,x1,1.89,.86,s<0?Math.PI:0,.85,0x9c2d30);
   for(let i=0;i<8;i++)a.prim(UNIT.ico1,s*(2.64+.73*Math.sin(i)), -7.01+.48*Math.cos(i*3),1.85-i*.5,1.43,1.36,1.19,i%3?0x80726b:0x8a8749,i,i);
  }
  // The red pennant points back to the twelve surviving names.
  a.box(0,.14,0,.72,.28,.5,0x877269);a.box(0,.31,0,.67,.06,.45,brass);
  for(let i=0;i<13;i++)a.box((i-6)*.044,.18,-.26,.016,i===12?.18:.09,.035,brass);
  this.draw(tower,a);
  const course=this.add({x:-27,z:-52,y:g.terrain.heightAt(-27,-52)+1.08});
  course.root.name='Academy · Practice parapet';
  const block=new GeoAcc();this.slab(course,block,0,3.3,1.7,2.1);
  for(const s of [-1,1])block.box(s*1.42,-.57,.86,.18,1.1,.03,0xbe4740);
  this.draw(course,block);
  const rail=this.add({x:-27,z:-48,y:g.terrain.heightAt(-27,-48)+.92});
  rail.root.name='Academy · Vaulting horse';
  const timber=new GeoAcc();
  timber.box(0,-.18,0,2.64,.36,.48,wood);
  for(const s of [-1,1]){
   timber.box(s*1.06,-.74,0,.28,1.14,.46,wood);
   for(const x of [.96,1.16])timber.box(x*s,-.18,0,.08,.38,.5,brass);
  }
  timber.box(0,-.17,-.247,.36,.3,.02,0xbe4740);
  timber.box(0,-.17,.247,.36,.3,.02,0xbe4740);
  rail.hit.push(g.col.addBox(-27,-48,1.32,.25,0,rail.root.position.y-1.31,rail.root.position.y));
  this.draw(rail,timber);
  const ridge=this.add({x:-116,z:81,y:g.terrain.heightAt(-116,81)},23);
  ridge.root.name='Foxglove Ridge · A runner’s press';
  const press=new GeoAcc();
  for(const s of [-1,1])press.box(s*.21,-.25,0,.21,1.16,.54,wood);
  press.box(0,.35,0,.8,.1,.64,0x8a4d34);
  press.box(0,.413,0,.73,.025,.58,0xead19d);
  for(const x of [-.26,.26])press.box(x,.42,0,.045,.03,.65,brass);
  this.draw(ridge,press);
  const cache=this.add(cave,7),b=new GeoAcc();
  cache.root.name='Flood runners · A dry watch';
  const chest=supply('crate');chest.scale.setScalar(.59);chest.position.z=-.18;cache.root.add(chest);
  const lamp=prop('lantern');lamp.position.set(-.97,.23,-.5);cache.root.add(lamp);
  for(let i=0;i<6;i++)b.prim(UNIT.ico1,-1.67+.13*i,.12,-.92+.18*i,.47,.45,.39,0x445163,i,i);
  for(const s of [-1,1]){
   b.box(.84,.09,s*.19,.84,.09,.13,wood,0,.34*s);
   b.prim(UNIT.cyl,.72,.21,s*.15,.19,.17,.19,iron);
  }
  b.box(.75,.29,0,.68,.04,.43,0xdcc197,0,.26);
  for(let i=0;i<4;i++)b.box(.74,.317,.09-.065*i,.31,.005,.019,0x834237,0,.26);
  this.draw(cache,b);
  const bar=this.bar;
  bar.style.cssText='position:absolute;left:50%;top:23%;transform:translateX(-50%);pointer-events:none;z-index:4;text-align:center;background:#13212ee8;color:#ffe3ab;padding:6px 12px;border:1px solid #d8ae68;border-radius:5px;font:600 13px Georgia;max-width:68vw';
  this.fill.style.cssText='display:block;height:4px;border-radius:2px;margin-top:5px;background:#9ee2b9;transform-origin:left center';
  bar.append(this.label,this.fill);bar.hidden=true;host.append(bar);
  if(w.traversal?.mastery)this.vault=new FloodVault(g,w,host);
  this.active=true;
  for(const site of this.sites)for(const c of site.hit)w.traversal?.registerClimb(c);
 }
 private near(){
  const gate=this.g.camp?.fieldLab?.region?.gate;
  if(!this.active||this.w.ride||gate&&!gate.integrated||!this.g.camp?.fieldLab?.notes||this.g.camp?.livingOnline||!this.w.isGrounded)return;
  return this.sites.find(q=>q.mark&&Math.abs(this.w.y-q.root.position.y)<.55&&Math.hypot(this.w.x-q.root.position.x,this.w.z-q.root.position.z)<1.8);
 }
 prompt(){
  const vault=this.vault?.prompt();if(vault)return vault;
  const q=this.near();
  if(q)return q.id===23?'Open the runner’s flower press':q.id===7?'Read the ferryman’s waterproof ledger':'Trace the thirteenth notch';
 }
 use(){
  if(this.vault?.prompt())return this.vault.use();
  const q=this.near(),notes=this.g.camp?.fieldLab?.notes;
  if(!q||!notes||q.id===undefined)return '';
  const story=q.id===23?'A pressed foxglove for every return. The last stem is still green.':q.id===7?'“Every name was dry when I got here.” The last crossing brought the roll home.':'Twelve shallow strokes. One cut deep. The missing runner carried the roll behind the northern falls.';
  const gate=this.g.camp?.fieldLab?.region?.gate;
  if(gate){
    const key=q.id===23?'press':q.id===7?'ledger':'cairn';
    if(!gate.finds[key])gate.issueTrail(key);
    return story;
  }
  if(notes.book.found.includes(q.id))return story;
  const old=loadHunter(),ore=q.id===7?collect(old,'ore','fall-watch'):null;
  const next=ore?.next??structuredClone(old),book=next.fieldBook??=blankBook();
  if(book.found.includes(q.id))return story;
  book.found.push(q.id);
  if(!notes.commit(next,old))return saveError;
  this.g.audio.award();return keepsakes[q.id][0]+' · '+story+(ore?' · '+describe(ore.loot):'');
 }
 tick(dt:number,on:boolean){
  const t=this.w.traversal,w=this.w;
  if(this.active&&this.g.camp?.livingOnline&&!socialFrontier){
   // Joining a room removes the local route and its collision as a unit.
   this.dispose();return;
  }
  if(!this.active||!t)return;
  this.vault?.tick(dt,on);
  for(const q of this.sites){
   const p=q.root.position;
   q.root.visible=on&&Math.hypot(w.x-p.x,w.z-p.z)<115;
   if(q.mark){
     const lab=this.g.camp?.fieldLab,gate=lab?.region?.gate;
     q.mark.visible=this.g.camp?.livingOnline?false:gate?.integrated?!gate.finds[q.id===23?'press':q.id===7?'ledger':'cairn']:!lab?.notes.book.found.includes(q.id!);
   }
  }
  this.cooldown-=dt;
  if(this.cooldown>0&&on)return;
  this.cooldown=.075;
  const tip=t.hint||(Math.hypot(w.x+4,w.z-89)<3?'Jump toward the parapet':Math.hypot(w.x+27,w.z+50)<3?'Jump toward the red stripes':w.x>108&&w.z< -128?'Follow the blue quartz · South to return':'');
  this.bar.hidden=!on||(!tip&&t.stamina>=.999);
  if(this.bar.hidden)return;
  const msg=tip||'Recovering';
  if(this.label.textContent!==msg)this.label.textContent=msg;
  const dive=t.mode==='dive',amount=dive?t.breath:t.stamina;
  this.fill.style.transform='scaleX('+Math.max(0,Math.min(1,amount))+')';
  this.fill.style.background=amount<.22?'#ff916a':dive?'#88e5f6':'#9ee2b9';
 }
 dispose(){
  if(!this.active)return;
  this.active=false;
  this.vault?.dispose();
  this.bar.remove();
  for(const q of this.sites){
   for(const c of q.hit)this.g.col.remove(c);
   q.root.removeFromParent();release(q.root);
   q.root.traverse(m=>{if(m instanceof T.Mesh)m.geometry.dispose();});
  }
  this.sites.length=0;
 }
}
