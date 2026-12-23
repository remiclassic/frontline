import { expect, it, vi } from 'vitest';
import { RemoteActors } from '../src/core/ActorSnapshot';
import { DEFAULT_LOOK } from '../src/core/Career';
import { signature } from '../src/core/Celebrations';
import { playFieldCelebrations } from '../src/render/FieldCelebrationAudio';
import { HonorActors } from '../src/render/HonorActors';
import { AIBrain } from '../src/sim/AI';
import { startCelebration, startReaction, stopCelebration } from '../src/sim/FieldCelebration';
import { Soldier } from '../src/sim/Soldier';

function cast(){
  const hero=new Soldier(3,'Thistle',0,'leader'),friend=new Soldier(7,'Clover',0,'medic');
  hero.state=friend.state='alive';
  hero.spawnCount=friend.spawnCount=1;
  hero.isPlayer=true;
  friend.ai=new AIBrain();
  hero.pos.set(1,2,3);
  friend.pos.set(5,2,1);
  const people=[hero,friend],audio={celebration:vi.fn()};
  return {hero,friend,people,audio};
}

it('samples each performer once at the correct age on a shared frame, including a delayed audience response',()=>{
  const {hero,friend,people,audio}=cast();
  expect(startCelebration(hero,10,'fox-crown')).toBe(true);
  expect(startReaction(friend,10.75,'clap')).toBe(true);
  playFieldCelebrations(audio,people,10.96875,11);
  expect(audio.celebration.mock.calls).toEqual([
    ['fox-crown',expect.closeTo(1),.03125,hero.pos,1,hero.id],
    ['clap',expect.closeTo(.25),.03125,friend.pos,.7,friend.id],
  ]);
  playFieldCelebrations(audio,people,11,11);
  playFieldCelebrations(audio,people,11,10.9);
  hero.gait.requestedX=1;
  stopCelebration(friend);
  playFieldCelebrations(audio,people,11,11.05);
  expect(audio.celebration).toHaveBeenCalledTimes(2);
});

it('samples the two-second wheel cheer quietly without voicing automatic gestures, dead or absent actors',()=>{
  const {hero,friend,people,audio}=cast();
  hero.gesture=friend.gesture='cheer';
  hero.gestureUntil=friend.gestureUntil=4;
  playFieldCelebrations(audio,people,2.375,2.5);
  expect(audio.celebration.mock.calls).toEqual([['cheer',.5,.125,hero.pos,.5,hero.id]]);
  hero.state='dead';
  playFieldCelebrations(audio,people,2.5,2.6);
  hero.state='alive';
  hero.spawnCount=0;
  playFieldCelebrations(audio,people,2.6,2.7);
  hero.spawnCount=1;
  playFieldCelebrations(audio,people,4,4.05);
  expect(audio.celebration).toHaveBeenCalledOnce();
});

it('uses the sampled clock and positions for replay and ignores expired clips',()=>{
  const {friend,people,audio}=cast();
  const recording=new RemoteActors(people);
  expect(startReaction(friend,8,'cheer')).toBe(true);
  recording.push(RemoteActors.capture(9,people));
  stopCelebration(friend);
  friend.pos.x=500;
  recording.sample(9);
  playFieldCelebrations(audio,recording.people,8.9375,9,true);
  const recorded=recording.people[1];
  expect(recorded.pos.x).toBe(5);
  expect(audio.celebration.mock.calls).toEqual([['cheer',1,.0625,recorded.pos,.52,friend.id]]);
  playFieldCelebrations(audio,recording.people,10.5,10.55,true);
  expect(audio.celebration).toHaveBeenCalledOnce();
});

it('centres only the lead VIP on its first cycle, with no sound on settling, repeated loops or disposal',()=>{
  const {hero,people,audio}=cast();
  const actors=new HonorActors(null,people,null,{...DEFAULT_LOOK,celebration:'fox-crown'},undefined,audio);
  try{
    actors.update(0,false);
    actors.update(.05,true);
    expect(audio.celebration).not.toHaveBeenCalled();
    actors.update(.2,false);
    expect(audio.celebration.mock.calls).toEqual([['fox-crown',.08,.08,undefined,.8,hero.id]]);
    const duration=signature('fox-crown')!.duration;
    for(let t=.08;t<=duration;t+=.08)actors.update(.08,false);
    const calls=audio.celebration.mock.calls;
    expect(calls.length).toBeGreaterThan(10);
    expect(calls.every(([id,age])=>id==='fox-crown'&&age<=duration)).toBe(true);
    const count=calls.length;
    for(let i=0;i<80;i++)actors.update(.08,false);
    expect(calls).toHaveLength(count);
  }finally{actors.dispose();}
  audio.celebration.mockClear();
  actors.update(.05,false);
  expect(audio.celebration).not.toHaveBeenCalled();
});
