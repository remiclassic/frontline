import {expect,test} from 'vitest';
import {world,match,seed,cleanup} from './harness';
import type {TaskRecord} from '../src/sim/Assignments';

test('a responder cannot cross the enclosed fence under a low ceiling',()=>{
  seed(93);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false,vehicles:false});
  const [s,p]=m.teams[0].filter(o=>o.ai);
  for(const o of m.soldiers)o.respawnT=999;
  m.spawn(s,'hq');m.spawn(p,'hq');
  s.cls='medic';s.ai!.idleT=s.ai!.thinkT=0;
  s.pos.set(-132.48,m.terrain.heightAt(-132.48,-32),-32);
  p.pos.set(-103,m.terrain.heightAt(-103,-31),-31);
  p.state='down';p.hp=0;p.downT=25;
  const roof=m.col.addBox(-132,-32,1.7,11,0,s.pos.y+1.95,s.pos.y+2.15);
  for(let i=0;i<110;i++){
    m.update(0.05);
    expect(s.vaulting).toBe(false);
  }
  expect(m.tasks.completed).toBe(0);
  m.col.remove(roof);cleanup(w,m);
});

test('a late dispatch does not interrupt care already provided by a parked van',()=>{
  seed(18);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false});
  const [s,p]=m.teams[0].filter(o=>o.ai);
  for(const o of m.soldiers)o.respawnT=999;
  m.spawn(s,'hq');m.spawn(p,'hq');
  const v=m.vehicles.find(o=>o.team===0&&o.spec.heal)!;
  s.pos.copy(v.pos);s.pos.x+=1.8;
  p.pos.copy(v.pos);p.pos.x+=6;
  p.state='down';p.hp=0;p.downT=2;
  const log:TaskRecord[]=[];m.tasks.report=r=>log.push(r);
  expect(m.commanders[0].requestSupport('medical')).toBe('');
  const start=v.pos.clone();
  for(let i=0;i<115&&!log.length;i++){
    m.update(0.05);
    expect(p.vehicle).toBeNull();
  }
  expect(v.pos.distanceTo(start)).toBeLessThan(0.2);
  expect(log[0]).toMatchObject({duty:'transport',reason:'revived',outcome:'complete'});
  expect(p.state).toBe('alive');cleanup(w,m);
});

test.each([
  [-132,-32,-103,-31],[-132,-23,-126,-7],[-13,-8,16,-10],[-13,-8,-15,-13],
  [-69,-26,-65,-21],[11,-22,7,-11]
])('valley responder from (%i,%i) to (%i,%i)',(x,z,tx,tz)=>{
  seed(93);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false,vehicles:false});
  const [s,p]=m.teams[0].filter(o=>o.ai);
  const log:TaskRecord[]=[];m.tasks.report=r=>log.push(r);
  for(const o of m.soldiers)o.respawnT=999;
  m.spawn(s,'hq');m.spawn(p,'hq');
  s.cls='medic';s.ai!.idleT=s.ai!.thinkT=0;
  s.pos.set(x,m.terrain.heightAt(x,z),z);
  p.pos.set(tx,m.terrain.heightAt(tx,tz),tz);
  m.col.resolveCircle(s.pos,0.4,s.pos.y,1.7);
  p.state='down';p.hp=0;p.downT=25;
  let airborneTicks=0;
  for(let i=0;i<440&&!log.length;i++){
    const before=s.pos.clone();
    m.update(0.05);
    if(s.vaulting){
      airborneTicks++;
      expect(s.pos.distanceTo(before)).toBeLessThan(0.55);
    }
  }
  if(x===-132&&z===-32)expect(airborneTicks).toBeGreaterThan(6);
  expect(s.vaulting).toBe(false);
  expect(s.airborne).toBe(false);
  expect(m.ai.navFails).toBe(0);
  expect(log[0]).toMatchObject({duty:'rescue',outcome:'complete'});
  cleanup(w,m);
});
