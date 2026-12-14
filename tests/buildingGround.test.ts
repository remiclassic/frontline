import { expect, test } from 'vitest';
import { Mesh, Raycaster, Scene, Vector3 } from 'three/webgpu';
import { ColliderWorld } from '../src/world/Colliders';
import { UNIT } from '../src/world/Geo';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { WorldBuilder } from '../src/world/WorldBuilder';

test('rotated hillside foundations reach below the entire slope and have walkable access', () => {
  setActiveMap(MAPS.valley);
  const terrain = new Terrain(), col = new ColliderWorld();
  const x = 1.7, z = -2.4, yaw = 0.71, c = Math.cos(yaw), s = Math.sin(yaw);
  const point = (u: number, v: number) => ({ x: x + u*c + v*s, z: z - u*s + v*c });
  for (let j = 0; j < terrain.N; j++) for (let i = 0; i < terrain.N; i++) {
    const dx = i*terrain.step - terrain.half - x, dz = j*terrain.step - terrain.half - z;
    terrain.heights[j*terrain.N+i] = 8 + 0.28*(dx*s + dz*c) + 0.12*(dx*c - dz*s);
  }
  const builder = new WorldBuilder(new Scene(), terrain, col, new NavGrid());
  builder.house(x, z, 8, 8, yaw);
  const door = builder.dyn.doors[0];
  const slab = col.all.find(q => q.hx === 4.2 && q.hz === 4.2)!;
  expect(slab.y1).toBeCloseTo(door.y + 0.06);
  for (const side of [-1, 1]) for (let i = -42; i <= 42; i++) {
    for (const p of [point(side * 4.2, i / 10), point(i / 10, side * 4.2)]) {
      const y = terrain.heightAt(p.x, p.z);
      expect(y).toBeGreaterThan(slab.y0);
      expect(y).toBeLessThan(slab.y1);
    }
  }
  builder.dyn.setDoor(col, door, true);
  const start = point(0, -12);
  let feet = terrain.heightAt(start.x, start.z);
  for (let i = 0; i <= 240; i++) {
    const p = point(0, -12 + i * 0.05);
    expect(col.resolveCircle(p, 0.4, feet, 1.82)).toBe(false);
    const next = Math.max(terrain.heightAt(p.x, p.z), col.groundTop(p.x, p.z, feet));
    expect(Math.abs(next - feet)).toBeLessThan(0.45);
    feet = next;
  }
  expect(feet).toBeCloseTo(slab.y1);
  builder.dispose();
});

test('pitched roofs close the view to the sky from below', () => {
  const roof = new Mesh(UNIT.prism);
  const up = new Raycaster(new Vector3(0.2, -1, 0.1), new Vector3(0, 1, 0));
  expect(up.intersectObject(roof)[0]?.distance).toBeCloseTo(0.5);
  roof.material.dispose();
});
