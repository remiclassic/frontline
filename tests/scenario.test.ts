import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { world, match, seed, cleanup, run } from './harness';
import { validateScenario, blankScenario, scenarioBattle, checkAgainstMap } from '../src/sim/Scenario';
import { EXAMPLE_SCENARIOS, OPERATIONS, recordMission, opProgress, missionScenario, resetOp, loadScenarios, saveScenarios } from '../src/core/Operations';
import { Match } from '../src/sim/Match';
import { MAPS } from '../src/world/maps';

const playScenario = (w: ReturnType<typeof world>, sc: ReturnType<typeof blankScenario>) => {
  const bc = scenarioBattle(sc);
  return new Match(w.terrain, w.col, w.nav, { playerTeam: sc.playerTeam, playerClass: 'rifleman', training: false, battle: bc, scenario: sc }, w.builder.vehicleSpawns, w.builder.dyn);
};

describe('scenario format', () => {
  it('drops anything unknown, clamps values and never keeps code', () => {
    const r = validateScenario({
      name: '<script>alert(1)</script>Raid', mode: 'nonsense', minutes: 9999, tickets: [-5, 'x'], teamSize: 400, onload: 'alert(1)', __proto__: { evil: 1 },
      squads: [[{ kind: 'infantry', roles: ['leader', 'wizard', 'medic'] }, { kind: 'x', roles: [] }], 'nope'],
      goals: [{ team: 1, kind: 'capture', obj: 'c' }, { kind: 'teleport' }],
      events: [{ at: 30, kind: 'weather', weather: 'acid' }, { at: 5, kind: 'eval', text: 'x' }],
      victory: [{ team: 0, when: 'goals' }],
    });
    expect(r.sc).not.toBeNull();
    const sc = r.sc!;
    expect(sc.name).not.toMatch(/[<>]/);
    expect(sc.mode).toBe('conquest');
    expect(sc.minutes).toBe(60); expect(sc.tickets).toEqual([1, 200]); expect(sc.teamSize).toBe(50);
    expect((sc as unknown as Record<string, unknown>).onload).toBeUndefined();
    expect(sc.squads[0]).toEqual([{ kind: 'infantry', roles: ['leader', 'medic'] }]);
    expect(sc.squads[1]).toEqual([]);
    expect(sc.goals).toEqual([{ team: 1, kind: 'capture', obj: 'C' }]);
    expect(sc.events).toEqual([{ at: 30, kind: 'weather', weather: 'rain' }]);
    expect(r.warnings.length).toBeGreaterThan(2);
    expect(validateScenario('alert(1)').sc).toBeNull();
    expect(validateScenario([1, 2]).sc).toBeNull();
    expect(validateScenario({ format: 'other' }).sc).toBeNull();
    // round trip: a validated scenario validates to itself
    expect(validateScenario(JSON.parse(JSON.stringify(sc))).sc).toEqual(sc);
  });

  it('every example and operation mission is valid and fits its battlefield', () => {
    const all = [...EXAMPLE_SCENARIOS, ...OPERATIONS.flatMap((o) => o.missions.map((m) => m.scenario))];
    for (const sc of all) {
      const r = validateScenario(sc);
      expect(r.errors, sc.id).toEqual([]);
      expect(checkAgainstMap(sc, MAPS[sc.map].objectives.map((o) => o.id)), sc.id).toEqual([]);
    }
    for (const op of OPERATIONS) for (const m of op.missions) { expect(m.win).toBeLessThan(op.missions.length); expect(m.loss).toBeLessThan(op.missions.length); }
  });
});

describe('scenario runner', () => {
  it('uses the listed squads and tickets, holds wave squads back, fires timed events and reinforces on time', () => {
    seed(11); const w = world('valley');
    const sc = validateScenario({ ...blankScenario(), tickets: [90, 120], vehicles: ['truck'],
      squads: [[{ kind: 'infantry', roles: ['leader', 'rifleman', 'medic'] }, { kind: 'logistics', name: 'Haulers', roles: ['leader', 'engineer'] }], [{ kind: 'infantry', roles: ['leader', 'rifleman'] }, { kind: 'infantry', roles: ['leader', 'support', 'rifleman'], wave: 0 }]],
      events: [{ at: 2, kind: 'tickets', team: 0, amount: 25 }, { at: 3, kind: 'weather', weather: 'fog' }],
      waves: [{ at: 5, team: 1, tickets: 30 }] }).sc!;
    const m = playScenario(w, sc);
    expect(m.teams[0].length).toBe(5); expect(m.teams[1].length).toBe(5);
    expect(m.tickets).toEqual([90, 120]);
    expect(m.squads[0][1].name).toBe('Haulers'); expect(m.squads[0][1].kind).toBe('logistics');
    expect(m.vehicles.every((v) => v.type === 'truck')).toBe(true);
    const held = m.teams[1].filter((s) => s.squad === 1);
    expect(held.length).toBe(3);
    run(m, 4);
    expect(held.every((s) => s.state !== 'alive')).toBe(true);
    expect(m.tickets[0]).toBeGreaterThanOrEqual(110);
    expect(m.battle.weather).toBe('fog');
    run(m, 8);
    expect(held.some((s) => s.state === 'alive')).toBe(true);
    expect(m.scenario!.log.some((l) => /Reinforcements/.test(l))).toBe(true);
    cleanup(w, m);
  });

  it('goals complete and decide the battle', () => {
    seed(12); const w = world('valley');
    const sc = validateScenario({ ...blankScenario(), goals: [{ team: 0, kind: 'capture', obj: 'C' }, { team: 0, kind: 'survive', seconds: 10 }], victory: [{ team: 0, when: 'goals' }, { team: 1, when: 'time' }] }).sc!;
    const m = playScenario(w, sc);
    for (const s of m.soldiers) if (s.ai) s.ai.passive = true;
    const c = m.objectives.find((o) => o.def.id === 'C')!;
    c.owner = 0; c.control = -1;
    run(m, 6);
    expect(m.scenario!.goals[0].done).toBe(true);
    expect(m.over).toBe(false);
    expect(m.scenario!.goalLines(0).join()).toMatch(/✓ Capture C/);
    run(m, 6);
    expect(m.over).toBe(true); expect(m.winner).toBe(0); expect(m.endReason).toBe('Mission goals complete');
    cleanup(w, m);
  });

  it('the side that wins on time wins when the clock runs out', () => {
    seed(13); const w = world('valley');
    const sc = validateScenario({ ...blankScenario(), minutes: 2, tickets: [50, 500], victory: [{ team: 0, when: 'time' }, { team: 1, when: 'tickets' }] }).sc!;
    const m = playScenario(w, sc);
    for (const s of m.soldiers) if (s.ai) s.ai.passive = true;
    run(m, 125);
    expect(m.over).toBe(true); expect(m.winner).toBe(0);
    cleanup(w, m);
  });
});

describe('operations', () => {
  const mem = new Map<string, string>();
  beforeEach(() => { mem.clear(); (globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) }; });
  afterEach(() => { delete (globalThis as { localStorage?: unknown }).localStorage; });

  it('outcomes branch the operation and carry reserves forward until it is complete', () => {
    const op = OPERATIONS.find((o) => o.id === 'riverline')!;
    expect(opProgress(op.id)).toMatchObject({ cur: 0, done: false });
    let p = recordMission(op.id, 0, { outcome: 'loss', score: 300, kills: 4, tickets: 40, reason: 'x' });
    expect(p.cur).toBe(op.missions[0].loss); expect(p.reserves).toBe(10); expect(p.supplies).toBe(0);
    // recording the same mission twice changes nothing
    expect(recordMission(op.id, 0, { outcome: 'win', score: 1, kills: 0, tickets: 400, reason: '' }).cur).toBe(p.cur);
    const sc = missionScenario(op, p), base = op.missions[p.cur].scenario;
    expect(sc.tickets[sc.playerTeam]).toBe(base.tickets[base.playerTeam] + 10);
    expect(base.tickets[base.playerTeam]).toBe(sc.tickets[sc.playerTeam] - 10); // the built-in mission is untouched
    p = recordMission(op.id, p.cur, { outcome: 'win', score: 500, kills: 9, tickets: 1000, reason: '' });
    expect(p.reserves).toBe(100); expect(p.supplies).toBe(100);
    p = recordMission(op.id, p.cur, { outcome: 'win', score: 500, kills: 9, tickets: 10, reason: '' });
    expect(p.done).toBe(true); expect(p.history.length).toBe(3);
    resetOp(op.id); expect(opProgress(op.id).history.length).toBe(0);
  });

  it('saved scenarios are validated when loaded', () => {
    saveScenarios([EXAMPLE_SCENARIOS[0]]);
    mem.set('frontline.scenarios', JSON.stringify([EXAMPLE_SCENARIOS[1], 'junk', { format: 'other' }, { name: 'x', onload: 'alert(1)' }]));
    const list = loadScenarios();
    expect(list.length).toBe(2); expect((list[1] as unknown as Record<string, unknown>).onload).toBeUndefined();
  });
});
