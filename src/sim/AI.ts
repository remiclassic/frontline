import { Vector3 } from 'three/webgpu';
import { roomLevel, type Journey } from '../world/Indoor';
import { localPassage } from '../world/LocalPassage';
import { SQUAD_NAMES, SUPPRESS, SPOT_LIFE, CLASSES, MEDICAL, BUILD, FOB_MAX_SUPPLY, STAMINA } from '../config';
import { FieldMelee } from './FieldMelee';
import { WEAPONS } from '../config';
import { clamp, rand, gauss, damp, angleDiff, yawTo } from '../core/math';
import { turnToward } from './Facing';
import { RADIO, RADIO2 } from '../config';
import { fitAtlasRoutes, elevated, nextStop, transfer, type Transfer } from './AtlasRoutes';
import { HQ, MAP, MAP_HALF, WATER_Y, sideSign } from '../world/Layout';
import type { Ladder, Section } from '../world/Dynamic';
import type { Collider, RayHit } from '../world/Colliders';
import type { Match, SquadOrder } from './Match';
import { veiled } from './Powers';
import { ironTarget } from './Modes';
import { Companions } from './Companions';
import { SquadFormation } from './SquadFormation';
import type { Soldier } from './Soldier';
import type { Vehicle, VehicleAI } from './Vehicle';
import { blocksLane } from './VehicleContact';
import { canBackUp, vehicleDetour } from './VehicleRecovery';
import { mountPivot, setMountAim, type VehicleMount } from './Mounts';
import { clipFootMotion, planFootMotion, traverseLadder } from './FootMotion';

export enum AIState { Idle, Move, Attack, Defend, SeekCover, Capture, Follow, Revive, Retreat, Respawn }
export const AI_STATE_NAMES = ['Idle', 'Moving', 'Attacking', 'Defending', 'Seeking cover', 'Capturing', 'Following', 'Reviving', 'Retreating', 'Respawning'];
export type OrderType = 'none' | 'follow' | 'attack' | 'defend' | 'hold' | 'regroup';
type VehicleAim = Pick<VehicleAI, 'scanT' | 'target' | 'aimT' | 'burst' | 'pauseT'>;

// Ground units rank infantry in the horizontal plane. A pilot overhead is
// inside an armoured Kite, not a pedestrian standing in their capture ring.
function concealed(m:Match,target:Soldier,distanceSquared:number){
  return target===m.colossus?.assault?.turrets.occupant && !!m.colossus.assault.turrets.flight.active || veiled(m,target,distanceSquared);
}

export class AIBrain {
  /** Each crew member aims independently of the driver's route and the other seats. */
  mount?: VehicleAim & { station?: VehicleMount };
  state = AIState.Respawn;
  passive = false;
  homeX = 0; homeZ = 0;
  goal = -1; gx = 0; gz = 0;
  path: number[] = []; pi = 0; destX = 1e9; destZ = 1e9; repathT = 0; navV = 0;
  mx = 0; mz = 0;
  velX = 0; velZ = 0; velY = 0;
  stepX = 0; stepZ = 0;
  target: Soldier | null = null; seen = false; lastSeenT = -99; lkx = 0; lkz = 0; reactT = 0;
  burst = 4; pauseT = 0;
  strafe = 0; strafeT = 0; crouchNow = false;
  coverX = 0; coverZ = 0; coverT = 0;
  thinkT = Math.random() * 0.3;
  partial = false;
  transfer?:Transfer;
  riding=false;
  blockedFor=0; queuedFor=0; wait:'closure'|'passage'|null=null;
  diversion?:{path:number[];index:number;until:number;revision:number;goal:number;escape?:AIState};
  nextDiversion=0;
  stuckT = 0; sx = 0; sz = 0; stuck = 0; sideT = 0; sideDir = 1;
  order: OrderType = 'none'; ox = 0; oz = 0; oObj = -1;
  journey?:Journey;
  reviveTarget: Soldier | null = null;
  /** pulling the casualty to cover before treating it */
  dragging = false; dragDone = false; pullUntil = 0;
  retreatT = 0; lastRetreat = -99;
  holdT = 0; wanderT = 0; wx = 0; wz = 0; lookYaw = 0; idleT = 0;
  assist: Soldier | null = null; assistT = 0; assistDone = false;
  nadeT = rand(8, 30);
  markT = 0;
  skill = rand(0.85, 1.2);
  /** personality: how the soldier bends the squad's orders */
  /** currently ignoring the squad's objective */
  rogue = false;
  trait: 'steady' | 'bold' | 'cautious' | 'lone' = (['steady', 'steady', 'steady', 'bold', 'bold', 'cautious', 'cautious', 'lone'] as const)[(Math.random() * 8) | 0];
  aimMul = 1; reactMul = 1;
  /** ladder being used: 0 walking to it, 1 climbing, 2 on top, 3 coming down */
  roofPatient:Soldier|null=null;
  vault?:{vx:number;vz:number;vy:number;time:number};
  lad: Ladder | null = null; ladPhase = 0; ladT = rand(4, 20); ladUntil = 0;
  smokeT = 0;

  opening?: { dx:number; dz:number; until:number };
  setOrder(order: SquadOrder) {
    this.transfer=undefined;this.riding=false;
    this.order = order.type;
    this.ox = order.x; this.oz = order.z; this.oObj = order.obj;
    this.goal = -1;
    this.opening = undefined;
    this.holdT = this.wanderT = this.thinkT = this.repathT = 0;
    this.destX = 1e9;
    this.path.length = 0;
    this.partial = false;
    this.diversion = undefined;
  }

  onSpawn(t: number) {
    this.transfer=undefined;this.riding=false;
    this.opening = undefined;
    this.mount = undefined;
    this.state = AIState.Idle;
    this.vault=undefined;
    this.velX = this.velZ = this.velY = 0;
    this.idleT = t + rand(0.4, 1.6);
    this.target = null; this.seen = false;
    this.path.length = 0; this.destX = 1e9;
    this.goal = -1; this.holdT = 0; this.wanderT = 0;
    this.journey=undefined;
    this.partial=false; this.wait=null; this.queuedFor=this.blockedFor=this.nextDiversion=0;
    this.diversion=undefined; this.repathT=this.stuckT=this.sideT=0;
    this.reviveTarget = null; this.retreatT = 0; this.dragging = false; this.dragDone = false;
    this.stuck = 0; this.burst = 3;
    this.roofPatient=null;
    this.lad = null; this.ladPhase = 0;
  }
}

const _hit: RayHit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
const _near: Collider[] = [];
const _p = { x: 0, z: 0 };
const _pivot = new Vector3();
const mountTargetY = (e: Soldier) => e.pos.y + (e.vehicle ? Math.min(1.4, e.vehicle.spec.height * .6) : e.bodyHeight * .65);

const DRIVE_STALL_SECONDS = 2.5;
const PATIENT_LOAD_RANGE = 4.3;

/** Lightweight soldier AI: staggered "think" (perception + state choice), per-frame "act" (steer, aim, fire). */
export class AISystem {
  private readonly companions?: Companions;
  private readonly formation = new SquadFormation();
  recruitCompanion() { return this.companions?.recruit() ?? false; }
  private budget = 0;
  private nextDispatch=0;
  /** Follow up an explicit request even if no fresh recruit is spawning at HQ. */
  private dispatch() {
    const m=this.m;
    if (m.opts.training || m.time<this.nextDispatch || m.battle.transport!=='recovery') return;
    this.nextDispatch=m.time+1;
    for (const q of m.vehicles) {
      if (!q.requested || q.occupied || !q.alive || m.tasks.owner(q)) continue;
      for (const v of m.vehicles) {
        if (!m.recoverable(v,q) || v.occupied || v.gunOut || v.pos.distanceToSquared(q.pos)>285**2 ||
            m.vehicles.some(t=>t.tow===v)) continue;
        let pick:Soldier|undefined, best=4.5**2;
        for(const s of m.teams[q.team]) {
          if (!s.ai || s.ai.passive || s.state!=='alive' || s.vehicle || s.dragging || s.climbing ||
              m.tasks.jobs.has(s) || !m.tasks.available(s,q,m.time) || !m.canBoard(s,v)) continue;
          const d=s.pos.distanceToSquared(v.pos);
          if(d<best) {best=d;pick=s;}
        }
        if (pick && this.crew(pick,v,Math.max(0,pick.ai!.goal))) {
          m.tasks.reserve(pick,q,'recovery',95,m.time);
          if(q.team===m.player.team) m.notice(pick.name+' · Recovery on the way');
          break;
        }
      }
    }
  }
  private passage=new Map<object,{owner:Soldier;until:number;index:number;progress:number;expires:number}>();
  private gateWork=new WeakMap<Section,{since:number;last:number}>();
  private readonly breachObjective?:number;
  readonly navigation={partialSearches:0, closureSeconds:0, queueSeconds:0, longestWait:0, regrouped:0, localDetours:0};
  private nextLocal=0;
  /** Times a soldier exhausted ordinary steering and requested a local escape. */
  navFails = 0;

  constructor(private m: Match) {
    if (MAP) fitAtlasRoutes(MAP.id,(x,z)=>m.terrain.heightAt(x,z));
    if (m.battle.flagship && m.battle.mode === 'breakthrough' && m.player.team === 0 &&
        !m.opts.scenario && !m.opts.training) this.companions = new Companions(m);
    const assignment=m.opts.scenario?.goals.find(g=>g.kind==='breach');
    if (assignment) this.breachObjective=m.objectives.find(o=>o.def.id===assignment.obj)?.idx;
    // training dummies stand on a firing range in front of the player's HQ
    const pt = m.opts.playerTeam, sg = sideSign(pt);
    let i = 0;
    for (const s of m.teams[1 - pt]) {
      if (!s.ai || !s.ai.passive) continue;
      s.ai.homeX = HQ[pt].x + sg * (48 + (i % 4) * 16);
      s.ai.homeZ = HQ[pt].z + (i - 3.5) * 8;
      i++;
    }
  }

  update(dt: number) {
    const m = this.m;
    for(const [s,blade] of m.botBlades){
      if(!s.ai||!blade.active||s.airborne||s.ai.vault||s.ai.lad||blade.victim&&!blade.finishing)
        this.sheathe(s,blade);
    }
    m.control.checkReunion();
    this.companions?.update();
    this.formation.update(m, dt);
    this.budget = 3;
    this.dispatch();
    const p = m.player;
    for (const s of m.soldiers) {
      const b = s.ai;
      if (!b) continue;
      if(m.colossus?.riding(s))continue;
      const duel=m.botBlades.get(s);
      if(duel?.finishing){
        duel.step(m,dt,{},false);
        if(!duel.finishing)this.sheathe(s,duel);
        continue;
      }
      if(s.state==='alive'&&!s.vehicle&&(m.meleeStun.get(s)??0)>m.time){
        b.velX=b.velZ=s.speed=0;
        s.sprinting=false;
        s.gait.step(s,dt,0,0,0);
        continue;
      }
      if (s.state !== 'alive' || s.vehicle) {
        b.velX = b.velZ = b.velY = 0;
        b.lad=null; b.ladPhase=0;
        s.climbing=s.airborne=s.vaulting=false;
        s.ladder=s.vaultPoint=undefined;
      }
      if(b.vault){
        if(s.state==='alive'&&!s.vehicle){this.advanceVault(s,b,dt);continue;}
        b.vault=undefined;s.vaulting=s.airborne=false;
      }
      if (m.tasks.jobs.size && (s.state!=='alive' || s.vehicle)) {
        const duty=m.tasks.jobs.get(s)?.duty;
        if(duty && (s.state!=='alive'||duty==='rescue'||duty==='engineering'))m.tasks.release(s,m.time);
      }
      if (s.state === 'dead') {
        b.state = AIState.Respawn;
        if (s.respawnT <= 0 && (m.tickets[s.team] > 0 || m.opts.training)) this.respawn(s, b);
        continue;
      }
      if (s.state === 'down') continue;
      if(!s.vehicle && m.scenario?.journey?.waitingToBoard(s))continue;
      if (s.vehicle) {
        const v = s.vehicle;
        if (v.ai && v.driver === s) this.drive(s, b, v, dt);
        // Changing character from a solo gunner can leave an aircraft coasting
        // with no pilot. Wait for it to descend before leaving the seat.
        else if (!(v.ai && v.driver?.ai) && (v.driver || v.alt <= 3.5) &&
                 (p.state !== 'alive' || (p.vehicle !== v && !m.control.onDeck(v)))) m.exitVehicle(s);
        // A driver may have unloaded everyone in drive(). Do not use an old
        // seat's target after a handoff, even between opposite doors in flight.
        const station = v.mountAt(s.seat);
        const turret = v.operator === s && (!v.ai || v.spec.move === 'water');
        if (s.vehicle === v && (station || turret) && !b.passive && !m.opts.training) {
          if (!b.mount || b.mount.station !== station) {
            b.mount = { station, scanT: 0, target: null, aimT: 0, burst: 4, pauseT: 0 };
          }
          if (station) this.operateMount(s, v, station, b.mount, dt);
          else {
            this.scanVehicle(s, v, b.mount, dt);
            this.operateTurret(s, v, b.mount, dt);
          }
        } else b.mount = undefined;
        continue;
      }
      b.mount = undefined;
      const step=m.frostfall?.aiStep(s,dt)??dt;
      if(!step)continue;
      if(duel&&this.duel(s,b,step,duel))continue;
      b.thinkT -= step;
      if (b.thinkT <= 0) {
        // A nearby follower can fill a vacant station even when enemies are
        // visible. Respect requests to dismount and ongoing field work.
        const ride = p.vehicle;
        if (ride && b.order === 'follow' && m.time >= b.idleT && s.team === p.team && !m.opts.training &&
            !b.passive && !b.assist && !s.climbing && !s.airborne && !m.tasks.jobs.has(s) &&
            m.time >= ride.noBoardT && ((!ride.driver && ride.mountAt(p.seat)) ||
              ride.mounts.some(g => g.kind === 'gun' && !ride.seats[g.seat])) &&
            m.canBoard(s, ride) && m.enterVehicle(s, ride)) continue;
        // thinking budget: soldiers far from the player decide less often, and less often still in very large battles
        const d2 = s.dist2(p), sc = m.scale;
        b.thinkT = (d2 > 300 * 300 ? 0.8 * sc.thinkFar : d2 > 160 * 160 ? 0.5 * sc.thinkFar : d2 > 70 * 70 ? 0.22 * sc.thinkNear : 0.22) + Math.random() * 0.1;
        this.think(s, b);
      }
      if(b.vault)this.advanceVault(s,b,step);
      else if(!b.seen||!b.target||!this.duel(s,b,step))this.act(s,b,step);
    }
  }

  private respawn(s: Soldier, b: AIBrain) {
    const m = this.m;
    if(m.frostfall){m.spawn(s,'hq');return;}
    if (b.passive) {
      s.spawnCount = 0;
      if(!m.spawn(s, 'hq'))return;
      s.pos.set(b.homeX, m.terrain.heightAt(b.homeX, b.homeZ), b.homeZ);
      s.yaw = yawTo(HQ[m.opts.playerTeam].x - b.homeX, 0);
      return;
    }
    this.assignGoal(s, b, HQ[s.team].x, HQ[s.team].z);
    const mine = s.team === m.player.team && s.squad === m.player.squad && !m.commanding;
    const pts = m.spawnPoints(s.team).filter((q) => q.ok && (q.kind !== 'rally' || mine));
    // A sealed curtain also stops the garrison. Start with a light advance
    // patrol and keep reserves in each court, behind their own gate.
    if (!s.spawnCount && !m.scenario && m.curtains.lines.length &&
        m.battle.mode==='siege' && s.team===1 && !mine && m.chain.length>1) {
      const slot=m.teams[1].indexOf(s);
      const rank=slot%8===0 ? 0 : 1+(slot-1)%(m.chain.length-1);
      const post=pts.find(q=>q.obj===m.chain[rank]);
      if (post) {
        if (m.spawn(s,post.key)) s.yaw=yawTo(HQ[0].x-s.pos.x,HQ[0].z-s.pos.z);
        return;
      }
    }
    let best = pts[0], bd = 1e9;
    const followPlayer = (b.order === 'follow' || b.order === 'regroup') && m.player.state !== 'dead';
    const tx = followPlayer ? m.player.pos.x : b.gx, tz = followPlayer ? m.player.pos.z : b.gz;
    if (s.spawnCount === 0 && mine) { m.spawn(s, 'hq'); return; }
    for (const q of pts) {
      const d = Math.hypot(q.x - tx, q.z - tz) + (q.obj >= 0 ? rand(0, 40) : rand(0, 25));
      if (d < bd) { bd = d; best = q; }
    }
    // Keep the player's free squad available for recall. A crew taking a
    // vehicle out on its own would be committed to the driver's objective.
    const ride = !mine || b.order === 'attack';
    // a scenario that hands a side its positions at the start (defences): squads sent to guard a held point begin there
    const plan = m.scenario?.sc.owners && s.spawnCount === 0 && !mine ? m.commanders[s.team]?.plan[s.squad] : undefined;
    const post = plan && plan.stance === 'defend' ? pts.find((q) => q.kind === 'obj' && q.obj === plan.obj) : undefined;
    if (post) { m.spawn(s, post.key); return; }
    if (s.spawnCount === 0 || (ride && bd > 170 && Math.random() < 0.6 && m.vehicles.some((v) => v.alive && v.home.team === s.team && v.type !== 'truck' && !v.reserved && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) < 8 && (!v.occupied || (v.ai && m.time < v.ai.wait))))) best = pts[0];
    // a vehicle the commander has ordered out is waiting for a crew: deploy at base and take it
    const waiting = m.commanders[s.team]?.pendingCrew.length && !mine ? pts.find((q) => q.kind === 'hq') : undefined;
    if (waiting) best = waiting;
    if(!m.spawn(s, best.key))return;
    if (best.kind === 'hq' && (ride || waiting)) this.tryMount(s, b);
  }

  /** Freshly spawned at HQ: crew a waiting vehicle when the objective is a long walk away. */
  private tryMount(s: Soldier, b: AIBrain) {
    const m = this.m, t = m.time;
    if (m.opts.training) return;
    if (m.frontier?.runners.has(s) && b.order==='none') {
      // Keep the supply truck available to the commander. A light courier
      // uses the same roads, boarding and recovery rules as other drivers.
      const carrier=m.vehicles.find(v=>v.team===s.team && v.alive && !v.reserved && !v.occupied &&
        v.type==='atv' && v.pos.distanceToSquared(s.pos)<65**2);
      if(carrier && this.crew(s,carrier,-1))return;
    }
    const cmd = m.commanders[s.team], er = cmd?.errand;
    if (er && !(s.team === m.player.team && s.squad === m.player.squad) && Math.hypot(er.truck.pos.x - s.pos.x, er.truck.pos.z - s.pos.z) < 90) { cmd.crewTruck(s, er.truck, er.job, er.tx, er.tz); if (s.vehicle) return; }
    if (cmd?.pendingCrew.length && !(s.team === m.player.team && s.squad === m.player.squad && !m.commanding)) {
      const k = cmd.pendingCrew.findIndex((q) => q.v.alive && !q.v.occupied && Math.hypot(q.v.pos.x - s.pos.x, q.v.pos.z - s.pos.z) < 120);
      if (k >= 0) { const q = cmd.pendingCrew.splice(k, 1)[0]; if (this.crew(s, q.v, q.obj)) return; }
      cmd.pendingCrew = cmd.pendingCrew.filter((q) => q.v.alive && !q.v.occupied);
    }
    if (b.goal < 0) this.assignGoal(s, b);
    if (b.goal < 0) return;
    const o = m.objectives[b.goal];
    if (!o || Math.hypot(o.def.x - s.pos.x, o.def.z - s.pos.z) < 140) return;
    for (const v of m.vehicles) {
      if (!v.alive || v.home.team !== s.team || v.type === 'truck' || (v.reserved && !(v.variant==='recovery' && m.vehicles.some(q=>q.requested && m.recoverable(v,q))))) continue;
      if (Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) > (v.spec.move === 'air' ? 16 : 8)) continue;
      if (!v.occupied) {
        if (v.spec.move === 'air' && Math.hypot(o.def.x - s.pos.x, o.def.z - s.pos.z) < 230) continue;
        let sea: number[] | null = null;
        if (v.spec.move === 'water') {
          // a boat is only worth taking when it can put us ashore close to the objective
          if (Math.hypot(v.pos.x - s.pos.x, v.pos.z - s.pos.z) > 95) continue;
          sea = this.waterPath(v.pos.x, v.pos.z, o.def.x, o.def.z);
          // the landing has to cut the walk at least in half
          if (!sea || sea.length < 8 || Math.hypot(sea[sea.length - 2] - o.def.x, sea[sea.length - 1] - o.def.z) > Math.min(170, Math.hypot(o.def.x - s.pos.x, o.def.z - s.pos.z) * 0.55)) continue;
        }
        const kind = m.squads[s.team][s.squad]?.kind;
        if (kind === 'logistics' || kind === 'recon' && v.spec.gun) continue; // logistics squads keep to their trucks, recon squads travel light
        if (Math.random() > (s.cls === 'crewman' || kind === 'vehicle' ? 1 : v.spec.gun ? 0.75 : 0.5)) continue;
        if (!m.enterVehicle(s, v)) continue;
        v.ai = { wait: t + (v.spec.move === 'air' ? rand(8, 12) : rand(5, 9)), goal: b.goal, dx: 1e9, dz: 1e9, path: sea ?? [], pi: 0, repathT: 0, stuckT: 0, sx: v.pos.x, sz: v.pos.z, backT: 0, backDir: 1, fails: 0, scanT: 0, target: null, aimT: 0, burst: 4, pauseT: 0, holdT: 0 };
        if (s.team === m.player.team) m.radio(s.team, s, RADIO2.mount);
        return;
      }
      // a squad under a standing order only rides with a vehicle going the same way
      if (v.ai && !v.pickup && v.driver && v.driver.ai && t < v.ai.wait && v.freeSeat() >= 0 && (!cmd?.orders[s.squad] || v.ai.goal === b.goal) && m.enterVehicle(s, v)) { this.setGoal(b, v.ai.goal); return; }
    }
  }

  private dismount(v: Vehicle, all: boolean) {
    for (const o of [...v.seats]) if (o && o.ai && (all || (o !== v.driver && o !== v.gunner))) this.m.exitVehicle(o);
    if (all) { v.ai = null; v.throttle = 0; v.steerIn = 0; }
  }

  /** Nearest visible enemy for a vehicle crew. */
  private scan(s: Soldier, range: number): Soldier | null {
    const m = this.m, r = range * m.vis;
    let best: Soldier | null = null, bd = r * r;
    for (const e of m.enemiesOf(s.team)) {
      if (e.state !== 'alive') continue;
      const d = s.dist2(e);
      if (d < bd && this.los(s, e)) { bd = d; best = e; }
    }
    return best;
  }

  /** AI helicopter pilot: wait for passengers, climb, fly straight to a landing spot short of the objective, set down, everybody out. */
  private fly(s: Soldier, b: AIBrain, v: Vehicle, dt: number) {
    const m = this.m, t = m.time, a = v.ai!;
    v.throttle = 0; v.steerIn = 0; v.lift = 0;
    if (t < a.wait) return;
    if (a.tx === undefined && !a.ret && v.alt < 1) {
      // nobody aboard yet: hold on the pad a little longer, then give the aircraft up
      if (!v.seats.some((q) => q && q !== s)) {
        a.waits = (a.waits ?? 0) + 1;
        if (a.waits > 3) { this.dismount(v, true); return; }
        a.wait = t + 6; return;
      }
      m.radio(s.team, s, RADIO2.liftoff);
    }
    const o = m.objectives[a.goal];
    if (a.tx === undefined) {
      // landing zone: open, dry ground on our side of the objective
      const hq = HQ[s.team];
      const ox = o ? o.def.x : 0, oz = o ? o.def.z : 0, l = Math.hypot(hq.x - ox, hq.z - oz) || 1;
      a.tx = ox; a.tz = oz;
      for (let i = 0; i < 16; i++) {
        const r = (o ? o.def.r : 20) + rand(18, 45), sp = rand(-0.9, 0.9);
        const [x, z] = m.nav.nearestFree(ox + ((hq.x - ox) / l * Math.cos(sp) - (hq.z - oz) / l * Math.sin(sp)) * r, oz + ((hq.z - oz) / l * Math.cos(sp) + (hq.x - ox) / l * Math.sin(sp)) * r);
        if (m.terrain.heightAt(x, z) < 0.6) continue;
        m.col.near(x, z, 7, _near);
        if (_near.length) continue;
        a.tx = x; a.tz = z; break;
      }
      a.holdT = t + 75;
    }
    const dx = a.tx! - v.pos.x, dz = a.tz! - v.pos.z, d = Math.hypot(dx, dz);
    const landing = d < (a.ret ? 7 : 22) || t > a.holdT || v.hp < v.spec.hp * 0.3;
    if (!landing) {
      v.lift = v.alt < 30 ? 1 : v.alt > 42 ? -0.4 : 0;
      const diff = angleDiff(v.yaw, yawTo(dx, dz));
      v.steerIn = clamp(diff * 2, -1, 1);
      // ease off so we arrive slow enough to set down
      const want = v.alt < 14 ? 0 : Math.min(v.spec.maxSpeed, d * 0.28 + 4) * (Math.abs(diff) > 0.6 ? 0.3 : 1);
      v.throttle = v.speed < want - 1 ? 1 : v.speed > want + 1 ? -1 : 0;
      return;
    }
    v.throttle = v.speed > 1.5 ? -1 : v.speed < -1.5 ? 1 : 0;
    v.lift = Math.abs(v.speed) < 7 ? -0.75 : 0;
    if (v.alt < 0.6 && Math.abs(v.speed) < 3) {
      v.speed = 0;
      if (a.ret) {
        // back on the pad: wait for the next group and take them where they are going
        a.ret = false; a.tx = undefined; a.waits = 0; a.wait = t + rand(9, 13);
        this.assignGoal(s, b, v.pos.x, v.pos.z);
        if (b.goal >= 0) a.goal = b.goal;
        if (Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) > 16) this.dismount(v, true);
        return;
      }
      const carried = v.seats.some((q) => q && q !== s);
      if (carried) m.radio(s.team, s, RADIO2.lz);
      if (carried && v.hp > v.spec.hp * 0.5) {
        // passengers out, pilot stays in and goes back for more
        this.dismount(v, false);
        a.ret = true; a.tx = v.home.x; a.tz = v.home.z; a.holdT = t + 110; a.wait = t + 2.5;
        m.radio(s.team, s, RADIO2.rtb);
      } else this.dismount(v, true);
    }
  }

  // ---- boats -----------------------------------------------------------------------------------
  private sea: Uint8Array | null = null;
  private static readonly SC = 8; // metres per water cell
  /** Coarse grid of water deep enough to float in, built once per match. */
  private seaGrid() {
    if (this.sea) return this.sea;
    const C = AISystem.SC, N = Math.ceil((MAP_HALF * 2) / C), g = new Uint8Array(N * N), m = this.m;
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -MAP_HALF + (i + 0.5) * C, z = -MAP_HALF + (j + 0.5) * C;
      let ok = true;
      for (let k = 0; k < 4 && ok; k++) if (m.terrain.heightAt(x + (k & 1 ? 3 : -3), z + (k & 2 ? 3 : -3)) > WATER_Y - 0.55) ok = false;
      if (ok) { m.col.near(x, z, 4, _near); if (_near.some((c) => c.y0 < WATER_Y + 1.5)) ok = false; }
      g[j * N + i] = ok ? 1 : 0;
    }
    return (this.sea = g);
  }
  /** Route over water from a boat to the floating cell closest to a target on land. Null when there is no water route. */
  waterPath(x0: number, z0: number, tx: number, tz: number): number[] | null {
    const C = AISystem.SC, N = Math.ceil((MAP_HALF * 2) / C), g = this.seaGrid();
    const ci = (x: number) => clamp(Math.floor((x + MAP_HALF) / C), 0, N - 1);
    let start = -1, sd = 1e9;
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) {
      const i = ci(x0) + di, j = ci(z0) + dj;
      if (i < 0 || j < 0 || i >= N || j >= N || !g[j * N + i]) continue;
      const d = di * di + dj * dj; if (d < sd) { sd = d; start = j * N + i; }
    }
    if (start < 0) return null;
    const prev = new Int32Array(N * N).fill(-2), q = [start];
    prev[start] = -1;
    let best = start, bd = 1e9;
    for (let h = 0; h < q.length; h++) {
      const c = q[h], i = c % N, j = (c / N) | 0;
      const d = Math.hypot(-MAP_HALF + (i + 0.5) * C - tx, -MAP_HALF + (j + 0.5) * C - tz);
      if (d < bd) { bd = d; best = c; }
      for (let k = 0; k < 8; k++) {
        const di = [1, -1, 0, 0, 1, 1, -1, -1][k], dj = [0, 0, 1, -1, 1, -1, 1, -1][k], ni = i + di, nj = j + dj;
        if (ni < 0 || nj < 0 || ni >= N || nj >= N) continue;
        const n = nj * N + ni;
        if (!g[n] || prev[n] !== -2) continue;
        if (di && dj && (!g[j * N + ni] || !g[nj * N + i])) continue; // no cutting corners past a headland
        prev[n] = c; q.push(n);
      }
    }
    const out: number[] = [];
    for (let c = best; c !== -1; c = prev[c]) out.unshift(-MAP_HALF + ((c % N) + 0.5) * C, -MAP_HALF + (((c / N) | 0) + 0.5) * C);
    return out;
  }

  /** AI coxswain: follow the water route, run the bow up to the shore nearest the objective, everybody out. */
  private sail(s: Soldier, v: Vehicle, dt: number) {
    const m = this.m, t = m.time, a = v.ai!;
    v.throttle = 0; v.steerIn = 0;
    if (t < a.wait) return;
    if (!a.path.length) {
      const dest = m.objectives[a.goal]?.def ?? v.home;
      a.path = this.waterPath(v.pos.x, v.pos.z, dest.x, dest.z) ?? [];
      a.pi = 0;
      if (!a.path.length) { this.dismount(v, true); return; }
    }
    if (a.holdT === 0) { a.holdT = t + 150; a.sx = v.pos.x; a.sz = v.pos.z; m.radio(s.team, s, RADIO2.boat); }
    while (a.pi < a.path.length - 2 && Math.hypot(a.path[a.pi] - v.pos.x, a.path[a.pi + 1] - v.pos.z) < 11) a.pi += 2;
    const wx = a.path[a.pi], wz = a.path[a.pi + 1], last = a.pi >= a.path.length - 2;
    const d = Math.hypot(wx - v.pos.x, wz - v.pos.z);
    a.stuckT += dt;
    if (a.stuckT > 4) { if (Math.hypot(v.pos.x - a.sx, v.pos.z - a.sz) < 3) a.fails += 2; a.stuckT = 0; a.sx = v.pos.x; a.sz = v.pos.z; }
    if ((last && d < 9) || a.fails > 3 || t > a.holdT || v.hp < v.spec.hp * 0.3) {
      if (Math.abs(v.speed) > 2) { v.throttle = -1; return; }
      v.speed = 0;
      m.radio(s.team, s, RADIO2.ashore);
      this.dismount(v, true);
      return;
    }
    const diff = angleDiff(v.yaw, yawTo(wx - v.pos.x, wz - v.pos.z));
    v.steerIn = clamp(diff * 2.4, -1, 1);
    const want = v.spec.maxSpeed * (1 - 0.7 * Math.min(1, Math.abs(diff) / 1.1)) * (last ? Math.min(1, d / 30 + 0.25) : 1);
    v.throttle = v.speed < want ? 1 : v.speed > want + 2 ? -1 : 0;
  }

  // ---- ladders ---------------------------------------------------------------------------------
  /** Runs before the usual behaviour. Returns true while the soldier is on the rungs and nothing else should move it. */
  private ladder(s: Soldier, b: AIBrain, dt: number): boolean {
    const m = this.m, t = m.time, L = b.lad!;
    if (!m.dyn.ladders.includes(L)) {
      s.climbing=false; s.ladder=undefined; b.lad=null; b.ladT=t+5;
      return false;
    }
    const fx = -Math.sin(L.yaw), fz = -Math.cos(L.yaw);
    if (b.roofPatient && (b.reviveTarget!==b.roofPatient || b.roofPatient.state!=='down' ||
        Math.abs(b.roofPatient.pos.y-L.y1)>1 || m.tasks.owner(b.roofPatient)!==s)) b.roofPatient=null;
    const busy = b.state === AIState.Move || b.state === AIState.Follow || b.state === AIState.Revive || b.state === AIState.Retreat;
    switch (b.ladPhase) {
      case 0: {
        if (busy || t > b.ladUntil) { b.lad = null; b.ladT = t + 20; return false; }
        // the foot of the ladder sits inside the structure's footprint: path to open ground beside it, then walk straight in
        const [ax, az] = m.nav.nearestFree(L.x - fx * 2.6, L.z - fz * 2.6);
        b.wx = ax; b.wz = az; b.wanderT = t + 5; b.crouchNow = false;
        if (Math.hypot(L.x - s.pos.x, L.z - s.pos.z) < 5 && Math.abs(s.pos.y - L.y0) < 1.6 && (b.state === AIState.Defend || b.state === AIState.Capture)) b.ladPhase = 4;
        return false;
      }
      case 4: {
        const bx = L.x - fx * 0.5, bz = L.z - fz * 0.5, dx = bx - s.pos.x, dz = bz - s.pos.z, d = Math.hypot(dx, dz);
        if (d < 0.45) { b.ladPhase = 1; return true; }
        if (t > b.ladUntil) { b.lad=null; b.roofPatient=null; b.ladT=t+5; return false; }
        planFootMotion(m,s,b,dx/d*3.2,dz/d*3.2,dt);
        this.moveFoot(s,b,dt,b.stepX,b.stepZ);
        s.yaw = turnToward(s.yaw,yawTo(dx,dz),dt,7,9); s.sprinting = false; s.crouch = false;
        return true;
      }
      case 1:
        s.climbing = true; s.crouch = false; s.prone = false; s.sprinting = false;
        s.ladder=L; s.airborne=false; b.velX=b.velZ=b.velY=0;
        s.yaw = turnToward(s.yaw,L.yaw,dt,10,18); s.pitch = damp(s.pitch,0,18,dt);
        s.speed = 2.4;
        if (traverseLadder(s,L,2.4,dt)) {
          s.ladder=undefined; s.speed=0;
          s.climbing = false; b.ladPhase = 2; b.ladUntil = t + rand(50, 100);
          // Cover searches use ground positions. Treat a rooftop casualty
          // here instead of dragging both soldiers off the parapet.
          if (b.roofPatient) b.dragDone=true;
          const hq = HQ[1 - s.team];
          b.lookYaw = yawTo(hq.x - s.pos.x, hq.z - s.pos.z);
        }
        return true;
      case 2:
        if (b.roofPatient && s.pos.y>=L.y1-1) return false;
        // A completed rooftop rescue can leave the medic in a temporary
        // combat state. Honour a ground-level follow order at the landing
        // instead of freezing there until the next tactical state change.
        const rejoin=(b.order==='follow'||b.order==='regroup')&&s.team===m.player.team&&
          m.player.state==='alive'&&m.player.pos.y<L.y1-1;
        if (rejoin || busy || t > b.ladUntil || s.pos.y < L.y1 - 1) {
          if (s.pos.y < L.y1 - 1) { b.lad = null; b.ladT = t + 30; return false; } // knocked or walked off
          b.ladUntil=Math.min(b.ladUntil,t);
          const dx=L.x+fx*1.15-s.pos.x,dz=L.z+fz*1.15-s.pos.z,dist=Math.hypot(dx,dz);
          if (dist>0.4 && t<b.ladUntil+4) {
            planFootMotion(m,s,b,dx/dist*3,dz/dist*3,dt);
            this.moveFoot(s,b,dt,b.stepX,b.stepZ);
            s.yaw=turnToward(s.yaw,yawTo(dx,dz),dt,7,9);
            return true;
          }
          if (dist>0.4) { b.lad=null; b.ladT=t+5; return false; }
          b.ladPhase = 3; s.pos.y = L.y1;
        }
        return b.ladPhase === 3;
      default:
        s.climbing = true; s.crouch = false; s.prone = false;
        s.ladder=L; s.airborne=false; b.velX=b.velZ=b.velY=0;
        s.yaw = turnToward(s.yaw,L.yaw,dt,10,18); s.pitch = damp(s.pitch,0,18,dt);
        traverseLadder(s,L,-3,dt); s.speed=3;
        if (s.pos.y <= L.y0 + 0.05) {
          s.ladder=undefined; s.speed=0;
          b.velX=-fx*3; b.velZ=-fz*3;
          s.pos.y = m.groundAt(s.pos.x, s.pos.z, L.y0 + 0.5);
          s.climbing = false; b.lad = null; b.ladT = t + rand(40, 80); b.destX = 1e9; b.repathT = 0;
        }
        return true;
    }
  }
  /** A defender with nothing to shoot at looks for a free ladder close by: high ground is worth the climb. */
  private seekLadder(s: Soldier, b: AIBrain) {
    const m = this.m, t = m.time;
    b.ladT = t + rand(9, 18);
    if (m.opts.training || b.passive || b.order === 'follow' || b.order === 'regroup' || b.order === 'hold') return;
    if (!(s.cls === 'support' || b.trait === 'cautious' || Math.random() < 0.45)) return;
    for (const L of m.dyn.ladders) {
      if (Math.hypot(L.x - s.pos.x, L.z - s.pos.z) > 42 || Math.abs(L.y0 - s.pos.y) > 2.5) continue;
      if (m.teams[s.team].some((o) => o !== s && o.ai && o.ai.lad === L)) continue;
      b.lad = L; b.ladPhase = 0; b.ladUntil = t + 16;
      if (s.team === m.player.team && s.dist2(m.player) < 60 * 60) m.radio(s.team, s, RADIO2.perch);
      return;
    }
  }

  private driveTo(v: Vehicle, a: VehicleAI, tx: number, tz: number, dt: number): boolean {
    const m = this.m, t = m.time;
    if (v.parked || t < v.stopUntil) {
      v.throttle = v.steerIn = a.stuckT = a.backT = 0;
      return true;
    }
    if (a.backT) {
      const retreat = Math.hypot(v.pos.x - a.sx, v.pos.z - a.sz);
      if (t < a.backT && retreat < 4 + a.fails && canBackUp(m, v)) {
        v.throttle = -1;
        // If neither axle can move, pivot under low power to work the
        // chassis off the obstruction before attempting the next leg.
        if (t > a.backT - 1.45 && retreat < .9) {
          v.steerIn = 0;
          v.yaw -= a.backDir * v.spec.turn * .9 * dt;
        } else v.steerIn = a.fails === 1 ? 0 : a.backDir * .55;
        return true;
      }
      // Stop before choosing a way out. Reversing alone isn't route progress.
      if (v.speed < -.25) { v.throttle = 1; v.steerIn = 0; return true; }
      a.backT = a.stuckT = a.pi = a.repathT = 0;
      a.path = vehicleDetour(m, v, tx, tz);
      a.detour = a.path.length > 0;
      a.dx = tx; a.dz = tz;
      a.navVersion = m.nav.vehicleVersion;
    }
    if (a.navVersion !== m.nav.vehicleVersion) {
      const previous=a.navVersion??-1;
      a.navVersion = m.nav.vehicleVersion;
      let x=v.pos.x, z=v.pos.z;
      route: for (let i=a.pi; i<a.path.length; i+=2) {
        const dx=a.path[i]-x, dz=a.path[i+1]-z, steps=Math.ceil(Math.hypot(dx,dz)/2);
        for (let j=1; j<=steps; j++) if (m.nav.closedSince(x+dx*j/steps,z+dz*j/steps,previous)) {
          a.path=[]; a.pi=0; a.repathT=0; m.nav.invalidations++; break route;
        }
        x+=dx; z+=dz;
      }
    }
    const dispatch=v.spec.heal && v.driver ? m.tasks.jobs.get(v.driver):undefined;
    const pickup=dispatch?.duty==='transport';
    if ((Math.abs(tx - a.dx) > 6 || Math.abs(tz - a.dz) > 6 || a.pi >= a.path.length) && t >= a.repathT) {
      a.path = m.nav.findPath(v.pos.x, v.pos.z, tx, tz, true);
      a.pi = 0; a.dx = tx; a.dz = tz; a.repathT = t + 3;
      a.detour = false;
      // A single road cell can still leave the van outside boarding range.
      // Try a vehicle-width approach before driving into a dead end.
      if (pickup && dispatch.stage === 'approach' && a.path.length === 2 &&
          Math.hypot(a.path[0] - tx, a.path[1] - tz) >= PATIENT_LOAD_RANGE) {
        const local = vehicleDetour(m, v, tx, tz, PATIENT_LOAD_RANGE);
        // A straight approach already uses the regular boarding brake.
        // Only switch to low-speed detour steering for an actual bend.
        if (local.length > 2) { a.path = local; a.detour = true; }
      }
    }
    let wx = tx, wz = tz;
    while (a.pi < a.path.length) {
      wx = a.path[a.pi]; wz = a.path[a.pi + 1];
      const distance = Math.hypot(wx - v.pos.x, wz - v.pos.z);
      if (a.detour ? distance > 1.2 : distance >= 7 || a.pi >= a.path.length - 2) break;
      a.pi+=2;
      if (a.detour) continue;
      // Count cleared road bends during detours, once per index for the
      // entire trip. Neither replanning nor waiting extends the hard deadline.
      const task=v.driver&&m.tasks.jobs.get(v.driver);
      if(task && a.pi>(task.outdoorSteps??0)){task.outdoorSteps=a.pi;task.stalledAt=t+11;}
    }
    // Vehicle cells are coarse. The last cell may be beyond medical reach.
    if (a.pi >= a.path.length || pickup && a.pi===a.path.length-2 && Math.hypot(wx-v.pos.x,wz-v.pos.z)<5) { wx = tx; wz = tz; }
    const diff = angleDiff(v.yaw, yawTo(wx - v.pos.x, wz - v.pos.z));
    v.steerIn = clamp(diff * 2.2, -1, 1);
    let maxS = v.spec.maxSpeed * (1 - 0.65 * Math.min(1, Math.abs(diff) / 1.2));
    if (a.detour) {
      const remaining = Math.hypot(wx - v.pos.x, wz - v.pos.z) - 1;
      maxS = Math.min(maxS, 7, Math.sqrt(Math.max(1, 3 * v.spec.accel * remaining)));
    }
    // The boarding check uses a radius around the van. A projected distance
    // along its nose oscillates during turns and misses off-axis pickups.
    // Use the same 2.4 × acceleration as the ground brake in Match, reserving
    // one simulation step for reaction. Creep the last stretch to seat range.
    if(pickup && dispatch.stage==='approach'){
      const remaining=Math.hypot(tx-v.pos.x,tz-v.pos.z)-4-Math.max(0,v.speed)*dt;
      const limit=Math.max(1.6,Math.sqrt(2*2.4*v.spec.accel*Math.max(0,remaining)));
      if(v.speed>limit)v.braking=true;
      maxS=Math.min(maxS,limit);
    }
    // things that were not there when the route was planned: parked or wrecked vehicles, and our own infantry
    {
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), look = 7 + Math.abs(v.speed) * 0.9;
      for (const o of m.vehicles) {
        if (o === v || o===v.tow || o.spec.move === 'air' && o.alt > 4) continue;
        const ox = o.pos.x - v.pos.x, oz = o.pos.z - v.pos.z, ahead = ox * fx + oz * fz;
        if (ahead < 0 || ahead > look + o.spec.hz) continue;
        const side = ox * fz - oz * fx; // + means the obstacle is to our left
        const gap = v.spec.hx + Math.max(o.spec.hx, o.spec.hz) + 0.8;
        if (Math.abs(side) > gap) continue;
        const lead = v.spec.hz * .55 + .5 + Math.max(0, v.speed) ** 2 / (4 * v.spec.accel);
        if (blocksLane(o, v.pos.x + fx * lead, v.pos.y, v.pos.z + fz * lead, v.spec.hx + .15, v.spec.height)) {
          maxS = 0;
        }
        if (a.detour) continue;
        // Both drivers keep right on a head-on approach. Tiny changes in
        // heading shouldn't send them swerving back across each other.
        const oncoming = o.driver && Math.cos(o.yaw - v.yaw) < -.7;
        const turn = side >= (oncoming ? -.6 * gap : 0) ? -1 : 1;
        v.steerIn = clamp(v.steerIn + turn * (1.2 - Math.abs(side) / gap), -1, 1);
        maxS = Math.min(maxS, ahead < 5 + o.spec.hz ? 1.5 : v.spec.maxSpeed * 0.4);
      }
      const mates = m.teams[v.team < 0 ? 0 : v.team];
      for (let i = 0; i < mates.length; i++) {
        const o = mates[i];
        if (o.state === 'dead' || o.vehicle) continue;
        const ox = o.pos.x - v.pos.x, oz = o.pos.z - v.pos.z, ahead = ox * fx + oz * fz;
        if (ahead < v.spec.hz || ahead > v.spec.hz + 4 + Math.abs(v.speed) * 0.6 || Math.abs(ox * fz - oz * fx) > v.spec.hx + 0.6) continue;
        if(pickup && o===dispatch.target && o.state==='down')continue;
        maxS = Math.min(maxS, 0.5); // wait for the man to clear the road
      }
    }
    v.throttle = v.speed < maxS ? 1 : v.speed > maxS + (a.detour || !maxS ? .4 : 3) ? -1 : 0;
    // facing well away from the route: stop and pivot on the spot instead of swinging wide into scenery
    if (Math.abs(diff) > (a.detour ? .18 : .75)) {
      v.throttle = v.speed > 1 ? -1 : 0;
      v.steerIn = 0;
      if (Math.abs(v.speed) < 2.5) v.yaw += Math.sign(diff) * Math.min(Math.abs(diff), v.spec.turn * 0.9 * dt);
      return true;
    }
    // Count driving time across short pivots. Wheel speed can stay positive
    // indefinitely while both axles are being pushed back by scenery.
    if (!a.stuckT) { a.sx = v.pos.x; a.sz = v.pos.z; }
    a.stuckT += dt;
    if (a.stuckT > DRIVE_STALL_SECONDS) {
      const distance = Math.hypot(v.pos.x - a.sx, v.pos.z - a.sz);
      if (distance < 3.5 * v.mobF * (v.fuel ? 1 : .2)) {
        a.fails++;
        a.backT = t + 2;
        a.backDir = a.fails === 1 ? (diff > 0 ? -1 : 1) : -a.backDir;
      } else if (distance > 12 && a.fails > 0) a.fails--;
      a.stuckT = 0; a.sx = v.pos.x; a.sz = v.pos.z;
    }
    return a.fails < 5;
  }

  /** AI driver: carry the crew towards the objective, dismount short of it; armored vehicles stay crewed and engage. */
  private recover(s: Soldier, v: Vehicle, a: VehicleAI, dt: number) {
    const m=this.m,t=m.time;
    let job=m.tasks.jobs.get(s);
    if (!job && t>=v.scanRecovery && !v.gunOut) {
      v.scanRecovery=t+1;
      let target:Vehicle|undefined, best=230;
      for (const q of m.vehicles) {
        if (!m.recoverable(v,q) || !m.tasks.available(s,q,t)) continue;
        if (!q.requested && !m.needsRecovery(q)) continue;
        const score=v.pos.distanceTo(q.pos)-(q.requested?60:0);
        if (score<best) { target=q; best=score; }
      }
      if (target) {
        m.tasks.support.recovery.opportunities++;
        job=m.tasks.reserve(s,target,'recovery',target.requested?95:65,t);
      }
    }
    if (!job || job.duty!=='recovery') return false;
    const q=job.target as Vehicle;
    const finish=(result:'failed'|'complete'|'cancel',reason?:string)=>{
      if (result==='complete') q.requested=false;
      m.tasks.release(s,t,result,reason);
      v.tow=null; v.braking=false; v.throttle=v.steerIn=0;
      a.path=[]; a.dx=1e9; a.repathT=a.backT=0;
      return true;
    };
    if (!m.recoverable(v,q) || v.gunOut) return finish('cancel',v.gunOut?'equipment unavailable':'vehicle unavailable');
    if(job.stage!=='approach' && v.tow!==q)return finish('cancel','connection lost');
    const base=HQ[s.team];
    let home:{x:number;z:number}=base;
    if(v.tow && Math.hypot(v.pos.x-base.x,v.pos.z-base.z)>75){
      let best=Math.hypot(v.pos.x-base.x,v.pos.z-base.z)-75;
      for(const facility of m.built){
        if(facility.kind!=='repair'||!facility.done||facility.hp<=0||facility.team!==s.team)continue;
        const d=Math.hypot(v.pos.x-facility.x,v.pos.z-facility.z);
        if(d<best){best=d;home=facility;}
      }
    }
    if(v.tow&&job.destination!==home) {job.best=Infinity;a.path=[];a.repathT=0;a.dx=1e9;}
    const inReach=!v.tow && v.pos.distanceTo(q.pos)<=10;
    const blocked=inReach && !m.clearTowLine(v,q);
    // Allow one driving interval to clear the line. Closing the gap against
    // a wall can keep resetting the route timer without enabling a hookup.
    if (blocked) {
      job.towBlockedSince??=t;
      if (t-job.towBlockedSince>=DRIVE_STALL_SECONDS) return finish('failed','connection blocked');
    } else job.towBlockedSince=undefined;
    const travel=v.tow ? Math.hypot(v.pos.x-home.x,v.pos.z-home.z)>(home===base?75:9) : !inReach || blocked;
    const dest=v.tow?home:q.pos;
    if (!m.tasks.advance(job,v.tow?(travel?'return':'assist'):'approach',dest,t)) return finish('failed');
    v.braking=!travel;
    if(v.tow && travel){
      // A disabled follower may be slower than the rig. Let it take up slack
      // before the ordinary cable limit breaks the connection.
      const gap=v.pos.distanceTo(q.pos);
      if(gap>13 || gap>11 && v.speed>2){
        v.braking=true;v.throttle=v.steerIn=0;
        return true;
      }
    }
    if (travel) {
      if (!this.driveTo(v,a,dest.x,dest.z,dt)) return finish('failed','route blocked');
      return true;
    }
    v.throttle=v.steerIn=0;
    if (Math.abs(v.speed)>=1) return true;
    if (!v.tow) {
      m.toggleTow(v,q);
      if (!v.tow) return finish('failed','connection blocked');
      a.path=[]; a.dx=1e9; a.repathT=a.backT=0;
    } else {
      if (q.hp>=q.spec.hp*0.85 && q.mob>=0.75 && q.eqp>=0.6) return finish('complete');
      // Parked service is productive while the cable remains connected.
      job.stalledAt=t+7;
    }
    return true;
  }

  private supplyRun(s:Soldier,v:Vehicle,a:VehicleAI,dt:number){
    const m=this.m,t=m.time,cmd=m.commanders[s.team],job=m.tasks.jobs.get(s);
    if(job?.duty!=='supply'||job.target!==v){this.dismount(v,true);return;}
    v.throttle=v.steerIn=0;
    const back=job.stage==='return';
    const x=a.tx!,z=a.tz!,d=Math.hypot(x-v.pos.x,z-v.pos.z);
    const site=back?null:m.fobNear(s.team,x,z,1);
    const useful=!!site&&site.hp>0&&((v.cargo>0&&site.supplies<FOB_MAX_SUPPLY)||(v.ammoCargo>0&&site.ammo<BUILD.fobAmmo));
    const valid=m.tasks.advance(job,back?'return':'approach',job.destination,t);
    if(t<a.wait)return;
    v.braking=false;
    const damaged=v.hp<v.spec.hp*0.3;
    if(!damaged && valid && (back||useful) && d>(back?10:18) && this.driveTo(v,a,x,z,dt))return;
    v.braking=true;
    if(Math.abs(v.speed)>=1 && valid)return;
    const finish=(reason:string)=>{
      m.tasks.release(s,t,job.delivered && reason==='returned to base'?'complete':'failed',reason);
      this.dismount(v,true);
    };
    if(back){finish(d<=10?'returned to base':'return interrupted');return;}
    const delivered=site&&useful&&d<30&&!m.unloadSupplies(s,site,v);
    const reason=delivered?'supplies delivered':!site?'destination lost':!useful?'no compatible demand':damaged?'vehicle disabled':'route unavailable';
    cmd.deliveryResult(v,x,z,!!delivered,reason);
    if(delivered)job.delivered=(job.delivered??0)+1;
    if(damaged||t>=job.expires){finish(reason);return;}
    const stops=job.stops??=new Set<number>();
    if(site)stops.add(site.id);
    // One visit per site per trip. Re-evaluate actual stock after every unload.
    const next=m.fobs.filter(f=>f.team===s.team&&f.hp>0&&!stops.has(f.id)&&cmd.parcel?.id!==f.id&&
      !cmd.deliveryPending(f.x,f.z)&&((v.cargo>0&&f.supplies<240)||(v.ammoCargo>0&&f.ammo<BUILD.fobAmmo*0.25)))
      .sort((p,q)=>p.supplies-q.supplies)[0];
    const dest=next??v.home;
    a.tx=dest.x;a.tz=dest.z;a.path=[];a.dx=1e9;a.repathT=a.backT=a.fails=a.stuckT=0;
    job.destination=dest; job.best=Infinity;job.stalledAt=t+11;
    job.stage=next?'approach':'return';
  }

  /** Board nearby free AI on arrival. The player always chooses whether to board. */
  private pickup(s: Soldier, v: Vehicle, a: VehicleAI, dt: number) {
    const m = this.m, request = v.pickup!, cmd = m.commanders[s.team];
    const group = m.squadMembers(s.team, request.squad)
      .filter(q => q.state === 'alive' && !q.vehicle && !q.dragging && !q.climbing &&
        !q.airborne && !m.tasks.jobs.has(q))
      .sort((p,q) => p.dist2(v) - q.dist2(v));
    const hasPassenger = () => v.seats.some(q => q && q !== s && q.squad === request.squad);
    const target = group.find(q => q.isPlayer) ?? group[0];
    v.throttle = v.steerIn = 0;
    if (m.time >= request.deadline || !target || v.freeSeat() < 0 || v.mob < 0.25) {
      cmd.rideResult(v, hasPassenger());
      return;
    }
    if (!request.departAt && target.dist2(v) > 8**2) {
      v.braking = false;
      if (!this.driveTo(v,a,target.pos.x,target.pos.z,dt)) cmd.rideResult(v,hasPassenger());
      return;
    }
    v.braking = true;
    if (Math.abs(v.speed) > 1) return;
    if (!request.departAt) {
      request.departAt = m.time + 12;
      if (s.team === m.player.team) {
        m.notice(`${v.spec.name} waiting · 12 s to board`, true);
        m.addMark(s.team,'note',v.pos.x,v.pos.y + 2,v.pos.z,s.name,'Pickup',12);
      }
    }
    const reserved = group.some(q => q.isPlayer) ? 1 : 0;
    for (const q of group) {
      if (!q.ai || q.dist2(v) > 9**2 || v.seats.length - 1 - v.passengers <= reserved) continue;
      if (m.enterVehicle(q,v)) this.setGoal(q.ai, a.goal);
    }
    if (m.time >= request.departAt || v.freeSeat() < 0) cmd.rideResult(v,hasPassenger());
  }

  private drive(s: Soldier, b: AIBrain, v: Vehicle, dt: number) {
    const m = this.m, t = m.time, a = v.ai!;
    if (v.pickup) { this.pickup(s,v,a,dt); return; }
    // The last wave member must participate on foot. A parked crew cannot
    // capture a zone, so an indefinite vehicle hold would deadlock Survival.
    const stranded=m.survival?.footlessSince;
    if(stranded!==undefined && (m.survival!.left===1 || t-stranded>25) &&
       s.team!==m.opts.playerTeam && v.spec.move==='ground' &&
       !v.afloat && !v.tow && !v.railLength && Math.abs(v.speed)<1.5 && t>=a.wait){
      this.dismount(v,true);
      v.noBoardT=t+12;
      b.order='none'; b.destX=1e9; b.repathT=0;
      this.setGoal(b,0);
      return;
    }
    const medical=m.tasks.jobs.get(s);
    if(medical?.duty==='transport'){
      const patient=medical.target as Soldier;
      const boarded=patient.vehicle===v;
      const valid=patient.state==='down'&&(!patient.vehicle||boarded)&&!patient.draggedBy&&!patient.reviver&&
        !v.gunOut&&v.spec.heal>0&&(!patient.aid||v.pos.distanceTo(patient.pos)<8);
      const dest=boarded?medical.destination:patient.pos;
      // Keep treating an urgent patient or one we'd have to reverse away from.
      // A past detour can leave fails > 0 even while closing in for pickup.
      const providingAid=!boarded && patient.aid && (patient.downT<3||a.backT>0) && m.haven(patient,8)===v;
      const canLoad=!boarded && v.pos.distanceTo(patient.pos)<PATIENT_LOAD_RANGE && m.canReachPatient(s,patient);
      const arrived=boarded ? Math.hypot(v.pos.x-dest.x,v.pos.z-dest.z)<10 || t>=(medical.fieldCareAt??t) :
        !!providingAid || canLoad;
      v.throttle=v.steerIn=0;v.braking=arrived;
      if(valid&&m.tasks.advance(medical,arrived?'assist':boarded?'return':'approach',dest,t)){
        if(arrived){
          if(canLoad && !patient.isPlayer && Math.abs(v.speed)<1 && m.collectPatient(s,patient,v)){
            medical.destination=m.careDestination(v);
            medical.fieldCareAt=t+26;
            a.path=[];a.dx=1e9;a.repathT=a.backT=a.fails=0;
          }
          return;
        }
        if(this.driveTo(v,a,dest.x,dest.z,dt))return;
      }
      // A blocked return must never strand a casualty aboard a moving van.
      if(valid&&boarded&&medical.stage==='return'){
        medical.fieldCareAt=t;v.braking=true;return;
      }
      if(boarded)m.exitVehicle(patient);
      m.tasks.release(s,t,valid?'failed':'cancel',valid?'transport route stalled':
        patient.state!=='down'?'patient unavailable':v.gunOut?'equipment unavailable':'other care');
      v.braking=false;a.path=[];a.repathT=a.fails=a.backT=0;a.dx=1e9;
      return;
    }
    if (v.variant==='recovery' && this.recover(s,v,a,dt)) return;
    if(m.frontier && v.type==='atv' && !a.job) {
      const {target,stop}=m.frontier.courier(s,v);
      v.braking=stop || t<a.wait;
      v.throttle=v.steerIn=0;
      if(!v.braking&&!this.driveTo(v,a,target.x,target.z,dt)){
        this.dismount(v,true);
        v.noBoardT=t+12;
        b.thinkT=0;
      }
      return;
    }
    if(a.job==='supply'){this.supplyRun(s,v,a,dt);return;}
    if (a.job) {
      // A builder must dismount before the actual site validation and transfer.
      const build=m.tasks.jobs.get(s);
      if(build?.duty!=='fob'||build.target!==v){this.dismount(v,true);return;}
      const progressing=m.tasks.advance(build,'approach',build.destination,t);
      v.throttle = 0; v.steerIn = 0;
      if (t < a.wait) return;
      const d = Math.hypot(a.tx! - v.pos.x, a.tz! - v.pos.z);
      const ok = progressing && d > 13 && v.hp > v.spec.hp * 0.3 && this.driveTo(v, a, a.tx!, a.tz!, dt);
      if (ok) return;
      build.stage='assist';
      this.dismount(v, true);
      v.speed = 0;
      {
        // short of the destination (blocked or shot up): still set the outpost up here if the ground allows it
        s.yaw = d < 30 ? yawTo(a.tx! - s.pos.x, a.tz! - s.pos.z) : v.yaw + 1.57;
        const reason=m.buildFob(s);
        m.tasks.release(s,t,reason?'failed':'complete',reason||'outpost established');
        if(reason)v.idleT=95;
        const f = m.fobNear(s.team, s.pos.x, s.pos.z, 30);
        if (f) m.unloadSupplies(s, f, v);
      }
      return;
    }
    if (v.railLength) {
      v.throttle=t<a.wait ? 0 : 1;
      if (v.railDistance>=v.railLength-0.1) this.dismount(v,true);
      return;
    }
    if (v.spec.move === 'air') { this.fly(s, b, v, dt); return; }
    if (v.spec.move === 'water') { this.sail(s, v, dt); return; }
    const o = m.objectives[a.goal];
    if (!o || v.hp < v.spec.hp * 0.25) { this.dismount(v, true); return; }
    v.throttle = 0; v.steerIn = 0;
    if (t < a.wait) return;
    this.scanVehicle(s, v, a, dt);
    const dist = Math.hypot(o.def.x - v.pos.x, o.def.z - v.pos.z);
    if (!v.spec.gun) {
      const humanGunner = m.player.vehicle === v && v.mountAt(m.player.seat);
      if (dist < o.def.r + 30 || (!humanGunner && a.target && s.dist2(a.target) < 55 * 55)) {
        if(v.spec.heal||v.variant==='recovery'){
          // Let passengers continue on foot and keep a driver available for dispatch.
          if(!a.holdT)a.holdT=t+(v.spec.heal?75:45);
          if(t<a.holdT){if(v.passengers)m.dismountPassengers(v);return;}
        }
        this.dismount(v, true); return;
      }
      if (!this.driveTo(v, a, o.def.x, o.def.z, dt)) this.dismount(v, true);
      return;
    }
    // --- armored vehicle
    const hq = HQ[s.team];
    if (this.repairRun(v, a, dt)) return;
    if (v.ammo <= 0 || (a.holdT < 0 && v.ammo < v.spec.ammo * 0.7)) {
      a.holdT = -1; // rearming run
      if (Math.hypot(hq.x - v.pos.x, hq.z - v.pos.z) > 25) { if (!this.driveTo(v, a, hq.x + (s.team === 0 ? 8 : -8), hq.z + 14, dt)) this.dismount(v, true); }
      return;
    }
    if (a.holdT < 0) a.holdT = 0;
    const operator = v.operator;
    if (operator?.ai && !operator.ai.passive) this.operateTurret(operator, v, a, dt);
    if (a.target?.state === 'alive') {
      if (v.passengers && dist < 130) this.dismount(v, false);
      return;
    }
    if (dist < o.def.r + 38) {
      this.dismount(v, false);
      if (o.owner === s.team && o.n[1 - s.team] === 0) {
        if (!a.holdT) a.holdT = t + rand(14, 26);
        if (t > a.holdT) { this.assignGoal(s, b, v.pos.x, v.pos.z); a.goal = b.goal; a.holdT = 0; a.dx = 1e9; }
      } else a.holdT = 0;
      return;
    }
    if (!this.driveTo(v, a, o.def.x, o.def.z, dt)) this.dismount(v, true);
  }

  private scanVehicle(s: Soldier, v: Vehicle, a: VehicleAim, dt: number) {
    a.scanT -= dt;
    if (a.scanT > 0) return;
    a.scanT = 0.45;
    const tg = this.scan(s, v.spec.gun === 2 ? 210 : v.spec.gun ? 170 : 75);
    if (tg !== a.target) { a.target = tg; a.aimT = this.m.time + 0.9 * s.ai!.reactMul; }
  }

  /** Select within this station's field of view. A nearer opponent on the other
   * side of the aircraft must never distract a door gunner from their own side. */
  private scanMount(v: Vehicle, gun: VehicleMount) {
    const m = this.m, missile = gun.kind === 'missile';
    let best: Soldier | null = null, nearest = ((missile ? 175 : 120) * m.vis) ** 2;
    for (const e of m.enemiesOf(v.team)) {
      if (e.state !== 'alive') continue;
      const d2 = e.pos.distanceToSquared(_pivot);
      if (d2 >= nearest || d2 < (missile ? 20 ** 2 : gun.length ** 2)) continue;
      const dx = e.pos.x - _pivot.x, dz = e.pos.z - _pivot.z;
      if (Math.abs(angleDiff(v.yaw + gun.center, yawTo(dx, dz))) > gun.arc) continue;
      const y = mountTargetY(e), pitch = Math.atan2(y - _pivot.y, Math.hypot(dx, dz));
      if (pitch < gun.minPitch || pitch > gun.maxPitch || !this.visible(_pivot.x, _pivot.y, _pivot.z, e, y)) continue;
      nearest = d2;
      best = e;
    }
    return best;
  }

  private operateMount(s: Soldier, v: Vehicle, gun: VehicleMount, a: VehicleAim, dt: number) {
    const m = this.m, t = m.time, b = s.ai!, missile = gun.kind === 'missile';
    const center = v.yaw + gun.center;
    if (v.gunOut || !gun.ammo || (missile && v.alt <= 3.5)) {
      a.target = null;
      a.scanT = 0;
      return;
    }
    mountPivot(v, gun, _pivot);
    a.scanT -= dt;
    if (a.scanT <= 0 || (a.target && a.target.state !== 'alive')) {
      a.scanT = .35;
      const target = this.scanMount(v, gun);
      if (target !== a.target) {
        a.target = target;
        a.aimT = t + (missile ? .75 : .45) * b.reactMul;
      }
    }
    const e = a.target;
    const dx = e ? e.pos.x - _pivot.x : 0, dz = e ? e.pos.z - _pivot.z : 0;
    const yaw = e ? yawTo(dx, dz) : center;
    const pitch = e ? Math.atan2(mountTargetY(e) - _pivot.y, Math.hypot(dx, dz)) : 0;
    // For a limited arc, turn through the centre, never through the hull.
    const turn = gun.arc >= Math.PI ? angleDiff(gun.yaw, yaw) : angleDiff(center, yaw) - angleDiff(center, gun.yaw);
    setMountAim(v, gun, gun.yaw + clamp(turn, -4 * dt, 4 * dt), gun.pitch + clamp(pitch - gun.pitch, -3 * dt, 3 * dt));
    if (!e || t < a.aimT || t < a.pauseT || gun.cooldown > 0 ||
        Math.abs(angleDiff(gun.yaw, yaw)) > .025 || Math.abs(gun.pitch - pitch) > .025 ||
        (missile && e.pos.distanceToSquared(_pivot) < 20 ** 2) ||
        !this.visible(_pivot.x, _pivot.y, _pivot.z, e, mountTargetY(e))) return;
    const sig = (missile ? .014 : .019) * b.aimMul * (e.isPlayer ? 1.35 : 1);
    const oldYaw = gun.yaw, oldPitch = gun.pitch;
    setMountAim(v, gun, yaw + gauss() * sig, pitch + gauss() * sig * .7);
    const fired = m.fireMount(v, s);
    setMountAim(v, gun, oldYaw, oldPitch);
    if (fired && (missile || --a.burst <= 0)) {
      a.burst = 4 + ((Math.random() * 4) | 0);
      a.pauseT = t + (missile ? 2.8 : rand(.6, 1.25));
    }
  }

  private operateTurret(s: Soldier, v: Vehicle, a: VehicleAim, dt: number) {
    const m = this.m, t = m.time, b = s.ai!;
    const tg = a.target;
    if (tg && tg.state === 'alive' && !concealed(m,tg,s.dist2(tg))) {
      const ty = tg.vehicle ? tg.pos.y + 1.3 : tg.pos.y + 1.0;
      const dx = tg.pos.x - v.pos.x, dz = tg.pos.z - v.pos.z, d = Math.hypot(dx, dz) || 1;
      const wantYaw = yawTo(dx, dz), wantPitch = clamp(Math.atan2(ty - (v.pos.y + 2.45) - (v.spec.gun === 2 ? 0.9 : 0), d), -0.14, 0.5);
      v.turretYaw += clamp(angleDiff(v.turretYaw, wantYaw), -2 * dt, 2 * dt);
      v.turretPitch += (wantPitch - v.turretPitch) * Math.min(1, dt * 8);
      if (t > a.aimT && t > a.pauseT && v.cooldown <= 0 && Math.abs(angleDiff(v.turretYaw, wantYaw)) < 0.06) {
        const sig = (v.spec.gun === 2 ? 0.011 : 0.016) * b.aimMul * (tg.isPlayer ? 1.5 : 1);
        const ky = v.turretYaw, kp = v.turretPitch;
        v.turretYaw += gauss() * sig; v.turretPitch += gauss() * sig * 0.6;
        m.fireCannon(v, s);
        v.turretYaw = ky; v.turretPitch = kp;
        if (--a.burst <= 0) { a.burst = 3 + ((Math.random() * 3) | 0); a.pauseT = t + rand(1, 2.2); }
      }
      return;
    }
    v.turretYaw += clamp(angleDiff(v.turretYaw, v.yaw), -1.2 * dt, 1.2 * dt);
  }

  /**
   * A badly damaged armoured vehicle with no target drives to a friendly repair station (or headquarters when that is
   * closer) and waits there until it is mostly mended. Returns true while that is what the crew is doing.
   */
  private repairRun(v: Vehicle, a: VehicleAI, dt: number): boolean {
    const m = this.m, sp = v.spec, hurt = v.hp < sp.hp * 0.5 || v.mob < 0.5 || v.eqp < 0.5;
    if (!a.fix) {
      if (!hurt || (a.target && a.target.state === 'alive')) return false;
      const hq = HQ[v.team];
      let bx = hq.x + (v.team === 0 ? 8 : -8), bz = hq.z + 14, bd = Math.hypot(bx - v.pos.x, bz - v.pos.z);
      for (const st of m.built) {
        if (st.kind !== 'repair' || !st.done || st.team !== v.team) continue;
        const d = Math.hypot(st.x - v.pos.x, st.z - v.pos.z);
        if (d < bd) { bd = d; [bx, bz] = m.nav.nearestFree(st.x + 6, st.z); }
      }
      if (bd > 320) return false;
      a.fix = { x: bx, z: bz }; a.dx = 1e9;
    }
    const f = a.fix, done = v.hp >= sp.hp * 0.85 && v.mob >= 0.8 && v.eqp >= 0.8;
    if (done || (!m.built.some((st) => st.kind === 'repair' && st.team === v.team && Math.hypot(st.x - f.x, st.z - f.z) < 12) && Math.hypot(HQ[v.team].x - f.x, HQ[v.team].z - f.z) > 40)) { a.fix = null; a.dx = 1e9; return false; }
    if (Math.hypot(f.x - v.pos.x, f.z - v.pos.z) > 7) { if (!this.driveTo(v, a, f.x, f.z, dt)) { a.fix = null; return false; } }
    else { v.throttle = 0; v.steerIn = 0; }
    return true;
  }

  /** Commander hands a squad a new objective: members who are not fighting switch straight away. */
  retask(team: number, squad: number, obj: number, announce = true) {
    const m = this.m, p = m.player;
    for (const s of m.teams[team]) {
      const b = s.ai;
      if (!b || b.passive || s.squad !== squad || s.state !== 'alive' || s.vehicle || b.target) continue;
      if (team === p.team && squad === p.squad && b.order !== 'none' && !m.commanding) continue;
      if (b.rogue) continue;
      if (b.goal !== obj) { this.setGoal(b, obj); b.destX = 1e9; }
    }
    if (announce && team === p.team && squad !== p.squad && m.objectives[obj] && Math.random() < 0.5) m.radio(team, null, m.objectives[obj].owner === team ? ['Command: {sq} squad, hold {obj}.', 'Command: {sq}, dig in at {obj}.'] : ['Command: {sq} squad, take {obj}.', 'Command: {sq}, push on {obj}.'], { sq: SQUAD_NAMES[squad % SQUAD_NAMES.length], obj: m.objectives[obj].def.name });
  }

  private assignGoal(s: Soldier, b: AIBrain, fromX = s.pos.x, fromZ = s.pos.z) {
    const m = this.m;
    if(m.colossus && !m.commanders[s.team]?.orders[s.squad]){
      const idx=ironTarget(m,s.team);
      if(idx>=0){this.setGoal(b,idx);return;}
    }
    if (!m.objectives.length) { b.goal = -1; const e = HQ[1 - s.team]; b.gx = e.x * 0.3; b.gz = e.z; return; }
    // follow the commander's plan for this squad, unless the player has the squad under orders
    const plan = m.commanders[s.team]?.plan[s.squad];
    const mine = s.team === m.player.team && s.squad === m.player.squad && !m.commanding;
    b.rogue = !!plan && Math.random() > (b.trait === 'lone' ? 0.45 : b.trait === 'bold' ? 0.8 : 0.94);
    if (plan && m.objectives[plan.obj] && !(mine && b.order !== 'none') && !b.rogue) { this.setGoal(b, plan.obj); return; }
    let best = -1, bs = -1;
    for (const o of m.objectives) {
      let v: number;
      const foes = o.n[1 - s.team];
      if (o.owner !== s.team && !m.mode.canCapture(m, o, s.team)) v = 0.02;
      else if (o.owner === s.team) v = !m.mode.canCapture(m, o, 1 - s.team) ? 0.02 : foes > 0 ? 1.7 : 0.22;
      else if (o.owner < 0) v = 1.25;
      else v = 1.0;
      let assigned = 0;
      for (const mate of m.teams[s.team]) if (mate !== s && mate.ai && mate.ai.goal === o.idx && mate.state !== 'dead') assigned++;
      const d = Math.hypot(o.def.x - fromX, o.def.z - fromZ);
      const sc = (v / (1 + d / 140)) / (1 + assigned * 0.45) * rand(0.75, 1.25);
      if (sc > bs) { bs = sc; best = o.idx; }
    }
    this.setGoal(b, best);
  }

  /** Point one soldier at an objective now, whatever they were heading for. */
  setGoalFor(s: Soldier, obj: number) { if (s.ai) { this.setGoal(s.ai, obj); s.ai.destX = 1e9; s.ai.holdT = 0; } }
  /** Put a soldier at the wheel of a parked vehicle and send it to an objective. */
  crew(s: Soldier, v: Vehicle, goal: number): boolean {
    const m = this.m;
    if (!s.ai || m.tasks.jobs.has(s) || v.occupied || !v.alive || !m.enterVehicle(s, v)) return false;
    this.resumeDriver(s, v, goal, v.spec.move === 'air' ? 6 : 3);
    return true;
  }
  /** Resume in place, including in flight. The old route may start hundreds of metres away. */
  resumeDriver(s: Soldier, v: Vehicle, goal: number, wait = 0) {
    if (s !== v.driver || !s.ai) return;
    s.ai.goal = goal;
    v.parked = v.braking = false;
    v.stopUntil = v.throttle = v.steerIn = v.lift = 0;
    v.ai = { wait: this.m.time + wait, goal, dx: 1e9, dz: 1e9, path: [], pi: 0, repathT: 0, stuckT: 0, sx: v.pos.x, sz: v.pos.z, backT: 0, backDir: 1, fails: 0, scanT: 0, target: null, aimT: 0, burst: 4, pauseT: 0, holdT: 0 };
  }
  setGoal(b: AIBrain, idx: number) {
    const m = this.m;
    if (!m.objectives[idx]) return;
    b.goal = idx;
    b.holdT = 0;
    const o = m.objectives[idx].def;
    for (let i = 0; i < 8; i++) {
      const a = rand(0, 6.28), r = rand(2, o.r * 0.62);
      b.gx = o.x + Math.cos(a) * r; b.gz = o.z + Math.sin(a) * r;
      if (!m.nav.isBlocked(b.gx, b.gz)) break;
    }
    [b.gx, b.gz] = m.nav.nearestFree(b.gx, b.gz);
    b.wx = b.gx; b.wz = b.gz;
  }

  los(s: Soldier, e: Soldier): boolean {
    const ty = e.zombie?e.bodyY+e.eye*.85:e.vehicle ? e.pos.y + 1.5 : e.pos.y + (e.prone ? 0.3 : e.crouch ? 0.9 : 1.4) - e.leanDrop - e.tuck;
    return this.visible(s.pos.x, s.pos.y + s.eye, s.pos.z, e, ty);
  }

  private visible(ox: number, oy: number, oz: number, e: Soldier, ty: number) {
    const m = this.m;
    const x = e.pos.x + e.leanX, z = e.pos.z + e.leanZ;
    let dx = x - ox, dy = ty - oy, dz = z - oz;
    if (concealed(m,e,dx*dx+dz*dz)) return false;
    const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
    if (d < 1) return true;
    dx /= d; dy /= d; dz /= d;
    if (m.smokes.length && m.smoked(ox, oy, oz, x, ty, z)) return false;
    if (m.col.raycast(ox, oy, oz, dx, dy, dz, d - 0.6, _hit)) return false;
    return m.terrain.raycast(ox, oy, oz, dx, dy, dz, d - 0.6, 2.5) >= d - 0.7;
  }

  private findCover(s: Soldier, b: AIBrain, fx: number, fz: number, maxR = 14): boolean {
    const m = this.m;
    m.col.near(s.pos.x, s.pos.z, maxR, _near);
    let bd = 1e9, found = false;
    for (const c of _near) {
      if (c.y1 - s.pos.y < 0.85 || c.y0 - s.pos.y > 0.6) continue;
      let ax = c.x - fx, az = c.z - fz;
      const l = Math.hypot(ax, az) || 1;
      ax /= l; az /= l;
      const ext = (c.kind === 1 ? c.r : Math.min(c.r, Math.abs(ax * c.c - az * c.s) * c.hx + Math.abs(ax * c.s + az * c.c) * c.hz)) + 0.9;
      const px = c.x + ax * ext, pz = c.z + az * ext;
      if (m.nav.isBlocked(px, pz) || Math.abs(px) > MAP_HALF - 4 || Math.abs(pz) > MAP_HALF - 4) continue;
      const d = Math.hypot(px - s.pos.x, pz - s.pos.z);
      if (d < bd && d < maxR) { bd = d; b.coverX = px; b.coverZ = pz; found = true; }
    }
    return found;
  }

  // ------------------------------------------------------------------ think

  // An intact low fence can completely surround a medic even when the coarse
  // path is clear. Use the existing player vault impulse and collision hull.
  private tryVault(s:Soldier,b:AIBrain,patient:Soldier){
    const m=this.m,p=s.pos;
    if(s.winded||s.stamina<STAMINA.vault||s.swimming||s.dragging||b.lad||m.dyn.indoor.at(p.x,p.z,p.y))return false;
    const dx=patient.pos.x-p.x,dz=patient.pos.z-p.z,d=Math.hypot(dx,dz);
    if(d<2.1)return false;
    const fx=dx/d,fz=dz/d;
    if(!m.col.raycast(p.x,p.y+0.48,p.z,fx,0,fz,1.1,_hit))return false;
    const depth=_hit.t+0.08;
    const top=m.col.groundTop(p.x+fx*depth,p.z+fz*depth,p.y,1.55);
    const h=top-p.y;
    if(h<=0.45||h>1.55)return false;
    // Test headroom over the whole arc and a walkable landing, not just
    // the centre of the rail. The actual crossing still resolves each step.
    for(let i=0;i<=4;i++){
      _p.x=p.x+fx*i*0.5;_p.z=p.z+fz*i*0.5;
      if(m.col.resolveCircle(_p,0.42,top+0.02,1.95,0))return false;
    }
    const land=m.groundAt(_p.x,_p.z,p.y);
    if(Math.abs(land-p.y)>0.65||land<WATER_Y||m.col.resolveCircle(_p,0.42,land,1.7))return false;
    b.vault={vx:fx*3.4,vz:fz*3.4,vy:Math.sqrt(34*(h+0.22)),time:0};
    s.vaultPoint={x:p.x+fx*depth,y:top,z:p.z+fz*depth};
    b.velX=b.velZ=b.velY=0;
    b.stuckT=b.sideT=0;
    s.vaulting=s.airborne=true;s.prone=s.crouch=s.sprinting=false;
    m.exert(s,STAMINA.vault);
    return true;
  }

  private advanceVault(s:Soldier,b:AIBrain,dt:number){
    const v=b.vault!,p=s.pos;
    v.time+=dt;
    s.gait.requestedX=v.vx; s.gait.requestedZ=v.vz;
    p.y+=(v.vy-8.5*dt)*dt;v.vy-=17*dt;
    if(v.time<0.7){
      p.x+=v.vx*dt;p.z+=v.vz*dt;
      this.m.col.resolveCharacter(p,0.4,p.y,1.65);
    }
    const y=this.m.infantryFloor(s);
    if(v.vy<=0 && p.y<=y){
      p.y=y;b.vault=undefined;s.airborne=s.vaulting=false;s.vaultPoint=undefined;
      b.thinkT=0;b.sx=p.x;b.sz=p.z;
    }
  }

  private rescue(s:Soldier,b:AIBrain) {
    const m=this.m, t=m.time, job=m.tasks.jobs.get(s);
    if (!job || job.duty!=='rescue') return false;
    const patient=job.target as Soldier;
    const valid=patient.state==='down' && !patient.vehicle && (!patient.draggedBy || patient.draggedBy===s) &&
      (!patient.reviver || patient.reviver===s) && (!patient.aid || patient.draggedBy===s);
    if (s.climbing && b.roofPatient===patient && b.ladPhase===1) job.stalledAt=t+5;
    // A staircase or outdoor detour can initially lead away from the casualty.
    // Count only newly cleared waypoints on this assignment, bounded by its deadline.
    const reached=b.journey?.index??0;
    if(reached>(job.indoorStops??0)){job.indoorStops=reached;job.stalledAt=t+5;}
    if(b.pi>(job.outdoorSteps??0) && b.pi<b.path.length && !b.partial){
      job.outdoorSteps=b.pi;job.stalledAt=t+5;
    }
    const helping=s.dragging===patient || patient.reviver===s;
    if(valid && !helping && !s.climbing && !b.journey && !b.diversion && !b.partial && t<job.stalledAt && t<job.expires &&
      job.stalledAt-t<2.5 && job.stage==='approach' && b.state===AIState.Revive && t>=b.nextDiversion && t>=this.nextLocal){
      this.nextLocal=t+0.1;b.nextDiversion=t+6;
      if(this.tryVault(s,b,patient))return true;
      const path=localPassage(m.col,s.pos,patient.pos.x,patient.pos.z);
      if(path && Math.hypot(path.at(-2)!-s.pos.x,path.at(-1)!-s.pos.z)>0.6){
        b.diversion={path,index:0,until:t+4,revision:m.nav.version,goal:b.goal};
        this.navigation.localDetours++;
      }
    }
    if(patient.reviver===s && patient.reviveProg>0 && t-patient.treatmentAt<0.25)job.stalledAt=t+3;
    if (!valid || !m.tasks.advance(job,helping?'assist':'approach',patient.pos,t)) {
      if(s.dragging===patient) m.dropCasualty(s);
      if(patient.reviver===s) patient.reviver=null;
      m.tasks.release(s,t,valid?'failed':'cancel',valid?undefined:patient.vehicle?'already transported':patient.state!=='down'?'patient unavailable':'another caregiver');
      b.reviveTarget=null; b.dragDone=b.dragging=false;
      return false;
    }
    b.reviveTarget=patient;
    b.state=AIState.Revive;
    return true;
  }

  private think(s: Soldier, b: AIBrain) {
    const m = this.m, t = m.time;
    if (b.passive) { b.state = AIState.Idle; return; }
    if (s.zombie) {
      if(m.frostfall)m.frostfall.sense(s,q=>this.los(s,q));
      b.state=AIState.Move;return;
    }
    if (m.zombies) {
      // One rescuer at a time. The others keep covering the party, even when
      // there's a clear shot down a side street or the leader is down.
      if (this.rescue(s,b)) return;
      if (!m.tasks.jobs.size) for (const mate of m.squad) {
        if (mate.state!=='down' || mate.draggedBy || mate.reviver || !m.tasks.available(s,mate,t)) continue;
        if (!mate.isPlayer && s.dist2(mate)>24**2) continue;
        if (m.tasks.reserve(s,mate,'rescue',100,t)) {
          b.target=null;b.seen=false;b.dragDone=true;b.reviveTarget=mate;b.state=AIState.Revive;
          return;
        }
      }
      let best:Soldier|null=null,distance=26**2;
      for (const foe of m.enemiesOf(s.team)) {
        const d=s.dist2(foe);
        if (foe.state==='alive' && !foe.zombieRise && d<distance && this.los(s,foe)) { best=foe;distance=d; }
      }
      if (best!==b.target) b.reactT=t+rand(.13,.32);
      b.target=best;b.seen=!!best;
      b.state=AIState.Follow;
      b.nadeT=Infinity;
      return;
    }

    // --- perception
    const foes = m.frostfall?.foes(s)??m.enemiesOf(s.team);
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    let c0: Soldier | null = null, c1: Soldier | null = null, c2: Soldier | null = null, d0 = 1e9, d1 = 1e9, d2 = 1e9;
    const sight = (m.frostfall?(s===m.frostfall.rooftop?95:58)*m.frostfall.city.sight:150) * m.vis;
    // on the training ground the range targets are the player's to shoot
    for (let i = m.opts.training ? foes.length : 0; i < foes.length; i++) {
      const e = foes[i];
      if (e.state !== 'alive' || m.frostfall?.safe(e.pos)) continue;
      if(e===m.player&&m.frostfall?.city.sparedBy(s))continue;
      const dx = e.pos.x - s.pos.x, dz = e.pos.z - s.pos.z;
      let dd = dx * dx + dz * dz;
      if (dd > sight * sight || concealed(m,e,dd)) continue;
      const d = Math.sqrt(dd);
      // scouts keep low and are noticed later, unless they give themselves away by firing
      if (e.cls === 'scout' && d > sight * 0.62 && t - e.lastShotT > 3 && !e.vehicle) continue;
      const facing = (dx * fx + dz * fz) / (d + 0.01);
      const aware = facing > -0.15 || d < 22 || (t - e.lastShotT < 2.5 && d < 95) || s.lastAttacker === e && t - s.lastHurtT < 4;
      if (!aware) continue;
      dd = d - (e === b.target ? 12 : 0) - (e === s.lastAttacker && t - s.lastHurtT < 3 ? 15 : 0) + (e.vehicle && e.vehicle.spec.gun ? 70 : 0);
      if (dd < d0) { c2 = c1; d2 = d1; c1 = c0; d1 = d0; c0 = e; d0 = dd; }
      else if (dd < d1) { c2 = c1; d2 = d1; c1 = e; d1 = dd; }
      else if (dd < d2) { c2 = e; d2 = dd; }
    }
    let vis: Soldier | null = null;
    if (c0 && this.los(s, c0)) vis = c0;
    else if (c1 && this.los(s, c1)) vis = c1;
    else if (c2 && this.los(s, c2)) vis = c2;
    if (vis) {
      if (b.target !== vis || !b.seen) {
        b.reactT = t + (0.28 + Math.random() * 0.45) / b.skill * b.reactMul;
        if (!b.target && s.team === m.player.team) m.radio(s.team, s, RADIO.contact, { dir: m.bearing(m.player.pos.x, m.player.pos.z, vis.pos.x, vis.pos.z) });
      }
      b.target = vis; b.seen = true; b.lastSeenT = t; b.lkx = vis.pos.x; b.lkz = vis.pos.z;
      vis.spottedT = t;
      // recon roles report what they see to the whole team
      if ((s.cls === 'scout' || s.cls === 'leader' || s.cls === 'marksman' || m.squads[s.team][s.squad]?.kind === 'recon') && t > b.markT && !vis.vehicle) {
        b.markT = t + (m.squads[s.team][s.squad]?.kind === 'recon' ? rand(3, 6) : rand(7, 12));
        m.addMark(s.team, 'infantry', vis.pos.x, vis.pos.y + 2.1, vis.pos.z, s.name, CLASSES[vis.cls].name, SPOT_LIFE.infantry * (s.cls === 'marksman' ? 1 : 1.5), vis);
      }
    } else {
      b.seen = false;
      if (b.target && (t - b.lastSeenT > 5 || b.target.state !== 'alive')) b.target = null;
    }

    // --- state selection
    if(s===m.frostfall?.rooftop){
      b.state=b.seen?AIState.Attack:AIState.Idle;
      return;
    }
    if (t < b.idleT) { b.state = AIState.Idle; return; }
    if(m.tasks.jobs.get(s)?.duty==='engineering'){b.state=AIState.Move;return;}
    if (this.rescue(s,b)) return;
    const shaken=m.battle.morale && b.order==='none' && s.morale<(b.trait==='bold'?18:b.trait==='cautious'?42:32);
    if (b.state === AIState.Retreat && t < b.retreatT && (s.hp < 75 || shaken)) return;
    if ((shaken || s.hp < (b.trait === 'bold' ? 18 : b.trait === 'cautious' ? 48 : 32)) && b.target && t - b.lastRetreat > 25) {
      b.lastRetreat = t; b.retreatT = t + rand(6, 10);
      if (!this.findCover(s, b, b.lkx, b.lkz, 26)) {
        const hq = HQ[s.team];
        const ax = s.pos.x - b.lkx, az = s.pos.z - b.lkz, l = Math.hypot(ax, az) || 1;
        b.coverX = clamp(s.pos.x + (ax / l) * 20 + (hq.x - s.pos.x) * 0.05, -MAP_HALF + 5, MAP_HALF - 5);
        b.coverZ = clamp(s.pos.z + (az / l) * 20, -MAP_HALF + 5, MAP_HALF - 5);
      }
      b.state = AIState.Retreat;
      return;
    }
    // medics revive
    if (s.cls === 'medic') {
      let bestD = 45 * 45, tg: Soldier | null = null;
      for (const mate of m.teams[s.team]) {
        if (mate.state !== 'down' || mate.aid || !m.tasks.available(s,mate,t) || mate.vehicle || (mate.draggedBy && mate.draggedBy !== s) || mate.downT < 2.5 || (mate.reviver && mate.reviver !== s) || (m.opts.training && !mate.isPlayer)) continue;
        const d = mate.dist2(s) * (mate.isPlayer ? 0.4 : 1);
        if (d < bestD) { bestD = d; tg = mate; }
      }
      if (tg && (!b.seen || bestD<144 || tg.isPlayer) && m.tasks.reserve(s,tg,'rescue',tg.isPlayer?100:80,t)) {
        b.diversion=undefined;b.dragDone=b.dragging=false; b.reviveTarget=tg; b.state=AIState.Revive; return;
      }
      // nobody down: go to a wounded soldier nearby who cannot help themself
      if (!b.assist && !b.seen && s.medSupply > 10) {
        for (const mate of m.teams[s.team]) {
          if (mate === s || mate.state !== 'alive' || mate.vehicle || mate.dist2(s) > 40 * 40) continue;
          if ((mate.bleed && mate.bandages <= 0) || mate.hp < 40) { b.assist = mate; b.assistT = t + 14; b.assistDone = false; if (mate.isPlayer) m.radio(s.team, s, RADIO2.treating, {}, true); break; }
        }
      }
    }
    b.reviveTarget = null;
    // called over by the player
    const helping = b.assist && t < b.assistT && b.assist.state !== 'dead';
    if (!helping) b.assist = null;
    // Meet the hand even when the squad leader is high above on the deck.
    const chains=m.colossus?.assault?.chains;
    if (chains && !helping && !s.dragging && (b.order==='none'||b.order==='follow'||chains.volunteer===s)) {
      const point=chains.focus(s);
      if(point && (chains.blocked || chains.volunteer===s || chains.boarding)) {
        b.goal=-1;
        b.gx=point.x; b.gz=point.z;
        b.state=Math.hypot(s.pos.x-b.gx,s.pos.z-b.gz)<2?AIState.Idle:AIState.Move;
        return;
      }
    }
    // A distant follower should close the gap instead of staying behind
    // to chase every contact. Nearby threats and medical work still win.
    const catchUp = b.order === 'follow' && s.team === m.player.team &&
      s.squad === m.player.squad && s.dist2(m.player) > 28 ** 2;
    const regroup = (b.order === 'regroup' || catchUp) && m.player.state !== 'dead';
    if(m.frontier && b.order==='none' && !helping &&
        (!b.seen || !b.target || s.dist2(b.target)>(m.frontier.load(s)?16:48)**2)) {
      if(m.celebrations?.finishingDelivery(s))return;
      const target=m.frontier.destination(s);
      b.gx=target.x;b.gz=target.z;
      b.state=s.pos.distanceToSquared(target)<2.4**2?AIState.Idle:AIState.Move;
      return;
    }
    if (b.seen && b.target && !(regroup && s.dist2(b.target) > 20 * 20 && s.dist2(m.player) > 12 * 12)) {
      if (b.state === AIState.SeekCover && t < b.coverT) return;
      if (t - s.lastHurtT < 1.3 && Math.random() < 0.4 && this.findCover(s, b, b.target.pos.x, b.target.pos.z)) {
        b.state = AIState.SeekCover; b.coverT = t + rand(3.5, 6);
        return;
      }
      b.state = AIState.Attack;
      return;
    }
    if (helping) { b.state = AIState.Follow; return; }
    if (b.target && t - b.lastSeenT < 4 && !regroup && b.order !== 'hold') { b.state = AIState.Attack; return; }
    // squad orders
    const pAlive = m.player.state !== 'dead';
    // Bell Patrol guides the player to the first wall, leaves the opening
    // to them, then helps take the courtyard through whichever gap they made.
    if (b.order==='follow' && pAlive && s.team===m.player.team && this.breachObjective!==undefined &&
        m.scenario?.goals[0].done) {
      const gate=m.curtains.blocking(s.pos.x,m.objectives[this.breachObjective].def.x);
      if (gate) {
        const approach=Math.abs(m.player.pos.x-gate.x)<18 ? m.player.pos.z : gate.z;
        b.gx=gate.x-sideSign(s.team)*13;
        b.gz=approach+((s.id%3)-1)*4;
        b.state=Math.hypot(b.gx-s.pos.x,b.gz-s.pos.z)>2 ? AIState.Move : AIState.Idle;
        return;
      }
      if (b.goal!==this.breachObjective) this.setGoal(b,this.breachObjective);
    } else if ((b.order === 'follow' || b.order === 'regroup') && pAlive) { b.state = AIState.Follow; return; }
    if (b.order === 'hold' || b.order === 'defend') {
      b.state = Math.hypot(b.ox - s.pos.x, b.oz - s.pos.z) > (b.order === 'hold' ? 3 : 10) ? AIState.Move : AIState.Defend;
      if (b.state === AIState.Move) { b.gx = b.ox; b.gz = b.oz; }
      return;
    }
    if (b.order === 'attack' && b.oObj >= 0 && b.goal !== b.oObj) this.setGoal(b, b.oObj);
    const post=m.frostfall?.destination(s);
    if(post){
      b.gx=post.x;b.gz=post.z;b.state=AIState.Move;
      return;
    }
    // no objectives (team deathmatch): hunt the nearest enemy
    if (!m.objectives.length) {
      let near: Soldier | null = null, nd = 1e12;
      for (const e of foes) {
        if (e.state !== 'alive') continue;
        const d=s.dist2(e);
        if (d<nd && !concealed(m,e,d)) { nd=d; near=e; }
      }
      const f = m.mode.focus?.(m, s.team, s);
      if (f) { [b.gx, b.gz] = m.nav.nearestFree(f.x + ((s.id * 37) % 22) - 11, f.z + ((s.id * 53) % 22) - 11); if (Math.hypot(b.gx - s.pos.x, b.gz - s.pos.z) < 5) { b.state = AIState.Idle; return; } }
      else if (near) { b.gx = near.pos.x; b.gz = near.pos.z; } else { b.gx = HQ[1 - s.team].x * 0.4; b.gz = 0; }
      b.state = AIState.Move;
      return;
    }
    // objective play
    if(m.colossus && b.order!=='attack' && !m.commanders[s.team]?.orders[s.squad]){
      const task=m.colossus.focus(s);
      if(task){
        b.goal=-1;
        b.gx=task.x; b.gz=task.z;
        b.state=Math.hypot(s.pos.x-task.x,s.pos.z-task.z)<2?AIState.Idle:AIState.Move;
        return;
      }
      const target=ironTarget(m,s.team);
      if(target>=0 && target!==b.goal && m.commanders[s.team]?.auto)this.setGoal(b,target);
    }
    if (b.goal < 0 || !m.objectives[b.goal]) this.assignGoal(s, b);
    // Hold the nearest accessible court while the commander calls for
    // reinforcements on the other side of a sealed gate.
    if (m.battle.mode==='siege' && s.team===1 && b.order==='none' && !m.commanders[1]?.orders[s.squad] &&
        m.curtains.blocking(s.pos.x,b.gx)) {
      const post=m.chain.find(i=>m.objectives[i].owner===1 && !m.curtains.blocking(s.pos.x,m.objectives[i].def.x));
      if (post!==undefined) this.setGoal(b,post);
    }
    const o = m.objectives[b.goal];
    const d = Math.hypot(o.def.x - s.pos.x, o.def.z - s.pos.z);
    const transferring=b.transfer && b.transfer.until>t &&
      (b.state===AIState.Capture||b.state===AIState.Defend) &&
      Math.hypot(b.transfer.goal.x-o.def.x,b.transfer.goal.z-o.def.z)<o.def.r;
    if (d > o.def.r * 0.8 && !transferring) { b.state = AIState.Move; return; }
    if (o.owner !== s.team) { b.state = AIState.Capture; b.holdT = 0; return; }
    b.state = AIState.Defend;
    if (!b.holdT) b.holdT = t + rand(10, 28);
    if (t > b.holdT && b.order !== 'attack' && o.n[1 - s.team] === 0) { b.goal = -1; b.holdT = 0; }
  }

  // ------------------------------------------------------------------ act

  /** The player leads the first story breach. Siege reserves never
   * dismantle their own defences, even under a direct move order. */
  private canBreach(s: Soldier, gate: Section) {
    const m=this.m;
    if (this.breachObjective!==undefined) return false;
    if (m.battle.mode!=='siege') return true;
    if (s.team!==0) return false;
    const direction=sideSign(0);
    const next=m.chain.findIndex(i=>(m.objectives[i].def.x-gate.x)*direction>0);
    return next>0 && m.objectives[m.chain[next-1]].owner===0;
  }

  /** One crew works a gate at a time. More soldiers can cover the approach
   * or take over, but cannot all deliver a hit on the same frame. */
  private workGate(s:Soldier, gate: Section) {
    const m=this.m,t=m.time, work=this.gateWork.get(gate);
    if (!work || t-work.last>0.3) {
      this.gateWork.set(gate,{since:t,last:t});
      return;
    }
    work.last=t;
    if (t-work.since<2.25) return;
    this.gateWork.delete(gate);
    if (m.battle.destruction===false) m.raiseGate(gate);
    else m.damageSection(gate);
    if (s.gestureUntil<=t && gate.stage<3) {
      s.gesture='point';
      s.gestureUntil=t+1.8;
    }
  }

  /** Does the rest of a soldier's route cross a cell that is now closed? */
  private routeBlocked(s: Soldier, b: AIBrain) {
    const nav = this.m.nav;
    let ax = s.pos.x, az = s.pos.z;
    for (let i = b.pi; i < b.path.length; i += 2) {
      const bx = b.path[i], bz = b.path[i + 1], n = Math.ceil(Math.hypot(bx - ax, bz - az) / 2);
      for (let k = 1; k <= n; k++) if (nav.isBlocked(ax + ((bx - ax) * k) / n, az + ((bz - az) * k) / n)) return true;
      ax = bx; az = bz;
    }
    return false;
  }

  /** Steer towards (tx, tz) using the nav grid. Returns true on arrival. */
  private steer(s: Soldier, b: AIBrain, tx: number, tz: number, arrive = 0.8, ty?:number): boolean {
    const m = this.m, t = m.time, rooms=m.dyn.indoor;
    if(ty!==undefined && (b.transfer || Math.abs(ty-s.pos.y)>1.1 || elevated(MAP.id,s.pos) ||
      (MAP.id==='cinder' && elevated(MAP.id,{x:tx,y:ty,z:tz})))){
      const old=b.transfer;
      if(!old||old.until<t||Math.hypot(old.goal.x-tx,old.goal.z-tz,old.goal.y-ty)>3){
        b.transfer=transfer(MAP.id,s.pos,{x:tx,y:ty,z:tz},t);
      }
      const plan=b.transfer;
      if(plan){
        const step=nextStop(plan,s.pos,t);
        if(step==='wait'){
          b.riding=true;b.mx=b.mz=0;b.sideT=b.stuckT=0;
          return false;
        }
        if(step){
          const dx=step.x-s.pos.x,dz=step.z-s.pos.z,d=Math.hypot(dx,dz);
          if((step.approach||plan.index===0) && d>5 && !elevated(MAP.id,s.pos)){
            tx=step.x;tz=step.z;ty=undefined;arrive=.45;
          }else if(d>.03){
            b.sideT=0;b.mx=dx/d;b.mz=dz/d;
            return false;
          }else b.transfer=undefined;
        }else{
          b.transfer=undefined;b.path.length=0;b.repathT=0;
        }
      }
    }else b.transfer=undefined;
    const alt=b.diversion;
    if(alt){
      const applicable=alt.escape!==undefined ? alt.escape===b.state :
        b.state===AIState.Revive || b.state===AIState.Move && !m.tasks.jobs.has(s);
      if(alt.until>t && alt.revision===m.nav.version && alt.goal===b.goal && applicable){
        while(alt.index<alt.path.length){
          const dx=alt.path[alt.index]-s.pos.x,dz=alt.path[alt.index+1]-s.pos.z,d=Math.hypot(dx,dz);
          if(d<0.32){alt.index+=2;continue;}
          const k=Math.min(1,d*2)/d;
          b.mx=dx*k;b.mz=dz*k;return false;
        }
      }
      b.diversion=undefined;b.destX=1e9;b.repathT=0;
    }
    // A point on a different level must not count as arrival merely because x/z match.
    const goal=ty===undefined?undefined:rooms.at(tx,tz,ty);
    const floor=roomLevel(goal,ty),upper=floor>0;
    if (b.journey && (b.journey.expires<t || b.journey.target!==goal || b.journey.upper!==upper ||
        (goal?.flights && b.journey.stops.at(-1)?.level!==floor) ||
        b.journey.entryOpen!==(goal?.rear?.stage===3) ||
        b.journey.exitOpen!==(b.journey.origin?.rear?.stage===3))) b.journey=undefined;
    if (!b.journey && (goal || rooms.at(s.pos.x,s.pos.z,s.pos.y))) {
      b.journey=rooms.route(s.pos,{x:tx,z:tz},ty,t);
      if (b.journey) { b.path.length=0; b.partial=false; b.repathT=0; }
    }
    const route=b.journey;
    if (route) {
      while(route.index<route.stops.length) {
        const q=route.stops[route.index], dx=q.x-s.pos.x, dz=q.z-s.pos.z, d=Math.hypot(dx,dz);
        // At a broad through-building entrance two followers can leave abreast.
        // Stairs and gated doors still require the precise crossing point.
        const openDoorway=q.narrow?.flights&&!q.passage;
        if (d<(q.outdoor?0.68:openDoorway?0.95:q.passage===q.narrow && b.state===AIState.Revive?0.41:0.24)) { route.index++; continue; }
        if (q.outdoor && d>3) { tx=q.x; tz=q.z; arrive=0.5; break; }
        if (q.narrow) {
          // Independent leases for the front door, rear breach and staircase.
          // An agent that stops progressing cannot renew a lease indefinitely.
          const key=q.passage??q.narrow;
          const slot=this.passage.get(key);
          if (slot && slot.owner!==s && slot.until>t && slot.expires>t && slot.owner.state==='alive' && !slot.owner.vehicle &&
              slot.owner.ai?.journey?.stops[slot.owner.ai.journey.index]?.passage===key) {
            b.wait='passage';b.mx=b.mz=0;return false;
          }
          if (slot) {
            if (slot.owner!==s || slot.index!==route.index || d<slot.progress-0.2) {
              slot.index=route.index;slot.progress=d;slot.expires=t+2;
            }
            slot.owner=s;slot.until=t+0.65;
          }else this.passage.set(key,{owner:s,until:t+0.65,index:route.index,progress:d,expires:t+2});
          const door=q.narrow.door;
          if(door && key===door && !door.open && Math.hypot(s.pos.x-door.x,s.pos.z-door.z)<1.9) m.toggleDoor(door,s);
        }
        const k=Math.min(1,d*0.9)/d;
        b.mx=dx*k; b.mz=dz*k; return false;
      }
      if(route.index===route.stops.length) {
        b.journey=undefined; b.repathT=0; b.path.length=0; b.partial=false;
      }
    }
    const d = Math.hypot(tx - s.pos.x, tz - s.pos.z);
    if (d < arrive) { b.mx = b.mz = 0; return true; }
    // something was built or torn down since this route was planned: plan again if the rest of the route now runs into it
    if (b.navV !== m.nav.version) { b.navV = m.nav.version; if (b.partial || b.pi < b.path.length && this.routeBlocked(s, b)) { m.nav.invalidations++; b.destX = 1e9; b.repathT = 0; } }
    // Refresh nearby moving posts before a stale waypoint strands the front
    // pair behind the player. Long routes still share the normal path budget.
    const escort=b.state===AIState.Follow && (m.hunt?.guard || m.frostfall || !b.assist && d<24);
    const drift=escort?(d<7?.15:1):3;
    if ((Math.abs(tx - b.destX) > drift || Math.abs(tz - b.destZ) > drift || b.pi >= b.path.length) && t >= b.repathT) {
      if (d < 7 && !b.partial) { b.partial=false; b.path.length = 0; b.path.push(tx, tz); b.pi = 0; b.destX = tx; b.destZ = tz; }
      else if (this.budget > 0) {
        this.budget--;
        b.path = m.nav.findPath(s.pos.x, s.pos.z, tx, tz);
        b.partial = m.nav.lastPartial;
        if(b.partial)this.navigation.partialSearches++;
        b.pi = 0; b.destX = tx; b.destZ = tz;
        b.repathT = t + (escort ? .32 : rand(1.2, 2.2));
      }
    }
    let wx = tx, wz = tz;
    while (b.pi < b.path.length) {
      wx = b.path[b.pi]; wz = b.path[b.pi + 1];
      if (Math.hypot(wx - s.pos.x, wz - s.pos.z) < 1.9 && b.pi < b.path.length - 2) b.pi += 2; else break;
    }
    if (b.partial && b.pi >= b.path.length-2 && Math.hypot(wx-s.pos.x,wz-s.pos.z)<2) {
      b.mx=b.mz=0; b.destX=1e9;b.wait='closure';
      // While the route is closed, regroup toward a reachable friendly position.
      // Retain the squad goal and immediately retry it on a change in topology.
      if(b.blockedFor>=2 && t>=b.nextDiversion && t>=this.nextLocal && b.state===AIState.Move && !b.journey && !m.tasks.jobs.has(s)){
        b.nextDiversion=t+12;this.nextLocal=t+0.1;
        let nearest=Infinity, rx=0,rz=0;
        for(const o of m.objectives){
          if(o.owner!==s.team || o.idx===b.goal)continue;
          const d=Math.hypot(o.def.x-s.pos.x,o.def.z-s.pos.z);
          if(d<nearest){nearest=d;rx=o.def.x;rz=o.def.z;}
        }
        if(nearest>3 && nearest<Infinity){
          const path=localPassage(m.col,s.pos,rx,rz);
          if(path && Math.hypot(path.at(-2)!-s.pos.x,path.at(-1)!-s.pos.z)>2 &&
              !m.nav.isBlocked(path.at(-2)!,path.at(-1)!)){
            b.diversion={path,index:0,until:t+5,revision:m.nav.version,goal:b.goal};
            this.navigation.regrouped++;
          }
        }
      }
      return false;
    }
    if (b.pi >= b.path.length) { wx = tx; wz = tz; }
    const dx = wx - s.pos.x, dz = wz - s.pos.z, l = Math.hypot(dx, dz) || 1;
    b.mx = dx / l; b.mz = dz / l;
    return false;
  }

  /** Keep single queries on short flat moves. Revisit support during a long
   * displacement so even a fast follower can take each 46 cm gallery tread. */
  private sheathe(s:Soldier,blade:FieldMelee){
    this.m.botBlades.delete(s);
    const item=blade.temporary;
    const index=item?s.slots.indexOf(item):-1;
    const holding=s.slot===item;
    if(index>=0){
      s.slots.splice(index,1);
      if(s.cur>index)s.cur--;
    }
    if(holding){
      s.cur=s.slots[blade.previousSlot]?blade.previousSlot:0;
      s.cooldown=Math.max(.28,s.cooldown);
    }
    if(s.ai)s.ai.thinkT=0;
  }

  private duel(s:Soldier,b:AIBrain,dt:number,blade?:FieldMelee){
    const m=this.m,t=b.target;
    if(!t||t.state!=='alive'||t.vehicle||t.team===s.team||b.passive||b.lad||s.swimming||
       s.airborne||s.climbing||s.vaulting||s.dragging||s.knockdownT>0||s.holstered||
       (m.liveSkills&&!m.allowBotBlades)||m.opts.training||m.opts.dungeon||m.hunt||m.frostfall||m.zombies||m.expeditionHit||m.mechs?.arena){
      if(blade)this.sheathe(s,blade);
      return false;
    }
    const dx=t.pos.x-s.pos.x,dz=t.pos.z-s.pos.z,dy=t.pos.y-s.pos.y;
    const d=Math.hypot(dx,dz);
    const draw=b.trait==='bold'?6.2:b.trait==='cautious'?2.8:4.5;
    if(!blade&&(d>draw||s.slot.def.kind!=='gun'))return false;
    const len=Math.max(.001,Math.hypot(d,dy));
    const visible=d<draw+2&&Math.abs(dy)<.95&&
      m.trace(s.team,s.pos.x,s.pos.y+1,s.pos.z,dx/len,dy/len,dz/len,len+.15,null,s).soldier===t;
    if(!visible){
      if(!blade)return false;
      if(m.time-blade.lastClose>.35){this.sheathe(s,blade);return false;}
      blade.step(m,dt,{},m.reducedFinishers);
      return true;
    }
    if(!blade){
      blade=new FieldMelee(s,'sabre');
      blade.previousSlot=s.cur;
      const def=WEAPONS.sabre;
      blade.temporary={def,ammo:def.mag,reserve:def.reserve,mode:0};
      s.cur=s.slots.push(blade.temporary)-1;
      s.reloadT=s.burstLeft=0;
      blade.drawnAt=m.time;
      m.botBlades.set(s,blade);
    }
    blade.lastClose=m.time;
    const yaw=yawTo(dx,dz);
    s.yaw=turnToward(s.yaw,yaw,dt,12,8);
    s.pitch=0;s.prone=s.crouch=s.sprinting=false;
    b.velX=b.velZ=0;
    const f=blade.fighter,age=m.time-blade.drawnAt;
    const aligned=Math.abs(angleDiff(s.yaw,yaw))<.55;
    const distance=aligned?clamp(d-1.23,-dt*2.2,dt*(d>2?4.9:3)):0;
    this.moveFoot(s,b,dt,dx*distance/len,dz*distance/len);
    const ready=aligned&&age>.29&&m.time>=b.reactT&&d<1.97;
    const guard=!ready&&aligned&&f.stamina>20;
    const bash=ready&&m.bladeOf(t)?.fighter.phase==='guard'&&f.phase==='guard';
    // Vary the opening and finishing cut across opponents and lives.
    const strikes=['slash','thrust','overhead'] as const;
    const attack=ready&&!bash?strikes[(s.id+s.spawnCount+f.combo)%3]:undefined;
    blade.step(m,dt,{attack,guard,bash,forward:distance>0?1:0},m.reducedFinishers);
    return true;
  }

  private moveFoot(s: Soldier, b: AIBrain, dt: number, dx: number, dz: number) {
    const p=s.pos, m=this.m, x=p.x, z=p.z;
    const steps=Math.max(1, Math.ceil(Math.sqrt(dx*dx+dz*dz)/0.33));
    const h=dt/steps;
    b.stepX=dx; b.stepZ=dz;
    for (let i=0;i<steps;i++) {
      if (dx || dz) {
        p.x=clamp(p.x+dx/steps,-MAP_HALF+2,MAP_HALF-2);
        p.z=clamp(p.z+dz/steps,-MAP_HALF+2,MAP_HALF-2);
        m.col.resolveCharacter(p,0.4,p.y,s.bodyHeight);
      }
      const floor=m.infantryFloor(s);
      if (floor >= p.y || (!s.airborne && p.y-floor < 0.48)) {
        p.y=floor; b.velY=0; s.airborne=false;
      } else {
        p.y=Math.max(floor,p.y+(b.velY-8.5*h)*h);
        s.airborne=p.y>floor && !s.swimming;
        b.velY=s.airborne?b.velY-17*h:0;
      }
    }
    clipFootMotion(b,p.x-x,p.z-z);
    s.speed=Math.hypot(p.x-x,p.z-z)/Math.max(dt,0.0001);
  }

  private act(s: Soldier, b: AIBrain, dt: number) {
    const m = this.m, t = m.time;
    b.wait=null;b.riding=false;
    let speed = 0, crouch = false, face = false, fyaw = s.yaw, fpitch = 0, fire = false;
    b.mx = b.mz = 0;
    if (s.zombie) speed=(m.zombies??m.frostfall)!.pursue(s,dt);
    // The player can slip out of close range between perception updates.
    if (b.seen && b.target===m.player && concealed(m,m.player,s.dist2(m.player))) b.seen=false;
    const tg = b.target;
    if (b.lad && this.ladder(s, b, dt)) return;
    if (!m.zombies && !s.zombie && tg && b.seen && !b.lad && s.dist2(tg)<3.1) m.tag(s,tg);
    const perched = !!b.lad && b.ladPhase === 2 && !b.roofPatient;
    if (!b.lad && !tg && t > b.ladT && (b.state === AIState.Defend || b.state === AIState.Capture)) this.seekLadder(s, b);

    switch (b.state) {
      case AIState.Idle:
        if(s===m.frostfall?.rooftop){
          face=true;fyaw=Math.PI/4+Math.sin(t*.38)*1.15;fpitch=-.28;
          break;
        }
        if (b.passive && (s.id & 1)) {
          // walking range target
          const tz = b.homeZ + Math.sin(t * 0.5 + s.id) * 7;
          if (!this.steer(s, b, b.homeX, tz, 0.4)) speed = 1.6;
        }
        break;

      case AIState.Move: {
        if (s.zombie) {
          if (!tg) {
            if(m.frostfall && this.steer(s,b,b.gx,b.gz,1.5))speed=0;
            break;
          }
          if (speed>0) {
            // A running survivor can change direction between A* searches.
            if (s.dist2(tg)<7**2 && !b.journey && this.los(s,tg)) {
              const d=Math.sqrt(s.dist2(tg))||1;
              b.mx=(tg.pos.x-s.pos.x)/d;b.mz=(tg.pos.z-s.pos.z)/d;
            } else this.steer(s,b,tg.pos.x,tg.pos.z,.45,tg.pos.y);
          }
          if (!speed || s.dist2(tg)<3**2) {
            face=true;fyaw=yawTo(tg.pos.x-s.pos.x,tg.pos.z-s.pos.z);
          }
          break;
        }
        const service=m.tasks.jobs.get(s);
        if(service?.duty==='engineering'){
          const v=service.target as Vehicle,near=m.canBoard(s,v);
          if(!v.alive||v.occupied||v.team!==s.team||s.cls!=='engineer'){
            m.tasks.release(s,t,'cancel','service target unavailable');b.thinkT=0;break;
          }
          if(!m.tasks.advance(service,near?'assist':'approach',v.pos,t)){
            m.tasks.release(s,t,'failed');b.thinkT=0;break;
          }
          if(!near){if(!this.steer(s,b,v.pos.x,v.pos.z,1.5))speed=5;}
          else {
            crouch=true; b.mx=b.mz=0; service.stalledAt=t+5;
            if(!m.repairVehicle(v,36*dt,false)){
              m.tasks.release(s,t,'complete','field service finished');b.thinkT=0;
            }
          }
          break;
        }
        // A breach anywhere along the wall returns the entire squad to
        // ordinary pathfinding. While sealed, rally on the road.
        const gate=!m.opts.training && m.curtains.blocking(s.pos.x,b.gx);
        if (gate && this.canBreach(s,gate)) {
          const dx=gate.x-s.pos.x,dz=gate.z-s.pos.z;
          if (m.curtains.near(s.pos.x,s.pos.y,s.pos.z)===gate) {
            face=crouch=true;
            fyaw=yawTo(dx,dz);
            b.destX=1e9; b.repathT=0;
            this.workGate(s,gate);
          } else if (!b.journey && !b.diversion && Math.abs(dx)<10 && Math.abs(dz)<3.3) {
            // The gate and the last steps up to it can share one blocked
            // nav cell. Walk the final metres between the bridge posts.
            const lateral=dz+(s.id%5-2), distance=Math.hypot(dx,lateral);
            b.mx=dx/distance; b.mz=lateral/distance;
            speed=4.8;
          } else if (!this.steer(s,b,gate.x-Math.sign(dx)*8,gate.z,0.6)) speed=6.4;
        } else if (!this.steer(s, b, b.gx, gate ? gate.z : b.gz, 1.5)) speed = 6.4;
        // squad cohesion: whoever runs ahead of the squad leader eases off so the group arrives together
        const ld = m.commanders[s.team]?.leaders[s.squad];
        if (!m.frontier && speed > 3 && ld && ld !== s && ld.state === 'alive' && !ld.vehicle && ld.ai && ld.ai.goal === b.goal && b.trait !== 'lone') {
          const mine = Math.hypot(b.gx - s.pos.x, b.gz - s.pos.z), his = Math.hypot(b.gx - ld.pos.x, b.gz - ld.pos.z);
          if (mine < his - 22 && mine > 40) speed = 2.6;
        }
        break;
      }

      case AIState.Capture:
      case AIState.Defend: {
        const hold = b.order === 'hold' && b.state === AIState.Defend;
        const useOrder = (b.order === 'hold' || b.order === 'defend');
        const objective = m.objectives[Math.max(0, b.goal)];
        // A follow order can replace a field hold between AI decisions on a map without objectives.
        if (!useOrder && !objective) { b.thinkT = 0; break; }
        const cx = useOrder ? b.ox : objective.def.x, cz = useOrder ? b.oz : objective.def.z;
        const rad = useOrder ? (hold ? 0 : 7) : objective.def.r * 0.6;
        if (t > b.wanderT) {
          b.wanderT = t + rand(4, 10);
          if (hold) { b.wx = b.ox; b.wz = b.oz; }
          else if (Math.random() < 0.55 && this.findCover(s, b, cx + rand(-60, 60), cz + rand(-60, 60), 12) && Math.hypot(b.coverX - cx, b.coverZ - cz) < rad + 3) { b.wx = b.coverX; b.wz = b.coverZ; }
          else {
            const a = rand(0, 6.28), r = rand(1, rad);
            [b.wx, b.wz] = m.nav.nearestFree(cx + Math.cos(a) * r, cz + Math.sin(a) * r);
          }
          const hq = HQ[1 - s.team];
          b.lookYaw = yawTo(hq.x - s.pos.x, hq.z - s.pos.z) + rand(-1.1, 1.1);
          b.crouchNow = Math.random() < 0.6;
        }
        // Keep a fraction of the squad on the elevated side of a capture
        // zone. Stable posts let a lift finish a cycle across wander ticks.
        const post=!useOrder && s.id%3===1 ? MAP.id==='exchange' && objective.def.id==='C'
          ? {x:s.team?8:-8,y:24.13,z:-15}
          : MAP.id==='understep' && objective.def.id==='D'
          ? {x:s.team?90:76,y:10,z:-32} : null : null;
        const holding=post?this.steer(s,b,post.x,post.z,1,post.y):this.steer(s,b,b.wx,b.wz,1);
        if (!holding) speed = 3.6;
        else { crouch = b.crouchNow; face = true; fyaw = b.lookYaw + Math.sin(t * 0.4 + s.id) * 0.5; }
        break;
      }

      case AIState.Attack: {
        if (!tg) break;
        if(s===m.frostfall?.rooftop){face=fire=b.seen;break;}
        const ex = b.seen ? tg.pos.x : b.lkx, ez = b.seen ? tg.pos.z : b.lkz;
        const dx = ex - s.pos.x, dz = ez - s.pos.z, d = Math.hypot(dx, dz) || 1;
        if (!b.seen) {
          if (!this.steer(s, b, b.lkx, b.lkz, 3)) speed = 4.6;
          face = d < 30; fyaw = yawTo(dx, dz);
          break;
        }
        const engage = s.cls === 'marksman' ? 95 : s.cls === 'support' ? 62 : s.cls === 'medic' || s.cls === 'scout' ? 42 : 50;
        face = true; fire = true;
        if (d > engage + 12) {
          if (!this.steer(s, b, ex, ez, 4)) speed = 5.4;
        } else {
          if (t > b.strafeT) {
            b.strafeT = t + rand(0.8, 2.4);
            b.strafe = Math.random() < 0.4 ? 0 : Math.random() < 0.5 ? -1 : 1;
            b.crouchNow = b.strafe === 0 && Math.random() < 0.65;
          }
          const adv = d > engage ? 0.6 : d < 7 ? -0.6 : 0;
          b.mx = (-dz / d) * b.strafe + (dx / d) * adv;
          b.mz = (dx / d) * b.strafe + (dz / d) * adv;
          speed = b.strafe || adv ? 2.7 : 0;
          crouch = b.crouchNow;
        }
        break;
      }

      case AIState.SeekCover:
        if (!this.steer(s, b, b.coverX, b.coverZ, 0.9)) speed = 6.2;
        else {
          crouch = true;
          if (s.slot.ammo < s.slot.def.mag * 0.5 && s.reloadT <= 0) s.reloadT = s.slot.def.reload;
        }
        if (tg && b.seen) { face = true; fire = speed === 0 || t - s.lastHurtT > 1; }
        break;

      case AIState.Follow: {
        const lead = b.assist ?? m.player;
        if (lead.vehicle && !b.assist) {
          if (lead.vehicle.alt <= 3.5 && s.dist2(lead) < 9 * 9 && m.enterVehicle(s, lead.vehicle)) return;
          if (!this.steer(s, b, lead.pos.x, lead.pos.z, 3)) speed = 6.8;
          break;
        }
        let tx = lead.pos.x, tz = lead.pos.z;
        let stopDistance = b.assist ? 2.6 : 2.4;
        const inside=m.dyn.indoor.at(tx,tz,lead.pos.y);
        const vertical=elevated(MAP.id,lead.pos)||elevated(MAP.id,s.pos);
        const guard=!inside&&!b.journey?m.hunt?.guard:undefined;
        const dodge=guard?.evade(s);
        if(dodge!==undefined){speed=dodge;face=true;break;}
        if (guard && !b.assist) {
          const post=guard.formation(m.squad.indexOf(s));
          tx=post.x;tz=post.z;stopDistance=1.3;
        } else if (!vertical && !b.assist && !inside && !b.journey) {
          const opening = b.opening;
          if (opening && t < opening.until && b.order === 'follow') {
            tx += opening.dx; tz += opening.dz;
            stopDistance = 1.25;
          } else {
            const post = this.formation.post(m, s);
            if (post) { tx = post.x; tz = post.z; stopDistance = .75; }
          }
        }
        const d = Math.hypot(tx - s.pos.x, tz - s.pos.z);
        if (d > stopDistance || b.journey || b.transfer || ((vertical || inside || m.frostfall) && Math.abs(s.pos.y-lead.pos.y)>1.5)) {
          this.steer(s, b, tx, tz, Math.min(stopDistance, 1.2), lead.pos.y);
          speed = guard && !b.assist ? guard.pace(s,d)
            : !vertical && !b.assist && !inside && !b.journey ? this.formation.pace(m, s, d)
            : d > 11 ? 7.2 : d > 5 ? 5 : 3;
        } else {
          crouch = lead.crouch;
          face = true;
          fyaw = b.assist || guard || inside ? lead.yaw + (m.squad.indexOf(s) - 2) * 0.5 : this.formation.lookout(s);
          if (b.assist && !b.assistDone) {
            b.assistDone = true; b.assistT = t + 8;
            if (s.cls === 'support') m.dropAmmoBox(s, s.pos.x + rand(-0.8, 0.8), s.pos.z + rand(-0.8, 0.8));
          }
        }
        if (m.zombies && tg?.state==='alive') {face=true;fire=true;}
        break;
      }

      case AIState.Revive: {
        const rt = b.reviveTarget;
        if (!rt || rt.state !== 'down' || rt.vehicle || m.tasks.owner(rt)!==s || (rt.reviver && rt.reviver!==s) || (rt.draggedBy && rt.draggedBy !== s)) { if (s.dragging) m.dropCasualty(s); b.reviveTarget = null; b.dragging = b.dragDone = false; b.thinkT = 0; break; }
        if (s.carrying && s.dragging===rt) {
          const van=m.haven(s,16);
          if (!van) { m.dropCasualty(s); b.dragDone=true; }
          else if (m.loadCasualty(s,van)) { b.reviveTarget=null; b.thinkT=0; break; }
          else { this.steer(s,b,van.pos.x,van.pos.z,2); speed=4; break; }
        }
        if (b.dragging) {
          if (s.dragging === rt && m.vehicles.some(v => v.spec.heal && m.loadCasualty(s,v))) {
            b.reviveTarget = null; b.dragging = false; b.thinkT = 0; break;
          }
          // pull the casualty behind cover first, then treat
          if (s.dragging !== rt) { b.dragging = false; b.dragDone = true; }
          else if (t<b.pullUntil && !this.steer(s, b, b.coverX, b.coverZ, 1.1)) { speed = 6.9 * MEDICAL.dragSpeed; break; }
          else { m.dropCasualty(s); b.dragging = false; b.dragDone = true; }
        }
        if (b.seen && s.smokes > 0 && t > b.smokeT) {
          const dx = rt.pos.x - s.pos.x, dz = rt.pos.z - s.pos.z, d = Math.hypot(dx, dz);
          if (d > 5 && d < 30) {
            b.smokeT = t + 30; s.smokes--;
            const sp2 = Math.sqrt(d * 17 / Math.sin(1.2)) * 0.95;
            m.throwGrenade(s, s.pos.x, s.pos.y + 1.6, s.pos.z, (dx / d) * Math.cos(0.6), Math.sin(0.6), (dz / d) * Math.cos(0.6), sp2, true);
          }
        }
        // A high casualty needs the outside landing, not the room directly below.
        if (rt.pos.y-s.pos.y>5 && !b.lad && !s.dragging) {
          const L=m.dyn.ladders.find(l=>{
            if (!l.roof || Math.abs(l.y1-rt.pos.y)>0.7) return false;
            const dx=rt.pos.x-l.roof.x,dz=rt.pos.z-l.roof.z,c=Math.cos(l.roof.yaw),sn=Math.sin(l.roof.yaw);
            return Math.abs(dx*c-dz*sn)<4.42 && Math.abs(dx*sn+dz*c)<4.42;
          });
          if (L) {
            const x=L.x+1.45*Math.sin(L.yaw),z=L.z+1.45*Math.cos(L.yaw);
            if (!this.steer(s,b,x,z,0.85)) speed=5;
            else if (!m.teams[s.team].some(o=>o!==s && o.state==='alive' && o.ai?.lad===L && o.ai.ladPhase!==2)) {
              b.lad=L; b.ladPhase=4; b.ladUntil=t+2; b.roofPatient=rt;
              b.path.length=0; b.repathT=0;
            }
            break;
          }
        }
        const inReach=s.dist2(rt)<2.25*2.25 && m.canReachPatient(s,rt);
        if (!inReach && !this.steer(s, b, rt.pos.x, rt.pos.z, 0.3,rt.pos.y)) speed = 6.9;
        else {
          if (!m.canReachPatient(s,rt)) break;
          if (!b.dragDone && !rt.draggedBy && s.medSupply<MEDICAL.reviveCost && m.haven(s,14) && m.startDrag(s,rt)) {
            s.carrying=true; break;
          }
          // under fire in the open: drag the casualty to the nearest cover from the threat first
          if (!b.dragDone && !rt.draggedBy && tg && (b.seen || s.suppress > 0.25) && this.findCover(s, b, tg.pos.x, tg.pos.z, 12) && Math.hypot(b.coverX - s.pos.x, b.coverZ - s.pos.z) > 2.5 && m.startDrag(s, rt)) { b.dragging = true; b.pullUntil=t+2.5; rt.reviveProg = 0; break; }
          b.dragDone = true;
          crouch = true; face = true; fyaw = yawTo(rt.pos.x - s.pos.x, rt.pos.z - s.pos.z);
          rt.reviver = s; rt.treatmentAt=t;
          rt.reviveProg += dt / 2.4;
          if (rt.reviveProg >= 1) {
            m.revive(rt, s);
            // A rescue climb ends with the treatment. Don't keep the medic
            // on sentry duty when the patient heads back to the squad.
            if (b.roofPatient===rt) b.ladUntil=t;
            b.reviveTarget = null; b.thinkT = 0;
          }
        }
        break;
      }

      case AIState.Retreat:
        if (!this.steer(s, b, b.coverX, b.coverZ, 1.2)) speed = 6.9;
        else { crouch = true; if (tg && b.seen) { face = true; fire = true; } }
        break;
    }

    // on a platform: stay put, watch and shoot
    if (perched) { speed = 0; b.mx = b.mz = 0; if (!tg || !b.seen) { face = true; fyaw = b.lookYaw + Math.sin(t * 0.3 + s.id) * 0.9; crouch = true; } }

    // A partial path ends at a closure. Waiting there or queuing for a doorway
    // isn't failed movement and must never trigger a random position correction.
    if(speed>0 && !b.mx && !b.mz && (b.partial || b.journey)){
      speed=0;
      b.stuck=0;
      b.sideT=0;
    }
    b.blockedFor=b.wait==='closure'?b.blockedFor+dt:0;
    b.queuedFor=b.wait==='passage'?b.queuedFor+dt:0;
    if(b.wait){
      if(b.wait==='closure')this.navigation.closureSeconds+=dt;
      else this.navigation.queueSeconds+=dt;
      this.navigation.longestWait=Math.max(this.navigation.longestWait,b.blockedFor,b.queuedFor);
    }
    if(b.riding)speed=0;
    // --- stuck handling
    if (speed > 1) {
      b.stuckT += dt;
      if (b.stuckT > 1.2) {
        const moved = Math.hypot(s.pos.x - b.sx, s.pos.z - b.sz);
        if (moved < 0.7) {
          b.stuck++; b.destX = 1e9; b.repathT = 0; b.sideT = t + 0.7; b.sideDir = Math.random() < 0.5 ? -1 : 1;
          const escort=b.state===AIState.Follow;
          const detour=escort?b.stuck===1:b.stuck===2 && (b.state===AIState.Revive || b.state===AIState.Move && !m.tasks.jobs.has(s));
          if(detour && !b.partial && !b.journey && t>=this.nextLocal){
            this.nextLocal=t+0.1;
            const target=escort?(b.assist??m.player).pos:b.state===AIState.Revive?b.reviveTarget?.pos:undefined;
            const path=localPassage(m.col,s.pos,target?.x??b.path[b.pi]??b.gx,target?.z??b.path[b.pi+1]??b.gz);
            if(path){
              b.diversion={path,index:0,until:t+(escort?1.8:5),revision:m.nav.version,goal:b.goal,escape:escort?AIState.Follow:undefined};
              b.sideT=0;this.navigation.localDetours++;
            }
          }
          if (b.stuck > 4 && t>=this.nextLocal) {
            // A free navigation cell may be several metres away or beyond a
            // wall. Walk the collision-tested prefix instead of warping there.
            this.nextLocal=t+.1;
            this.navFails++;
            const [nx,nz]=m.nav.nearestFree(s.pos.x+rand(-4,4),s.pos.z+rand(-4,4));
            const path=localPassage(m.col,s.pos,nx,nz);
            if(path) {
              b.diversion={path,index:0,until:t+2,revision:m.nav.version,goal:b.goal,escape:b.state};
              b.sideT=0;
              this.navigation.localDetours++;
            }
            b.stuck=0;
          }
        } else b.stuck = 0;
        b.stuckT = 0; b.sx = s.pos.x; b.sz = s.pos.z;
      }
      if (t < b.sideT) { const ox = b.mx; b.mx = b.mx * 0.3 - b.mz * b.sideDir; b.mz = b.mz * 0.3 + ox * b.sideDir; }
    } else { b.stuckT = 0; b.sx = s.pos.x; b.sz = s.pos.z; }

    // --- integrate movement
    const wet = s.pos.y < -0.45;
    // pinned down: keep low and stop rushing; out of breath: no sprint until recovered
    if (s.suppress > 0.6 && speed > 0 && b.state !== AIState.Retreat) { crouch = true; }
    if (s.winded && speed > 5.2) {
      const behind=(m.hunt?.guard||m.frostfall)&&b.state===AIState.Follow&&s.dist2(m.player)>8**2;
      speed=behind?Math.min(speed,7.7/s.classSpeed):5.2;
    }
    // hurt soldiers move slower; a soldier dressing a wound kneels to do it
    if (!s.zombie && s.injured && speed > 4.4) speed = 4.4;
    if (s.treatT > 0.01 && s.bleed > 0 && s.bandages > 0 && !(tg && b.seen)) { crouch = true; speed = Math.min(speed, 1.5); }
    if(b.journey && !b.journey.stops[b.journey.index]?.outdoor) speed=Math.min(speed,3.8);
    const sp = speed * m.pace.speed * s.classSpeed * (m.hunt?.valley?.footing(s) ?? 1) * (wet ? 0.6 : 1) * (crouch ? 0.55 : 1);
    planFootMotion(m,s,b,b.mx*sp,b.mz*sp,dt);
    let nx = s.pos.x + b.stepX, nz = s.pos.z + b.stepZ;
    if (sp > 0 || (!b.riding && !b.wait && !b.passive && !perched)) {
      const mates = m.teams[s.team];
      const passageKey=b.journey?.stops[b.journey.index]?.passage;
      const crossing=passageKey && this.passage.get(passageKey)?.owner===s;
      for (let i = 0; i < mates.length; i++) {
        const o = mates[i];
        if (o===s || o.vehicle || o.state!=='alive' || Math.abs(nx-o.pos.x)>1.1 ||
            Math.abs(nz-o.pos.z)>1.1 || Math.abs(o.pos.y-s.pos.y)>1.6) continue;
        // The doorway lease already serializes movement. A stationary soldier
        // waiting in the same queue must not push the lease holder off the stop.
        if(crossing && o.ai && !o.vehicle && (o.ai.wait==='passage' &&
            o.ai.journey?.stops[o.ai.journey.index]?.passage===passageKey ||
            b.state===AIState.Revive && passageKey===b.journey?.stops[b.journey.index]?.narrow && !o.ai.mx && !o.ai.mz))continue;
        const ax = nx - o.pos.x, az = nz - o.pos.z, dd = ax * ax + az * az;
        const spacing=sp>0?1.1:0.78;
        if (dd < spacing*spacing) {
          const l=Math.sqrt(dd), push=Math.min(2.6*dt,(spacing-l)*(1-Math.exp(-14*dt)));
          if(crossing && b.state===AIState.Revive && l>=0.78)continue;
          if (l > 1e-5) { nx+=ax/l*push; nz+=az/l*push; }
          else nx+=s.id<o.id?-push:push;
        }
      }
    }
    if (sp > 0 || b.stepX || b.stepZ) {
      // walk round vehicles (parked, moving or burnt out) instead of through them
      for (const v of m.vehicles) {
        if (v.spec.move === 'air' && v.alt > 3) continue;
        const ax = nx - v.pos.x, az = nz - v.pos.z, r = Math.max(v.spec.hx, v.spec.hz * 0.75) + 0.5, dd = ax * ax + az * az;
        if (dd < r * r && dd > 1e-4 && Math.abs(v.pos.y - s.pos.y) < 3) { const l = Math.sqrt(dd), k = Math.min(8*dt, (r - l)); nx += (ax / l) * k + (-az / l) * k * 0.6; nz += (az / l) * k + (ax / l) * k * 0.6; }
      }
    }
    const startX=s.pos.x,startZ=s.pos.z;
    this.moveFoot(s,b,dt,nx-startX,nz-startZ);
    s.sprinting = sp > 5.6 && s.speed > 0.5 && !s.swimming && !s.airborne;
    s.crouch = !s.swimming && crouch && sp < 3;
    // steady shooters go flat when trading fire at long range
    s.prone = s.crouch && sp < 0.3 && !!tg && b.seen && (b.state === AIState.Attack || b.state === AIState.Defend) && (s.cls === 'support' || b.trait === 'cautious') && s.dist2(tg) > 55 * 55;
    if (s.prone) s.crouch = false;

    // --- facing + fire
    if (m.hunt?.guard?.assist(s,dt) || !s.zombie && (m.frontier??m.frostfall)?.wild.assist(s,dt)) { s.sprinting=false;return; }
    if (tg && face && b.seen && (b.state === AIState.Attack || b.state === AIState.SeekCover || b.state === AIState.Retreat || m.zombies && b.state===AIState.Follow)) {
      const ty = tg.zombie?tg.bodyY+tg.eye*.73:tg.vehicle ? tg.pos.y + 1.3 : tg.pos.y + (tg.prone ? 0.25 : tg.crouch ? 0.75 : 1.15) - (tg.leanDrop+tg.tuck)*.6;
      const dx = tg.pos.x + tg.leanX*.6 - s.pos.x, dz = tg.pos.z + tg.leanZ*.6 - s.pos.z, dy = ty - (s.pos.y + s.eye);
      const d = Math.hypot(dx, dz) || 1;
      fyaw = yawTo(dx, dz); fpitch = Math.atan2(dy, d);
      s.yaw = turnToward(s.yaw,fyaw,dt,10,10);
      s.pitch = damp(s.pitch,fpitch,10,dt);
      if (fire && t > b.reactT && s.reloadT <= 0 && Math.abs(angleDiff(s.yaw, fyaw)) < 0.14) {
        const sl = s.slot;
        if (sl.ammo <= 0) s.reloadT = sl.def.reload;
        else if (t > b.pauseT && s.cooldown <= 0) {
          const sig = (0.021 + (sp > 1 ? 0.012 : 0) + (tg.speed > 4 ? 0.01 : 0) - (crouch ? 0.005 : 0)) / b.skill * (tg.isPlayer ? 1.2 : 1) * b.aimMul * (1 + (1 - m.vis) * 0.8) * (1 + s.suppress * SUPPRESS.aiAim);
          const yaw = fyaw + gauss() * sig, pitch = fpitch + gauss() * sig * 0.8;
          const cp = Math.cos(pitch);
          m.fireGun(s, s.pos.x, s.pos.y + s.eye, s.pos.z, -Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp);
          if (--b.burst <= 0) {
            b.burst = s.cls === 'support' ? 6 + ((Math.random() * 8) | 0) : 3 + ((Math.random() * 4) | 0);
            b.pauseT = t + rand(0.3, 0.95);
          }
        }
        // occasional grenade at mid range
        if (t > b.nadeT && s.grenades > 0 && d > 13 && d < 34 && !tg.vehicle) {
          b.nadeT = t + rand(22, 45);
          if (Math.random() < 0.6) {
            s.grenades--;
            const sp2 = Math.sqrt(d * 17 / Math.sin(2 * 0.6)) * 0.98;
            m.throwGrenade(s, s.pos.x, s.pos.y + 1.6, s.pos.z, (dx / d) * Math.cos(0.6), Math.sin(0.6), (dz / d) * Math.cos(0.6), sp2);
          }
        }
      }
    } else {
      // Look into the next turn while the feet absorb the old momentum.
      // A collision redirects the body along the wall. A squadmate's
      // separation impulse alone should never redirect the actor's gaze.
      if (!face && sp>.5 && s.speed>.35 && (b.mx||b.mz)) {
        const clipped=Math.abs(s.pos.x-nx)+Math.abs(s.pos.z-nz)>1e-5;
        fyaw=clipped?yawTo(s.pos.x-startX,s.pos.z-startZ):yawTo(b.mx,b.mz);
      }
      // Let a nearby squadmate share the moment with the player. Normal
      // steering and the combat branch above always take priority.
      if(s.celebration&&!tg&&!sp&&!crouch){
        const face=m.celebrations.audience.watching(s)??(s.team===m.player.team?m.player:null);
        if(face&&s.dist2(face)<16**2)fyaw=yawTo(face.pos.x-s.pos.x,face.pos.z-s.pos.z);
      }
      if(fyaw!==s.yaw)s.yaw=turnToward(s.yaw,fyaw,dt,7,7);
      s.pitch = damp(s.pitch,0,5,dt);
    }
  }
}
