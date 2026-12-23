import { AIBrain } from './AI';
import { isFieldWeapon } from './FieldCaches';
import { arsenalItem } from '../core/Arsenal';
import type { Match, SquadOrder } from './Match';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

const counters = ['score', 'kills', 'deaths', 'revives', 'captures', 'logistics', 'built', 'eventsDone', 'leadership'] as const;
type Counters = Record<typeof counters[number], number>;
const empty = (): Counters => ({ score: 0, kills: 0, deaths: 0, revives: 0, captures: 0, logistics: 0, built: 0, eventsDone: 0, leadership: 0 });
export const POST_SPEEDS = [0, 0.25, 0.5, 1] as const;

/** Match-local control. Changing the operator never spawns, heals or moves a soldier. */
export class FieldCommand {
  /** True for the tactical map while the original body remains in the field. */
  tactical = false;
  speed: typeof POST_SPEEDS[number] = 1;
  private totals = empty();
  private baseline = empty();
  private brains = new WeakMap<Soldier, AIBrain>();
  /** Remember who was in the field, including which life, until we meet again. */
  private separated?: { x: number; z: number; survivors: Map<Soldier, number> };
  constructor(private m: Match) {}

  step(seconds: number) {
    // A finished battle must always reach its debrief, even if the last input was pause.
    return this.m.over || !(this.tactical || this.m.commanding) ? seconds : seconds * this.speed;
  }
  close() { this.tactical = false; this.speed = 1; }

  /** The airship has a dedicated walker. A ferry pilot can walk ashore, so
   * use the same local deck footprint as the moving platform physics. */
  onDeck(v: Vehicle) {
    const p = this.m.player;
    if (v.walker === p) return true;
    if (!v.freighter || !v.alive || v.driver || p.vehicle || v.team !== p.team) return false;
    const height = p.pos.y - (v.pos.y + v.spec.height);
    if (height < -.22 || height > 1.1) return false;
    const x = p.pos.x - v.pos.x, z = p.pos.z - v.pos.z, c = Math.cos(v.yaw), sn = Math.sin(v.yaw);
    return Math.abs(x*c-z*sn) < v.spec.hx+.12 && Math.abs(x*sn+z*c) < v.spec.hz+.12;
  }

  /** Only points scored during a player's turn count for their career. The scoreboard
   * continues to show each individual soldier's whole battle. */
  summary() {
    const p = this.m.player;
    const result = { ...this.totals, team: p.team, cls: p.cls, spawnCount: p.spawnCount };
    for (const k of counters) result[k] += p[k] - this.baseline[k];
    return result;
  }
  reason(s: Soldier) {
    const m = this.m, old = m.player;
    if(old.vehicle?.mech) return 'Leave your mech before switching soldiers';
    if (m.over || m.opts.training || m.battle.switching === 'off') return 'Switching disabled';
    if (!old.spawnCount) return 'Deploy first';
    if (s.team !== old.team || !m.teams[old.team].includes(s)) return 'Choose a friendly soldier';
    if (s === old || !s.ai || s.ai.passive) return 'Unavailable';
    if (s.state !== 'alive' || !s.spawnCount || s.hp <= 0) return 'Choose a living soldier';
    if (m.battle.switching === 'squad' && s.squad !== old.squad) return 'Your squad only';
    if (s.vehicle && (!s.vehicle.alive || s.vehicle.seats[s.seat] !== s)) return 'Seat unavailable';
    if ([old,s].some(q => q.state === 'alive' && (q.climbing || q.airborne || q.vaulting || q.knockdownT > 0))) return 'Wait for steady footing';
    return '';
  }

  /** Follow and requests for help belong to one life. Orders on the map survive it. */
  playerLost() {
    const m = this.m, p = m.player;
    const survivors = new Map<Soldier, number>();
    this.separated = { x: p.pos.x, z: p.pos.z, survivors };
    const free: SquadOrder = { type: 'none', x: 0, z: 0, obj: -1 };
    if (m.order.type === 'follow' || m.order.type === 'regroup') m.order = free;
    for (const s of m.teams[p.team]) {
      const b = s.ai;
      if (!b) continue;
      if (b.assist === p) {
        b.assist = null;
        b.thinkT = b.repathT = 0;
        b.destX = 1e9;
      }
      if (s.squad !== p.squad) continue;
      if (s.state !== 'dead') survivors.set(s, s.spawnCount);
      if (b.order === 'follow' || b.order === 'regroup') b.setOrder(free);
    }
  }

  deployed() {
    if (!this.separated) return;
    const p = this.m.player;
    this.separated.x = p.pos.x;
    this.separated.z = p.pos.z;
    for (const s of this.separated.survivors.keys()) {
      if (s.dist2(p) < 12 ** 2) this.separated.survivors.delete(s);
    }
  }

  recalled() { this.separated = undefined; }

  checkReunion() {
    if (!this.separated) return;
    const m = this.m, p = m.player, { x, z, survivors } = this.separated;
    // Sharing a spawn with a reinforcement shouldn't recall the whole squad.
    if (m.commanding || p.state !== 'alive' || p.vehicle ||
        (p.pos.x - x) ** 2 + (p.pos.z - z) ** 2 < 8 ** 2) return;
    for (const s of m.squad) {
      if (s.ai?.order !== 'none' || s.state !== 'alive' || s.vehicle || s.ai.assist ||
          s.dist2(p) > 12 ** 2 || Math.abs(s.pos.y - p.pos.y) > 3) continue;
      // Once the original group is gone, meeting a replacement counts too.
      if (survivors.get(s) !== s.spawnCount && m.squad.some(q => q.ai?.order === 'none' &&
          q.state === 'alive' && !q.vehicle && survivors.get(q) === q.spawnCount)) continue;
      this.reunite();
      break;
    }
  }

  private reunite() {
    const m = this.m;
    this.recalled();
    const follow: SquadOrder = { type: 'follow', x: 0, z: 0, obj: -1 };
    if (m.order.type === 'none') m.order = follow;
    for (const s of m.squad) if (s.ai?.order === 'none') s.ai.setOrder(follow);
  }

  /** Reconnect the squad to an existing route, or restore ordinary follow/planner AI. */
  syncSquad(squad: number, own: boolean) {
    const m = this.m, t = m.player.team, route = m.commanders[t].orders[squad];
    const order: SquadOrder = route ?
      { type: route.kind === 'move' ? 'hold' : route.kind === 'attack' ? 'attack' : 'defend', x: route.x, z: route.z, obj: route.obj } :
      { type: own && !this.separated ? 'follow' : 'none', x: 0, z: 0, obj: -1 };
    if (own) m.order = order;
    for (const s of m.squadMembers(t, squad)) s.ai?.setOrder(order);
  }

  take(s: Soldier): string {
    const reason = this.reason(s);
    if (reason) return reason;
    const m = this.m, old = m.player, cmd = m.commanders[old.team];
    // Reclaim the helm before changing ownership. The AI boarding cooldown
    // applies to passengers sent ashore, never to a pilot already on deck.
    const deck = m.vehicles.find(v => this.onDeck(v));
    if (deck) {
      if (old.state !== 'alive' || !deck.alive) deck.walker = null;
      else if (deck.driver || !m.enterVehicle(old,deck)) return 'Return to the helm first';
    }
    const score = this.summary();
    for (const k of counters) {
      this.totals[k] = score[k];
      this.baseline[k] = s[k];
    }

    // Release only work performed by these operators. A medic treating the
    // departing player must continue, including an assisted carry.
    for (const q of [old,s]) {
      if (q.dragging) m.dropCasualty(q);
      for (const patient of m.teams[q.team]) if (patient.reviver === q) patient.reviver = null;
      m.tasks.release(q, m.time, 'cancel', 'control changed');
      q.burstLeft = 0;
      q.clearLean();
      q.showBody = q.sprinting = false;
    }
    if (s.vehicle?.driver === s) {
      const v = s.vehicle;
      for (const o of [...cmd.unitOrders]) if (o.vehicle === v) cmd.cancel(o);
      v.ai = null;
      v.throttle = v.steerIn = v.lift = v.stopUntil = 0;
      v.braking = false;
    }
    const prior = this.brains.get(old);
    const b = new AIBrain();
    if (prior) {
      b.trait = prior.trait; b.skill = prior.skill;
      b.reactMul = prior.reactMul; b.aimMul = prior.aimMul;
    }
    this.brains.set(s, s.ai!);
    if (!old.captain && old.name === 'You') old.name = 'Captain';
    old.ai = b;
    old.isPlayer = false;
    old.holstered = false;
    if (old.slot.def.kind !== 'gun' || isFieldWeapon(old.slot.def.id) || arsenalItem(old.slot.def.id)?.slot==='melee') {
      old.cur = 0; old.reloadT = 0;
    }
    s.isPlayer = true;
    s.ai = null;
    m.player = s;
    m.refreshSquads();
    if (s.squad !== old.squad) this.recalled();
    else if (this.separated) this.reunite();
    if (m.commanding) m.setCommanding(false, true);
    if (s.squad !== old.squad) {
      this.syncSquad(old.squad, false);
      this.syncSquad(s.squad, true);
    } else {
      b.order = m.order.type;
      b.ox = m.order.x; b.oz = m.order.z; b.oObj = m.order.obj;
    }
    b.thinkT = 0;
    if (old.vehicle?.driver === old) m.ai.resumeDriver(old, old.vehicle, cmd.plan[old.squad]?.obj ?? 0);
    m.ev.emit('control', { old, player: s });
    return '';
  }
}
