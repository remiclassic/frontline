import { describe, expect, it } from 'vitest';
import { TEAMS } from '../src/config';
import { fleetDetails, flightBlades } from '../src/render/FleetDetails';
import { GeoAcc } from '../src/world/Geo';

describe('fleet equipment', () => {
  const models = ['apc', 'truck', 'atv', 'medic', 'tank', 'heli', 'boat',
    'sidecar', 'amphibian', 'recovery', 'plane', 'train', 'airship'];

  it.each(models)('batches finite %s fittings for both factions', id => {
    for (const team of TEAMS) {
      const batch = new GeoAcc();
      fleetDetails(batch, id, team);
      expect(batch.vertexCount).toBeGreaterThan(0);
      expect(batch.vertexCount / 3).toBeLessThan(4000);
      expect(batch.pos.every(Number.isFinite)).toBe(true);
      expect(batch.nor.every(Number.isFinite)).toBe(true);
      expect(batch.col.every(Number.isFinite)).toBe(true);
    }
  });

  const rotors = [
    ['plane', 'x', 1.26], ['airship', 'y', 1.205],
    ['heli', 'z', 5.5], ['tail', 'y', .85],
  ] as const;
  for (const [kind, axis, radius] of rotors) {
    it('preserves the ' + kind + ' blade span around its pivot', () => {
      const mesh = flightBlades(kind);
      expect(mesh.boundingBox!.min[axis]).toBeCloseTo(-radius);
      expect(mesh.boundingBox!.max[axis]).toBeCloseTo(radius);
      expect(mesh.boundingSphere!.radius).toBeLessThan(radius + .03);
      mesh.dispose();
    });
  }
});
