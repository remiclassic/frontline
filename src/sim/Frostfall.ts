import { DEFAULT_BATTLE, type BattleConfig, type ClassId } from '../config';
import { frostEntries, frostExits, frostHaven, frostRefuge, frostUndercroft } from '../world/Frostfall';
import { MAP_HALF } from '../world/Layout';
import type { Match } from './Match';
import type { ModeRules } from './Modes';
import type { Soldier, ZombieKind } from './Soldier';
import { districtName, hollowSide } from './FrostRoute';
import { infected } from './ZombieSurvival';
import { veiled } from './Powers';
import { FrostPack, type FrostPackState } from './FrostPack';
import { FrostCity, frostNeighbours, type FrostPolitics, type FrostCitySave } from './FrostCity';
import { FrostHunt, type FrostHuntSave } from './FrostHunt';
import { FrostEscort, type FrostEscortSave } from './FrostEscort';
import type { FrostRescue } from './FrostRescue';

type Point={x:number;z:number};
type Placement=Point & {y:number;yaw:number};
type Resident=Placement & {hp:number;wait:number;leg:number;dormant?:boolean;watching?:boolean};
export interface FrostSnapshot {
  escort?:FrostEscortSave;
  hunt?:FrostHuntSave;
  actors:Resident[];
  pack:FrostPackState;
  city?:FrostCitySave;
  alarm?:Point & {remaining:number};
  supplies?:{
    slots:{id:string;ammo:number;reserve:number}[];
    grenades:number;smokes:number;medSupply:number;bandages:number;
  };
}
export interface FrostOrder {
  rescue?:FrostRescue;
  recruited?:boolean;
  night?:boolean;
  entry:Point & {y?:number;yaw?:number};
  squad?:boolean;
  resume?:FrostSnapshot;
  city?:FrostPolitics;
  run?:number;
  dynamicWeather?:boolean;
}
export function frostBattle():BattleConfig {
  return {...DEFAULT_BATTLE,map:'frostfall',mode:'tdm',layer:'standard',time:'morning',weather:'overcast',
    teamSize:20,squadSize:4,vehicles:false,events:false,wildlife:false,switching:'off'};
}

// Routes run down the street grid. Local searches, pursuit and return trips
// still go through AISystem's nav grid, stair graph and doorway reservations.
type Route=[number,number][];
const patrols:Route[]=[
  [[-8,112],[-27,100],[-50,100],[-50,61],[-50,100]],
  [[8,112],[27,100],[50,100],[50,61],[50,100]],
  [[-51,53],[-52,5],[-97,0],[-99,51]],
  [[50,51],[95,50],[102,0],[51,0]],
];
const raids:Route[]=[
  [[-100,0],[-50,2],[-50,50],[-100,51]],
  [[100,1],[99,52],[51,51],[50,0]],
  [[-50,-98],[-48,-53],[-99,-50],[-101,-97]],
  [[98,-100],[100,-52],[52,-49],[52,-99]],
];
const nests:Route[]=[
  [[-116,-50],[-101,-49],[-101,-92]],
  [[99,-32],[102,5],[100,-76]],
  [[-46,16],[-51,-28],[-51,47]],
  [[49,-13],[51,28],[50,-41]],
  [[-142,51],[-103,50],[-149,4]],
  [[139,48],[105,51],[149,-4]],
  [[0,-40],[0,19],[0,-62]],
  [[0,5],[0,-38],[0,53]],
  [[-104,-77],[-103,-42],[-64,-51]],
  [[51,-82],[48,-44],[115,-51]],
];
const walkers:ZombieKind[]=['runner','husk','husk','runner','husk','husk','brute','husk','brute','runner'];
// A single sleeper beyond each loud pickup wakes on the first call. These
// live in the regular pool so cancelling and calling again never farms a spawn.
const sentries:Route[]=[[[100,135],[136,103]], [[-100,-139],[-149,-104]]];
const guards=['Lark','Finch','Rowe','Pip'];
const squadSize=(o:FrostOrder)=>o.squad?3:1;

// The gangs contest Market Street. A lookout on each flank waits for a
// crossing, then cuts in from the side and joins the regular circuit.
const gangs:{name:string;patrol:Route;flank:Route}[]=[
  {name:'Cinder Row',patrol:[[-100,-150],[-15,-150],[-50,-150],[-50,-200],[-100,-200]],
    flank:[[-135,-200],[-100,-200],[-100,-150],[-50,-150],[-50,-200]]},
  {name:'Tin Masks',patrol:[[100,-150],[15,-150],[50,-150],[50,-200],[100,-200]],
    flank:[[135,-150],[100,-150],[100,-200],[50,-200],[50,-150]]},
];
const residents=['Nell','Bram'];
const workers=[
  {name:'Railway Union · Gale',x:-13,y:3,z:-161,yaw:0},
  {name:'Railway Union · Hollis',x:-13,y:3,z:-169,yaw:Math.PI},
  {name:'Mara · Tailor',x:-11.2,y:8,z:118,yaw:-Math.PI/2},
  {name:'Kit · Mechanic',x:11.2,y:8,z:118,yaw:Math.PI/2},
  {name:'Roe · Tavern',x:-4.5,y:8,z:127.99,yaw:0},
  ...frostNeighbours.map((q,i)=>({...q,yaw:q.x<0?-Math.PI/2:Math.PI/2,required:i+1})),
];
const milePatrol:Route=[[-200,50],[-244,50],[-244,-50],[-200,-50],[-200,0],[-244,0],[-244,100],[-200,100]];
const exchangeRoof={x:-230,y:44,z:-32,yaw:Math.PI/4};
const streets:{kind:ZombieKind;route:Route;sentry?:number}[]=[
  {kind:'runner',route:[[-52,-235],[-50,-200],[-100,-200],[-100,-250],[-50,-250]]},
  {kind:'husk',route:[[50,-176],[50,-200],[100,-200],[100,-150],[50,-150]]},
  {kind:'husk',route:[[-134,-150],[-50,-150],[-50,-100],[-100,-100],[-100,-150]]},
  {kind:'brute',route:[[125,-200],[100,-200],[100,-250],[50,-250],[50,-200]]},
  {kind:'husk',route:[[0,-140],[0,-205],[0,-132]]},
  {kind:'runner',route:[[0,-199],[0,-132],[0,-206]]},
  {kind:'runner',route:[[66,-250],[100,-250]],sentry:3},
];

/** Keep the engine's two display teams. Rivalries within a team are decided
 * here, including which actors can intercept a shot. New residents go at the
 * end of each team's roster so an existing expedition can still be restored. */
export function frostRoster(order:FrostOrder,ally:boolean,cls:ClassId){
  if(ally)return [
    ...([cls,'medic','support'] as ClassId[]).slice(0,squadSize(order)).map(cls=>({cls,sq:0})),
    ...patrols.map((_,i)=>({cls:'rifleman' as const,sq:1+Math.floor(i/2)})),
    ...residents.map(()=>({cls:'rifleman' as const,sq:3})),
    ...workers.map((_,i)=>({cls:'engineer' as const,sq:4+Math.floor(i/4)})),
    {cls:'rifleman' as const,sq:7},
  ];
  const firstGang=raids.length+Math.ceil((nests.length+sentries.length)/4);
  return [
    ...raids.flatMap((_,sq)=>(['rifleman','scout'] as const).map(cls=>({sq,cls}))),
    ...[...nests,...sentries].map((_,i)=>({cls:'rifleman' as const,sq:raids.length+Math.floor(i/4)})),
    ...gangs.flatMap((_,i)=>(['rifleman','scout','rifleman'] as const).map(cls=>({cls,sq:firstGang+i}))),
    ...streets.map((_,i)=>({cls:'rifleman' as const,sq:firstGang+gangs.length+Math.floor(i/4)})),
    ...(['scout','rifleman','marksman'] as const).map(cls=>({cls,sq:firstGang+gangs.length+Math.ceil(streets.length/4)})),
  ];
}

export const frostRules:ModeRules={
  objectives:()=>[],canCapture:()=>false,spawnCost:()=>0,
  setup:m=>{m.duration=Infinity;},
  tick:(m,dt)=>m.frostfall!.tick(dt),
  verdict:m=>m.frostfall!.verdict(),
  status:m=>'Frostfall · '+districtName(m.player.pos),
};

type Post={route:Route;leg:number;offset:number;until:number;resume?:Resident;sentry?:number;
  elapsed:number;resident?:Placement;required?:number;watching?:boolean;territorial?:boolean};
const distance=(p:Point,q:Point)=>(p.x-q.x)**2+(p.z-q.z)**2;
function valid(q:Resident) {
  return !!q && [q.x,q.y,q.z,q.yaw,q.hp,q.wait,q.leg].every(Number.isFinite) &&
    Math.max(Math.abs(q.x),Math.abs(q.z))<MAP_HALF-1 && q.y>=0 && q.y<60 &&
    q.hp>=0 && q.wait>=0 && q.wait<=180 && Number.isInteger(q.leg);
}

export class Frostfall {
  readonly escort?:FrostEscort;
  readonly night:FrostHunt;
  readonly wild:FrostPack;
  readonly city:FrostCity;
  readonly rooftop:Soldier;
  private readonly posts=new Map<Soldier,Post>();
  private readonly ashborn:Soldier[];
  private readonly enemies=new Map<Soldier,Soldier[]>();
  private readonly roster:Soldier[];
  private readonly saved=new Map<Soldier,Resident>();
  private alarm?:Point & {until:number};
  private escaped=false;
  private restockAt=0;
  private warningAt=0;

  constructor(private m:Match,readonly order:FrostOrder){
    if(order.rescue)this.escort=new FrostEscort(m,order.rescue,order);
    this.city=new FrostCity(m,order,order.resume?.city);
    const allies=m.teams[m.player.team],foes=m.enemiesOf(m.player.team);
    const n=squadSize(order),locals=n+patrols.length;
    const raiders=foes.slice(0,raids.length*2);
    const outer=raiders.length+nests.length+sentries.length;
    const crews=gangs.map((_,i)=>foes.slice(outer+i*3,outer+i*3+3));
    const mile=outer+crews.length*3+streets.length,western=foes.slice(mile);
    this.ashborn=[...raiders,...crews.flat(),...western];
    const hollow=[...foes.slice(raiders.length,outer),...foes.slice(outer+crews.length*3,mile)];
    // Original checkpoints are in display-team order. Keep those exact
    // indices, then append the additions irrespective of the player's team.
    const oldAllies=locals+residents.length;
    this.roster=[...allies.slice(0,locals),...foes.slice(0,outer)].sort((a,b)=>a.id-b.id)
      .concat(allies.slice(locals,oldAllies),foes.slice(outer,mile),allies.slice(oldAllies),western);
    const toHunt=[...allies,...this.ashborn],toRaid=[...allies,...hollow,...western];
    for(const [i,s] of allies.entries()){
      this.enemies.set(s,foes);
      if(i<n)continue;
      if(i<locals){
        s.name='Free Survivors · '+guards[i-n];
        this.post(s,patrols[i-n]);
      }else if(i<oldAllies){
        s.name='White Lanterns · '+residents[i-locals];
        const z=frostRefuge.z+(i===locals?6:-6);
        this.post(s,[[frostRefuge.x,z]]).resident={x:frostRefuge.x,y:8,z,yaw:z>frostRefuge.z?0:Math.PI};
      }else if(i<oldAllies+workers.length){
        const worker=workers[i-oldAllies];
        s.name=worker.name;
        const post=this.post(s,[[worker.x,worker.z]]);
        post.resident=worker;
        if('required' in worker)post.required=worker.required;
      }else{
        s.name='Free Survivors · Stranded courier';
        this.city.courier=s;
        if(this.city.active?.kind==='distress' && this.city.active.x< -184)s.name='The Archivists · Shopkeeper';
        this.post(s,[[-4,112]]);
      }
    }
    for(const [i,s] of raiders.entries()){
      s.name='Ashborn · '+s.name;
      this.post(s,raids[Math.floor(i/2)],i%2?2:-2);
      this.enemies.set(s,toRaid);
    }
    for(const [i,crew] of crews.entries()){
      const rival=[...toRaid,...crews.filter(q=>q!==crew).flat()];
      const gang=gangs[i];
      for(const [j,s] of crew.entries()){
        s.name='Ashborn · '+gang.name+' · '+s.name;
        const post=j===2?this.post(s,gang.flank):this.post(s,gang.patrol,j?1:-1);
        post.territorial=true;
        if(j===2)post.watching=true;
        this.enemies.set(s,rival);
      }
    }
    this.rooftop=western[2];
    const competitors=[...allies,...foes.slice(0,mile)];
    for(const [i,s] of western.entries()){
      s.name='Ashborn · Frost Brokers · '+s.name;
      if(s===this.rooftop)this.post(s,[[exchangeRoof.x,exchangeRoof.z]]);
      else this.post(s,milePatrol,i?1:-1);
      this.enemies.set(s,competitors);
    }
    for(const [i,s] of hollow.entries()){
      const local=streets[i-nests.length-sentries.length];
      s.zombie=local?.kind??walkers[i]??(i===nests.length?'runner':'husk');
      s.name=s.zombie==='brute'?'Bonebreaker':s.zombie==='runner'?'Hollow Runner':'Hollow Walker';
      if(local)this.post(s,local.route,0,local.sentry);
      else if(i<nests.length)this.post(s,nests[i]);
      else this.post(s,sentries[i-nests.length],0,i-nests.length);
      this.enemies.set(s,toHunt);
    }
    for(const [i,s] of this.roster.entries()){
      if(!s.ai)continue;
      const post=this.posts.get(s);
      s.respawnT=post?.sentry!==undefined || post?.required || s===this.city.courier?Infinity:0;
      const q=order.resume?.actors?.[i];
      if(!q || !valid(q) || post?.resident)continue;
      this.saved.set(s,q);
      if(!q.hp){
        s.spawnCount=post?.sentry!==undefined && q.dormant?0:1;
        s.respawnT=post && post.sentry===undefined && s!==this.city.courier?q.wait:Infinity;
      }else if(post){
        s.respawnT=0;
        post.resume=q;
        if(post.watching)post.watching=q.watching===true;
        if(q.leg>=0 && q.leg<post.route.length)post.leg=q.leg;
      }
    }
    this.night=new FrostHunt(m,this,hollow,crews,western,order.resume?.hunt);
    this.wild=new FrostPack(m,p=>this.safe(p),order.resume?.pack);
    m.ev.on('kill',({target,attacker})=>{
      if(attacker===m.player && target.team!==m.player.team){
        this.city.adjust(target.zombie?'hollow':'ashborn',-2);
      }
    });
    const a=order.resume?.alarm;
    if(a && [a.x,a.z,a.remaining].every(Number.isFinite) && a.remaining>0 && a.remaining<=24 &&
      Math.max(Math.abs(a.x),Math.abs(a.z))<MAP_HALF)
      this.alarm={x:a.x,z:a.z,until:a.remaining};
  }

  private post(s:Soldier,route:Route,offset=0,sentry?:number):Post{
    const p={route,leg:0,offset,until:0,sentry,elapsed:0};
    this.posts.set(s,p);
    return p;
  }

  snapshot():FrostSnapshot {
    const p=this.m.player,a=this.alarm;
    return {
      escort:this.escort?.snapshot(),
      hunt:this.night.snapshot(),
      city:this.city.snapshot(),
      alarm:a && a.until>this.m.time?{x:a.x,z:a.z,remaining:a.until-this.m.time}:undefined,
      supplies:{
        slots:p.slots.map(({def,ammo,reserve})=>({id:def.id,ammo,reserve})),
        grenades:p.grenades,smokes:p.smokes,medSupply:p.medSupply,bandages:p.bandages,
      },
      actors:this.roster.map(s=>{
        const post=this.posts.get(s);
        return {x:s.pos.x,y:s.pos.y,z:s.pos.z,yaw:s.yaw,
          hp:s.state==='alive'?s.hp:0,leg:post?.leg??0,dormant:!s.spawnCount||undefined,
          watching:post?.watching||undefined,
          wait:s.state==='dead'&&Number.isFinite(s.respawnT)?Math.max(0,s.respawnT):0};
      }),
      pack:this.wild.snapshot(),
    };
  }

  shelter(p:Point & {y?:number}) {
    const home=this.city.home;
    if(home && p.y!==undefined && Math.abs(p.y-home.y)<1.75 && distance(p,home)<=home.r**2)return home;
    const camp=this.city.camp;
    if(camp && p.y!==undefined && Math.abs(p.y-camp.y)<1.75 && distance(p,camp)<=camp.r**2)return camp;
    if(p.y!==undefined&&p.y<6){
      if(distance(p,frostUndercroft)<=frostUndercroft.r**2)return frostUndercroft;
      return;
    }
    if(distance(p,frostHaven)<=frostHaven.r**2)return frostHaven;
    if(distance(p,frostRefuge)<=frostRefuge.r**2)return frostRefuge;
  }
  get entryName(){
    const entry=this.order.entry;
    return this.shelter(entry)?.name ?? frostEntries.find(e=>distance(entry,e)<1)?.name ??
      (hollowSide(entry)?'Hollow Streets':'The Outer Barricades');
  }
  safe(p:Point & {y?:number}) {return !!this.shelter(p);}
  foes(s:Soldier) {return this.enemies.get(s)??this.m.enemiesOf(s.team);}
  scavenger(p:Point & {y:number}) {
    return this.ashborn.find(s=>s.state==='alive' && this.m.reachableSupply(s,p.x,p.y,p.z,3.5)<Infinity);
  }

  /** Companions accompany one expedition. New salvage crews and Hollow
   * move into vacancies slowly, beyond the player's immediate vicinity. */
  delay(s:Soldier) {
    if(s===this.city.courier)return Infinity;
    const post=this.posts.get(s);
    return post && post.sentry===undefined?(s.zombie?55:80)+(s.id*7)%33:Infinity;
  }
  opening(s:Soldier) {
    const {m}=this,p=this.posts.get(s);
    if(!p){
      const q=s.isPlayer?this.order.entry:this.saved.get(s);
      if(q && Number.isFinite(q.x) && Number.isFinite(q.z) &&
        Math.max(Math.abs(q.x),Math.abs(q.z))<MAP_HALF-1){
        return {x:q.x,z:q.z,y:q.y,yaw:Number.isFinite(q.yaw)?q.yaw!:0};
      }
      if(s.isPlayer)return {...frostHaven,yaw:0};
      const x=m.player.pos.x+(m.squad.indexOf(s)===1?-2:2),z=m.player.pos.z+2;
      return {x,z,y:m.player.pos.y,yaw:m.player.yaw};
    }
    if(p.resume)return p.resume;
    if(s===this.city.courier&&this.city.active?.kind==='distress')return {...this.city.active,yaw:Math.PI};
    const [x,z]=p.route[0];
    if(p.resident)return p.resident;
    if(m.player.state==='alive' && s.team!==m.player.team && distance({x,z},m.player.pos)<27**2){
      s.respawnT=6;
      return;
    }
    p.leg=0;
    if(s===this.rooftop)return exchangeRoof;
    return {x:x+p.offset,z,yaw:s.team===m.player.team?0:Math.PI};
  }

  onSpawn(s:Soldier){
    const saved=this.order.resume?.supplies;
    if(s.isPlayer && saved){
      // Apply only to matching equipment after kit and locker effects have
      // resolved. A checkpoint cannot award a new item or enlarge a stack.
      const stock=(issued:number,n:number)=>Number.isFinite(n)&&n>=0?Math.min(issued,Math.floor(n)):issued;
      s.grenades=stock(s.grenades,saved.grenades);
      s.smokes=stock(s.smokes,saved.smokes);
      s.medSupply=stock(s.medSupply,saved.medSupply);
      s.bandages=stock(s.bandages,saved.bandages);
      s.slots.forEach((slot,i)=>{
        const q=saved.slots?.[i];
        if(!q || q.id!==slot.def.id)return;
        slot.ammo=stock(slot.ammo,q.ammo);
        slot.reserve=stock(slot.reserve,q.reserve);
      });
    }
    if(!s.ai)return;
    const p=this.posts.get(s),q=s.spawnCount===1?this.saved.get(s):undefined;
    const hp=s.zombie?infected[s.zombie].hp:100;
    s.hp=q?.hp?Math.min(q.hp,hp):hp;
    s.windup=s.zombieStrike=s.howling=0;
    s.ai.nadeT=Infinity;
    if(p){
      if(p.sentry!==undefined && !p.resume)s.zombieRise=.42;
      if(p.watching!==undefined && !p.resume)p.watching=true;
      p.elapsed=0;
      p.until=p.resume?this.m.time+25:0;
      p.resume=undefined;
    }
  }

  /** Nearby encounters run at full rate. Distant patrols still walk and
   * fight each other, but stagger their movement updates across frames. */
  aiStep(s:Soldier,dt:number){
    const post=this.posts.get(s);
    if(!post)return dt; // The player's companions must always keep pace.
    const m=this.m,p=m.player;
    const rescue=s===this.city.courier;
    if(rescue && this.city.active?.kind==='distress'){
      s.crouch=true;
      s.yaw=Math.atan2(s.pos.x-p.pos.x,s.pos.z-p.pos.z);
      if(m.time>post.until){s.gesture='signal';s.gestureUntil=m.time+1.6;post.until=m.time+4;}
      return 0;
    }
    if(post.resident || rescue && this.safe(s.pos)){
      s.crouch=false;
      if(p.state==='alive' && s.pos.distanceToSquared(p.pos)<8**2){
        s.yaw=Math.atan2(s.pos.x-p.pos.x,s.pos.z-p.pos.z);
        if(m.time>post.until){s.gesture='wave';s.gestureUntil=m.time+1.5;post.until=m.time+16;}
      }
      return 0;
    }
    const d=s.dist2(p);
    if(this.night.listening(s))return 0;
    // Once the lookout has left the fixed post it joins its normal
    // street circuit at dawn, even if it is several blocks away.
    if(post.watching&&this.night.roaming(s))post.watching=false;
    if(post.watching){
      // Lookouts exist in the world and can be spotted or taken out before
      // springing the trap. A player on a roof or below the street slips by.
      const [x,z]=post.route[1];
      const crossing=p.state==='alive' && !this.city.sparedBy(s) && Math.abs(p.pos.y-s.pos.y)<2 &&
        (d<20**2 || Math.abs(p.pos.x-x)<10 && Math.abs(p.pos.z-z)<16) &&
        !this.safe(p.pos) && !veiled(m,p,d);
      if(!crossing && !this.hearsAlarm(s,post) && m.time-s.lastHurtT>3){
        s.crouch=true;s.yaw=Math.sign(s.pos.x)*Math.PI/2;
        return 0;
      }
      post.watching=false;
      post.leg=1;post.until=m.time+18;
      s.ai!.idleT=s.ai!.thinkT=0;
      if(crossing)m.notice('Ashborn ambush · '+(s.pos.x>0?'East street':'West street'));
    }
    post.elapsed+=dt;
    if(d>135**2 && !s.ai!.target && !s.airborne && !s.climbing && !s.windup && m.time-s.lastHurtT>2){
      const hz=d>240**2?8:12,phase=m.time+s.id*.023;
      if(Math.floor(phase*hz)===Math.floor((phase-dt)*hz))return 0;
    }
    const elapsed=post.elapsed;
    post.elapsed=0;
    return elapsed;
  }

  // The gangs defend their blocks. They won't abandon them to answer the
  // airlift across the district boundary, but can still see a nearby caller.
  private hearsAlarm(s:Soldier,post:Post){
    const a=this.alarm;
    return a && this.m.time<a.until && distance(s.pos,a)<115**2 &&
      (!post.territorial || hollowSide(a))?a:undefined;
  }

  /** A beacon carries farther than regular movement. Investigate the source,
   * even if the caller has slipped away. Never pull the settlement guard. */
  alert(x:number,z:number){
    const {m}=this;
    this.alarm={x,z,until:m.time+24};
    this.wild.disturb(x,z);
    for(const s of m.enemiesOf(m.player.team)){
      const post=this.posts.get(s)!,index=post.sentry;
      if(index!==undefined && !s.spawnCount && distance(frostExits[index],this.alarm)<5**2){
        if(m.spawn(s,'hq'))m.ev.emit('nightRise',s);
      }
      if(s.state!=='alive'||!this.hearsAlarm(s,post))continue;
      s.ai!.thinkT=s.ai!.idleT=s.ai!.repathT=0;
    }
  }

  destination(s:Soldier){
    const {m}=this,post=this.posts.get(s);
    if(!post)return null;
    if(s===this.city.courier)return frostHaven;
    if(s===this.rooftop)return exchangeRoof;
    if(this.city.active?.kind==='distress' && this.city.active.x< -184 && s.squad===this.rooftop.squad &&
      s.team===this.rooftop.team && this.city.territory(this.city.active)==='ashborn')return this.city.active;
    const alarm=this.hearsAlarm(s,post);
    if(alarm && s.team!==m.player.team)return alarm;
    if(s.lastAttacker && m.time-s.lastHurtT<5 && !this.safe(s.lastAttacker.pos))
      return {x:s.hurtX,z:s.hurtZ};
    const routeAtNight=this.night.destination(s);
    if(routeAtNight)return routeAtNight;
    const assignment=this.city.assignment(s);
    if(assignment)return assignment;
    const {route,offset}=post;
    const [x,z]=route[post.leg];
    if(distance(s.pos,{x:x+offset,z})<3**2 || m.time>post.until){
      post.leg=(post.leg+1)%route.length;
      post.until=m.time+25;
    }
    return {x:route[post.leg][0]+offset,z:route[post.leg][1]};
  }

  /** Staggered by the same think budget used for regular troops. Nearby
   * footsteps carry between floors. A fleeing target leaves a short trail. */
  sense(s:Soldier,visible:(other:Soldier)=>boolean) {
    const m=this.m,b=s.ai!;
    if(s.windup)return;
    let victim:Soldier|null=null,best=Infinity;
    for(const q of this.foes(s)){
      if(q.state!=='alive'||this.safe(q.pos)||q===m.player&&this.city.sparedBy(s))continue;
      const d=s.pos.distanceToSquared(q.pos);
      const hearing=(m.time-q.lastShotT<2.5?46:q.sprinting?22:q.crouch?5:11)*
        (q===m.player?this.city.hearing:1);
      if(d>=best || veiled(m,q,d))continue;
      if(d<hearing**2 || d<(m.battle.time==='night'?42:32*m.vis)**2&&visible(q)){
        victim=q;best=d;
      }
    }
    if(victim)b.lastSeenT=m.time;
    else if(b.target?.state==='alive' && !this.safe(b.target.pos) &&
      !veiled(m,b.target,s.dist2(b.target)) && m.time-b.lastSeenT<6)victim=b.target;
    b.target=victim;
    if(!victim){
      const p=this.destination(s)!;
      b.gx=p.x;b.gz=p.z;
    }
  }

  /** Animation wind-up locks a single target. Recheck range, floor and
   * line of sight at contact so a well-timed dodge or doorway still works. */
  pursue(s:Soldier,dt:number) {
    const b=s.ai!,victim=b.target,m=this.m,spec=infected[s.zombie!];
    s.zombieStrike=Math.max(0,s.zombieStrike-dt);
    s.taggedFor=Math.max(0,s.taggedFor-dt);
    if(s.zombieRise>0)return 0;
    if(!victim || victim.state!=='alive' || this.safe(victim.pos)){
      b.target=null;s.windup=0;
      return this.night.pursuing(s)||this.alarm&&this.hearsAlarm(s,this.posts.get(s)!)?spec.speed:2.05;
    }
    if(s.windup){
      s.windup=Math.max(0,s.windup-dt);
      if(!s.windup){
        s.zombieStrike=.38;s.cooldown=s.zombie==='brute'?1.55:.87;
        const p=victim.pos;
        if(m.reachableSupply(s,p.x,p.y,p.z,spec.reach+.42)<Infinity)
          m.damage(victim,spec.damage,s,false,false,s.name);
        m.ev.emit('nightSwipe',s);
      }
      return 0;
    }
    if(s.zombieStrike>.18)return 0;
    if(s.pos.distanceToSquared(victim.pos)<spec.reach**2 && m.canReachPatient(s,victim)){
      if(s.cooldown<=0){s.windup=spec.windup;m.ev.emit('nightLunge',s);}
      return 0;
    }
    return spec.speed;
  }

  quiet(s:Soldier){
    const shelter=this.shelter(s.pos);
    if(!shelter)return false;
    if(s.isPlayer && this.m.time>=this.warningAt){
      this.m.notice(shelter.name+' · Protected settlement');
      this.warningAt=this.m.time+3;
    }
    return true;
  }

  tick(dt:number){
    const {m}=this,p=m.player;
    this.city.tick();
    this.escort?.tick(dt);
    this.night.tick();
    if(this.city.residents){
      for(const s of m.teams[p.team]){
        if(s.state!=='dead'||s.spawnCount)continue;
        const need=this.posts.get(s)?.required;
        if(need && this.city.residents>=need)m.spawn(s,'hq');
      }
    }
    this.wild.update(dt);
    if(p.state==='alive' && this.safe(p.pos)){
      p.hp=Math.min(100,p.hp+dt*10);
      if(p.bleed){p.bleed=0;m.ev.emit('bleedStop',p);}
      if(m.time>=this.restockAt){m.resupply(p);this.restockAt=m.time+3;}
    }
  }

  extract(){
    if(!this.m.over && this.m.player.state==='alive')this.escaped=true;
  }
  verdict(){
    const p=this.m.player;
    if(p.spawnCount && p.state!=='alive')return {winner:1-p.team,reason:'Lost in Frostfall'};
    return this.escaped?{winner:p.team,reason:'Extracted from Frostfall'}:null;
  }
}
