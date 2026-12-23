import { expect, it } from 'vitest';
import { buildFoley } from '../src/audio/Foley';

const bank = buildFoley({
  createBuffer(channels, length, sampleRate) {
    const samples = new Float32Array(length);
    return { numberOfChannels: channels, sampleRate, getChannelData: () => samples } as unknown as AudioBuffer;
  },
});

function rms(data: Float32Array) {
  return Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
}

it('keeps the whole foley set in mono with headroom and clean cuts', () => {
  const names = ['magOut', 'magIn', 'bolt', 'cloth', 'brass', 'token', 'bronze', 'hinge',
    'click', 'clack', 'thud', 'barrel', 'glass', 'hay', 'wood'];
  expect(Object.keys(bank)).toEqual(expect.arrayContaining(names));
  let bytes = 0;
  for (const buffer of Object.values(bank)) {
    const samples = buffer.getChannelData(0);
    bytes += samples.byteLength;
    expect(buffer.numberOfChannels).toBe(1);
    expect(samples.every(x => Math.abs(x) < .8)).toBe(true);
    expect(rms(samples)).toBeGreaterThan(.025);
    expect(Math.abs(samples[0]) + Math.abs(samples[samples.length - 1])).toBe(0);
    expect(rms(samples.subarray(-buffer.sampleRate / 100))).toBeLessThan(.1 * rms(samples));
  }
  expect(bytes).toBeLessThan(768 * 1024);
});

it('limits bright transients while preserving the difference between straw, wood and glass', () => {
  // First differences emphasize high frequencies. Compare against the original
  // energy so turning everything down cannot hide a sharp edge.
  function brightness(key: string) {
    const samples = bank[key].getChannelData(0);
    const delta = samples.subarray(1).map((x, i) => x - samples[i]);
    return rms(delta) / rms(samples);
  }
  for (const key of Object.keys(bank)) {
    expect(brightness(key)).toBeLessThan(key === 'glass' || key === 'brass' ? .65 : .42);
  }
  expect(brightness('wood')).toBeLessThan(brightness('hay'));
  expect(brightness('hay')).toBeLessThan(brightness('glass'));
});
