import { expect, onTestFinished, test } from 'vitest';
import { AIState } from '../src/sim/AI';
import type { Match } from '../src/sim/Match';
import { cleanup, match, run, seed, world } from './harness';

function fieldSquad() {
  const w = world('valley');
  seed(173);
  // A single objective east of the squad, with HQ to the west. Keep other
  // units out so the two directions are unambiguous throughout the test.
  const m = match(w, { mode: 'koth', teamSize: 6, squadSize: 6, vehicles: false, events: false });
  onTestFinished(() => cleanup(w, m));
  for (const enemy of m.teams[1]) enemy.respawnT = Infinity;
  m.squad.forEach((s, i) => {
    expect(m.spawn(s, 'hq')).toBe(true);
    const [x, z] = m.nav.nearestFree(-145, (i - 2) * 3);
    s.pos.set(x, m.terrain.heightAt(x, z), z);
  });
  run(m, 2);
  return { m, p: m.player, mates: m.squad.filter(s => s.ai) };
}

function respawnAtHQ(m: Match) {
  m.kill(m.player);
  run(m, m.player.respawnT + .1);
  expect(m.deployPlayer('hq')).toBe(true);
  expect(m.squad.filter(s => s.ai).every(s => s.dist2(m.player) > 70 ** 2)).toBe(true);
}

test.each(['follow', 'regroup'] as const)('a remote respawn releases %s until a new recall', order => {
  const { m, p, mates } = fieldSquad();
  m.giveOrder(order);
  respawnAtHQ(m);
  const start = mates.map(s => s.pos.x);
  run(m, 4);
  expect(m.order.type).toBe('none');
  for (const s of mates) {
    expect(s.ai!.order).toBe('none');
    expect(s.ai!.state).not.toBe(AIState.Follow);
  }
  expect(mates.filter((s, i) => s.pos.x > start[i] + 4).length).toBeGreaterThan(mates.length / 2);

  const before = mates.map(s => s.pos.distanceTo(p.pos));
  m.giveOrder(order);
  run(m, 4);
  for (const s of mates) {
    expect(s.ai!.order).toBe(order);
    expect(s.ai!.state).toBe(AIState.Follow);
  }
  expect(mates.filter((s, i) => s.pos.distanceTo(p.pos) < before[i] - 4).length).toBeGreaterThan(mates.length / 2);
});

test('medic and supply requests from a previous life expire even on immediate respawn', () => {
  const { m, p, mates } = fieldSquad();
  m.request('medic');
  m.request('ammo');
  expect(mates.filter(s => s.ai!.assist === p)).toHaveLength(2);
  m.kill(p);
  expect(m.spawn(p, 'hq')).toBe(true);
  run(m, 1);
  for (const s of mates) {
    expect(s.ai!.assist).toBeNull();
    expect(s.ai!.state).not.toBe(AIState.Follow);
  }
});

test('leaving HQ with one reinforcement does not recall the survivors in the field', () => {
  const { m, p, mates } = fieldSquad();
  respawnAtHQ(m);
  const reinforcement = mates[0];
  m.kill(reinforcement);
  expect(m.spawn(reinforcement, 'hq')).toBe(true);
  reinforcement.pos.copy(p.pos).z += 2;
  run(m, 2);
  p.pos.x += 12;
  reinforcement.pos.copy(p.pos).z += 2;
  run(m, .5);
  expect(m.order.type).toBe('none');
  for (const s of mates.slice(1)) expect(s.ai!.order).toBe('none');

  for (const s of mates.slice(1)) m.kill(s);
  run(m, .5);
  expect(m.order.type).toBe('follow');
  expect(reinforcement.ai!.order).toBe('follow');
});

test('finishing a tactical route after respawn returns the squad to independent play', () => {
  const { m, p, mates } = fieldSquad();
  const route = m.commanders[p.team].orderSquad(p.squad, 'attack', 0)!;
  respawnAtHQ(m);
  expect(m.order.type).toBe('attack');
  m.objectives[0].owner = p.team;
  run(m, 1);
  expect(route.state).toBe('complete');
  expect(m.order.type).toBe('none');
  for (const s of mates) expect(s.ai!.order).toBe('none');
});

test('walking back to a free squadmate restores follow without recalling a fireteam holding elsewhere', () => {
  const { m, p, mates } = fieldSquad();
  m.giveOrder('hold', -145, 15, -1, 1);
  respawnAtHQ(m);
  const free = mates.filter(s => s.fireteam === 0);
  const holding = mates.filter(s => s.fireteam === 1);
  expect(holding.length).toBeGreaterThan(0);
  expect(free[0].ai!.order).toBe('none');
  p.pos.copy(free[0].pos).x -= 2;
  run(m, 1);
  expect(m.order.type).toBe('follow');
  for (const s of free) expect(s.ai!.order).toBe('follow');
  for (const s of holding) expect(s.ai).toMatchObject({ order: 'hold', ox: -145, oz: 15 });
});

test('a standing position order survives respawn and rejoining the squad', () => {
  const { m, p, mates } = fieldSquad();
  m.giveOrder('defend', -145, 0);
  respawnAtHQ(m);
  p.pos.copy(mates[0].pos).x -= 2;
  run(m, 1);
  expect(m.order).toMatchObject({ type: 'defend', x: -145, z: 0 });
  for (const s of mates) expect(s.ai).toMatchObject({ order: 'defend', ox: -145, oz: 0 });
});

test('being downed and revived keeps the squad together', () => {
  const { m, p, mates } = fieldSquad();
  m.damage(p, 150, null);
  expect(p.state).toBe('down');
  run(m, .5);
  expect(m.order.type).toBe('follow');
  m.revive(p, mates.find(s => s.cls === 'medic')!);
  expect(p.state).toBe('alive');
  expect(m.order.type).toBe('follow');
  for (const s of mates) expect(s.ai!.order).toBe('follow');
});
