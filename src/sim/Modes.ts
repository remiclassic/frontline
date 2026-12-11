import { HQ, OBJ_DEFS, MAP } from '../world/Layout';
import type { GameMode } from '../config';
import { rand } from '../core/math';
import type { Match, Objective } from './Match';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';

export interface Verdict { winner: number; reason: string; }
export interface ModeRules {
  /** which of the map's objectives are in play, and who holds each at the start (-1 nobody) */
  objectives(m: Match): { defIdx: number; owner: number }[];
  setup?(m: Match): void;
  /** may this team take the objective right now? (restoring an objective you own is always allowed) */
  canCapture(m: Match, o: Objective, team: number): boolean;
  /** rules that run every tick: ticket drain, waves, the convoy */
  tick(m: Match, dt: number): void;
  /** null while the battle goes on */
  verdict(m: Match): Verdict | null;
  /** tickets a redeployment costs */
  spawnCost(m: Match, team: number): number;
  /** one short line for the HUD */
  status(m: Match, team: number): string;
  /** where the AI should head when there is no objective to take */
  focus?(m: Match, team: number): { x: number; z: number } | null;
  /** one line for the results screen */
  summary?(m: Match): string;
}

const nearest = (t: number) => OBJ_DEFS.reduce((b, o, i) => (Math.hypot(o.x - HQ[t].x, o.z - HQ[t].z) < Math.hypot(OBJ_DEFS[b].x - HQ[t].x, OBJ_DEFS[b].z - HQ[t].z) ? i : b), 0);
const all = (owner: (i: number) => number) => OBJ_DEFS.map((_, i) => ({ defIdx: i, owner: owner(i) }));
/** objective indices from the west headquarters to the east one */
const chainOrder = () => OBJ_DEFS.map((_, i) => i).sort((a, b) => Math.hypot(OBJ_DEFS[a].x - HQ[0].x, OBJ_DEFS[a].z - HQ[0].z) - Math.hypot(OBJ_DEFS[b].x - HQ[0].x, OBJ_DEFS[b].z - HQ[0].z));

/** Time or tickets: the standard way a battle ends. */
export function standardVerdict(m: Match): Verdict | null {
  const out = m.tickets[0] <= 0 || m.tickets[1] <= 0;
  if (!out && m.time < m.duration) return null;
  const a = Math.ceil(Math.max(0, m.tickets[0])), b = Math.ceil(Math.max(0, m.tickets[1]));
  return { winner: a === b ? -1 : a > b ? 0 : 1, reason: !m.battle.respawn ? (out ? 'Force eliminated' : 'Time expired') : out ? 'Tickets depleted' : 'Time expired' };
}

function majorityDrain(m: Match, dt: number, flat = 0) {
  let c0 = 0, c1 = 0;
  for (const o of m.objectives) { if (o.owner === 0) c0++; else if (o.owner === 1) c1++; }
  if (c0 !== c1) m.tickets[c0 > c1 ? 1 : 0] -= (flat || 0.07 + 0.08 * Math.abs(c0 - c1)) * dt;
}
const held = (m: Match, team: number) => m.objectives.filter((o) => o.owner === team).length;

/** The objective a team has to take next when objectives must be taken in order. */
export function front(m: Match, team: number): number {
  const c = m.chain;
  if (team === 0) { for (let i = 0; i < c.length; i++) if (m.objectives[c[i]].owner !== 0) return c[i]; }
  else for (let i = c.length - 1; i >= 0; i--) if (m.objectives[c[i]].owner !== 1) return c[i];
  return -1;
}

const base: Omit<ModeRules, 'objectives'> = {
  canCapture: () => true,
  tick: (m, dt) => majorityDrain(m, dt),
  verdict: standardVerdict,
  spawnCost: () => 1,
  status: (m, team) => (m.objectives.length ? `${held(m, team)} of ${m.objectives.length} objectives held` : ''),
};
const startOwners = (i: number) => (OBJ_DEFS.length < 3 ? -1 : i === nearest(0) ? 0 : i === nearest(1) ? 1 : -1);

// ---------------------------------------------------------------- convoy
export interface ConvoyState { truck: Vehicle | null; path: number[]; dist: number; total: number; state: 'moving' | 'blocked' | 'waiting' | 'destroyed'; losses: number; }
function convoyPoint(c: ConvoyState, d: number): [number, number, number] {
  const p = c.path;
  let left = Math.max(0, Math.min(c.total, d));
  for (let i = 2; i < p.length; i += 2) {
    const l = Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]);
    if (left <= l || i === p.length - 2) { const k = l > 0 ? Math.min(1, left / l) : 0; return [p[i - 2] + (p[i] - p[i - 2]) * k, p[i - 1] + (p[i + 1] - p[i - 1]) * k, Math.atan2(-(p[i] - p[i - 2]), -(p[i + 1] - p[i - 1]))]; }
    left -= l;
  }
  return [p[0], p[1], 0];
}

// ---------------------------------------------------------------- survival
export interface SurvivalState { wave: number; waves: number; pending: Set<Soldier>; breakT: number; left: number; }

export const RULES: Record<GameMode, ModeRules> = {
  conquest: { ...base, objectives: () => all(startOwners) },
  koth: {
    ...base,
    objectives: () => [{ defIdx: Math.min(MAP.koth, OBJ_DEFS.length - 1), owner: -1 }],
    tick: (m, dt) => majorityDrain(m, dt, 0.42),
    status: (m, team) => { const o = m.objectives[0]; return !o ? '' : o.owner === team ? 'We hold the hill' : o.owner < 0 ? 'The hill is contested' : 'The enemy holds the hill'; },
  },
  tdm: { ...base, objectives: () => [], tick: () => {}, status: () => 'Every death costs a ticket' },

  /** Objectives must be taken in order; each side can only attack the next one in its chain. */
  aas: {
    ...base,
    objectives: () => all(startOwners),
    canCapture: (m, o, team) => o.idx === front(m, team),
    status: (m, team) => { const f = m.objectives[front(m, team)], d = m.objectives[front(m, 1 - team)]; return `Attack ${f ? f.def.id : '—'} · Defend ${d && d.owner === team ? d.def.id : '—'}`; },
  },

  /** West attacks through every objective in turn with limited reinforcements; east only has to hold. */
  invasion: {
    ...base,
    objectives: () => all(() => 1),
    setup: (m) => { m.unlimited[1] = true; },
    canCapture: (m, o, team) => team === 0 && o.idx === front(m, 0),
    tick: () => {},
    spawnCost: (_m, team) => (team === 0 ? 1 : 0),
    verdict: (m) => {
      if (held(m, 0) === m.objectives.length) return { winner: 0, reason: 'Every sector captured' };
      if (m.tickets[0] <= 0) return { winner: 1, reason: 'The attack ran out of reinforcements' };
      if (m.time >= m.duration) return { winner: 1, reason: 'The defence held' };
      return null;
    },
    status: (m, team) => { const f = m.objectives[front(m, 0)]; return f ? (team === 0 ? `Attack ${f.def.name}` : `Hold ${f.def.name}`) + ` · ${held(m, 0)}/${m.objectives.length} taken` : ''; },
    summary: (m) => `Sectors captured: ${held(m, 0)} of ${m.objectives.length}`,
  },

  /** A tug of war along one line of objectives. Break through to the far end to win outright. */
  frontlines: {
    ...base,
    objectives: () => { const c = chainOrder(), n = c.length, h = Math.floor(n / 2); return all((i) => { const k = c.indexOf(i); return k < h ? 0 : k >= n - h ? 1 : -1; }); },
    canCapture: (m, o, team) => o.idx === front(m, team),
    tick: () => {},
    verdict: (m) => {
      for (const t of [0, 1]) if (m.objectives.length && held(m, t) === m.objectives.length) return { winner: t, reason: 'Front line broken' };
      const v = standardVerdict(m);
      if (v && m.time >= m.duration && held(m, 0) !== held(m, 1)) return { winner: held(m, 0) > held(m, 1) ? 0 : 1, reason: 'More ground held when time ran out' };
      return v;
    },
    status: (m, team) => `Front line: ${held(m, team)} – ${held(m, 1 - team)}`,
  },

  /** West escorts a supply truck across the map; east has to stop it. The truck only rolls while escorted and unopposed. */
  convoy: {
    ...base,
    objectives: () => [],
    setup: (m) => {
      const a = HQ[0], b = HQ[1];
      const [sx, sz] = m.nav.nearestFree(a.x + 45, a.z + 2), [tx, tz] = m.nav.nearestFree(b.x - 70, b.z);
      let path = m.nav.findPath(sx, sz, tx, tz, true);
      if (path.length < 4) path = [sx, sz, tx, tz];
      let total = 0;
      for (let i = 2; i < path.length; i += 2) total += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
      const truck = m.vehicles.find((v) => v.type === 'truck' && v.home.team === 0) ?? null;
      if (truck) { truck.convoy = true; truck.cargo = 0; truck.hp = truck.spec.hp * 3; }
      m.convoy = { truck, path, dist: 0, total, state: 'waiting', losses: 0 };
    },
    tick: (m, dt) => {
      const c = m.convoy!, t = c.truck;
      if (t && !t.alive) { if (c.state !== 'destroyed') { c.state = 'destroyed'; c.losses++; c.dist = Math.max(0, c.dist - 45); m.tickets[0] -= 25; t.respawnT = Math.min(t.respawnT, 18); m.radio(0, null, ['Command: the convoy truck is destroyed. A replacement is on its way.'], {}, true); m.radio(1, null, ['Command: convoy truck destroyed. Good work — keep them back.'], {}, true); } return; }
      const [x, z, yaw] = convoyPoint(c, c.dist);
      let escorts = 0, blockers = 0;
      for (const s of m.soldiers) {
        if (s.state !== 'alive') continue;
        const d = Math.hypot(s.pos.x - x, s.pos.z - z);
        if (s.team === 0 && d < 24) escorts++; else if (s.team === 1 && d < 15) blockers++;
      }
      c.state = blockers ? 'blocked' : escorts ? 'moving' : 'waiting';
      if (c.state === 'moving') c.dist = Math.min(c.total, c.dist + (3.4 + Math.min(escorts, 4) * 0.35) * dt);
      if (t) { const [nx, nz, ny] = convoyPoint(c, c.dist); t.pos.x = nx; t.pos.z = nz; t.yaw = ny; t.speed = c.state === 'moving' ? 3.6 : 0; t.team = 0; t.hp = Math.min(t.spec.hp * 3, t.hp + (c.state === 'moving' ? 0 : 4) * dt); }
      void yaw;
    },
    verdict: (m) => {
      const c = m.convoy!;
      if (c.dist >= c.total - 0.5) return { winner: 0, reason: 'Convoy delivered' };
      if (m.tickets[0] <= 0) return { winner: 1, reason: 'The escort was wiped out' };
      if (m.tickets[1] <= 0) return { winner: 0, reason: 'The ambush was wiped out' };
      if (m.time >= m.duration) return { winner: 1, reason: 'Convoy stopped' };
      return null;
    },
    status: (m) => { const c = m.convoy!; return `Convoy ${Math.round((c.dist / c.total) * 100)}% · ${c.state === 'moving' ? 'rolling' : c.state === 'blocked' ? 'halted, enemy close' : c.state === 'destroyed' ? 'destroyed, replacement coming' : 'waiting for an escort'}`; },
    focus: (m, team) => { const c = m.convoy!; const [x, z] = convoyPoint(c, c.dist + (team === 1 ? 35 : -6)); return { x, z }; },
    summary: (m) => `Convoy progress: ${Math.round((m.convoy!.dist / m.convoy!.total) * 100)}% · trucks lost: ${m.convoy!.losses}`,
  },

  /** Hold one position against waves of attackers that keep growing. */
  survival: {
    ...base,
    objectives: (m) => [{ defIdx: Math.min(MAP.koth, OBJ_DEFS.length - 1), owner: m.opts.playerTeam }],
    setup: (m) => {
      const foe = 1 - m.opts.playerTeam;
      for (const s of m.teams[foe]) s.respawnT = Infinity;
      m.unlimited[foe] = true;
      m.survival = { wave: 0, waves: Math.max(4, Math.min(10, Math.round(m.battle.minutes / 2))), pending: new Set(), breakT: 12, left: 0 };
      m.duration = Infinity;
    },
    canCapture: (m, _o, team) => team !== m.opts.playerTeam,
    spawnCost: (m, team) => (team === m.opts.playerTeam ? 1 : 0),
    tick: (m, dt) => {
      const sv = m.survival!, foe = 1 - m.opts.playerTeam, roster = m.teams[foe];
      for (const s of sv.pending) if (s.state !== 'dead') sv.pending.delete(s);
      let alive = 0;
      for (const s of roster) { if (s.state !== 'dead') alive++; else if (!sv.pending.has(s)) s.respawnT = Infinity; }
      sv.left = alive + sv.pending.size;
      if (sv.left > 0 || sv.wave > sv.waves) return;
      sv.breakT -= dt;
      if (sv.breakT > 0) return;
      sv.wave++;
      if (sv.wave > sv.waves) return;
      const n = Math.min(roster.length, 3 + sv.wave * 2);
      for (let i = 0; i < n; i++) { const s = roster[i]; s.respawnT = rand(0, 4); sv.pending.add(s); if (s.ai) { s.ai.aimMul *= 0.97; s.ai.reactMul *= 0.97; } }
      sv.left = n; sv.breakT = 14;
      m.tickets[m.opts.playerTeam] += 2;
      m.radio(m.opts.playerTeam, null, [`Command: wave ${sv.wave} of ${sv.waves} is on its way. ${n} hostiles.`], {}, true);
    },
    verdict: (m) => {
      const sv = m.survival!, pt = m.opts.playerTeam, o = m.objectives[0];
      if (o && o.owner === 1 - pt) return { winner: 1 - pt, reason: 'Position overrun' };
      if (m.tickets[pt] <= 0) return { winner: 1 - pt, reason: 'No reinforcements left' };
      if (sv.wave > sv.waves) return { winner: pt, reason: 'Every wave repelled' };
      return null;
    },
    status: (m) => { const sv = m.survival!; return sv.wave === 0 ? `First wave in ${Math.ceil(sv.breakT)} s` : sv.left > 0 ? `Wave ${sv.wave}/${sv.waves} · ${sv.left} hostiles left` : sv.wave >= sv.waves ? 'Final wave repelled' : `Wave ${sv.wave} repelled · next in ${Math.max(0, Math.ceil(sv.breakT))} s`; },
    summary: (m) => `Waves survived: ${Math.max(0, Math.min(m.survival!.waves, m.survival!.left > 0 ? m.survival!.wave - 1 : m.survival!.wave))} of ${m.survival!.waves}`,
  },

  /** Free play: the whole battlefield, no score, no clock. */
  sandbox: {
    ...base,
    objectives: () => all(() => -1),
    setup: (m) => { m.unlimited[0] = m.unlimited[1] = true; m.duration = Infinity; },
    tick: () => {},
    spawnCost: () => 0,
    verdict: () => null,
    status: () => 'Sandbox · no score, no time limit',
  },
};
