import { describe, expect, it } from 'vitest';
import { MAP_HALF, setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { mountainRanges } from '../src/world/Ranges';
import { GeoAcc } from '../src/world/Geo';
import { carriageWheel, coachwork } from '../src/render/Coachwork';
import { VEHICLE_SPECS, type VehicleType } from '../src/sim/Vehicle';
import { TEAMS } from '../src/config';

describe('environment and vehicle art', () => {
  for (const map of ['valley', 'alpine', 'medcoast', 'dust']) {
    it(`keeps the ${map} skyline outside play and within one static mesh budget`, () => {
      setActiveMap(MAPS[map]);
      const mesh = mountainRanges();
      const p = mesh.getAttribute('position');
      expect(p.count / 3).toBeLessThanOrEqual(3200);
      let nearest = Infinity;
      for (let i = 0; i < p.count; i++) {
        nearest = Math.min(nearest, Math.max(Math.abs(p.getX(i)), Math.abs(p.getZ(i))));
      }
      expect(nearest).toBeGreaterThan(MAP_HALF);
      expect(p.array.every(Number.isFinite)).toBe(true);
      mesh.dispose();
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
