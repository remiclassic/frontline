import { expect, it } from 'vitest';
import { CLASS_IDS } from '../src/config';
import { ACTOR_WORDS, RemoteActors } from '../src/core/ActorSnapshot';
import { BattleFilm } from '../src/core/BattleFilm';
import { COSMETICS } from '../src/core/Career';
import { signaturesFor } from '../src/core/Celebrations';
import { CLASS_CHARACTER } from '../src/sim/CreatureMovement';
import { activeCelebration, canCelebrate, startCelebration, stopCelebration } from '../src/sim/FieldCelebration';
import { planFootMotion } from '../src/sim/FootMotion';
import { Soldier } from '../src/sim/Soldier';
import { Vehicle } from '../src/sim/Vehicle';
import { SOCIAL_EMOTES } from '../src/warcamp/Emotes';
import { cleanup, match, world } from './harness';

function standing(){
  const s=new Soldier(11,'Thistle',0,'leader');
  s.state='alive';
  return s;
}

it('plays every species signature and classic for one Warcamp cycle on both live and sampled actors',()=>{
  const classics=COSMETICS.celebration.items.map(({id,name})=>({
    id,label:name,duration:SOCIAL_EMOTES.find(move=>move.id===id)!.duration,
  }));
  for(const cls of CLASS_IDS){
    const s=standing();
    s.cls=cls;
    s.gesture='point';
    for(const move of [...signaturesFor(CLASS_CHARACTER[cls]),...classics]){
      const {id,label,duration}=move, start=132.5;
      expect(startCelebration(s,start,id)).toBe(true);
      expect(activeCelebration(s,start)).toMatchObject({id,label,duration});
      expect(s.celebrationUntil).toBe(start+duration);
      expect(activeCelebration(s,start+duration)).toBeUndefined();
      const remote=new RemoteActors([s]);
      const frame=RemoteActors.capture(start,[s]);
      expect(frame.version).toBe(1);
      expect(frame.people).toHaveLength(ACTOR_WORDS);
      expect(remote.push(frame)).toBe(true);
      remote.sample(start);
      const actor=remote.people[0];
      expect(activeCelebration(actor,start)).toMatchObject({id,label,duration});
      expect(actor.celebrationUntil).toBeCloseTo(start+duration,4);
      expect([actor.gesture,actor.gestureUntil]).toEqual(['point',0]);
      stopCelebration(s);
      expect([s.celebration,s.celebrationUntil,s.gesture]).toEqual(['',0,'point']);
    }
  }
});

it('rejects a wrong species, bad clock or unknown move without changing the running performance',()=>{
  const s=standing();
  expect(startCelebration(s,2,'fox-crown')).toBe(true);
  const until=s.celebrationUntil;
  for(const id of ['badger-drum','point','__proto__',''])expect(startCelebration(s,3,id)).toBe(false);
  for(const time of [NaN,Infinity,-1])expect(startCelebration(s,time,'wave')).toBe(false);
  expect([s.celebration,s.celebrationUntil]).toEqual(['fox-crown',until]);
  s.cls='medic';
  expect(activeCelebration(s,3)).toBeUndefined();
});

it('yields immediately to movement, combat, injury, field gestures and care without consuming the action',()=>{
  const truck=new Vehicle(2,{x:0,z:0,yaw:0,team:0,type:'truck'});
  const incompatible:Partial<Soldier>[]=[
    {state:'dead'},{state:'down'},{hp:0},{zombie:'husk'},{knockdownT:.1},{vehicle:truck},
    {speed:2},{airborne:true},{sprinting:true},{crouch:true},{prone:true},{lean:.6},{vaulting:true},
    {climbing:true},{swimming:true},{dragging:standing()},{carrying:true},{treatT:.3},{bleed:.5},
    {reloadT:1},{aimWeight:.5},{burstLeft:2},{throwAt:5},{lastShotT:5},{lastHurtT:5},{inspectAt:5},
    {gesture:'tag',gestureUntil:6},{gesture:'signal',gestureUntil:6},
  ];
  for(const conflict of incompatible){
    const s=standing();
    expect(startCelebration(s,4,'fox-trot')).toBe(true);
    Object.assign(s,conflict);
    expect(activeCelebration(s,5)).toBeUndefined();
    expect(canCelebrate(s,5)).toBe(false);
    expect(startCelebration(s,5,'wave')).toBe(false);
    expect(s).toMatchObject(conflict);
  }
  const s=standing();
  s.gait.mode='turn';
  expect(startCelebration(s,0,'wave')).toBe(true);
  s.gait.requestedX=2;
  expect(activeCelebration(s,.1)).toBeUndefined();
});

it('clears an interrupted performance once and replays it on the correct side of a seek',()=>{
  const w=world('valley'),m=match(w,{teamSize:3},{cls:'leader',training:true});
  try{
    const s=m.player;
    expect(m.spawn(s,'hq')).toBe(true);
    const index=m.soldiers.indexOf(s),film=new BattleFilm(m);
    m.time=.2;
    expect(startCelebration(s,m.time,'fox-flourish')).toBe(true);
    film.record();
    s.speed=2;
    m.update(.1);
    expect([s.celebration,s.celebrationUntil]).toEqual(['',0]);
    s.speed=0;
    m.update(.1);
    film.record();
    expect(activeCelebration(s,m.time)).toBeUndefined();
    expect(film.sample(m.time).people[index].celebration).toBe('');
    expect(activeCelebration(film.sample(.2).people[index],.2)?.id).toBe('fox-flourish');
    expect(film.sample(0).people[index].celebration).toBe('');
    expect(s.celebration).toBe('');
    expect(startCelebration(s,m.time,'wave')).toBe(true);
    m.damage(s,1,null);
    expect(s.celebration).toBe('');
    expect(s.hp).toBe(99);
  }finally{cleanup(w,m);}
});

it('is available on deployment and again after letting go of movement at different frame rates',()=>{
  const w=world('valley'),m=match(w,{teamSize:3},{training:true});
  try{
    const s=m.player;
    expect(m.spawn(s,'hq')).toBe(true);
    expect(canCelebrate(s,m.time)).toBe(true);
    s.knockdownT=s.cooldown=s.bleed=s.reloadT=-.01;
    expect(canCelebrate(s,m.time)).toBe(true);
    for(const hz of [20,60,120]){
      const q={velX:6,velZ:0,stepX:0,stepZ:0};
      for(let i=0;i<hz/3;i++){
        planFootMotion(m,s,q,0,0,1/hz);
        s.speed=Math.hypot(q.stepX,q.stepZ)*hz;
        s.gait.step(s,1/hz,q.stepX,q.stepZ,0);
        if(!i)expect(canCelebrate(s,m.time)).toBe(false);
      }
      expect(canCelebrate(s,m.time)).toBe(true);
    }
  }finally{cleanup(w,m);}
});

it('ends on the match clock, a new field signal, boarding or death without delaying those actions',()=>{
  const w=world('valley'),m=match(w,{teamSize:3},{training:true});
  try{
    const s=m.player;
    expect(m.spawn(s,'hq')).toBe(true);
    expect(startCelebration(s,m.time,'bow')).toBe(true);
    m.time=s.celebrationUntil-.01;
    m.update(.02);
    expect([s.celebration,s.celebrationUntil]).toEqual(['',0]);
    expect(startCelebration(s,m.time,'salute')).toBe(true);
    s.gesture='point';s.gestureUntil=m.time+2;
    m.update(.02);
    expect([s.celebration,s.gesture]).toEqual(['','point']);
    expect(s.gestureUntil).toBeGreaterThan(m.time);
    m.time=s.gestureUntil;
    const v=new Vehicle(2,{x:s.pos.x,z:s.pos.z,yaw:0,team:s.team,type:'truck'});
    expect(startCelebration(s,m.time,'cheer')).toBe(true);
    expect(m.enterVehicle(s,v)).toBe(true);
    expect(s.celebration).toBe('');
    m.exitVehicle(s,true);
    expect(startCelebration(s,m.time,'wave')).toBe(true);
    m.kill(s);
    expect([s.celebration,s.celebrationUntil]).toEqual(['',0]);
  }finally{cleanup(w,m);}
});

it('preserves v1 vault anchors and clears stale poses when sampling reordered frames',()=>{
  const s=standing(),remote=new RemoteActors([s]);
  const idle=RemoteActors.capture(0,[s]);
  startCelebration(s,1,'fox-trot');
  const pose=RemoteActors.capture(1,[s]);
  s.vaultPoint={x:2,y:3,z:4};
  s.vaulting=true;
  s.lastShotT=s.inspectAt=s.throwAt=s.lastHurtT=1.99;
  s.reloadT=1;
  s.gait.mode='vault';
  s.gait.requestedX=2;
  expect(remote.push(RemoteActors.capture(2,[s]))).toBe(true);
  expect(remote.push(idle)).toBe(true);
  expect(remote.push(pose)).toBe(true);
  const actor=remote.people[0];
  remote.sample(1);
  expect(actor.celebration).toBe('fox-trot');
  remote.sample(2);
  expect(actor.vaultPoint).toEqual(s.vaultPoint);
  expect(actor.celebration).toBe('');
  remote.sample(1);
  expect(actor.vaultPoint).toBeUndefined();
  expect(activeCelebration(actor,1)?.id).toBe('fox-trot');
  remote.sample(0);
  expect([actor.celebration,actor.celebrationUntil]).toEqual(['',0]);
  const bad=new RemoteActors([s]);
  const code=pose.people.findIndex((n,i)=>idle.people[i]!==n);
  pose.people[code]=999;
  expect(bad.push(pose)).toBe(false);
});
