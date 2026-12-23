import { describe, expect, test } from 'vitest';
import { Group, InstancedMesh, Mesh, Raycaster, Vector3 } from 'three/webgpu';
import { DRILLS } from '../src/core/Training';
import { trainingBuilding } from '../src/render/TrainingBuildings';
import { trainingResidents } from '../src/render/TrainingResidents';
import { trainingBoat, trainingSite } from '../src/render/TrainingSites';
import { grounds, trainingValley } from '../src/render/TrainingValley';
import { GeoAcc } from '../src/world/Geo';

function checkModel(a: GeoAcc) {
  expect(a.vertexCount).toBeGreaterThan(0);
  expect(a.vertexCount % 3).toBe(0);
  for (const values of [a.pos, a.nor, a.col]) {
    expect(values).toHaveLength(a.vertexCount * 3);
    expect(values.every(Number.isFinite)).toBe(true);
  }
}

describe('3D training grounds', () => {
  test('each drill group has a distinct, selectable landmark with complete geometry', () => {
    const groups = new Set(DRILLS.map(d => d.group));
    expect(new Set(Object.keys(grounds))).toEqual(groups);
    const centers = new Set<string>();
    for (const group of groups) {
      const [x,z,,radius] = grounds[group];
      expect(grounds[group].every(Number.isFinite)).toBe(true);
      expect(radius).toBeGreaterThan(0);
      centers.add([x,z].join(','));
      const a = new GeoAcc();
      if (group === 'Roles' || group === 'Tools' || group === 'Logistics') trainingBuilding(group,a);
      else trainingSite(group,a);
      checkModel(a);
    }
    expect(centers.size).toBe(groups.size);
    const boat = new GeoAcc();
    trainingBoat(boat);
    checkModel(boat);
  });

  test('the river leaves solid ground at each landmark', () => {
    const root = new Group();
    const current = trainingValley(root,true);
    current(1);
    root.updateMatrixWorld();
    root.traverse(node => {
      if (node instanceof Mesh) {
        expect(node.geometry.attributes.position.array.every(Number.isFinite)).toBe(true);
        if (node instanceof InstancedMesh) expect(node.instanceMatrix.array.every(Number.isFinite)).toBe(true);
      }
    });
    const ray = new Raycaster();
    for (const [x,z] of Object.values(grounds)) {
      ray.set(new Vector3(x,1,z),new Vector3(0,-1,0));
      expect(ray.intersectObject(root).some(hit => Math.abs(hit.point.y) < .1)).toBe(true);
    }
  });

  test('residents keep moving after a long pause and detach on close', () => {
    const root = new Group();
    const cast = trainingResidents(root);
    const pose = (time: number) => {
      cast.update(time);
      root.updateMatrixWorld();
      const values: number[] = [];
      root.traverse(node => values.push(...node.matrixWorld.elements));
      expect(values.every(Number.isFinite)).toBe(true);
      return values;
    };
    expect(pose(3600)).not.toEqual(pose(3601));
    cast.dispose();
    expect(root.children).toHaveLength(0);
  });
});
