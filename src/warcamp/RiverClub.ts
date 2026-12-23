import {frontierRelease} from '../living/Traits';
import {frontierFeature} from '../living/FrontierFlags';
import {beat,biting,fishingHint,riverWeight} from '../living/Angling';
import {chooseHook,prepareCast,rods,baits,basicTackle,validTackle} from '../core/Tackle';
import {riverSpecies,type RiverCatch} from '../world/RiverSpecies';
import type {RiverSchool} from '../world/RiverLife';
import * as THREE from 'three/webgpu';
import type { Game } from '../Game';
import { Hearth } from '../core/Hearth';
import { gather } from '../core/Economy';
import { GeoAcc, UNIT, release, sharedMat } from '../world/Geo';
import { WATER_Y, riverX } from '../world/Layout';
import { keyName } from '../core/Bindings';
import type { Walker } from './Walker';

/** Elapsed simulation time avoids losing a catch to a backgrounded tab. */
export class FloatTimer {
  state:'ready'|'waiting'|'bite'='ready';
  time=0;
  cast(delay:number){this.time=delay;this.state='waiting';}
  tick(dt:number,window:number){
    if(this.state==='ready')return;
    this.time-=dt;
    if(this.time<=0){
      if(this.state==='waiting'){this.state='bite';this.time=window;}
      else this.state='ready';
    }
  }
  reel(){
    const caught=this.state==='bite';
    this.state='ready';
    return caught;
  }
}

export class RiverClub {
  active=false;
  private readonly seasonal=(import.meta.env.DEV||frontierRelease)&&frontierFeature('angling');
  private get stretch(){
    return this.seasonal&&this.w&&!this.g.camp?.livingOnline?beat(this.bank?.z??-41):undefined;
  }
  private get shared(){
    const gate=this.g.camp?.fieldLab?.region?.gate;
    return this.w&&gate?.sharedFrontier?gate:undefined;
  }
  private landedAt=0;
  private timer=new FloatTimer();
  private group=new THREE.Group();
  private rod?:THREE.Mesh;
  private line?:THREE.Mesh;
  private float?:THREE.Mesh;
  private fish?:THREE.Mesh;
  private jump=0;
  private end=new THREE.Vector3();
  private move=new THREE.Vector3();
  private note='';
  private first=false;
  private bank?:RiverSchool;
  private hooked?:RiverCatch;
  private slot=0;
  private previousView?:{yaw:number;pitch:number};
  private origin=new THREE.Vector3();
  private resultTime=0;
  private flight=0;
  constructor(private g:Game,private w?:Walker,private camp=new Hearth()){}
  field(dt:number,press:boolean){
    const pc=this.g.pc!,p=this.g.match!.player;
    const pos=p.pos,life=this.g.world.updateRiver;
    if(!life || p.state!=='alive'||p.vehicle||p.swimming||!pc.onGround||p.climbing||p.dragging||
       pc.build.open||pc.using||p.speed>1||pc.ads>.1||this.g.input.buttons[0]||
       (this.active && pos.distanceTo(this.origin)>1)){
      this.stop();return;
    }
    const inp=this.g.input;
    const key=inp.touchMode?'E':inp.padActive?'Y':keyName(this.g.settings.data.binds.KeyE||'KeyE');
    if(!this.active){
      if(pc.prompt && !pc.prompt.startsWith('[B]'))return;
      let score=Infinity;
      this.bank=undefined;
      for(const spot of life.spots){
        const x=spot.x-pos.x,z=spot.z-pos.z,d=Math.hypot(x,z);
        if(d<3||d>16||!spot.fish.length||pos.y>WATER_Y+6)continue;
        const aim=-(x*Math.sin(pc.yaw)+z*Math.cos(pc.yaw))/d;
        if(aim<.68||d+12*(1-aim)>=score)continue;
        score=d+12*(1-aim);this.bank=spot;
      }
      if(!this.bank)return;
      pc.prompt='['+key+'] Cast for fish';
      if(!press)return;
      this.origin.copy(pos);
      this.setRod();
    }
    if(press&&!this.resultTime)this.act();
    const note=this.tick(dt);
    if(this.timer.state==='ready'){
      if(!this.resultTime)this.resultTime=2.6;
      this.resultTime=Math.max(0,this.resultTime-dt);
      pc.prompt=note;
      if(!this.resultTime)this.stop();
    }else pc.prompt='['+key+'] '+(this.timer.state==='bite'?'A bite! Reel now':this.note);
  }

  /** Find uncovered water on the line of sight, including shallow reaches between schools. */
  shoreTarget(){
    const w=this.w;
    if(!w||w.ride||this.active||w.intro||w.actor.soldier.swimming||w.actor.soldier.airborne||
        w.y<WATER_Y-.8||Math.abs(w.x-riverX(w.z))>19)return;
    const dx=-Math.sin(w.yaw),dz=-Math.cos(w.yaw);
    let best=Infinity,target:{x:number;z:number}|undefined;
    for(let d=4;d<=16;d+=.5){
      const x=w.x+dx*d,z=w.z+dz*d,offset=Math.abs(x-riverX(z));
      if(offset>6.5)continue;
      const bed=this.g.terrain.heightAt(x,z);
      if(bed>WATER_Y-.12||this.g.col.groundTop(x,z,Math.max(w.y,WATER_Y))>WATER_Y-.12)continue;
      const score=offset+Math.abs(d-9)*.45;
      if(score<best){best=score;target={x,z};}
    }
    return target;
  }

  castHere(){
    const w=this.w,target=this.shoreTarget();
    if(!w||!target)return false;
    let nearest:RiverSchool|undefined,range=9;
    for(const spot of this.g.world.updateRiver?.spots??[]){
      const distance=Math.hypot(spot.x-target.x,spot.z-target.z);
      if(spot.fish.length&&distance<range){range=distance;nearest=spot;}
    }
    this.bank={...target,fish:nearest?.fish??[]};
    this.landedAt=this.shared?.riverRest??0;
    this.previousView={yaw:w.yaw,pitch:w.pitch};
    this.first=w.first;
    w.cancelActions();
    w.poseFirst(false);
    w.pitch=-Math.atan2(w.y+1.62-WATER_Y,Math.hypot(w.x-target.x,w.z-target.z));
    this.origin.set(w.x,w.y,w.z);
    this.setRod();
    this.note=this.stretch===undefined?'Choose your rod and bait, then cast':fishingHint(this.g.camp?.alpine.hour??12,this.g.wx==='rain',target.z);
    return true;
  }

  private setRod(){
    const pos=this.origin;
    this.camp.reload();
    this.active=true;
    this.setup();
    const angle=Math.atan2(pos.x-this.bank!.x,pos.z-this.bank!.z);
    this.rod!.rotation.order='YXZ';
    this.rod!.rotation.y=angle;
    this.rod!.position.set(.43,1.02,-.66).applyQuaternion(this.rod!.quaternion).add(pos);
  }
  cycleGear(kind:'rod'|'bait'){
    if(!this.active)return;
    const saved=this.camp.change(d=>{
      const t=d.tackle??=basicTackle();
      if(!validTackle(t))return false;
      const available=kind==='rod'?t.owned:t.portions.map((_,i)=>i).filter(i=>!i||t.portions[i]>0);
      if(available.length<2)return false;
      t[kind]=available[(available.indexOf(t[kind])+1)%available.length];
      return true;
    });
    if(saved)this.g.audio.uiClick();
    if(saved&&kind==='rod'&&this.timer.state==='ready')this.updateRod();
  }
  showGear(bar:HTMLElement,rodKey:string,baitKey:string){
    const t=this.camp.data.tackle??basicTackle();
    const label=(kind:string,name:string,key:string,enabled:boolean)=>{
      const button=bar.querySelector<HTMLButtonElement>('[data-camp='+kind+']')!;
      const span=button.querySelector('span')!;
      const value=name+(enabled&&key?' · '+key:'');
      if(span.textContent!==value)span.textContent=value;
      if(button.disabled===enabled)button.disabled=!enabled;
    };
    label('rod',rods[t.rod].name,rodKey,t.owned.length>1);
    label('bait',baits[t.bait].name+(t.bait?' ×'+t.portions[t.bait]:''),baitKey,t.portions.some(n=>n>0));
  }
  get action(){return this.timer.state==='ready'?'Cast':'Reel'}
  start(){
    if(!this.w||!this.camp.data.levels.workshop||this.active)return;
    this.active=true;
    this.first=this.w.first;
    this.w.poseFirst(false);
    // Anchor on the deck, not the riverbed several metres underneath.
    this.w.teleport(114.2,-41.02,0,2.15);
    this.w.pitch=-.45;
    this.setup();
  }
  private setup(){
    const a=new GeoAcc();
    a.prim(UNIT.ico,0,.13,0,.237,.33,.237,0xff441f);
    a.prim(UNIT.cyl,0,.165,0,.24,.073,.24,0xfff6cb);
    a.prim(UNIT.cyl,0,.34,0,.037,.19,.037,0xffd983);
    this.float=new THREE.Mesh(a.build(),sharedMat);
    this.float.visible=false;
    this.rod=new THREE.Mesh(this.rodGeometry(),sharedMat);
    this.rod.position.set(114.79,3.264,-42.08);
    const line=new GeoAcc().prim(UNIT.cyl,0,0,0,.016,1,.016,0xffe1ac);
    this.line=new THREE.Mesh(line.build(),sharedMat);
    this.line.visible=false;
    this.group.add(this.float,this.rod,this.line);
    this.g.gr.scene.add(this.group);
    this.note='East Bridge · Cast and wait for a bite';
  }
  private rodIndex=0;
  private updateRod(){
    if(this.rod&&this.rodIndex!==(this.camp.data.tackle?.rod??0)){
      this.rod.geometry.dispose();
      this.rod.geometry=this.rodGeometry();
    }
  }
  private rodGeometry(){
    this.rodIndex=this.camp.data.tackle?.rod??0;
    // A rail-mounted bamboo rod keeps the caster's paws free to work
    // the reel. The brass ferrules follow a gently curved blank.
    const cane=new GeoAcc(),tip=(t:number)=>new THREE.Vector3(.334*t,1.13*t-.47*t*t,-2.8*t);
    for(let j=0;j<12;j++){
      const p=tip((j-1)/11),q=tip(j/11),mid=p.clone().lerp(q,.5),delta=q.clone().sub(p);
      const angle=Math.atan2(delta.y,Math.hypot(delta.x,delta.z)),yaw=Math.atan2(-delta.x,-delta.z);
      const r=j===0?.074:.054-j*.0028;
      cane.prim(UNIT.cyl,mid.x,mid.y,mid.z,r,delta.length()+.01,r,j===0?0x653221:rods[this.rodIndex].color,angle-Math.PI/2,yaw);
      if(j%3===0||j===11)cane.prim(UNIT.cyl,q.x,q.y,q.z,r*1.24,.034,r*1.24,0xedc669,angle-Math.PI/2,yaw);
    }
    cane.prim(UNIT.cyl,.021,.012,-.12,.143,.12,.143,0x45332c,0,0,Math.PI/2);
    cane.prim(UNIT.cyl,.101,.012,-.12,.152,.019,.152,0xe7a94b,0,0,Math.PI/2);
    return cane.build();
  }
  private hook(){
    const gear=prepareCast(this.camp);
    if(!gear)return false;
    const choice=chooseHook(gear,this.bank?.fish.length?this.bank.fish:undefined,Math.random,
      this.stretch===undefined?undefined:s=>riverWeight(s,this.g.camp?.alpine.hour??12,this.g.wx==='rain',this.bank?.z??-41));
    this.slot=choice.slot;
    this.hooked=choice.fish;
    this.drawCatch(this.hooked);
    return gear;
  }
  private drawCatch({species,cm}:RiverCatch){
    if(this.fish){
      this.group.remove(this.fish);
      this.fish.geometry.dispose();
    }
    const trout=new GeoAcc();
    trout.prim(UNIT.ico,0,0,0,.65,.226,.15,species.back);
    trout.prim(UNIT.ico,-.03,-.042,0,.554,.173,.163,species.flank);
    for(const side of [-1,1]){
      trout.prim(UNIT.ico,-.206,.019,side*.061,.046,.05,.029,0x1d211f);
      trout.prim(UNIT.ico,.287,.053*side,0,.228,.091,.085,species.fin,0,0,side*.626);
    }
    this.fish=new THREE.Mesh(trout.build(),sharedMat);
    const length=cm/65;
    this.fish.scale.set(length,length**.72,length**.72);
    this.fish.visible=false;
    this.group.add(this.fish);
  }
  act(){
    if(!this.active)return;
    const shared=this.shared;
    if(shared){
      if(!this.bank||this.origin.x<106||this.origin.x>110.5||this.origin.z< -57||this.origin.z> -47){
        this.note='Shared fishing · Stand on the west bank north of East Bridge';return;
      }
      if(shared.riverRest>Date.now()){this.note='The shoal is resting · Try again later';return;}
      if(shared.riverLine==='waiting'){this.note='Wait for the bite';return;}
      if(shared.riverLine==='ready'){
        shared.issueTrail('cast');this.flight=this.g.settings.data.reducedMotion?0:1;this.w?.emote('point');
        this.note='Kingfisher bend · Watch the float';
      }else shared.issueTrail('reel');
      return;
    }
    if(this.timer.state==='ready'){
      this.updateRod();
      const spot=this.stretch,remaining=spot===undefined?0:(this.camp.data.riverRest?.[spot]??0)-Date.now();
      if(remaining>0){this.note='Let this reach rest · '+Math.ceil(remaining/1000)+' s · Try another bend';return;}
      const gear=this.hook();
      if(!gear){this.note=this.camp.warning||'Check your fishing gear';return;}
      this.flight=this.bank&&!this.g.settings.data.reducedMotion?1:0;
      this.jump=0;
      this.w?.emote('point');
      const lively=spot!==undefined&&(biting(this.g.camp?.alpine.hour??12)||this.g.wx==='rain');
      this.timer.cast(1.6+Math.random()*(lively?2:3.8));
      this.note='Watch the float · '+rods[gear.rod].name+' · '+baits[gear.bait].name;
    }else if(this.timer.reel()){
      const tier=this.camp.data.levels.workshop;
      this.w?.emote('cheer');
      if(this.camp.catchFish(this.bank?'bank':'club',this.hooked,this.stretch)){
        if(this.bank?.fish.length)this.bank.fish.splice(this.slot,1)[0].mesh.visible=false;
        this.jump=1;
        const bobber=this.float!.position;
        this.g.actionEffects?.reward(bobber.x,bobber.y+.12,bobber.z,0xacf1df,1.25,this.g.settings.data.reducedMotion);
        const catchLoot=gather('fish','river');
        const {species,cm}=this.hooked!;
        this.note=species.name+' · '+cm+' cm · '+species.rarity+' · '+this.camp.data.catches+' caught'+
          (tier?' · +'+tier+(tier===1?' crown':' crowns'):'')+' · '+catchLoot;
        this.g.audio.kingdom();
      }else this.note=this.camp.warning||'Catch released';
    }else this.note='Too soon · Cast again';
  }
  tick(dt:number){
    if(this.timer.state==='ready')this.updateRod();
    const f=this.float!,was=this.timer.state;
    const shared=this.shared;
    if(shared){
      this.timer.state=shared.riverLine;this.timer.time+=dt;
    }else this.timer.tick(dt,this.g.settings.data.reducedMotion?4:this.camp.data.levels.workshop>1?2.2:1.35);
    const bite=this.timer.state==='bite';
    if(was!==this.timer.state){
      this.note=bite?'A bite! Reel now':'It got away · Cast again';
      if(bite){
        this.g.audio.uiClick();
        this.g.effects?.accent('ring',f.position.x,f.position.y+.045,f.position.z,.78,0xc6fff0,0,1,0);
      }
    }
    if(shared&&shared.riverRest>this.landedAt){
      this.landedAt=shared.riverRest;
      const fish=shared.lastFish,species=riverSpecies.find(s=>s.name===fish?.name);
      if(fish&&species){
        if(fish.angler===shared.huntId){
          this.drawCatch({species,cm:fish.cm});this.jump=1;this.w?.emote('cheer');this.g.audio.kingdom();
        }
        this.note='Expedition catch · '+species.name+' · '+fish.cm+' cm · Practice';
      }
    }
    f.visible=this.timer.state!=='ready';
    const sway=this.g.settings.data.reducedMotion?0:Math.sin(this.timer.time*(bite?20:3));
    f.position.set((this.bank?.x??114.5)+sway*.06,(this.bank?WATER_Y:0)+(bite?-.11:.01)+sway*.04,this.bank?.z??-51.65);
    if(this.seasonal&&this.bank&&!this.g.settings.data.reducedMotion){
      const pull=this.jump>0?.81*(1-this.jump):bite?.045*Math.sin(this.timer.time*12):0;
      f.position.x+=(this.origin.x-f.position.x)*pull;
      f.position.z+=(this.origin.z-f.position.z)*pull;
    }
    f.rotation.z=sway*(bite?.45:.16);
    const rod=this.rod!,line=this.line!,fish=this.fish!;
    this.jump=Math.max(0,this.jump-dt*1.36);
    if(fish)fish.visible=this.jump>0&&!this.g.settings.data.reducedMotion;
    if(fish?.visible){
      const t=1-this.jump;
      if(this.bank){
        fish.position.copy(f.position).lerp(rod.position,t*.81);
        fish.position.y+=7*t*(1-t);
      }else fish.position.set(114.5-.8*t,6.4*t*(1-t),-51.65+t*2.2);
      fish.rotation.set(.17*Math.sin(t*19),rod.rotation.y+.46*Math.sin(t*13),1.4*t-.67,'YXZ');
    }
    this.flight=Math.max(0,this.flight-dt*2);
    rod.rotation.x=bite?sway*.05-.08:this.jump*.23+this.flight*.49;
    if(this.flight>0){
      const tip=this.end.set(.334,.66,-2.8).applyQuaternion(rod.quaternion).add(rod.position);
      f.position.lerp(tip,this.flight);
      f.position.y+=3*this.flight*(1-this.flight);
    }
    line.visible=f.visible||!!fish?.visible;
    if(line.visible){
      const tip=this.end.set(.334,.66,-2.8).applyQuaternion(rod.quaternion).add(rod.position);
      const target=this.move.copy(fish.visible?fish.position:f.position);
      target.y+=fish.visible?0:.409;
      line.position.copy(tip).lerp(target,.5);
      line.scale.y=tip.distanceTo(target);
      line.lookAt(target);
      line.rotateX(Math.PI/2);
    }
    if(this.bank)return this.note;
    const camera=this.g.gr.camera;
    camera.position.set(115.25,5.17,-39.02);
    camera.lookAt(114.4,1.82,-44.3);
    return this.note;
  }
  stop(){
    if(!this.active)return;
    this.active=false;
    this.timer.reel();
    if(this.w){
      this.w.poseFirst(this.first);
      this.w.pitch=this.previousView?.pitch??-.125;
      if(this.previousView)this.w.yaw=this.previousView.yaw;
      this.previousView=undefined;
      this.w.emote('idle');
    }
    this.bank=undefined;
    this.hooked=undefined;
    this.resultTime=0;
    this.group.removeFromParent();
    for(const m of [this.float,this.line,this.rod,this.fish])m?.geometry.dispose();
    release(this.group);this.group.clear();
    this.float=this.line=this.rod=this.fish=undefined;
    this.jump=0;
  }
}
