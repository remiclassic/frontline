import { afterEach, expect, it, vi } from 'vitest';
import { AudioManager } from '../src/audio/Audio';
import { CelebrationSounds } from '../src/audio/CelebrationSounds';
import slices from '../src/audio/celebrations.json';
import { signaturesFor } from '../src/core/Celebrations';
import type { Settings } from '../src/core/Settings';

afterEach(()=>vi.unstubAllGlobals());

const animals=['fox','badger','rabbit','otter','stag','owl','squirrel','beaver'] as const;
const names=Object.entries(slices).flatMap(([key,takes])=>takes.map((_,i)=>'celebration-'+key+i));

function perform(id:string,fps:number,duration=4){
  const play=vi.fn();
  const sounds=new CelebrationSounds({play});
  let frame=0;
  while(frame++<duration*fps)sounds.tick(id,frame/fps,1/fps,{x:2,y:3,z:4},.7,5);
  return play.mock.calls;
}

it('gives each performance its own rhythm across frame rates and uses every recorded family',()=>{
  const patterns=new Set<string>(),seen=new Set<string>();
  for(const animal of animals)for(const move of signaturesFor(animal)){
    const track=perform(move.id,60,move.duration);
    expect(track.length).toBeGreaterThanOrEqual(2);
    expect(perform(move.id,20,move.duration)).toEqual(track);
    expect(perform(move.id,144,move.duration)).toEqual(track);
    patterns.add(JSON.stringify(track));
    for(const [clip,bus,gain,rate,x,y,z,ref,range] of track){
      expect(names).toContain(clip);
      expect([bus,x,y,z,ref,range]).toEqual(['sfx',2,4.1,4,7,16]);
      expect(gain).toBeGreaterThan(0);
      expect(gain).toBeLessThan(.4);
      expect(rate).toBeGreaterThan(.75);
      expect(rate).toBeLessThan(1.3);
      seen.add(clip.slice('celebration-'.length,-1));
    }
  }
  expect(patterns.size).toBe(24);
  expect([...seen,'clap','cheer'].sort()).toEqual(Object.keys(slices).sort());
});

it('uses separate hands with a quieter ending and only one whoop per cheer',()=>{
  const claps=perform('clap',60);
  expect(claps).toHaveLength(5);
  expect(new Set(claps.map(([name])=>name)).size).toBe(5);
  expect(claps.at(-1)![2]).toBeLessThan(claps[0][2]);
  expect(perform('cheer',60)).toHaveLength(1);
  const play=vi.fn(),sounds=new CelebrationSounds({play});
  sounds.tick('cheer',.32,.02);
  sounds.tick('cheer',.32,.02);
  expect(play.mock.calls[0][0]).not.toBe(play.mock.calls[1][0]);
});

it('leaves skipped frames, paused actors, unknown gestures and future contacts silent',()=>{
  const play=vi.fn(),sounds=new CelebrationSounds({play});
  sounds.tick('clap',1.25,1.25);
  sounds.tick('clap',1.7,0);
  sounds.tick('clap',.22,-.15);
  sounds.tick('wave',.22,.05);
  sounds.tick('constructor',.22,.05);
  sounds.tick('cheer',.32,.05,undefined,0);
  expect(play).not.toHaveBeenCalled();
  sounds.tick('badger-drum',.23,.05);
  sounds.tick('badger-drum',.28,.05);
  expect(play).toHaveBeenCalledOnce();
  expect(play.mock.calls[0][4]).toBeUndefined();
});

it('resamples the cuts at the device rate and never installs a partial bank',async()=>{
  vi.stubGlobal('fetch',async()=>({ok:true,arrayBuffer:async()=>new ArrayBuffer(1)}));
  const sounds=new CelebrationSounds({play:vi.fn()});
  const buffers:Record<string,AudioBuffer>={};
  let duration=24;
  const ctx={
    decodeAudioData:async()=>({sampleRate:48000,getChannelData:()=>new Float32Array(duration*48000).fill(.5)}),
    createBuffer:(_:number,n:number)=>{
      const data=new Float32Array(n);
      return {getChannelData:()=>data};
    },
  } as unknown as AudioContext;
  sounds.build(ctx,buffers);
  expect(await sounds.ready).toBe(false);
  expect(Object.keys(buffers)).toEqual([]);
  duration=30;
  sounds.build(ctx,buffers);
  expect(await sounds.ready).toBe(true);
  expect(Object.keys(buffers)).toEqual(names);
  for(const clip of Object.values(buffers)){
    const data=clip.getChannelData(0);
    expect([data[0],data[100],data.at(-1)]).toEqual([0,.5,0]);
  }
});

it('respects master, effects and listener distance without generating tactical cues',()=>{
  vi.stubGlobal('window',{addEventListener(){}});
  vi.stubGlobal('document',{hidden:false});
  const data={master:1,sfx:1};
  const audio=new AudioManager({onChange(){},data} as unknown as Settings);
  const start=vi.fn(),emit=vi.spyOn(audio.cues,'emit');
  const ctx={
    state:'running',currentTime:1,
    createBufferSource:()=>({start,connect(){},playbackRate:{value:1}}),
    createGain:()=>({connect(){},gain:{value:0}}),
    createBiquadFilter:()=>({connect(){},frequency:{value:0},Q:{value:0}}),
  };
  Object.assign(audio,{ctx,buf:Object.fromEntries(names.map(name=>[name,{}]))});
  audio.setListener(0,1,0,0);
  const cheer=(x:number)=>audio.celebration('cheer',.32,.03,{x,y:0,z:0});
  cheer(17);
  data.sfx=0;cheer(3);
  data.sfx=1;data.master=0;cheer(3);
  expect(start).not.toHaveBeenCalled();
  data.master=1;cheer(3);
  expect(start).toHaveBeenCalledOnce();
  expect(emit).not.toHaveBeenCalled();
});
