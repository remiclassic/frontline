import { network } from './Watch';
import { ironTarget } from './Modes';
import { HQ, MAP_HALF } from '../world/Layout';
import { BUILD, FOB_MAX_SUPPLY, FOB_SPAWN_COST, FOB_COST, FOB_MAX, DIFFICULTY } from '../config';
import { rand } from '../core/math';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

export interface SquadPlan { obj: number; stance: 'attack' | 'defend'; }
export type Posture = 'push' | 'balanced' | 'hold';
export type CmdKind = 'attack' | 'defend' | 'move' | 'vehicle' | 'build' | 'supply';
export interface RouteStep {
  kind: 'attack' | 'defend' | 'move'; obj: number; x: number; z: number; text: string;
}
export const ROUTE_LIMIT = 6;
/** An order given by the player from the command post. It overrides the planner for one unit until it is done, expires or is cancelled. */
export interface CmdOrder {
  id: number; kind: CmdKind; squad: number; vehicle: Vehicle | null; obj: number; x: number; z: number;
  t0: number; ackT: number; state: 'sent' | 'acknowledged' | 'complete' | 'expired' | 'cancelled' | 'failed';
  unit: string; text: string; note: string;
  heldSince?: number;
}
/** How long an order stands before the squad goes back to the planner. */
export const ORDER_LIFE = 300;

/**
 * One per team. Reads the battlefield every few seconds and hands each AI squad an objective and a stance,
 * appoints squad leaders, and sends the supply truck out to build and restock outposts.
 */
export class Commander {
  plan: SquadPlan[] = [];
  leaders: (Soldier | null)[] = [];
  posture: Posture = 'balanced';
  /** what the commander last did, for the debug overlay */
  log = '';
  private t = 0;
  /** a supply run waiting for a driver: the next soldier to deploy at headquarters takes it */
  errand: { truck: Vehicle; job: 'fob' | 'supply'; tx: number; tz: number } | null = null;
  private logiT = rand(14, 22);
  private period: number;
  /** standing player orders, by squad number */
  orders: (CmdOrder | null)[] = [];
  /** Future legs do not start their acknowledgement or expiry clocks until dispatched. */
  queues: RouteStep[][] = [];
  /** orders to vehicle crews and supply trucks that are still being carried out */
  unitOrders: CmdOrder[] = [];
  /** every order given this battle, newest first */
  history: CmdOrder[] = [];
  /** auto-assist: the planner keeps directing squads that have no order of their own */
  auto = true;
  private nextOrder = 1;
  /** parked vehicles waiting for a crew to carry out an order */
  pendingCrew: { v: Vehicle; obj: number }[] = [];
  private focus: number;

  constructor(private m: Match, public team: number) {
    const d = m.battle.difficulty;
    const ai = team !== m.opts.playerTeam;
    // a sharper enemy commander reacts faster and masses squads on one point
    this.period = !ai ? 6 : d === 'casual' ? 12 : d === 'veteran' ? 4 : 6;
    this.focus = !ai ? 1 : d === 'veteran' ? 2 : 1;
    void DIFFICULTY;
  }

  private squads(): Soldier[][] {
    const out: Soldier[][] = [];
    for (const s of this.m.teams[this.team]) (out[s.squad] ??= []).push(s);
    return out;
  }

  // Shared, capped team budget. Each match owns its deliveries and cooldown.
  favour=60;
  readyAt=0;
  parcel?:{id:number;due:number};

  get relays() {
    return network(this.m,this.team).online.length;
  }

  deliveryPending(x:number,z:number){
    const inbound=(q:{job?:string;tx?:number;tz?:number})=>q.job==='supply'&&q.tx===x&&q.tz===z;
    return !!(this.errand&&this.errand.truck.alive&&inbound(this.errand))||
      this.m.vehicles.some(v=>v.alive&&v.team===this.team&&v.driver&&v.ai&&inbound(v.ai));
  }

  /** Resolve on demand. No resources or jobs change while checking button availability. */
  private dispatchSupport(kind:'medical'|'engineering'|'recovery',send:boolean,automatic=false):string {
    const m=this.m,t=m.time;
    if(m.over)return 'Match ended';
    if(t<this.readyAt)return 'Support recharging';
    if(this.favour<25)return 'Earn more favour';
    const medical=kind==='medical', engineer=kind==='engineering';
    const targets=medical?m.teams[this.team].filter(p=>p.state==='down'&&!p.aid&&!p.vehicle&&!p.reviver&&!p.draggedBy&&!m.tasks.owner(p)):
      m.vehicles.filter(v=>v.alive&&v.team===this.team&&!v.occupied&&!v.convoy&&!m.tasks.owner(v)&&
        !m.vehicles.some(r=>r.tow===v)&&(engineer?v.hp<v.spec.hp*0.75||v.mob<1||v.eqp<1:v.hp<v.spec.hp||v.mob<1||v.eqp<1));
    if(!targets.length)return medical?'No unassigned casualty':'No eligible damaged vehicle';
    let best=Infinity,choice:{s:Soldier;target:Soldier|Vehicle;ride?:Vehicle;path?:number[]}|undefined;
    let searches=0;
    for(const s of m.teams[this.team]){
      if(!s.ai||s.ai.passive||s.state!=='alive'||s.dragging||s.climbing||m.tasks.jobs.has(s))continue;
      if(engineer&&(s.vehicle||s.cls!=='engineer'))continue;
      if(s.vehicle&&this.unitOrders.some(o=>o.vehicle===s.vehicle))continue;
      const ride=engineer?undefined:m.vehicles.find(v=>v.team===this.team&&v.alive&&!v.gunOut&&
        (medical?v.spec.heal>0:v.variant==='recovery')&&
        (v.driver===s&&v.ai&&!v.ai.job&&!v.passengers||!s.vehicle&&!v.occupied&&!m.tasks.owner(v)&&t>=v.noBoardT&&m.canBoard(s,v)));
      if(!engineer&&!ride)continue;
      for(const target of targets){
        if(!m.tasks.available(s,target,t)||kind==='recovery'&&!m.recoverable(ride!,target as Vehicle))continue;
        const d=(ride?.pos??s.pos).distanceTo(target.pos);
        if(d>=best || d>=(medical?165:engineer?110:285))continue;
        let path:number[]|undefined,score=d;
        if(automatic && medical && ride && 'downT' in target){
          // Even an unobstructed trip at maximum speed must reach the care
          // radius before the patient expires. Leave manual requests alone.
          const available=target.downT+Math.max(0,target.stabT-t);
          const speed=ride.spec.maxSpeed*ride.mobF;
          if(d>8+available*speed)continue;
          // Roads can run in the opposite direction from the pickup point.
          // Compare actual route lengths, keeping a small bounded planning cost.
          if(d>18){
            if(searches++>=2)continue;
            path=m.nav.findPath(ride.pos.x,ride.pos.z,target.pos.x,target.pos.z,true);
            if(m.nav.lastPartial||!path.length)continue;
            let x=ride.pos.x,z=ride.pos.z,travel=0;
            for(let i=0;i<path.length;i+=2){
              travel+=Math.hypot(path[i]-x,path[i+1]-z);
              x=path[i];z=path[i+1];
            }
            score=travel+Math.hypot(target.pos.x-x,target.pos.z-z);
            if(score>8+available*speed)continue;
          }
        }
        if(score<best){best=score;choice={s,target,ride,path};}
      }
    }
    if(!choice)return engineer?'No engineer in reach':medical?'No crewed medical transport nearby':'No recovery crew nearby';
    if(!send)return '';
    if(!engineer)m.tasks.support[medical?'transport':'recovery'].opportunities++;
    const {s,target,ride}=choice;
    if(ride&&!ride.driver&&!m.ai.crew(s,ride,Math.max(0,s.ai!.goal)))return 'Crew unavailable';
    if(!m.tasks.reserve(s,target,medical?'transport':kind,100,t))return 'Assignment unavailable';
    s.ai!.thinkT=s.ai!.repathT=0;
    if(ride?.ai){
      const a=ride.ai;
      // Reset route decisions, not the driver's physical displacement sample.
      // A new assignment does not free a van already wedged in traffic.
      a.path=choice.path??[];a.detour=false;a.pi=a.fails=a.backT=0;
      a.repathT=choice.path?t+3:0;
      a.dx=choice.path?target.pos.x:1e9;a.dz=target.pos.z;
      a.navVersion=m.nav.vehicleVersion;
    }
    this.favour-=25;this.readyAt=t+30;
    m.addMark(this.team,'note',target.pos.x,target.pos.y+2,target.pos.z,s.name,medical?'Medical transport':engineer?'Field service':'Recovery',10);
    return '';
  }

  supportStatus(kind:'medical'|'engineering'|'recovery'){return this.dispatchSupport(kind,false);}

  requestSupport(kind:'courier'|'muster'|'medical'|'engineering'|'recovery',site?:number):string {
    if(kind==='medical'||kind==='engineering'||kind==='recovery')return this.dispatchSupport(kind,true);
    const m=this.m;
    if(m.over || !m.battle.respawn && kind==='muster') return 'Reinforcements unavailable';
    if(m.time<this.readyAt) return 'Support recharging';
    const cost=kind==='courier'?40:30;
    if(this.favour<cost) return 'Earn more favour';
    if(kind==='courier') {
      const f=m.fobs.find(q=>q.id===site && q.team===this.team && q.hp>0);
      if(!f) return 'Choose a friendly outpost';
      if(this.deliveryPending(f.x,f.z))return 'Supply truck already assigned';
      if(f.supplies>=FOB_MAX_SUPPLY && f.ammo>=BUILD.fobAmmo) return 'Outpost already full';
      this.parcel={id:f.id,due:m.time+8};
      m.addMark(this.team,'note',f.x,f.y+2,f.z,'Command','Courier',8);
    } else {
      const waiting=m.teams[this.team].filter(s=>s.state==='dead' && s.spawnCount>0 && Number.isFinite(s.respawnT) && s.respawnT>2);
      if(!waiting.length || m.tickets[this.team]<=0) return 'No eligible reinforcements';
      for(const s of waiting) s.respawnT=Math.min(s.respawnT,2);
    }
    this.favour-=cost;
    this.readyAt=m.time+30;
    return '';
  }

  private supportTick(dt:number) {
    const m=this.m;
    this.favour=Math.min(100,this.favour+dt*(0.45+0.15*Math.min(2,this.relayCount)));
    if(!this.parcel || m.time<this.parcel.due) return;
    const site=this.parcel.id;
    this.parcel=undefined;
    const f=m.fobs.find(q=>q.id===site && q.team===this.team && q.hp>0);
    if(!f || f.supplies>=FOB_MAX_SUPPLY && f.ammo>=BUILD.fobAmmo) {
      this.favour=Math.min(100,this.favour+40);
      this.readyAt=m.time;
      if(this.team===m.player.team) m.notice('Courier returned · favour restored');
      return;
    }
    f.supplies=Math.min(FOB_MAX_SUPPLY,f.supplies+60);
    f.ammo=Math.min(BUILD.fobAmmo,f.ammo+30);
    if(this.team===m.player.team) m.notice('Courier arrived · '+m.gridRef(f.x,f.z),true);
    m.ev.emit('courier',f);
  }

  relayCount=0;
  private nextSupportCheck=0;
  private supportPlan() {
    const m=this.m;
    if(m.time<this.nextSupportCheck) return;
    this.nextSupportCheck=m.time+2;
    this.relayCount=this.relays;
    if(!this.auto || (m.player.isPlayer && (m.commanding || m.control.tactical) && this.team===m.player.team) || this.readyAt>m.time) return;
    const low=m.fobs.filter(f=>f.team===this.team && f.hp>0 && f.supplies<FOB_SPAWN_COST && !this.deliveryPending(f.x,f.z)).sort((a,b)=>a.supplies-b.supplies)[0];
    if(low) this.requestSupport('courier',low.id);
    else if(m.battle.waves && m.teams[this.team].filter(s=>s.state==='dead' && s.spawnCount && Number.isFinite(s.respawnT) && s.respawnT>5).length>=3) this.requestSupport('muster');
    else if(!m.opts.training && m.battle.vehicles && m.time>10 && this.favour>=25){
      // Give nearby medics first refusal. Keep heavy checks off the per-frame loop.
      if(m.teams[this.team].some(s=>s.state==='down'&&!s.aid&&!m.tasks.owner(s)) &&
        !this.dispatchSupport('medical',true,true))return;
      if(m.vehicles.some(v=>v.team===this.team&&v.alive&&!v.occupied&&m.needsRecovery(v))){
        if(m.battle.transport!=='recovery'||this.requestSupport('recovery'))this.requestSupport('engineering');
      }
    }
  }

  update(dt: number) {
    this.supportTick(dt);
    this.supportPlan();
    const m = this.m;
    this.t -= dt;
    if (this.history.length) this.trackOrders();
    if (this.t <= 0) { this.t = this.period; this.decide(); }
    this.logiT -= dt;
    if (this.logiT <= 0) { this.logiT = rand(16, 24); if (m.battle.vehicles) this.logistics(); }
  }

  private decide() {
    const m = this.m, team = this.team, hq = HQ[team];
    const squads = this.squads();
    squads.forEach((sq, i) => { this.leaders[i] = sq.find((s) => s.ai && s.state === 'alive') ?? null; });
    const objs = m.objectives;
    if (!objs.length) { this.plan = []; return; }
    const own = objs.filter((o) => o.owner === team).length, theirs = objs.filter((o) => o.owner === 1 - team).length;
    const lead = m.tickets[team] - m.tickets[1 - team];
    this.posture = own > theirs && lead > 40 ? 'hold' : own < theirs || lead < -40 ? 'push' : 'balanced';
    // score every objective as a job
    const jobs = objs.map((o) => {
      const d = Math.hypot(o.def.x - hq.x, o.def.z - hq.z);
      const foes = o.n[1 - team], mine = o.n[team];
      let v: number, stance: SquadPlan['stance'] = 'attack', guard = false;
      const threatened = m.mode.canCapture(m, o, 1 - team);
      if (o.owner === team) { stance = 'defend'; v = !threatened ? -4 : foes > 0 ? 3 + foes * 0.4 : (this.posture === 'hold' ? 0.9 - d / 900 : 0.15) + (m.battle.mode === 'survival' ? 3 : 0); }
      else if (!m.mode.canCapture(m, o, team)) v = -6; // locked for us: nothing to gain there yet
      else v = (o.owner < 0 ? 1.5 : 1.15) * (1.4 - d / (MAP_HALF * 2)) + (mine > 0 ? 0.3 : 0) + (this.posture === 'push' ? 0.3 : 0) - foes * 0.05;
      // a scenario says which points matter: go for ours, and guard what the enemy has been sent to take
      const w = this.goalWeight(o.def.id);
      if (w.attack && o.owner !== team && m.mode.canCapture(m, o, team)) v += w.attack;
      if (w.guard && o.owner === team) { stance = 'defend'; guard = true; v = Math.max(v, w.guard + (foes > 0 ? foes * 0.3 : 0)); }
      if ((m.battle.mode==='siege'||m.battle.mode==='crowns') && m.mode.canCapture(m,o,0)) {
        v+=9; stance=team===0 ? 'attack' : 'defend';
      }
      // A locked crossing still needs escorts on approach and defenders on the far bank.
      if(m.colossus && o.idx===ironTarget(m,team)){
        v=40;
        stance=m.battle.mode==='breakthrough'&&team===1?'defend':'attack';
      }
      return { o, v, stance, guard, n: 0 };
    }).sort((a, b) => b.v - a.v);
    const prev = this.plan;
    this.plan = [];
    const order = squads.map((sq, i) => i).filter((i) => squads[i]);
    for (const i of order) {
      // a standing order from the player comes first
      const mine = this.orders[i];
      if (mine && mine.kind !== 'move') {
        const j = jobs.find((q) => q.o.idx === mine.obj);
        if (j) j.n++;
        this.plan[i] = { obj: mine.obj, stance: mine.kind === 'defend' ? 'defend' : 'attack' };
        m.ai.retask(team, i, mine.obj, false);
        continue;
      }
      if (mine) { if (prev[i]) this.plan[i] = prev[i]; continue; }
      // without auto-assist a squad keeps doing what it was last told
      if (!this.auto && team === m.player.team && prev[i]) { this.plan[i] = prev[i]; const j = jobs.find((q) => q.o.idx === prev[i].obj); if (j) j.n++; continue; }
      // stick with the current job unless something clearly better exists
      let best = jobs[0], bs = -1e9;
      const alive = squads[i].filter((s) => s.state !== 'dead');
      const cx = alive.length ? alive.reduce((a, s) => a + s.pos.x, 0) / alive.length : hq.x, cz = alive.length ? alive.reduce((a, s) => a + s.pos.z, 0) / alive.length : hq.z;
      for (const j of jobs) {
        const d = Math.hypot(j.o.def.x - cx, j.o.def.z - cz);
        const cap = j.guard ? 2 : j.stance === 'defend' ? 1 : this.focus;
        const sc = j.v - d / 500 - Math.max(0, j.n - cap + 1) * (j.stance === 'defend' ? 1.9 : 1.1) + (prev[i] && prev[i].obj === j.o.idx ? 0.35 : 0);
        if (sc > bs) { bs = sc; best = j; }
      }
      best.n++;
      this.plan[i] = { obj: best.o.idx, stance: best.stance };
      m.ai.retask(team, i, best.o.idx, !prev[i] || prev[i].obj !== best.o.idx);
    }
    this.log = `${this.posture.toUpperCase()} · ` + this.plan.map((p, i) => (p ? `S${i + 1}→${objs[p.obj].def.id}${p.stance === 'defend' ? '(def)' : ''}` : '')).filter(Boolean).join(' ');
  }

  /**
   * How much a scenario's open goals raise an objective for this side: attack weight for points our goals tell us to
   * take or hold, guard weight for points we hold that a goal tells us to keep or the enemy to take. Nothing without a scenario.
   */
  private goalWeight(id: string): { attack: number; guard: number } {
    const r = this.m.scenario, out = { attack: 0, guard: 0 };
    if (!r) return out;
    r.sc.goals.forEach((g, i) => {
      if (g.obj !== id || r.goals[i].done || (g.kind !== 'capture' && g.kind !== 'hold')) return;
      const k = g.optional ? 0.35 : 1;
      if (g.team === this.team) { out.attack += 1.4 * k; if (g.kind === 'hold') out.guard = Math.max(out.guard, 2.4 * k); }
      else out.guard = Math.max(out.guard, 2.6 * k);
    });
    return out;
  }

  /** Where a new outpost would help most: short of the front line, away from HQ and other outposts, and somewhere a truck can actually drive to. */
  private fobSite(): [number, number] | null {
    const m = this.m, team = this.team, hq = HQ[team];
    const far = (o: { def: { x: number; z: number } }) => Math.hypot(o.def.x - hq.x, o.def.z - hq.z);
    const owned = m.objectives.filter((o) => o.owner === team).sort((a, b) => far(b) - far(a));
    const anchors: { x: number; z: number; r: number }[] = owned.map((o) => ({ x: o.def.x, z: o.def.z, r: o.def.r + 18 }));
    // fallback: a staging point part of the way to the middle of the map
    const l = Math.hypot(hq.x, hq.z) || 1;
    anchors.push({ x: hq.x - (hq.x / l) * 135, z: hq.z - (hq.z / l) * 135, r: 10 });
    for (const an of anchors) {
      for (let i = 0; i < 6; i++) {
        const a = rand(0, 6.28), r = an.r + rand(0, 24);
        const [x, z] = m.nav.nearestFree(an.x + Math.cos(a) * r, an.z + Math.sin(a) * r);
        const d = Math.hypot(x - hq.x, z - hq.z);
        if (d < 105 || m.fobNear(team, x, z, 95) || m.terrain.heightAt(x, z) < 0.6 || m.enemyNear(team, x, z, 45)) continue;
        if (d > Math.hypot(an.x - hq.x, an.z - hq.z) + 30) continue; // keep it on our side
        // the truck must get there without a grand tour through enemy ground
        const path = m.nav.findPath(hq.x, hq.z, x, z, true);
        let len = 0;
        for (let k = 2; k < path.length; k += 2) len += Math.hypot(path[k] - path[k - 2], path[k + 1] - path[k - 1]);
        if (path.length < 4 || len > d * 1.7 + 50 || Math.hypot(path[path.length - 2] - x, path[path.length - 1] - z) > 14) continue;
        return [x, z];
      }
    }
    return null;
  }

  private logistics() {
    const m = this.m, team = this.team, hq = HQ[team];
    const truck = m.vehicles.find((v) => v.type === 'truck' && v.alive && !v.convoy && !m.tasks.owner(v) && v.home.team === team && !v.occupied && (v.cargo>0||v.ammoCargo>0) && v.hp > v.spec.hp * 0.6 && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) < 8);
    this.errand = null;
    if (!truck || m.time < 25) return;
    const mine = m.fobs.filter((f) => f.team === team);
    let dest: [number, number] | null = null, job: 'fob' | 'supply' = 'fob';
    const low = mine.filter(f=>f.hp>0&&this.parcel?.id!==f.id&&!this.deliveryPending(f.x,f.z)&&
      (f.supplies<240&&truck.cargo>0||f.ammo<BUILD.fobAmmo*0.25&&truck.ammoCargo>0))
      .sort((a,b)=>a.supplies-b.supplies)[0];
    if (mine.length < FOB_MAX && truck.cargo>=FOB_COST && (!low||low.supplies>=FOB_SPAWN_COST)) dest = this.fobSite();
    if (!dest && low) { dest = [low.x, low.z]; job = 'supply'; }
    if (!dest) return;
    // the nearest idle soldier at base takes the wheel (never one of the player's squad)
    const p = m.player;
    const driver = m.teams[team].find(s=>s.ai && !s.ai.passive && s.state==='alive' && !s.vehicle &&
      !s.dragging && !s.ai.target && !m.tasks.jobs.has(s) && m.tasks.available(s,truck,m.time) &&
      !(team===p.team && s.squad===p.squad) && Math.hypot(s.pos.x-hq.x,s.pos.z-hq.z)<85);
    if (!driver) { this.errand = { truck, job, tx: dest[0], tz: dest[1] }; return; }
    this.crewTruck(driver, truck, job, dest[0], dest[1]);
  }

  // ------------------------------------------------------------------ orders from the player

  private record(o: Omit<CmdOrder, 'id' | 't0' | 'ackT' | 'state' | 'note'>): CmdOrder {
    const m = this.m;
    const ord: CmdOrder = { ...o, id: this.nextOrder++, t0: m.time, ackT: m.time + rand(1.2, 2.6), state: 'sent', note: '' };
    this.history.unshift(ord);
    if (this.history.length > 40) this.history.pop();
    m.ev.emit('cmdOrder', ord);
    return ord;
  }
  private finish(o: CmdOrder, state: CmdOrder['state'], note = '') {
    if (o.state !== 'sent' && o.state !== 'acknowledged') return;
    o.state = state; o.note = note;
    if((state==='cancelled'||state==='expired')&&o.vehicle){
      const v=o.vehicle;
      if (v.pickup && o.kind === 'vehicle') { v.pickup = undefined; v.braking = false; }
      if(o.kind==='vehicle'&&note!=='replaced')
        this.pendingCrew=this.pendingCrew.filter(q=>q.v!==v);
      if(o.kind==='build'||o.kind==='supply'){
        if(this.errand?.truck===v&&this.errand.tx===o.x&&this.errand.tz===o.z)this.errand=null;
        const driver=v.driver,job=driver&&this.m.tasks.jobs.get(driver);
        if(driver&&job?.target===v&&(job.duty==='supply'||job.duty==='fob')&&v.ai?.tx===o.x&&v.ai.tz===o.z){
          this.m.tasks.release(driver,this.m.time,'cancel',note||'commander cancelled');
          // An unassigned AI driver with no goal dismounts on its next ordinary update.
          v.ai.job=undefined;v.ai.goal=-1;v.throttle=v.steerIn=0;
        }
      }
    }
    if (o.squad >= 0 && this.orders[o.squad] === o) {
      this.orders[o.squad] = null;
      const next = state === 'complete' ? this.queues[o.squad]?.shift() : undefined;
      const player = this.m.player;
      if (this.team === player.team) this.m.control.syncSquad(o.squad, !this.m.commanding && o.squad === player.squad);
      else if (o.kind === 'move') for (const s of this.m.squadMembers(this.team, o.squad)) if (s.ai?.order === 'hold') s.ai.order = 'none';
      if (!next || !this.orderSquad(o.squad, next.kind, next.obj, next.x, next.z)) this.queues[o.squad] = [];
    }
    const k = this.unitOrders.indexOf(o);
    if (k >= 0) this.unitOrders.splice(k, 1);
    this.m.ev.emit('cmdOrder', o);
  }
  private destination(kind: RouteStep['kind'], obj: number, x: number, z: number): RouteStep | null {
    const m = this.m;
    if (m.over) return null;
    if (kind === 'move') {
      if (!Number.isFinite(x + z) || Math.max(Math.abs(x),Math.abs(z)) > MAP_HALF) return null;
      [x,z] = m.nav.nearestFree(x, z);
      return { kind, obj: -1, x, z, text: `move to ${m.gridRef(x,z)}` };
    }
    const o = m.objectives[obj];
    if (!o) return null;
    return { kind, obj, x: o.def.x, z: o.def.z, text: `${kind} ${o.def.id} · ${o.def.name}` };
  }
  /** Append a leg, starting the first order immediately if the squad is free. */
  queueSquad(squad: number, kind: RouteStep['kind'], obj: number, x = 0, z = 0): string {
    if (!this.orders[squad]) return this.orderSquad(squad, kind, obj, x, z) ? '' : 'Select a squad and a valid destination';
    const step = this.destination(kind, obj, x, z);
    if (!step) return 'Invalid destination';
    const queue = this.queues[squad] ??= [];
    if (queue.length >= ROUTE_LIMIT) return `Up to ${ROUTE_LIMIT} orders can wait`;
    queue.push(step);
    return '';
  }
  skipToNext(squad: number) {
    const order = this.orders[squad];
    if (order && this.queues[squad]?.length) this.finish(order, 'complete', 'moved on by command');
  }
  /** Send a squad at an objective (attack or defend, whichever fits who holds it) or to a place on the map. */
  orderSquad(squad: number, kind: 'attack' | 'defend' | 'move', obj: number, x = 0, z = 0): CmdOrder | null {
    const m = this.m, info = m.squads[this.team][squad];
    if (!info || !m.squadMembers(this.team, squad).length) return null;
    const step = this.destination(kind, obj, x, z);
    if (!step) return null;
    const old = this.orders[squad];
    if (old) this.finish(old, 'cancelled', 'replaced');
    x = step.x; z = step.z;
    const ord = this.record({ ...step, squad, vehicle: null, unit: info.name });
    this.orders[squad] = ord;
    // the player's own squad, when the player is in the field with it, takes the order as a squad order
    for (const s of m.squadMembers(this.team, squad)) if (s.ai) {
      s.ai.opening = undefined; s.ai.thinkT = s.ai.repathT = 0;
    }
    if (squad === m.player.squad && this.team === m.player.team && !m.commanding) m.giveOrder(kind === 'move' ? 'hold' : kind, x, z, ord.obj, -1, true);
    else {
      const mem = m.squadMembers(this.team, squad);
      mem.forEach((s, i) => {
        if (!s.ai) return;
        if (kind === 'move') { const a = (i / Math.max(1, mem.length)) * 6.283; s.ai.order = 'hold'; s.ai.ox = x + Math.cos(a) * 4; s.ai.oz = z + Math.sin(a) * 4; s.ai.oObj = -1; s.ai.goal = -1; }
        else if (s.ai.order !== 'none') s.ai.order = 'none';
      });
      if (kind !== 'move') { this.plan[squad] = { obj, stance: kind === 'defend' ? 'defend' : 'attack' }; m.ai.retask(this.team, squad, obj, false); for (const s of mem) { if (s.ai && !s.ai.target && !s.vehicle) m.ai.setGoalFor(s, obj); const v = s.vehicle; if (v && v.driver === s && v.ai && v.type !== 'truck') { v.ai.goal = obj; v.ai.dx = 1e9; v.ai.path = []; v.ai.pi = 0; for (const q of v.seats) if (q && q.ai) q.ai.goal = obj; } } }
    }
    return ord;
  }
  /** Dispatch a ground transport to the selected squad, then to the chosen banner. */
  requestRide(squad: number, obj: number): string {
    const m = this.m, t = m.time, o = m.objectives[obj];
    if (m.over || !o || !m.known(o,this.team)) return 'Select a known objective';
    if (t < this.readyAt || this.favour < 20) return 'Transport needs 20 favour and a ready dispatch';
    const group = m.squadMembers(this.team,squad).filter(s => s.state === 'alive' && !s.vehicle);
    if (!group.length) return 'No soldiers on foot';
    const candidates = m.vehicles.filter(v => v.team === this.team && v.home.team === this.team &&
      !v.requested && !(v.reserved && m.scenario) &&
      v.alive && !v.convoy && !v.tow && !v.railLength && !v.afloat && v.spec.move === 'ground' &&
      v.type !== 'truck' && !v.spec.heal && !v.spec.gun && v.mob > 0.5 && v.hp > v.spec.hp * 0.4 &&
      v.noBoardT <= t && !v.passengers && !m.tasks.owner(v) && !this.unitOrders.some(q => q.vehicle === v) &&
      (!v.driver || v.driver.ai && v.ai && !m.tasks.jobs.has(v.driver)));
    const target = group.find(s=>s.isPlayer) ?? group[0];
    for (const v of candidates.sort((a,b) => target.dist2(a) - target.dist2(b))) {
      if (!v.driver) {
        const driver = m.teams[this.team].filter(s => s.ai && !s.ai.passive && s.state === 'alive' && !s.vehicle &&
          !s.dragging && !s.climbing && !s.airborne && !m.tasks.jobs.has(s) && s.dist2(v) < 55*55 &&
          (!group.includes(s) || group.length > 1)).sort((a,b) => a.dist2(v) - b.dist2(v))[0];
        if (!driver || !m.ai.crew(driver,v,obj)) continue;
      } else m.ai.resumeDriver(v.driver,v,obj);
      v.pickup = { squad, deadline: t + 90 };
      this.favour -= 20;
      this.readyAt = t + 20;
      const name = m.squadName(this.team, squad);
      this.unitOrders.push(this.record({ kind: 'vehicle', squad: -1, vehicle: v, obj,
        x: o.def.x, z: o.def.z, unit: v.spec.name, text: `take ${name} to ${o.def.id}` }));
      return '';
    }
    return 'No free ground transport with a nearby driver';
  }
  rideResult(v: Vehicle, boarded: boolean) {
    const o = this.unitOrders.find(order => order.vehicle === v);
    v.braking = false;
    v.pickup = undefined;
    if (v.ai) { v.ai.path = []; v.ai.pi = v.ai.fails = v.ai.repathT = v.ai.backT = v.ai.stuckT = 0; v.ai.dx = 1e9; }
    if (!o) return;
    if (boarded) o.note = 'passengers aboard';
    else this.finish(o, 'failed', 'could not collect squad');
    if (this.team === this.m.player.team) this.m.notice(`${v.spec.name} · ${o.note}`, boarded);
  }
  /** Send a vehicle and its crew to an objective. A parked vehicle is crewed by the nearest free soldier at base. */
  orderVehicle(v: Vehicle, obj: number): CmdOrder | string {
    const m = this.m, o = m.objectives[obj];
    if (!o) return 'Pick an objective for the vehicle';
    if (!v.alive || v.home.team !== this.team || v.team !== this.team || v.convoy) return 'That vehicle is not available';
    if (v.type === 'truck') return 'Supply trucks take construction and supply orders';
    if (v.driver && !v.driver.ai) return 'You are driving that one yourself';
    if (m.tasks.owner(v)||v.driver&&m.tasks.jobs.has(v.driver))return 'Vehicle assigned to support';
    if (!v.driver) {
      const hq = HQ[this.team], p = m.player;
      const free = m.teams[this.team].filter((s) => s.ai && !s.ai.passive && s.state === 'alive' && !s.vehicle && !s.dragging && !(s.squad === p.squad && !m.commanding && p.state !== 'dead') && Math.hypot(s.pos.x - v.pos.x, s.pos.z - v.pos.z) < 120)
        .sort((a, b) => this.crewRank(a) - this.crewRank(b) || a.dist2(v as never) - b.dist2(v as never));
      void hq;
      // nobody free nearby: the next soldier to deploy near it takes the wheel
      if (!free.length || !m.ai.crew(free[0], v, obj)) { this.pendingCrew = this.pendingCrew.filter((q) => q.v !== v); this.pendingCrew.push({ v, obj }); }
    } else if (v.ai) { v.ai.goal = obj; v.ai.dx = 1e9; v.ai.path = []; v.ai.pi = 0; v.ai.wait = Math.min(v.ai.wait, m.time + 1); }
    for (const q of this.unitOrders.filter((q) => q.vehicle === v)) this.finish(q, 'cancelled', 'replaced');
    const ord = this.record({ kind: 'vehicle', squad: -1, vehicle: v, obj, x: o.def.x, z: o.def.z, unit: v.spec.name, text: `drive to ${o.def.id} · ${o.def.name}` });
    this.unitOrders.push(ord);
    return ord;
  }
  private crewRank(s: Soldier) { const k = this.m.squads[this.team][s.squad]?.kind; return (s.cls === 'crewman' ? 0 : 2) + (k === 'vehicle' ? 0 : 1); }
  /** Send a supply truck to build an outpost at a place, or to restock the nearest one. */
  orderLogistics(job: 'build' | 'supply', x: number, z: number): CmdOrder | string {
    if (!Number.isFinite(x+z) || Math.max(Math.abs(x),Math.abs(z)) > MAP_HALF) return 'Outside the battlefield';
    const m = this.m, hq = HQ[this.team];
    if (!m.battle.vehicles) return 'Vehicles are switched off for this battle';
    let tx = x, tz = z;
    if (job === 'supply') {
      const mine = m.fobs.filter((f) => f.team === this.team).sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0];
      if (!mine) return 'There is no outpost to restock';
      if(mine.supplies>=FOB_MAX_SUPPLY&&mine.ammo>=BUILD.fobAmmo)return 'Outpost already full';
      if(this.parcel?.id===mine.id)return 'Courier already assigned';
      if(this.deliveryPending(mine.x,mine.z))return 'Supply truck already assigned';
      tx = mine.x; tz = mine.z;
    } else {
      [tx, tz] = m.nav.nearestFree(x, z);
      if (m.fobs.filter((f) => f.team === this.team).length >= FOB_MAX) return 'The team already has as many outposts as it can run';
      if (Math.hypot(tx - hq.x, tz - hq.z) < 105) return 'Too close to headquarters for an outpost';
      if (m.fobNear(this.team, tx, tz, 95)) return 'Too close to another outpost';
      if (m.terrain.heightAt(tx, tz) < 0.6) return 'An outpost cannot stand in water';
      if (m.enemyNear(this.team, tx, tz, 45)) return 'The enemy is too close to that spot';
    }
    if(this.errand?.truck.alive)return 'Supply truck already assigned';
    const truck = m.vehicles.find((v) => v.type === 'truck' && v.alive && !v.convoy && !m.tasks.owner(v) && v.home.team === this.team && !v.occupied && v.cargo >= (job === 'build' ? FOB_COST : 40) && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) < 12);
    if (!truck) return 'No loaded supply truck is waiting at base';
    const p = m.player;
    const free = m.teams[this.team].filter(s=>s.ai && !s.ai.passive && s.state==='alive' && !s.vehicle &&
      !s.dragging && !s.ai.target && !m.tasks.jobs.has(s) && m.tasks.available(s,truck,m.time) &&
      !(s.squad===p.squad&&!m.commanding) && Math.hypot(s.pos.x-hq.x,s.pos.z-hq.z)<95)
      .sort((a, b) => (m.squads[this.team][a.squad]?.kind === 'logistics' ? 0 : 1) - (m.squads[this.team][b.squad]?.kind === 'logistics' ? 0 : 1));
    const fj = job === 'build' ? 'fob' : 'supply';
    if (free.length) this.crewTruck(free[0], truck, fj, tx, tz); else this.errand = { truck, job: fj, tx, tz };
    this.logiT = Math.max(this.logiT, 40); // the planner leaves the trucks alone for a while
    const ord = this.record({ kind: job, squad: -1, vehicle: truck, obj: -1, x: tx, z: tz, unit: truck.spec.name, text: job === 'build' ? `build an outpost at ${m.gridRef(tx, tz)}` : `restock the outpost at ${m.gridRef(tx, tz)}` });
    this.unitOrders.push(ord);
    return ord;
  }
  cancel(o: CmdOrder) { this.finish(o, 'cancelled'); }
  /** The player gives command back: every standing order is dropped and the planner takes over all squads again. */
  handBack() {
    for (const o of [...this.orders, ...this.unitOrders]) if (o) this.finish(o, 'cancelled', 'command returned to the planner');
    this.pendingCrew = [];
    this.auto = true;
    this.t = 0;
  }
  /** Acknowledgements, completion and expiry of standing orders. */
  private trackOrders() {
    const m = this.m, t = m.time;
    // History is bounded for the HUD. Never lose a standing order when its
    // history row scrolls away, or advance two legs of a route in one tick.
    for (const o of [...this.orders, ...this.unitOrders]) {
      if (!o) continue;
      if (o.state !== 'sent' && o.state !== 'acknowledged') continue;
      if (o.state === 'sent' && t >= o.ackT) {
        o.state = 'acknowledged';
        const who = o.squad >= 0 ? m.squads[this.team][o.squad]?.leader ?? null : o.vehicle?.driver ?? null;
        if (this.team === m.player.team) m.radio(this.team, who && who.ai ? who : null, [`${o.unit} copies: ${o.text}.`, `${o.unit}: wilco, ${o.text}.`], {}, true);
        m.ev.emit('cmdOrder', o);
      }
      if (o.squad >= 0) {
        const mem = m.squadMembers(this.team, o.squad);
        if (!mem.length) { this.finish(o, 'failed', 'the squad has no soldiers'); continue; }
        const ob = m.objectives[o.obj];
        if (o.kind === 'attack' && ob && ob.owner === this.team) { this.finish(o, 'complete', `${ob.def.name} taken`); continue; }
        if (o.kind === 'defend' && ob && ob.owner !== this.team && ob.owner >= 0) { this.finish(o, 'failed', `${ob.def.name} was lost`); continue; }
        const queued = !!this.queues[o.squad]?.length;
        if (o.kind === 'move' || queued && o.kind === 'defend' && ob) {
          const up = mem.filter(s => s.state === 'alive');
          const radius = o.kind === 'move' ? 14 : ob.def.r + 10;
          const arrived = up.length > 0 && up.filter(s => Math.hypot(s.pos.x - o.x, s.pos.z - o.z) < radius).length >= Math.ceil(up.length * 0.6);
          if (arrived && (o.kind === 'move' || ob.owner === this.team && !ob.contested)) {
            o.heldSince ??= t;
            o.note = 'in position';
            if (queued ? o.kind === 'move' || t - o.heldSince >= 12 : t - o.t0 > 120) {
              this.finish(o, 'complete', queued && o.kind === 'move' ? 'arrived' : 'held the position');
              continue;
            }
          } else { o.heldSince = undefined; o.note = ''; }
        }
      } else if (o.vehicle) {
        const v = o.vehicle;
        if (v.pickup) {
          if (!v.alive || !v.driver?.ai || !v.ai) this.rideResult(v, false);
          else o.note = v.pickup.departAt ? 'boarding' : 'on the way to squad';
          continue;
        }
        if (!v.alive) { this.finish(o, 'failed', 'the vehicle was destroyed'); continue; }
        if (o.kind === 'vehicle' && !v.occupied) o.note = 'waiting for a crew';
        else if (o.note === 'waiting for a crew') o.note = '';
        if (o.kind === 'vehicle' && Math.hypot(v.pos.x - o.x, v.pos.z - o.z) < 45) { this.finish(o, 'complete', 'arrived'); continue; }
        if (o.kind === 'build' && m.fobNear(this.team, o.x, o.z, 30)) { this.finish(o, 'complete', 'outpost built'); continue; }
        if (o.kind === 'supply' && this.errand?.truck!==v && (!v.driver || v.ai?.job!=='supply')) {
          this.finish(o,'failed','delivery interrupted'); continue;
        }
      }
      if (t - o.t0 > ORDER_LIFE) this.finish(o, o.kind === 'defend' ? 'complete' : 'expired', o.kind === 'defend' ? 'held' : 'timed out');
    }
  }

  deliveryResult(truck:Vehicle,x:number,z:number,delivered:boolean,reason:string){
    const order=this.unitOrders.find(o=>o.vehicle===truck && o.kind==='supply' && o.x===x && o.z===z);
    if(order)this.finish(order,delivered?'complete':'failed',reason);
  }

  crewTruck(driver: Soldier, truck: Vehicle, job: 'fob' | 'supply', tx: number, tz: number) {
    const m = this.m, dest = [tx, tz];
    if(m.tasks.jobs.has(driver)||!m.tasks.available(driver,truck,m.time))return;
    this.errand = null;
    if (truck.occupied || !truck.alive || !m.enterVehicle(driver, truck)) return;
    const task=m.tasks.reserve(driver,truck,job,60,m.time)!;
    task.destination={x:tx,z:tz};
    truck.ai = { wait: m.time + 1.5, goal: -1, dx: 1e9, dz: 1e9, path: [], pi: 0, repathT: 0, stuckT: 0, sx: truck.pos.x, sz: truck.pos.z, backT: 0, backDir: 1, fails: 0, scanT: 0, target: null, aimT: 0, burst: 0, pauseT: 0, holdT: 0, job, tx: dest[0], tz: dest[1] };
    this.log += ` · truck→${job}`;
  }
}
