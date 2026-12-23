import { afterEach, expect, it, vi } from 'vitest';
import { AudioManager } from '../src/audio/Audio';
import { SoundCues } from '../src/audio/SoundCues';
import type { Settings } from '../src/core/Settings';

afterEach(()=>vi.unstubAllGlobals());

it('selects a source independently at each listener and ignores nearby self noise',()=>{
  const cues=new SoundCues(()=>0);
  cues.emit(0,1.8,0);
  cues.emit(-6,1,0,.6,10);
  cues.emit(7,1,0,.9,10);
  const left=cues.loudest(-1,0,0)!;
  const right=cues.loudest(1,0,0)!;
  expect(left.x).toBe(-6);
  expect(right.x).toBe(7);
  expect(right.strength).toBeGreaterThan(left.strength);
  expect(right.strength).toBeLessThan(.9);
  expect(cues.loudest(0,50,0)).toBeUndefined();
  expect(cues.loudest(90,0,0)).toBeUndefined();
});

it('honours scheduled starts, ages out onsets and bounds bursts without recycling ids',()=>{
  let time=0;
  const cues=new SoundCues(()=>time);
  cues.emit(3,1,0,1,12,.5);
  expect(cues.loudest(0,0,0)).toBeUndefined();
  time=.5;
  const first=cues.loudest(0,0,0)!;
  time=.6;
  expect(cues.loudest(0,0,0)!.strength).toBeLessThan(first.strength);
  time=1;
  expect(cues.loudest(0,0,0)).toBeUndefined();
  cues.emit(2,1,0);
  for(let i=0;i<100;i++)cues.emit(90,0,0);
  expect(cues.loudest(0,0,0)).toBeUndefined();
  cues.clear();
  expect(cues.loudest(93,0,0)).toBeUndefined();
  cues.emit(2,1,0);
  expect(cues.loudest(0,0,0)!.id).toBeGreaterThan(first.id+100);
});

it('keeps a runner from turning towards their own last footfall',()=>{
  let time=0;
  const cues=new SoundCues(()=>time);
  cues.emit(0,0,0,.6,10);
  time=.2;
  expect(cues.loudest(0,0,1.6)).toBeUndefined();
  expect(cues.loudest(0,0,4)).toBeDefined();
});

function setup(){
  vi.stubGlobal('window',{addEventListener(){}});
  vi.stubGlobal('document',{hidden:false});
  const data={master:1,sfx:1,footsteps:1,ambient:1,music:0};
  const audio=new AudioManager({onChange(){},data} as unknown as Settings);
  const start=vi.fn(), pan=vi.fn(()=>({connect(){},pan:{value:0}}));
  const ctx={
    state:'running', currentTime:1,
    createBufferSource:()=>({connect(){},start,playbackRate:{value:1}}),
    createGain:()=>({connect(){},gain:{value:0}}),
    createBiquadFilter:()=>({connect(){},Q:{value:0},frequency:{value:0}}),
    createStereoPanner:pan,
  };
  const buf={glass:{},thud:{},hay:{},cannon:{},cannonb:{}};
  Object.assign(audio,{ctx,buf,buses:{music:{gain:{value:0}}}});
  return {audio,ctx,data,start,pan,hear:()=>audio.cues.loudest(0,0,0)};
}

it('only advertises audible world clips, after playback gates and the scheduled delay',()=>{
  const {audio,ctx,data,start,hear}=setup();
  audio.play('glass','ui',1,1,4,0,0);
  audio.play('glass','sfx',1);
  audio.play('missing','sfx',1,1,4,0,0);
  audio.play('glass','sfx',1,1,4,0,0,1,3);
  data.sfx=0;
  audio.glass(4,0,0);
  data.sfx=1;
  data.footsteps=0;
  audio.stepAt(4,0,0);
  expect(hear()).toBeUndefined();
  audio.play('glass','sfx',.6,1,4,0,0,6,70,.3);
  expect(start.mock.lastCall).toEqual([1.3]);
  expect(hear()).toBeUndefined();
  ctx.currentTime=1.31;
  expect(hear()?.x).toBe(4);
  audio.cues.clear();
  Object.assign(audio,{voices:37});
  audio.glass(4,0,0);
  expect(hear()).toBeUndefined();
});

it('preserves local playback while sharing the source with other listeners',()=>{
  const {audio,hear,start,pan}=setup();
  const p={x:4,y:0,z:0};
  audio.step(false,false,'grass',false,p);
  const step=hear()!;
  expect(step.x).toBe(4);
  expect(audio.cues.loudest(p.x,p.y,p.z)).toBeUndefined();
  audio.land(true,p);
  expect(hear()!.strength).toBeGreaterThan(step.strength);
  audio.cues.clear();
  audio.shot(0,4,1,0,true,true);
  expect(hear()?.y).toBe(1);
  expect(start).toHaveBeenCalledTimes(3);
  expect(pan).not.toHaveBeenCalled();
  audio.cues.clear();
  audio.stepAt(-4,0,0);
  expect(hear()?.x).toBe(-4);
  expect(pan).toHaveBeenCalledOnce();
});

it('plays contacts with no known origin without inventing a direction',()=>{
  const {audio,hear,start,pan}=setup();
  audio.setListener(6,1,0,0);
  audio.step(false,false);
  audio.land();
  expect(start).toHaveBeenCalledTimes(2);
  expect(pan).not.toHaveBeenCalled();
  expect(hear()).toBeUndefined();
});

it('places a wildlife call on the side heard by a turning listener',()=>{
  const {audio,data,hear}=setup();
  Object.assign(audio,{campAmbience:{update:()=>.85}});
  audio.setListener(0,1,0,Math.PI/2);
  audio.update(.02,undefined,false,'camp');
  expect(hear()?.z).toBeLessThan(-2);
  expect(hear()?.x).toBeCloseTo(0);
  audio.cues.clear();
  data.ambient=0;
  audio.update(.02,undefined,false,'camp');
  expect(hear()).toBeUndefined();
});
