import { afterEach, expect, it, vi } from 'vitest';
import { zombieVoice } from '../src/audio/ZombieCalls';
import { AudioManager } from '../src/audio/Audio';
import { MusicDirector } from '../src/audio/MusicDirector';
import { movement, scoreStep, bpm } from '../src/audio/Arrangements';
import type { Game } from '../src/Game';
import type { Settings } from '../src/core/Settings';

function createBuffer(channels:number, length:number, sampleRate:number) {
  const data = new Float32Array(length);
  return {numberOfChannels:channels, sampleRate, getChannelData:()=>data} as unknown as AudioBuffer;
}

afterEach(() => vi.unstubAllGlobals());

it('renders distinct mono calls with a soft attack, room for overlapping voices and no clicks', () => {
  let bytes = 0;
  const lengths = new Set<number>();
  for (const kind of ['husk','runner','howler','brute','scream','skitter','blight','colossus'] as const) {
    const buffer = zombieVoice({createBuffer},kind), data = buffer.getChannelData(0);
    bytes += data.byteLength;
    lengths.add(data.length);
    const rms = (d: Float32Array) => Math.sqrt(d.reduce((s,v)=>s+v*v,0)/d.length);
    expect(buffer.numberOfChannels).toBe(1);
    expect(Math.abs(data[0]) + Math.abs(data.at(-1)!)).toBe(0);
    expect(data.every(v=>Math.abs(v)<.55)).toBe(true);
    expect(rms(data),kind).toBeGreaterThan(.09);
    expect(rms(data),kind).toBeLessThan(.19);
    expect(rms(data.slice(0,50))).toBeLessThan(rms(data)*.28);
    expect(rms(data.slice(-200))).toBeLessThan(rms(data)*.25);
  }
  expect(lengths.size).toBe(8);
  expect(bytes).toBeLessThan(396*1024);
});

it('caps simultaneous snarls, keeping a separate spatial warning for a howler scream', () => {
  vi.stubGlobal('window',{addEventListener(){}});
  const settings = {onChange(){},data:{sfx:1}};
  const audio = new AudioManager(settings as unknown as Settings);
  const play = vi.spyOn(audio,'play').mockImplementation(()=>{});
  const ctx = {currentTime:0, state:'running', createBuffer:vi.fn(createBuffer)};
  audio.ctx = ctx as unknown as AudioContext;
  const p = {x:-8, y:2, z:4};
  audio.zombieCall('howler',{...p,x:300});
  for (let i=0;i<24;i++) audio.zombieCall('howler',p);
  audio.zombieCall('scream',p);
  expect(play.mock.calls.map(c=>c[0])).toEqual(['zombie-howler','zombie-scream']);
  expect(play.mock.calls[1].slice(4,7)).toEqual([-8,3.4,4]);
  ctx.currentTime = 1;
  audio.zombieCall('scream',p);
  settings.data.sfx = 0;
  audio.zombieCall('brute',p);
  expect(play).toHaveBeenCalledTimes(3);
  expect(ctx.createBuffer).toHaveBeenCalledTimes(2);
  play.mockClear();
  audio.survivalSignal('extract');
  expect(play.mock.calls.map(c=>c[1])).toEqual(['ui','ui','ui','ui']);
});

it('builds the pressure without restarting the score and leaves breaks, pause and results clear', () => {
  const zombies = {phase:'ready',wave:1,waves:5,left:20,frenzy:0};
  const game = {state:'playing',match:{zombies,player:{team:0,state:'alive'},over:false,winner:0}};
  const director = new MusicDirector();
  const cue = () => director.cue(game as unknown as Game);
  expect(cue()).toBe('hollow');
  zombies.phase = 'wave';
  expect(cue()).toBe('horde');
  zombies.frenzy = 2;
  expect(cue()).toBe('frenzy');
  zombies.phase = 'break';
  expect(cue()).toBe('hollow');
  zombies.phase = 'escape';
  expect(cue()).toBe('frenzy');
  game.state = 'paused';
  expect(cue()).toBe('quiet');
  game.state = 'results';
  expect(cue()).toBe('win');
  let density = 0;
  for (const layer of ['hollow','horde','frenzy'] as const) {
    expect(movement(layer)).toBe('hollow');
    expect(bpm[layer]).toBe(bpm.hollow);
    const notes = Array.from({length:128},(_,i)=>scoreStep(layer,i)).flat();
    expect(notes.length).toBeGreaterThan(density);
    expect(notes.every(n=>n.level>0 && n.beats>0 && n.midi>0)).toBe(true);
    density = notes.length;
  }
});
