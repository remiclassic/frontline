import { afterEach, expect, it, vi } from 'vitest';
import { vec3 } from 'three/tsl';
import { actorMat, LOOK, syncActorPaint } from '../src/render/Look';
import { GameRenderer } from '../src/render/Renderer';

const originalDetail = LOOK.detail.value;
afterEach(() => {
  LOOK.detail.value = originalDetail;
  vi.useRealTimers();
  vi.restoreAllMocks();
});

it('shares actor paint graphs and invalidates only on entering or leaving zero detail', () => {
  const full = actorMat.colorNode;
  const a = actorMat.clone(), b = actorMat.clone();
  const version = a.version;
  try {
    LOOK.detail.value = 1;
    syncActorPaint(a);
    expect(a.version).toBe(version);
    LOOK.detail.value = 0;
    syncActorPaint(a);
    expect(a.colorNode).toBeTruthy();
    expect(a.colorNode).not.toBe(full);
    expect(b.colorNode).toBe(full);
    expect(actorMat.colorNode).toBe(full);
    syncActorPaint(b);
    expect(b.colorNode).toBe(a.colorNode);
    syncActorPaint(a);
    expect(a.version).toBe(version + 1);
    LOOK.detail.value = 1;
    syncActorPaint(a);
    expect(a.colorNode).toBe(full);
    LOOK.detail.value = .25;
    syncActorPaint(a);
    expect(a.colorNode).toBe(full);
    expect(a.version).toBe(version + 2);
  } finally { a.dispose(); b.dispose(); }
});

it('leaves hand-authored actor colour nodes and their program versions intact', () => {
  const material = actorMat.clone(), custom = vec3(.2, .5, .9);
  material.colorNode = custom;
  const version = material.version;
  try {
    for (const detail of [0, 1]) {
      LOOK.detail.value = detail;
      syncActorPaint(material);
      expect(material.colorNode).toBe(custom);
      expect(material.version).toBe(version);
    }
  } finally { material.dispose(); }
});

function webglArrival() {
  vi.useFakeTimers();
  const fence = {};
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 0x9117, TIMEOUT_EXPIRED: 0x911b, CONDITION_SATISFIED: 0x911c,
    fenceSync: vi.fn((): object | null => fence), flush: vi.fn(), deleteSync: vi.fn(),
    isContextLost: vi.fn(() => false), clientWaitSync: vi.fn(() => 0x911b),
  };
  const renderer = Object.assign(Object.create(GameRenderer.prototype), {
    backend: 'WebGL 2', renderer: { backend: { gl } },
  }) as GameRenderer;
  return { renderer, gl, fence };
}

it('flushes the WebGL arrival frame once and polls without blocking until the fence signals', async () => {
  const { renderer, gl, fence } = webglArrival();
  const landed = vi.fn();
  const pending = renderer.settleView().then(landed);
  await vi.advanceTimersByTimeAsync(16);
  expect(landed).not.toHaveBeenCalled();
  expect(gl.fenceSync).toHaveBeenCalledWith(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  expect(gl.flush).toHaveBeenCalledTimes(1);
  expect(gl.clientWaitSync).toHaveBeenCalledWith(fence, 0, 0);
  expect(gl.deleteSync).not.toHaveBeenCalled();
  gl.clientWaitSync.mockReturnValue(gl.CONDITION_SATISFIED);
  await vi.advanceTimersByTimeAsync(8);
  await pending;
  expect(gl.deleteSync).toHaveBeenCalledExactlyOnceWith(fence);
  expect(vi.getTimerCount()).toBe(0);
});

it('releases an outstanding fence without polling a lost context', async () => {
  const { renderer, gl, fence } = webglArrival();
  const pending = renderer.settleView();
  gl.isContextLost.mockReturnValue(true);
  await vi.advanceTimersByTimeAsync(8);
  await pending;
  expect(gl.clientWaitSync).toHaveBeenCalledTimes(1);
  expect(gl.deleteSync).toHaveBeenCalledExactlyOnceWith(fence);
  expect(vi.getTimerCount()).toBe(0);
});

it('skips the WebGL wait if the context cannot allocate a fence', async () => {
  const { renderer, gl } = webglArrival();
  gl.fenceSync.mockReturnValue(null);
  await renderer.settleView();
  expect(gl.flush).not.toHaveBeenCalled();
  expect(gl.clientWaitSync).not.toHaveBeenCalled();
  expect(gl.deleteSync).not.toHaveBeenCalled();
});

it('deletes the WebGL fence even if polling throws', async () => {
  const { renderer, gl, fence } = webglArrival();
  gl.clientWaitSync.mockImplementation(() => { throw new Error('driver error'); });
  await expect(renderer.settleView()).rejects.toThrow('driver error');
  expect(gl.deleteSync).toHaveBeenCalledExactlyOnceWith(fence);
});
