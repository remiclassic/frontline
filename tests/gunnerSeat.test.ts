import { afterEach, expect, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import type { Match } from '../src/sim/Match';
import type { VehicleType } from '../src/sim/Vehicle';
import { match, run, seed, world, valleyMeadowZ } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function crew(type: VehicleType) {
  seed(84);
  const m = active = match(world(type === 'boat' ? 'coast' : 'valley'), { teamSize: 6, events: false });
  const v = m.vehicles.find(q => q.team === m.player.team && q.type === type)!;
  const [p, mate, rider] = m.teams[v.team];
  for (const s of [p, mate, rider]) m.spawn(s, 'hq');
  return { m, v, p, mate, rider };
}

test.each(['apc', 'tank', 'boat'] as const)('%s can switch between driving and the turret alone or with a crew', type => {
  const { m, v, p, mate, rider } = crew(type);
  m.enterVehicle(p, v);
  expect(v.operator).toBe(p);
  m.switchSeat(p);
  expect(v.gunner).toBe(p);
  expect(v.driver).toBeNull();
  m.switchSeat(p);
  expect(v.driver).toBe(p);
  m.enterVehicle(mate, v);
  m.enterVehicle(rider, v);
  expect(v.operator).toBe(mate);
  expect(m.fireCannon(v, p)).toBe(false);
  expect(m.fireCannon(v, rider)).toBe(false);
  expect(v.ammo).toBe(v.spec.ammo);
  m.switchSeat(p);
  expect(v.operator).toBe(p);
  expect(v.driver).toBe(mate);
  expect(v.ai).toBeTruthy();
  expect([p.seat, mate.seat, rider.seat]).toEqual([1, 0, 2]);
  v.speed = 6;
  m.switchSeat(p);
  expect(v.ai).toBeNull();
  expect(v.driver).toBe(p);
  expect(v.operator).toBe(mate);
  expect([p.seat, mate.seat, rider.seat]).toEqual([0, 1, 2]);
  m.exitVehicle(mate);
  expect(v.operator).toBe(p);
  expect(m.fireCannon(v, p)).toBe(true);
});

test('a quick tap at the gunner seat works without interfering with the AI driver', () => {
  const { m, v, p, mate } = crew('apc');
  const input = {
    active: true, touchMode: true, keys: new Set(), buttons: [false, false, false],
    btnPressed: [true, false, false], mouseDX: 8, mouseDY: 2, moveX: 1, moveY: 1,
    hit: () => false, down: () => false,
  };
  const pc = new PlayerController(m, input as unknown as Input, new Settings(), new PerspectiveCamera());
  m.ai.crew(mate, v, 2);
  m.enterVehicle(p, v);
  const ammo = v.ammo;
  v.throttle = 0.35;
  pc.update(1 / 30);
  expect(v.ammo).toBe(ammo - 1);
  expect(v.throttle).toBe(.35);
  expect(v.steerIn).toBe(0);
  expect(pc.prompt).toContain('Gunner');
  const yaw = v.turretYaw, pitch = v.turretPitch;
  v.ai!.wait = 0;
  run(m, .6);
  expect(v.driver).toBe(mate);
  expect([v.turretYaw, v.turretPitch]).toEqual([yaw, pitch]);
});

test('AI seat 1 can operate for a human driver and yields immediately on handoff', () => {
  const { m, v, p, mate } = crew('apc');
  const foe = m.teams[1 - p.team][0];
  m.spawn(foe, 'hq');
  foe.ai!.passive = true;
  v.pos.set(-120, m.terrain.heightAt(-120, valleyMeadowZ), valleyMeadowZ);
  v.yaw = v.turretYaw = -Math.PI / 2;
  foe.pos.set(-85, m.terrain.heightAt(-85, valleyMeadowZ), valleyMeadowZ);
  m.enterVehicle(p, v);
  m.enterVehicle(mate, v);
  const shots: number[] = [];
  m.ev.on('shot', e => { if (e.cannon) shots.push(e.s.id); });
  run(m, 2);
  expect(shots).toContain(mate.id);
  expect(shots).not.toContain(p.id);
  m.switchSeat(p);
  expect(v.gunner).toBe(p);
  expect(m.fireCannon(v, mate)).toBe(false);
});

test('second seats in unarmed transports and the supply ferry remain passenger seats', () => {
  const { m, v, p, mate } = crew('boat');
  v.spec = { ...v.spec, gun: 0 };
  m.enterVehicle(mate, v);
  m.enterVehicle(p, v);
  expect(v.seatRole(1)).toBe('Passenger');
  expect(v.operator).toBeNull();
  expect(m.fireCannon(v, p)).toBe(false);
  m.switchSeat(p);
  expect(p.seat).toBe(2);
});
