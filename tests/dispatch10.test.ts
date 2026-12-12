import {expect,test} from 'vitest';
import {world,match,seed,cleanup,run} from './harness';
import type {TaskRecord} from '../src/sim/Assignments';
import {HQ} from '../src/world/Layout';

function setup(medical:boolean,offset=20){
  seed(18);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false,transport:'recovery'});
  const [s,p]=m.teams[0].filter(q=>q.ai);
  const v=m.vehicles.find(v=>v.team===0&&(medical?v.spec.heal:v.variant==='recovery'))!;
  const q=m.vehicles.find(v=>v.team===0&&v.type==='truck')!;
  const log:TaskRecord[]=[];m.tasks.report=r=>log.push(r);
  for(const o of m.soldiers)o.respawnT=999;
  m.time=12;m.spawn(s,'hq');s.ai!.idleT=s.ai!.thinkT=0;
  v.pos.set(HQ[0].x+(medical?25:90),0,offset);v.pos.y=m.terrain.heightAt(v.pos.x,v.pos.z);
  v.yaw=-Math.PI/2;
  s.pos.copy(v.pos);s.pos.z+=2;
  if(medical){
    m.spawn(p,'hq');p.state='down';p.hp=0;p.downT=25;
    p.pos.copy(v.pos);p.pos.x+=11;p.pos.y=m.terrain.heightAt(p.pos.x,p.pos.z);
  }else{
    q.pos.copy(v.pos);q.pos.x+=12;q.pos.y=m.terrain.heightAt(q.pos.x,q.pos.z);
    q.mob=0;q.hp=q.spec.hp*0.35;
  }
  return {m,w,v,s,p,q,log};
}
test.each([-40,20,60])('autonomous pickup, ride to treatment, discharge and release (lane %i)',offset=>{
  const {m,w,v,p,s,log}=setup(true,offset);
  let aboard=false,distance=0;
  const start=p.pos.clone();
  for(let i=0;i<700&&p.state==='down';i++){
    m.update(0.05);
    if(p.vehicle===v){aboard=true;distance=Math.max(distance,p.pos.distanceTo(start));}
  }
  expect(Math.hypot(v.pos.x-HQ[0].x,v.pos.z-HQ[0].z)).toBeLessThan(11);
  expect(aboard).toBe(true);
  expect(distance).toBeGreaterThan(10);
  expect(p.state).toBe('alive');expect(p.vehicle).toBeFalsy();
  expect(log[0]).toMatchObject({owner:s.id,duty:'transport',outcome:'complete',reason:'revived'});
  expect(m.tasks.owner(p)).toBeUndefined();cleanup(w,m);
});
test.each([-40,20,60])('autonomous dispatch, towing and service (lane %i)',offset=>{
  const {m,w,v,s,q,log}=setup(false,offset);
  const start=q.pos.clone();
  let attached=false;
  for(let i=0;i<1200&&!log.length;i++){
    m.update(0.05);
    if(v.tow===q)attached=true;
  }
  expect(Math.hypot(v.pos.x-HQ[0].x,v.pos.z-HQ[0].z)).toBeLessThan(76);
  expect(attached).toBe(true);
  expect(start.distanceTo(q.pos)).toBeGreaterThan(10);
  expect(log[0]).toMatchObject({owner:s.id,duty:'recovery',outcome:'complete'});
  expect(v.tow).toBeFalsy();expect(q.mob).toBeGreaterThanOrEqual(0.75);cleanup(w,m);
});

test('recovery interrupted after hookup releases the vehicle and the claim',()=>{
  const {m,w,v,q,s,log}=setup(false);
  for(let i=0;i<200&&!v.tow;i++)m.update(0.05);
  expect(v.tow===q).toBe(true);
  m.exitVehicle(s);
  expect(v.tow).toBeNull();expect(m.tasks.owner(q)).toBeUndefined();
  expect(log[0]).toMatchObject({outcome:'cancel',reason:'driver left controls'});
  cleanup(w,m);
});

test('a blocked connection never attaches or credits a tow and throttles retries',()=>{
  const {m,w,v,q,s,log}=setup(false);
  const wall=m.col.addBox(v.pos.x+6,v.pos.z,0.5,35,0,v.pos.y-5,v.pos.y+8);
  run(m,10);
  expect(log[0]).toMatchObject({duty:'recovery',outcome:'failed'});
  expect(m.tasks.owner(q)).toBeUndefined();expect(v.tow).toBeFalsy();
  expect(m.tasks.available(s,q,m.time)).toBe(false);
  m.col.remove(wall);cleanup(w,m);
});
