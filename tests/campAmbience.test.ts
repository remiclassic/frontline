import { expect, it, vi } from 'vitest';
import { CampAmbience } from '../src/audio/CampAmbience';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { site } from '../src/warcamp/Places';
import { setActiveMap } from '../src/world/Layout';

function setup() {
  setActiveMap(CAMP_MAP);
  const sources: {buffer:AudioBuffer, loop:boolean, playbackRate:{value:number}, stop:ReturnType<typeof vi.fn>}[] = [];
  const gain = vi.fn(), pan = vi.fn();
  const ctx = {
    currentTime: 0,
    createBuffer(_channels:number, length:number, rate:number) {
      const data = new Float32Array(length);
      return {duration:length/rate, getChannelData:() => data};
    },
    createBufferSource() {
      const source = {buffer:{} as AudioBuffer, loop:false, playbackRate:{value:1}, connect() {}, start() {}, stop:vi.fn()};
      sources.push(source);
      return source;
    },
    createGain: () => ({connect() {}, gain:{setTargetAtTime:gain}}),
    createStereoPanner: () => ({connect() {}, pan:{setTargetAtTime:pan}}),
  };
  return {audio:new CampAmbience(ctx as unknown as AudioContext, {} as AudioNode), ctx, sources, gain, pan};
}

it('localizes the hearth and the river, reuses rendered textures and fades on exit', () => {
  const {audio, sources, gain, pan} = setup();
  const fire = site('fire');
  audio.update(true, 0, 27, 0);
  expect(sources).toHaveLength(0);
  audio.update(true, 0, 0, 0);
  const distant = gain.mock.lastCall![0];
  expect(pan.mock.lastCall![0]).toBeLessThan(0);
  audio.update(true, 0, 0, Math.PI);
  expect(pan.mock.lastCall![0]).toBeGreaterThan(0);
  audio.update(true, fire.x, fire.z, 0);
  expect(gain.mock.lastCall![0]).toBeGreaterThan(distant);
  expect(sources).toHaveLength(2);
  expect(sources[0].playbackRate.value).not.toBe(sources[1].playbackRate.value);
  audio.update(true, 114.2, -41.02, 0); // RiverClub's fishing spot
  expect(sources[0].stop).toHaveBeenCalledOnce();
  expect(sources[2].buffer).not.toBe(sources[0].buffer);
  audio.update(true, fire.x, fire.z, 0);
  expect(sources[4].buffer).toBe(sources[0].buffer);
  audio.update(false, fire.x, fire.z, 0);
  expect(gain.mock.lastCall![0]).toBe(0);
  for (const source of sources) {
    expect(source.loop).toBe(true);
    expect(source.stop).toHaveBeenCalledOnce();
  }
});

it('plays occasional single calls, skips missed calls, and falls quiet in rain', () => {
  const {audio, ctx, sources} = setup();
  audio.update(true, 0, 27, 0);
  ctx.currentTime = 120;
  audio.update(true, 0, 27, 0);
  expect(sources).toHaveLength(1);
  expect(sources[0].loop).toBe(false);
  audio.update(true, 0, 27, 0, false, true);
  expect(sources[0].stop).toHaveBeenCalledOnce();
  ctx.currentTime = 240;
  audio.update(true, 0, 27, 0, true, true);
  expect(sources).toHaveLength(1);
  audio.update(true, 0, 27, 0, true);
  ctx.currentTime += 8;
  audio.update(true, 0, 27, 0, true);
  expect(sources[1].buffer.duration).toBeGreaterThan(sources[0].buffer.duration);
  audio.update(false, 0, 27, 0);
  expect(sources[1].stop).toHaveBeenCalledOnce();
});
