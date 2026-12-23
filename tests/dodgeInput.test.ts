import { afterEach, expect, test, vi } from 'vitest';
import { Input } from '../src/core/Input';
import { rebind } from '../src/core/Bindings';

function setup() {
  vi.useFakeTimers();
  const win = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
  const pad = { axes: [0,0,0,0], buttons: [], connected: true, mapping: 'standard' };
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', new EventTarget());
  vi.stubGlobal('navigator', { getGamepads: () => [pad] });
  const input = new Input({} as HTMLElement);
  input.fakeLock = true;
  const key = (code: string, down = true, repeat = false, at = performance.now()) => {
    const e = Object.assign(new Event(down ? 'keydown' : 'keyup'), { code, repeat });
    Object.defineProperty(e, 'timeStamp', { value: at });
    win.dispatchEvent(e);
  };
  function tap(code: string) { key(code); key(code, false); }
  function stick(x: number, y = 0) {
    pad.axes[0] = x; pad.axes[1] = y;
    input.pollPad(1 / 60);
  }
  return { input, key, tap, win, stick };
}

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

test('a slow render frame cannot erase a quick physical double tap', () => {
  const { input, key } = setup();
  key('KeyD', true, false, 123);
  key('KeyD', false, false, 155);
  vi.advanceTimersByTime(500);
  key('KeyD', true, false, 275);
  expect(input.hit('Backslash')).toBe(true);
  expect(input.dodgeDir).toEqual({ x: 1, y: 0 });
});

test('a released second tap keeps its direction for exactly one frame, even before pointer capture in camp', () => {
  const { input, tap } = setup();
  input.fakeLock = false;
  input.exploring = true;
  tap('KeyA');
  input.endFrame();
  vi.advanceTimersByTime(220);
  tap('KeyA');
  expect(input.hit('Backslash')).toBe(true);
  expect(input.dodgeDir).toEqual({ x: -1, y: 0 });
  expect(input.down('KeyA')).toBe(false);
  input.endFrame();
  expect(input.dodgeDir).toBeUndefined();
  tap('KeyA');
  expect(input.hit('Backslash')).toBe(false);
});

test('movement and dedicated dodge keys both follow the remapped actions', () => {
  const { input, tap } = setup();
  input.setBinds(rebind({}, 'Backslash', 'KeyW'));
  tap('Backslash');
  expect(input.hit('Backslash')).toBe(false);
  tap('Backslash');
  expect(input.dodgeDir).toEqual({ x: 0, y: 1 });
  input.endFrame();
  tap('KeyW');
  expect(input.hit('Backslash')).toBe(true);
  expect(input.dodgeDir).toBeUndefined();
});

test('auto-repeat, holding, steering, timeouts, menus and focus loss do not count as double taps', () => {
  const { input, tap, key, win } = setup();
  key('KeyW');
  key('KeyW', true, true);
  key('KeyW');
  key('KeyW', false);
  vi.advanceTimersByTime(250);
  tap('KeyW'); tap('KeyD'); tap('KeyW');
  expect(input.hit('Backslash')).toBe(false);
  win.dispatchEvent(new Event('blur'));
  tap('KeyW');
  expect(input.hit('Backslash')).toBe(false);
  input.fakeLock = false;
  input.endFrame();
  tap('KeyW');
  input.fakeLock = true;
  tap('KeyW');
  expect(input.hit('Backslash')).toBe(false);
  tap('KeyW');
  input.unlock();
  expect(input.hit('Backslash')).toBe(false);
  expect(input.dodgeDir).toBeUndefined();
});

test('controller double flick requires deliberate movement, centre release and matching direction', () => {
  const { input, stick } = setup();
  stick(.52); stick(.1); stick(.52);
  stick(.85, -.85); stick(.44, -.44); stick(.85, -.85);
  expect(input.hit('Backslash')).toBe(false);
  stick(0); stick(-.85, -.85);
  expect(input.hit('Backslash')).toBe(false);
  input.endFrame();
  stick(0);
  vi.advanceTimersByTime(185);
  stick(-.85, -.85);
  expect(input.hit('Backslash')).toBe(true);
  expect(input.dodgeDir).toEqual({ x: -1, y: 1 });
  input.endFrame();
  stick(-.85, -.85);
  expect(input.hit('Backslash')).toBe(false);
});

test('the touch dodge button triggers on press without repeating while held', () => {
  const { input } = setup();
  input.fakeLock = false;
  input.touchMode = input.touchLock = true;
  input.moveX = -.4;
  input.press('Backslash');
  input.moveX = 0;
  expect(input.hit('Backslash')).toBe(true);
  expect(input.dodgeDir).toEqual({ x: -.4, y: 0 });
  input.endFrame();
  input.press('Backslash');
  expect(input.hit('Backslash')).toBe(false);
  input.release('Backslash');
  input.press('Backslash');
  expect(input.hit('Backslash')).toBe(true);
});
