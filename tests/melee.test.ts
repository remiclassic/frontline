import { expect, test } from 'vitest';
import { Fighter, type MeleeEvent, type MeleeInput, type MeleeWeapon, type Strike } from '../src/sim/Melee';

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

function chainDelay(arm: MeleeWeapon, first: Strike, next: Strike, side?: -1 | 1, miss = false) {
  const {a, b, step, run} = duel(arm);
  if (miss) b.z = -6;
  step({attack:first});
  run(a.remaining + a.stats.release * .38);
  expect(a.phase).toBe('release');
  step({attack:next, side});
  let recovery = 0;
  for (let i = 0; i < 120 && a.combo < 2; i++) {
    if (a.phase === 'recover') recovery += dt;
    step();
  }
  expect([a.combo, a.strike, a.phase]).toEqual([2, next, 'windup']);
  expect(a.side).toBe(side ?? -1);
  return recovery;
}

test('a press at contact survives recovery and rewards a different rhythm for each weapon', () => {
  expect(chainDelay('sabre', 'slash', 'slash')).toBeLessThan(chainDelay('sabre', 'slash', 'slash', 1));
  expect(chainDelay('longsword', 'slash', 'thrust')).toBeLessThan(chainDelay('longsword', 'slash', 'slash'));
  expect(chainDelay('axe', 'slash', 'overhead')).toBeLessThan(chainDelay('axe', 'slash', 'slash'));
  expect(chainDelay('maul', 'overhead', 'slash')).toBeLessThan(chainDelay('maul', 'overhead', 'slash', -1, true));
});

test('the last press selects one follow-up and three attacks finish the chain', () => {
  const {a, step, run, events} = duel('sabre');
  step({attack:'slash'});
  run(.39);
  step({attack:'thrust'});
  step({attack:'overhead', side:1});
  run(.31);
  expect([a.strike, a.combo, a.side]).toEqual(['overhead', 2, 1]);
  run(a.remaining + .12);
  step({attack:'slash'});
  run(.31);
  expect([a.strike, a.combo, a.side]).toEqual(['slash', 3, -1]);
  run(a.remaining + .13);
  step({attack:'slash'});
  run(.7);
  expect(a.phase).toBe('idle');
  expect(events.filter(e => e.kind === 'swing')).toHaveLength(3);
});

test('a fresh guard cancels the queued follow-up and a buffered evade remembers tap direction', () => {
  const {a, step, run} = duel('maul');
  step({attack:'slash'});
  run(.65);
  step({attack:'thrust'});
  for (let i = 0; i < 80; i++) step({guard:true});
  expect(a.phase).toBe('recover');
  step({dodge:true, right:-1});
  run(.14);
  expect(a.phase).toBe('dodge');
  expect(a.vx).toBeLessThan(0);
  expect(a.stamina).toBeCloseTo(100 - a.stats.cost - 24, 0);
});

test('movement during the same release reflects weight, strike and retreat intent', () => {
  function travel(arm: MeleeWeapon, attack: Strike, forward = 0) {
    const a = new Fighter(0, 0, arm);
    a.advance(dt, {attack}, []);
    let lateral = 0;
    for (let n = 0; n < 160 && a.phase !== 'recover'; n++) {
      a.advance(dt, {right:1, forward}, []);
      if (a.phase === 'release' && a.progress >= .5 && !lateral) lateral = a.vx;
    }
    return {lateral, drive:-a.z};
  }
  const light = travel('sabre','slash'), heavy = travel('maul','slash');
  expect(light.lateral).toBeGreaterThan(heavy.lateral + .8);
  expect(travel('longsword','thrust').drive).toBeGreaterThan(travel('sabre','thrust').drive);
  expect(travel('axe','slash').drive).toBeGreaterThan(light.drive);
  expect(travel('maul','overhead').drive).toBeGreaterThan(heavy.drive);
  expect(travel('longsword','thrust',-1).drive).toBeLessThan(0);
});
