import { expect, test } from 'vitest';
import { Box3, Mesh, Vector3 } from 'three/webgpu';
import { CharacterRig } from '../src/render/creatures/CharacterRig';
import { FIGURE } from '../src/render/creatures/Figure';
import { characterLabel } from '../src/render/creatures/Species';
import { Soldier } from '../src/sim/Soldier';
import { Vehicle } from '../src/sim/Vehicle';

type Cast = keyof typeof FIGURE;
class Rider extends CharacterRig {
  get pelvis() { return this.hips.position.y; }
  get back() { return this.spine.rotation.x; }
  get held() { return this.gun.visible; }
  paw(i: number) { return this.armL[i].localToWorld(new Vector3(0, -FIGURE[this.character].fore, 0)); }
  knee(i: number) { return this.legL[i].getWorldPosition(new Vector3()); }
  tailReach() {
    let end = 0;
    const point = new Vector3();
    const tail = this.hips.children.find(part => part !== this.spine && !this.legU.includes(part as Mesh))!;
    tail.traverse(part => {
      if (!(part instanceof Mesh)) return;
      const vertices = part.geometry.getAttribute('position');
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(part.matrixWorld);
        end = Math.max(end, point.z);
      }
    });
    return end;
  }
}

function rider(id: Cast) {
  const s = new Soldier(1, id, 0, characterLabel(id).cls);
  s.state = 'alive'; s.spawnCount = 1;
  const rig = new Rider(s, null, 'nwc', false, id);
  const frame = { dt: 1/30, t: 9, lie: 0, prone: 0, crouch: 0, move: 0, kick: 0,
    reviving: false, seated: 1, ground: () => 0 };
  function settle() {
    for (let i = 0; i < 24; i++) {
      frame.t += frame.dt;
      rig.update(s, frame);
    }
    rig.root.updateMatrixWorld(true);
  }
  return { s, rig, settle, frame };
}

test.each(Object.keys(FIGURE) as Cast[])('%s bends at the knees and reaches both moving controls and the passenger bench', id => {
  const { s, rig, settle } = rider(id);
  const truck = new Vehicle(0, { x: 0, z: 0, yaw: 0, type: 'truck', team: 0 });
  truck.steer = .76; truck.speed = 12;
  s.vehicle = truck; s.seat = 0;
  settle();
  expect(new Box3().setFromObject(rig.root,true).max.y).toBeLessThan(1.6);
  expect(rig.held).toBe(false);
  expect(rig.pelvis).toBeCloseTo(.5);
  for (let i = 0; i < 2; i++) {
    const angle = truck.steer * .33, x = i ? .18 : -.18;
    const grip = new Vector3(x*Math.cos(angle), .83+x*Math.sin(angle), -.42);
    expect(rig.paw(i).distanceTo(grip)).toBeLessThan(.006);
    expect(rig.knee(i).z).toBeLessThan(-.28);
    expect(rig.boot[i].getWorldPosition(new Vector3()).y).toBeGreaterThan(-.01);
  }
  rig.setLod(1);
  s.seat = 3;
  settle();
  expect(rig.tailReach()).toBeLessThan(.53);
  expect(rig.paw(0).y).toBeCloseTo(.595, 2);
  expect(rig.paw(1).y).toBeCloseTo(.595, 2);
  s.seat = 2;
  const mount = truck.mountAt(2)!;
  mount.yaw += mount.arc;
  settle();
  for (let i = 0; i < 2; i++) {
    expect(rig.paw(i).distanceTo(new Vector3(i ? .18 : -.18, .83, -.42))).toBeLessThan(.006);
  }
  s.vehicle = new Vehicle(1, { x: 0, z: 0, yaw: 0, type: 'apc', team: 0 });
  s.vehicle.turretYaw = 1.58;
  s.seat = 1;
  settle();
  expect(rig.paw(0).distanceTo(new Vector3(-.18, .83, -.42))).toBeLessThan(.006);
  expect(rig.paw(1).distanceTo(new Vector3(.18, .83, -.42))).toBeLessThan(.006);
});

test('a wounded passenger sits slumped on the medic bench without lying across other seats', () => {
  const { s, rig, settle, frame } = rider('fox');
  s.vehicle = new Vehicle(0, { x: 0, z: 0, yaw: 0, type: 'medic', team: 0 });
  s.seat = 2; s.state = 'down'; frame.lie = 1;
  settle();
  expect(rig.pelvis).toBeCloseTo(.5);
  expect(rig.back).toBeLessThan(-.4);
  expect(rig.held).toBe(false);
});
