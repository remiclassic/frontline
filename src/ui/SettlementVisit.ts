import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { setFactions } from '../config';
import { applyDamage } from '../core/Aftermath';
import { canVisit, finishErrand, kingdom, season, specialty } from '../core/Kingdom';
import { regions, saveRealm, seasonalMap, type Realm } from '../core/Realm';
import { MAPS } from '../world/maps';
import { MAP } from '../world/Layout';
import { MAT_WOOD, type Collider } from '../world/Colliders';
import { GeoAcc, release, sharedMat, UNIT } from '../world/Geo';
import { Walker, CampActor } from '../warcamp/Walker';
import './settlementVisit.css';

const traditions=[
  ['Bell day','On bell day every family carves a tiny oak leaf.','oak leaves'],
  ['First thaw','We mark the first thaw with a pot of wintergreen tea.','tea tins'],
  ['The silver vigil','Our smiths ring the midnight watch on silver bells.','silver bells'],
  ['Orchard week','We press the early apples for the village feast.','apple baskets'],
  ['Lamp parade','The foundry children hang pierced lanterns from the eaves.','brass lanterns'],
  ['Pass opening','Every spring we send fir wreaths down the pass.','fir wreaths'],
  ['Tide market','We welcome the returning fleet with salt and mint.','mint bundles'],
  ['The water oath','At the last well we leave a cup for the next traveller.','copper cups'],
  ['Saffron feast','The first saffron loaf is always shared with strangers.','saffron loaves'],
];

type Point={x:number;z:number};
type Street=Point&{yaw:number};
export function offset(base:Street,u:number,v:number) {
  const s=Math.sin(base.yaw),c=Math.cos(base.yaw);
  return {x:base.x+u*c+v*s,z:base.z-u*s+v*c};
}
/** Find a short, walkable, uninterrupted market street near a populated
 * objective. Survey the actual collision world, including this slot's wrecks. */
export function findStreet({col,terrain}:Pick<Game,'col'|'terrain'>):Street|null {
  const sites=MAP.objectives.filter(o=>o.site!=='bridge').sort((a,b)=>{
    const rank=(p:typeof a)=>Math.hypot(p.x,p.z)-(['village','harbour','plaza','court','lodge'].includes(p.site!)?60:0);
    return rank(a)-rank(b);
  });
  for(const site of [...sites,{x:0,z:0}])for(let radius=0;radius<60;radius+=4) {
    const steps=radius?Math.ceil(radius*1.5):1;
    for(let j=0;j<steps;j++) {
      const a=2*Math.PI*j/steps;
      const x=site.x+Math.cos(a)*radius,z=site.z+Math.sin(a)*radius;
      if(Math.abs(x)>132||Math.abs(z)>132)continue;
      const h=terrain.heightAt(x,z);
      if(h<.65||col.resolveCircle({x,z},1,h,2.7,.12))continue;
      direction:for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2,Math.PI/4,-Math.PI/4]) {
        const street={x,z,yaw};
        for(let v=-1;v<=5;v++)for(let u=-7;u<=7;u++) {
          const p=offset(street,u,v),y=terrain.heightAt(p.x,p.z);
          if(Math.abs(y-h)>.3||col.resolveCircle(p,.76,y,2.7,.12))continue direction;
        }
        return street;
      }
    }
  }
  return null;
}
function awning(level:number,colour:number) {
  const a=new GeoAcc(),wood=0x703d26;
  for(const side of [-1,1]) {
    a.box(side*1.35,1.23,-1,.1,2.7,.1,wood);
    a.box(side*1.35,.49,-1,.14,1.15,.14,wood);
    a.prim(UNIT.ico,side*1.35,2.83,-1,.2,.2,.2,0xffba4a);
  }
  a.box(0,.93,-1,2.9,.12,.76,wood);
  a.box(0,2.58,-1,3.2,.14,.12,wood);
  for(let i=-4;i<=4;i++) {
    const dye=i%2?0xf7d6a6:colour;
    a.box(i*.34,2.63,-1,.34,.11,1.67,dye,.14);
    a.box(i*.34,2.42,-.17,.34,.24,.08,dye);
    a.prim(UNIT.ico,i*.29,1.13,-1,.26,.25,.26,i%3?0xeb942c:0x98ad39);
    if(level)a.prim(UNIT.ico,i*.29,1.13,-.77,.26,.25,.26,0xce3625);
  }
  if(level===2)for(const s of [-1,1]) {
    a.box(s*1.35,2.83,-1,.05,1.5,.05,wood);
    a.box(s*1.35+.32,3.31,-1,.6,.44,.05,0xc7312a);
    a.box(s*1.35+.32,3.31,-.96,.18,.18,.04,0xffc347,0,0,Math.PI/4);
  }
  return new THREE.Mesh(a.build(),sharedMat);
}

const names=['Mara · Merchant','Pipkin · Farmer','Rowan · Craftswoman'];
const stops=[0,1,2,0];
export class SettlementVisit {
  static async enter(g:Game,slot:number,r:Realm,i:number) {
    if(g.state!=='menu'||!canVisit(r,i))return;
    const map=seasonalMap(MAPS[regions[i]],{realm:r,target:i});
    g.ui.closeModal();g.leaveCamp();
    g.state='loading';g.ui.busy('Opening the market in '+map.name);
    setFactions([r.faction,r.rival]);
    await g.loadMapStaged(map.id,map);
    const damage=kingdom(r).towns[i].damage;
    applyDamage(damage,g.world.dyn,g.col,g.nav,g.terrain);
    g.dynProps?.sync();
    const street=findStreet(g);
    if(!street) {
      g.returnHome();g.ui.openModal('realm');g.ui.note('The square is blocked. Rebuild this region first.');return;
    }
    g.state='menu';g.ui.screen('none');
    g.visit=new SettlementVisit(g,slot,r,i,street);
  }
  readonly walker:Walker;
  private readonly residents;
  private readonly traders;
  private readonly stalls:THREE.Mesh[]=[];
  private readonly blockers:Collider[]=[];
  private readonly root=document.createElement('section');
  private readonly listeners=new AbortController();
  private readonly talk:HTMLButtonElement;
  private readonly prompt:HTMLElement;
  private readonly line:HTMLElement;
  private elapsed=0;
  private step=0;
  private nearest=-1;
  private dx=0;private dy=0;
  private mx=0;private my=0;
  private jump=false;
  private constructor(private g:Game,private slot:number,private r:Realm,private i:number,private street:Street) {
    this.walker=new Walker(g);
    const town=kingdom(r).towns[i];
    this.step=town.helped?4:0;
    this.residents=([['scout','Quartermaster',0],['support','Innkeeper',-6],['engineer','Smith',6]] as const)
      .map(([cls,role,u],n)=>{
        const actor=new CampActor(g,31+n,cls);
        actor.costume(role);
        const p=offset(street,u,0),back=offset(street,u,-1),y=g.terrain.heightAt(p.x,p.z);
        const stall=awning(town.level,[0x27756d,0xb24a25,0x404b83][n]);
        stall.position.set(p.x,y,p.z);stall.rotation.y=street.yaw;
        g.gr.scene.add(stall);this.stalls.push(stall);
        this.blockers.push(g.col.addBox(back.x,back.z,1.48,.42,street.yaw,y-.25,y+1.23,MAT_WOOD),
          g.col.addCyl(p.x,p.z,.32,y,y+1.7,MAT_WOOD));
        return {actor,...p,y};
      });
    this.traders=(['medic','crewman'] as const).map((cls,n)=>{
      const actor=new CampActor(g,40+n,cls);
      actor.costume(n?'Mechanic':'Herbalist');return actor;
    });
    this.root.id='settlementVisit';
    this.root.innerHTML=`<header><div><b>${MAP.name}</b><small>${season(r)} · ${traditions[i][0]}</small></div>
      <button data-visit="home">Market</button><button data-visit="leave">Back to atlas</button></header>
      <aside><span></span><p role="status"></p></aside>
      <footer>${g.touch?'<div class="visitStick"><i></i></div><button data-visit="view">View</button><button data-visit="jump">Jump</button>':'<small>WASD move · Arrows turn · V view · Esc atlas</small>'}
      <button data-visit="talk">Talk</button></footer>`;
    document.body.append(this.root);
    this.talk=this.root.querySelector('[data-visit=talk]')!;
    this.prompt=this.root.querySelector('aside span')!;
    this.line=this.root.querySelector('aside p')!;
    this.root.onclick=ev=>{
      const button=(ev.target as HTMLElement).closest('button');
      if(!button)return;
      button.blur();
      switch(button.dataset.visit) {
        case 'talk':this.speak();break;
        case 'leave':this.leave();break;
        case 'home':this.arrive();break;
        case 'jump':this.jump=true;break;
        case 'view':this.walker.toggle();break;
      }
    };
    const canvas=document.getElementById('game')!,{signal}=this.listeners;
    canvas.addEventListener('pointerdown',e=>{
      if(e.pointerType==='mouse')g.input.lock();
      else canvas.setPointerCapture(e.pointerId);
    },{signal});
    canvas.addEventListener('pointermove',e=>{
      if(e.pointerType!=='mouse'&&canvas.hasPointerCapture(e.pointerId)){
        this.dx+=e.movementX*g.settings.data.touchSens*1.7;
        this.dy+=e.movementY*g.settings.data.touchSens*1.7;
      }
    },{signal});
    const stick=this.root.querySelector<HTMLElement>('.visitStick');
    if(stick){
      const move=(e:PointerEvent)=>{
        if(!stick.hasPointerCapture(e.pointerId))return;
        const b=stick.getBoundingClientRect(),x=e.clientX-b.left-b.width/2,y=e.clientY-b.top-b.height/2;
        const d=Math.max(32,Math.hypot(x,y));
        this.mx=x/d;this.my=-y/d;
        (stick.firstElementChild as HTMLElement).style.transform=`translate(${this.mx*28}px,${-this.my*28}px)`;
      };
      stick.onpointerdown=e=>{stick.setPointerCapture(e.pointerId);move(e)};
      stick.onpointermove=move;
      stick.onlostpointercapture=()=>{this.mx=this.my=0;stick.firstElementChild!.removeAttribute('style')};
    }
    g.input.exploring=true;
    this.arrive();
  }
  private arrive() {
    const {x,z}=offset(this.street,-1,2.65);
    this.walker.teleport(x,z,this.street.yaw);
    this.tick(0);
  }
  private speak() {
    const n=this.nearest;
    if(n<0)return;
    const [,tradition,parcel]=traditions[this.i];
    let line=[tradition,'I grow the food for our travelling market.','I mend the wheels before the caravan leaves.'][n];
    if(n===stops[this.step]) {
      if(this.step===3) {
        const next=finishErrand(this.r,this.i);
        if(!next||!saveRealm(this.slot,next,this.r)) {
          this.line.textContent='Could not deliver. Check storage or reopen the atlas to review this slot.';return;
        }
        const stock=specialty[this.i],count=kingdom(next).stock[stock]-kingdom(this.r).stock[stock];
        line=`The ${parcel} are here! Thank you. +${count} ${stock} · +${next.stores-this.r.stores} stores. Our workshops can reopen.`;
        this.r=next;
        this.g.audio.award();
      } else line=[tradition+' Could you ask Pipkin for a packing crate?',
        'Take this cedar crate to Rowan. She has the '+parcel+'.',
        'Packed tight and ready to go. Bring the '+parcel+' to Mara.'][this.step];
      this.step++;
    }
    this.residents[n].actor.emote(this.step===4?'cheer':'wave');
    this.line.textContent=names[n].split(' · ')[0]+' — '+line;
    this.g.audio.uiClick();
  }
  key(code:string) {
    if(code==='Escape')this.leave();
    if(code==='KeyE')this.speak();
    if(code==='KeyV')this.walker.toggle();
  }
  tick(dt:number){
    const {g,walker:w}=this,input=g.input;
    this.elapsed+=dt;
    const axis=(a:string,b:string)=>Number(input.down(a))-Number(input.down(b));
    const sens=g.settings.data.sens*.0021;
    w.tick(dt,axis('KeyD','KeyA')+this.mx,axis('KeyW','KeyS')+this.my,
      (input.mouseDX+this.dx)*sens+(input.windowed?0:axis('ArrowRight','ArrowLeft')*dt*2.1),
      (input.mouseDY+this.dy)*sens+(input.windowed?0:axis('ArrowDown','ArrowUp')*dt*1.6),
      input.down('ShiftLeft')||this.my>.9,input.hit('Space')||this.jump);
    this.dx=this.dy=0;this.jump=false;
    let nearest=-1,d=3.35;
    this.residents.forEach((p,i)=>{
      const dx=p.x-w.x,dz=p.z-w.z,dist=Math.hypot(dx,dz);
      if(dist<d&&Math.abs(w.y-p.y)<1.6){d=dist;nearest=i}
      p.actor.tick(dt,p.x,p.z,dist<5?Math.atan2(dx,dz):this.street.yaw+Math.PI,0,p.y);
    });
    // Traders move between the stalls, leaving the aisle and camera free.
    this.traders.forEach((actor,i)=>{
      const a=this.elapsed*.62+i*2.3,u=(i?3.15:-3.15)+1.55*Math.sin(a);
      const p=offset(this.street,u,.83),speed=.961*Math.cos(a);
      actor.tick(dt,p.x,p.z,this.street.yaw-Math.sign(speed)*Math.PI/2,Math.abs(speed));
    });
    this.nearest=nearest;
    this.talk.disabled=nearest<0;
    const label=nearest<0?'Approach a stall':(g.touch?'':input.padActive?'Y · ':'E · ')+names[nearest];
    if(this.talk.textContent!==label)this.talk.textContent=label;
    const target=stops[this.step],p=this.residents[target];
    let task='Market errand complete';
    if(p) {
      const a=Math.atan2(w.x-p.x,w.z-p.z)-w.yaw;
      const arrow=['↑','↖','←','↙','↓','↘','→','↗'][(Math.round(a*4/Math.PI)%8+8)%8];
      task=(this.step?'Delivery '+this.step+'/3':'Optional errand')+' · '+names[target]+' '+arrow+' '+Math.round(Math.hypot(w.x-p.x,w.z-p.z))+' m';
    }
    if(this.prompt.textContent!==task)this.prompt.textContent=task;
  }
  private leave() {
    this.g.leaveCamp();this.g.returnHome();this.g.ui.openModal('realm');
  }
  dispose() {
    this.listeners.abort();
    this.g.input.exploring=false;this.g.input.unlock();
    this.walker.dispose();
    for(const {actor} of this.residents)actor.dispose();
    for(const actor of this.traders)actor.dispose();
    for(const col of this.blockers)this.g.col.remove(col);
    for(const stall of this.stalls){stall.removeFromParent();stall.geometry.dispose();release(stall)}
    this.root.remove();
  }
}
