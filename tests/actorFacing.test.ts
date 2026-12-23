import { expect, onTestFinished, test } from 'vitest';
import { angleDiff } from '../src/core/math';
import { AIState } from '../src/sim/AI';
import { turnToward } from '../src/sim/Facing';
import { cleanup, match, seed, world } from './harness';

test('a near half-turn has the same heading after a half second on slow and fast frames',()=>{
  const start=2.92,goal=-.24;
  const headings=[20,30,60,120].map(hz=>{
    let yaw=start;
    for(let i=0;i<hz/2;i++){
      const next=turnToward(yaw,goal,1/hz,7,7);
      expect(next-yaw).toBeLessThanOrEqual(7/hz+1e-9);
      expect(next).toBeGreaterThan(yaw);
      yaw=next;
    }
    return yaw;
  });
  expect(Math.max(...headings)-Math.min(...headings)).toBeLessThan(1e-9);
  expect(Math.abs(angleDiff(headings[0],goal))).toBeLessThan(.27);
});

function approach(){
  seed(975);
  const w=world('valley'),m=match(w,{teamSize:6,vehicles:false,events:false});
  onTestFinished(()=>cleanup(w,m));
  for(const unit of m.soldiers)unit.respawnT=100;
  const s=m.teams[1][0], b=s.ai!;
  m.spawn(s,'hq');
  s.pos.set(0,80,.44);
  s.yaw=Math.PI;
  b.state=AIState.Move;
  b.thinkT=100;
  b.gx=3;b.gz=-4;
  const base=m.col.addBox(0,0,30,30,0,79.9,80);
  const wall=m.col.addBox(0,0,10,.04,0,80,84);
  onTestFinished(()=>{m.col.remove(wall);m.col.remove(base)});
  return {s,b,m,tick:()=>{m.time+=1/60;m.ai.update(1/60);}};
}

test('the body follows travel along a wall instead of steering into it',()=>{
  const {s,b,tick}=approach();
  for(let i=0;i<45;i++){
    const yaw=s.yaw;tick();
    expect(Math.abs(angleDiff(yaw,s.yaw))).toBeLessThan(.12);
  }
  expect(b.mz).toBeLessThan(-.8);
  expect(s.pos.z).toBeCloseTo(.44);
  expect(s.pos.x).toBeGreaterThan(1);
  expect(Math.abs(angleDiff(s.yaw,-Math.PI/2))).toBeLessThan(.05);
});

test('a stalled actor requests a walkable escape instead of teleporting to another navigation cell',()=>{
  const {s,b,m,tick}=approach();
  b.stuck=4;b.stuckT=1.21;
  b.sx=s.pos.x;b.sz=s.pos.z;
  const from=s.pos.clone();
  tick();
  expect(m.ai.navFails).toBe(1);
  expect(from.distanceTo(s.pos)).toBeLessThan(.13);
  expect(s.pos.z).toBeGreaterThanOrEqual(.44-1e-7);
});
