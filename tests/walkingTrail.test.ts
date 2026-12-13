import { describe, expect, it, vi } from 'vitest';
import type { Match } from '../src/sim/Match';
import { front } from '../src/sim/Modes';
import { drawTrail, nextLandmark, WalkingTrail } from '../src/ui/Trail';
import { NavGrid } from '../src/world/NavGrid';
import { cleanup, match, pathLength, seed, world } from './harness';

const start = { x: -42, z: 2 };
const stop = { x: 42, z: 2, name: 'Landing' };

describe('walking routes', () => {
  it('rejects the AI steering fallback across solid terrain', () => {
    const nav = new NavGrid();
    nav.blockRect(0, 0, 4, nav.half, 0);
    expect(nav.findPath(-42, 2, 42, 2)).toEqual([42, 2]);
    expect(nav.walkingRoute(-42, 2, 42, 2)).toEqual([]);
    expect(nav.lastPartial).toBe(false);
  });

  it('never publishes a partial route or changes the last AI result', () => {
    const nav = new NavGrid();
    const wall = nav.addDynamic(0, 0, 2, nav.half, 0);
    expect(nav.walkingRoute(-42, 2, 42, 2)).toEqual([]);
    expect(nav.lastPartial).toBe(false);
    nav.findPath(-42, 2, 42, 2);
    expect(nav.lastPartial).toBe(true);
    expect(nav.walkingRoute(-42, 2, 42, 2)).toEqual([]);
    expect(nav.lastPartial).toBe(true);
    nav.removeDynamic(wall);
    expect(nav.walkingRoute(-42, 2, 42, 2).slice(-2)).toEqual([42, 2]);
    expect(nav.lastPartial).toBe(true);
  });

  it('finds the only crossing even when it is at the far edge of the field', () => {
    const nav = new NavGrid();
    const z = -nav.half + 26;
    nav.addDynamic(0, -10, 3, nav.half, 0);
    const route = nav.walkingRoute(-42, z, 42, z);
    expect(route.slice(-2)).toEqual([42, z]);
    expect(Math.max(...route.filter((_, i) => i % 2))).toBeGreaterThanOrEqual(nav.half - 10);
  });
});

function guidedWalk() {
  const m = { nav: new NavGrid(), time: 0, player: { team: 0 } } as Match;
  const trail = new WalkingTrail();
  trail.set(0, stop);
  trail.update(m, start);
  return { m, trail };
}

describe('personal trail', () => {
  it('rechecks a stationary route on closure, loss of all crossings and reopening', () => {
    const { m, trail } = guidedWalk();
    expect(trail.label()).toBe('84 m · Landing');
    const barrier = m.nav.addDynamic(0, 0, 2, 24, 0);
    m.time += 2.1;
    trail.update(m, start);
    expect(trail.distance).toBeGreaterThan(84);
    expect(trail.path.slice(-2)).toEqual([42, 2]);
    const closure = m.nav.addDynamic(0, 0, 2, m.nav.half, 0);
    m.time += 2.1;
    trail.update(m, start);
    expect(trail.target).toEqual(stop);
    expect(trail.path).toEqual([]);
    expect(trail.distance).toBe(0);
    expect(trail.label()).toBe('No clear path');
    m.nav.removeDynamic(closure);
    m.nav.removeDynamic(barrier);
    m.time += 2.1;
    trail.update(m, start);
    expect(trail.label()).toBe('84 m · Landing');
  });

  it('refreshes small moves in preview and clears on arrival even during cooldown', () => {
    const { m, trail } = guidedWalk();
    trail.update(m, { x: -41, z: 2 }, true);
    expect(trail.path[0]).toBe(-41);
    trail.update(m, { x: 35, z: 2 });
    expect(trail.target).toBeUndefined();
    expect(trail.path).toEqual([]);
    expect(trail.distance).toBe(0);
  });

  it('never leaves a zero-metre trail active at a snapped destination', () => {
    const { m, trail } = guidedWalk();
    m.nav.addDynamic(stop.x, stop.z, 10, 10, 0);
    m.time += 2.1;
    trail.update(m, start);
    // A blocked pin can be rejected or resolved to the nearest walkable approach.
    if (trail.path.length) {
      const [x, z] = trail.path.slice(-2);
      trail.update(m, { x, z });
      expect(trail.target).toBeUndefined();
    } else expect(trail.label()).toBe('No clear path');
  });

  it('forgets the previous team’s destination immediately', () => {
    const { m, trail } = guidedWalk();
    m.player.team = 1;
    trail.update(m, start);
    expect(trail.target).toBeUndefined();
    expect(trail.path).toEqual([]);
    expect(trail.distance).toBe(0);
  });

  it('projects the waypoints and destination marker into map coordinates', () => {
    const ctx = {
      save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), stroke: vi.fn(), fill: vi.fn(),
      setLineDash: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), arc: vi.fn(),
    };
    const draw = (path: number[]) => drawTrail(ctx as unknown as CanvasRenderingContext2D, path, x => x + 10, z => 10 - z);
    draw([]);
    expect(ctx.save).not.toHaveBeenCalled();
    draw([-5, 2, 0, 3, 5, 1]);
    expect(ctx.moveTo).toHaveBeenCalledWith(5, 8);
    expect(ctx.lineTo.mock.calls).toEqual([[10, 7], [15, 9]]);
    expect(ctx.arc.mock.calls[0].slice(0, 2)).toEqual([15, 9]);
    expect(ctx.restore).toHaveBeenCalledOnce();
  });
});

describe('landmark suggestions', () => {
  it('only suggests caches revealed to the player’s own side, skipping the current site', () => {
    seed(17);
    const w = world('ironwood');
    const m = match(w, { mode: 'caches', seed: 11 });
    try {
      const [cache, other] = m.objectives;
      m.revealed[1].add(other.idx);
      expect(nextLandmark(m, w.def.hq[0])).toBeUndefined();
      m.revealed[0].add(cache.idx);
      expect(nextLandmark(m, w.def.hq[0])).toBe(cache.def);
      expect(nextLandmark(m, cache.def)).toBeUndefined();
      m.revealed[0].add(other.idx);
      expect(nextLandmark(m, { x: other.def.x + 15, z: other.def.z })).toBe(other.def);
    } finally { cleanup(w, m); }
  });

  it('prefers a legal objective over a closer locked point and falls back to friendly ground', () => {
    seed(18);
    const w = world('ironwood');
    const m = match(w, { mode: 'aas' });
    try {
      const goal = m.objectives[front(m, 0)];
      const locked = m.objectives[front(m, 1)].def;
      expect(nextLandmark(m, { x: locked.x + 15, z: locked.z })).toBe(goal.def);
      expect(nextLandmark(m, goal.def)).toBe(m.objectives.find(o => o.owner === 0)!.def);
    } finally { cleanup(w, m); }
  });

  it.each([0, 1])('guides team %i from headquarters to Twinfang’s active bridge', team => {
    seed(19);
    const w = world('twinfang');
    const m = match(w, { mode: 'frontlines', layer: 'signature' }, { team });
    try {
      const from = w.def.hq[team], goal = nextLandmark(m, from)!;
      expect(goal).toBe(m.objectives.find(o => o.def.id === 'C')!.def);
      const trail = new WalkingTrail();
      trail.set(team, goal);
      trail.update(m, from);
      expect(trail.path.slice(0, 2)).toEqual([from.x, from.z]);
      const [x, z] = trail.path.slice(-2);
      expect(Math.hypot(x - goal.x, z - goal.z)).toBeLessThan(8);
      expect(trail.distance).toBeCloseTo(pathLength(trail.path.slice(2), from.x, from.z));
    } finally { cleanup(w, m); }
  });
});
