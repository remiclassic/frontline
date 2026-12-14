import { expect, it, vi } from 'vitest';
import { Footsteps } from '../src/audio/Footsteps';

it('bakes distinct, bounded, click-free footfalls for the shared mixer', () => {
  const play = vi.fn();
  const steps = new Footsteps({ play });
  const buffers: Record<string, AudioBuffer> = {};
  steps.build({
    createBuffer(channels, length, sampleRate) {
      expect(channels).toBe(1);
      const data = new Float32Array(length);
      return { getChannelData: () => data, sampleRate } as AudioBuffer;
    }
  }, buffers);
  const peaks = new Set<number>();
  let bytes = 0;
  for (const buffer of Object.values(buffers)) {
    const samples = buffer.getChannelData(0);
    bytes += samples.byteLength;
    expect(samples[0]).toBe(0);
    expect(samples.at(-1)).toBeCloseTo(0, 8);
    const peak = Math.max(...samples.map(Math.abs));
    expect(peak).toBeGreaterThan(.1);
    expect(peak).toBeLessThan(1);
    peaks.add(peak);
  }
  expect(bytes).toBeLessThan(1024 * 1024);
  expect(peaks.size).toBe(Object.keys(buffers).length);

  for (const ground of ['grass', 'wood', 'snow', 'sand', 'concrete', 'gravel', 'water']) {
    steps.step(false, false, ground);
    steps.stepAt(1, 2, 3, ground);
    steps.step(false, false, ground);
    const [first, nearby, next] = play.mock.calls.slice(-3);
    expect(first[0]).not.toEqual(next[0]);
    expect(nearby.slice(4, 7)).toEqual([1, 2, 3]);
    for (const [key, bus] of [first, nearby, next]) {
      expect(buffers[key]).toBeDefined();
      expect(key).toContain(ground);
      expect(bus).toBe('sfx');
    }
  }
});

it('plays one voice per contact and scales it with gait, wet ground and landing', () => {
  const play = vi.fn();
  const steps = new Footsteps({ play });
  steps.step(false, false, 'wood', true);
  steps.step(false, false, 'wood');
  steps.step(true, true, 'wood');
  steps.land();
  expect(play).toHaveBeenCalledTimes(4);
  const [quiet, walk, sprint, landing] = play.mock.calls;
  expect(quiet[2]).toBeLessThan(walk[2]);
  expect(walk[2]).toBeLessThan(sprint[2]);
  expect(sprint[0]).toContain('water');
  expect(landing[0]).toContain('landing');
});
