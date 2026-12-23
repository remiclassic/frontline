import * as T from 'three/webgpu';
import { expect, test } from 'vitest';
import { STRUCT_IDS, WARD } from '../src/config';
import { EventBus } from '../src/core/Events';
import { EntityViews } from '../src/render/Views';
import { CAMP_GROUNDS } from '../src/sim/BuildSites';
import type { Match } from '../src/sim/Match';

function fixture() {
  const scene = new T.Scene(), camera = new T.PerspectiveCamera();
  const m = {
    ev: new EventBus(), time: 1, player: { team: 0 }, battle: {},
    soldiers: [], objectives: [], vehicles: [], grenades: [],
    terrain: { heightAt: (x: number, z: number) => 8 + .1*x - .05*z },
    wardStatus: () => 'Guarding',
  };
  const views = new EntityViews(scene, m as unknown as Match, []);
  return { scene, m, views, tick: () => views.update(.016, camera) };
}

test('the preview uses the placed geometry and follows sloping terrain at any rotation', () => {
  const { scene, m, views } = fixture();
  const structures = views.batch!.pools[1].mesh;
  expect(structures.visible).toBe(false);
  const x = 5, z = 12, yaw = 1.7, y = m.terrain.heightAt(x, z);
  views.setGhost('camp', x, z, yaw, true);
  const preview = scene.getObjectByName('Build preview') as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>;
  const valid = preview.material.color.getHex();
  const boundary = preview.children[0] as T.Mesh;
  const p = boundary.geometry.getAttribute('position');
  for (let i = 0; i < p.count; i++) {
    const world = boundary.localToWorld(new T.Vector3().fromBufferAttribute(p, i));
    expect(world.y).toBeCloseTo(m.terrain.heightAt(world.x, world.z) + .07);
  }
  expect(p.getX(0)).toBeCloseTo(-CAMP_GROUNDS.hx);
  expect(p.getZ(0)).toBeCloseTo(CAMP_GROUNDS.offset - CAMP_GROUNDS.hz);
  views.setGhost('camp', x, z, yaw, false);
  expect(preview.material.color.getHex()).not.toBe(valid);
  for (const [id, kind] of (['camp', ...STRUCT_IDS] as const).entries()) {
    views.setGhost(kind, x, z, yaw, true);
    const event = kind === 'camp' ? 'fobAdd' : 'structAdd';
    m.ev.emit(event, { id, kind, team: 0, x, y, z, yaw });
    // Structures are now batched separately from the character silhouettes.
    expect(views.batch!.pools.some(({mesh})=>mesh.userData.inkProp && mesh.receiveShadow && mesh.visible)).toBe(true);
    let placed = false;
    scene.traverse(o => {
      if (o instanceof T.Mesh && o !== preview && o.geometry === preview.geometry &&
        o.position.equals(preview.position) && o.rotation.y === yaw) placed = true;
    });
    expect(placed).toBe(true);
  }
  views.setGhost(null);
  expect(preview.visible).toBe(false);
  views.dispose();
  expect(scene.children).toHaveLength(0);
});

test('the ward lights only when powered and its pulse ends at the event point even on a rotated base', () => {
  const { scene, m, views, tick } = fixture();
  const st = { id: 21, kind: 'turret', team: 0, x: -7, y: 3, z: -1, yaw: -1.3 };
  m.ev.emit('structAdd', st);
  m.ev.emit('structDone', st);
  tick();
  const crystal = scene.getObjectByName('Ward crystal')!, pulse = scene.getObjectByName('Ward pulse')!;
  expect(crystal.visible).toBe(true);
  expect(pulse.visible).toBe(false);
  const target = new T.Vector3(4, 1, -21);
  m.ev.emit('wardPulse', { st, x: target.x, y: target.y, z: target.z });
  tick();
  expect(pulse.visible).toBe(true);
  expect(pulse.localToWorld(new T.Vector3()).y).toBeCloseTo(st.y + WARD.height);
  expect(pulse.localToWorld(new T.Vector3(0,0,1)).distanceTo(target)).toBeLessThan(.001);
  m.time += .35;
  m.wardStatus = () => 'Needs ammo';
  tick();
  expect(crystal.visible || pulse.visible).toBe(false);
  m.ev.emit('structRemove', st);
  expect(scene.getObjectByName('Ward crystal')).toBeUndefined();
  views.dispose();
});
