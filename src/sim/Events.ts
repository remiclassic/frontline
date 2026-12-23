import { HQ, MAP_HALF } from '../world/Layout';
import { rand } from '../core/math';
import type { Match } from './Match';

export type EventKind = 'deliver' | 'defend' | 'rescue' | 'recover' | 'repair' | 'reinforce';
export interface BattleEvent {
  kind: EventKind; title: string; desc: string;
  x: number; z: number; r: number;
  /** seconds left */ time: number; /** 0..1 */ progress: number;
  reward: number; obj: number; vehicle: number;
}
export const EVENT_NAMES: Record<EventKind, string> = { deliver: 'Deliver supplies', defend: 'Defend the position', rescue: 'Rescue stranded soldiers', recover: 'Recover the vehicle', repair: 'Repair the vehicle', reinforce: 'Reinforce the objective' };

/**
 * Optional secondary objectives for the player's team. One at a time, with long gaps, so the HUD stays calm.
 * Works in every mode: events that need objectives, outposts or vehicles are simply not offered when those are absent.
 */
export class BattleEvents {
  active: BattleEvent | null = null;
  done = 0; failed = 0;
  private nextT = rand(50, 80);
  private hold = 0;

  constructor(private m: Match) {}

  private offer(): BattleEvent | null {
    const m = this.m, team = m.player.team, hq = HQ[team];
    const kinds: EventKind[] = [];
    const owned = m.objectives.filter((o) => o.owner === team);
    const fobs = m.fobs.filter((f) => f.team === team);
    const trucks = m.vehicles.filter((v) => v.type === 'truck' && v.alive && v.home.team === team && v.cargo > 0);
    const hurt = m.vehicles.filter((v) => v.alive && v.home.team === team && v.hp < v.spec.hp * 0.7 && !v.occupied);
    const stray = m.vehicles.filter((v) => v.alive && v.home.team === team && !v.occupied && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) > 90);
    if (owned.length) kinds.push('defend', 'reinforce');
    if (trucks.length && (fobs.length || owned.length)) kinds.push('deliver');
    if (hurt.length) kinds.push('repair');
    if (stray.length) kinds.push('recover');
    kinds.push('rescue');
    const kind = kinds[(Math.random() * kinds.length) | 0];
    const base = { kind, title: EVENT_NAMES[kind], progress: 0, obj: -1, vehicle: -1 };
    if (kind === 'defend' || kind === 'reinforce') {
      // the owned objective closest to the enemy is the one under pressure
      const e = HQ[1 - team];
      const o = owned.reduce((a, b) => (Math.hypot(a.def.x - e.x, a.def.z - e.z) < Math.hypot(b.def.x - e.x, b.def.z - e.z) ? a : b));
      return kind === 'defend'
        ? { ...base, desc: `Keep ${o.def.name} in our hands for 90 seconds`, x: o.def.x, z: o.def.z, r: o.def.r, time: 90, reward: 300, obj: o.idx }
        : { ...base, desc: `Get four soldiers onto ${o.def.name}`, x: o.def.x, z: o.def.z, r: o.def.r, time: 120, reward: 250, obj: o.idx };
    }
    if (kind === 'deliver') {
      const f = fobs[0];
      const t = f ? { x: f.x, z: f.z, n: 'the outpost' } : { x: owned[0].def.x, z: owned[0].def.z, n: owned[0].def.name };
      return { ...base, desc: `Drive a loaded supply truck to ${t.n}`, x: t.x, z: t.z, r: 24, time: 240, reward: 400 };
    }
    if (kind === 'repair') { const v = hurt[0]; return { ...base, desc: `Repair the damaged ${v.spec.name} (engineer tool)`, x: v.pos.x, z: v.pos.z, r: 8, time: 200, reward: 300, vehicle: v.id }; }
    if (kind === 'recover') { const v = stray[0]; return { ...base, desc: `Drive the abandoned ${v.spec.name} back to headquarters`, x: v.pos.x, z: v.pos.z, r: 8, time: 240, reward: 350, vehicle: v.id }; }
    // rescue: a cut-off group somewhere between the lines
    for (let i = 0; i < 12; i++) {
      const [x, z] = m.nav.nearestFree(hq.x * rand(-0.1, 0.45), rand(-MAP_HALF * 0.66, MAP_HALF * 0.66));
      if (m.terrain.heightAt(x, z) < 0.5 || Math.hypot(x - m.player.pos.x, z - m.player.pos.z) < 60) continue;
      return { ...base, desc: 'Reach the stranded soldiers and hold beside them for 8 seconds', x, z, r: 9, time: 200, reward: 350 };
    }
    return null;
  }

  private finish(ok: boolean) {
    const m = this.m, e = this.active!;
    this.active = null;
    this.nextT = rand(70, 120);
    if (ok) {
      this.done++;
      const p = m.player;
      p.score += e.reward; p.eventsDone = (p.eventsDone ?? 0) + 1;
      m.ev.emit('award', { points: e.reward, label: e.title + ' complete' });
      // success helps the whole team a little
      if (m.battle.respawn) m.tickets[p.team] += 5;
    } else this.failed++;
    m.ev.emit('battleEvent', { event: e, state: ok ? 'done' : 'failed' });
  }

  update(dt: number) {
    const m = this.m, p = m.player;
    if (m.over) return;
    const e = this.active;
    if (!e) {
      this.nextT -= dt;
      if (this.nextT <= 0) {
        this.nextT = 30;
        const n = this.offer();
        if (n) { this.active = n; this.hold = 0; m.ev.emit('battleEvent', { event: n, state: 'start' }); }
      }
      return;
    }
    e.time -= dt;
    const team = p.team;
    const near = (r: number) => p.state === 'alive' && Math.hypot(p.pos.x - e.x, p.pos.z - e.z) < r;
    let ok = false, fail = e.time <= 0;
    switch (e.kind) {
      case 'defend': {
        const o = m.objectives[e.obj];
        if (!o || o.owner !== team) fail = true;
        e.progress = 1 - Math.max(0, e.time) / 90;
        if (!fail && e.time <= 0) { ok = true; fail = false; }
        break;
      }
      case 'reinforce': {
        const o = m.objectives[e.obj];
        if (!o) { fail = true; break; }
        e.progress = Math.min(1, o.n[team] / 4);
        if (o.n[team] >= 4 && near(o.def.r)) ok = true;
        break;
      }
      case 'deliver': {
        const t = m.vehicles.find((v) => v.type === 'truck' && v.alive && v.team === team && v.cargo > 0 && Math.hypot(v.pos.x - e.x, v.pos.z - e.z) < e.r);
        e.progress = t ? 1 : 0;
        if (t && (t.driver === p || near(e.r + 6))) ok = true;
        break;
      }
      case 'repair': {
        const v = m.vehicles.find((q) => q.id === e.vehicle);
        if (!v || !v.alive) { fail = true; break; }
        e.x = v.pos.x; e.z = v.pos.z;
        e.progress = v.hp / v.spec.hp;
        if (v.hp >= v.spec.hp * 0.95) ok = true;
        break;
      }
      case 'recover': {
        const v = m.vehicles.find((q) => q.id === e.vehicle);
        if (!v || !v.alive) { fail = true; break; }
        e.x = v.pos.x; e.z = v.pos.z;
        const d = Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z);
        e.progress = v.driver === p ? 0.5 : 0;
        if (d < 30) { if (v.driver === p || v.seats.includes(p)) ok = true; else fail = true; }
        break;
      }
      case 'rescue': {
        if (near(e.r)) this.hold += dt; else this.hold = Math.max(0, this.hold - dt * 2);
        e.progress = Math.min(1, this.hold / 8);
        if (this.hold >= 8) ok = true;
        break;
      }
    }
    if (ok) this.finish(true);
    else if (fail) this.finish(false);
  }
}
