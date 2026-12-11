import { describe, test, expect } from 'vitest';
import { world, match, run, seed, sane, cleanup } from './harness';
import { MAP_IDS } from '../src/world/maps';

describe('commanders', () => {
  test('every AI squad gets an objective and squads have leaders', () => {
    const w = world('valley'); seed(31);
    const m = match(w);
    run(m, 30);
    for (const c of m.commanders) {
      expect(c.plan.filter(Boolean).length).toBe(3);
      expect(c.leaders.filter(Boolean).length).toBeGreaterThan(0);
      for (const p of c.plan) expect(m.objectives[p.obj]).toBeTruthy();
    }
    // most soldiers are working on their squad's objective
    const following = m.soldiers.filter((s) => s.ai && s.state === 'alive' && m.commanders[s.team].plan[s.squad]?.obj === s.ai.goal).length;
    expect(following).toBeGreaterThan(m.soldiers.length * 0.5);
    cleanup(w, m);
  });

  test.each(MAP_IDS)('both sides run the full loop without the player on %s: capture, build outposts, use vehicles', (id) => {
    const w = world(id); seed(77);
    const m = match(w, { minutes: 30, tickets: 600 });
    let built = [0, 0], caps = 0, drove = 0;
    m.ev.on('fobAdd', (f: { team: number }) => { built[f.team]++; });
    m.ev.on('capture', () => { caps++; });
    for (let t = 0; t < 600; t += 30) {
      run(m, 30);
      expect(sane(m)).toBe('');
      drove = Math.max(drove, m.vehicles.filter((v) => v.ai).length);
    }
    expect(caps).toBeGreaterThan(1);
    expect(built[0] + built[1]).toBeGreaterThan(0);
    expect(drove).toBeGreaterThan(0);
    expect(m.player.spawnCount).toBe(0);
    cleanup(w, m);
  });
});

describe('battlefield events', () => {
  test('events are offered, time out harmlessly, and rescue completes when the player holds the spot', () => {
    const w = world('valley'); seed(5);
    const m = match(w, { minutes: 30, tickets: 900 });
    expect(m.events).toBeTruthy();
    const seen: string[] = [];
    m.ev.on('battleEvent', (e: { state: string }) => seen.push(e.state));
    run(m, 400);
    expect(seen).toContain('start');
    expect(sane(m)).toBe('');
    // force a rescue and stand on it
    const ev = m.events!;
    ev.active = { kind: 'rescue', title: 'Rescue', desc: '', x: -200, z: 0, r: 9, time: 100, progress: 0, reward: 350, obj: -1, vehicle: -1 };
    const p = m.player;
    m.spawn(p, 'hq');
    const before = p.score;
    for (let i = 0; i < 20 * 10 && ev.active; i++) { p.pos.x = -200; p.pos.z = 0; p.hp = 100; p.state = 'alive'; m.update(0.05); }
    expect(ev.active?.kind === 'rescue').toBe(false);
    expect(p.score).toBeGreaterThanOrEqual(before + 350);
    expect(ev.done).toBeGreaterThan(0);
    cleanup(w, m);
  });
  test('events can be switched off', () => {
    const w = world('valley'); seed(5);
    const m = match(w, { events: false });
    expect(m.events).toBeNull();
    cleanup(w, m);
  });
});
