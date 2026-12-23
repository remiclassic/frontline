import { expect, test } from 'vitest';
import { Raycaster, Vector3 } from 'three/webgpu';
import { BattleFilm } from '../src/core/BattleFilm';
import { seatLayout } from '../src/render/SeatLayout';
import { seatTransform } from '../src/render/SeatMotion';
import { VehicleView } from '../src/render/Views';
import { mountRay, setMountAim } from '../src/sim/Mounts';
import { Vehicle, type Transport, type VehicleType } from '../src/sim/Vehicle';
import { match, seed, world } from './harness';

const fleet: [VehicleType, Transport][] = [
  ['rover','standard'], ['truck','standard'], ['medic','standard'], ['atv','standard'],
  ['heli','standard'], ['boat','standard'], ['rover','plane'], ['rover','airship'],
  ['rover','amphibian'], ['rover','train'], ['rover','sidecar'], ['rover','recovery'],
];

function model(type: VehicleType, variant: Transport) {
  const v = new Vehicle(0, { type, team: 0, x: 0, z: 0, yaw: 0 }, variant);
  if (type === 'boat') {
    v.freighter = true;
    v.spec = { ...v.spec, seats: 8, gun: 0 };
    v.seats = new Array(8).fill(null);
    v.reset();
  }
  return { v, view: new VehicleView(v) };
}

test.each(fleet)('%s %s gunner seats, launchers and aim match the simulation while banking', (type, variant) => {
  const { v, view } = model(type, variant);
  expect(view.mounts.length).toBeGreaterThan(0);
  expect(view.mounts.length).toBe(v.mounts.length);
  v.pos.set(5, 67, -33);
  v.pitch = -.18; v.roll = .19; v.yaw = 1.87;
  view.root.position.copy(v.pos);
  view.root.rotation.set(v.freighter ? 0 : v.pitch, v.yaw, v.freighter ? 0 : v.roll, 'YXZ');
  for (const instance of view.mounts) {
    const m = v.mountAt(instance.seat)!;
    expect(instance.pieces.length).toBe(m.kind === 'gun' ? 1 : 2);
    if (m.kind === 'gun') {
      const local = new Vector3();
      expect(seatTransform(v, m.seat, local)).toBe(m.center);
      expect(seatLayout(v, m.seat).gunner).toBe(true);
      local.add(new Vector3(-.51*Math.sin(m.center), .91, -.51*Math.cos(m.center)));
      expect(local.distanceTo(new Vector3(m.x, m.y, m.z))).toBeLessThan(.001);
    }
    for (const turn of [-1, 0, 1]) {
      setMountAim(v, m, v.yaw + m.center + m.arc*turn, turn < 0 ? m.minPitch : m.maxPitch);
      instance.sync(v, view.chassis, 2);
      for (const piece of instance.pieces) {
        const ray = new Vector3(), dir = new Vector3();
        mountRay(v, m, ray, dir, Math.sign(piece.position.x));
        expect(piece.localToWorld(new Vector3(0,0,-m.length)).distanceTo(ray)).toBeLessThan(.001);
        expect(piece.getWorldDirection(new Vector3()).negate().distanceTo(dir)).toBeLessThan(.001);
        expect(view.parts).toContain(piece);
      }
    }
  }
});

test.each(fleet)('%s %s has a clear opening for each mount', (type, variant) => {
  const { v, view } = model(type, variant);
  view.root.updateMatrixWorld();
  for (const m of v.mounts) {
    const origin = new Vector3(), direction = new Vector3();
    const hits: string[] = [];
    for (const turn of [-1,-.75,-.5,-.25,0,.25,.5,.75,1]) for (const pitch of [m.minPitch,0,m.maxPitch]) {
      setMountAim(v, m, m.center + m.arc*turn, pitch);
      for (const side of m.kind === 'missile' ? [-1,1] : [1]) {
        mountRay(v, m, origin, direction, side);
        const ray = new Raycaster(origin.addScaledVector(direction, -m.length), direction, .24, m.length);
        const hit = ray.intersectObject(view.body, false)[0];
        if (hit) hits.push([turn, pitch, ...hit.point.toArray()].map(x=>x.toFixed(2)).join(' '));
      }
    }
    expect(hits).toEqual([]);
  }
});

test('replay interpolates both door guns and pilot aim independently of the live helicopter', () => {
  seed(17);
  const m = match(world('valley'));
  try {
    const index = m.vehicles.findIndex(v => v.type === 'heli');
    const helicopter = m.vehicles[index];
    const before = helicopter.mounts.map(mount => mount.yaw);
    const film = new BattleFilm(m);
    for (const mount of helicopter.mounts) {
      mount.yaw += mount.seat*.25;
      mount.pitch = -.2;
    }
    m.time = .2;
    film.record();
    const frame = film.sample(.1).fleet[index];
    expect(frame.mounts).toHaveLength(3);
    frame.mounts.forEach((mount, i) => {
      expect(mount.yaw).toBeCloseTo(before[i] + mount.seat*.125);
      expect(mount.pitch).toBeCloseTo(-.1);
      expect(helicopter.mounts[i].pitch).toBe(-.2);
    });
  } finally {
    m.disposeBattleObjects();
  }
});
