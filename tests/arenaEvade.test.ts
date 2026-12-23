import { expect, test } from 'vitest';
import { Fighter, type MeleeEvent, type MeleeInput, type MeleeWeapon } from '../src/sim/Melee';

function bout(weapon: MeleeWeapon = 'longsword', gap = 1.7, hz = 120) {
  const f = new Fighter(0, 0, weapon), rival = new Fighter(5, 1, 'longsword');
  const all = [f, rival], events: MeleeEvent[] = [], dt = 1/hz;
  rival.reset(0, -gap, Math.PI);
  let frame = 0, maxSpeed = 0, maxTurn = 0;
  function step(input: MeleeInput = {}, other: MeleeInput = {}) {
    const {x, z, yaw} = f;
    rival.advance(dt, frame++ === 0 ? {attack:'slash'} : other, events);
    f.advance(dt, input, events);
    rival.contacts(all, events);
    f.contacts(all, events);
    maxSpeed = Math.max(maxSpeed, Math.hypot(f.x-x, f.z-z)/dt);
    maxTurn = Math.max(maxTurn, Math.abs(f.yaw-yaw)/dt);
  }
  function until(t: number) {
    while (frame < Math.round(t*hz)) step();
  }
  function evade(right = 0) {
    until(.4);
    step({dodge:true, right});
    until(.53);
  }
  return {f, rival, all, events, step, until, evade, bounds:() => ({maxSpeed, maxTurn})};
}

test('an early contact is passed once, preserves the swing and never attacks on its own', () => {
  const {f, rival, all, evade, events, until} = bout();
  evade();
  expect(events.map(e => e.kind)).toEqual(['swing', 'dodge', 'evade']);
  expect(events[2]).toMatchObject({source:rival.id, target:f.id, damage:0});
  expect([rival.phase, f.phase, f.evadedId, f.hp]).toEqual(['release', 'dodge', rival.id, 100]);
  expect(f.evadeWindow).toBeGreaterThan(.55);
  // A second body can still be swept up by the very same release.
  const ally = new Fighter(1, 0, 'sabre');
  ally.reset(1, -.55, 0);
  all.push(ally);
  until(1.4);
  expect(ally.hp).toBeLessThan(100);
  expect(f.hp).toBe(100);
  expect(events.filter(e => e.source === f.id).map(e => e.kind)).toEqual(['dodge']);
  expect([f.phase, f.evadeWindow, f.evadedId, f.counter]).toEqual(['idle', 0, -1, false]);
});

test('no unearned counter for a clean miss or a late contact on the landing', () => {
  const miss = bout('sabre', 3);
  miss.evade();
  miss.until(.82);
  miss.step({attack:'slash'});
  expect([miss.f.evadedId, miss.f.evadeCounter, miss.f.counter]).toEqual([-1, false, false]);
  expect(miss.f.remaining).toBe(miss.f.stats.windup);
  expect(miss.f.stamina).toBeLessThan(76);
  const late = bout('sabre', 2.7);
  late.until(.26);
  late.step({dodge:true, forward:1});
  late.until(.52);
  expect(late.f.hp).toBeLessThan(100);
  expect(late.f.evadeWindow).toBe(0);
  expect(late.events.some(e => e.kind === 'evade')).toBe(false);
});

test.each(['longsword','sabre','axe','maul'] as const)('%s can buffer one return through a backstep at no extra cost', arm => {
  const {f, rival, step, until, events, bounds} = bout(arm, 1.8);
  until(.4);
  step({dodge:true});
  until(.44);
  step({attack:'slash', side:-1}); // tap before the swing crosses us
  until(.62);
  expect(f.phase).toBe('dodge');
  expect(f.evadeWindow).toBeGreaterThan(0);
  until(.74);
  expect([f.phase, f.evadeCounter, f.counter, f.side]).toEqual(['windup', true, true, -1]);
  expect([f.evadeWindow, f.evadedId, f.stamina]).toEqual([0, -1, 76]);
  const retreat = f.z;
  until(1.13);
  expect(f.z).toBeLessThan(retreat - .85);
  expect(rival.hp).toBe(100 - f.stats.damage);
  expect(bounds().maxSpeed).toBeLessThan(10);
  expect(events.filter(e => e.kind === 'evade')).toHaveLength(1);
  until(2);
  expect(events.filter(e => e.source === f.id && e.kind === 'swing')).toHaveLength(1);
  expect([f.counter, f.evadeCounter]).toEqual([false, false]);
});

test('lateral return turns progressively and remains deterministic at small simulation steps', () => {
  function play(hz: number) {
    const {f, rival, step, until, evade, events, bounds} = bout('longsword', 1.6, hz);
    evade(1);
    expect(f.dodgeX).toBe(1);
    expect(f.dodgeZ).toBeCloseTo(0);
    step({attack:'thrust'});
    until(.82);
    expect(f.yaw).toBeGreaterThan(.4);
    expect(bounds().maxTurn).toBeLessThanOrEqual(8.001);
    until(1.25);
    expect(rival.hp).toBeLessThan(100);
    return {events:events.map(e => e.kind), hp:[f.hp, rival.hp]};
  }
  expect(play(120)).toEqual(play(60));
});

test('the opportunity clears on interruption, round reset, or a feinted return', () => {
  const interrupted = bout();
  interrupted.evade();
  const other = new Fighter(8, 1, 'sabre');
  other.reset(0, interrupted.f.z - 1, Math.PI);
  other.phase = 'release';
  other.progress = .5;
  other.contacts([interrupted.f], interrupted.events);
  expect([interrupted.f.phase, interrupted.f.evadedId]).toEqual(['stagger', -1]);
  const fresh = bout();
  fresh.evade();
  fresh.step({attack:'thrust'});
  fresh.f.reset(0, 0, 0);
  fresh.until(.9);
  expect([fresh.f.evadeWindow, fresh.f.evadedId, fresh.f.phase]).toEqual([0, -1, 'idle']);
  const canceled = bout();
  canceled.evade();
  canceled.until(.8);
  canceled.step({attack:'slash'});
  expect(canceled.f.evadeCounter).toBe(true);
  canceled.step({feint:true});
  expect([canceled.f.evadeWindow, canceled.f.evadeCounter]).toEqual([0, false]);
  canceled.until(1.05);
  canceled.step({attack:'slash'});
  expect(canceled.f.counter).toBe(false);
});

test('a paid dodge can cancel the end of recovery, never the active release', () => {
  const f = new Fighter(2, 0, 'longsword'), events: MeleeEvent[] = [];
  f.advance(1/120, {attack:'slash'}, events);
  for (let i = 0; i < 63; i++) f.advance(1/120, {}, events);
  f.advance(1/120, {dodge:true}, events);
  expect(f.phase).toBe('release');
  for (let i = 0; i < 55; i++) f.advance(1/120, {}, events);
  expect(f.phase).toBe('recover');
  f.advance(1/120, {dodge:true}, events);
  expect(f.phase).toBe('dodge');
  expect(f.stamina).toBe(100 - f.stats.cost - 24);
});
