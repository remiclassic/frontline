/**
 * Reproducible balance battles: AI against AI on every map, mode and battlegroup asked for, with fixed seeds.
 * Not part of `npm test`. Run with `npm run balance`; narrow it with environment variables:
 *   BAL_MAPS=valley,dust  BAL_MODES=conquest,aas  BAL_BG=combined:armored  BAL_SEEDS=4  BAL_MIN=10  BAL_SIZE=12
 * Results go to docs/balance/latest.json and are summarised in docs/balance/latest.md.
 *
 * The player is one soldier of one side who never deploys. To keep that from favouring a side, every seed is played
 * twice, once with the player on each side, and both runs count. Every battle gets a freshly built battlefield, so a
 * battle's result depends only on its settings and seed, not on the battles run before it.
 */
import { it } from 'vitest';
import { mkdirSync, writeFileSync } from 'node:fs';
import { world, match, seed, cleanup } from '../tests/harness';
import type { GameMode, ClassId } from '../src/config';
import { MAP_IDS } from '../src/world/maps';

const env = (k: string, d: string) => process.env[k] ?? d;
const MAPS = env('BAL_MAPS', MAP_IDS.join(',')).split(',');
const MODES = env('BAL_MODES', 'conquest,aas,raas,territory,frontlines').split(',') as GameMode[];
const BGS = env('BAL_BG', 'combined:combined').split(',').map((p) => p.split(':') as [string, string]);
const SEEDS = +env('BAL_SEEDS', '2'), MINUTES = +env('BAL_MIN', '10'), SIZE = +env('BAL_SIZE', '12'), DT = 0.1;
const FACTIONS = env('BAL_FACTIONS', '').split(',').filter(Boolean).map((p) => p.split(':') as [string, string]);

export interface BalanceRun {
  map: string; mode: GameMode; bg: [string, string]; factions?: [string, string]; seed: number; playerTeam: number;
  winner: number; reason: string; minutes: number; tickets: [number, number];
  captures: number; objectiveShare: number; vehicleUse: number; kills: Record<string, number>; respawns: [number, number];
  outposts: [number, number]; structures: [number, number]; supplyUsed: [number, number]; navFails: number; drags: number; repairs: number;
}

it('balance battles', () => {
  const runs: BalanceRun[] = [];
  const t0 = Date.now();
  for (const map of MAPS) {
    for (const mode of MODES) for (const bg of BGS) for (const fac of FACTIONS.length ? FACTIONS : [undefined]) for (let k = 0; k < SEEDS; k++) for (const team of [0, 1]) {
      const sd = 1000 + k * 17 + MAPS.indexOf(map) * 101;
      // a fresh battlefield for every battle, so a result depends only on its own settings and seed
      const w = world(map, undefined, true);
      seed(sd);
      const m = match(w, { mode, teamSize: SIZE, minutes: MINUTES, tickets: 250, battlegroups: bg, events: false, seed: sd, ...(fac ? { factions: fac } : {}) } as any, { team });
      let captures = 0, drags = 0, near = 0, nearN = 0, vSum = 0, vN = 0, repairs = 0;
      const kills: Record<string, number> = {}, respawns: [number, number] = [0, 0], outposts: [number, number] = [0, 0], structures: [number, number] = [0, 0];
      const supply0 = [0, 0];
      m.ev.on('capture', () => captures++);
      m.ev.on('drag', (e: any) => { if (!e.by.isPlayer) drags++; });
      m.ev.on('kill', (e: any) => { const c: ClassId | 'vehicle' = e.attacker?.vehicle ? 'vehicle' : e.attacker?.cls ?? 'other'; kills[c] = (kills[c] ?? 0) + 1; });
      m.ev.on('spawn', (s: any) => respawns[s.team]++);
      m.ev.on('fobAdd', (f: any) => { outposts[f.team]++; supply0[f.team] += 150; });
      m.ev.on('structAdd', (st: any) => structures[st.team]++);
      m.ev.on('repairSpark', () => repairs++);
      let sample = 0;
      for (let i = 0; i < (MINUTES * 60) / DT && !m.over; i++) {
        m.update(DT);
        if ((sample += DT) >= 2) {
          sample = 0;
          // objective participation: share of living soldiers within 60 m of any objective
          for (const s of m.soldiers) { if (s.state !== 'alive' || s.isPlayer) continue; nearN++; if (m.objectives.some((o) => Math.hypot(o.def.x - s.pos.x, o.def.z - s.pos.z) < o.def.r + 60)) near++; }
          for (const v of m.vehicles) { if (!v.alive || v.type === 'truck') continue; vN++; if (v.seats[0]) vSum++; }
        }
      }
      runs.push({
        map, mode, bg, factions: fac, seed: sd, playerTeam: team, winner: m.over ? m.winner : -1, reason: m.over ? m.endReason : 'Time (not decided)',
        minutes: Math.round((m.time / 60) * 10) / 10, tickets: [Math.round(m.tickets[0]), Math.round(m.tickets[1])],
        captures, objectiveShare: nearN ? Math.round((near / nearN) * 100) / 100 : 0, vehicleUse: vN ? Math.round((vSum / vN) * 100) / 100 : 0,
        kills, respawns, outposts, structures, supplyUsed: [supply0[0], supply0[1]], navFails: (m as any).ai.navFails, drags, repairs,
      });
      cleanup(w, m);
    }
  }
  mkdirSync('docs/balance', { recursive: true });
  writeFileSync('docs/balance/latest.json', JSON.stringify({ when: new Date().toISOString(), seconds: Math.round((Date.now() - t0) / 1000), minutes: MINUTES, size: SIZE, runs }, null, 1));
  writeFileSync('docs/balance/latest.md', summarise(runs));
});

function summarise(runs: BalanceRun[]) {
  const pct = (a: number, b: number) => (b ? Math.round((a / b) * 100) + '%' : '–');
  const avg = (xs: number[]) => (xs.length ? Math.round((xs.reduce((a, b) => a + b, 0) / xs.length) * 10) / 10 : 0);
  const lines = [`# Balance battles (${runs.length} AI-only battles, ${SIZE} v ${SIZE}, ${MINUTES}-minute limit, fixed seeds)`, '',
    'Generated by `npm run balance`. West = team 0, east = team 1. Undecided = the time limit ran out without a verdict.', '',
    '| group | battles | west wins | east wins | undecided | avg minutes | captures | near objectives | vehicles crewed | nav fails / battle |', '|---|---|---|---|---|---|---|---|---|---|'];
  const group = (label: string, rs: BalanceRun[]) => lines.push(`| ${label} | ${rs.length} | ${pct(rs.filter((r) => r.winner === 0).length, rs.length)} | ${pct(rs.filter((r) => r.winner === 1).length, rs.length)} | ${pct(rs.filter((r) => r.winner < 0).length, rs.length)} | ${avg(rs.map((r) => r.minutes))} | ${avg(rs.map((r) => r.captures))} | ${Math.round(avg(rs.map((r) => r.objectiveShare * 100)))}% | ${Math.round(avg(rs.map((r) => r.vehicleUse * 100)))}% | ${avg(rs.map((r) => r.navFails))} |`);
  group('**all**', runs);
  for (const k of [...new Set(runs.map((r) => r.map))]) group('map ' + k, runs.filter((r) => r.map === k));
  for (const k of [...new Set(runs.map((r) => r.mode))]) group('mode ' + k, runs.filter((r) => r.mode === k));
  for (const k of [...new Set(runs.map((r) => r.bg.join(' v ')))]) group('battlegroups ' + k, runs.filter((r) => r.bg.join(' v ') === k));
  for (const k of [...new Set(runs.map((r) => (r.factions ?? []).join(' v ')).filter(Boolean))]) group('factions ' + k, runs.filter((r) => (r.factions ?? []).join(' v ') === k));
  const kills: Record<string, number> = {};
  for (const r of runs) for (const [c, n] of Object.entries(r.kills)) kills[c] = (kills[c] ?? 0) + n;
  const total = Object.values(kills).reduce((a, b) => a + b, 0);
  lines.push('', '## Kills by the attacker\'s class', '', Object.entries(kills).sort((a, b) => b[1] - a[1]).map(([c, n]) => `- ${c}: ${n} (${pct(n, total)})`).join('\n'));
  lines.push('', '## Logistics and support (average per battle)', '',
    `- respawns: west ${avg(runs.map((r) => r.respawns[0]))}, east ${avg(runs.map((r) => r.respawns[1]))}`,
    `- outposts built: west ${avg(runs.map((r) => r.outposts[0]))}, east ${avg(runs.map((r) => r.outposts[1]))}`,
    `- structures built: west ${avg(runs.map((r) => r.structures[0]))}, east ${avg(runs.map((r) => r.structures[1]))}`,
    `- casualties dragged by AI: ${avg(runs.map((r) => r.drags))}; vehicle repair ticks at stations: ${avg(runs.map((r) => r.repairs))}`);
  return lines.join('\n') + '\n';
}
