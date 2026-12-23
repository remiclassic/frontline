import { describe, test, expect } from 'vitest';
import { world, match, run, seed, sane, cleanup } from './harness';
import { AIState } from '../src/sim/AI';
import { MAP_IDS } from '../src/world/maps';
import type { VehicleAI } from '../src/sim/Vehicle';

const vai = (goal: number, path: number[] = []): VehicleAI => ({ wait: 0, goal, dx: 1e9, dz: 1e9, path, pi: 0, repathT: 0, stuckT: 0, sx: 0, sz: 0, backT: 0, backDir: 1, fails: 0, scanT: 0, target: null, aimT: 0, burst: 4, pauseT: 0, holdT: 0 });

describe('AI: ladders, boats and helicopter lifts', () => {
  test('a soldier climbs a ladder, keeps watch from the top and comes back down', () => {
    const id = MAP_IDS.find((k) => world(k).builder.dyn.ladders.length > 0)!;
    expect(id, 'a map with ladders').toBeTruthy();
    const w = world(id); seed(3);
    const m = match(w, { teamSize: 4 });
    const L = w.builder.dyn.ladders[0];
    const s = m.teams[0].find((q) => !q.isPlayer)!;
    if (s.state !== 'alive') m.spawn(s, 'hq');
    const b = s.ai!;
    s.pos.set(L.x, L.y0, L.z);
    b.state = AIState.Defend; b.lad = L; b.ladPhase = 1;
    const act = (m.ai as unknown as { act(s: unknown, b: unknown, dt: number): void }).act.bind(m.ai);
    for (let i = 0; i < 80 && b.ladPhase === 1; i++) { act(s, b, 0.05); expect(s.climbing).toBe(b.ladPhase === 1); }
    expect(b.ladPhase).toBe(2);
    expect(s.pos.y).toBeGreaterThan(L.y1 - 0.1);
    // stays on the platform while on watch
    b.state = AIState.Defend; b.target = null;
    for (let i = 0; i < 60; i++) act(s, b, 0.05);
    expect(s.pos.y).toBeGreaterThan(L.y1 - 0.3);
    expect(Math.hypot(s.pos.x - L.x, s.pos.z - L.z)).toBeLessThan(2);
    // new orders: down the ladder and off
    b.ladUntil = -1;
    for (let i = 0; i < 100 && b.lad; i++) act(s, b, 0.05);
    expect(b.lad).toBe(null);
    expect(s.climbing).toBe(false);
    expect(s.pos.y).toBeLessThan(L.y0 + 0.6);
    cleanup(w, m);
  });

  test('a boat crew finds a water route, sails it and lands near the objective', () => {
    const id = MAP_IDS.find((k) => world(k).def.vehicles.includes('boat'))!;
    const w = world(id); seed(5);
    const m = match(w, { teamSize: 6 });
    let done = 0;
    for (const v of m.vehicles.filter((q) => q.type === 'boat')) {
      // the objective with the best landing among those worth sailing to
      let best: number[] | null = null, goal = -1, bd = 1e9;
      m.objectives.forEach((o, i) => {
        const p = m.ai.waterPath(v.pos.x, v.pos.z, o.def.x, o.def.z);
        if (!p || p.length < 8) return;
        const d = Math.hypot(p[p.length - 2] - o.def.x, p[p.length - 1] - o.def.z);
        if (d < bd && Math.hypot(o.def.x - v.pos.x, o.def.z - v.pos.z) > 120) { bd = d; best = p; goal = i; }
      });
      if (!best) continue;
      const path = best as number[];
      // every waypoint floats
      for (let i = 0; i < path.length; i += 2) expect(w.terrain.heightAt(path[i], path[i + 1])).toBeLessThan(-0.5);
      const crew = m.teams[v.home.team].filter((q) => !q.isPlayer).slice(0, 2);
      for (const s of crew) { if (s.state !== 'alive') m.spawn(s, 'hq'); if (s.vehicle) m.exitVehicle(s); expect(m.enterVehicle(s, v)).toBe(true); }
      v.ai = vai(goal, path);
      const x0 = v.pos.x, z0 = v.pos.z, ex = path[path.length - 2], ez = path[path.length - 1];
      for (let t = 0; t < 150 && v.occupied; t += 1) { run(m, 1); expect(sane(m)).toBe(''); }
      expect(v.occupied, 'crew got out').toBe(false);
      expect(Math.hypot(v.pos.x - x0, v.pos.z - z0)).toBeGreaterThan(40);
      expect(Math.hypot(v.pos.x - ex, v.pos.z - ez), 'boat reached the landing').toBeLessThan(30);
      done++;
      break;
    }
    expect(done).toBe(1);
    cleanup(w, m);
  });

  test('a helicopter pilot delivers passengers, then flies home for the next group', () => {
    const w = world('valley'); seed(9);
    const m = match(w, { teamSize: 6 });
    const v = m.vehicles.find((q) => q.type === 'heli' && q.home.team === 1)!;
    const crew = m.teams[1].filter((q) => !q.isPlayer).slice(0, 3);
    for (const s of crew) { if (s.state !== 'alive') m.spawn(s, 'hq'); if (s.vehicle) m.exitVehicle(s); expect(m.enterVehicle(s, v)).toBe(true); }
    let goal = 0, gd = 0;
    m.objectives.forEach((o, i) => { const d = Math.hypot(o.def.x - v.pos.x, o.def.z - v.pos.z); if (d > gd) { gd = d; goal = i; } });
    v.ai = vai(goal);
    let delivered = false, home = false, maxAlt = 0;
    for (let t = 0; t < 240 && !home; t++) {
      run(m, 1); expect(sane(m)).toBe('');
      maxAlt = Math.max(maxAlt, v.alt);
      if (!v.alive) break;
      if (!delivered && v.ai?.ret) { delivered = true; expect(v.seats.filter(Boolean).length).toBe(1); expect(Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z)).toBeGreaterThan(100); }
      if (delivered && v.ai && !v.ai.ret) home = true;
    }
    if (v.alive) {
      expect(maxAlt).toBeGreaterThan(15);
      expect(delivered, 'passengers set down').toBe(true);
      expect(home, 'pilot returned to the pad').toBe(true);
      expect(Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z)).toBeLessThan(16);
      expect(v.alt).toBeLessThan(1);
    }
    cleanup(w, m);
  });

  test('a driver steers round a vehicle parked on its route', () => {
    const w = world('valley'); seed(4);
    const m = match(w, { teamSize: 4 });
    const v = m.vehicles.find((q) => q.type === 'rover' && q.home.team === 0)!;
    const block = m.vehicles.find((q) => q.type === 'truck' && q.home.team === 0)!;
    const s = m.teams[0].find((q) => !q.isPlayer)!;
    if (s.state !== 'alive') m.spawn(s, 'hq');
    if (s.vehicle) m.exitVehicle(s);
    expect(m.enterVehicle(s, v)).toBe(true);
    let goal = 0, gd = 0;
    m.objectives.forEach((o, i) => { const d = Math.hypot(o.def.x - v.pos.x, o.def.z - v.pos.z); if (d > gd) { gd = d; goal = i; } });
    v.ai = vai(goal);
    run(m, 3);
    // drop the truck 12 m in front of the moving rover
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    block.pos.x = v.pos.x + fx * 12; block.pos.z = v.pos.z + fz * 12; block.pos.y = m.groundAt(block.pos.x, block.pos.z, v.pos.y + 1);
    const bx = block.pos.x, bz = block.pos.z, x0 = v.pos.x, z0 = v.pos.z;
    let far = 0;
    for (let t = 0; t < 40 && v.occupied; t++) { run(m, 0.5); far = Math.max(far, Math.hypot(v.pos.x - x0, v.pos.z - z0)); }
    expect(far, 'got past the obstacle').toBeGreaterThan(25);
    expect(Math.hypot(block.pos.x - bx, block.pos.z - bz)).toBeLessThan(6);
    cleanup(w, m);
  });
});

describe('pacing', () => {
  test('a default conquest match lasts most of its clock and neither side dominates the fighting', () => {
    const w = world('valley'); seed(21);
    const m = match(w);
    run(m, 480);
    expect(m.over, 'still being fought after eight minutes').toBe(false);
    const k = [0, 1].map((tm) => m.teams[tm].reduce((a, s) => a + s.kills, 0));
    expect(k[0] + k[1]).toBeGreaterThan(60);
    expect(k[0] / k[1]).toBeGreaterThan(0.6);
    expect(k[0] / k[1]).toBeLessThan(1.65);
    // every class contributes
    for (const c of ['rifleman', 'medic', 'support', 'engineer']) expect(m.soldiers.filter((s) => s.ai && s.cls === c).reduce((a, s) => a + s.score, 0), c).toBeGreaterThan(0);
    cleanup(w, m);
  });
});
