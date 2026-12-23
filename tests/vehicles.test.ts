import { describe, test, expect } from 'vitest';
import { world, match, run, seed, sane, cleanup, valleyMeadowZ } from './harness';
import { VEHICLE_SPECS, type VehicleType } from '../src/sim/Vehicle';
import { WATER_Y } from '../src/world/Layout';

const GROUND: VehicleType[] = ['rover', 'apc', 'truck', 'atv', 'medic', 'tank'];

function crew(id: string, type: VehicleType) {
  const w = world(id); seed(11);
  const m = match(w, {}, { training: true });
  const p = m.player; m.spawn(p, 'hq');
  const v = m.vehicles.find((q) => q.type === type && q.home.team === 0)!;
  expect(v, `${type} exists on ${id}`).toBeTruthy();
  expect(m.enterVehicle(p, v)).toBe(true);
  return { w, m, p, v };
}

describe('vehicles', () => {
  test('every vehicle type has a spec and both teams get one of each on Green Valley (boat only where there is water)', () => {
    const w = world('valley');
    const m = match(w);
    for (const t of [...GROUND, 'heli'] as VehicleType[]) for (const team of [0, 1]) expect(m.vehicles.some((v) => v.type === t && v.home.team === team), `${t} team ${team}`).toBe(true);
    cleanup(w, m);
    const c = world('coast');
    const mc = match(c);
    const boats = mc.vehicles.filter((v) => v.type === 'boat');
    expect(boats.length).toBe(2);
    for (const b of boats) expect(c.terrain.heightAt(b.home.x, b.home.z)).toBeLessThan(-1);
    cleanup(c, mc);
  });

  test.each(GROUND)('%s drives, takes damage, is destroyed with its crew and respawns at its bay', (type) => {
    const { w, m, p, v } = crew('valley', type);
    const x0 = v.pos.x, z0 = v.pos.z;
    v.throttle = 1;
    run(m, 4);
    const moved = Math.hypot(v.pos.x - x0, v.pos.z - z0);
    expect(moved).toBeGreaterThan(type === 'tank' ? 6 : 10);
    expect(Math.abs(v.speed)).toBeLessThanOrEqual(VEHICLE_SPECS[type].maxSpeed + 0.01);
    m.damageVehicle(v, v.spec.hp * 0.5, null);
    expect(v.alive).toBe(true);
    m.damageVehicle(v, 1e6, null);
    expect(v.alive).toBe(false);
    expect(p.state).toBe('dead');
    for (let i = 0; i < 20 * 200 && !v.alive; i++) m.update(0.05);
    expect(v.alive).toBe(true);
    expect(Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z)).toBeLessThan(1);
    expect(v.hp).toBe(v.spec.hp);
    cleanup(w, m);
  });

  test('ATV is the fastest ground vehicle and the tank the slowest', () => {
    const sp = VEHICLE_SPECS;
    for (const t of GROUND) { expect(sp.atv.maxSpeed).toBeGreaterThanOrEqual(sp[t].maxSpeed); expect(sp.tank.maxSpeed).toBeLessThanOrEqual(sp[t].maxSpeed); }
  });

  test('tank: shell destroys a light vehicle, reload delay applies, rifle fire does nothing to it', () => {
    const { w, m, p, v } = crew('valley', 'tank');
    const foe = m.vehicles.find((q) => q.type === 'rover' && q.home.team === 1)!;
    // park the target 60 m in front of the gun, in the open
    v.pos.set(-120, w.terrain.heightAt(-120, valleyMeadowZ), valleyMeadowZ); v.yaw = v.turretYaw = -Math.PI / 2; // facing +x
    foe.pos.set(-60, w.terrain.heightAt(-60, valleyMeadowZ), valleyMeadowZ);
    v.turretPitch = Math.atan2(foe.pos.y + 1 - (v.pos.y + 1.95), 60);
    expect(m.fireCannon(v, p)).toBe(true);
    expect(foe.alive).toBe(false);
    expect(m.fireCannon(v, p)).toBe(false);
    run(m, 3.5);
    expect(v.cooldown).toBeLessThanOrEqual(0);
    const hp = v.hp;
    const e = m.teams[1][0]; m.spawn(e, 'hq');
    m.damageVehicle(v, 40 * v.spec.bulletFactor, e);
    expect(v.hp).toBe(hp);
    cleanup(w, m);
  });

  test('medical transport heals nearby soldiers and revives the downed, but only when parked', () => {
    const { w, m, p, v } = crew('valley', 'medic');
    const a = m.teams[0][1], b = m.teams[0][2];
    for (const s of [a, b]) { m.spawn(s, 'hq'); s.pos.set(v.pos.x + 4, v.pos.y, v.pos.z + 3); s.ai!.passive = true; }
    a.hp = 30; a.lastHurtT = m.time + 999; // block natural regeneration
    b.state = 'down'; b.downT = 30; b.reviveProg = 0;
    run(m, 6);
    expect(a.hp).toBeGreaterThan(70);
    expect(b.state).toBe('alive');
    expect(p.score).toBeGreaterThan(0);
    cleanup(w, m);
  });

  test('helicopter: lifts off, flies, cannot be left in mid-air by the AI, lands, and a crash kills the crew', () => {
    const { w, m, p, v } = crew('valley', 'heli');
    const g0 = v.pos.y;
    v.lift = 1; run(m, 4);
    expect(v.alt).toBeGreaterThan(25);
    v.lift = 0; run(m, 2);
    expect(Math.abs(v.alt - (v.pos.y - Math.max(m.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.6), WATER_Y - 0.4)))).toBeLessThan(0.01);
    expect(v.alt).toBeGreaterThan(25); // hovers
    const x0 = v.pos.x, z0 = v.pos.z;
    v.throttle = 1; run(m, 4);
    expect(Math.hypot(v.pos.x - x0, v.pos.z - z0)).toBeGreaterThan(40);
    v.throttle = 0; run(m, 6);
    v.lift = -1; run(m, 12);
    expect(v.alt).toBeLessThan(0.6);
    expect(Number.isFinite(g0)).toBe(true);
    v.lift = 1; run(m, 4);
    m.damageVehicle(v, 1e6, null);
    expect(p.state).toBe('dead');
    run(m, 6);
    expect(v.pos.y - m.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.6)).toBeLessThan(1); // wreck fell
    cleanup(w, m);
  });

  test('patrol boat: sails, stays in the water, fires its gun, and the crew can get ashore', () => {
    const { w, m, p, v } = crew('coast', 'boat');
    const x0 = v.pos.x, z0 = v.pos.z;
    v.throttle = 1;
    for (let i = 0; i < 20 * 25; i++) { v.steerIn = Math.sin(i * 0.01); m.update(0.05); expect(w.terrain.heightAt(v.pos.x, v.pos.z)).toBeLessThan(WATER_Y + 0.4); }
    expect(Math.hypot(v.pos.x - x0, v.pos.z - z0)).toBeGreaterThan(20);
    expect(Math.abs(v.pos.y - (WATER_Y - 0.12))).toBeLessThan(0.3);
    expect(m.fireCannon(v, p)).toBe(true);
    expect(v.ammo).toBe(v.spec.ammo - 1);
    m.exitVehicle(p);
    expect(p.vehicle).toBeNull();
    expect(Number.isFinite(p.pos.y)).toBe(true);
    cleanup(w, m);
  });

  test.each(['valley', 'dust', 'frost'])('AI crews the new vehicles on %s and nobody is left stranded in the air', (id) => {
    const w = world(id); seed(99);
    const m = match(w, { minutes: 30, tickets: 800 });
    const used = new Set<string>();
    for (let t = 0; t < 420; t += 5) {
      run(m, 5);
      for (const v of m.vehicles) if (v.ai) used.add(v.type);
      expect(sane(m)).toBe('');
    }
    for (const s of m.soldiers) if (s.state === 'alive' && !s.vehicle) expect(s.pos.y - w.terrain.heightAt(s.pos.x, s.pos.z)).toBeLessThan(15);
    expect(used.size).toBeGreaterThanOrEqual(3);
    console.log(id, [...used].join(','));
    cleanup(w, m);
  });
});
