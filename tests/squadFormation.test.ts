import { expect, onTestFinished, test } from 'vitest';
import { DEFAULT_BATTLE, MAX_SQUAD_SIZE } from '../src/config';
import { Match } from '../src/sim/Match';
import { ColliderWorld } from '../src/world/Colliders';
import { setActiveMap } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import { NavGrid } from '../src/world/NavGrid';
import { Terrain } from '../src/world/Terrain';
import { run, seed } from './harness';

// An open strip with real steering, collision, stamina and foot motion.
function field(size: number) {
  seed(236);
  setActiveMap(MAPS.valley);
  const terrain = new Terrain();
  terrain.heightAt = () => 4;
  const m = new Match(terrain, new ColliderWorld(), new NavGrid(), {
    playerTeam: 0, playerClass: 'rifleman', training: false,
    battle: { ...DEFAULT_BATTLE, map: 'valley', teamSize: size, squadSize: size, vehicles: false, events: false },
  }, []);
  onTestFinished(() => m.disposeBattleObjects());
  for (const s of m.teams[1]) s.respawnT = Infinity;
  for (const [i, s] of m.squad.entries()) {
    expect(m.spawn(s, 'hq')).toBe(true);
    s.pos.set(i ? (i % 2 ? -2 : 2) : 0, 4, i);
    s.yaw = 0;
  }
  return { m, p: m.player, mates: m.squad.slice(1) };
}

test('a full squad spreads ahead, alongside and behind, then settles without circling the player', () => {
  const { m, p, mates } = field(MAX_SQUAD_SIZE);
  run(m, 9);
  const ahead = mates.filter(s => s.pos.z < -3);
  expect(ahead.some(s => s.pos.x < -1.5)).toBe(true);
  expect(ahead.some(s => s.pos.x > 1.5)).toBe(true);
  expect(mates.some(s => Math.abs(s.pos.z) < 2.5)).toBe(true);
  expect(mates.some(s => s.pos.z > 2.5)).toBe(true);
  for (const s of mates) {
    expect(s.dist2(p)).toBeLessThan(11 ** 2);
    expect(mates.every(q => q === s || s.dist2(q) > 1.5 ** 2)).toBe(true);
  }
  const settled = mates.map(s => s.pos.clone());
  p.yaw = Math.PI / 2;
  m.update(.05);
  p.yaw = 0;
  run(m, 2);
  for (const [i, s] of mates.entries()) expect(s.pos.distanceTo(settled[i])).toBeLessThan(.5);
});

test.each([5.1, 7.7])('the front pair stays in view and trades the lead at %f m/s', speed => {
  const { m, p, mates: [left, right] } = field(3);
  run(m, 7);
  expect(left.pos.z).toBeLessThan(right.pos.z);
  p.speed = speed;
  let rightLeads = false;
  for (let i = 0; i < 160; i++) {
    p.pos.z -= speed * .05;
    m.update(.05);
    for (const s of [left, right]) {
      const forward = p.pos.z - s.pos.z;
      expect(forward).toBeGreaterThan(2);
      expect(Math.abs(s.pos.x)).toBeLessThan(forward);
    }
    expect(left.pos.x).toBeLessThan(-1.5);
    expect(right.pos.x).toBeGreaterThan(1.5);
    if (right.pos.z < left.pos.z - .5) rightLeads = true;
  }
  expect(rightLeads).toBe(true);
});

test('a blocked wing narrows on its own side and opens out again after a turn', () => {
  const { m, p, mates: [left, right] } = field(3);
  const wall = m.col.addBox(-3.2, -5, .7, 5, 0, 4, 7);
  run(m, 7);
  expect(left.pos.z).toBeLessThan(-3);
  expect(left.pos.x).toBeGreaterThan(-2.1);
  expect(left.pos.x).toBeLessThan(-1);
  expect(right.pos.x).toBeGreaterThan(2.5);
  m.col.remove(wall);
  p.yaw = -Math.PI / 2;
  run(m, 6);
  expect(left.pos.x).toBeGreaterThan(3);
  expect(right.pos.x).toBeGreaterThan(3);
  expect(left.pos.z).toBeLessThan(-2);
  expect(right.pos.z).toBeGreaterThan(2);
});

test('the next teammate on the same side fills an opening without the other wing crossing over', () => {
  const { m, mates: [left, right, reserve] } = field(4);
  run(m, 7);
  expect(reserve.pos.z).toBeGreaterThan(-2);
  m.kill(left);
  left.respawnT = Infinity;
  for (let i = 0; i < 80; i++) {
    m.update(.05);
    expect(right.pos.x).toBeGreaterThan(1.5);
    expect(reserve.pos.x).toBeLessThan(-1.5);
  }
  expect(reserve.pos.z).toBeLessThan(-3);
});
