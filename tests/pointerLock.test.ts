import { afterEach, expect, test, vi } from 'vitest';
import { Input } from '../src/core/Input';

function setup(requestPointerLock?: () => Promise<void> | void) {
  vi.useFakeTimers();
  const win = Object.assign(new EventTarget(), { setTimeout, clearTimeout });
  const doc = Object.assign(new EventTarget(), { pointerLockElement: null as HTMLElement | null });
  vi.stubGlobal('window', win);
  vi.stubGlobal('document', doc);
  vi.stubGlobal('navigator', { getGamepads: () => [] });
  const canvas = { requestPointerLock } as HTMLElement;
  const input = new Input(canvas);
  const changes = vi.fn();
  input.onLockChange = changes;
  return { input, win, doc, canvas, changes };
}

afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

test('denial and duplicate browser events keep play active through pause and resume', async () => {
  const { input, doc, changes, win } = setup(() => Promise.reject(new Error('denied')));
  input.lock();
  await Promise.resolve();
  doc.dispatchEvent(new Event('pointerlockerror'));
  doc.dispatchEvent(new Event('pointerlockchange'));
  expect(input.lockErrors).toBe(1);
  expect(changes).not.toHaveBeenCalled();
  expect(input.active).toBe(true);
  input.press('ArrowRight');
  input.pollPad(0.02);
  expect(input.mouseDX).toBeGreaterThan(0);
  input.unlock();
  expect(input.active).toBe(false);
  input.lock();
  await Promise.resolve();
  expect(input.active).toBe(true);
  win.dispatchEvent(new Event('blur'));
  expect(input.active).toBe(false);
});

test('missing API and silent webviews both allow window controls', () => {
  const missing = setup();
  missing.input.lock();
  expect(missing.input.windowed).toBe(true);
  const silent = setup(() => {});
  silent.input.lock();
  vi.advanceTimersByTime(1100);
  expect(silent.input.windowed).toBe(true);
});

test('a cancelled request cannot reactivate controls over the map or menu', async () => {
  const { input } = setup(() => Promise.reject(new Error('denied')));
  input.lock();
  input.unlock();
  await Promise.resolve();
  vi.advanceTimersByTime(1100);
  expect(input.active).toBe(false);
});

test('unsupported raw input retries normal capture and real capture loss still pauses', async () => {
  const request = vi.fn().mockRejectedValueOnce({ name: 'NotSupportedError' }).mockResolvedValue(undefined);
  const { doc, input, changes, canvas } = setup(request);
  input.lock();
  await Promise.resolve();
  expect(request).toHaveBeenCalledTimes(2);
  doc.pointerLockElement = canvas;
  doc.dispatchEvent(new Event('pointerlockchange'));
  expect(input.locked).toBe(true);
  doc.pointerLockElement = null;
  doc.dispatchEvent(new Event('pointerlockchange'));
  expect(changes.mock.calls).toEqual([[true], [false]]);
  expect(input.active).toBe(false);
});

test('touch controls never request mouse capture', () => {
  const request = vi.fn();
  const { input } = setup(request);
  input.touchMode = true;
  input.lock();
  expect(input.active).toBe(true);
  expect(request).not.toHaveBeenCalled();
  input.unlock();
  expect(input.active).toBe(false);
});
