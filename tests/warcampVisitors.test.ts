import { test, expect, onTestFinished } from 'vitest';
import { Scene, PerspectiveCamera } from 'three/webgpu';
import type { Game } from '../src/Game';
import { angleDiff, mulberry32, yawTo } from '../src/core/math';
import { CLASS_IDS } from '../src/config';
import { Visitors } from '../src/warcamp/Visitors';
import type { Walker } from '../src/warcamp/Walker';
import { world } from './harness';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { routines } from '../src/warcamp/Residents';

import {ambientCount} from '../src/warcamp/CampPopulation';

function camp(seed=8,capacity=8){
  const {col,terrain}=world('warcamp',CAMP_MAP);
  const jobs=routines().map(q=>({x:q.stops[0][0],z:q.stops[0][1]}));
  const gr={scene:new Scene(),camera:new PerspectiveCamera()};
  gr.camera.position.set(0,6,30);
  const game={col,terrain,gr,settings:{data:{quality:'medium',reducedMotion:false}}} as unknown as Game;
  const w={x:0,y:4,z:27,yaw:0,get heading(){return this.yaw;}} as Walker;
  const visitors=new Visitors(game,jobs,mulberry32(seed),capacity);
  onTestFinished(()=>{
    visitors.dispose();
    expect(gr.scene.children).toHaveLength(0);
  });
  return {col,terrain,gr,game,w,visitors};
}

test.each([false,true])('the arrival has an active, distinct crowd, reduced motion %s',reduced=>{
  const {game,w,visitors:v}=camp();
  game.settings.data.reducedMotion=reduced;
  v.tick(0,w);
  expect(new Set(v.players.map(q=>q.name)).size).toBe(v.players.length);
  expect(new Set(v.players.map(q=>q.cls))).toEqual(new Set(CLASS_IDS));
  expect(v.players.filter(q=>Math.hypot(q.x-w.x,q.z-w.z)<6).length).toBeGreaterThanOrEqual(2);
  let airborne=false, sprint=false, wave=false;
  for(let i=0;i<50;i++) {
    v.tick(1/30,w);
    for(const p of v.players) {
      airborne ||= p.actor.soldier.airborne;
      sprint ||= p.actor.soldier.gait.mode==='sprint';
      wave ||= p.actor.emoteName==='wave';
    }
  }
  expect(airborne).toBe(!reduced);
  expect(sprint&&wave).toBe(true);
});

test('visitors keep roaming, pause independently and stay clear of scenery on the actual camp map',()=>{
  const {col,terrain,gr,w,visitors:v}=camp();
  // Exercise five minutes of route decisions with the rigs outside the draw radius.
  gr.camera.position.z=98;
  const history=v.players.map(p=>({x:p.x,z:p.z,distance:0,stopped:0,goals:new Set()}));
  for(let i=0;i<3000;i++){
    v.tick(.1,w);
    v.players.forEach((p,k)=>{
      const {x,z}=p,h=history[k];
      h.distance+=Math.hypot(h.x-x,h.z-z);
      h.x=x;h.z=z;
      if(p.wait>0)h.stopped++;
      h.goals.add(p.goal);
      if(col.resolveCircle({x,z},.39,terrain.heightAt(x,z),1.76,.4))throw Error(p.name+' blocked at '+x+', '+z);
    });
  }
  for(const h of history){
    expect(h.distance).toBeGreaterThan(250);
    expect(h.goals.size).toBeGreaterThanOrEqual(5);
    expect(h.stopped).toBeGreaterThan(400);
  }
});

test('a nearby visitor turns toward the player, joins a dance after a delay and returns to roaming',()=>{
  const {w,visitors:v}=camp();
  v.tick(0,w);
  v.react(w,'dance');
  const replies=v.players.filter(q=>q.actor.focus===w);
  expect(replies).toHaveLength(1);
  const p=replies[0], {x,z}=p;
  expect(p.actor.emoteName).toBe('idle');
  for(let i=0;i<24;i++)v.tick(.05,w);
  expect(p.actor.emoteName).toBe('dance');
  expect(Math.abs(angleDiff(p.yaw,yawTo(w.x-p.x,w.z-p.z)))).toBeLessThan(.02);
  for(let i=0;i<150;i++)v.tick(.05,w);
  expect(p.actor.focus).not.toBe(w);
  expect(Math.hypot(p.x-x,p.z-z)).toBeGreaterThan(1);
});

test('no response from behind the player or through a wall',()=>{
  const {w,visitors:v,col}=camp();
  const tracked=v.players.find(p=>p.cls==='medic')!;
  w.yaw=Math.PI;
  v.react(w,'wave',tracked.name);
  expect(v.players.some(q=>q.actor.focus===w)).toBe(false);
  w.yaw=0;
  const wall=col.addBox(0,25.5,4,.2,0,4,7);
  try {
    v.react(w,'wave',tracked.name);
    expect(v.players.some(q=>q.actor.focus===w)).toBe(false);
  } finally {col.remove(wall);}
  v.react(w,'cheer',tracked.name);
  for(let i=0;i<20;i++)v.tick(.05,w);
  expect(tracked.actor.focus).toBe(w);
  expect(tracked.actor.emoteName).toBe('clap');
});

test('public camp adapts to occupancy while a private party suppresses all extra actors and reactions',()=>{
  const {visitors:v,w}=camp(8,10);
  for(const [humans,expected] of [[1,10],[2,8],[3,8],[4,5],[5,5],[6,2],[7,2],[8,0],[1,10]]){
    for(let i=0;i<65;i++)v.tick(.1,w,undefined,ambientCount(humans));
    expect(v.present.length).toBe(expected);
  }
  v.tick(.016,w,undefined,0);
  expect(v.players.every(q=>!q.actor.root.visible)).toBe(true);
  expect([...v.onlookers()]).toHaveLength(0);
});
