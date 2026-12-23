import { afterEach, expect, it, vi } from 'vitest';
import { Footsteps } from '../src/audio/Footsteps';
import { Settings } from '../src/core/Settings';

afterEach(() => vi.unstubAllGlobals());

const grounds = ['grass', 'dirt', 'gravel', 'concrete', 'wood', 'sand', 'snow', 'mud', 'water', 'landing'];
const rate = 44100;
function createBuffer(channels: number, length: number, sampleRate: number) {
  const data = new Float32Array(length);
  return {getChannelData: () => data, sampleRate, numberOfChannels: channels} as AudioBuffer;
}
async function setup(duration = 21.6) {
  const play = vi.fn(), steps = new Footsteps({play});
  const buffers: Record<string, AudioBuffer> = {};
  vi.stubGlobal('fetch', vi.fn(async () => new Response()));
  const bank = createBuffer(1, Math.round(duration * rate), rate);
  // Each slot has a known level so a shifted take or swapped foot is visible.
  for (let i=0;i<60;i++) bank.getChannelData(0).fill((i+1)/64, Math.round(i*.36*rate), Math.round((i+1)*.36*rate));
  steps.build({createBuffer, decodeAudioData: async () => bank}, buffers);
  await steps.ready;
  return {buffers, play, steps};
}

it('splits a resampled bank into bounded, click-free mono contacts', async () => {
  const {buffers} = await setup();
  expect(Object.keys(buffers)).toHaveLength(60);
  for (const [i, name] of grounds.entries()) for (let j=0;j<6;j++) {
    const buffer = buffers['boot-' + name + j], data = buffer.getChannelData(0);
    expect(buffer.numberOfChannels).toEqual(1);
    expect(buffer.sampleRate).toBe(rate);
    expect(data[0]).toBe(0);
    expect(data.at(-1)).toBe(0);
    expect(data[400]).toBe((i*6+j+1)/64);
    expect(data.at(-400)).toBe(data[400]);
  }
});

it('alternates feet without repeating a take even with other characters nearby', async () => {
  const {buffers, play, steps} = await setup();
  for (const ground of grounds.slice(0,-1)) {
    const recent: string[] = [];
    for (let i=0;i<16;i++) {
      steps.step(false, false, ground);
      steps.stepAt(1, 2, 3, ground);
      const [own, nearby] = play.mock.calls.slice(-2);
      expect(nearby.slice(4, 7)).toEqual([1, 2, 3]);
      for (const [key, bus] of [own, nearby]) {
        expect(buffers[key]).toBeDefined();
        expect(key).toContain(ground);
        expect(bus).toBe('steps');
      }
      expect(Number(own[0].at(-1)) % 2).toBe(i%2);
      expect(recent.slice(-2)).not.toContain(own[0]);
      recent.push(own[0]);
    }
  }
});

it('plays one voice per contact with a quieter walk, sprint and landing', async () => {
  const {play, steps} = await setup();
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
  expect(landing[2]).toBeLessThan(.31);
  expect(walk[2] * new Settings().data.footsteps).toBeLessThan(.12);
});

it('separates light wall plants, push-off and heavy landing while keeping footsteps on one volume control',async()=>{
  const {play,steps}=await setup();
  steps.step(true,false,'wall');
  steps.step(true,false,'wallKick');
  steps.land();
  steps.land(true);
  const [plant,kick,land,heavy]=play.mock.calls;
  expect(play.mock.calls.map(c=>c[1])).toEqual(['steps','steps','steps','steps']);
  expect(plant[0]).toContain('concrete');
  for(const take of [kick,land,heavy])expect(take[0]).toContain('landing');
  expect(plant[3]).toBeGreaterThan(kick[3]);
  expect(plant[2]).toBeLessThan(kick[2]);
  expect(heavy[2]).toBeGreaterThan(land[2]);
  expect(heavy[3]).toBeLessThan(land[3]);
});

it('uses the local foley when the network or decoder is unavailable', async () => {
  const {buffers, play, steps} = await setup(2);
  expect(await steps.ready).toBe(false);
  expect(buffers).toEqual({});
  steps.step(false,false,'wood');
  steps.land();
  expect(play.mock.calls.map(c => c[0])).toEqual(['wood','thud']);
  vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
  steps.build({createBuffer, decodeAudioData: vi.fn()}, buffers);
  expect(await steps.ready).toBe(false);
  steps.step(false,false,'unknown');
  expect(play.mock.lastCall![0]).toBe('hay');
});

it('adds the new slider to old profiles without overriding saved levels or a muted walk', () => {
  const getItem = vi.fn().mockReturnValue(JSON.stringify({sfx: .27}));
  vi.stubGlobal('localStorage', {getItem});
  const {data} = new Settings();
  expect(data.footsteps).toBe(.67);
  expect(data.sfx).toBe(.27);
  getItem.mockReturnValue(JSON.stringify({footsteps: 0}));
  expect(new Settings().data.footsteps).toBe(0);
});
