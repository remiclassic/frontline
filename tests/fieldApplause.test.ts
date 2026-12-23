import { expect, it } from 'vitest';
import { CLASS_IDS } from '../src/config';
import { ACTOR_WORDS, RemoteActors } from '../src/core/ActorSnapshot';
import { BattleFilm } from '../src/core/BattleFilm';
import { signaturesFor } from '../src/core/Celebrations';
import { FieldCelebrant } from '../src/render/FieldCelebrant';
import { AIBrain } from '../src/sim/AI';
import { CLASS_CHARACTER } from '../src/sim/CreatureMovement';
import { activeCelebration, fieldCelebrations, startCelebration, startReaction } from '../src/sim/FieldCelebration';
import { Soldier } from '../src/sim/Soldier';
import { SOCIAL_EMOTES } from '../src/warcamp/Emotes';
import { cleanup, match, world } from './harness';

function spectator(){
  const s=new Soldier(5,'Thistle',0,'leader');
  s.state='alive';
  s.ai=new AIBrain();
  return s;
}

it('keeps applause separate from the wardrobe and yields to gestures, activity and existing performances',()=>{
  const s=spectator();
  expect(startCelebration(s,10,'clap')).toBe(false);
  s.isPlayer=true;
  expect(startReaction(s,10,'clap')).toBe(false);
  s.isPlayer=false;
  s.gestureUntil=11;
  expect(startReaction(s,10,'cheer')).toBe(false);
  expect(startCelebration(s,12,'fox-crown')).toBe(true);
  expect(startReaction(s,13,'clap')).toBe(false);
  expect(activeCelebration(s,13)?.id).toBe('fox-crown');
  expect(startReaction(s,16,'clap')).toBe(true);
  s.gait.requestedX=1;
  expect(activeCelebration(s,16.5)).toBeUndefined();
  expect(startReaction(s,19,'cheer')).toBe(false);
});

it('preserves the original snapshot codes for every species and decodes a single Warcamp cycle',()=>{
  const s=spectator();
  for(const cls of CLASS_IDS){
    s.cls=cls;
    expect(fieldCelebrations(cls).map(m=>m.id)).toEqual([
      'wave','cheer','bow','salute',...signaturesFor(CLASS_CHARACTER[cls]).map(m=>m.id),'clap',
    ]);
    const remote=new RemoteActors([s]);
    for(const id of ['clap','cheer'] as const){
      const start=s.celebrationUntil+1,duration=SOCIAL_EMOTES.find(m=>m.id===id)!.duration;
      expect(startReaction(s,start,id)).toBe(true);
      const packet=RemoteActors.capture(start,[s]);
      expect(packet.people).toHaveLength(ACTOR_WORDS);
      expect(remote.push(packet)).toBe(true);
      remote.sample(start);
      expect(activeCelebration(remote.people[0],start)).toMatchObject({id,duration});
      expect(activeCelebration(s,start+duration)).toBeUndefined();
    }
  }
});

it('replays two-paw claps and cheers, holds a quiet pose with reduced motion and clears on a seek',()=>{
  const w=world('valley'),m=match(w,{teamSize:4,vehicles:false});
  try{
    const s=m.squad[1];
    expect(m.spawn(s,'hq')).toBe(true);
    s.cls='leader';
    const index=m.soldiers.indexOf(s),film=new BattleFilm(m);
    for(const id of ['clap','cheer'] as const){
      m.time+=4;
      expect(startReaction(s,m.time,id)).toBe(true);
      film.record();
    }
    m.time+=1;
    film.record();
    const actor=film.sample(4).people[index],rig=new FieldCelebrant(actor,null,()=>0,null);
    try{
      const [left,right]=rig.joints.hands;
      const seek=(time:number,reduced=false)=>{
        film.sample(time);
        rig.play(actor,activeCelebration(actor,time)!,time,reduced,true);
      };
      seek(4.5);
      const open=left.distanceTo(right);
      seek(4.76);
      expect(open-left.distanceTo(right)).toBeGreaterThan(.2);
      seek(4.5,true);
      const held=right.clone();
      seek(4.76,true);
      expect(right.equals(held)).toBe(true);
      seek(8.42);
      expect(Math.min(left.y,right.y)).toBeGreaterThan(.8);
      expect(film.sample(0).people[index].celebration).toBe('');
    }finally{rig.dispose();}
  }finally{cleanup(w,m);}
});
