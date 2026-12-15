import { afterEach, expect, it } from 'vitest';
import { signature } from '../src/core/Celebrations';
import { BattleFilm } from '../src/core/BattleFilm';
import { CLASS_CHARACTER } from '../src/sim/CreatureMovement';
import { activeCelebration, startCelebration, stopCelebration } from '../src/sim/FieldCelebration';
import { Match } from '../src/sim/Match';
import { nightBattle } from '../src/sim/ZombieSurvival';
import { AIState } from '../src/sim/AI';
import { match, run, seed, world } from './harness';

const random=Math.random;
let active:Match|undefined;
afterEach(()=>{
  active?.disposeBattleObjects();
  active=undefined;
  Math.random=random;
});

function battle(){
  const w=world('valley');
  seed(200);
  return active=match(w,{teamSize:8,vehicles:false,mode:'conquest',events:false});
}

// A real match with a stationary audience. Advance only the celebration clock
// to test spacing and interrupts independently of the squad's pathfinding.
function setup(){
  const m=battle(),[p,a,b]=m.squad;
  for(const s of [p,a,b])expect(m.spawn(s,'hq')).toBe(true);
  const flag=m.objectives[1],{x,z}=flag.def;
  flag.owner=0;
  p.pos.set(x,0,z);p.yaw=0;
  a.pos.set(x,0,z-5);
  b.pos.set(x+3,0,z+1);
  m.time=10;
  const advance=(dt:number)=>{
    m.time+=dt;
    for(const s of [p,a,b])if(s.celebration&&!activeCelebration(s,m.time))stopCelebration(s);
    m.celebrations!.update();
  };
  const capture=()=>m.ev.emit('capture',{obj:flag,team:flag.owner,prev:-1});
  return {m,p,a,b,flag,advance,capture};
}

it('allows a real medic to finish the rescue, stand up and perform Heart Hop before returning to duty',()=>{
  const m=battle(),p=m.player;
  m.deployPlayer('hq');
  run(m,10);
  expect(m.soldiers.some(s=>s.celebration)).toBe(false);
  m.damage(p,150,null);
  run(m,5);
  const medic=m.squad.find(s=>s.revives===1)!;
  expect(p.state).toBe('alive');
  expect(activeCelebration(medic,m.time)?.id).toBe('rabbit-heart');
  const film=new BattleFilm(m),at=m.time;
  film.record();
  run(m,5);
  film.record();
  expect(medic.celebration).toBe('');
  expect(film.sample(at).people[m.soldiers.indexOf(medic)].celebration).toBe('rabbit-heart');
  expect(film.sample(m.time).people.some(s=>s.celebration)).toBe(false);
});

it('selects a single contributor in front, spaces the whole group and rotates performers',()=>{
  const {m,a,b,advance,capture}=setup();
  a.cls='leader';
  capture();
  advance(.3);
  expect(a.celebration).toBe('');
  advance(.3);
  expect(a.celebration).toBe('fox-crown');
  expect(b.celebration).toBe('');
  advance(37);
  capture();
  advance(4);
  expect(m.soldiers.some(s=>s.celebration)).toBe(false);
  capture();
  advance(2);
  expect(a.celebration).toBe('');
  expect(signature(b.celebration)?.character).toBe(CLASS_CHARACTER[b.cls]);
  advance(80);
  capture();advance(1);
  expect(a.celebration).toBe('fox-crown');
});

it('never rewards neutralization, an uncredited arrival, a contested point or a stale opportunity',()=>{
  const {a,b,flag,advance,capture}=setup();
  flag.owner=-1;capture();flag.owner=0;
  advance(1);
  expect(a.celebration).toBe('');
  b.pos.x+=100;
  capture();flag.contested=true;advance(1);
  flag.contested=false;b.pos.x-=100;advance(2);
  expect([a.celebration,b.celebration]).toEqual(['','']);
  capture();
  a.spawnCount++;
  b.crouch=true;advance(2);b.crouch=false;advance(4);
  expect([a.celebration,b.celebration]).toEqual(['','']);
});

it('clears the player pose when control resets without a previous player',()=>{
  const {m,p,a}=setup();
  expect(startCelebration(p,m.time,'wave')).toBe(true);
  expect(startCelebration(a,m.time,'cheer')).toBe(true);
  m.ev.emit('control',{player:p});
  expect(p.celebration).toBe('');
  expect(p.celebrationUntil).toBe(0);
  expect(a.celebration).toBe('cheer');
});

it('respects a player performance and releases both poses during a change of control',()=>{
  const {m,p,a,b,advance,capture}=setup();
  expect(startCelebration(p,m.time,'wave')).toBe(true);
  capture();advance(2.5);
  expect([a.celebration,b.celebration]).toEqual(['','']);
  capture();advance(.5);
  expect(a.celebration).toBeTruthy();
  expect(startCelebration(p,m.time,'wave')).toBe(true);
  expect(m.control.take(a)).toBe('');
  expect(p.celebration).toBe('');
  expect(p.celebrationUntil).toBe(0);
  expect(a.celebration).toBe('');
  expect(a.celebrationUntil).toBe(0);
  expect(startCelebration(a,m.time,'cheer')).toBe(true);
  advance(.1);
  expect(a.celebration).toBe('cheer');
});

it('waits for safety, gives up on movement or danger, and never restarts the interrupted pose',()=>{
  const {m,p,a,b,advance}=setup();
  const foe=m.teams[1][0];
  foe.state='alive';foe.pos.copy(a.pos);
  m.ev.emit('revive',{by:a,target:p});
  advance(1);expect(a.celebration).toBe('');
  foe.pos.x+=100;
  a.ai!.reviveTarget=b;
  advance(1);expect(a.celebration).toBe('');
  a.ai!.reviveTarget=null;
  advance(.5);expect(a.celebration).toBeTruthy();
  foe.pos.copy(a.pos);
  advance(.05);expect(a.celebration).toBe('');
  foe.pos.x+=100;
  advance(.1);expect(a.celebration).toBe('');
});

it('ignores routine eliminations and rewards a quick pair in the same life only',()=>{
  const {m,a,advance}=setup();
  const kill=(i:number)=>m.ev.emit('kill',{attacker:a,target:m.teams[1][i]});
  kill(0);advance(1);
  expect(a.celebration).toBe('');
  m.ev.emit('kill',{attacker:null,target:a});
  kill(1);advance(1);
  expect(a.celebration).toBe('');
  kill(2);advance(1);
  expect(signature(a.celebration)?.character).toBe(CLASS_CHARACTER[a.cls]);
});

it('celebrates the successful courier or beast finisher and leaves bystanders alone',()=>{
  const {m,a,b,advance}=setup();
  a.cls='crewman';b.cls='rifleman';
  m.ev.emit('wildBank',{s:a,score:150});
  expect(m.celebrations!.finishingDelivery(a)).toBe(true);
  expect(m.celebrations!.finishingDelivery(b)).toBe(false);
  advance(1);
  expect([a.celebration,b.celebration]).toEqual(['beaver-stack','']);
  a.ai!.state=AIState.Revive;
  expect(m.celebrations!.finishingDelivery(a)).toBe(false);
  advance(.1);
  expect(a.celebration).toBe('');
  advance(41);
  m.ev.emit('hit',{attacker:b,beast:{},killed:false});advance(2);
  expect(b.celebration).toBe('');
  m.ev.emit('hit',{attacker:b,beast:{},killed:true});advance(2);
  expect(b.celebration).toBe('badger-lift');
});

it('reserves a wave celebration for the leading survivor and only during the break',()=>{
  const w=world('mourning');
  const m=active=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'leader',training:false,
    battle:nightBattle(),zombies:'normal'},w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  const [,a,b]=m.squad,night=m.zombies!;
  const advance=(dt:number)=>{m.time+=dt;m.celebrations!.update();};
  night.phase='wave';
  m.ev.emit('nightWave',1);
  for(const [i,attacker] of [a,b,b].entries()){
    const target=m.teams[1][i];
    m.ev.emit('kill',{attacker,target});
  }
  advance(2);
  expect([a.celebration,b.celebration]).toEqual(['','']);
  night.phase='break';
  m.ev.emit('nightBreak');
  advance(1);
  expect(a.celebration).toBe('');
  expect(b.celebration).toBeTruthy();
  night.phase='wave';
  advance(.1);
  expect(b.celebration).toBe('');
});
