import { CLASS_IDS, WEAPONS } from '../config';
import { fieldCelebrations } from '../sim/FieldCelebration';
import { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import type { Motion } from '../sim/Gait';
import { angleDiff, clamp, lerp, TAU } from './math';

// Fixed match roster, fleet order and catalogue for one session. All times
// use simulation seconds. No render joints, navigation or local inputs.
const gestures = ['wave','point','cheer','tag','startle','signal'] as const;
const states = ['alive','down','dead'] as const;
const gaitFields = ['vx','vy','vz','speed','forward','lateral','turnRate','accelForward','accelSide','stride','stance','rate','landing','stairs','strokePhase',
  'brake','dodge','dodgePhase','dodgeSide','dodgeForward','dive','kick','slide','airTime','relaunchLift','requestedX','requestedZ',
  'roll','rollPhase','combatDive','divePhase','travelSide','travelForward','chainJump',
  'wallRun','wallSide','wallForward','wallPhase','wallKick','scramble','scramblePhase','ledgeHeight'] as const;
const motions:Motion[] = ['idle','turn','walk','jog','run','sprint','crouch','crawl','stairs','takeoff','air','fall','land','swim','ladder','vault','seated','down','recover','dodge','slide','roll','combatDive','wallRun','scramble'];
const items=Object.values(WEAPONS);
const itemIds=new Map(items.map((item,i)=>[item.id,i]));
const action=24+gaitFields.length, link=action+16;
export const ACTOR_WORDS=link+12;
export interface ActorFrame {
  readonly time:number;
  readonly people:Float32Array;
}
export interface ActorPacket extends ActorFrame { readonly version:1 }
type Focus={seen:boolean;target:Soldier|null};
type ActorPose=Soldier & {recordedFocus?:Focus};

/** A remote or replay actor has no AI controller. Rebuild its gaze using
 * the recorded visible target and route, without reading live decisions. */
export function actorFocus(s:Soldier):Focus|null{
  return (s as ActorPose).recordedFocus??s.ai;
}
export function actorViews(roster:readonly Soldier[]):Soldier[]{
  return roster.map(s=>{
    const actor=new Soldier(s.id,s.name,s.team,s.cls);
    actor.captain=s.captain;
    actor.showBody=true;
    actor.slots=s.slots.map(slot=>({...slot}));
    return actor;
  });
}

export function captureActors(roster:readonly Soldier[],fleet:readonly Vehicle[]){
  const people=new Float32Array(ACTOR_WORDS*roster.length);
  roster.forEach((s,i)=>{
    const g=s.gait,at=i*ACTOR_WORDS,ai=s.ai;
    const target=ai?.seen?ai.target:null;
    const aiming=!s.isPlayer&&ai ? +!!(s.state==='alive'&&!s.knockdownT&&!s.sprinting&&!s.reloadT&&target) : s.aimWeight;
    const bits=+s.crouch | +s.prone<<1 | +s.sprinting<<2 | +s.airborne<<3 | +s.vaulting<<4 |
      +s.climbing<<5 | +s.swimming<<6 | +s.carrying<<7 | +s.isPlayer<<8 | +g.active<<9 |
      motions.indexOf(g.mode)<<10 | +!!ai<<15 | +!!s.vaultPoint<<16 | +!!s.ladder<<17 | +s.holstered<<18;
    people.set([s.pos.x,s.pos.y,s.pos.z,s.yaw,s.pitch,s.walkPhase,s.speed,s.lean,s.reloadT,
      s.lastShotT,s.lastHurtT,s.knockdownT,s.deadT,s.spawnCount,states.indexOf(s.state),
      CLASS_IDS.indexOf(s.cls),s.vehicle?fleet.indexOf(s.vehicle):-1,s.seat,bits,s.gestureUntil,gestures.indexOf(s.gesture)],at);
    people[at+21]=s.dragging?roster.indexOf(s.dragging):-1;
    people[at+22]=s.draggedBy?roster.indexOf(s.draggedBy):-1;
    people[at+23]=s.reviver?roster.indexOf(s.reviver):-1;
    for(let k=0;k<gaitFields.length;k++)people[at+24+k]=g[gaitFields[k]];
    people.set([g.landingTime,g.relaunchTime,g.airLead,s.impactAt,s.impactX,s.impactZ,+s.blast,
      aiming,s.throwAt,s.inspectAt,itemIds.get(s.slot.def.id)??0,s.slot.ammo,s.cur,
      s.wallBrace,s.wallSide,s.proneReach],at+action);
    const a=at+link,v=s.vaultPoint,l=s.ladder;
    people[a]=s.id;people[a+1]=target?roster.indexOf(target):-1;
    people[a+2]=s.treatT;people[a+3]=s.reviveProg;
    if(v){people[a+4]=v.x;people[a+5]=v.y;people[a+6]=v.z;}
    // A standing performance and a vault are mutually exclusive. With the
    // vault bit clear, v1 readers ignore these words and old frames hold zero.
    else if(s.celebration){
      const code=1+fieldCelebrations(s.cls).findIndex(move=>move.id===s.celebration);
      if(code){people[a+4]=code;people[a+5]=s.celebrationUntil;}
    }
    if(l){people[a+7]=l.x;people[a+8]=l.z;people[a+9]=l.yaw;people[a+10]=l.y0;people[a+11]=l.y1;}
  });
  return people;
}

// Most clocks are unwrapped. Preserve full strides in thinned footage.
// A sender that normalizes to [0,2π) may cross the seam between packets.
function phase(a:number,b:number,k:number){
  return lerp(a,a<TAU&&a-b>Math.PI?b+TAU:b,k);
}
function eventTime(a:number,b:number,time:number){
  return b>a&&time>=b?b:a;
}

/** Decode into render-only actors and fleet. The earlier frame owns
 * discrete state until the next frame's timestamp. Event stamps can fall
 * inside that interval, independently of the receiver's display rate. */
export function sampleActors(actors:Soldier[],fleet:Vehicle[],a:ActorFrame,b:ActorFrame,time:number){
  if(time>=b.time)a=b;
  const x=a.people,y=b.people,span=b.time-a.time;
  const elapsed=clamp(time-a.time,0,span),k=span?elapsed/span:0;
  for(const v of fleet)v.seats.fill(null);
  actors.forEach((s:ActorPose,j)=>{
    const i=j*ACTOR_WORDS,at=i+action,p=i+link;
    const same=x[i+13]===y[i+13]&&x[i+16]===y[i+16]&&x[i+17]===y[i+17]&&x[i+15]===y[i+15];
    const dx=x[i]-y[i],dy=x[i+1]-y[i+1],dz=x[i+2]-y[i+2];
    const continuous=same&&dx*dx+dy*dy+dz*dz<=Math.max(2.5,span*24)**2;
    const mix=continuous?k:0;
    s.pos.set(lerp(x[i],y[i],mix),lerp(x[i+1],y[i+1],mix),lerp(x[i+2],y[i+2],mix));
    s.yaw=x[i+3]+angleDiff(x[i+3],y[i+3])*mix;
    s.pitch=x[i+4]+angleDiff(x[i+4],y[i+4])*mix;
    s.walkPhase=phase(x[i+5],y[i+5],mix);
    s.speed=lerp(x[i+6],y[i+6],mix);s.lean=lerp(x[i+7],y[i+7],mix);
    s.reloadT=Math.max(0,x[i+8]-elapsed);
    s.lastShotT=continuous&&x[at+10]===y[at+10]?eventTime(x[i+9],y[i+9],time):x[i+9];
    s.lastHurtT=continuous?eventTime(x[i+10],y[i+10],time):x[i+10];
    s.knockdownT=Math.max(0,x[i+11]-elapsed);s.deadT=x[i+12]+elapsed;
    s.spawnCount=x[i+13];s.state=states[x[i+14]];s.cls=CLASS_IDS[x[i+15]];
    s.vehicle=fleet[x[i+16]]??null;s.seat=x[i+17];
    if(s.vehicle&&s.seat>=0)s.vehicle.seats[s.seat]=s;
    const bits=x[i+18],g=s.gait;
    s.crouch=!!(bits&1);s.prone=!!(bits&2);s.sprinting=!!(bits&4);s.airborne=!!(bits&8);
    s.vaulting=!!(bits&16);s.climbing=!!(bits&32);s.swimming=!!(bits&64);s.carrying=!!(bits&128);
    s.isPlayer=!!(bits&256);g.active=!!(bits&512);
    s.holstered=!!(bits&(1<<18));
    g.mode=motions[(bits>>10)&31]??'idle';
    g.onWall=g.mode==='wallRun';
    s.gestureUntil=x[i+19];s.gesture=gestures[x[i+20]];
    s.dragging=actors[x[i+21]]??null;s.draggedBy=actors[x[i+22]]??null;
    s.reviver=actors[x[i+23]]??null;
    const nextMode=motions[(y[i+18]>>10)&31];
    for(let q=0;q<gaitFields.length;q++){
      const f=gaitFields[q],n=i+24+q;
      // A new dodge starts at phase zero. Never rewind the prior phase
      // or anticipate a landing before contact.
      if(f==='strokePhase')g[f]=phase(x[n],y[n],mix);
      else if((f==='landing'&&y[at]<x[at])||(f==='relaunchLift'&&y[at+1]<x[at+1])||
        (f==='airTime'&&s.airborne!==!!(y[i+18]&8))||
        ((f==='rollPhase'||f==='divePhase'||f==='scramblePhase'||f==='wallPhase')&&y[n]<x[n])||
        (g.mode!==nextMode&&(nextMode==='wallRun'||nextMode==='scramble')&&
          (f==='wallRun'||f==='wallSide'||f==='wallForward'||f==='scramble'||f==='ledgeHeight'||f==='travelForward'||f==='travelSide'))||
        (g.mode!==nextMode&&(nextMode==='roll'||nextMode==='combatDive')&&
          (f==='roll'||f==='combatDive'||f==='travelForward'||f==='travelSide'))||
        (g.mode!==nextMode&&(f==='dodge'||f==='dodgePhase'||f==='dodgeSide'||f==='dodgeForward'||f==='slide')))
        g[f]=x[n];
      else g[f]=lerp(x[n],y[n],mix);
    }
    g.landingTime=x[at]+elapsed;g.relaunchTime=x[at+1]+elapsed;
    g.airLead=x[at+2]===1?1:-1;
    const hit=continuous&&y[at+3]>x[at+3]&&time>=y[at+3]?y:x;
    s.impactAt=hit[at+3];s.impactX=hit[at+4];s.impactZ=hit[at+5];s.blast=!!hit[at+6];
    s.aimWeight=lerp(x[at+7],y[at+7],mix);
    s.throwAt=continuous?eventTime(x[at+8],y[at+8],time):x[at+8];
    s.inspectAt=continuous&&x[at+10]===y[at+10]?eventTime(x[at+9],y[at+9],time):x[at+9];
    s.cur=x[at+12];s.wallBrace=lerp(x[at+13],y[at+13],mix);
    s.wallSide=lerp(x[at+14],y[at+14],mix);s.proneReach=lerp(x[at+15],y[at+15],mix);
    const slot=s.slots[s.cur]??={...s.slots[0]};
    slot.def=items[x[at+10]];slot.ammo=x[at+11];
    if(bits&(1<<15)){
      const focus=s.recordedFocus??={seen:false,target:null};
      focus.target=actors[x[p+1]]??null;focus.seen=!!focus.target;
    }else s.recordedFocus=undefined;
    s.treatT=x[p+2]&&y[p+2]?lerp(x[p+2],y[p+2],mix):x[p+2];
    s.reviveProg=x[i+23]===y[i+23]?lerp(x[p+3],y[p+3],mix):x[p+3];
    const code=bits&(1<<16)?0:x[p+4];
    const move=code?fieldCelebrations(s.cls)[code-1]:undefined;
    s.celebration=move?.id??'';
    s.celebrationUntil=move?x[p+5]:0;
    if(bits&(1<<16)){
      const v=s.vaultPoint??={x:0,y:0,z:0};
      v.x=x[p+4];v.y=x[p+5];v.z=x[p+6];
    }else s.vaultPoint=undefined;
    if(bits&(1<<17)){
      const l=s.ladder??={x:0,z:0,yaw:0,y0:0,y1:0};
      l.x=x[p+7];l.z=x[p+8];l.yaw=x[p+9];l.y0=x[p+10];l.y1=x[p+11];
    }else s.ladder=undefined;
  });
}

/** Buffer decoded snapshots on the sender's simulation clock. The caller
 * chooses a playout delay and updates the separate vehicle transforms.
 * Hold at stream edges instead of guessing future movement or actions. */
export class RemoteActors{
  private readonly frames:ActorFrame[]=[];
  readonly people:Soldier[];
  readonly fleet:Vehicle[];
  time=0;
  constructor(roster:readonly Soldier[],fleet:readonly Vehicle[]=[]){
    this.people=actorViews(roster);
    this.fleet=fleet.map(v=>Object.assign(Object.create(Object.getPrototypeOf(v)),v,{
      pos:v.pos.clone(),seats:v.seats.map(()=>null),mounts:v.mounts.map(g=>({...g})),tow:null
    }));
  }
  static capture(time:number,roster:readonly Soldier[],fleet:readonly Vehicle[]=[]):ActorPacket{
    return {time,people:captureActors(roster,fleet),version:1};
  }
  push(packet:ActorPacket){
    const {time,people}=packet,q=this.frames;
    if(packet.version!==1||!Number.isFinite(time)||!(people instanceof Float32Array)||
      people.length!==this.people.length*ACTOR_WORDS)return false;
    if(q.length===12&&time<q[0].time)return false;
    for(let j=0;j<this.people.length;j++){
      const i=j*ACTOR_WORDS;
      if(people[i+link]!==this.people[j].id||!items[people[i+action+10]]||
        !states[people[i+14]]||!CLASS_IDS[people[i+15]]||!gestures[people[i+20]])return false;
      const v=people[i+16],seat=people[i+17],slot=people[i+action+12],bits=people[i+18];
      if(!Number.isInteger(bits)||bits<0||bits>=1<<19||!motions[(bits>>10)&31])return false;
      if(!(bits&(1<<16))&&people[i+link+4]){
        const move=fieldCelebrations(CLASS_IDS[people[i+15]])[people[i+link+4]-1];
        if(!move||people[i+link+5]-time>move.duration+.001)return false;
      }
      if(!Number.isInteger(slot)||slot<0||slot>=items.length)return false;
      if(v!==-1&&(!this.fleet[v]||!Number.isInteger(seat)||seat<0||seat>=this.fleet[v].seats.length))return false;
      for(let f=0;f<ACTOR_WORDS;f++){
        const n=people[i+f];
        if(!Number.isFinite(n)&&!(n===Infinity&&(f===action||f===action+1)))return false;
      }
    }
    let index=q.length;
    while(index>0&&q[index-1].time>time)index--;
    if(index>0&&q[index-1].time===time)return false;
    q.splice(index,0,{time,people:people.slice()});
    if(q.length>12)q.shift();
    return true;
  }
  sample(time:number){
    const q=this.frames;
    if(!q.length||!Number.isFinite(time))return false;
    this.time=clamp(time,q[0].time,q[q.length-1].time);
    let i=q.length-1;
    while(i>0&&q[i].time>this.time)i--;
    sampleActors(this.people,this.fleet,q[i],q[i+1]??q[i],this.time);
    return true;
  }
}
