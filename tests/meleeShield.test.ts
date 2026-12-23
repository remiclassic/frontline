import { expect, test } from 'vitest';
import { Fighter, SHIELD_BASH, type MeleeEvent, type MeleeInput, type Shield } from '../src/sim/Melee';

const dt = 1/120;
function duel(left: Shield, right: Shield, gap = 1.2) {
  const a = new Fighter(0, 0, 'sabre', left), b = new Fighter(1, 1, 'sabre', right);
  b.reset(0, -gap, Math.PI);
  const events: MeleeEvent[] = [], all = [a, b];
  function step(input: MeleeInput = {}, defense: MeleeInput = {}) {
    a.advance(dt, input, events);
    b.advance(dt, defense, events);
    for (const fighter of all) fighter.contacts(all, events);
  }
  function run(seconds: number, guard = false) {
    for (let n = 0; n < Math.round(seconds/dt); n++) step({}, {guard});
  }
  return {a, b, step, run, events};
}

test('only sabres can equip a shield and a bash requires guard and stamina', () => {
  for (const arm of ['longsword', 'axe', 'maul'] as const) {
    expect(new Fighter(0, 0, arm, 'kite').shield).toBe('none');
  }
  const {a, b, step} = duel('buckler', 'none');
  step({bash:true}, {guard:true, bash:true});
  expect([a.phase, a.bashing, b.phase, b.bashing]).toEqual(['idle', false, 'guard', false]);
  a.stamina = SHIELD_BASH.cost - 1;
  step({guard:true, bash:true});
  expect(a.phase).toBe('guard');
  expect(a.bashing).toBe(false);
  a.stamina = 100;
  step({bash:true});
  expect(a.bashing).toBe(true);
  expect(a.phase).toBe('windup');
});

test('the buckler extends timed parries at the expense of side coverage', () => {
  function catchSlash(shield: Shield, turn: number) {
    const {a, b, step, run} = duel('none', shield, 1.5);
    b.yaw += turn;
    step({attack:'slash', side:-1});
    run(.12);
    run(.30, true);
    return {a, b};
  }
  const {a, b} = catchSlash('buckler', 0);
  expect(a.impact).toMatchObject({kind:'recoil', strike:'slash', side:-1, strength:1});
  expect(b.impact).toMatchObject({kind:'parry', strike:'slash', side:-1});
  expect(b.riposte).toBeGreaterThan(0);
  expect(catchSlash('none', 0).b.impact?.kind).toBe('block');
  expect(catchSlash('none', 1.15).b.impact?.kind).toBe('block');
  expect(catchSlash('buckler', 1.15).b.impact?.kind).toBe('hit');
});

test('the kite covers more of the front and absorbs more pressure but guarding is slower and costs stamina', () => {
  function defend(shield: Shield, turn = 0) {
    const {b, step, run} = duel('none', shield, 1.5);
    b.stamina = 14;
    b.yaw += turn;
    step({attack:'slash'}, {guard:true});
    run(.42, true);
    return b;
  }
  expect(defend('none').impact?.kind).toBe('break');
  expect(defend('kite').impact?.kind).toBe('block');
  expect(defend('none', 1.41).impact?.kind).toBe('hit');
  expect(defend('kite', 1.41).impact?.kind).toBe('block');
  expect(defend('kite', Math.PI).impact?.kind).toBe('hit');
  const {a, b, step} = duel('kite', 'none');
  for (let n = 0; n < 60; n++) step({guard:true, right:1}, {guard:true, right:1});
  expect(a.stamina).toBeLessThan(b.stamina);
  expect(a.x).toBeLessThan(Math.abs(b.x));
});

test('a guard and bash press on the same tick delivers one short shove with its own telegraph', () => {
  const {a, b, step, run, events} = duel('kite', 'none');
  step({guard:true, bash:true});
  expect([a.bashing, a.side, a.strike, a.reach]).toEqual([true, -1, 'thrust', SHIELD_BASH.reach]);
  expect(a.stamina).toBe(100 - SHIELD_BASH.cost);
  run(.21);
  expect(events).toEqual([]);
  run(.13);
  expect([a.phase, a.bashing, b.phase]).toEqual(['release', true, 'stagger']);
  expect(b.hp).toBe(100 - SHIELD_BASH.damage);
  expect(b.impact).toMatchObject({kind:'bash', side:-1, strike:'thrust'});
  run(.22);
  expect([a.phase, a.bashing]).toEqual(['recover', true]);
  expect(b.z).toBeLessThan(-1.7);
  run(.4);
  expect([a.phase, a.bashing]).toEqual(['idle', false]);
  expect(events.map(e => e.kind)).toEqual(['swing', 'hit']);
  const far = duel('buckler', 'none', 1.6);
  far.step({guard:true, bash:true});
  far.run(1);
  expect(far.events.map(e => e.kind)).toEqual(['swing']);
});

test('guarded bashes recoil, a depleted guard breaks and feints cancel the shove', () => {
  const blocked = duel('buckler', 'none');
  blocked.step({guard:true, bash:true}, {guard:true});
  blocked.run(.35, true);
  expect(blocked.a.impact).toMatchObject({kind:'recoil', strike:'thrust', side:-1, forward:1});
  expect(blocked.b.impact?.kind).toBe('block');
  expect(blocked.b.hp).toBe(100);
  const depleted = duel('kite', 'none');
  depleted.b.stamina = 20;
  depleted.step({guard:true, bash:true}, {guard:true});
  depleted.run(.35, true);
  expect(depleted.b.impact).toMatchObject({kind:'break', strength:1});
  expect(depleted.b.stamina).toBe(0);
  const canceled = duel('kite', 'none');
  canceled.step({guard:true, bash:true});
  canceled.step({feint:true});
  canceled.run(1);
  expect(canceled.a.bashing).toBe(false);
  expect(canceled.b.impact).toBeNull();
});

test('traded strikes keep both releases and record incoming directions in the local frame until reset', () => {
  const {a, b, step, run} = duel('kite', 'buckler', 1.5);
  b.yaw += .25;
  step({attack:'slash', side:-1}, {attack:'slash', side:1});
  run(.45);
  expect([a.phase, b.phase]).toEqual(['release', 'release']);
  expect(a.impact).toMatchObject({kind:'hit', strike:'slash', side:1});
  expect(b.impact).toMatchObject({kind:'hit', strike:'slash', side:-1});
  for (const [victim, other] of [[a,b],[b,a]]) {
    const impact = victim.impact!;
    expect(impact.forward).toBeGreaterThan(.9);
    expect(Math.hypot(impact.right, impact.forward)).toBeCloseTo(1);
    expect(Math.sign(impact.right)).toBe(Math.sign((other.x-victim.x)*Math.cos(victim.yaw) -
      (other.z-victim.z)*Math.sin(victim.yaw)));
    const age = impact.age;
    victim.settle(.1);
    expect(impact.age).toBeCloseTo(age + .1);
  }
  a.reset(0, 0, 0);
  expect(a.impact).toBeNull();
  expect(a.bashing).toBe(false);
  expect(a.shield).toBe('kite');
});
