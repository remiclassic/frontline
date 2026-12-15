import { Vector3 } from 'three/webgpu';
import { clamp, damp, dampAngle, lerp, smoothstep, yawTo } from '../core/math';
import { MAP_HALF } from '../world/Layout';
import { raySphere } from '../world/Colliders';
import { award, ColossusPlatforms, landing, localPoint } from './ColossusPlatforms';
import { reachFittingPalm } from './ReachFitting';
import type { Match, TraceResult } from './Match';
import type { Soldier } from './Soldier';
import type { SanctuaryAssault } from './SanctuaryAssault';

export const COLOSSUS_COMMANDS=[
  {id:'follow',label:'Follow squad'}, {id:'advance',label:'Advance'},
  {id:'hold',label:'Hold position'}, {id:'pickup',label:'Pick up squad'},
  {id:'evac',label:'Evacuate'}, {id:'lift',label:'Lift squad'},
  {id:'crossing',label:'Create crossing'}, {id:'clear',label:'Clear road'},
  {id:'breach',label:'Breach gate'}, {id:'cover',label:'Provide cover'},
  {id:'ramp',label:'Deploy ramp'}, {id:'repair',label:'Request repairs'},
  {id:'regroup',label:'Regroup'}, {id:'sabotage',label:'Disrupt power'},
] as const;
export type ColossusCommand=typeof COLOSSUS_COMMANDS[number]['id'];
export const PARTS=['left','right','drive','core','deck','shield','bridge','sensor','armor'] as const;
export type Part=typeof PARTS[number];
export const PART_NAMES:Record<Part,string>={
  left:'Port arm',right:'Starboard arm',drive:'Locomotion',core:'Power core',
  deck:'Deck',shield:'Defenses',bridge:'Bridge',sensor:'Sensors',armor:'Armor'
};
export type ColossusState='Dormant'|'Activating'|'Following'|'Advancing'|'Waiting for infantry'|
  'Pinned'|'Guarding the crossing'|'Fitting the wheel'|'Spillway open'|
  'Transporting'|'Building bridge'|'Clearing road'|'Breaching'|'Protecting'|'Defending'|
  'Requesting repairs'|'Recovering'|'Emergency extraction'|'Holding'|'Regrouping'|'Lifting'|'Deploying ramp';

type Work='bridge'|'city'|'gate';
type Request='pickup'|'lift'|'evac'|'ramp';
type Operation={work:Work;time:number; contact:boolean; requested?:Soldier; start:Vector3};
interface Route {
  x:number; z:number; y:number;
  state:ColossusState; seconds:number; command:ColossusCommand;
}
/** Service points describe structural contacts in world space. Motion,
 * transport, damage and commands are independent of the actual map mesh. */
export const REACH_ROUTE:Record<Work,Route>={
  bridge:{x:-205,z:0,y:32.2,state:'Building bridge',seconds:6,command:'crossing'},
  city:{x:0,z:24,y:32,state:'Clearing road',seconds:4.8,command:'clear'},
  gate:{x:380,z:0,y:59,state:'Breaching',seconds:8.5,command:'breach'}
};
const works=Object.keys(REACH_ROUTE) as Work[];
const bypass:Record<string,[number,number,string]>={
  C:[-205,88,'Southern saddle'],
  D:[0,-27,'Foundry tunnel'],
  E:[210,96,'Freight road'],
  F:[380,-76,'Northern pass'],
};
const workFor=(cmd:ColossusCommand)=>works.find(w=>REACH_ROUTE[w].command===cmd);
const dist=(a:{x:number;z:number},b:{x:number;z:number})=>Math.hypot(a.x-b.x,a.z-b.z);
const point=new Vector3();
const disabled=(u:IronColossus,p:Part)=>u.hp[p]<20;

// The foremost toes reach 25 m ahead of the hip. Keep the whole boarding
// disc and the third person camera outside the stride on both banks.
const palmForward=34, palmSide=23;

interface Trip {
  kind:Request;
  hand:0|1;
  from:Vector3;
  to:Vector3;
  start:Vector3;
  root:Vector3;
  requested:Soldier;
  passengers:Set<Soldier>;
  elapsed:number;
  seconds:number;
  phase:'approach'|'lower'|'board'|'carry'|'dock'|'release'|'withdraw';
  dismount:boolean;
  automatic:boolean;
  /** A fixed mooring at the Divide. The hand stays low until the chains resolve. */
  crossing?:boolean;
  returning?:boolean;
}
export class IronColossus {
  readonly pos=new Vector3();
  readonly destination=new Vector3();
  readonly deck=new Vector3();
  readonly ladder=new Vector3();
  readonly palms:[Vector3,Vector3]=[new Vector3(),new Vector3()];
  readonly look=new Vector3();
  readonly hp:Record<Part,number>={left:100,right:100,drive:100,core:100,deck:100,shield:100,bridge:100,sensor:100,armor:100};
  readonly sign:number;
  state:ColossusState='Dormant';
  yaw:number;
  speed=0;
  kneel=1;
  ramp=0;
  target=0;
  power=65;
  progress=0;
  active=false;
  shieldUntil=0;
  pulseAt=-Infinity;
  wardAt=-Infinity;
  nextScan=0;
  nextAssist=0;
  nextRescue=0;
  nextSabotage=0;
  repairUntil=0;
  repairLock=0;
  waiting=0;
  threats=0;
  escorts=0;
  support=0;
  transported=0;
  rescued=0;
  trips=0;
  completed=new Set<Work>();
  lifted=false;
  operation?:Operation;
  trip?:Trip;
  order?:{by:Soldier;cmd:ColossusCommand;until:number};
  constructor(public readonly team:number, x:number,y:number,z:number) {
    this.sign=team?-1:1;
    this.pos.set(x,y,z);
    this.look.set(x+55*this.sign,y+3,z);
    this.yaw=-this.sign*Math.PI/2;
    this.destination.copy(this.pos);
    this.deck.set(x,y+34,z);
    localPoint(this,this.ladder,-12,0,2);
    localPoint(this,this.palms[0],-21,10,-25);
    localPoint(this,this.palms[1],21,10,-25);
  }
}

/** One independent support controller per side. The world owns terrain changes
 * so a successful operation is shared by both sides and retained until reset. */
export class Colossus {
  assault?: SanctuaryAssault;
  readonly units:IronColossus[]=[];
  readonly platforms:ColossusPlatforms;
  private supportedSector=-1;
  private service=new WeakMap<Soldier,number>();
  private activity=new WeakMap<Soldier,number>();
  private surveyed=new WeakMap<Soldier,Set<string>>();
  constructor(private m:Match,public readonly symmetric:boolean) {
    this.platforms=new ColossusPlatforms(m);
    for(let team=0;team<(symmetric?2:1);team++) {
      const index=symmetric?(team?4:2):0;
      const def=m.objectives[m.chain[index]]?.def;
      // The resting feet stand 14 m either side of the hull. Leave the
      // camp road clear all the way from the squad's spawn into A.
      const sign=team?-1:1, x=(def?.x??0)-sign*(symmetric?-10:40);
      const z=(def?.z??0)-sign*(symmetric?15:23);
      const u=new IronColossus(team,x,m.terrain.heightAt(x,z),z);
      this.units.push(u);
      u.target=this.front(u);
      this.aim(u);
    }
  }
  unit(team:number):IronColossus|undefined { return this.units[team]; }
  riding(s:Soldier){return this.platforms.riders.has(s);}
  groundAt(x:number,z:number,feetY:number) {
    let floor=-Infinity;
    for(const u of this.units) floor=Math.max(floor,this.platforms.groundAt(u,x,z,feetY));
    return floor;
  }
  constrain(s:Soldier){this.platforms.constrain(s);}
  protect(s:Soldier) {
    if(this.assault?.turrets.seated && s===this.m.player)return this.assault.turrets.flight.active?.12:.45;
    const u=this.unit(s.team);
    return u && !this.assault?.chains.shieldLost && u.shieldUntil>this.m.time && !disabled(u,'shield') &&
      (this.riding(s)||dist(u.pos,s.pos)<38) ? .65 : 1;
  }
  private front(u:IronColossus) {
    const c=this.m.chain;
    for(let i=0;i<c.length;i++) {
      const j=c[u.team?c.length-i-1:i];
      if(this.m.objectives[j].owner!==u.team) return j;
    }
    return c[u.team?0:c.length-1]??0;
  }
  private open(u:IronColossus,w:Work) {return u.completed.has(w) || !!this.m.dyn.reach?.isOpen(w);}
  /** Captures become possible only when the support and the infantry arrive.
   * Control of a sector remains valid after the unit has gone on a rescue run. */
  ready(team:number,idx:number) {
    const u=this.unit(team), o=this.m.objectives[idx];
    if(!u || !o || !u.active) return false;
    const key=o.def.id;
    const chains=this.assault?.chains;
    if(chains?.blocked && chains.stage===key) return false;
    if(key==='C' && this.assault && (u.trip?.crossing || chains?.boarding || chains?.banner==='raising')) return false;
    if(key==='C' && !this.open(u,'bridge') && !team) return false;
    if(key==='D' && !this.open(u,'city')) return false;
    if(key==='E' && !team && !u.lifted) return false;
    if(key==='F' && !this.open(u,'gate') && !team) return false;
    return dist(u.pos,o.def)<85 || (idx===u.target && (this.supportedSector===idx || !!this.assault?.post));
  }
  private needs(u:IronColossus,w:Work) {
    if(this.open(u,w)) return false;
    const goal=this.m.objectives[u.target]?.def;
    if(!goal) return false;
    const r=REACH_ROUTE[w];
    if(w==='city' && goal.id==='D') return true;
    if(w==='bridge' && !u.team && goal.id==='C') return true;
    if(w==='gate' && !u.team && goal.id==='F') return true;
    return (goal.x-r.x)*(u.pos.x-r.x)<=0;
  }
  private nextWork(u:IronColossus) {
    for(let i=0;i<works.length;i++) {
      const w=works[u.team?works.length-1-i:i];
      if(this.needs(u,w)) return w;
    }
  }
  private liftNeeded(u:IronColossus) {
    return !u.team && !u.lifted && this.m.objectives[u.target]?.def.id==='E';
  }
  private pickupPoint(u:IronColossus) {
    if(u.trip) return u.trip.kind==='evac' || u.trip.kind==='ramp' ? undefined : u.trip.from;
    if(!u.team && this.m.objectives[u.target]?.def.id==='E') return {x:188,z:0};
    if(this.nextWork(u)==='bridge') return {x:-205-u.sign*38,z:0};
  }
  focus(s:Soldier) {
    const u=this.unit(s.team);
    if(!u || s.state!=='alive' || s.vehicle || this.riding(s)) return null;
    const task=this.assault?.chains.focus(s);
    if(task)return task;
    if(s.cls==='engineer' && (u.repairUntil>this.m.time || this.damaged(u)) && dist(s.pos,u.pos)<120)
      return u.ladder;
    const p=this.pickupPoint(u);
    if(p && (p.x-s.pos.x)*u.sign>-9 && s.id%3!==0 &&
       (!u.trip || u.trip.automatic || s.squad===u.trip.requested.squad) &&
       (!u.trip || ['approach','board','lower'].includes(u.trip.phase))) return p;
    if(u.order?.cmd==='regroup' && s.squad===u.order.by.squad) return u.pos;
    if(u.operation && s.id%3===0 && u.escorts<4) return u.ladder;
    return null;
  }
  private damaged(u:IronColossus) {return PARTS.some(p=>u.hp[p]<55);}
  private worst(u:IronColossus) {return PARTS.reduce((a,b)=>u.hp[a]<=u.hp[b]?a:b);}
  private inReach(s:Soldier,u:IronColossus) {
    return this.riding(s) || (dist(s.pos,u.pos)<34 && Math.abs(s.pos.y-u.pos.y)<12);
  }
  private canBoard(s:Soldier,u:IronColossus) {
    const t=u.trip;
    return t && !t.dismount && t.kind!=='evac' && t.phase==='board' && t.passengers.size<8 &&
      !this.riding(s) && !s.airborne && !s.climbing && u.palms[t.hand].distanceTo(s.pos)<6.45;
  }
  reason(s:Soldier,cmd:ColossusCommand):string {
    const m=this.m, u=this.unit(s.team), rider=this.platforms.riders.get(s);
    if(s.state==='dead' || s.vehicle || s.dragging || s.draggedBy || (s.state==='down' && cmd!=='evac')) return 'Infantry only';
    if(cmd==='sabotage') {
      const enemy=this.unit(1-s.team);
      if(!enemy) return 'No enemy Colossus';
      if(this.riding(s)||!this.inReach(s,enemy)) return 'Get within 34 m of enemy';
      return enemy.nextSabotage>m.time?'Power relay cooling':'';
    }
    if(!u) return 'Defending the Reach';
    if(!u.active && this.assault && cmd==='advance') return this.assault.status(m.objectives[0]);
    if(!u.active && cmd!=='advance' && cmd!=='repair') return 'Waiting for activation';
    if(cmd==='repair') return this.damaged(u)||u.power<90||u.hp[this.worst(u)]<100?'':'Systems healthy';
    if(cmd==='cover') return this.assault?.chains.shieldLost?'Shield arm pinned':disabled(u,'shield')?'Defenses disabled':u.power<16?'Low power':u.shieldUntil>m.time?'Cover active':'';
    if(cmd==='pickup' && this.canBoard(s,u)) return '';
    if(this.assault?.holding)return 'Fitting the wheel';
    if(this.assault?.chains.blocked)return 'Free the arm first';
    if(this.assault && u.target===2 && u.completed.has('bridge') && !this.assault.chains.stage)return 'Boarding at the Divide';
    if(this.assault?.chains.liftLost && (cmd==='pickup'||cmd==='lift'||cmd==='evac'||cmd==='ramp'))return 'Cross on foot · Palm pinned';
    if(u.trip || u.operation) return 'Operation in progress';
    if(cmd==='advance'||cmd==='hold'||cmd==='regroup'||cmd==='follow') {
      if(m.squads[s.team]?.[s.squad]?.leader!==s && !m.commanding && s.cls!=='leader') return 'Squad leader only';
      if(cmd==='follow' && rider) return 'Disembark first';
      return '';
    }
    const w=workFor(cmd);
    if(w) {
      if(this.assault && m.objectives[u.target].def.id!==({bridge:'C',city:'D',gate:'F'} as const)[w])return 'Outside sector';
      if(this.open(u,w)) return 'Route already open';
      if(this.nextWork(u)!==w && dist(u.pos,REACH_ROUTE[w])>80) return 'Outside sector';
      if(w==='bridge' && disabled(u,'bridge')) return 'Repair bridge gear';
    } else {
      if(rider && (cmd!=='ramp'||rider.surface!=='deck')) return 'Already aboard';
      if(cmd==='ramp' && !rider && disabled(u,'deck')) return 'Repair deck';
      if(cmd==='ramp' && !rider && disabled(u,'right')) return 'Repair starboard arm';
      if(!rider && dist(u.pos,s.pos)>170) return 'Get within 170 m';
    }
    return disabled(u,'left')&&disabled(u,'right')&&!rider?'Both arms disabled':'';
  }
  available(s:Soldier,cmd:ColossusCommand){return !this.reason(s,cmd);}
  command(s:Soldier,cmd:ColossusCommand) {
    const m=this.m, reason=this.reason(s,cmd);
    if(reason) { if(s.isPlayer) m.notice(reason); return false; }
    if(cmd==='sabotage') {
      const foe=this.units[1-s.team];
      foe.nextSabotage=m.time+24;
      foe.power=Math.max(0,foe.power-32);
      const p=foe.operation?.work==='bridge'?'bridge':foe.trip?'sensor':'drive';
      this.damage(foe,p,42,s);
      award(m,s,35,'Power disrupted');
      return true;
    }
    const u=this.units[s.team];
    if(cmd==='pickup' && this.canBoard(s,u)) {
      const t=u.trip!;
      this.platforms.attach(s,u,'palm',t.hand);
      t.passengers.add(s);
    } else if(cmd==='repair') {
      u.repairUntil=m.time+14;
      if(this.inReach(s,u)) this.serviceUnit(s,u);
    } else if(cmd==='cover') {
      u.shieldUntil=m.time+(s.cls==='crewman'?15:10);
      u.power-=15;
    } else if(cmd==='pickup'||cmd==='evac'||cmd==='lift'||cmd==='ramp') {
      if(!this.request(u,s,cmd,false)) return false;
    } else {
      u.order={cmd,by:s,until:m.time+(cmd==='hold'?35:22)};
      u.waiting=0;
      if(cmd==='advance' && !u.active) {
        u.state='Activating';
        u.progress=Math.max(.35,u.progress);
      }
    }
    if(s.isPlayer) m.notice('Colossus · '+COLOSSUS_COMMANDS.find(c=>c.id===cmd)!.label,true);
    return true;
  }

  rescueAction(s:Soldier) {
    const chains=this.assault?.chains;
    if(!chains || s.state!=='alive' || s.draggedBy || s.vehicle)return false;
    if(chains.leverAt(s)!==undefined)return true;
    const r=this.platforms.riders.get(s);
    return !!r && !r.unit.ramp && chains.sides[r.x<0?0:1].active && this.atProjector(s,r.unit);
  }
  interaction(s:Soldier):string {
    if(s.vehicle || s.state!=='alive'||s.dragging || s.draggedBy) return '';
    const u=this.unit(s.team);
    if(this.available(s,'sabotage')) return 'Disrupt enemy power';
    if(!u) return '';
    if(this.assault?.chains.leverAt(s)!==undefined)return 'Pull chain release';
    if(this.canBoard(s,u)) return 'Board lowered hand';
    const rider=this.platforms.riders.get(s);
    if(rider) {
      if(rider.surface!=='deck'||u.ramp>0) return '';
      if(rider.x<-3 && Math.abs(rider.z-2)<4) return 'Descend armor ladder';
      if(this.atProjector(s,u)) {
        const side=rider.x<0?0:1;
        if(this.assault?.chains.sides[side].active)return 'Snap '+(side?'right':'left')+' chain · 12 energy';
        if(this.assault?.chains.blocked)return '';
        return 'Fire ward pulse · 12 energy';
      }
      if(this.assault?.chains.blocked)return '';
      return this.available(s,'cover')?'Activate deck defenses':'';
    }
    if(this.assault && u.target===1 && dist(s.pos,u.pos)<90 && this.available(s,'ramp'))return 'Ride to the deck';
    if(!this.inReach(s,u)) return '';
    if(!u.active) return this.assault ? '' : 'Prime Colossus core';
    if(!disabled(u,'deck') && u.ladder.distanceTo(s.pos)<4) return 'Climb armor ladder';
    if((this.service.get(s)??0)>this.m.time) return '';
    if((s.cls==='engineer'||s.cls==='crewman') && u.hp[this.worst(u)]<100) return 'Restore '+PART_NAMES[this.worst(u)];
    if(s.cls==='support' && u.power<90) return 'Deliver energy cells';
    if(this.available(s,'pickup')) return 'Request squad pickup';
    return '';
  }
  interact(s:Soldier) {
    const hint=this.interaction(s);
    if(!hint) return false;
    if(this.available(s,'sabotage')) return this.command(s,'sabotage');
    const u=this.units[s.team],r=this.platforms.riders.get(s);
    const lever=this.assault?.chains.leverAt(s);
    if(lever!==undefined)return this.assault!.chains.release(lever,'lever');
    if(this.canBoard(s,u)) return this.command(s,'pickup');
    if(!r && this.assault && u.target===1 && dist(s.pos,u.pos)<90 && this.available(s,'ramp'))return this.command(s,'ramp');
    if(!u.active) {
      if((this.service.get(s)??0)>this.m.time) return false;
      u.state='Activating';u.progress=Math.min(1,u.progress+.35);
      this.service.set(s,this.m.time+4);
      award(this.m,s,20,'Core primed'); return true;
    }
    if(r) {
      if(r.x<-3 && Math.abs(r.z-2)<4) this.platforms.attach(s,u,'ladder');
      else if(this.atProjector(s,u)) {
        const m=this.m;
        u.power-=12;
        u.wardAt=u.pulseAt=m.time;
        const released=this.assault?.chains.release(r.x<0?0:1,'ward');
        let spotted=0;
        for(const q of m.enemiesOf(s.team)){
          if(q.state!=='alive'||q.vehicle||dist(q.pos,u.pos)>48)continue;
          q.spottedT=m.time;
          m.suppressSoldier(q,.85);
          spotted++;
        }
        if(!this.assault?.chains.shieldLost)u.shieldUntil=Math.max(u.shieldUntil,m.time+(s.cls==='crewman'?12:6));
        if(spotted)award(m,s,Math.min(spotted,5)*5,'Deck defense');
        if(!released)m.notice(spotted?'Ward pulse · '+spotted+' contacts':'Ward pulse · perimeter clear');
      }
      else return this.command(s,'cover');
    } else if(u.ladder.distanceTo(s.pos)<4 && !disabled(u,'deck')) this.platforms.attach(s,u,'ladder');
    else if((s.cls==='support'||s.cls==='engineer'||s.cls==='crewman') && this.serviceUnit(s,u)) return true;
    else return this.command(s,'pickup');
    return true;
  }

  /** Either forward tower can discharge the ward. Both share the same core. */
  wardReadyIn(u:IronColossus) {
    if(disabled(u,'shield') || u.power<12)return Infinity;
    return Math.max(0,(this.assault?u.wardAt:u.pulseAt)+18-this.m.time);
  }
  private atProjector(s:Soldier,u:IronColossus) {
    const r=this.platforms.riders.get(s);
    return r?.surface==='deck' && Math.abs(r.x)>3 && Math.abs(r.z+6)<3 &&
      this.wardReadyIn(u)===0;
  }

  private serviceUnit(s:Soldier,u:IronColossus) {
    const m=this.m;
    if((this.service.get(s)??0)>m.time) return false;
    if(s.cls==='support' && u.power<90) {
      u.power=Math.min(100,u.power+24);
      s.logistics+=10;
      award(m,s,15,'Energy delivered');
      this.service.set(s,m.time+12);
      for(const q of m.teams[s.team]) if(q.state==='alive' && q.pos.distanceToSquared(s.pos)<8**2) m.resupply(q);
      return true;
    }
    if((s.cls==='engineer'||s.cls==='crewman') && this.repair(s,1)) {
      this.service.set(s,m.time+2);
      return true;
    }
    return false;
  }
  repair(s:Soldier,dt:number) {
    const u=this.unit(s.team),m=this.m;
    if(!u || s.state!=='alive' || !(s.cls==='engineer'||s.cls==='crewman') || !this.inReach(s,u) || dt<=0) return false;
    const p=this.worst(u),old=u.hp[p];
    if(old>=100) return false;
    u.hp[p]=Math.min(100,old+dt*(s.cls==='engineer'?25:16)*(s.loot?.repair??1));
    m.fieldSupport(s,'repair',u.hp[p]-old);
    if(old<20 && u.hp[p]>=20) award(m,s,35,PART_NAMES[p]+' back online');
    else if(old<100 && u.hp[p]===100) award(m,s,8,'Maintenance');
    if((this.activity.get(s)??0)<=m.time) {
      m.ev.emit('repairSpark',{x:s.pos.x-Math.sin(s.yaw),y:s.pos.y+1,z:s.pos.z-Math.cos(s.yaw)});
      this.activity.set(s,m.time+.15);
    }
    return true;
  }

  /** Coarse animated volumes only. The same anchors power visible motion,
   * localized impacts and radial damage. Retain the nearer world/actor hit. */
  private volumes(u:IronColossus,visit:(p:Part,v:Vector3,r:number)=>void) {
    const h=33-u.kneel*8;
    visit('left',u.palms[0],6); visit('right',u.palms[1],6);
    for(const side of [-1,1]) {
      visit(side<0?'left':'right',localPoint(u,point,side*12,h,-16),6);
      for(const leg of [-17,17]) for(const lift of [.18,.53,.79])
        visit('drive',localPoint(u,point,side*12,h*lift,leg),5.9);
      visit('shield',localPoint(u,point,side*10,h+3,2),5);
    }
    visit('sensor',localPoint(u,point,0,h,-30),7);
    visit('bridge',localPoint(u,point,0,h-4,19),7);
    visit('armor',localPoint(u,point,0,h,-13),9.5);
    visit('core',localPoint(u,point,0,h-5,0),9);
    for(const z of [-11,0,11]) visit('deck',localPoint(u,point,0,h+6,z),6);
    // The lifted cabin sits above the ordinary deck volume. Its metal
    // cradle takes direct impacts as deck damage while the operator rides.
    const cabin=this.assault?.turrets.station;
    if(cabin?.deck && u.team===0){
      point.copy(cabin.pos);point.y+=1.05;
      visit('deck',point,1.76);
    }
  }
  trace(r:TraceResult,team:number,ox:number,oy:number,oz:number,dx:number,dy:number,dz:number) {
    const u=this.unit(1-team);
    if(!u || (ox-u.pos.x)**2+(oz-u.pos.z)**2>(r.t+86)**2) return;
    this.volumes(u,(p,v,radius)=>{
      const t=raySphere(ox,oy,oz,dx,dy,dz,v.x,v.y,v.z,radius);
      if(t>=r.t || t<.01) return;
      r.t=t; r.type='colossus'; r.part=u.team*PARTS.length+PARTS.indexOf(p);
      r.soldier=null; r.vehicle=null; r.head=false; r.mat=2;
      r.nx=(ox+dx*t-v.x)/radius;
      r.ny=(oy+dy*t-v.y)/radius;
      r.nz=(oz+dz*t-v.z)/radius;
    });
  }
  hit(part:number,dmg:number,by:Soldier) {
    const unit=this.unit(Math.floor(part/PARTS.length)),p=PARTS[part%PARTS.length];
    if(!unit || unit.team===by.team || !p) return;
    const shield=unit.shieldUntil>this.m.time && !disabled(unit,'shield');
    if (by.loot && !by.vehicle) dmg*=by.loot.plating(shield || p==='shield');
    this.damage(unit,p,dmg*(by.cls==='marksman'?.13:.085),by);
  }
  blast(x:number,y:number,z:number,dmg:number,by:Soldier|null,radius=8) {
    for(const u of this.units) {
      if(u.team===by?.team || dist({x,z},u.pos)>86+radius) continue;
      let best=radius, part:Part|undefined;
      this.volumes(u,(p,a,r)=>{
        const d=Math.hypot(x-a.x,y-a.y,z-a.z)-r;
        if(d<best) {part=p;best=d;}
      });
      if(part) this.damage(u,part,dmg*.19*clamp(1-best/radius,0,1),by);
    }
  }
  private damage(u:IronColossus,part:Part,amount:number,by:Soldier|null) {
    const m=this.m;
    if(!(amount>0) || !Number.isFinite(amount) || m.time<u.repairLock) return;
    const before=u.hp[part];
    const shield=u.shieldUntil>m.time && !disabled(u,'shield');
    u.hp[part]=Math.max(0,before-amount*(shield?.65:1)*(disabled(u,'armor')?1.4:1));
    if(before>=20 && disabled(u,part)) {
      if(by) award(m,by,35,PART_NAMES[part]+' disabled');
      if(m.player.team===u.team) m.notice('Repair needed · '+PART_NAMES[part]);
      u.repairUntil=m.time+12;
    }
  }

  private aim(u:IronColossus) {
    const goal=this.m.objectives[u.target]?.def;
    if(!goal) return;
    const w=workFor(u.order?.cmd??'advance')??this.nextWork(u);
    if(w && !this.open(u,w)) {
      const r=REACH_ROUTE[w];
      u.destination.set(r.x-u.sign*(w==='bridge'?49:40),r.y,r.z-12*u.sign);
    } else if(this.liftNeeded(u)) u.destination.set(168,32,-12);
    else {
      // Park behind the flag on the escort's flank. Reserve the actual
      // objective disk for infantry and the opposite flank for the rival.
      const x=goal.x-u.sign*28, z=goal.z-u.sign*(!this.symmetric && goal.id==='A'?23:15);
      u.destination.set(x,this.ground(u,x,z),z);
    }
  }
  private ground(u:IronColossus,x:number,z:number) {
    // A long wheelbase straddles the chasm. The aggregate support height
    // changes smoothly on the ledge even where the two front feet climb first.
    const y=(X:number)=>Math.abs(X+205)<=35 && Math.abs(z)<45 ? 32.2 : this.m.terrain.heightAt(X,z);
    return .4*y(x)+.3*y(x+17)+.3*y(x-17);
  }
  private move(u:IronColossus,dt:number,faceForward=false) {
    const dest=u.destination,p=u.pos,d=dist(dest,p),m=this.m;
    const speed=(disabled(u,'drive')?1.8:u.hp.drive<55?5.4:9.3)*(u.power<8?.46:1);
    const pace=d<.28?0:Math.min(speed,1.6+d);
    u.speed=damp(u.speed,pace,3,dt);
    if(d>.28) {
      let dx=(dest.x-p.x)/d, dz=(dest.z-p.z)/d;
      if(!faceForward && d>20) {
        // Anticipate a blocked foothold or nearby squad. Favor the clearer
        // side, with limited steering so a full blockade cannot strand us.
        const l=m.nav.isBlocked(p.x+dx*15+dz*9,p.z+dz*15-dx*9);
        const r=m.nav.isBlocked(p.x+dx*15-dz*9,p.z+dz*15+dx*9);
        let side=(Number(l)-Number(r))*.23;
        for(const q of m.teams[u.team]) {
          if(q.state==='dead'||this.riding(q)) continue;
          const x=q.pos.x-p.x,z=q.pos.z-p.z;
          if(Math.abs(x*dx+z*dz-17)>6) continue;
          const local=z*dx-x*dz;
          if(Math.abs(Math.abs(local)-12)<4) side-=Math.sign(local)*.11;
        }
        side=clamp(side,-.4,.4);
        const norm=Math.hypot(1,side);
        [dx,dz]=[(dx-dz*side)/norm,(dz+dx*side)/norm];
      }
      const step=Math.min(d,u.speed*dt);
      p.x+=dx*step; p.z+=dz*step;
      u.power=Math.max(0,u.power-.021*step);
      if(!faceForward && d>8) u.yaw=dampAngle(u.yaw,yawTo(dx,dz),1.8,dt);
    }
    if(faceForward || d<=8) u.yaw=dampAngle(u.yaw,-u.sign*Math.PI/2,2.7,dt);
    p.y=damp(p.y,this.ground(u,p.x,p.z),3,dt);
    return d<1;
  }
  private scan(u:IronColossus) {
    const m=this.m,team=m.teams[u.team];
    let guarding=false;
    u.escorts=u.threats=u.support=0;
    let casualty:Soldier|undefined,foe:Soldier|undefined;
    for(const s of team) {
      const d=dist(s.pos,u.pos);
      if(s.state==='down' && !s.draggedBy && !s.vehicle && !s.reviver && !this.riding(s) && d<55) casualty=s;
      if(s.state!=='alive'||d>68) continue;
      u.escorts++;
      if(d<34) {
        if(s.ai && !s.vehicle && (s.cls==='support'||s.cls==='engineer'||s.cls==='crewman')) this.serviceUnit(s,u);
        if((s.cls==='scout'||s.cls==='marksman') && !disabled(u,'sensor')) {
          u.support++;
          const key=m.objectives[u.target]?.def.id, route=bypass[key];
          if(route && !this.surveyed.get(s)?.has(key)) {
            const [x,z,label]=route;
            m.addMark(u.team,'note',x,m.terrain.heightAt(x,z)+2,z,s.name,label,90);
            if(!this.surveyed.has(s)) this.surveyed.set(s,new Set());
            this.surveyed.get(s)!.add(key);
            award(m,s,15,'Route surveyed · '+label);
          }
        }
        if((s.cls==='crewman' && this.riding(s)) || s.cls==='support') guarding=true;
      }
    }
    let nearest=disabled(u,'sensor')?40:105;
    for(const s of m.enemiesOf(u.team)) {
      if(s.state!=='alive') continue;
      const d=dist(s.pos,u.pos);
      if(d<nearest) {nearest=d;foe=s;}
      if(d<65) u.threats++;
      if(s.ai && !s.vehicle && d<29 && s.cls==='engineer' && m.time>=u.nextSabotage)
        this.command(s,'sabotage');
      if(u.support && d<55 && !disabled(u,'sensor')) s.spottedT=m.time;
    }
    if(foe) {
      u.look.copy(foe.pos);
      if(!this.assault?.chains.shieldLost && guarding && u.threats && u.power>12) u.shieldUntil=Math.max(m.time+1,u.shieldUntil);
      if(!this.assault?.chains.shieldLost && u.threats && u.power>30 && u.shieldUntil<m.time-10 && !disabled(u,'shield')) {
        u.shieldUntil=m.time+5; u.power-=8;
      }
    } else if(!u.active && m.player.team===u.team) u.look.copy(m.player.pos);
    else u.look.copy(u.destination);
    if(casualty && u.active && !u.trip && !u.operation && !u.order && !this.assault?.holding &&
       !this.assault?.chains.blocked && !this.assault?.chains.liftLost &&
       !this.nextWork(u) && !this.liftNeeded(u) && m.time>=u.nextRescue && !disabled(u,'sensor') &&
       (casualty.isPlayer || u.escorts>=3 && u.speed<1)) {
      if(this.request(u,casualty,'evac',true)) u.nextRescue=m.time+74;
    }
    u.nextScan=m.time+(dist(m.player.pos,u.pos)>320?.85:.35);
  }
  private recover(u:IronColossus,dt:number) {
    const m=this.m;
    const low=disabled(u,'core') || disabled(u,'drive') || u.power<3;
    const recharge = this.assault ? 1.6 : u.speed>2 ? .06 : .39;
    u.power=Math.min(100,u.power+dt*(u.power<12?2.5:recharge));
    for(const p of PARTS) {
      const was=disabled(u,p);
      // Emergency bypass reaches partial functionality without a specialist.
      // Only the crew can finish a repair in contested ground.
      if(was || u.hp[p]<42 || !u.threats && u.hp[p]<68) {
        const rate=was?(this.assault?5:2.7):u.repairUntil>m.time?2.1:.43;
        u.hp[p]=Math.min(100,u.hp[p]+rate*dt);
        if(was && !disabled(u,p)) u.repairLock=m.time+6;
      }
    }
    return low;
  }
  private seek(u:IronColossus,dt:number) {
    const m=this.m, order=u.order;
    this.aim(u);
    if(order?.cmd==='hold') { u.state='Holding';u.speed=0; return; }
    if(order && (order.cmd==='follow'||order.cmd==='regroup')) {
      if(order.by.state==='dead' || this.riding(order.by)) {u.order=undefined;return;}
      const a=order.by.pos;
      u.destination.set(a.x-u.sign*16,a.y,a.z-u.sign*17);
      u.state=order.cmd==='regroup'?'Regrouping':'Following';
      this.move(u,dt); return;
    }
    const w=workFor(order?.cmd??'advance')??this.nextWork(u);
    const distance=dist(u.destination,u.pos);
    u.waiting+=dt;
    if(!order && !u.escorts && distance>14 && u.waiting<6) {
      u.state='Waiting for infantry';u.speed=0;return;
    }
    u.state='Advancing';
    if(!this.move(u,dt,distance<22)) return;
    if(w && !this.open(u,w)) {
      if(w==='bridge' && disabled(u,'bridge') || disabled(u,'left')&&disabled(u,'right')) {
        u.state='Requesting repairs';return;
      }
      if(!u.escorts && distance<1 && u.waiting<12) { u.state='Waiting for infantry';return; }
      // Only one arm can own the structure. In a duel the other unit guards
      // the contested approach and resumes as soon as the lane changes.
      if(this.unit(1-u.team)?.operation?.work===w) { u.state='Defending'; return; }
      u.operation={work:w,time:0,contact:false,start:u.palms[disabled(u,'right')?0:1].clone(),requested:order?.by};
      u.order=undefined;
      u.state=REACH_ROUTE[w].state;
      return;
    }
    if(this.liftNeeded(u)) {
      const q=m.teams[u.team].find(s=>s.ai && !this.riding(s) && !s.vehicle && s.state==='alive' && dist(s.pos,{x:188,z:0})<18);
      if(q && this.request(u,q,'lift',true)) return;
      if(u.waiting<32) { u.state='Waiting for infantry';return; }
      // A squad which took the bypass can claim the high pad. The unit will
      // offer the lift again as soon as stragglers reach its lower platform.
      if(m.teams[u.team].some(s=>s.state==='alive' && s.pos.x>214)) u.lifted=true;
      else if(u.waiting>44) u.lifted=true;
      return;
    }
    if(u.shieldUntil>m.time) u.state='Protecting';
    else u.state=u.threats?'Defending':'Waiting for infantry';
    if(m.time>=u.nextAssist && !u.order && !this.assault?.chains.liftLost) {
      const goal=m.objectives[u.target]?.def;
      if(!goal) return;
      // Return for squads held up on the near bank, even after deployment.
      const q=m.teams[u.team].find(s=>s.ai && !s.vehicle && !this.riding(s) && s.state==='alive' &&
        (goal.id==='C' && Math.abs(s.pos.x+205+u.sign*40)<13 && Math.abs(s.pos.z)<10 ||
         goal.id==='E' && !u.team && dist(s.pos,{x:188,z:0})<12));
      if(q && this.request(u,q,goal.id==='E'?'lift':'pickup',true)) u.nextAssist=m.time+19;
    }
  }
  private operate(u:IronColossus,dt:number) {
    const op=u.operation!,r=REACH_ROUTE[op.work],m=this.m;
    const bridge=op.work==='bridge',gate=op.work==='gate';
    u.state=r.state;
    u.speed=0;
    if(this.open(u,op.work)) {u.operation=undefined;u.progress=0;return;}
    const impaired=bridge && disabled(u,'bridge') || disabled(u,'left')&&disabled(u,'right');
    if(impaired) {u.state='Requesting repairs';return;}
    const opposed=u.threats>u.escorts && !u.support;
    const rate=(opposed?.48:1)*(u.escorts>2?1.15:1)*(u.hp.core<55?.74:1);
    op.time+=dt*rate;
    const t=u.progress=clamp(op.time/r.seconds,0,1);
    const contact=bridge?.41:.62;
    const f=smoothstep(contact,1,t);
    const palm=u.palms[disabled(u,'right')?0:1];
    const reach=bridge?30-f*19:gate?4:3;
    u.look.set(r.x,r.y+(gate?11:1),r.z);
    point.set(r.x-u.sign*reach,r.y+(gate?11:bridge?1.4:2.5),r.z);
    palm.copy(op.start).lerp(point,smoothstep(.08,contact,t));
    palm.y+=Math.sin(Math.min(1,t/contact)*Math.PI)*(gate?11:5);
    if(t>=contact) {
      m.dyn.reach?.progress(op.work,f);
      if(!op.contact) {
        op.contact=true;
        m.ev.emit('smoke',{x:palm.x,y:palm.y,z:palm.z});
        m.ev.emit('repairSpark',palm);
      }
    }
    if(t<1) return;
    m.dyn.reach?.open(op.work);
    m.dyn.navDirty=true;
    u.completed.add(op.work);
    if(!bridge) {
      for(const section of m.dyn.sections)
        if(section.stage<3 && dist(section,r)<10 && section.kind!=='span') m.damageSection(section,3);
      for(const b of m.dyn.breakables) if(b.alive && dist(b,r)<10) m.breakProp(b);
      m.ev.emit('explosion',{x:r.x,y:r.y+3,z:r.z,r:gate?14:8,big:true});
    }
    if(m.player.team===u.team) m.notice(bridge?'Crossing deployed':gate?'Gate breached':'Street opened',true);
    for(const s of m.teams[u.team]) if(s.state==='alive' && (dist(s.pos,u.pos)<55||s===op.requested))
      award(m,s,s===op.requested?60:25,'Escort · '+r.state);
    u.power=Math.max(0,u.power-(gate?18:11));
    u.operation=undefined;u.progress=0;u.waiting=0;
    if(bridge && !this.assault) {
      const q=m.teams[u.team].find(s=>s.ai && !this.riding(s) && !s.vehicle && s.state==='alive' &&
        dist(s.pos,{x:r.x-u.sign*39,z:r.z})<15);
      if(q && this.request(u,q,'pickup',true)) u.nextAssist=m.time+30;
    }
  }

  /** Moor the hand before the traps close. It is a normal moving platform,
   * but its pickup point must not follow a volunteer off the near bank. */
  private moor(u:IronColossus) {
    const m=this.m, chains=this.assault!.chains;
    const from=landing(m,-245,0,undefined,10,32),to=landing(m,-165,0,undefined,18,32);
    if(!from || !to)return;
    u.order=undefined;
    u.speed=0;
    u.trip={kind:'pickup',hand:1,from,to,start:u.palms[1].clone(),root:u.pos.clone(),
      requested:chains.volunteer??m.player,passengers:new Set(),elapsed:0,seconds:0,
      phase:'lower',dismount:false,automatic:true,crossing:true};
    u.nextAssist=m.time+60;
  }

  private request(u:IronColossus,s:Soldier,kind:Request,automatic:boolean) {
    const m=this.m, sign=u.sign, goal=m.objectives[u.target]?.def;
    if(!goal || u.trip || u.operation) return false;
    const dismount=this.riding(s);
    const hand=disabled(u,'right') && kind!=='ramp'?0:1;
    const from=s.pos.clone();
    let x=goal.x, z=goal.z;
    const pad=goal.id==='E' && !u.team && s.pos.x<211 && s.pos.x>105;
    if(kind==='evac') {
      // Prefer a rear aid post in range, otherwise carry to the quietest
      // supported ground on the friendly side of the line.
      x=from.x-sign*44; z=from.z;
      let best=Infinity;
      for(const p of m.dyn.fixtures) if(p.kind==='cabinet' && (from.x-p.x)*sign>10 && dist(from,p)<82) {
        const d=dist(from,p);
        if(d<best) {best=d;x=p.x;z=p.z;}
      }
      if(best===Infinity) {
        for(const side of [0,20,-20,38,-38]) {
          const pos={x,z:from.z+side};
          const risk=m.enemiesOf(s.team).reduce((n,q)=>n+(q.state==='alive' && dist(pos,q.pos)<44?1:0),0);
          if(risk<best) {best=risk;z=pos.z;}
        }
      }
    } else if(kind==='ramp') {
      x=u.pos.x+sign*palmForward; z=u.pos.z+sign*palmSide;
    } else if(pad || kind==='lift' && !u.team && Math.abs(from.x-190)<55) {
      x=227;z=0;
    } else if(Math.abs(from.x+205)<85 && (from.x+205)*sign<0 && (goal.x+205)*sign>0) {
      x=-205+sign*40;z=0;
    } else {
      const length=Math.max(1,dist(from,goal));
      const scale=Math.min(.93,85/length);
      x=from.x+(goal.x-from.x)*scale;
      z=from.z+(goal.z-from.z)*scale;
      // A lift may target an elevated flank even outside the citadel.
      if(kind==='lift') {
        let highest=m.terrain.heightAt(x,z);
        for(const d of [25,45,68]) for(const side of [-26,0,26]) {
          const X=from.x+d*sign,Z=from.z+side,Y=m.terrain.heightAt(X,Z);
          if(Y>highest && !m.nav.isBlocked(X,Z)) {x=X;z=Z;highest=Y;}
        }
      }
    }
    // An intact city barricade or iron door cannot be bypassed by commanding
    // a transfer through the wall. Deliver the passengers to the approach.
    for(const key of ['city','gate'] as const) {
      const w=REACH_ROUTE[key];
      if(!this.open(u,key) && (x-w.x)*(from.x-w.x)<0) {
        x=w.x+Math.sign(from.x-w.x)*12; z=w.z;
      }
    }
    const to=landing(m,x,z,undefined,32);
    if(!to) {
      if(s.isPlayer) m.notice('No safe landing · move along the approach');
      return false;
    }
    if(s.state==='down') s.stabT=m.time+8;
    u.order=undefined;
    u.trip={kind,hand,from,to,start:u.palms[hand].clone(),root:u.pos.clone(),requested:s,
      passengers:new Set(),elapsed:0,seconds:0,phase:'approach',dismount,automatic};
    u.state=kind==='evac'?'Emergency extraction':kind==='lift'?'Lifting':kind==='ramp'?'Deploying ramp':'Transporting';
    u.progress=0;
    return true;
  }
  private transport(u:IronColossus,dt:number) {
    const t=u.trip!,m=this.m,s=t.requested,palm=u.palms[t.hand],ramp=t.kind==='ramp';
    const side=t.hand?1:-1;
    const next=(phase:Trip['phase'])=>{ t.phase=phase;t.elapsed=0;t.start.copy(palm); };
    const finish=()=>{ u.trip=undefined; u.progress=0; u.ramp=0; u.speed=0; u.waiting=0; };
    t.elapsed+=dt;
    if(t.phase==='approach') {
      if(s.state==='dead'||s.vehicle||s.draggedBy || t.elapsed>30) { finish();return; }
      if(s.state==='down') s.stabT=m.time+3;
      if(!t.dismount) {
        t.from.copy(s.pos);
        if(!t.automatic && dist(t.from,t.to)>125) { finish();return; }
        u.destination.set(clamp(t.from.x-palmForward*u.sign,-MAP_HALF+25,MAP_HALF-25),t.from.y,t.from.z-palmSide*u.sign*side);
        if(!this.move(u,dt,true)) return;
      }
      u.speed=0;
      t.root.copy(u.pos);
      u.destination.copy(t.to);
      next('lower');
    } else if(t.phase==='lower') {
      const f=smoothstep(0,2.2,t.elapsed);
      if(t.dismount) {
        localPoint(u,point,17.5,u.deck.y-u.pos.y,-13);
        u.ramp=f;
      } else {
        point.copy(t.from); point.y+=.15;
      }
      palm.copy(t.start).lerp(point,f);
      u.progress=.18*f;
      if(f>=1) next(t.dismount?'dock':'board');
    } else if(t.phase==='board') {
      palm.copy(t.start);
      const chains=t.crossing?this.assault?.chains:undefined;
      if(chains?.phase==='resolved' && chains.liftLost) {
        // Everyone steps off at the original lip before the arm withdraws.
        t.to.copy(t.from);
        t.returning=true;
        next('release');
        return;
      }
      if(chains?.volunteer)t.requested=chains.volunteer;
      for(const q of t.passengers)if(!this.riding(q))t.passengers.delete(q);
      for(const q of m.teams[u.team]) {
        if(this.riding(q)||q.state==='dead'||q.vehicle||q.draggedBy||q.dragging||q.climbing || q.airborne) continue;
        if(q.isPlayer && chains)continue; // player chooses whether to board
        if(q!==s && (q.isPlayer || q.state==='alive' && (t.kind==='evac' || q.squad!==s.squad && !t.automatic))) continue;
        if(dist(q.pos,palm)>6.45 || Math.abs(q.pos.y-palm.y)>2.6) continue;
        if(chains && t.passengers.size>=6 && q!==t.requested)continue;
        if(t.passengers.size>=8) break;
        this.platforms.attach(q,u,'palm',t.hand);
        t.passengers.add(q);
      }
      if(chains && (chains.blocked || chains.boarding)) {
        t.elapsed=0;
        return;
      }
      // Leave time to reach the hand even if the requester was still moving as it lowered.
      const nearby=m.player.team===u.team && m.player.state==='alive' && !this.riding(m.player) &&
        t.kind!=='evac' && dist(m.player.pos,palm)<18;
      if(t.elapsed<(nearby?4:1.45)) return;
      if(!chains && s.isPlayer && !t.passengers.has(s)) m.notice('Missed pickup · stay by the lowered hand');
      if(!t.passengers.size) { finish();return; }
      t.seconds=ramp?4:Math.max(4.5,dist(t.from,t.to)/10);
      next('carry');
    } else if(t.phase==='carry') {
      const f=smoothstep(0,t.seconds,t.elapsed);
      if(ramp && !t.dismount) {
        localPoint(u,point,17.5,u.deck.y-u.pos.y,-13);
        palm.copy(t.start).lerp(point,f);
        u.ramp=smoothstep(.55,1,f);
      } else {
        const x=t.to.x-u.sign*palmForward,z=t.to.z-u.sign*palmSide*side;
        const oldX=u.pos.x,oldZ=u.pos.z;
        if(!ramp) {
          u.pos.set(lerp(t.root.x,x,f),lerp(t.root.y,this.ground(u,x,z),f),lerp(t.root.z,z,f));
          u.speed=dist({x:oldX,z:oldZ},u.pos)/dt;
        }
        palm.copy(t.start).lerp(t.to,f);
        palm.y+=(ramp?3:Math.min(22,12+dist(t.from,t.to)*.11))*Math.sin(Math.PI*f)+.12*f;
        u.ramp=ramp?1-smoothstep(0,.4,f):0;
      }
      u.progress=.19+.75*f;
      if(f>=1) next(ramp && !t.dismount?'dock':'release');
    } else if(t.phase==='dock') {
      localPoint(u,palm,17.5,u.deck.y-u.pos.y,-13);
      u.ramp=1;
      if(t.dismount) for(const [q,r] of this.platforms.riders) if(r.unit===u && r.surface==='deck') t.passengers.add(q);
      const f=clamp(t.elapsed/1.65,0,1);
      this.platforms.ramp(u,f,!t.dismount,t.hand);
      if(f<1) return;
      if(t.dismount) {t.seconds=4;next('carry');}
      else { if(s.isPlayer) m.notice('On deck · ramp to return',true); finish(); }
    } else if(t.phase==='withdraw') {
      // Slide clear of the disembarked squad before lifting the wrist. The
      // fingers and the third person camera must not pass through one another.
      const f=smoothstep(0,1.1,t.elapsed);
      palm.copy(t.start);
      palm.x-=u.sign*14*f;
      palm.z+=u.sign*side*12*f;
      palm.y-=.6*f;
      if(f>=1)finish();
    } else {
      palm.copy(t.start);
      u.speed=0;
      if(t.elapsed<.45) return;
      let pending=false;
      for(const q of t.passengers) {
        if(!this.riding(q)) continue;
        if(!this.platforms.disembark(q,t.to)) {pending=true;continue;}
        if(!t.returning)u.transported++;
        if(q.state==='down' && t.kind==='evac') {
          const medic=m.teams[u.team].find(p=>p.cls==='medic' && p.state==='alive' && dist(p.pos,q.pos)<12);
          m.revive(q,medic??q);
          u.rescued++;
          if(s!==q) award(m,s,50,'Emergency extraction');
        }
      }
      if(pending) {
        // The pad was completely blocked after pickup. Divert to free
        // ground with the team still secured to the palm.
        const other=landing(m,t.to.x,t.to.z,undefined,90);
        if(other) { t.to=other;t.root.copy(u.pos);t.seconds=6;next('carry'); }
        return;
      }
      if(!ramp && !t.returning) {
        u.trips++;
        if(t.kind==='lift' && t.to.x>=215 && t.from.x<211) u.lifted=true;
        award(m,s,10+5*t.passengers.size,'Squad transport');
        u.power=Math.max(0,u.power-6);
      }
      next('withdraw');
    }
  }
  private animate(u:IronColossus,dt:number) {
    const m=this.m;
    const chains=this.assault?.chains;
    const resting=!u.active?1-u.progress:u.state==='Requesting repairs'||u.state==='Recovering'||
      chains?.phase==='slipping'||chains?.phase==='lost'?1:0;
    u.kneel=damp(u.kneel,resting,2.4,dt);
    u.deck.copy(u.pos);u.deck.y+=42-8*u.kneel;
    const lastY=u.ladder.y;
    localPoint(u,u.ladder,-12,0,2);
    // The access ladder travels with the chassis over the Divide. It cannot
    // extend to the riverbed or snap a climber up the citadel's cliff.
    const bottom=Math.max(u.pos.y-1,m.terrain.heightAt(u.ladder.x,u.ladder.z));
    u.ladder.y=lastY+clamp(bottom-lastY,-10*dt,10*dt);
    for(const hand of [0,1] as const) {
      if(u.trip?.hand===hand && u.trip.phase!=='approach' || u.operation && hand===(disabled(u,'right')?0:1)) continue;
      if(hand===1 && this.assault?.holding && this.assault.parked) {
        reachFittingPalm(u,this.assault.holdProgress,u.palms[hand]);
        continue;
      }
      const side=hand?1:-1,cycle=Math.sin(m.time*(u.speed>.2?1.35:.72)+hand*Math.PI);
      const guard=u.shieldUntil>m.time;
      if(chains?.sides[hand].active) localPoint(u,point,side*23,5+cycle*.35,-28);
      else if(hand===0 && guard && chains && (u.target===1 || u.target===2))
        localPoint(u,point,-11,22+cycle*.7,-34);
      else localPoint(u,point,side*(guard?15:21), (guard?9:16)-u.kneel*6+cycle*.7,
        (guard?-30:-25)+cycle*(u.speed>.2?3:1));
      u.palms[hand].lerp(point,1-Math.exp(-dt*2.2));
    }
  }
  update(dt:number) {
    if(!(dt>0) || this.m.over) return;
    const m=this.m;
    m.dyn.reach?.update(dt);
    for(const u of this.units) {
      const target=this.front(u);
      if(target!==u.target) { u.target=target;u.waiting=0;u.order=undefined;this.supportedSector=-1; }
      if(u.order && m.time>=u.order.until) u.order=undefined;
      const chains=this.assault?.chains;
      chains?.tick(dt);
      if(chains?.stage==='C' && chains.phase==='warning' && !u.trip && !u.operation)this.moor(u);
      if(chains?.shieldLost)u.shieldUntil=0;
      else if(chains && (target===1 && u.pos.x>-535 || chains.stage==='C' && (chains.blocked || u.trip?.crossing || chains.phase==='resolved')))
        u.shieldUntil=Math.max(u.shieldUntil,m.time+1);
      if(m.time>=u.nextScan) this.scan(u);
      const low=this.recover(u,dt);
      if(!u.active) {
        if(this.assault ? this.assault.inside(m.objectives[0]) : u.escorts || m.time>7 || u.state==='Activating') {
          u.state='Activating';
          u.progress+=dt*(u.escorts>=3?.25:.18);
          if(u.progress>=1) {
            u.active=true;u.progress=0;u.state='Advancing';
            if(u.team===m.player.team) m.notice('Iron Colossus online',true);
          }
        }
      } else if(u.trip) {
        if(u.trip.crossing)u.state=chains?.blocked?'Pinned':'Transporting';
        this.transport(u,dt);
      } else if(this.assault?.holding) {
        // The final pose is relative to a fixed axle. No follow order,
        // rescue or disabled drive may drag the wheel away mid-install.
        this.aim(u);
        if(!this.assault.parked) {
          u.state='Advancing';
          this.move(u,dt,true);
        } else {
          u.speed=0;
          u.yaw=dampAngle(u.yaw,-Math.PI/2,4,dt);
          u.state=this.assault.complete?'Spillway open':chains?.blocked?'Pinned':'Fitting the wheel';
          u.look.set(598,109,0);
        }
      } else if(chains?.blocked) {
        u.state=chains.phase==='warning'?'Guarding the crossing':'Pinned';
        u.speed=0; u.order=undefined;
      }
      else if(low) {
        u.state=u.escorts?'Recovering':'Requesting repairs';u.speed=0;
      } else if(u.operation) this.operate(u,dt);
      else this.seek(u,dt);
      // The guided assault has one irreversible front. Once support arrives,
      // an automatic rescue or return crossing must not re-lock that sector.
      if(this.assault && this.ready(u.team,target)) this.supportedSector=target;
      this.animate(u,dt);
    }
    this.platforms.update(dt);
    this.assault?.turrets.tick(dt);
  }
}
