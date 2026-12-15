import { expect, test } from 'vitest';
import { Fighter, type MeleeEvent, type MeleeInput, type MeleeWeapon } from '../src/sim/Melee';

const dt = 1/120;
function duel(arm: MeleeWeapon = 'longsword') {
  const a = new Fighter(0, 0, arm), b = new Fighter(1, 1, 'longsword');
  b.reset(0, -1.8, Math.PI);
  const fighters = [a, b], events: MeleeEvent[] = [];
  function step(input: MeleeInput = {}, defense: MeleeInput = {}) {
    a.advance(dt, input, events);
    b.advance(dt, defense, events);
    for (const f of fighters) f.contacts(fighters, events);
  }
  function run(seconds: number, guard = false) {
    for (let tick = 0; tick < Math.round(seconds/dt); tick++) step({}, {guard});
  }
  return {a, b, fighters, events, step, run};
}

test.each([1, -1] as const)('slash from side %i sweeps across the release and never repeats or hits allies', side => {
  const {a, b, fighters, events, step, run} = duel();
  const opposite = new Fighter(2, 1, 'axe'), ally = new Fighter(3, 0, 'maul');
  b.reset(1, -1, Math.PI);
  opposite.reset(-1, -1, Math.PI);
  ally.reset(0, -1, Math.PI);
  fighters.push(opposite, ally);
  step({attack:'slash', side});
  run(.32);
  expect(events).toHaveLength(0);
  run(.7);
  expect(events.filter(e => e.kind === 'hit').map(e => e.target)).toEqual(side > 0 ? [1, 2] : [2, 1]);
  expect([b.hp, opposite.hp, ally.hp]).toEqual([100 - a.stats.damage, 100 - a.stats.damage, 100]);
});

test('thrust extends past a slash but only contacts the first opponent in its narrow line', () => {
  const {a, b, fighters, step, run} = duel();
  const near = new Fighter(2, 1, 'axe'), flank = new Fighter(3, 1, 'maul');
  b.reset(0, -2.5, Math.PI);
  near.reset(0, -2.36, Math.PI);
  flank.reset(1, -1, Math.PI);
  fighters.push(near, flank);
  step({attack:'thrust'});
  run(1);
  expect(near.hp).toBeLessThan(100);
  expect([flank.hp, b.hp]).toEqual([100, 100]);
  expect(a.stamina).toBeLessThan(100);
});

test('early guard pays pressure, a guard facing away fails and a depleted guard breaks', () => {
  for (const result of ['block', 'hit', 'break']) {
    const {a, b, events, step, run} = duel('maul');
    if (result === 'hit') b.yaw = 0;
    if (result === 'break') b.stamina = 32;
    step({attack:'overhead'}, {guard:true});
    run(.9, true);
    expect(events.map(e => e.kind)).toEqual(['swing', result]);
    if (result === 'block') {
      expect(b.hp).toBe(100);
      expect(b.stamina).toBeLessThan(100 - a.stats.pressure);
    } else if (result === 'hit') expect(b.hp).toBeLessThan(100 - a.stats.damage);
    else {
      expect(b.stamina).toBe(0);
      expect(b.hp).toBeLessThan(100);
      expect(b.phase).toBe('stagger');
    }
  }
});

test('a late guard parries and the immediate counter bypasses cost and has a shorter tell', () => {
  const {a, b, events, step, run} = duel();
  step({attack:'slash'});
  run(.36);
  run(.14, true);
  expect(events.map(e => e.kind)).toEqual(['swing', 'parry']);
  expect(a.phase).toBe('stagger');
  expect(b.riposte).toBeGreaterThan(0);
  const stamina = b.stamina;
  step({}, {guard:true, attack:'slash'});
  expect(b.counter).toBe(true);
  expect(b.remaining).toBeLessThan(b.stats.windup);
  expect(b.stamina).toBeCloseTo(stamina, 1);
  run(.4);
  expect(a.hp).toBeLessThan(100);
});

test('feint cancels only a windup and a press in recovery chains on the opposite side', () => {
  const {a, b, events, step, run} = duel();
  step({attack:'slash'});
  run(.1);
  step({feint:true});
  run(.3);
  expect(events.map(e => e.kind)).toEqual(['feint']);
  expect(b.hp).toBe(100);
  step({attack:'slash', side:1});
  run(.4);
  step({feint:true});
  run(.27);
  expect(a.phase).toBe('recover');
  step({attack:'slash'});
  run(.2);
  expect([a.phase, a.combo, a.side]).toEqual(['windup', 2, -1]);
  expect(b.hp).toBe(100 - a.stats.damage);
});

test('evade locks movement, costs stamina and cannot immediately repeat', () => {
  const {a, step, run} = duel();
  step({dodge:true, right:1});
  run(.39);
  expect(a.x).toBeGreaterThan(1.65);
  expect(a.z).toBeCloseTo(0);
  expect(a.stamina).toBeLessThan(100);
  step({dodge:true});
  expect(a.phase).toBe('idle');
  a.stamina = 0;
  step({attack:'overhead'});
  expect(a.phase).toBe('idle');
  run(1.3);
  step({dodge:true});
  run(.35);
  expect(a.z).toBeGreaterThan(1.65);
});

test('knockout emits once, removes further contacts and preserves the score on reset', () => {
  const {a, b, step, run, events} = duel();
  b.hp = 10;
  for (let i = 0; i < 2; i++) { step({attack:'slash'}); run(1.3); }
  expect(events.map(e => e.kind)).toEqual(['swing', 'hit', 'ko', 'swing']);
  expect([b.phase, b.hp, b.progress]).toEqual(['down', 0, 1]);
  a.reset(0, 0, 0);
  expect(a.kos).toBe(1);
});
