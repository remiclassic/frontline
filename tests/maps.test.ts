import { describe, test, expect } from 'vitest';
import { world, pathLength } from './harness';
import { MAPS, MAP_IDS } from '../src/world/maps';
import { HQ, OBJ_DEFS, MAP_HALF, setActiveMap } from '../src/world/Layout';
import { Terrain } from '../src/world/Terrain';
import { validateMap } from '../src/world/Validate';

describe.each(MAP_IDS)('map %s', (id) => {
  test('generation is reproducible', () => {
    setActiveMap(MAPS[id]);
    const a = new Terrain(); a.generate();
    const b = new Terrain(); b.generate();
    expect(a.fingerprint()).toBe(b.fingerprint());
    world(id);
  });

  test('definition passes validation', () => {
    const w = world(id);
    const r = validateMap(w.def, w.terrain, w.nav);
    expect(r.errors).toEqual([]);
  });

  test('headquarters and objectives are dry, in bounds and unblocked', () => {
    const w = world(id);
    for (const p of [...HQ, ...OBJ_DEFS]) {
      expect(Math.abs(p.x)).toBeLessThan(MAP_HALF - 10);
      expect(Math.abs(p.z)).toBeLessThan(MAP_HALF - 10);
      if ((p as { site?: string }).site !== 'bridge') expect(w.terrain.heightAt(p.x, p.z)).toBeGreaterThan(0.5);
    }
  });

  test('every objective is reachable on foot and by vehicle from both headquarters', () => {
    const w = world(id);
    for (const hq of HQ) for (const o of OBJ_DEFS) for (const veh of [false, true]) {
      const p = w.nav.findPath(hq.x, hq.z, o.x, o.z, veh);
      const direct = Math.hypot(o.x - hq.x, o.z - hq.z);
      const end = Math.hypot(p[p.length - 2] - o.x, p[p.length - 1] - o.z);
      expect(end, `${o.id} end`).toBeLessThan(veh ? 30 : 12);
      expect(pathLength(p, hq.x, hq.z), `${o.id} ${veh ? 'vehicle' : 'foot'}`).toBeLessThan(direct * 2.6 + 60);
    }
  });

  test('vehicle bays are clear of obstacles', () => {
    const w = world(id);
    expect(w.builder.vehicleSpawns.length).toBeGreaterThanOrEqual(8);
    for (const sp of w.builder.vehicleSpawns) {
      const hit: unknown[] = [];
      w.col.near(sp.x, sp.z, 0.6, hit as never);
      const y = w.terrain.heightAt(sp.x, sp.z);
      const solid = (hit as { y0: number; y1: number; x: number; z: number; r: number; hx: number; hz: number; kind: number }[]).filter((c) => c.y1 > y + 0.5 && c.y0 < y + 2 && Math.hypot(c.x - sp.x, c.z - sp.z) < 1.2 + (c.kind ? c.r : Math.max(c.hx, c.hz)));
      expect(solid.length, `${sp.type} bay at ${sp.x},${sp.z}`).toBe(0);
    }
  });
});
