import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { SceneContrast } from "../src/ui/SceneContrast";

const tile = new Uint8ClampedArray(48 * 30 * 4).fill(255);
const rect = () => ({ left: 0, top: 0, right: 100, bottom: 60, width: 100, height: 60 });
const canvas = { getBoundingClientRect: rect } as unknown as HTMLCanvasElement;
const target = {
  getBoundingClientRect: rect,
  dataset: {} as Record<string, string>,
  style: { setProperty: vi.fn(), removeProperty: vi.fn() },
  isConnected: true,
};
const read = vi.fn(() => ({ data: tile }));
const close = vi.fn();
const capture = vi.fn(async () => ({ width: 48, height: 30, close }));
const terminate = vi.fn();
let reply: (pixels: Uint8ClampedArray | null) => void;

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  target.dataset = {};
  vi.stubGlobal("document", {
    hidden: false,
    querySelectorAll: () => [target],
    createElement: () => ({ getContext: () => ({ drawImage: vi.fn(), getImageData: read }) }),
  });
  vi.stubGlobal("createImageBitmap", capture);
  vi.stubGlobal("OffscreenCanvas", class {});
  vi.stubGlobal("Worker", class {
    onmessage?: (event: { data: Uint8ClampedArray | null }) => void;
    terminate = terminate;
    postMessage(frame: { width: number }, transfer: unknown[]) {
      if (transfer[0] !== frame) throw Error("Expected bitmap ownership transfer");
      frame.width = 0;
      reply = data => this.onmessage?.({ data });
    }
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it("preserves tone hysteresis and avoids main-thread readback", async () => {
  const contrast = new SceneContrast();
  for (let i = 0; i < 3; i++) {
    contrast.update(canvas, true);
    await vi.advanceTimersByTimeAsync(1);
    reply(tile);
    await vi.advanceTimersByTimeAsync(140);
    expect(target.dataset.stock).toBe(i === 2 ? "paper" : "ink");
  }
  expect(read).not.toHaveBeenCalled();
  expect(close).toHaveBeenCalledTimes(3);
});

it("ignores outstanding results when the HUD is disabled", async () => {
  const contrast = new SceneContrast();
  contrast.update(canvas, true);
  await vi.advanceTimersByTimeAsync(150);
  contrast.update(canvas, true);
  expect(capture).toHaveBeenCalledTimes(1);
  contrast.update(canvas, false);
  reply(tile);
  await vi.advanceTimersByTimeAsync(1);
  expect(target.dataset.stock).toBeUndefined();
});

it.each(["unavailable", "failed", "timeout"])("uses local readback if worker is %s", async mode => {
  if (mode === "unavailable") vi.stubGlobal("Worker", undefined);
  const contrast = new SceneContrast();
  contrast.update(canvas, true);
  await vi.advanceTimersByTimeAsync(1);
  if (mode !== "unavailable") {
    if (mode === "failed") reply(null);
    await vi.advanceTimersByTimeAsync(1100);
    expect(terminate).toHaveBeenCalledOnce();
    contrast.update(canvas, true);
    await vi.advanceTimersByTimeAsync(1);
  }
  expect(read).toHaveBeenCalledOnce();
  expect(target.dataset.stock).toBe("ink");
});
