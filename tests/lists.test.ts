import { expect, test } from 'vitest';
import { Lists } from '../src/sim/Lists';

test('the player takes the middle blue slot and inputs wait for the bell', () => {
  const m = new Lists('axe', 45);
  const f = m.player!;
  expect(m.fighters).toHaveLength(10);
  expect([m.alive(0), m.alive(1), f.id, f.team, f.weapon]).toEqual([5, 5, 0, 0, 'axe']);
  const start = f.z;
  m.step(3, {attack:'slash', forward:1, yaw:.1});
  expect([m.phase, f.phase, f.z, f.yaw]).toEqual(['fight', 'idle', start, .1]);
  m.step(1/240, {attack:'overhead'});
  m.step(1/240);
  expect([f.phase, f.strike]).toEqual(['windup', 'overhead']);
  m.step(.2, {forward:1});
  expect(f.z).toBeLessThan(start);
});

test('elimination resets bodies, time compares health, two wins settle the match', () => {
  const m = new Lists('maul', 5);
  m.step(3);
  for (const f of m.fighters) if (f.team) f.hp = 0;
  m.step(.05);
  expect([m.phase, m.winner, m.score]).toEqual(['break', 0, [1, 0]]);
  const player = m.player!;
  m.step(4);
  expect(m.player).toBe(player);
  expect([m.phase, m.round, m.alive(1)]).toEqual(['ready', 2, 5]);
  m.step(3);
  m.fighters[7].hp = 48;
  m.time = .01;
  m.step(.5);
  expect([m.phase, m.winner, m.score]).toEqual(['over', 0, [2, 0]]);
  expect(m.step(10)).toEqual([]);
  expect(m.score).toEqual([2, 0]);
});

test('a seated match plays to completion unaided at different frame rates', () => {
  const a = new Lists(null, 98), b = new Lists(null, 98);
  expect(a.player).toBeNull();
  const events = [];
  for (let second = 0; second < 260 && a.phase !== 'over'; second++) {
    for (let frame = 0; frame < 30; frame++) events.push(...a.step(1/30));
    for (let frame = 0; frame < 144; frame++) b.step(1/144, {attack:'slash', forward:1, guard:true});
    expect(a.fighters.every(f => Math.abs(f.x) <= 10 && Math.abs(f.z) <= 8 && f.hp >= 0 && f.stamina >= 0)).toBe(true);
    expect(a.fighters.map(f => [f.hp, f.x, f.z])).toEqual(b.fighters.map(f => [f.hp, f.x, f.z]));
  }
  expect(a.phase).toBe('over');
  expect(a.winner).not.toBeNull();
  expect(Math.max(...a.score)).toBe(2);
  expect(a.score).toEqual(b.score);
  const kinds = new Set(events.map(e => e.kind));
  for (const k of ['swing', 'hit', 'ko', 'block', 'parry', 'dodge']) expect(kinds.has(k)).toBe(true);
  expect(a.fighters.reduce((n, f) => n + f.kos, 0)).toBe(events.filter(e => e.kind === 'ko').length);
});
