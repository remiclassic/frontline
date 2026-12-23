import { expect, test, vi } from 'vitest';
import { Box3, InstancedMesh, Matrix4, Ray, Scene, Vector3 } from 'three/webgpu';
import { DynProps } from '../src/render/DynProps';
import { ColliderWorld } from '../src/world/Colliders';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { WorldBuilder } from '../src/world/WorldBuilder';

test.each([
  { name: 'cottage', dw: 1.5, doorH: 2.2, build: (b: WorldBuilder) => b.house(0, 0, 8, 7, 0) },
  { name: 'wide shop', dw: 2.2, doorH: 2.6, build: (b: WorldBuilder) =>
    b.house(0, 0, 12, 10, 0, { dw: 2.2, doorH: 2.6, h: 4.5, roofH: 0.4 }) },
  { name: 'stone chalet', dw: 1.5, doorH: 2.2, build: (b: WorldBuilder) => b.chalet(0, 0, 0) },
])('$name has a clear doorway, distinct trim and a level threshold', ({ dw, doorH, build }) => {
  setActiveMap(MAPS.valley);
  const scene = new Scene(), terrain = new Terrain();
  terrain.heights.fill(5);
  const builder = new WorldBuilder(scene, terrain, new ColliderWorld(), new NavGrid());
  // Include visual-only boxes such as cladding, posts and the chalet plinth.
  const emitted = vi.spyOn(builder, 'box');
  build(builder);
  const boxes = emitted.mock.calls.map(([x, y, z, w, h, d]) =>
    new Box3(new Vector3(x - w / 2, y, z - d / 2), new Vector3(x + w / 2, y + h, z + d / 2)));
  emitted.mockRestore();
  const door = builder.dyn.doors[0];
  expect([door.w, door.h]).toEqual([dw, doorH]);

  // Allow up to 2 cm for the lining, from the swing outside to just inside the room.
  const lip = 0.02 + 1e-6;
  const opening = new Box3(new Vector3(-dw / 2 + lip, door.y + 0.08, door.z - dw),
    new Vector3(dw / 2 - lip, door.y + doorH - lip, door.z + 0.5));
  expect(boxes.filter(b => b.intersectsBox(opening))).toEqual([]);

  // Rays from inside the recess should meet the trim before the bare wall,
  // with only one visible face at each jamb and on the underside of the header.
  const origin = new Vector3(door.x, door.y + 1, door.z);
  for (const [x, y, wall] of [[-1, 0, dw / 2], [1, 0, dw / 2], [0, 1, doorH - 1]]) {
    const ray = new Ray(origin, new Vector3(x, y, 0));
    const hits = boxes.map(b => ray.intersectBox(b, new Vector3()))
      .filter(p => p !== null).map(p => p.distanceTo(origin)).sort((a, b) => a - b);
    expect(hits[0]).toBeLessThan(wall - 0.005);
    expect(hits[1] - hits[0]).toBeGreaterThan(0.005);
  }

  const slabs = boxes.filter(b => b.min.x < 0 && b.max.x > 0 && b.min.y < door.y && b.max.y > door.y)
    .sort((a, b) => a.min.z - b.min.z);
  expect(slabs).toHaveLength(2);
  const [step, foundation] = slabs;
  expect(step.max.z).toBeCloseTo(foundation.min.z, 5);
  expect(step.max.y).toBeCloseTo(foundation.max.y, 5);
  const threshold = new Vector3(door.x, door.y + 0.05, door.z);
  const floor = Math.max(...boxes.filter(b => b.containsPoint(threshold)).map(b => b.max.y));
  expect(floor - door.y).toBeCloseTo(0.07, 5);

  const props = new DynProps(scene, builder.dyn);
  const mesh = scene.getObjectByName('Doors') as InstancedMesh;
  const matrix = new Matrix4();
  for (const swing of [0, 0.5, 1]) {
    door.swing = swing;
    props.update();
    mesh.getMatrixAt(door.id, matrix);
    const leaf = mesh.geometry.boundingBox!.clone().applyMatrix4(matrix);
    expect(leaf.min.y).toBeGreaterThan(floor);
    expect(leaf.min.y - door.y).toBeGreaterThanOrEqual(0.08);
    expect(leaf.min.y - door.y).toBeLessThan(0.1);
    expect(door.y + doorH - leaf.max.y).toBeCloseTo(0.03);
  }
  props.dispose();
  builder.dispose();
});
