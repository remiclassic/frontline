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
    expect(samples.every(x => Math.abs(x) < .8)).toBe(true);
    expect(rms(samples)).toBeGreaterThan(.05);
    expect(rms(samples)).toBeLessThan(.16);
  }
  expect(bytes).toBeLessThan(2 * 1024 * 1024);
});

it('keeps the attack rounded and limits treble relative to the body', () => {
  for (const [key, buffer] of Object.entries(bank)) {
    const samples = buffer.getChannelData(0);
    const attack = samples.subarray(0, Math.round(.003 * buffer.sampleRate));
    expect(rms(attack), key).toBeLessThan(.4);
    // First differences weight high frequencies. Test their relative energy
    // so a piercing transient cannot pass just by turning down the volume.
    const changes = samples.map((x, i) => i ? x - samples[i - 1] : 0);
    expect(rms(changes) / rms(samples), key).toBeLessThan(key === 'whiz' ? .8 : .6);
  }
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

it('swells into mech touchdown and leaves space for the suspension to settle', () => {
  const brake = bank.mechBrake.getChannelData(0), land = bank.mechLand.getChannelData(0);
  const tenth = bank.mechBrake.sampleRate / 10;
  expect(bank.mechInbound).toBeDefined();
  expect(brake.length).toBe(.75 * bank.mechBrake.sampleRate);
  expect(rms(brake.subarray(-tenth))).toBeGreaterThan(3 * rms(brake.subarray(0, tenth)));
  const contact = rms(land.subarray(0, tenth));
  expect(contact).toBeGreaterThan(1.5 * rms(brake.subarray(-tenth)));
  expect(rms(land.subarray(3 * tenth, 4 * tenth))).toBeGreaterThan(contact * .25);
  expect(rms(land.subarray(-tenth))).toBeLessThan(contact * .05);
});
