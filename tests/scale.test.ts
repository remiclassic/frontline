import { describe, test, expect } from 'vitest';
import { world, match, run, seed, sane, cleanup } from './harness';
import { BATTLE_SIZES, ALL_SIZES, scaleFor, scaleVehicles, squadCount, sizeAdvice } from '../src/sim/Scale';
import { TEAM_SIZES } from '../src/config';
import { SUITE_SIZES } from '../src/core/Bench';
import { MAP_IDS } from '../src/world/maps';

describe('battle scale', () => {
  test('the five presets exist, the two largest are experimental', () => {
    expect(BATTLE_SIZES).toEqual([6, 12, 20, 32, 50]);
    expect(BATTLE_SIZES.map((n) => scaleFor(n).experimental)).toEqual([false, false, false, true, true]);
    for (const n of BATTLE_SIZES) expect(TEAM_SIZES).toContain(n);
    expect(TEAM_SIZES).toEqual(ALL_SIZES);
    expect(SUITE_SIZES).toEqual(BATTLE_SIZES);
  });

  test('budgets grow monotonically with size', () => {
    let prev = scaleFor(6);
    for (const n of [12, 20, 32, 50]) {
      const p = scaleFor(n);
      expect(p.ticketMul).toBeGreaterThanOrEqual(prev.ticketMul);
      expect(p.vehicleMul).toBeGreaterThanOrEqual(prev.vehicleMul);
      expect(p.spawnSpread).toBeGreaterThanOrEqual(prev.spawnSpread);
      expect(p.thinkFar).toBeGreaterThanOrEqual(prev.thinkFar);
      expect(p.rigRange).toBeLessThanOrEqual(prev.rigRange);
      prev = p;
    }
    expect(squadCount(50)).toBe(9);
    expect(squadCount(12)).toBe(3);
    expect(squadCount(6)).toBe(2);
  });

  test('small battles keep one vehicle of every kind; large ones add unarmed transports only', () => {
    const pool = [0, 1].flatMap((team) => ['rover', 'truck', 'apc', 'tank', 'heli', 'atv'].map((type, i) => ({ team, type, x: team * 400 - 200, z: i * 12, yaw: 0 })));
    const dup = [...pool, { team: 0, type: 'rover', x: -230, z: 0, yaw: 0 }, { team: 1, type: 'apc', x: 230, z: 0, yaw: 0 }];
    const small = scaleVehicles(dup, scaleFor(6));
    expect(small).toEqual(pool); // duplicates dropped, every kind kept
    expect(scaleVehicles(pool, scaleFor(12))).toEqual(pool);
    const big = scaleVehicles(pool, scaleFor(50));
    expect(big.length).toBe(pool.length + 6);
    const extra = big.slice().filter((v) => !pool.includes(v));
    for (const v of extra) expect(['rover', 'truck', 'atv', 'medic']).toContain(v.type);
    // nothing is parked on top of anything else
    for (const a of big) for (const b of big) if (a !== b) expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeGreaterThan(5);
    // blocked ground is never used
    expect(scaleVehicles(pool, scaleFor(50), () => true).length).toBe(pool.length);
  });

  test('a size is only recommended from benchmark runs that were really on screen', () => {
    const run32 = (visible: boolean, avg: number, low1: number) => ({ teamSize: 32, visible, fps: { avg, low1 } });
    expect(sizeAdvice(32, []).status).toBe('unmeasured');
    expect(sizeAdvice(32, [run32(false, 144, 120)]).status).toBe('unmeasured'); // hidden tab: no real frame rate
    expect(sizeAdvice(32, [run32(true, 0, 0)]).status).toBe('unmeasured');
    expect(sizeAdvice(32, [run32(true, 72, 48)]).status).toBe('recommended');
    expect(sizeAdvice(32, [run32(true, 72, 48), run32(true, 38, 22)]).status).toBe('playable'); // the worst map decides
    expect(sizeAdvice(32, [run32(true, 21, 9)]).status).toBe('too-slow');
    expect(sizeAdvice(50, [run32(true, 90, 70)]).status).toBe('unmeasured'); // other sizes prove nothing
    expect(sizeAdvice(32, []).note).toMatch(/Experimental/);
  });

  test.each(BATTLE_SIZES)('%i v %i: squads, tickets and vehicles follow the plan', (size) => {
    const w = world('valley'); seed(3);
    const m = match(w, { teamSize: size, tickets: 250 });
    const plan = scaleFor(size);
    expect(m.teams[0].length).toBe(size); expect(m.teams[1].length).toBe(size);
    expect(m.tickets[0]).toBe(Math.round(250 * plan.ticketMul));
    for (const team of m.teams) {
      const squads = new Map<number, number>();
      for (const s of team) squads.set(s.squad, (squads.get(s.squad) ?? 0) + 1);
      expect(squads.size).toBe(squadCount(size));
      for (const n of squads.values()) expect(n).toBeLessThanOrEqual(plan.squadSize);
      // every squad of three or more has a medic
      for (const [sq, n] of squads) if (n >= 3) expect(team.some((s) => s.squad === sq && s.cls === 'medic')).toBe(true);
    }
    expect(m.squad.length).toBe(Math.min(size, plan.squadSize));
    expect(m.squad).toContain(m.player);
    cleanup(w, m);
  });

  test.each(MAP_IDS)('50 v 50 on %s runs for a minute and stays sane', (map) => {
    const w = world(map); seed(11);
    const m = match(w, { teamSize: 50, minutes: 30, tickets: 400 });
    for (let t = 0; t < 60; t += 15) { run(m, 15); expect(sane(m)).toBe(''); }
    expect(m.soldiers.filter((s) => s.spawnCount > 0).length).toBeGreaterThan(90);
    cleanup(w, m);
  });

  test('capture speed depends on the advantage relative to battle size', () => {
    const rate = (size: number, n: number) => {
      const w = world('valley'); seed(2);
      const m = match(w, { teamSize: size });
      const o = m.objectives.find((q) => q.owner === -1)!;
      let k = 0;
      for (const s of m.teams[0]) { if (s.isPlayer) continue; if (k++ >= n) break; m.spawn(s, 'hq'); s.pos.x = o.def.x + k * 0.5; s.pos.z = o.def.z; }
      const before = o.control;
      (m as unknown as { updateObjectives(dt: number): void }).updateObjectives(1);
      const d = Math.abs(o.control - before);
      cleanup(w, m);
      return d;
    };
    expect(rate(12, 3)).toBeCloseTo(3 * 0.085, 3);
    expect(rate(50, 3)).toBeLessThan(rate(12, 3) * 0.3);
    expect(rate(50, 13)).toBeCloseTo(3 * 0.085, 3); // capped at the same top speed
  });
});
