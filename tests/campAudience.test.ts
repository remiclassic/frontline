import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera, Scene } from 'three/webgpu';
import type { Game } from '../src/Game';
import { signature } from '../src/core/Celebrations';
import { mulberry32 } from '../src/core/math';
import { CampActor } from '../src/warcamp/CampActor';
import { CampCelebrations } from '../src/warcamp/CampCelebrations';
import { Residents } from '../src/warcamp/Residents';
import { Visitors } from '../src/warcamp/Visitors';
import type { Walker } from '../src/warcamp/Walker';

function gate(roll=.4) {
  const camera=new PerspectiveCamera(60,16/9,.1,180);
  camera.position.set(0,6,30);camera.lookAt(0,5,18);
  const game={gr:{scene:new Scene(),camera,hour:12},settings:{data:{quality:'medium',reducedMotion:false}},
    terrain:{heightAt:()=>4},col:{groundTop:()=>4,raycast:()=>false,resolveCircle:()=>false}} as unknown as Game;
  const hero=new CampActor(game,1,'leader',null,true),w={x:0,y:4,z:27,heading:0,actor:hero} as Walker;
  const visitors=new Visitors(game,[],mulberry32(8));
  const [rabbit,squirrel]=visitors.players;
  for(const p of visitors.players){
    p.wait=8;p.hop=false;p.gesture=undefined;
    if(p!==rabbit&&p!==squirrel)p.z=-24;
  }
  const shows=new CampCelebrations(game,[visitors],()=>roll);
  function run(t:number) {
    for(let i=0;i<Math.round(t*20);i++){
      hero.tick(.05,w.x,w.z,0);
      shows.tick(.05,w);
      visitors.tick(.05,w,shows);
    }
  }
  function play(preferred=''){
    hero.emote('fox-trot');
    shows.notice(hero,preferred);
  }
  run(.2);
  onTestFinished(()=>{visitors.dispose();hero.dispose();});
  return {game,hero,w,visitors,rabbit,squirrel,shows,play,run};
}

test('a tracked visitor turns toward a player after a beat, holds the reaction and yields to a greeting',()=>{
  const {w,visitors,rabbit,squirrel,shows,play,run}=gate();
  play(rabbit.name);
  run(.7);
  expect(rabbit.actor.emoteName).toBe('idle');
  rabbit.wait=.5;
  run(.7);
  expect(rabbit.actor.emoteName).toBe('clap');
  expect(shows.watching(rabbit.actor)).toBeDefined();
  expect(squirrel.actor.emoteName).toBe('idle');
  expect(rabbit.wait).toBeGreaterThan(0);
  visitors.react(w,'wave',rabbit.name);
  run(1);
  expect(rabbit.actor.emoteName).toBe('wave');
  expect(shows.watching(rabbit.actor)).toBeUndefined();
});

test('a resident applauds another animal, pauses their routine and stops immediately to talk',()=>{
  const {game,w,rabbit}=gate();
  const residents=new Residents(game);
  onTestFinished(()=>residents.dispose());
  const reed=residents.locate('Lieutenant Reed')!;
  const shows=new CampCelebrations(game,[residents],()=>.8);
  const frame=()=>{shows.tick(.05,w);residents.tick(.05,w,shows);};
  frame();frame();
  expect(shows.play(rabbit.actor,'sprint')).toBeGreaterThan(0);
  for(let i=0;i<26;i++)frame();
  expect(reed.actor.emoteName).toBe('cheer');
  expect(reed.actor.focus).toBe(rabbit.actor.root.position);
  reed.gesture=.01;
  frame();
  expect(reed.actor.emoteName).toBe('cheer');
  residents.engage(reed.person);
  frame();
  expect(reed.actor.emoteName).toBe('wave');
  expect(reed.actor.focus).toBe(w);
});

test('missed and interrupted shows do not spend cooldowns or recruit busy visitors',()=>{
  const {game,hero,w,shows,rabbit,squirrel,play,run}=gate();
  play();run(.4);hero.emote('idle');run(.8);
  play();shows.tick(.05);run(1.2);
  // The camera sees both actors but a wall separates the performer and audience.
  game.col.raycast=(_x,_y,z)=>z===w.z;
  play();run(1.2);
  expect(rabbit.actor.emoteName).toBe('idle');
  expect(squirrel.actor.emoteName).toBe('idle');
  game.col.raycast=()=>false;
  rabbit.actor.emote('sit');
  squirrel.gesture='point';squirrel.delay=2;
  play();run(1.2);
  expect(rabbit.actor.emoteName).toBe('sit');
  expect(squirrel.actor.emoteName).toBe('idle');
  expect(squirrel.gesture).toBe('point');
  rabbit.actor.emote('idle');
  play();run(1.2);
  expect(rabbit.actor.emoteName).toBe('clap');
});

test('a rare join uses the listener’s own species and cannot chain or bypass any cooldown',()=>{
  const {hero,w,shows,rabbit,squirrel,play}=gate(.05);
  const invite=(after:number)=>{
    hero.emote('idle');rabbit.actor.emote('idle');squirrel.actor.emote('idle');
    shows.tick(after,w);
    play(rabbit.name);shows.tick(1,w);
    return [rabbit.actor.emoteName,squirrel.actor.emoteName];
  };
  expect(invite(0)).toEqual(['rabbit-heart','idle']);
  shows.tick(1,w);
  expect(squirrel.actor.emoteName).toBe('idle');
  expect(invite(8)).toEqual(['idle','idle']);   // Camp is still quiet.
  expect(invite(3)).toEqual(['idle','clap']);   // Same listener needs 35 seconds.
  expect(invite(36)).toEqual(['clap','idle']);  // No second duet within 90 seconds.
  expect(invite(45)).toEqual(['clap','idle']);  // Rabbit still owes the 120-second signature wait.
  expect(invite(36)).toEqual(['rabbit-heart','idle']);
  hero.emote('idle');rabbit.actor.emote('idle');
  shows.tick(41,w);
  expect(shows.play(rabbit.actor,'sprint')).toBe(0);
  expect(shows.play(squirrel.actor,'sprint')).toBeGreaterThan(0);
  expect(signature(squirrel.actor.emoteName)?.character).toBe('squirrel');
});

test('an AI encore already has an audience and never requests a second round of applause',()=>{
  const {shows,rabbit,squirrel,run}=gate();
  rabbit.actor.emote('dance');
  expect(shows.play(rabbit.actor,'applause')).toBeGreaterThan(0);
  run(1.5);
  expect(squirrel.actor.emoteName).toBe('idle');
});
