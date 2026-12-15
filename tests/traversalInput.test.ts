import { afterEach, expect, onTestFinished, test, vi } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { journalSearch } from '../src/ui/journal/Index';
import { cleanup, match, world } from './harness';

function pad() {
  const buttons = Array.from({length: 16}, () => ({pressed: false}));
  const controller = { mapping: 'standard', connected: true, axes: [0, -1, 0, 0], buttons };
  vi.stubGlobal('navigator', { getGamepads: () => [controller] });
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', new EventTarget());
  const input = new Input({} as HTMLElement);
  input.fakeLock = true;
  function poll(held: number[], canDive: boolean, vehicle = false) {
    input.endFrame();
    buttons.forEach((b, i) => b.pressed = held.includes(i));
    input.pollPad(1 / 60, vehicle, false, canDive);
  }
  return {input, poll, axes: controller.axes};
}

afterEach(() => vi.unstubAllGlobals());

test('L3 + LB issues one dive at speed, even if sprint is released first', () => {
  const {input, poll} = pad();
  poll([10], false);
  poll([10, 4], true);
  expect(input.hit('KeyH')).toBe(true);
  expect(input.hit('KeyV') || input.hit('KeyG')).toBe(false);
  poll([4], false);
  expect(input.hit('KeyH') || input.hit('KeyG')).toBe(false);
  poll([4], false, true);
  expect(input.hit('KeyH') || input.down('ControlLeft')).toBe(false);
  poll([], false);
  poll([4], true);
  expect(input.hit('KeyG')).toBe(true);
});

test('the dive shortcut leaves camera, prone, camp and vehicle controls alone', () => {
  const {input, poll} = pad();
  poll([10, 11], true);
  expect(input.hit('KeyV')).toBe(true);
  poll([11], true);
  expect(input.hit('KeyH')).toBe(false);
  poll([], false);
  poll([11], false);
  expect(input.hit('KeyH')).toBe(true);
  poll([], false);
  input.exploring = true;
  poll([10, 4], true);
  expect(input.hit('KeyG')).toBe(true);
  input.exploring = false;
  poll([10, 4], true);
  expect(input.hit('KeyH')).toBe(false);
  poll([], false);
  poll([10, 4], true, true);
  expect(input.hit('ControlLeft')).toBe(true);
  poll([10, 4], true);
  expect(input.hit('KeyG') || input.hit('KeyH')).toBe(false);
});

test('holding LB while accelerating never transforms it into a dive', () => {
  const {input, poll} = pad();
  poll([10, 4], false);
  expect(input.hit('KeyG')).toBe(true);
  poll([10, 4], true);
  expect(input.hit('KeyH')).toBe(false);
  poll([10], true);
  poll([10, 4], true);
  expect(input.hit('KeyH')).toBe(true);
});

function battle(touch = false) {
  const w = world('valley');
  const m = match(w, {teamSize: 4, vehicles: false, events: false});
  const floor = m.col.addBox(0, 0, 30, 30, 0, 79.9, 80);
  const {input, poll, axes} = pad();
  const pc = new PlayerController(m, input, new Settings(), new PerspectiveCamera());
  const s = m.player;
  m.spawn(s, 'hq');
  s.pos.set(0, 80, 0);
  pc.yaw = 0;
  if (touch) {
    input.fakeLock = false;
    input.touchLock = input.touchMode = true;
    input.moveY = 1;
    input.press('ShiftLeft');
  }
  function step(count: number, ...buttons: number[]) {
    for (let i = 0; i < count; i++) {
      if (!touch) poll(buttons, pc.canDive);
      pc.update(1 / 60);
      m.time += 1 / 60;
      input.endFrame();
    }
  }
  onTestFinished(() => {
    m.col.remove(floor);
    cleanup(w, m);
  });
  step(24, 10);
  return {s, pc, input, axes, step};
}

test('controller can turn a sprint into a lateral dive and finish prone', () => {
  const {s, pc, axes, step} = battle();
  const grenades = s.grenades;
  expect(pc.canDive).toBe(true);
  axes[0] = 1;
  axes[1] = 0;
  step(1, 10, 4);
  step(12, 4);
  expect(s.gait.mode).toBe('combatDive');
  expect(s.pos.x).toBeGreaterThan(1);
  step(36);
  expect(s.prone).toBe(true);
  expect(s.grenades).toBe(grenades);
});

test('a double stick flick while sliding rolls in the new direction', () => {
  const {s, pc, axes, step} = battle();
  step(1, 10, 1);
  step(6, 10);
  expect(s.gait.mode).toBe('slide');
  expect(pc.canRoll).toBe(true);
  axes[1] = 0;
  for (const x of [0, -1, 0, -1]) {
    axes[0] = x;
    step(2, 10);
  }
  expect(s.gait.mode).toBe('roll');
  expect(s.pos.x).toBeLessThan(0);
});

test('touch can link slide, jump, landing slide and roll without releasing the stick', () => {
  const {s, pc, input, step} = battle(true);
  function tap(key: string) {
    input.press(key);
    input.release(key);
    step(1);
  }
  expect(pc.canSlide).toBe(true);
  tap('KeyC');
  step(7);
  expect(s.gait.mode).toBe('slide');
  tap('Space');
  for (let i = 0; i < 45 && pc.velY > -4; i++) step(1);
  expect(s.airborne).toBe(true);
  tap('KeyC');
  step(10);
  expect(s.gait.mode).toBe('slide');
  expect(pc.canRoll).toBe(true);
  tap('Backslash');
  step(5);
  expect(s.gait.mode).toBe('roll');
});

test.each(['slide jump', 'dodge jump', 'landing roll', 'combat dive', 'sliding', 'rolling'])(
  'the Field Journal finds combat movement for %s', query => {
    expect(journalSearch({})(query).slice(0, 3).map(t => t.id)).toContain('combat-movement');
  },
);
