import { describe, expect, it } from 'vitest';
import { Mesh } from 'three/webgpu';
import { MAP_HALF, setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { mountainRanges } from '../src/world/Ranges';
import { GeoAcc } from '../src/world/Geo';
import { carriageWheel, coachwork } from '../src/render/Coachwork';
import { VEHICLE_SPECS, type VehicleType } from '../src/sim/Vehicle';
import { TEAMS } from '../src/config';

describe('environment and vehicle art', () => {
  for (const map of Object.keys(MAPS)) {
    it(`keeps the ${map} skyline outside play and within the per-sector mesh budget`, () => {
      setActiveMap(MAPS[map]);
      const ranges = mountainRanges();
      expect(ranges.children).toHaveLength(16);
      let nearest = Infinity, tris = 0;
      for (const mesh of ranges.children) {
        if (!(mesh instanceof Mesh)) throw Error('Missing horizon sector');
        const g = mesh.geometry, p = g.getAttribute('position');
        expect(mesh.frustumCulled).toBe(true);
        expect(mesh.castShadow).toBe(false);
        expect(g.boundingSphere!.radius).toBeLessThan(760);
        expect(p.count / 3).toBeLessThanOrEqual(3200);
        tris += p.count / 3;
        for (let i = 0; i < p.count; i++) {
          nearest = Math.min(nearest, Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))));
        }
        for (const key of ['position','normal','color']) {
          expect(g.getAttribute(key).array.every(Number.isFinite)).toBe(true);
        }
        g.dispose();
      }
      expect(tris).toBeLessThan(40000);
      expect(nearest).toBeGreaterThan(MAP_HALF);
    });
  }

  for (const type of Object.keys(VEHICLE_SPECS) as VehicleType[]) {
    it(`batches finite ${type} decoration for either side`, () => {
      for (const team of TEAMS) {
        const a = new GeoAcc();
        coachwork(a, type, team);
        expect(a.pos.length).toBeGreaterThan(0);
        expect(a.pos.every(Number.isFinite)).toBe(true);
        expect(a.pos.length / 9).toBeLessThan(1500);
      }
    });
  }
  it('keeps the rolling surface within the original wheel diameter', () => {
    const wheel = carriageWheel(1,0.32);
    wheel.computeBoundingBox();
    expect(wheel.boundingBox!.max.y).toBeCloseTo(0.5);
    expect(wheel.boundingBox!.min.y).toBeCloseTo(-0.5);
    wheel.dispose();
  });
});
