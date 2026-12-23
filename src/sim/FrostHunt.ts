import type {Match} from './Match';
import type {Soldier} from './Soldier';
import type {Frostfall} from './Frostfall';
import {veiled} from './Powers';

export type NightDistrict='outer'|'hollow'|'mile';
type Pos={x:number;y:number;z:number};
type Stage='warning'|'pursuit'|'search';
type Result='evaded'|'survived'|'shelter'|'dawn'|'lost';
export type NightPatrol={district:NightDistrict;name:string;members:readonly Soldier[]};
export type NightAmbush=NightPatrol&Pos&{stage:Stage;until:number;warning:string};
type Patrol=NightPatrol&{route:readonly [number,number][];leg:number;turn:number};
type Encounter=NightAmbush&{index:number;trail:Pos;contact:number;limit:number};
export type FrostHuntSave={
  survived:NightDistrict[];delay:number;cooldowns:number[];
  routes:{leg:number;turn:number}[];
  active?:{index:number;members:number[];stage:Stage;left:number;trail:Pos;contact:number;limit:number};
};

const districts:NightDistrict[]=['outer','hollow','mile'];
const warnings={
  outer:'Glass crunching · Crouch and keep quiet',
  hollow:'Two whistles · Leave the crossing',
  mile:'Brokers calling · Get off the avenue',
};
const point=({x,y,z}:Pos)=>({x,y,z});
const district=(p:Pos):NightDistrict=>p.x< -184?'mile':p.z< -100?'hollow':'outer';
const valid=(n:number,max:number)=>Number.isFinite(n)&&n>=0&&n<=max;
const until=(t:number,max:number)=>valid(t,max+.001)?t:0;
const block=(x:number)=>Math.abs(x-Math.round(x/50)*50);
const street=(p:Pos)=>p.y>6.8&&p.y<9.4;

/** A route belongs to a group, not an individual. Members still use the
 * regular nav mesh, visibility checks, attack wind-ups and respawn rules.
 * Nothing in this director spawns a soldier or writes a soldier position. */
export class FrostHunt{
  readonly packs:readonly Patrol[];
  readonly survived:NightDistrict[]=[];
  last?:{district:NightDistrict;reason:Result;at:number};
  private current?:Encounter;
  private readonly patrolOf=new Map<Soldier,Patrol>();
  private cooldowns=[0,0,0];
  private next=4;
  private poll=0;
  private running=false;
  get active():NightAmbush|undefined{return this.current;}
  get enabled(){return this.running;}
  set enabled(value:boolean){
    if(this.running===value)return;
    this.running=value;
    if(!value&&this.current)this.end('dawn');
    this.next=Math.max(this.next,this.m.time+3);
    for(const s of this.patrolOf.keys())this.redirect(s);
  }

  constructor(private m:Match,private field:Frostfall,hollow:Soldier[],gangs:Soldier[][],west:Soldier[],save?:FrostHuntSave){
    const build=(district:NightDistrict,name:string,members:Soldier[],route:Patrol['route']):Patrol=>
      ({district,name,members,route,leg:0,turn:35});
    this.packs=[
      build('outer','West gutter pack',[hollow[2],hollow[4],hollow[0],hollow[8]],
        [[-50,50],[-50,83],[-100,82],[-100,0],[-100,-50],[-50,-50],[-50,0]]),
      build('outer','East gutter pack',[hollow[3],hollow[5],hollow[1],hollow[9]],
        [[50,50],[50,86],[100,86],[100,0],[100,-50],[50,-50],[50,0]]),
      build('hollow','Cinder Row',[...gangs[0]],
        [[-50,-150],[-50,-200],[-50,-250],[-100,-250],[-100,-200],[-100,-150],[-100,-100],[-50,-100]]),
      build('hollow','Tin Masks',[...gangs[1]],
        [[50,-150],[50,-100],[100,-100],[100,-150],[100,-200],[100,-250],[50,-250],[50,-200]]),
      build('mile','Frost Brokers',west.slice(0,2),
        [[-244,50],[-244,0],[-244,-50],[-244,-100],[-200,-100],[-200,-50],[-200,0],[-200,50],[-200,100],[-244,100]]),
    ];
    for(const q of this.packs)for(const s of q.members)this.patrolOf.set(s,q);
    this.running=field.order.night??m.battle.time==='night';
    if(save)this.restore(save);
  }

  private redirect(s:Soldier,forget=false){
    const b=s.ai;
    if(!b)return;
    if(forget&&b.target===this.m.player){b.target=null;b.seen=false;s.windup=0;}
    b.idleT=b.thinkT=b.repathT=0;
  }
  private eligible(s:Soldier){
    const {player:p}=this.m;
    return s.state==='alive'&&!this.field.safe(s.pos)&&!this.field.city.sparedBy(s)&&!veiled(this.m,p,s.dist2(p));
  }
  private get loud(){
    const p=this.m.player;
    return this.m.time-p.lastShotT<2.5||p.sprinting;
  }
  /** The hush of the vigil and slow, quiet movement let a traveller slip
   * past a pack. The market crews watch street crossings, while the Brokers
   * call to each other along the two exposed north/south shopping streets. */
  private exposed(zone:NightDistrict){
    const p=this.m.player,v=p.pos;
    if(!street(v)||district(v)!==zone)return false;
    if(zone==='mile')return Math.min(Math.abs(v.x+244),Math.abs(v.x+200))<8;
    if(zone==='hollow')return block(v.x)<14&&block(v.z)<14;
    return (this.loud||!p.crouch&&this.field.city.hearing>.5)&&Math.min(block(v.x),block(v.z))<11;
  }
  private begin(){
    const m=this.m,p=m.player,zone=district(p.pos);
    if(this.cooldowns[districts.indexOf(zone)]>m.time||!this.exposed(zone))return;
    const range=zone==='mile'?133:zone==='hollow'?103:this.loud?115:100;
    let chosen=-1,nearest=Infinity,members:Soldier[]=[];
    for(const [i,q] of this.packs.entries()){
      if(q.district!==zone)continue;
      const live=q.members.filter(s=>this.eligible(s)&&street(s.pos)&&s.dist2(p)<=range**2);
      if(live.length<2)continue;
      live.sort((a,b)=>a.dist2(p)-b.dist2(p));
      const d=live[0].dist2(p);
      if(zone==='outer'&&!this.loud&&d>65**2)continue;
      if(d<nearest){chosen=i;nearest=d;members=live;}
    }
    if(chosen<0)return;
    const q=this.packs[chosen],warning=warnings[zone],until=m.time+(zone==='outer'?4:5);
    this.current={...point(members[0].pos),name:q.name,district:zone,members,stage:'warning',warning,
      index:chosen,until,limit:until+31,contact:m.time,trail:point(p.pos)};
    for(const s of members){
      this.redirect(s,true);
      if(!s.zombie){s.gesture='signal';s.gestureUntil=until;}
    }
  }

  private end(reason:Result){
    const q=this.current!,t=this.m.time;
    if(reason==='survived'&&!this.survived.includes(q.district))this.survived.push(q.district);
    this.last={district:q.district,reason,at:t};
    this.cooldowns[districts.indexOf(q.district)]=t+72;
    this.next=t+24;
    this.current=undefined;
    for(const s of q.members){
      if(s.gesture==='signal')s.gestureUntil=t;
      this.redirect(s,true);
    }
  }

  private stage(a:Encounter,stage:Stage,seconds:number){
    a.stage=stage;
    a.until=Math.min(a.limit,this.m.time+seconds);
    for(const s of a.members)this.redirect(s,stage==='search');
  }
  tick(){
    if(!this.running)return;
    const {player:p,time:t}=this.m,a=this.current;
    const safe=this.field.safe(p.pos);
    if(a&&(p.state!=='alive'||safe)){
      this.end(p.state==='alive'?'shelter':'lost');
      return;
    }
    if(t<this.poll)return;
    this.poll=t+.2;
    // Even distant packs advance as groups. A blocked or eliminated lead
    // cannot pin the rest to a corner indefinitely.
    for(const q of this.packs){
      const [x,z]=q.route[q.leg];
      if(t>=q.turn||q.members.some(s=>s.state==='alive'&&(s.pos.x-x)**2+(s.pos.z-z)**2<4**2)){
        q.leg=(q.leg+1)%q.route.length;q.turn=t+35;
      }
    }
    if(!a){
      if(!safe&&p.state==='alive'&&t>=this.next)this.begin();
      return;
    }
    let closest:Soldier|undefined,best=Infinity,seen=false;
    const exposed=this.exposed(a.district);
    for(const s of a.members){
      if(!this.eligible(s))continue;
      const d=s.dist2(p);
      if(d<best){closest=s;best=d;}
      if(s.ai?.target===p&&(s.ai.seen||s.zombie&&t-s.ai.lastSeenT<.6))seen=true;
    }
    if(!closest||t>=a.limit){
      this.end(a.stage==='warning'?'evaded':'survived');return;
    }
    a.x=closest.pos.x;a.y=closest.pos.y;a.z=closest.pos.z;
    if(a.stage==='warning'){
      if(t<a.until)return;
      if(!exposed){this.end('evaded');return;}
      a.trail=point(p.pos);a.contact=t;
      this.stage(a,'pursuit',21);
      return;
    }
    // Once the player breaks contact only the last sighting/noise is
    // shared. Search eventually expires even under repeated sightings.
    const heard=street(p.pos)&&this.loud&&best<(p.sprinting?39:78)**2;
    if(seen||heard||exposed&&best<58**2){
      a.contact=t;a.trail=point(p.pos);
      if(a.stage==='search')this.stage(a,'pursuit',12);
    }
    if(a.stage==='pursuit'&&(t-a.contact>5||t>=a.until))this.stage(a,'search',8);
    else if(a.stage==='search'&&t>=a.until)this.end('survived');
  }

  /** During the tell, participants pause to listen or signal. Do not
   * freeze a climbing actor or interrupt an unrelated encounter. */
  listening(s:Soldier){
    const a=this.current;
    if(a?.stage!=='warning'||!a.members.includes(s)||s.airborne||s.climbing||s.ai?.vault||
      s.ai?.target&&s.ai.target!==this.m.player)return false;
    s.yaw=Math.atan2(s.pos.x-a.trail.x,s.pos.z-a.trail.z);
    return true;
  }
  roaming(s:Soldier){return this.running&&this.patrolOf.has(s);}
  pursuing(s:Soldier){return this.current?.stage==='pursuit'&&this.current.members.includes(s);}
  destination(s:Soldier){
    if(!this.running)return;
    const q=this.patrolOf.get(s);
    if(!q)return;
    const a=this.current,i=a?.members.indexOf(s)??-1;
    if(a&&i>=0&&this.eligible(s)){
      const {x,z}=a.trail,side=i%2?1:-1;
      if(a.stage==='search')return {x:x+side*6,z:z+(i<2?5:-5)};
      if(a.district==='hollow')return i===0?{x,z}:{x:x+side*11,z};
      if(a.district==='mile')return {x,z:z+side*9};
      return {x:x+side*.95,z};
    }
    const [x,z]=q.route[q.leg],i2=q.members.indexOf(s);
    return {x:x+(i2%2?1:-1)*1.3,z:z+(i2<2?0:2.1)};
  }

  snapshot():FrostHuntSave{
    const t=this.m.time,a=this.current,left=(n:number)=>Math.max(0,n-t);
    return {survived:[...this.survived],delay:left(this.next),cooldowns:this.cooldowns.map(left),
      routes:this.packs.map(q=>({leg:q.leg,turn:left(q.turn)})),
      active:a&&{index:a.index,members:a.members.map(s=>this.packs[a.index].members.indexOf(s)),
        stage:a.stage,left:left(a.until),limit:left(a.limit),contact:Math.max(0,t-a.contact),trail:point(a.trail)}};
  }
  private restore(save:FrostHuntSave){
    if(Array.isArray(save.survived))for(const id of districts)if(save.survived.includes(id))this.survived.push(id);
    this.next=until(save.delay,24);
    this.cooldowns=districts.map((_,i)=>until(save.cooldowns?.[i],72));
    for(const [i,q] of this.packs.entries()){
      const r=save.routes?.[i];
      if(r&&Number.isInteger(r.leg)&&valid(r.leg,q.route.length-1)){q.leg=r.leg;q.turn=until(r.turn,35);}
    }
    const a=save.active;
    if(!this.running||!a||!Number.isInteger(a.index))return;
    const q=this.packs[a.index],v=a.trail;
    if(!q||!v||![v.x,v.y,v.z].every(Number.isFinite)||Math.max(Math.abs(v.x),Math.abs(v.z))>300||
      !valid(v.y,60)||!['warning','pursuit','search'].includes(a.stage)||
      !valid(a.left,21.01)||!valid(a.limit,36.01)||!valid(a.contact,36.01)||
      !Array.isArray(a.members)||a.members.length<2||a.members.length>q.members.length||
      new Set(a.members).size!==a.members.length||!a.members.every(i=>Number.isInteger(i)&&!!q.members[i]))return;
    this.current={...point(v),name:q.name,district:q.district,index:a.index,members:a.members.map(i=>q.members[i]),
      stage:a.stage,warning:warnings[q.district],until:a.left,limit:a.limit,contact:-a.contact,trail:point(v)};
  }
}
