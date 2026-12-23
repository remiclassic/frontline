import { expect, it } from 'vitest';
import { buildVehicleFoley } from '../src/audio/VehicleFoley';

function render(sampleRate: number) {
  const bank: Record<string, AudioBuffer> = {};
  buildVehicleFoley({
    sampleRate,
    createBuffer(numberOfChannels, length, sampleRate) {
      const data = new Float32Array(length);
      return { numberOfChannels, sampleRate, getChannelData: () => data } as unknown as AudioBuffer;
    },
  }, bank);
  return bank;
}

function rms(data: Float32Array) {
  return Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
}

it.each([22050, 48000])('keeps vehicle gestures clean and level at %i Hz', rate => {
  const bank = render(rate);
  expect(Object.keys(bank).sort()).toEqual(['carHorn', 'chassis', 'gear', 'hatch', 'rail']);
  for (const buffer of Object.values(bank)) {
    const d = buffer.getChannelData(0);
    expect(buffer.numberOfChannels).toBe(1);
    expect(d.every(x => Math.abs(x) < .8)).toBe(true);
    expect(rms(d)).toBeGreaterThan(.09);
    expect(rms(d)).toBeLessThan(.13);
    expect(Math.abs(d.reduce((sum, x) => sum + x, 0) / d.length)).toBeLessThan(.001);
    expect(Math.abs(d[0]) + Math.abs(d[d.length - 1])).toBe(0);
    expect(rms(d.subarray(-buffer.sampleRate / 100))).toBeLessThan(.01);
  }
});

it('separates each pair of rail contacts and gives the hatch a lighter latch before the slam', () => {
  const { rail, hatch } = render(48000);
  function level(b: AudioBuffer, start: number, end: number) {
    return rms(b.getChannelData(0).subarray(start * b.sampleRate / 1000, end * b.sampleRate / 1000));
  }
  const gap = level(rail, 64, 88);
  expect(level(rail, 0, 24)).toBeGreaterThan(3 * gap);
  expect(level(rail, 90, 114)).toBeGreaterThan(3 * gap);
  expect(level(hatch, 5, 30)).toBeGreaterThan(.04);
  expect(level(hatch, 60, 100)).toBeGreaterThan(2 * level(hatch, 5, 30));
});

it('sustains both horn pitches and their upper harmonics', () => {
  const { carHorn } = render(48000);
  const rate = carHorn.sampleRate, d = carHorn.getChannelData(0).subarray(.06 * rate, .26 * rate);
  function amplitude(hz: number) {
    let x = 0, y = 0;
    for (let i = 0; i < d.length; i++) {
      const phase = 2 * Math.PI * i * hz / rate;
      x += d[i] * Math.cos(phase);
      y += d[i] * Math.sin(phase);
    }
    return 2 * Math.hypot(x, y) / d.length;
  }
  for (const hz of [403, 501]) {
    expect(amplitude(hz)).toBeGreaterThan(.07);
    expect(amplitude(3 * hz)).toBeGreaterThan(.025);
  }
});
