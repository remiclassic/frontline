import * as T from 'three/webgpu';
import type { Game } from '../Game';
import type { Hearth } from '../core/Hearth';
import type { ClassId } from '../config';
import { CampActor, type Emote } from './CampActor';
import { campProp } from './Residents';
import { commit, withLockerLock } from '../loot/Store';
import { keepReward } from './KeepRewards';
import type { Walker } from './Walker';
import { buildKeep } from './KeepArt';
import { KeepPlan, deckAt, height, levels, location, rooms, type Room, type Use } from './KeepPlan';

type Duty=[string,string,ClassId,Emote,string];
const duties:Duty[]=[
  ['Kitchens','Pip • cook','medic','tinker','Mint goes in last. Look in the pantry for my notes.'],
  ['Scullery','Rue • servant','crewman','carry','I set a place for the clerk every night.'],
  ['Smithy','Coal • smith','engineer','tinker','I can fit a new piece at the forge.'],
  ['Barracks','Ash • sentry','support','sit','We change the watch at the second bell.'],
  ['War council','Rill • officer','leader','point','That road is open. Mark it before we march.'],
  ['War council','Flint • scout','scout','listen','I’ll take the first watch.'],
  ['Commander','Marshal Vale','leader','salute','Take a dispatch from the desk. We need volunteers.'],
  ['Royal library','Briar • scholar','marksman','study','An empty line is still a place on the roll.'],
  ['Prison cells','Kit • clerk','medic','wave','They took the ledger. Please get me out.'],
  ['Questioning','Sable • witness','scout','shrug','A clerk? No one signed in. Don’t touch the satchel.'],
  ['Throne room','Aster • envoy','leader','bow','Will you read the names for those who cannot come?'],
  ['Royal chambers','Tansy • attendant','rifleman','carry','The guests have asked for fresh linen.'],
  ['Guard station','Reed • gaoler','support','salute','The key is in Evidence. Bring the written order.'],
  ['Banquet hall','Hazel • steward','crewman','carry','You can always pull up another chair.'],
  ['Catacombs','Ink shade','scout','taunt','I eat the names left off the list.'],
  ['Royal crypt','Hollow Choir','marksman','taunt','Answer us before the last note dies.']
];
export class GoldenKeep {
  readonly plan=new KeepPlan();
  readonly scene=new T.Scene();
  readonly camera:T.PerspectiveCamera;
  private material=new T.MeshLambertMaterial({vertexColors:true});
  private parts:{mesh:T.Mesh;r:Room;detail:boolean;lock?:string}[]=[];
  private staff=new Map<number,CampActor>();
  private props:T.Mesh[]=[];
  private lamp=new T.PointLight(0xffad63,23,12);
  private accent=new T.PointLight(0x66bcff,25,11);
  private ambient=new T.HemisphereLight(0xffe6da,0x8985bf,1.29);
  private shade=new T.MeshBasicMaterial({vertexColors:true,transparent:true,depthWrite:false});
  private shadows:T.Mesh[]=[];
  private time=0;
  private outside=false;
  private people:Use[]=[];
  private challenge?:{id:string;start:number;step:number};
  get active(){return this.w.keep===this.plan;}
  get interior():GoldenKeep|undefined{return this.active&&!this.outside?this:undefined;}
  get door(){return !this.active&&Math.abs(this.w.x)<2.3&&this.w.z< -30.53&&this.w.z> -33.5&&Math.abs(this.w.y-7.75)<1;}
  constructor(private g:Game,private w:Walker,private hearth:Hearth,private say:(msg:string)=>void,private menu:(id:string)=>void){
    this.camera=g.gr.camera;
    this.scene.background=new T.Color(0x30253f);
    this.scene.add(this.ambient,this.lamp,this.accent);
    const sun=new T.DirectionalLight(0xffeed5,1.24);
    sun.position.set(-4,7,5);this.scene.add(sun);
  }
  // Soft contact at the base of furniture and pillars, one batch per deck.
  private floorShadows(){
    for(const l of levels){
      const pos:number[]=[],rgba:number[]=[];
      for(const b of this.plan.blocks){
        if(b.lock||Math.abs(b.y-b.h/2-height(l))>.12||Math.max(b.w,b.d)>5)continue;
        const point=(t:number,k:number,opacity:number)=>{
          pos.push(b.x+Math.cos(t)*k*(b.w*.64+.38),height(l)+.068,b.z-Math.sin(t)*k*(b.d*.64+.38));
          rgba.push(.022,.008,.031,opacity);
        };
        for(let j=0;j<12;j++){
          point(0,0,.67);point(j*Math.PI/6,1,0);point((j+1)*Math.PI/6,1,0);
        }
      }
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgba,4));
      this.shadows.push(new T.Mesh(geo,this.shade));
    }
  }
  enter(){
    if(!this.parts.length)buildKeep(this.plan,(a,r,detail,lock)=>{
      if(!a.vertexCount)return;
      const mesh=new T.Mesh(a.build(),this.material);
      this.parts.push({mesh,r,detail,lock});
    });
    if(!this.shadows.length)this.floorShadows();
    this.w.keep=this.plan;
    this.w.teleport(0,-34.7,0,7.75);
    this.w.leaveKeep=()=>this.leave();
    this.w.actor.keep=this.plan;
    this.g.audio.door(this.w.x,this.w.y,this.w.z);
    this.tick(0);
    this.say('Inner court · Climb north. Follow the side aisles to go down.');
  }
  leave(){
    if(!this.active)return;
    this.w.leaveKeep=undefined;this.w.keep=undefined;this.w.actor.keep=undefined;
    this.g.gr.scene.add(this.w.actor.root);
    for(const p of this.parts)p.mesh.removeFromParent();
    for(const mesh of this.shadows)mesh.removeFromParent();
    for(const a of this.staff.values())a.root.visible=false;
    this.challenge=undefined;
  }
  dispose(){
    this.leave();
    for(const p of this.parts)p.mesh.geometry.dispose();
    this.material.dispose();
    this.shade.dispose();
    for(const mesh of this.shadows)mesh.geometry.dispose();
    for(const a of this.staff.values())a.dispose();
    for(const p of this.props)p.geometry.dispose();
  }
  get title(){
    const r=location(this.w);
    return (this.w.z> -28?'Private balcony':r.name)+' · '+['B2','B1','Ground','II','III','IV','Summit'][r.level+2];
  }
  nearest(){
    let best:Use|undefined,dist=2.25;
    const here=location(this.w);
    for(const p of [...this.plan.uses,...this.people]){
      if(Math.abs(p.y-this.w.y)>.66||this.plan.open.has(p.action))continue;
      if(p.room!==here&&!['key','vault','trust','seal'].includes(p.action))continue;
      const d=Math.hypot(p.x-this.w.x,p.z-this.w.z);
      if(d<dist){best=p;dist=d;}
    }
    return best;
  }
  get prompt(){
    if(this.door)return 'Enter Golden Crown Keep';
    const p=this.nearest();
    if(this.challenge&&p?.action===this.challenge.id)return this.beat()?'Answer now!':'Wait for the note…';
    return p?.name;
  }
  private beat(){return !!this.challenge&&(this.time-this.challenge.start)%2>=1.07;}
  private has(id:string){return this.hearth.data.keep?.includes(id)??false;}
  private record(id:string,msg:string,crowns=0){
    if(this.has(id)){this.say(msg);return;}
    if(this.hearth.change(d=>{(d.keep??=[]).push(id);d.crowns+=crowns;return true;})){
      this.g.audio.award();this.say(msg+(crowns?' · +'+crowns+' crowns':''));
    }else this.say(this.hearth.warning||'Could not record this discovery.');
  }
  interact(){
    if(this.door){this.enter();return;}
    const p=this.nearest(),w=this.w,a=this.g.audio;
    if(!p){this.say(this.title+' · South doors on Ground lead to camp');return;}
    const id=p.action;
    if(id.startsWith('talk:')){
      const i=Number(id.slice(5));
      this.staff.get(i)?.emote('talk');this.say(duties[i][4]);
      if(duties[i][0]==='Commander')this.menu('board');
      return;
    }
    switch(id){
      case 'exit': case 'escape':
        this.leave();w.teleport(0,id==='escape'?-8:-31.53,Math.PI,id==='escape'?4:7.75);a.door(w.x,w.y,w.z);break;
      case 'map':this.g.worldMap.open();break;
      case 'command':case 'board':case 'hall':case 'armory':case 'market':case 'workshop':case 'tailor':this.menu(id);break;
      case 'rest':w.perform('sit');break;
      case 'fire':this.lamp.intensity=68;a.play('cloth','sfx',.42,.6);this.say('The embers catch again.');break;
      case 'bell':a.storyNote('call');w.perform('signal');break;
      case 'order':this.record(id,'Missing clerk · Check the questioning desk, then Evidence.');break;
      case 'clue':this.record(id,'Sable’s satchel bears the clerk’s initials. Find the gaoler’s order.');break;
      case 'evidence':
        if(this.has('order')&&this.has('clue'))this.record('writ','Forged register found · Cell key recovered');
        else this.say('Check the guard station and questioning desk first.');break;
      case 'key':case 'trust':case 'vault':case 'seal':{
        const need=id==='key'&&!this.has('writ')?'Find the cell key in Evidence':
          id==='trust'&&!Object.entries(this.g.career.data.totals).some(([k,v])=>k.startsWith('rep_')&&v>=3)?'Earn 3 reputation with one faction':
          id==='vault'&&!this.has('choir')?'Silence the Hollow Choir in the crypt':
          id==='seal'&&!this.has('sun')?'Wake the moon before the sun':'';
        if(need){this.say(need);return;}
        this.record(id,'Passage opened');a.door(p.x,p.y,p.z);break;
      }
      case 'rescue':this.record(id,'Kit is safe. The register has its keeper again.',4);break;
      case 'moon':this.record(id,'Moon awakened · Find the sun in the seal chamber');break;
      case 'sun':if(this.has('moon'))this.record(id,'Sun awakened · Turn the eastern disc');else this.say('Moon before sun.');break;
      case 'shade':case 'choir':
        if(this.has(id)){this.say('Only echoes remain.');break;}
        if(id==='choir'&&!this.has('shade')){this.say('Face the Ink Shade at the catacomb altar first.');break;}
        if(this.challenge?.id!==id){
          this.challenge={id,start:this.time,step:0};this.say('Answer on the high note three times.');return;
        }
        if(!this.beat()){this.challenge=undefined;this.say('The echo breaks. Try again.');return;}
        if(++this.challenge.step===3){
          this.challenge=undefined;this.record(id,id==='shade'?'Shade dispersed · Enter the royal crypt':'Choir stilled · Pull the catacomb book',3);
        }else{this.challenge.start=this.time;a.storyNote('chord');}
        break;
      case 'read':w.perform('bow');this.say(p.room.name==='Study'?'A note in the margin · Leave a place for the last traveller.':'Watch ledger · Eight towns answered. In another hand, a ninth entry reads “Graft”.');break;
      case 'recipe':this.record(id,'Broth recipe · Water from the cistern and mint from the conservatory');break;
      case 'water':case 'mint':this.record(id,id==='mint'?'Winter mint gathered':'Kettle filled');break;
      case 'cook':
        if(['recipe','water','mint'].every(k=>this.has(k)))this.record(id,'Winter broth served to the watch',2);
        else this.say('Find the pantry recipe, water and conservatory mint.');break;
      case 'oath':w.perform('salute');a.storyNote('chord');this.record(id,'Roll of honour · You spoke the missing names.',1);break;
      case 'feast':{
        const month=new Date().getMonth(),season=['Winter','Spring','Summer','Autumn'][Math.floor((month+1)%12/3)];
        w.perform('cheer');this.record('feast'+season,season+' feast · The watch raises a cup.',1);break;
      }
      case 'stone':this.record(id,'Sunstone recovered',2);break;
      case 'repair':case 'loot':
        if(p.room.name==='Treasury')this.record('Treasury','Royal cache collected',6);
        else void withLockerLock(()=>commit(profile=>keepReward(profile,id==='repair')))
          .then(result=>{if(result.ok)a.award();this.say(result.message);});
        break;
      default:this.say(p.room.name+' · Supplies counted and sealed for the next watch.');
    }
  }

  tick(dt:number){
    if(!this.active)return;
    const w=this.w,room=location(w),level=room.level,prior=this.time;
    this.time+=dt;
    this.outside=w.y>=height(3)-.08||level===2&&w.z> -28&&w.x>13;
    const target=this.outside?this.g.gr.scene:this.scene;
    for(const [i,mesh] of this.shadows.entries()){
      mesh.visible=levels[i]===level;
      if(mesh.visible&&mesh.parent!==target)target.add(mesh);
    }
    if(w.actor.root.parent!==target)target.add(w.actor.root);
    w.actor.keep=this.plan;
    for(const key of ['key','vault','trust','seal'])if(this.has(key))this.plan.open.add(key);
    for(const p of this.parts){
      const {r,mesh}=p;
      const adjacent=Math.abs(r.level-level)===1&&(!r.i||r.i===1&&Math.abs(w.x)<4);
      const visible=(r.level===level||adjacent)&&
        (!p.detail||r===room||r.i<2||Math.hypot(w.x-r.x,w.z-r.z)<15)&&(!p.lock||!this.plan.open.has(p.lock));
      mesh.visible=visible;
      if(visible&&mesh.parent!==target)target.add(mesh);
    }
    const reduced=this.g.settings.data.reducedMotion;
    const hearth=room.name==='Kitchens'||room.name==='Smithy'||room.name==='Scullery';
    this.ambient.intensity=level===-2?.57:level===-1?.84:1.29;
    this.ambient.color.set(level<0?0x8296eb:0xffe6da);
    this.lamp.position.set(w.x,height(level)+3.16,w.z-1.4);
    const flicker=reduced?0:Math.sin(this.time*12)+.47*Math.sin(this.time*19.3);
    this.lamp.intensity+=((level<0?12:24)+1.47*flicker-this.lamp.intensity)*Math.min(1,dt*3);
    this.accent.position.set(room.x-(hearth?2:0),height(level)+(hearth?1.8:2.63),room.z-(hearth?1.53:room.i===1?3.41:2.57));
    this.accent.color.set(level<0?0x49bcff:hearth||room.name==='Banquet hall'?0xff7025:room.level===2?0x80d6f2:0xffcc8a);
    this.accent.intensity=(hearth?14:level<0?36:17)+flicker*1.6;
    if(Math.floor(prior/6)!==Math.floor(this.time/6)){
      if(level<0)this.g.audio.play('hinge','sfx',.085,.38);
      else if(level>=3)this.g.audio.play('cloth','sfx',.16,.56);
      else if(room.name==='Smithy')this.g.audio.resupply();
      else this.g.audio.play('clack','sfx',.09,.74);
    }
    if(this.challenge){
      const age=this.time-this.challenge.start;
      if(age>10||location(w).level!==-2){this.challenge=undefined;this.say('The echo fades.');}
      else if(this.beat()&&age%2-dt<1.07)this.g.audio.storyNote('ninth');
    }
    this.people.length=0;
    const person=(index:number,r:Room,x:number,y:number,z:number,yaw:number,speed:number,pose:Emote)=>{
      let npc=this.staff.get(index);
      const visible=Math.hypot(w.x-x,w.z-z)<15&&Math.abs(w.y-y)<4;
      if(!visible){if(npc)npc.root.visible=false;return;}
      const duty=duties[index];
      if(!npc){
        npc=new CampActor(this.g,820+index,duty?.[2]??'rifleman');
        npc.keep=this.plan;this.staff.set(index,npc);
        npc.costume(['Camp cook','Innkeeper','Smith','Drill captain','Map reader','Roster keeper','Campaign marshal','Royal archivist',
          'Dispatch clerk','Tailor','Welcoming officer','Royal courier','Quartermaster','Innkeeper'][index]??'Drill captain');
        const job=duty?.[3];
        if(job==='carry'||job==='study'||job==='tinker'){
          const prop=campProp(job==='carry'?'supplies':job);
          npc.hold(prop);this.props.push(prop);
        }
      }
      if(npc.root.parent!==target)target.add(npc.root);
      if(npc.emoteName==='idle'&&pose!=='idle'||npc.emoteName==='carry'&&pose==='idle')npc.emote(pose,false);
      npc.tick(dt,x,z,yaw,speed,y);
      if(duty&&index<14)this.people.push({x,y,z,room:r,name:'Talk to '+duty[1],action:'talk:'+index});
    };
    duties.forEach(([name,,,pose],index)=>{
      const r=rooms.find(q=>q.name===name)!;
      if((index===8&&this.has('rescue'))||(index===14&&this.has('shade'))||(index===15&&this.has('choir'))){
        const a=this.staff.get(index);if(a)a.root.visible=false;return;
      }
      const phase=(this.time+index*7)%32;
      const travel=pose==='carry'||pose==='salute';
      const stride=travel?Math.max(-1,Math.min(1,Math.sin(phase*Math.PI/16)*2)):0;
      const moving=travel&&Math.abs(stride)<1;
      const x=r.x+(travel?stride*2:index===4?-1.67:index===5?1.67:r.i===1?2.14:index===8?-1.8:0);
      person(index,r,x,height(r.level),r.z+(travel?.36:index===14||index===15?-1.33:0),
        moving?(phase<8||phase>24?-1:1)*Math.PI/2:index===4?-1.57:index===5?1.57:pose==='tinker'||pose==='study'?0:Math.PI,
        moving?.8:0,phase>26?'idle':pose);
    });
    // A sentry follows the same flights as the player, returning along the east aisle.
    const route:number[][]=[];
    for(let k=-2;k<4;k++)route.push([0,height(k),-43],[0,height(k+1),-53],[3.4,height(k+1),-53],[3.4,height(k+1),-43]);
    const t=this.time/6%(2*(route.length-1)),forward=t<route.length-1,u=forward?t:2*(route.length-1)-t;
    const n=Math.min(route.length-2,Math.floor(u)),from=route[n],to=route[n+1];
    const [x,ref,z]=from.map((v,j)=>v+(to[j]-v)*(u-n)),y=this.plan.floor(x,z,ref);
    person(30,location({x,y,z}),x,y,z,Math.atan2(from[0]-to[0],from[2]-to[2])+(forward?0:Math.PI),1.2,'idle');
  }
}
