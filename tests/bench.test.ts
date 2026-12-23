import { describe, test, expect } from 'vitest';
import { Bench, compareRun, type BenchSuite } from '../src/core/Bench';

const extra = { map: 'valley', teamSize: 12, quality: 'high', backend: 'WebGPU', resolution: '1920x1080', geometries: 1, textures: 1, loadMs: 300, kills: 0 };
const run = (gapMs: number, frames = 600, hiddenAt = -1, spikeAt = -1) => {
  const b = new Bench(frames);
  let t = 1000;
  for (let i = 0; ; i++) {
    t += i === spikeAt ? 180 : gapMs;
    if (b.tick(t, 6, 2, 1, 3, 400 + (i % 2) * 20, 500000, 1.5, i === hiddenAt)) break;
  }
  return b;
};

describe('benchmark maths', () => {
  test('average, 1% low and per-frame counters come from the measured frames only', () => {
    const r = run(1000 / 60).result(extra, [4, 5, 6]);
    expect(r.frames).toBe(600);
    expect(r.visible).toBe(true);
    expect(r.fps.avg).toBeCloseTo(60, 0);
    expect(r.fps.low1).toBeCloseTo(60, 0);
    expect(r.drawCalls).toEqual({ avg: 410, max: 420 });
    expect(r.triangles.avg).toBe(500000);
    expect(r.animMs.avg).toBe(1.5);
    expect(r.gpu).toEqual({ avg: 5, p95: 6, max: 6, samples: 3 });
    expect(r.stalls).toMatchObject({ over50: 0, over100: 0 });
  });
  test('a single long frame shows in the 1% low and the stall count, not much in the average', () => {
    const r = run(1000 / 60, 600, -1, 300).result(extra);
    expect(r.fps.avg).toBeGreaterThan(58);
    expect(r.fps.min).toBeLessThan(6);
    expect(r.stalls).toMatchObject({ over50: 1, over100: 1, inWarmup: 0 });
    expect(r.stalls.worstMs).toBe(180);
    expect(r.gpu).toBe(null);
    expect(r.gpuMs).toMatch(/not available/);
  });
  test('a stall during warm-up is counted as a warm-up stall', () => {
    expect(run(1000 / 60, 600, -1, 40).result(extra).stalls).toMatchObject({ over50: 1, inWarmup: 1 });
  });
  test('a hidden or throttled tab is flagged so its frame rate is never reported', () => {
    expect(run(1000 / 60, 600, 200).result(extra).visible).toBe(false);
    expect(run(1000, 200).result(extra).visible).toBe(false); // 1 Hz background throttling
  });
  test('comparison with a baseline: percentages, and no frame-rate delta against an invalid run', () => {
    const a = run(1000 / 60).result(extra), b = run(1000 / 50).result(extra), h = run(1000 / 60, 600, 5).result(extra);
    const suite = (runs: typeof a[]): BenchSuite => ({ version: 'x', backend: 'WebGPU', quality: 'high', resolution: '', when: '', userAgent: '', bootMs: 0, runs });
    const c = compareRun(a, suite([b]))!;
    expect(c.fps).toBeCloseTo(20, 0);
    expect(c.cpu).toBe(0);
    expect(compareRun(a, suite([h]))!.fps).toBe(null);
    expect(compareRun({ ...a, map: 'coast' }, suite([b]))).toBe(null);
    expect(compareRun(a, undefined)).toBe(null);
  });
});
