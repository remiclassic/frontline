import { afterEach, expect, test, vi } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import type { Match } from '../src/sim/Match';
import type { VehicleType } from '../src/sim/Vehicle';
import { match, seed, world } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function rig(type: VehicleType = 'tank') {
  seed(421);
  const m = active = match(world(type === 'boat' ? 'coast' : 'valley'), { teamSize: 6, events: false });
  const p = m.player;
  const v = m.vehicles.find(q => q.type === type && !q.mech && q.team === p.team)!;
  const camera = new PerspectiveCamera(78, 16 / 9, .06, 1200);
  const keys = new Set<string>();
  const input = {
    active: true, buttons: [false, false, false], btnPressed: [false, false, false],
    mouseDX: 0, mouseDY: 0, moveX: 0, moveY: 0,
    down: (k: string) => keys.has(k), hit: (k: string) => keys.has(k),
  };
  const settings = new Settings();
  const pc = new PlayerController(m, input as unknown as Input, settings, camera);
  m.spawn(p, 'hq');
  v.pos.set(0, 100, 0);
  v.yaw = v.turretYaw = 0;
  m.enterVehicle(p, v);
  const shots: Vector3[] = [];
  m.ev.on('shot', e => { if (e.s === p) shots.push(new Vector3(e.ex, e.ey, e.ez)); });
  const tick = (fire = false) => {
    input.btnPressed[0] = fire;
    pc.update(1 / 60);
    camera.updateMatrixWorld();
    input.mouseDX = input.mouseDY = 0;
    keys.clear();
    return pc.projectFocus(new Vector3());
  };
  return { m, v, p, pc, camera, input, settings, keys, shots, tick };
}

test.each(['tank', 'apc', 'boat'] as const)('%s fires at the current camera target while turning in either seat and view', type => {
  const { m, v, pc, p, camera, input, shots, tick } = rig(type);
  v.pitch = .1;
  v.roll = -.09;
  for (const seat of [0, 1]) {
    if (seat !== p.seat) m.switchSeat(p);
    expect(p.seat).toBe(seat);
    for (const cockpit of [false, true]) for (const distance of [12, 100]) {
      const wall = m.col.addBox(0, -distance, 130, .1, 0, 50, 160);
      try {
        pc.cockpit = cockpit;
        pc.yaw = pc.pitch = pc.shake = 0;
        tick();
        v.pos.x += .4; // the smoothed chase camera trails the hull
        v.cooldown = 0;
        input.mouseDX = 280;
        input.mouseDY = distance === 12 ? 92 : -64;
        const focus = tick(true);
        const point = shots.pop()!;
        expect(point.z).toBeCloseTo(-distance + .1, 6);
        const actual = point.project(camera);
        expect(Math.hypot(actual.x, actual.y)).toBeLessThan(1e-6);
        expect(actual.distanceTo(focus)).toBeLessThan(1e-7);
      } finally { m.col.remove(wall); }
    }
  }
});

test('swapping camera and solo seats keeps the point on the wall under the dot', () => {
  const { m, v, pc, camera, keys, tick } = rig();
  const wall = m.col.addBox(0, -18, 12, .1, 0, 90, 115);
  try {
    v.pitch = .12;
    pc.pitch = -.16;
    const point = tick().unproject(camera);
    for (const action of ['KeyC', 'KeyX', 'KeyC', 'KeyX']) {
      keys.add(action);
      expect(tick().unproject(camera).distanceTo(point)).toBeLessThan(1e-5);
    }
  } finally { m.col.remove(wall); }
});

test('cover below the chase sight stops the shot even inside the barrel length', () => {
  const { m, camera, shots, tick } = rig();
  const cover = m.col.addBox(0, -4, 4, .1, 0, 100, 102.5);
  const target = m.col.addBox(0, -60, 12, .1, 0, 100, 115);
  try {
    const focus = tick();
    expect(focus.y).toBeLessThan(-.1);
    tick(true);
    expect(shots[0].z).toBeCloseTo(-3.9);
    expect(shots[0].distanceTo(focus.unproject(camera))).toBeLessThan(1e-6);
  } finally { m.col.remove(cover); m.col.remove(target); }
});

test.each(['tank', 'heli'] as const)('%s holds fire during free look and a seat change', type => {
  const { keys, tick, shots } = rig(type);
  keys.add('AltLeft');
  tick(true);
  keys.add('KeyX');
  tick(true);
  expect(shots).toHaveLength(0);
  tick(true);
  expect(shots).toHaveLength(1);
});

test('direct hits confirm damage and kills, but firing into a wreck does not', () => {
  const { m, p, v, camera, settings, tick } = rig();
  settings.data.reducedMotion = true;
  const hit = vi.fn();
  m.ev.on('hit', hit);
  const foe = m.teams[1 - p.team][0];
  m.spawn(foe, 'hq');
  // The parked chase camera is level. Put each target on the same line.
  tick();
  const y = camera.position.y;
  foe.pos.set(0, y - 1.22, -30);
  tick(true);
  expect(hit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ attacker: p, target: foe, killed: true }));
  const tank = m.vehicles.find(q => q.type === 'tank' && q.team !== p.team)!;
  tank.pos.set(0, y - 1.3, -60);
  tank.yaw = 0;
  for (const killed of [false, true]) {
    hit.mockClear();
    v.cooldown = 0;
    tick(true);
    expect(hit).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ attacker: p, vehicle: tank, killed }));
  }
  hit.mockClear();
  v.cooldown = 0;
  tick(true);
  expect(hit).not.toHaveBeenCalled();
});
