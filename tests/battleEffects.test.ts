import { expect, it } from 'vitest';
import { buildBattleEffects } from '../src/audio/BattleEffects';

const bank = buildBattleEffects({
  createBuffer(channels, length, sampleRate) {
    const samples = new Float32Array(length);
    return { numberOfChannels: channels, sampleRate, getChannelData: () => samples } as unknown as AudioBuffer;
  },
});

function rms(data: Float32Array) {
  return Math.sqrt(data.reduce((sum, x) => sum + x * x, 0) / data.length);
}

it('keeps the battle bank small, audible, free of clipping and silent at the cuts', () => {
  let bytes = 0;
  for (const buffer of Object.values(bank)) {
    const samples = buffer.getChannelData(0);
    bytes += samples.byteLength;
    expect(buffer.numberOfChannels).toBe(1);
    expect(Math.abs(samples[0]) + Math.abs(samples[samples.length - 1])).toBe(0);
    expect(samples.every(x => Math.abs(x) < 1)).toBe(true);
    expect(rms(samples)).toBeGreaterThan(.05);
    expect(rms(samples)).toBeLessThan(.23);
  }
  expect(bytes).toBeLessThan(2 * 1024 * 1024);
});

it('has distinct alternate takes at consistent levels with decaying tails', () => {
  for (const key of ['gun0', 'gun1', 'gun2', 'gun3', 'cannon', 'gunFar', 'boom']) {
    const a = bank[key].getChannelData(0), b = bank[key + 'b'].getChannelData(0);
    expect(rms(a.map((x, i) => x - b[i]))).toBeGreaterThan(.06);
    expect(Math.abs(20 * Math.log10(rms(a) / rms(b)))).toBeLessThan(2);
    expect(rms(a.subarray(-1024))).toBeLessThan(rms(a.subarray(0, 1024)) * .1);
  }
  expect(bank.whiz).toBeDefined();
});
