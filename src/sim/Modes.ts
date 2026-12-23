import { tickStation, stationStatus } from '../world/atlas/LongNight';
import { HQ, OBJ_DEFS, MAP, MAP_HALF } from '../world/Layout';
import { MECH_POWER, MECH_WRECKS, type GameMode } from '../config';
import { rand } from '../core/math';
import type { Match, Objective } from './Match';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';
import { SanctuaryAssault } from './SanctuaryAssault';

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
  focus?(m: Match, team: number, s?: Soldier): { x: number; z: number } | null;
  /** does this team know where the objective is? (Random Advance and Secure reveals them as the front moves) */
  known?(m: Match, o: Objective, team: number): boolean;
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

/** Defenders assemble at the trenches while the west company starts the core. */
export function ironTarget(m: Match, team: number) {
  if (m.colossus?.assault?.holding) return m.chain[m.chain.length - 1];
  const defending = team === 1 && m.battle.mode === 'breakthrough';
  const idx = front(m, defending ? 0 : team);
  return defending && idx === 0 ? 1 : idx;
}

function ironRules(duel:boolean):ModeRules {
  return {
    objectives:()=>all(i=>duel ? (i < 3 ? 0 : i > 3 ? 1 : -1) : i === 0 ? -1 : 1),
    setup(m) {
      m.chain=m.objectives.map(o=>o.idx);
      const initial=m.tickets[0];
      if(!duel) m.unlimited[1]=true;
      if (!duel && m.battle.flagship && !m.opts.scenario && m.player.team === 0 && m.colossus)
        m.colossus.assault = new SanctuaryAssault(m);
      // Relay the new sector now, even if the commander is between planning ticks.
      m.ev.on('capture',({team,obj}:{team:number;obj:Objective})=>{
        if(team<0)return;
        if (team === 0) m.colossus?.assault?.capture(obj);
        if(!duel && team===0 && !m.opts.scenario)
          m.tickets[0]=Math.min(initial,m.tickets[0]+m.battle.teamSize);
        for(const cmd of m.commanders){
          const idx=ironTarget(m,cmd.team);
          if(idx<0||!cmd.auto)continue;
          for(const sq of m.squads[cmd.team]) if(!cmd.orders[sq.idx]){
            cmd.plan[sq.idx]={obj:idx,stance:!duel&&cmd.team===1?'defend':'attack'};
            m.ai.retask(cmd.team,sq.idx,idx,false);
          }
        }
      });
    },
    canCapture(m,o,t) {
      if (o.idx === 0 && m.colossus?.assault && !m.colossus.assault.inside(o)) return false;
      if(!duel && t===1) return o.idx!==0 && o.idx===front(m,0);
      return o.idx===front(m,t) && !!m.colossus?.ready(t,o.idx);
    },
    tick(m,dt) {
      if(duel) majorityDrain(m,dt,0.55);
      m.colossus?.assault?.tick(m.objectives[ironTarget(m,0)], dt);
    },
    spawnCost:(_,team)=>duel||team===0?1:0,
    verdict(m){
      const assault = m.colossus?.assault;
      if (assault) {
        if (assault.chains.phase==='lost') return {winner:1,reason:'The wheel fell into the Great Divide'};
        // The victory is locked when the wheel seats, even in the last second.
        if (assault.complete) return assault.celebration>=6 ? {winner:0,reason:'Spillway open · The valley is safe'} : null;
        if (m.time >= m.duration || m.tickets[0] <= 0)
          return {winner:1, reason:m.tickets[0] <= 0 ? 'No reserves left' : 'Time expired · The river flooded the valley'};
        return null;
      }
      if(front(m,0)<0)return {winner:0,reason:'Titan Sanctuary secured'};
      if(!duel)return m.time>=m.duration || m.tickets[0]<=0 ? {winner:1,reason:'The line held'} : null;
      if(front(m,1)<0)return {winner:1,reason:'Forward Encampment secured'};
      if(m.time>=m.duration && held(m,0)!==held(m,1))
        return {winner:held(m,0)>held(m,1)?0:1,reason:'More linked sectors held'};
      return standardVerdict(m);
    },
    status(m,t){
      const o=m.objectives[ironTarget(m,t)];
      if(!o)return 'All sectors secured';
      if (m.colossus?.assault) return m.colossus.assault.status(o);
      const order=!duel&&t===1?'Defend':m.mode.canCapture(m,o,t)?'Secure':'Escort';
      return order+' '+o.def.id+' · '+o.def.name;
    },
    summary:m=>duel?'Sectors held · '+held(m,0)+' – '+held(m,1):'Sectors secured · '+held(m,0)+' / '+m.chain.length,
  };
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

// ---------------------------------------------------------------- random advance and secure
/** A small seeded generator, so a route can be replayed from its number. */
export function seeded(seed: number) { let a = seed >>> 0 || 1; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
/**
 * The route for a seed: the map's objectives from west to east, each middle one kept or dropped by the seed, at least
 * three in all. The ends belong to each side; everything between starts neutral and unseen.
 */
export function raasRoute(seed: number): number[] {
  const c = chainOrder(), r = seeded(seed);
  if (c.length <= 3) return c;
  let route = c.filter((_, k) => k === 0 || k === c.length - 1 || r() < 0.7);
  while (route.length < 3) { const miss = c.filter((i) => !route.includes(i)); const add = miss[Math.floor(r() * miss.length)]; route = c.filter((i) => route.includes(i) || i === add); }
  return route;
}
/** Remember what each side has seen: what it holds, the objective it attacks and the one it defends. */
function reveal(m: Match) {
  for (const t of [0, 1]) {
    const seen = m.revealed[t];
    for (const o of m.objectives) if (o.owner === t) seen.add(o.idx);
    const f = front(m, t); if (f >= 0) seen.add(f);
  }
}

// ---------------------------------------------------------------- territory
/** Regions per side and their size: 100 m squares, so 6 x 6 on a 600 m battlefield and 12 x 12 on a 1200 m one. Set at setup. */
export let TERR_N = 6;
export let TERR_CELL = 600 / TERR_N;
export function territoryGrid() { TERR_N = Math.max(4, Math.round((MAP_HALF * 2) / 100)); TERR_CELL = (MAP_HALF * 2) / TERR_N; }
export interface TerritoryState { own: Int8Array; prog: Float32Array; linked: Uint8Array; t: number; }
export const cellOf = (x: number, z: number) => { const i = Math.max(0, Math.min(TERR_N - 1, Math.floor((x + MAP_HALF) / TERR_CELL))), j = Math.max(0, Math.min(TERR_N - 1, Math.floor((z + MAP_HALF) / TERR_CELL))); return j * TERR_N + i; };
export const cellCentre = (c: number): [number, number] => [-MAP_HALF + ((c % TERR_N) + 0.5) * TERR_CELL, -MAP_HALF + (Math.floor(c / TERR_N) + 0.5) * TERR_CELL];
const neighbours = (c: number) => { const i = c % TERR_N, j = Math.floor(c / TERR_N), out: number[] = []; if (i > 0) out.push(c - 1); if (i < TERR_N - 1) out.push(c + 1); if (j > 0) out.push(c - TERR_N); if (j < TERR_N - 1) out.push(c + TERR_N); return out; };
/** Which cells of a team are joined to its headquarters through its own ground. */
function linkTerritory(m: Match) {
  const T = m.territory!;
  T.linked.fill(0);
  for (const t of [0, 1]) {
    const start = cellOf(HQ[t].x, HQ[t].z), bit = 1 << t, q = [start];
    if (T.own[start] !== t) continue;
    T.linked[start] |= bit;
    while (q.length) { const c = q.pop()!; for (const n of neighbours(c)) if (T.own[n] === t && !(T.linked[n] & bit)) { T.linked[n] |= bit; q.push(n); } }
  }
}
/** Can this team start taking the cell? It has to border ground the team holds and that is joined to its headquarters. */
export function canTake(m: Match, c: number, team: number) {
  const T = m.territory!;
  if (T.own[c] === team) return false;
  return neighbours(c).some((n) => T.own[n] === team && T.linked[n] & (1 << team));
}
export const cellsHeld = (m: Match, team: number) => { let n = 0; const o = m.territory!.own; for (let i = 0; i < o.length; i++) if (o[i] === team) n++; return n; };

// ---------------------------------------------------------------- survival
export interface SurvivalState { footlessSince?:number; wave: number; waves: number; pending: Set<Soldier>; breakT: number; left: number; }

export const RULES: Record<GameMode, ModeRules> = {
  mechclash: {
    ...base,
    objectives:()=>[],
    setup(m) {
      m.ticketsStart = MECH_WRECKS;
      m.tickets.fill(MECH_WRECKS);
      // Score the wreck immediately, even if the last pilot never respawns.
      m.ev.on('vehicleDestroyed',(v:Vehicle)=>{
        if (v.mech && !m.over) m.tickets[v.team]=Math.max(0,m.tickets[v.team]-1);
      });
    },
    spawnCost:()=>0,
    tick:()=>{},
    focus:()=>OBJ_DEFS[MAP.koth],
    verdict(m) {
      const result=standardVerdict(m);
      if (result && m.tickets.includes(0)) result.reason='Mech reserve exhausted';
      return result;
    },
    status:(m,t)=>`Enemy wrecks · ${MECH_WRECKS-m.tickets[1-t]} / ${MECH_WRECKS}`,
    summary:m=>`Mechs destroyed · ${MECH_WRECKS-m.tickets[1]} – ${MECH_WRECKS-m.tickets[0]}`,
  },
  mechcontrol: {
    ...base,
    objectives:()=>all(()=>-1),
    setup(m) {
      m.ticketsStart = MECH_POWER;
      m.tickets.fill(MECH_POWER);
    },
    spawnCost:()=>0,
    tick(m,dt) {
      for (const side of [0,1]) {
        const relays=held(m,side);
        if (relays>=2) m.tickets[1-side]=Math.max(0,m.tickets[1-side]-dt*(relays-1));
      }
    },
    verdict(m) {
      const result=standardVerdict(m);
      if (result && m.tickets.includes(0)) result.reason='Relay power depleted';
      return result;
    },
    status:(m,t)=>`Relays · ${held(m,t)} / 3 · ${held(m,t)===3?'Double drain':held(m,t)===2?'Draining enemy power':'Hold two to drain power'}`,
    summary:m=>`Relay power · ${Math.ceil(m.tickets[0])} – ${Math.ceil(m.tickets[1])}`,
  },
  breakthrough:ironRules(false),
  duel:ironRules(true),
  skyfall: {
    ...base,
    objectives:()=>[{defIdx:Math.min(MAP.koth,OBJ_DEFS.length-1),owner:-1}],
    tick:(m,dt)=>{if(m.battle.respawn) majorityDrain(m,dt,0.7);},
    status:(m,t)=> (m.objectives[0].owner===t?'Hold ':'Secure ')+m.objectives[0].def.name+' · Skyfall',
    summary:m=>'Landing zone · '+m.objectives[0].def.name,
  },
  skirmish: {
    ...base,
    objectives:()=>[{defIdx:Math.min(MAP.koth,OBJ_DEFS.length-1),owner:-1}],
    setup:m=>{m.duration=Math.min(m.duration,300);},
    tick:(m,dt)=>{if(m.battle.respawn) majorityDrain(m,dt,0.65);},
    status:(m,t)=>m.objectives[0]?.owner===t?'Hold the clearing · fast reinforcements':'Take the clearing · infantry only',
    summary:m=>'Clearing · '+(m.objectives[0]?.def.name??'No site'),
  },
  caches: {
    ...base,
    objectives:m=>{
      const roll=seeded(m.seed), order=chainOrder();
      for(let i=order.length-1;i>0;i--){
        const j=Math.floor(roll()*(i+1));
        [order[i],order[j]]=[order[j],order[i]];
      }
      return order.slice(0,3).map(defIdx=>({defIdx,owner:-1}));
    },
    setup:m=>{for(const o of m.objectives) o.search=[0,0];},
    known:(m,o,t)=>m.revealed[t].has(o.idx),
    tick:(m,dt)=>{
      for(const o of m.objectives) for(const t of [0,1]){
        if(m.revealed[t].has(o.idx)) continue;
        let speed=0;
        for(const s of m.teams[t]){
          if(s.state!=='alive' || s.vehicle) continue;
          const scout=s.cls==='scout';
          const dx=s.pos.x-o.def.x,dz=s.pos.z-o.def.z;
          if(dx*dx+dz*dz<(o.def.r+(scout?40:12))**2) speed=Math.max(speed,scout?2:1);
        }
        const progress=o.search!;
        progress[t]=Math.min(1,progress[t]+dt*speed/5);
        if(progress[t]>=1 || o.owner>=0){
          m.revealed[t].add(o.idx);
          if(t===m.player.team) m.notice('Supplies found · '+o.def.name,true);
        }
      }
      if(m.battle.respawn) majorityDrain(m,dt,0.4);
    },
    status:(m,t)=>{
      const count=m.revealed[t].size;
      let nearest=Infinity,site:Objective|undefined;
      for(const o of m.objectives) if(!m.known(o,t)){
        const d=Math.hypot(m.player.pos.x-o.def.x,m.player.pos.z-o.def.z);
        if(d<nearest){nearest=d;site=o;}
      }
      return site ? 'Search '+m.gridRef(site.def.x,site.def.z)+' · '+Math.floor(site.search![t]*100)+'% · '+count+'/'+m.objectives.length+' found' :
        'Secure the supplies · '+held(m,t)+'/'+m.objectives.length+' held';
    },
    summary:m=>'Supplies held · '+held(m,0)+' – '+held(m,1)+' · seed '+m.seed,
  },
  crowns: {
    ...base,
    objectives:()=>chainOrder().slice(-3).map(defIdx=>({defIdx,owner:1})),
    setup:m=>{
      for(const o of m.objectives) m.placeCrown(o);
      m.ev.on('capture',({obj,team}:{obj:Objective;team:number})=>{
        if(team!==0) return;
        m.breakCrown(obj);
        const next=front(m,0);
        if(next>=0) for(const cmd of m.commanders) for(let i=0;i<cmd.plan.length;i++){
          if(!cmd.orders[i] && cmd.auto) m.ai.retask(cmd.team,i,next,false);
        }
      });
    },
    tick:()=>{},
    canCapture:(m,o)=>front(m,0)===o.idx,
    verdict:m=>front(m,0)<0?{winner:0,reason:'All crown beacons shattered'}:
      m.tickets[0]<=0 || m.time>=m.duration?{winner:1,reason:'Crown line held'}:
      m.tickets[1]<=0?{winner:0,reason:'Defenders exhausted'}:null,
    status:(m,t)=>{
      const active=m.objectives[front(m,0)];
      return active?(t?'Protect ':'Hold to shatter ')+active.def.name+' · '+Math.ceil((1+active.control)*50)+'% intact':'Beacons cleared';
    },
    summary:m=>'Crown beacons shattered · '+held(m,0)+'/'+m.objectives.length,
  },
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

  /** Advance and Secure on a route drawn from a seed, with the objectives revealed as the front reaches them. */
  raas: {
    ...base,
    objectives: (m) => { const r = raasRoute(m.seed); return r.map((d, k) => ({ defIdx: d, owner: k === 0 ? 0 : k === r.length - 1 ? 1 : -1 })); },
    setup: (m) => { m.chain = m.objectives.map((o) => o.idx); reveal(m); },
    canCapture: (m, o, team) => o.idx === front(m, team),
    tick: (m, dt) => { majorityDrain(m, dt); reveal(m); },
    known: (m, o, team) => m.revealed[team].has(o.idx),
    status: (m, team) => { const f = m.objectives[front(m, team)], d = m.objectives[front(m, 1 - team)]; return `Attack ${f ? f.def.id : '—'} · Defend ${d && d.owner === team ? d.def.id : '—'} · ${m.objectives.length - m.revealed[team].size} unseen`; },
    summary: (m) => `Route ${m.seed}: ${m.objectives.map((o) => o.def.id).join(' → ')}`,
  },

  /** Ground is held in 100 m regions; only regions joined to your headquarters count, and you can only take land beside your own. */
  territory: {
    ...base,
    objectives: () => [],
    setup: (m) => {
      territoryGrid();
      const n = TERR_N * TERR_N, T: TerritoryState = { own: new Int8Array(n).fill(-1), prog: new Float32Array(n), linked: new Uint8Array(n), t: 0 };
      m.territory = T;
      // each side starts with the column of regions around its headquarters
      for (const t of [0, 1]) { const i = cellOf(HQ[t].x, HQ[t].z) % TERR_N; for (let j = 0; j < TERR_N; j++) T.own[j * TERR_N + i] = t; }
      linkTerritory(m);
    },
    tick: (m, dt) => {
      const T = m.territory!;
      T.t -= dt;
      if (T.t > 0) return;
      const step = 0.5 - T.t; T.t = 0.5;
      linkTerritory(m);
      const count = [new Uint8Array(TERR_N * TERR_N), new Uint8Array(TERR_N * TERR_N)];
      for (const s of m.soldiers) if (s.state === 'alive') { const c = cellOf(s.pos.x, s.pos.z); if (count[s.team][c] < 250) count[s.team][c]++; }
      for (let c = 0; c < T.own.length; c++) {
        const a = count[0][c], b = count[1][c], own = T.own[c];
        // progress runs from -1 (team 0) to +1 (team 1); owners sit at their end
        let push = 0;
        if (a > b && (own === 0 || canTake(m, c, 0))) push = -Math.min(3, a - b);
        else if (b > a && (own === 1 || canTake(m, c, 1))) push = Math.min(3, b - a);
        else if (own >= 0 && !(T.linked[c] & (1 << own))) push = own === 0 ? 0.4 : -0.4; // cut off: drifts back to neutral
        else if (!a && !b && own >= 0) push = own === 0 ? -0.5 : 0.5; // left alone: recovers
        T.prog[c] = Math.max(-1, Math.min(1, T.prog[c] + (push * step) / 24));
        const was = own;
        if (T.prog[c] <= -1) T.own[c] = 0; else if (T.prog[c] >= 1) T.own[c] = 1;
        else if (own === 0 && T.prog[c] > 0) T.own[c] = -1; else if (own === 1 && T.prog[c] < 0) T.own[c] = -1;
        if (own >= 0 && !(T.linked[c] & (1 << own)) && Math.abs(T.prog[c]) < 0.05) T.own[c] = -1;
        if (T.own[c] !== was && T.own[c] >= 0) {
          for (const s of m.teams[T.own[c]]) {
            if (s.state==='alive' && cellOf(s.pos.x,s.pos.z)===c) s.regionsTaken++;
          }
          m.ev.emit('territory', { cell: c, team: T.own[c] });
        }
      }
      const d = cellsHeld(m, 0) - cellsHeld(m, 1);
      if (d) m.tickets[d > 0 ? 1 : 0] -= (0.05 + 0.02 * Math.abs(d)) * step;
    },
    verdict: (m) => {
      const total = TERR_N * TERR_N;
      for (const t of [0, 1]) if (cellsHeld(m, t) >= Math.ceil(total * 0.7)) return { winner: t, reason: 'Most of the map taken' };
      const v = standardVerdict(m);
      if (v && m.time >= m.duration && cellsHeld(m, 0) !== cellsHeld(m, 1)) return { winner: cellsHeld(m, 0) > cellsHeld(m, 1) ? 0 : 1, reason: 'More ground held when time ran out' };
      return v;
    },
    status: (m, team) => `Territory ${cellsHeld(m, team)} – ${cellsHeld(m, 1 - team)} of ${TERR_N * TERR_N}`,
    focus: (m, team, s) => {
      const T = m.territory!, hq = HQ[1 - team];
      // defend ground being taken first, then the frontier regions nearest the enemy
      const threatened: number[] = [], front: number[] = [];
      for (let c = 0; c < T.own.length; c++) {
        if (T.own[c] === team && Math.abs(T.prog[c]) < 0.95) threatened.push(c);
        else if (canTake(m, c, team)) front.push(c);
      }
      const byFoe = (a: number, b: number) => { const [ax, az] = cellCentre(a), [bx, bz] = cellCentre(b); return Math.hypot(ax - hq.x, az - hq.z) - Math.hypot(bx - hq.x, bz - hq.z); };
      front.sort(byFoe);
      const pool = threatened.length && (s?.id ?? 0) % 3 === 0 ? threatened : front.slice(0, 3);
      if (!pool.length) return { x: hq.x * 0.6, z: hq.z };
      const [x, z] = cellCentre(pool[(s?.id ?? 0) % pool.length]);
      return { x, z };
    },
    summary: (m) => `Territory held at the end: ${cellsHeld(m, 0)} – ${cellsHeld(m, 1)}`,
  },

  /** West attacks through every objective in turn with limited reinforcements; east only has to hold. */
  siege: {
    ...base,
    objectives: () => all(() => 1),
    canCapture: (m,o,team) => o.idx===front(m,0) && (team===0 || o.owner===-1),
    setup: (m) => {
      m.unlimited[1]=true;
      const gates=m.dyn.sections.filter(q=>q.kind==='gate').sort((a,b)=>
        Math.hypot(a.x-HQ[0].x,a.z-HQ[0].z)-Math.hypot(b.x-HQ[0].x,b.z-HQ[0].z));
      m.ev.on('capture',({team}: {team:number})=>{
        if (team!==0) return;
        const gate=gates[held(m,0)-1];
        if (gate && gate.stage<3) {
          if (!gate.curtain || m.battle.destruction===false) m.raiseGate(gate);
          else if (m.curtains.blocking(gate.x-1,gate.x+1))
            m.radio(0,null,['Force the gate or break the wall at the split gold seal.'],{},true);
        }
        const next=front(m,0);
        if (next<0) return;
        for (const cmd of m.commanders) for (let i=0;i<cmd.plan.length;i++) {
          if (!cmd.plan[i] || cmd.orders[i] || !cmd.auto && cmd.team===m.player.team) continue;
          cmd.plan[i]={obj:next,stance:cmd.team===0?'attack':'defend'};
          m.ai.retask(cmd.team,i,next,false);
        }
      });
    },
    spawnCost: (_m,team)=>team===0 ? 1 : 0,
    tick: ()=>{},
    verdict: m=>front(m,0)<0 ? {winner:0,reason:'The keep was captured'}
      : m.tickets[0]<=0 || m.time>=m.duration ? {winner:1,reason:'The keep held'} : null,
    status: (m,t)=>{
      const o=m.objectives[front(m,0)];
      if (!o) return 'Keep secured';
      const siege=t===0 && m.battle.destruction!==false && m.curtains.blocking(HQ[0].x,o.def.x);
      return (siege?'Breach gate or cracked wall · ':t===0?'Take ':'Defend ')+o.def.name+' · '+held(m,0)+'/'+m.objectives.length;
    },
    summary: m=>'Banners taken '+held(m,0)+' / '+m.objectives.length,
  },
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
      const direction = Math.sign(b.x - a.x);
      // Compact fields need the finish beyond the final block, clear of the HQ.
      // Allow room for navigation to snap a blocked street to a nearby cell.
      const startOffset = 45, desiredLength = 220;
      const finishOffset = Math.max(55, Math.min(70, Math.abs(b.x - a.x) - startOffset - desiredLength));
      const [sx, sz] = m.nav.nearestFree(a.x + direction * startOffset, a.z + 2);
      const [tx, tz] = m.nav.nearestFree(b.x - direction * finishOffset, b.z);
      // NavGrid returns waypoints after the start. Include the first stretch
      // so the truck always meets its escort outside their own headquarters.
      const path = [sx, sz, ...m.nav.findPath(sx, sz, tx, tz, true)];
      let total = 0;
      for (let i = 2; i < path.length; i += 2) total += Math.hypot(path[i] - path[i - 2], path[i + 1] - path[i - 1]);
      const truck = m.vehicles.find((v) => v.type === 'truck' && v.home.team === 0) ?? null;
      if (truck) { truck.convoy = true; truck.mounts.length = 0; truck.cargo = truck.ammoCargo = 0; truck.hp = truck.spec.hp * 3; }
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
        if (s.team === 0 && d < 24) { escorts++; s.objectiveSeconds+=dt; }
        else if (s.team === 1 && d < 15) { blockers++; s.objectiveSeconds+=dt; }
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
      if(MAP.id==='longnight')tickStation(m,dt);
      for (const s of sv.pending) if (s.state !== 'dead') sv.pending.delete(s);
      let alive = 0;
      for (const s of roster) { if (s.state !== 'dead') alive++; else if (!sv.pending.has(s)) s.respawnT = Infinity; }
      sv.left = alive + sv.pending.size;
      if(alive && !sv.pending.size && !roster.some(s=>s.state==='alive'&&!s.vehicle))
        sv.footlessSince??=m.time;
      else sv.footlessSince=undefined;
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
    status: (m) => { const sv = m.survival!; return (MAP.id==='longnight'?stationStatus(m):'') + (sv.wave === 0 ? `First wave in ${Math.ceil(sv.breakT)} s` : sv.left > 0 ? `Wave ${sv.wave}/${sv.waves} · ${sv.left} hostiles left` : sv.wave >= sv.waves ? 'Final wave repelled' : `Wave ${sv.wave} repelled · next in ${Math.max(0, Math.ceil(sv.breakT))} s`); },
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
