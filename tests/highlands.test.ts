import { describe, expect, it } from 'vitest';
import { fieldBattle } from '../src/core/Battlefields';
import { BRIDGE, FORD } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { frostbiteRail } from '../src/world/maps/highlands';
import { validateMap } from '../src/world/Validate';
import { world, match, seed, sane, run, cleanup } from './harness';

describe.each(['ironwood', 'shattered', 'twinfang', 'frostbite'])('%s routes', id => {
  const def = MAPS[id];
  it('loads its featured battle with clear approaches', () => {
    seed(13);
    const w = world(id);
    const validation = validateMap(def, w.terrain, w.nav);
    expect(validation.errors).toEqual([]);
    expect(validation.warnings).toEqual([]);
    const m = match(w, fieldBattle(id));
    try {
      if (id === 'shattered' || id === 'twinfang') {
        expect(m.chain.map(i => m.objectives[i].def.id)).toEqual(['A', 'C', 'E']);
      }
      if (id === 'ironwood') expect(m.objectives).toHaveLength(7);
      run(m, 40);
      expect(sane(m)).toBe('');
      if (id === 'frostbite') {
        expect(m.convoy!.truck).toBeTruthy();
        expect(m.convoy!.dist).toBeGreaterThan(0);
        // Check that the convoy stays on its own road beside the tracks.
        for (let i = 1; i < m.convoy!.path.length; i += 2) {
          expect(m.convoy!.path[i]).toBeLessThan(frostbiteRail[0][1] - 4);
        }
      }
    } finally { cleanup(w, m); }
  });

  if (def.terrain.river) it('places a second road through the shallows away from the breakable bridge', () => {
    const w = world(id);
    expect(w.builder.dyn.sections.some(s => s.kind === 'span')).toBe(true);
    expect(Math.abs(FORD.z - BRIDGE.z)).toBeGreaterThan(100);
    expect(w.terrain.heightAt(FORD.x, FORD.z)).toBeGreaterThan(-0.5);
    for (let dx = -17; dx <= 17; dx++) expect(w.nav.vehicleBlocked(FORD.x + dx, FORD.z), String(dx)).toBe(false);
  });

  if (id === 'frostbite') it('keeps the railway clear through to both platforms and freezes the lake', () => {
    const w = world(id);
    expect(w.terrain.heightAt(-4, 145)).toBeCloseTo(0.14, 2);
    for (const [x, z, dx, dz] of frostbiteRail) {
      const length = Math.hypot(dx, dz);
      for (let i = -4; i <= length + 4; i++) {
        const point = { x: x + dx * i / length, z: z + dz * i / length };
        const height = w.terrain.heightAt(point.x, point.z);
        expect(w.col.resolveCircle({ ...point }, 1.6, height, 3.7, 0.2), JSON.stringify(point)).toBe(false);
      }
    }
  });

  if (id === 'frostbite') it.each([0, 1])('delivers a full shipment from team %i', team => {
    seed(18);
    const w = world(id);
    const m = match(w, fieldBattle(id), { team });
    try {
      const train = m.vehicles.find(v => v.team === team && v.railLength)!;
      m.spawn(m.player, 'hq');
      expect(m.enterVehicle(m.player, train)).toBe(true);
      train.throttle = 1;
      run(m, 22);
      const [x, z, dx, dz] = frostbiteRail[team];
      expect(train.delivered).toBe(true);
      expect(train.pos.x).toBeCloseTo(x + dx);
      expect(train.pos.z).toBeCloseTo(z + dz);
    } finally { cleanup(w, m); }
  });

  if (id === 'shattered') it('gives each team an offshore launch and keeps both lights above water', () => {
    const w = world(id);
    for (const team of [0, 1]) {
      const spawns = w.builder.vehicleSpawns.filter(s => s.team === team);
      expect(spawns.some(s => s.type === 'heli')).toBe(true);
      const boat = spawns.find(s => s.type === 'boat')!;
      expect(w.terrain.heightAt(boat.x, boat.z)).toBeLessThan(-1.1);
      for (let z = boat.z; z < 290; z += 2) expect(w.terrain.heightAt(boat.x, z)).toBeLessThan(-0.8);
    }
    for (const p of def.props.filter(p => p.k === 'lighthouse')) {
      expect(w.terrain.heightAt(p.x, p.z), JSON.stringify(p)).toBeGreaterThan(0.6);
    }
  });
});
