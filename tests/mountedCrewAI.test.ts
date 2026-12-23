import { afterEach, expect, test } from 'vitest';
import type { Match } from '../src/sim/Match';
import type { Transport, VehicleType } from '../src/sim/Vehicle';
import { match, run, seed, world, valleyMeadowZ } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function setup(type: VehicleType, transport: Transport = 'standard') {
  seed(84);
  const m = active = match(world('valley'), { teamSize: 6, transport, events: false });
  const v = m.vehicles.find(q => q.type === type && q.team === m.player.team && q.variant === transport)!;
  const [p, mate, other] = m.squad;
  for (const s of m.soldiers) s.respawnT = Infinity;
  for (const s of [p, mate, other]) expect(m.spawn(s, 'hq')).toBe(true);
  const foe = (i: number, x: number, z: number) => {
    const s = m.enemiesOf(p.team)[i];
    expect(m.spawn(s, 'hq')).toBe(true);
    s.pos.set(x, m.terrain.heightAt(x, z), z);
    s.ai!.passive = true;
    s.ai!.homeX = x;
    s.ai!.homeZ = z;
    return s;
  };
  return { m, v, p, mate, other, foe };
}

test('followers board both Kestrel doors and engage opposite sides independently during flight', () => {
  const { m, v, p, mate, other, foe } = setup('heli');
  expect(m.enterVehicle(p, v)).toBe(true);
  for (const [i, s] of [mate, other].entries()) s.pos.set(v.pos.x + (i ? 3 : -3), v.pos.y, v.pos.z);
  run(m, 2.2);
  expect([mate.seat, other.seat].sort()).toEqual([2, 3]);
  const left = v.mountAt(2)!, right = v.mountAt(3)!, pilot = v.mountAt(0)!;
  v.yaw = 0;
  v.pos.set(-120, m.terrain.heightAt(-120, 150) + 20, 150);
  v.alt = 20;
  v.speed = 5;
  const port = foe(0, -150, 150), starboard = foe(2, -75, 150);
  run(m, .4);
  expect(v.seats[2]!.ai!.mount?.target).toBe(port);
  expect(v.seats[3]!.ai!.mount?.target).toBe(starboard);
  run(m, 1.4);
  expect(left.ammo).toBeLessThan(left.capacity);
  expect(right.ammo).toBeLessThan(right.capacity);
  expect(pilot.ammo).toBe(pilot.capacity);
  expect(v.driver).toBe(p);
  expect(v.alt).toBeGreaterThan(10);
  expect(m.dismountPassengers(v)).toBe(0);
  v.lift = -1;
  run(m, 3);
  expect(m.dismountPassengers(v)).toBe(2);
  run(m, 1);
  expect(v.passengers).toBe(0);
});

test('a solo gunner handed back to AI stays seated until the unpiloted craft descends', () => {
  const { m, v, p, mate } = setup('heli');
  expect(m.enterVehicle(p, v)).toBe(true);
  m.switchSeat(p);
  v.alt = 20;
  v.pos.y += 20;
  expect(v.driver).toBeNull();
  expect(m.control.take(mate)).toBe('');
  run(m, 1);
  expect(v.alt).toBeGreaterThan(10);
  expect(p.vehicle).toBe(v);
  run(m, 5);
  expect(p.vehicle).toBeNull();
});

test.each(['heli', 'plane'] as const)('%s AI pilot can launch in flight without using the player’s gun', craft => {
  const { m, v, p, mate, foe } = craft === 'heli' ? setup('heli') : setup('rover', 'plane');
  expect(m.ai.crew(mate, v, 1)).toBe(true);
  expect(m.enterVehicle(p, v)).toBe(true);
  const pilot = v.mountAt(0)!, gun = v.mounts.find(g => g.kind === 'gun')!;
  if (p.seat !== gun.seat) m.switchSeat(p);
  expect(p.seat).toBe(gun.seat);
  v.pos.set(-120, m.terrain.heightAt(-120, 150), 150);
  v.yaw = -Math.PI / 2;
  foe(0, -50, 150);
  run(m, 1.5);
  expect(pilot.ammo).toBe(pilot.capacity);
  v.pos.y += 20;
  v.alt = 20;
  run(m, 1.8);
  expect(pilot.ammo).toBeLessThan(pilot.capacity);
  expect(gun.ammo).toBe(gun.capacity);
  expect(v.driver).toBe(mate);
  expect(v.seats[gun.seat]).toBe(p);
});

test('a mounted ground crew waits for visibility and gives up control on a seat swap', () => {
  const { m, v, p, mate, foe } = setup('rover');
  v.pos.set(-120, m.terrain.heightAt(-120, valleyMeadowZ), valleyMeadowZ);
  v.yaw = -Math.PI / 2;
  expect(m.enterVehicle(p, v)).toBe(true);
  expect(m.enterVehicle(mate, v)).toBe(true);
  const gun = v.mountAt(mate.seat)!;
  foe(0, -85, valleyMeadowZ);
  m.smokes.push({ id: 1, x: -105, y: v.pos.y + 1, z: valleyMeadowZ, r: 10, life: 10 });
  run(m, 1.8);
  expect(gun.ammo).toBe(gun.capacity);
  m.smokes.length = 0;
  run(m, 1.5);
  expect(gun.ammo).toBeLessThan(gun.capacity);
  m.switchSeat(p);
  const ammo = gun.ammo;
  run(m, 1.2);
  expect(gun.ammo).toBe(ammo);
  expect(v.seats[gun.seat]).toBe(p);
  expect(v.driver).toBe(mate);
  expect(mate.ai!.mount).toBeUndefined();
});
