import { expect, onTestFinished, test } from 'vitest';
import { Scene, PerspectiveCamera } from 'three/webgpu';
import type { Game } from '../src/Game';
import { mulberry32 } from '../src/core/math';
import { signature } from '../src/core/Celebrations';
import { CLASS_CHARACTER } from '../src/sim/CreatureMovement';
import { CampCelebrations } from '../src/warcamp/CampCelebrations';
import { Residents, routines } from '../src/warcamp/Residents';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { Visitors } from '../src/warcamp/Visitors';
import type { Walker } from '../src/warcamp/Walker';
import { world } from './harness';

function camp() {
  const {col,terrain}=world('warcamp',CAMP_MAP);
  const camera=new PerspectiveCamera(60,16/9,.1,180);
  camera.position.set(0,6,30);
  camera.lookAt(0,5,18);
  const game={col,terrain,gr:{camera,scene:new Scene(),hour:12},
    settings:{data:{quality:'medium',reducedMotion:false}}} as unknown as Game;
  const w={x:0,y:4,z:27,heading:0,actor:{emoteName:'idle'}} as unknown as Walker;
  const shows=new CampCelebrations(game);
  const jobs=routines().map(q=>({x:q.stops[0][0],z:q.stops[0][1]}));
  const v=new Visitors(game,jobs,mulberry32(8));
  onTestFinished(()=>v.dispose());
  function run(seconds:number) {
    for(let n=0;n<seconds*20;n++){
      shows.tick(.05,w);
      v.tick(.05,w,shows);
    }
  }
  return {v,game,camera,w,shows,run};
}

test('a clean sprint and jump earns a grounded Branch Bounce, then the visitor resumes roaming',()=>{
  const {v,run,w}=camp(),runner=v.players.find(q=>q.name==='PineByte')!;
  run(.6);
  expect(runner.flight).toBeGreaterThan(0);
  expect(runner.actor.emoteName).toBe('idle');
  run(2.5);
  expect(runner.actor.emoteName).toBe('squirrel-spring');
  expect(runner.actor.focus).toBe(w);
  expect(runner.speed+runner.flight).toBe(0);
  expect(v.players.filter(q=>signature(q.actor.emoteName))).toHaveLength(1);
  const {x,z}=runner;
  run(5);
  expect(signature(runner.actor.emoteName)).toBeUndefined();
  expect(Math.hypot(runner.x-x,runner.z-z)).toBeGreaterThan(1);
});

test('a dancer can earn an encore from the player and interrupt it for a new greeting',()=>{
  const {v,w,run}=camp(),dancer=v.players.find(q=>q.cls==='medic')!;
  run(.05);
  v.react(w,'dance',dancer.name);
  run(1);
  expect(dancer.actor.emoteName).toBe('dance');
  v.react(w,'clap',dancer.name);
  run(1);
  expect(dancer.actor.emoteName).toBe('rabbit-heart');
  v.react(w,'wave',dancer.name);
  run(1);
  expect(dancer.actor.emoteName).toBe('wave');
  expect(v.players.some(q=>signature(q.actor.emoteName))).toBe(false);
});

test('a mechanic finishes the actual gear animation before celebrating and can still greet the player',()=>{
  const {game,w,camera,shows}=camp(),residents=new Residents(game);
  onTestFinished(()=>residents.dispose());
  const cog=residents.locate('Cog')!;
  w.x=cog.x-3;
  w.z=cog.z;
  w.y=game.terrain.heightAt(w.x,w.z);
  camera.position.set(w.x,w.y+1.5,w.z);
  camera.lookAt(cog.x,w.y+1.2,cog.z);
  cog.gesture=0;
  const step=()=>{shows.tick(.1,w);residents.tick(.1,w,shows);};
  for(let n=0;n<15;n++)step();
  expect(cog.actor.emoteName).toBe('tinker');
  expect(cog.prop?.visible).toBe(true);
  for(let n=0;n<35;n++)step();
  expect(cog.actor.emoteName).toBe('otter-shell');
  expect(cog.prop?.visible).toBe(false);
  residents.engage(cog.person);
  step();
  expect(cog.actor.emoteName).toBe('wave');
});

test('the royal courier calls out once on reaching the delivery post, never while en route',()=>{
  const {game,w,camera,shows}=camp(),residents=new Residents(game);
  onTestFinished(()=>residents.dispose());
  const bryn=residents.locate('Bryn')!;
  bryn.k=1;
  const [x,z]=bryn.stops[bryn.k];
  bryn.x=x;bryn.z=z+1;bryn.yaw=0;
  w.x=x;w.z=z+4;
  const y=game.terrain.heightAt(x,z);
  camera.position.set(w.x,y+1.6,w.z);
  camera.lookAt(x,y+1.2,z);
  const step=()=>{shows.tick(.1,w);residents.tick(.1,w,shows);};
  step();
  expect(bryn.actor.emoteName).toBe('idle');
  for(let n=0;n<15;n++)step();
  expect(bryn.z).toBeCloseTo(z);
  expect(bryn.actor.emoteName).toBe('stag-call');
  for(let n=0;n<38;n++)step();
  expect(bryn.actor.emoteName).toBe('idle');
});

test('missed moments spend no cooldown and one shared audience paces every species',()=>{
  const {v,w,camera,shows,game}=camp();
  const [rabbit,squirrel]=v.players.map(p=>p.actor);
  const stage=(a:typeof rabbit)=>a.tick(.05,1,22,Math.PI,0,4);
  stage(rabbit);stage(squirrel);
  shows.tick(.1);
  expect(shows.play(rabbit,'sprint')).toBe(0);
  shows.tick(.1,w);
  camera.lookAt(0,5,50);
  expect(shows.play(rabbit,'sprint')).toBe(0);
  camera.lookAt(0,5,18);
  const wall=game.col.addBox(0,25.5,4,.2,0,4,7);
  try {expect(shows.play(rabbit,'sprint')).toBe(0);}
  finally {game.col.remove(wall);}
  expect(shows.play(rabbit,'sprint')).toBeGreaterThan(0);
  rabbit.emote('idle');
  shows.tick(39,w);
  expect(shows.play(squirrel,'sprint')).toBe(0);
  shows.tick(2,w);
  expect(shows.play(rabbit,'sprint')).toBe(0);
  expect(shows.play(squirrel,'sprint')).toBeGreaterThan(0);
  for(const p of v.players)for(const feat of ['applause','sprint'] as const){
    shows.tick(121,w);
    p.actor.emote('idle');
    stage(p.actor);
    expect(shows.play(p.actor,feat)).toBeGreaterThan(0);
    expect(signature(p.actor.emoteName)?.character).toBe(CLASS_CHARACTER[p.cls]);
  }
});
