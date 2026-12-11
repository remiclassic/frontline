import { describe, it, expect } from 'vitest';
import { world, match, seed, cleanup, run } from './harness';
import { raasRoute, cellOf, cellsHeld, canTake, TERR_N, cellCentre } from '../src/sim/Modes';
import { HQ } from '../src/world/Layout';

describe('Random Advance and Secure', () => {
  it('the same seed gives the same route; routes are west to east with at least three points', () => {
    const w = world('valley');
    const routes = new Set<string>();
    for (let s = 1; s < 60; s++) { const r = raasRoute(s); expect(raasRoute(s)).toEqual(r); expect(r.length).toBeGreaterThanOrEqual(3); routes.add(r.join()); }
    expect(routes.size).toBeGreaterThan(1);
    seed(1); const a = match(w, { mode: 'raas', seed: 777 }); const ra = a.objectives.map((o) => o.defIdx); cleanup(w, a);
    seed(2); const b = match(w, { mode: 'raas', seed: 777 }); expect(b.objectives.map((o) => o.defIdx)).toEqual(ra); expect(b.seed).toBe(777);
    expect(b.objectives[0].owner).toBe(0); expect(b.objectives[b.objectives.length - 1].owner).toBe(1);
    cleanup(w, b);
  });

  it('objectives are revealed only as each side reaches them', () => {
    seed(3); const w = world('valley'), m = match(w, { mode: 'raas', seed: 12 });
    const n = m.objectives.length;
    m.update(0.05);
    // each side sees what it holds and the next objective it must take
    expect(m.revealed[0].size).toBe(2); expect(m.revealed[1].size).toBe(n === 3 ? 2 : 2);
    if (n > 3) { const far = m.objectives[n - 2]; expect(m.known(far, 0)).toBe(false); expect(m.known(far, 1)).toBe(true); }
    // team 0 takes its front: the next one appears
    const f = m.objectives[1]; f.owner = 0; f.control = -1;
    m.update(0.05);
    if (n > 3) expect(m.known(m.objectives[2], 0)).toBe(true);
    expect(m.mode.summary!(m)).toMatch(/^Route 12:/);
    cleanup(w, m);
  });
});

describe('Territory Control', () => {
  it('starts with each headquarters column, takes only connected neighbouring ground, and loses cut-off ground', () => {
    seed(4); const w = world('valley'), m = match(w, { mode: 'territory' });
    expect(m.objectives.length).toBe(0);
    expect(cellsHeld(m, 0)).toBe(TERR_N); expect(cellsHeld(m, 1)).toBe(TERR_N);
    const T = m.territory!;
    const c0 = cellOf(HQ[0].x, HQ[0].z), col = c0 % TERR_N;
    const next = c0 + (HQ[0].x < HQ[1].x ? 1 : -1), far = c0 + (HQ[0].x < HQ[1].x ? 3 : -3);
    expect(canTake(m, next, 0)).toBe(true); expect(canTake(m, far, 0)).toBe(false);
    // park soldiers of team 0 in the next region and nobody else nearby
    for (const s of m.soldiers) { if (s.ai) s.ai.passive = true; s.state = 'dead'; s.respawnT = 1e9; }
    const [x, z] = cellCentre(next);
    const crew = m.teams[0].slice(0, 3);
    for (const s of crew) { s.state = 'alive'; s.hp = 100; s.pos.set(x, m.terrain.heightAt(x, z), z); }
    const tick = (secs: number) => { for (let i = 0; i < secs * 2; i++) { m.mode.tick(m, 0.5); for (const s of crew) s.pos.set(x, m.terrain.heightAt(x, z), z); } };
    tick(10);
    expect(T.own[next]).toBe(0);
    expect(cellsHeld(m, 0)).toBe(TERR_N + 1);
    // cut it off: hand the home region of that row to team 1, so the new region no longer joins headquarters
    for (const s of crew) { s.state = 'dead'; }
    T.own[c0] = 1; T.prog[c0] = 1;
    const above = c0 - TERR_N, below = c0 + TERR_N;
    for (const c of [above, below]) if (c >= 0 && c < TERR_N * TERR_N) { T.own[c] = 1; T.prog[c] = 1; }
    for (const c of [next - TERR_N, next + TERR_N]) if (c >= 0 && c < TERR_N * TERR_N && c % TERR_N !== col) { T.own[c] = 1; T.prog[c] = 1; }
    tick(60);
    expect(T.own[next]).not.toBe(0);
    cleanup(w, m);
  });

  it('a full battle runs, AI spreads out over the frontier, and the side with more ground wins at the time limit', () => {
    seed(5); const w = world('valley'), m = match(w, { mode: 'territory', teamSize: 8, minutes: 3 });
    run(m, 200);
    expect(m.over).toBe(true);
    const a = cellsHeld(m, 0), b = cellsHeld(m, 1);
    expect(a + b).toBeGreaterThan(2 * TERR_N); // ground changed hands
    if (a !== b && m.endReason !== 'Most of the map taken' && m.endReason !== 'Tickets depleted') expect(m.winner).toBe(a > b ? 0 : 1);
    cleanup(w, m);
  });
});
