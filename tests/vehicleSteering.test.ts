import { expect, it } from 'vitest';
import { DEFAULT_BATTLE } from '../src/config';
import { Match } from '../src/sim/Match';
import { ColliderWorld } from '../src/world/Colliders';
import { DynamicWorld } from '../src/world/Dynamic';
import { MAP_HALF, setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { run, seed } from './harness';

function lane() {
  seed(41);
  setActiveMap(MAPS.valley);
  const terrain = new Terrain(), col = new ColliderWorld();
  terrain.heightAt = () => 4;
  const m = new Match(terrain, col, new NavGrid(), {
    playerTeam: 0, playerClass: 'rifleman', training: true, battle: { ...DEFAULT_BATTLE, map: 'valley' },
  }, [{ type: 'tank', x: 0, z: 5, yaw: 0, team: 0 }], new DynamicWorld());
  const v = m.vehicles[0];
  m.spawn(m.player, 'hq');
  expect(m.enterVehicle(m.player, v)).toBe(true);
  return { m, v, col };
}

it.each([1, -1])('lets a driver steer away from a wall in gear %i without turning for them', gear => {
  const { m, v, col } = lane();
  col.addBox(0, 0, 10, .1, 0, 4, 8);
  v.pos.z *= gear;
  v.throttle = gear;
  run(m, 2);
  expect(v.yaw).toBe(0);
  expect(v.pos.x).toBe(0);
  v.steerIn = 1;
  run(m, 1);
  expect(v.yaw * gear).toBeGreaterThan(.5);
  expect(v.pos.x).toBeLessThan(-.1);
  expect(v.pos.z * gear).toBeGreaterThan(v.spec.hx);
});

it.each([.05, 1 / 60])('clears a narrow obstacle without crossing it at step %f', dt => {
  const { m, v, col } = lane();
  col.addCyl(0, 0, .4, 4, 8);
  v.throttle = 1;
  run(m, 2, dt);
  expect(v.pos.z).toBeGreaterThan(4);
  v.steerIn = 1;
  run(m, 1.2, dt);
  v.steerIn = 0;
  run(m, 2, dt);
  expect(v.pos.x).toBeLessThan(-v.spec.hx - .4);
  expect(v.pos.z).toBeLessThan(0);
  expect(v.blockedT).toBe(0);
});

it('gives a slow vehicle steering at the map edge and releases the assist when braking', () => {
  const { m, v } = lane();
  v.pos.z = -MAP_HALF + 4;
  v.mob = .2;
  v.throttle = 1;
  run(m, 1);
  v.steerIn = -1;
  run(m, 1);
  expect(v.yaw).toBeLessThan(-.4);
  expect(v.pos.z).toBe(-MAP_HALF + 4);
  v.braking = true;
  run(m, 1);
  expect(v.blockedT).toBe(0);
  const heading = v.yaw;
  run(m, 1);
  expect(v.yaw).toBe(heading);
  expect(v.speed).toBe(0);
});
