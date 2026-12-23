import { expect, it } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { Match } from '../src/sim/Match';
import { parkOrRequest } from '../src/sim/VehicleActions';
import { ColliderWorld } from '../src/world/Colliders';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { cleanup, match, run, seed, world } from './harness';

it.each([
  { start: 'parking bay', dt: .05 },
  { start: 'parking bay', dt: 1 / 60 },
  { start: 'sandbags', dt: .05 },
])('gets the Broken Coast tank from the $start to Fishing Village at step $dt', ({ start, dt }) => {
  seed(84);
  const w = world('coast'), m = match(w, {teamSize: 6, events: false});
  for (const s of m.soldiers) s.respawnT = Infinity;
  const driver = m.squad[1], v = m.vehicles.find(v => v.team === 0 && v.type === 'tank')!;
  // A low barricade between the two axles can block both gears.
  if (start === 'sandbags') v.pos.set(-238, m.terrain.heightAt(-238, -2), -2);
  m.spawn(driver, 'hq');
  expect(m.ai.crew(driver, v, 2)).toBe(true);
  const goal = m.objectives[2].def, origin = v.pos.clone();
  run(m, 30, dt);
  expect(v.pos.x - origin.x).toBeGreaterThan(18);
  run(m, 75, dt);
  expect(v.driver?.id).toBe(driver.id);
  expect(v.ai?.goal).toBe(2);
  expect(Math.hypot(goal.x - v.pos.x, goal.z - v.pos.z)).toBeLessThan(goal.r + 38);
  cleanup(w, m);
});

// A road blocked by a parked vehicle that isn't part of the navigation grid.
function traffic(type: 'rover' | 'tank' = 'rover', oncoming = false) {
  seed(13);
  setActiveMap(MAPS.valley);
  const terrain = new Terrain();
  terrain.heightAt = () => 4;
  const m = new Match(terrain, new ColliderWorld(), new NavGrid(), {
    playerTeam: 0, playerClass: 'rifleman', training: false,
    battle: { ...DEFAULT_BATTLE, map: 'valley', events: false, teamSize: 12 },
  }, [
    { type, x: 0, z: 5, yaw: 0, team: 0 },
    oncoming ? { type: 'rover', x: 0, z: -8, yaw: Math.PI, team: 0 } :
      { type: 'truck', x: 0, z: -1, yaw: 0, team: 0 },
  ]);
  for (const s of m.soldiers) s.respawnT = Infinity;
  const [v, parked] = m.vehicles, driver = m.squad[1];
  m.objectives[2].def = { ...m.objectives[2].def, x: 0, z: -180 };
  m.spawn(driver, 'hq');
  expect(m.ai.crew(driver, v, 2)).toBe(true);
  return { m, v, parked };
}

it('passes a parked truck with someone behind the rover, preserving both clearances', () => {
  const { m, v, parked } = traffic();
  m.spawn(m.player, 'hq');
  m.player.pos.set(0, 4, 8);
  let clearance = Infinity;
  for (let i = 0; i < 400 && v.pos.z > -30; i++) {
    m.update(.05);
    const dx = Math.max(0, Math.abs(v.pos.x - parked.pos.x) - parked.spec.hx);
    const dz = Math.max(0, Math.abs(v.pos.z - parked.pos.z) - parked.spec.hz);
    clearance = Math.min(clearance, Math.hypot(dx, dz));
  }
  expect(v.pos.z).toBeLessThan(-25);
  expect(clearance).toBeGreaterThan(v.spec.hx);
  expect(parked.pos.z).toBe(-1);
  expect(m.player.pos.z).toBe(8);
});

it('honors a passenger stop and then resumes the trip', () => {
  const { m, v } = traffic();
  m.spawn(m.player, 'hq');
  expect(m.enterVehicle(m.player, v)).toBe(true);
  expect(parkOrRequest(m, m.player)).toContain('Stopping');
  run(m, 5);
  expect(v.pos.z).toBe(5);
  expect(v.ai?.fails).toBe(0);
  run(m, 15);
  expect(v.pos.z).toBeLessThan(-25);
});

it('takes the open side of a shore road without reversing into the water', () => {
  const { m, v } = traffic();
  m.terrain.heightAt = (_, z) => z > 7.5 ? -3 : 4;
  let furthest = v.pos.z;
  for (let i = 0; i < 400 && v.pos.z > -30; i++) {
    m.update(.05);
    furthest = Math.max(furthest, v.pos.z);
  }
  expect(furthest).toBeLessThan(7.5);
  expect(v.pos.z).toBeLessThan(-25);
});

it('keeps limping forward on an open road with no fuel', () => {
  const { m, v, parked } = traffic('tank');
  parked.pos.x = 40;
  m.battle.fuel = true;
  v.fuel = 0;
  run(m, 10);
  expect(v.ai?.fails).toBe(0);
  expect(v.pos.z).toBeLessThan(-4);
});

it('lets two oncoming drivers pass instead of mirroring each other into another jam', () => {
  const { m, v, parked: other } = traffic('rover', true);
  const driver = m.squad[2];
  m.objectives[1].def = { ...m.objectives[1].def, x: 0, z: 190 };
  m.spawn(driver, 'hq');
  expect(m.ai.crew(driver, other, 1)).toBe(true);
  let clearance = Infinity;
  for (let i = 0; i < 500 && v.pos.z > -40; i++) {
    m.update(.05);
    clearance = Math.min(clearance, v.pos.distanceTo(other.pos));
  }
  expect(clearance).toBeGreaterThan(2 * v.spec.hx);
  expect(v.pos.z).toBeLessThan(-25);
  expect(other.pos.z).toBeGreaterThan(20);
});
