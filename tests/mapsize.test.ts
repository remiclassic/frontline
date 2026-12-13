import { describe, it, expect } from 'vitest';
import { world, match, run, seed, cleanup, sane } from './harness';
import { MAPS } from '../src/world/maps';
import { MAP_HALF, WORLD_HALF, MAP_SIZES, mapSize, HQ } from '../src/world/Layout';
import { resizeMap, normalizeMap } from '../src/world/MapStore';
import { TERR_N, territoryGrid, cellOf } from '../src/sim/Modes';
import type { MapDef } from '../src/world/MapDef';

const sized = (id: string, size: number): MapDef => { const d = structuredClone(MAPS[id]); d.id = `${id}-${size}`; resizeMap(d, size); return d; };

describe('battlefield sizes', () => {
  it('every supported size snaps, and maps from before 0.6 are 600 m', () => {
    expect(MAP_SIZES).toEqual([400, 600, 800, 1000, 1200, 2000]);
    expect(mapSize(MAPS.valley)).toBe(600);
    expect(mapSize({ size: 1190 })).toBe(1200); expect(mapSize({ size: 50 })).toBe(400);
    // an old saved battlefield without a size still loads as 600 m
    const old = normalizeMap(JSON.parse(JSON.stringify(MAPS.dust)))!;
    expect(old.size).toBeUndefined(); expect(mapSize(old)).toBe(600);
    // a sized one keeps its size, and coordinates are allowed out to its own edge
    const big = normalizeMap(JSON.parse(JSON.stringify(sized('dust', 1200))))!;
    expect(big.size).toBe(1200); expect(Math.abs(big.hq[0].x)).toBeGreaterThan(500);
  });

  it('resizing scales the layout and keeps its shape', () => {
    const d = sized('valley', 1200), k = 2;
    expect(d.hq[0].x).toBeCloseTo(MAPS.valley.hq[0].x * k);
    expect(d.objectives[2].z).toBeCloseTo(MAPS.valley.objectives[2].z * k);
    expect(d.roads[0][3][0]).toBeCloseTo(MAPS.valley.roads[0][3][0] * k);
    expect(d.objectives[2].r).toBe(MAPS.valley.objectives[2].r); // capture radius is unchanged
  });

  for (const size of [400, 1200]) {
    it(`a ${size} m battlefield builds, navigates and fights`, () => {
      seed(size); const def = sized('valley', size), w = world(def.id, def);
      expect(MAP_HALF).toBe(size / 2); expect(WORLD_HALF).toBe(size / 2 + 100);
      expect(w.terrain.n).toBe(Math.round((size + 200) / 2.5) + 1);
      expect(w.nav.N).toBe(size / 4);
      // the terrain is generated out to the new edge: heights there are real, not the clamp of the old edge
      expect(w.terrain.heightAt(MAP_HALF - 5, 0)).toBeGreaterThan(-20);
      // infantry and vehicles can reach every objective from headquarters
      for (const o of def.objectives) {
        for (const veh of [false, true]) {
          const p = w.nav.findPath(HQ[0].x, HQ[0].z, o.x, o.z, veh);
          const ex = p[p.length - 2], ez = p[p.length - 1];
          expect(Math.hypot(ex - o.x, ez - o.z)).toBeLessThan(veh ? 30 : 12);
        }
      }
      const m = match(w, { mode: 'conquest', teamSize: 8 });
      run(m, 90);
      expect(sane(m)).toBe('');
      expect(m.soldiers.filter((s) => s.state === 'alive' && Math.hypot(s.pos.x - HQ[s.team].x, s.pos.z - HQ[s.team].z) > 60).length).toBeGreaterThan(4);
      cleanup(w, m);
      // territory regions are 100 m whatever the size
      const t = match(w, { mode: 'territory', teamSize: 6 });
      territoryGrid(); expect(TERR_N).toBe(size / 100);
      expect(cellOf(MAP_HALF - 1, MAP_HALF - 1)).toBe(TERR_N * TERR_N - 1);
      cleanup(w, t);
    });
  }

  it('the standard battlefields are unchanged by the size work', () => {
    const w = world('valley');
    expect(MAP_HALF).toBe(300); expect(w.terrain.n).toBe(321); expect(w.nav.N).toBe(150);
  });
});
