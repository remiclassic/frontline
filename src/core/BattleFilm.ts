import type { Weather } from '../config';
import { ACTOR_WORDS, actorViews, captureActors, sampleActors } from './ActorSnapshot';
import { clamp } from './math';
import { dropAltitude, MECH_DESCENT } from '../sim/MechBay';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
const wheel=16;
// Mounts vary by vehicle but the fleet layout is fixed for a match. Pack only
// the actual yaw/pitch pairs after the fixed-size chassis records.
function fleetSize(m: Match) {
  return m.vehicles.reduce((n,v)=>n+wheel+2*v.mounts.length,0);
}
export type FilmCue = {time:number;kind:'flash';x:number;y:number;z:number;ex:number;ey:number;ez:number;wide:boolean}
  | {time:number;kind:'burst'|'smoke';x:number;y:number;z:number;radius:number};
type PropPose = {x:number;y:number;z:number;yaw:number;spin:number;tip:number};
export type FilmProps = {broken:Uint8Array;moved:ReadonlyMap<number,PropPose>};
interface Sample {
  hour:number;weather:Weather;
  pier:boolean;
  time: number;
  people: Float32Array;
  fleet: Float32Array;
  flags: Float32Array;
  structures: Uint8Array;
  shells: Uint8Array;
  props: FilmProps;
}
export interface FilmMark { time:number; label:string; actor?:number; vehicle?:number; }
export interface FilmPose {
  hour:number;weather:Weather;
  pier:boolean;
  time:number;
  people:Soldier[];
  fleet:Vehicle[];
  flags:Float32Array;
  structures:Uint8Array;
  shells:Uint8Array;
  props:FilmProps;
}

/** Share the damage mask and stationary poses across samples. A rolling barrel
 * only needs its own new pose, even after hundreds of fence panels break. */
function propSnapshot(m:Match,last?:FilmProps):FilmProps {
  const parts=m.dyn.breakables;
  let broken=last?.broken??new Uint8Array(parts.length);
  let moved:Map<number,PropPose>|undefined;
  for(const {id,alive,motion,x,y,z,yaw} of parts) {
    if(broken[id]!==+!alive) {
      if(broken===last?.broken)broken=broken.slice();
      broken[id]=+!alive;
    }
    if(!alive||!motion)continue;
    const p=last?.moved.get(id), {spin,tip}=motion;
    if(p&&p.x===x&&p.y===y&&p.z===z&&p.yaw===yaw&&p.spin===spin&&p.tip===tip)continue;
    (moved??=new Map(last?.moved)).set(id,{x,y,z,yaw,spin,tip});
  }
  return !moved&&last?.broken===broken?last:{broken,moved:moved??last?.moved??new Map()};
}

function mixProps(a:FilmProps,b:FilmProps,k:number):FilmProps {
  if(!k||a.moved===b.moved)return a;
  let moved:Map<number,PropPose>|undefined;
  for(const [id,p] of a.moved) {
    const q=b.moved.get(id);
    if(!q||q===p)continue;
    (moved??=new Map(a.moved)).set(id,{
      x:p.x+(q.x-p.x)*k,y:p.y+(q.y-p.y)*k,z:p.z+(q.z-p.z)*k,
      yaw:angle(p.yaw,q.yaw,k),spin:p.spin+(q.spin-p.spin)*k,tip:p.tip+(q.tip-p.tip)*k
    });
  }
  return moved?{broken:a.broken,moved}:a;
}

function snapshot(m:Match,hour:number,weather:Weather,last?:Sample):Sample {
  const people=captureActors(m.soldiers,m.vehicles);
  const fleet=new Float32Array(fleetSize(m));
  const flags=new Float32Array(m.objectives.length*3);
  let structures=last?.structures;
  let shells=last?.shells;
  if(!shells || shells.length!==m.dyn.shells.length || m.dyn.shells.some((s,i)=>shells![i]!==s.stage))
    shells=Uint8Array.from(m.dyn.shells,s=>s.stage);
  const sections=m.dyn.sections;
  if(!structures || structures.length!==sections.length ||
    sections.some((s,i)=>structures![i]!==s.stage+(s.raised?4:0))) {
    structures=Uint8Array.from(sections,s=>s.stage+(s.raised?4:0));
  }
  m.vehicles.forEach((v,i)=>fleet.set([v.pos.x,v.pos.y,v.pos.z,v.yaw,v.pitch,v.roll,v.speed,v.steer,v.wheelSpin,
    v.rotor,v.turretYaw,v.turretPitch,+v.alive,+v.afloat,v.cargo,v.hp],i*wheel));
  let cursor=wheel*m.vehicles.length;
  for(const v of m.vehicles)for(const mount of v.mounts){
    fleet[cursor++]=mount.yaw;
    fleet[cursor++]=mount.pitch;
  }
  m.objectives.forEach((o,i)=>flags.set([o.owner,o.control,Number(!!o.crown?.broken)],i*3));
  return {time:m.time,hour,weather,people,fleet,flags,structures,shells,props:propSnapshot(m,last?.props),pier:!!m.scenario?.journey?.built};
}

// Render-only instances share immutable definitions with live entities. No seek
// ever changes a soldier, vehicle, collider, score, or the outcome of a match.
function proxy<T extends Soldier|Vehicle>(entity:T):T {
  return Object.assign(Object.create(entity),{pos:entity.pos.clone()});
}
function angle(a:number,b:number,k:number) {
  const delta=b-a;
  return a+Math.atan2(Math.sin(delta),Math.cos(delta))*k;
}
function interpolate(target:Soldier|Vehicle,a:Float32Array,b:Float32Array,i:number,k:number) {
  target.pos.set(a[i]+(b[i]-a[i])*k, a[i+1]+(b[i+1]-a[i+1])*k, a[i+2]+(b[i+2]-a[i+2])*k);
  target.yaw=angle(a[i+3],b[i+3],k);
  target.pitch=angle(a[i+4],b[i+4],k);
}

/** Keep the whole battle. Thin older samples in passes while keeping recent
 * footage at ten samples per second. Bound memory even for long 50 vs 50s. */
export class BattleFilm {
  private frames:Sample[]=[];
  private pose?:FilmPose;
  private next=0;
  private limit:number;
  readonly marks:FilmMark[]=[];
  private cues:FilmCue[]=[];
  private spacing=.01;
  /** Bound the effect stream separately. Thin simultaneous bursts first. */
  private append(cue:FilmCue){
    const c=this.cues;
    if(c.length>=24000){
      this.spacing*=2;
      let next=0,n=0;
      for(const q of c){
        if(q.kind==='flash'&&q.time<next)continue;
        c[n++]=q;next=q.time+this.spacing;
      }
      c.length=n;
      if(n>22000)c.splice(0,2000);
    }
    if(cue.kind!=='flash'||cue.wide||cue.time-(c.at(-1)?.time??-1)>=this.spacing)c.push(cue);
  }
  between(after:number,until:number,emit:(cue:FilmCue)=>void){
    if(until<=after)return;
    const cues=this.cues;
    let lo=0,hi=cues.length;
    while(lo<hi){const mid=(lo+hi)>>1;if(cues[mid].time<=after)lo=mid+1;else hi=mid;}
    for(;lo<cues.length&&cues[lo].time<=until;lo++)emit(cues[lo]);
  }
  get start(){return this.frames[0]?.time??0;}
  get end(){return this.frames.at(-1)?.time??0;}
  get length(){return this.frames.length;}
  constructor(private match:Match,hour=12){
    const m=match;
    this.limit=clamp(Math.floor(25_000_000/(4*(m.soldiers.length*ACTOR_WORDS+fleetSize(m)+3*m.objectives.length)+240)),960,4800);
    const mark=(label:string,s?:Soldier,v?:Vehicle)=>{
      if(this.marks.length>=128)this.marks.shift();
      this.marks.push({time:m.time,label,actor:s?m.soldiers.indexOf(s):undefined,vehicle:v?m.vehicles.indexOf(v):undefined});
    };
    m.ev.on('capture',({team,obj}:{team:number;obj?:{def:{id:string}}})=>mark((team<0?'Neutral':team===m.player.team?'Allies':'Rivals')+' · '+(obj?.def.id??'Flag')));
    m.ev.on('revive',({target,by}:{target:Soldier;by?:Soldier})=>{if(target.isPlayer||by?.isPlayer||target.companion)mark('Rescue · '+target.name,target);});
    m.ev.on('kill',({attacker,target}:{attacker?:Soldier;target:Soldier})=>{if(attacker?.isPlayer||target.isPlayer)mark(target.name+' down',target);});
    m.ev.on('vehicleDestroyed',(v:Vehicle)=>mark(v.spec.name+' lost',undefined,v));
    m.ev.on('mechDrop',(v:Vehicle)=>mark(v.spec.name+' airdrop',m.player));
    m.ev.on('scenarioGoal',()=>mark('Mission goal',m.player));
    m.ev.on('section',(s:{stage:number;kind:string})=>{if(s.stage===3&&s.kind!=='pine')mark('Collapse · '+s.kind,m.player);});
    m.ev.on('shell',s=>{if(s.stage===3)mark(s.kind==='tower'?'Watchtower down':'Building collapsed',m.player);});
    m.ev.on('control',({player}:{player:Soldier})=>mark('Taking over · '+player.name,player));
    m.ev.on('shot',(e:{ox:number;oy:number;oz:number;ex:number;ey:number;ez:number;cannon:boolean})=>
      this.append({time:m.time,kind:'flash',x:e.ox,y:e.oy,z:e.oz,ex:e.ex,ey:e.ey,ez:e.ez,wide:e.cannon}));
    for(const event of ['explosion','smoke'])m.ev.on(event,(e:{x:number;y:number;z:number;r:number})=>
      this.append({time:m.time,kind:event==='explosion'?'burst':'smoke',x:e.x,y:e.y,z:e.z,radius:e.r}));
    this.record(hour);
  }
  record(hour=12,weather=this.match.battle.weather){
    const m=this.match, f=this.frames, last=f.at(-1);
    if(last && (m.time<=last.time || (!m.over&&m.time<this.next)))return;
    if(f.length>=this.limit){
      // Keep frame zero and progressively reduce the sampling frequency of
      // the older segment only. The recent minute keeps its full resolution.
      const until=m.time-60;
      // Use fixed time buckets. Doubling the interval at every compaction
      // eventually loses almost the entire first act of a long battle.
      const desired=(until-this.start)/Math.max(1,(this.limit-601)*.8);
      const interval=.1*Math.pow(2,Math.max(1,Math.ceil(Math.log2(desired/.1))));
      const origin=this.start;
      let prev=-1, n=0;
      for(const sample of f){
        const bucket=Math.floor((sample.time-origin+1e-6)/interval);
        if(sample.time<until&&bucket===prev)continue;
        prev=bucket;
        f[n++]=sample;
      }
      f.length=n;
    }
    f.push(snapshot(m,hour,weather,last));
    this.next=m.time+.0999;
  }
  sample(time:number):FilmPose {
    const m=this.match, f=this.frames;
    const pose=this.pose??={
      people:actorViews(m.soldiers),
      fleet:m.vehicles.map(v=>Object.assign(proxy(v),{seats:v.seats.map(()=>null),tow:null,mounts:v.mounts.map(g=>({...g}))})),
      time:0,flags:f[0].flags,structures:f[0].structures,shells:f[0].shells,props:f[0].props,pier:false,hour:0,weather:f[0].weather
    };
    time=clamp(time,this.start,this.end);
    let lo=0,hi=f.length;
    while(lo+1<hi){const mid=(lo+hi)>>1;if(f[mid].time<=time)lo=mid;else hi=mid;}
    const a=f[lo],b=f[hi]??a,span=b.time-a.time,k=span?(time-a.time)/span:0;
    pose.time=time;pose.flags=a.flags;pose.structures=a.structures;pose.pier=a.pier;
    pose.shells=a.shells;
    pose.props=mixProps(a.props,b.props,k);
    pose.hour=(a.hour+((b.hour-a.hour+36)%24-12)*k+24)%24;pose.weather=a.weather;
    const u=a.fleet,w=b.fleet;
    let cursor=wheel*pose.fleet.length;
    pose.fleet.forEach((v,j)=>{
      const i=j*wheel;
      const mix=u[i+12]===w[i+12]?k:0;
      interpolate(v,u,w,i,mix);
      v.roll=angle(u[i+5],w[i+5],mix);v.speed=u[i+6];v.steer=u[i+7];
      v.wheelSpin=u[i+8]+(w[i+8]-u[i+8])*mix;v.rotor=u[i+9]+(w[i+9]-u[i+9])*mix;
      v.turretYaw=angle(u[i+10],w[i+10],mix);v.turretPitch=angle(u[i+11],w[i+11],mix);
      for(const mount of v.mounts){
        mount.yaw=angle(u[cursor],w[cursor],mix);
        mount.pitch=angle(u[cursor+1],w[cursor+1],mix);
        cursor+=2;
      }
      v.alive=!!u[i+12];v.afloat=!!u[i+13];v.cargo=u[i+14];v.hp=u[i+15];
      // A thin film may not have a sample at the instant of touchdown.
      // Follow the drop until the first grounded sample, never past a wreck.
      const drop=m.mechs?.drop;
      if(drop && v.id===m.mechs?.personal.id && !v.alive && v.hp>0 && time>=drop.impact-MECH_DESCENT){
        v.pos.set(drop.x,drop.y+dropAltitude(time-drop.impact),drop.z);
        v.yaw=v.turretYaw=drop.yaw;
        v.alive=time>=drop.impact;
      }
    });
    sampleActors(pose.people,pose.fleet,a,b,time);
    return pose;
  }
}
