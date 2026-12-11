import { HQ } from '../world/Layout';
import { FOB_COST, FOB_MAX, DIFFICULTY } from '../config';
import { rand } from '../core/math';
import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

export interface SquadPlan { obj: number; stance: 'attack' | 'defend'; }
export type Posture = 'push' | 'balanced' | 'hold';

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

  update(dt: number) {
    const m = this.m;
    this.t -= dt;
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
      let v: number, stance: SquadPlan['stance'] = 'attack';
      const threatened = m.mode.canCapture(m, o, 1 - team);
      if (o.owner === team) { stance = 'defend'; v = !threatened ? -4 : foes > 0 ? 3 + foes * 0.4 : (this.posture === 'hold' ? 0.9 - d / 900 : 0.15) + (m.battle.mode === 'survival' ? 3 : 0); }
      else if (!m.mode.canCapture(m, o, team)) v = -6; // locked for us: nothing to gain there yet
      else v = (o.owner < 0 ? 1.5 : 1.15) * (1.4 - d / 600) + (mine > 0 ? 0.3 : 0) + (this.posture === 'push' ? 0.3 : 0) - foes * 0.05;
      return { o, v, stance, n: 0 };
    }).sort((a, b) => b.v - a.v);
    const prev = this.plan;
    this.plan = [];
    const order = squads.map((sq, i) => i).filter((i) => squads[i]);
    for (const i of order) {
      // stick with the current job unless something clearly better exists
      let best = jobs[0], bs = -1e9;
      const alive = squads[i].filter((s) => s.state !== 'dead');
      const cx = alive.length ? alive.reduce((a, s) => a + s.pos.x, 0) / alive.length : hq.x, cz = alive.length ? alive.reduce((a, s) => a + s.pos.z, 0) / alive.length : hq.z;
      for (const j of jobs) {
        const d = Math.hypot(j.o.def.x - cx, j.o.def.z - cz);
        const cap = j.stance === 'defend' ? 1 : this.focus;
        const sc = j.v - d / 500 - Math.max(0, j.n - cap + 1) * (j.stance === 'defend' ? 1.9 : 1.1) + (prev[i] && prev[i].obj === j.o.idx ? 0.35 : 0);
        if (sc > bs) { bs = sc; best = j; }
      }
      best.n++;
      this.plan[i] = { obj: best.o.idx, stance: best.stance };
      m.ai.retask(team, i, best.o.idx, !prev[i] || prev[i].obj !== best.o.idx);
    }
    this.log = `${this.posture.toUpperCase()} · ` + this.plan.map((p, i) => (p ? `S${i + 1}→${objs[p.obj].def.id}${p.stance === 'defend' ? '(def)' : ''}` : '')).filter(Boolean).join(' ');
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
    const truck = m.vehicles.find((v) => v.type === 'truck' && v.alive && v.home.team === team && !v.occupied && v.cargo >= FOB_COST && v.hp > v.spec.hp * 0.6 && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) < 8);
    this.errand = null;
    if (!truck || m.time < 25) return;
    const mine = m.fobs.filter((f) => f.team === team);
    let dest: [number, number] | null = null, job: 'fob' | 'supply' = 'fob';
    if (mine.length < FOB_MAX) dest = this.fobSite();
    if (!dest) { const low = mine.find((f) => f.supplies < 240); if (low) { dest = [low.x, low.z]; job = 'supply'; } }
    if (!dest) return;
    // the nearest idle soldier at base takes the wheel (never one of the player's squad)
    const p = m.player;
    const driver = m.teams[team].filter((s) => s.ai && !s.ai.passive && s.state === 'alive' && !s.vehicle && !s.ai.target && !(s.team === p.team && s.squad === p.squad) && Math.hypot(s.pos.x - hq.x, s.pos.z - hq.z) < 85)[0];
    if (!driver) { this.errand = { truck, job, tx: dest[0], tz: dest[1] }; return; }
    this.crewTruck(driver, truck, job, dest[0], dest[1]);
  }

  crewTruck(driver: Soldier, truck: Vehicle, job: 'fob' | 'supply', tx: number, tz: number) {
    const m = this.m, dest = [tx, tz];
    this.errand = null;
    if (truck.occupied || !truck.alive || !m.enterVehicle(driver, truck)) return;
    truck.ai = { wait: m.time + 1.5, goal: -1, dx: 1e9, dz: 1e9, path: [], pi: 0, repathT: 0, stuckT: 0, sx: truck.pos.x, sz: truck.pos.z, backT: 0, backDir: 1, fails: 0, scanT: 0, target: null, aimT: 0, burst: 0, pauseT: 0, holdT: 0, job, tx: dest[0], tz: dest[1] };
    this.log += ` · truck→${job}`;
  }
}
