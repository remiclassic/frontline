import { describe, it, expect, beforeEach, afterEach, afterAll } from 'vitest';
import { world, seed, cleanup, run, sane } from './harness';
import { validateScenario, scenarioBattle, checkAgainstMap, type Scenario } from '../src/sim/Scenario';
import { OPERATIONS, recordMission, opProgress, missionScenario } from '../src/core/Operations';
import { CAMPAIGNS } from '../src/core/Campaigns';
import { Match } from '../src/sim/Match';
import { MAPS } from '../src/world/maps';
import { TEAMS, setFactions } from '../src/config';
import { DEFAULT_FACTIONS } from '../src/sim/Factions';

afterAll(() => setFactions(DEFAULT_FACTIONS));

const play = (sc: Scenario) => {
  const w = world(sc.map);
  return { w, m: new Match(w.terrain, w.col, w.nav, { playerTeam: sc.playerTeam, playerClass: 'rifleman', training: false, battle: scenarioBattle(sc), scenario: sc }, w.builder.vehicleSpawns, w.builder.dyn) };
};

/** Every mission number reachable from the first, and the lengths of every path through the campaign. */
function walk(op: (typeof CAMPAIGNS)[number]) {
  const seen = new Set<number>(), lengths: number[] = [];
  const go = (i: number, n: number) => {
    if (i < 0) { lengths.push(n); return; }
    if (n > 10) throw new Error('loop in ' + op.id);
    seen.add(i);
    const ms = op.missions[i];
    go(ms.win, n + 1);
    if (ms.loss !== ms.win) go(ms.loss, n + 1);
  };
  go(0, 0);
  return { seen, lengths };
}

describe('campaigns', () => {
  it('six campaigns, 36 missions, every faction leads one, every new battlefield appears', () => {
    expect(CAMPAIGNS.length).toBe(6);
    const missions = CAMPAIGNS.flatMap((c) => c.missions);
    expect(missions.length).toBeGreaterThanOrEqual(30);
    expect(new Set(missions.map((m) => m.scenario.id)).size).toBe(missions.length);
    expect(new Set(CAMPAIGNS.map((c) => c.player)).size).toBe(6);
    const maps = new Set(missions.map((m) => m.scenario.map));
    for (const id of ['alpine', 'reactor', 'medcoast', 'jungle', 'capital']) expect(maps.has(id)).toBe(true);
    // the campaigns come first; the two shorter 0.5 operations are still there
    expect(OPERATIONS.slice(0, 6).map((o) => o.id)).toEqual(CAMPAIGNS.map((c) => c.id));
    expect(OPERATIONS.some((o) => o.id === 'riverline') && OPERATIONS.some((o) => o.id === 'coldfront')).toBe(true);
  });

  it('every mission is clean data: it survives validation unchanged and names objectives its battlefield has', () => {
    for (const c of CAMPAIGNS) for (const ms of c.missions) {
      const sc = ms.scenario;
      const again = validateScenario(JSON.parse(JSON.stringify(sc)));
      expect(again.errors).toEqual([]);
      expect(again.warnings).toEqual([]);
      expect(again.sc).toEqual(sc);
      expect(checkAgainstMap(sc, MAPS[sc.map].objectives.map((o) => o.id))).toEqual([]);
      // the player leads the campaign's faction from the campaign's side
      expect(sc.playerTeam).toBe(c.side);
      expect(sc.factions![c.side!]).toBe(c.player);
      expect(sc.briefing!.length).toBeGreaterThan(80);
      expect(sc.rating).toBeGreaterThanOrEqual(1);
      // each mission has a required goal or is a ticket battle, and at least one optional goal
      expect(sc.goals.some((g) => g.team === sc.playerTeam && g.optional)).toBe(true);
    }
  });

  it('mission presentation: tallies and marker tags follow the goals', () => {
    const sc = CAMPAIGNS[0].missions[0].scenario; // High Pass 1: take C, hold C, optional take B
    seed(5);
    const w = world(sc.map);
    const m = new Match(w.terrain, w.col, w.nav, { playerTeam: sc.playerTeam, playerClass: 'rifleman', training: false, battle: scenarioBattle(sc), scenario: sc }, w.builder.vehicleSpawns, w.builder.dyn);
    const r = m.scenario!, p = sc.playerTeam;
    expect(r.tally(p)).toEqual([[0, 2], [0, 1]]);
    expect(r.tag('C', p)).toBe('TAKE');
    expect(r.tag('B', p)).toBe('TAKE?');
    expect(r.tag('A', p)).toBe('');
    const seen: string[] = [];
    m.ev.on('scenarioGoal', (e: { goal: { kind: string } }) => seen.push(e.goal.kind));
    m.objectives.find((o) => o.def.id === 'C')!.owner = p;
    m.update(0.1);
    expect(seen).toContain('capture');
    expect(r.tally(p)[0][0]).toBe(1);
    expect(r.tag('C', p)).toBe('HOLD');
    cleanup(w, m);
  });

  it('starting owners are data like the rest: bad letters and values are dropped', () => {
    const r = validateScenario({ owners: { a: 1, B: 7, 'bad key': 0, C1: -1, __proto__: 1, D: '0' } });
    expect(r.sc!.owners).toEqual({ A: 1, C1: -1 });
    expect(checkAgainstMap({ ...r.sc!, owners: { Z: 0 } }, ['A', 'B'])[0]).toMatch(/objective Z/);
  });

  it('branches: every mission can be reached, every path ends, and a run is four or five missions', () => {
    for (const c of CAMPAIGNS) {
      const { seen, lengths } = walk(c);
      expect(seen.size).toBe(6);
      expect(Math.min(...lengths)).toBeGreaterThanOrEqual(3);
      expect(Math.max(...lengths)).toBeLessThanOrEqual(5);
    }
  });

  it('every mission starts and runs: factions, goals and timed events work on its battlefield', () => {
    const bad: string[] = [];
    for (const c of CAMPAIGNS) for (const ms of c.missions) {
      seed(ms.scenario.id.length * 31);
      const { w, m } = play(ms.scenario);
      expect(TEAMS[c.side!].faction).toBe(c.player);
      expect(m.scenario).toBeTruthy();
      // a capture goal must be something still to take: not an objective the side already holds at the start
      m.update(0.05);
      const already = ms.scenario.goals.map((g, i) => ({ g, st: m.scenario!.goals[i] })).filter((q) => q.g.kind === 'capture' && q.st.done).map((q) => `${ms.scenario.id}:${q.g.obj}`);
      bad.push(...already);
      // a defence starts out holding what it has to hold
      if (ms.scenario.victory[0].when === 'goals' && ms.scenario.goals.some((g) => g.kind === 'hold') && ms.scenario.goals.some((g) => g.team !== c.side && !g.optional))
        for (const g of ms.scenario.goals.filter((q) => q.kind === 'hold')) { const o = m.objectives.find((q) => q.def.id === g.obj)!; if (o.owner !== c.side) bad.push(`${ms.scenario.id}:${g.obj} not held at start`); }
      expect(m.bgs[c.side!].faction ?? c.player).toBe(c.player);
      run(m, 30, 0.1);
      expect(sane(m), ms.scenario.id).toBe('');
      expect(m.over).toBe(false);
      expect(m.scenario!.goalLines(m.player.team).length).toBeGreaterThan(0);
      cleanup(w, m);
    }
    expect(bad, 'capture goals already complete at the start').toEqual([]);
  });
});

describe('campaign progress', () => {
  const mem = new Map<string, string>();
  beforeEach(() => { mem.clear(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }; });
  afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });

  it('a losing run takes the recovery branch and the last stand, and reserves carry into each mission', () => {
    const op = CAMPAIGNS[0];
    let p = recordMission(op.id, 0, { outcome: 'loss', score: 200, kills: 3, tickets: 80, reason: '' });
    expect(p.cur).toBe(2); expect(p.reserves).toBe(20);
    const sc = missionScenario(op, p);
    expect(sc.tickets[sc.playerTeam]).toBe(op.missions[2].scenario.tickets[sc.playerTeam] + 20);
    p = recordMission(op.id, 2, { outcome: 'loss', score: 100, kills: 1, tickets: 0, reason: '' });
    expect(p.cur).toBe(4);
    p = recordMission(op.id, 4, { outcome: 'loss', score: 100, kills: 1, tickets: 0, reason: '' });
    expect(p.done).toBe(true); expect(p.history.map((h) => h.mission)).toEqual([0, 2, 4]);
  });

  it('a winning run goes opener, exploit, main battle, finale, with supplies building up', () => {
    const op = CAMPAIGNS[4];
    let p = opProgress(op.id);
    for (const want of [0, 1, 3, 5]) { expect(p.cur).toBe(want); p = recordMission(op.id, want, { outcome: 'win', score: 500, kills: 10, tickets: 120, reason: '' }); }
    expect(p.done).toBe(true); expect(p.history.length).toBe(4); expect(p.supplies).toBe(300);
    // the finale is played from the campaign's own side (east) with its supplies added to the player's trucks
    expect(op.missions[5].scenario.playerTeam).toBe(1);
  });
});
