import {expect,test} from 'vitest';
import {world,match,seed,cleanup} from './harness';
import {HQ} from '../src/world/Layout';
import type {TaskRecord} from '../src/sim/Assignments';

test('automatic dispatch skips impossible trips but still offers a human override',()=>{
  seed(18);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false});
  for(const o of m.soldiers)o.respawnT=999;
  const [s,p]=m.teams[0].filter(o=>o.ai);
  const van=m.vehicles.find(v=>v.team===0&&v.spec.heal)!;
  m.time=12;m.spawn(s,'hq');m.spawn(p,'hq');
  s.pos.copy(van.pos);s.pos.z+=2;s.ai!.thinkT=90;
  p.pos.copy(van.pos);p.pos.x+=110;p.state='down';p.hp=0;p.downT=2;
  const cmd=m.commanders[0];
  m.update(0.05);
  expect(m.tasks.support.transport.attempts).toBe(0);
  expect(cmd.supportStatus('medical')).toBe('');
  p.stabT=m.time+20;
  for(let i=0;i<50&&!m.tasks.owner(p);i++)m.update(0.05);
  expect(m.tasks.jobs.get(s)?.duty).toBe('transport');
  cleanup(w,m);
});

test.each([-40,20,60])('a slow trailer catches up before the rig breaks the tow on lane %i',z=>{
  seed(18);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false,transport:'recovery'});
  const s=m.teams[0].find(q=>q.ai)!;
  const rig=m.vehicles.find(q=>q.team===0&&q.variant==='recovery')!;
  const truck=m.vehicles.find(q=>q.team===0&&q.type==='truck')!;
  const log:TaskRecord[]=[];m.tasks.report=r=>log.push(r);
  for(const o of m.soldiers)o.respawnT=999;
  m.time=12;m.spawn(s,'hq');s.ai!.idleT=s.ai!.thinkT=0;
  const x=HQ[0].x+90;
  rig.pos.set(x,m.terrain.heightAt(x,z),z);rig.yaw=-Math.PI/2;
  s.pos.copy(rig.pos);s.pos.z+=2;
  truck.pos.set(x+12,m.terrain.heightAt(x+12,z),z);truck.mob=0;truck.hp=truck.spec.hp*0.35;
  for(let i=0;i<200&&!rig.tow;i++)m.update(0.05);
  expect(rig.tow===truck).toBe(true);
  // Reproduce the late return separation in seed 328, not a new attachment.
  truck.pos.set(rig.pos.x+14,m.terrain.heightAt(rig.pos.x+14,z),rig.pos.z);
  rig.yaw=Math.PI/2;
  rig.speed=5;
  m.update(0.05);
  expect(rig.braking).toBe(true);
  expect(rig.tow===truck).toBe(true);
  for(let i=0;i<1000&&!log.length;i++)m.update(0.05);
  expect(log[0]).toMatchObject({duty:'recovery',outcome:'complete'});
  expect(truck.mob).toBeGreaterThanOrEqual(0.75);
  expect(m.tasks.owner(truck)).toBeUndefined();
  cleanup(w,m);
});
