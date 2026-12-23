import {expect,test} from 'vitest';
import {world,match,seed,cleanup,run} from './harness';
import type {TaskRecord} from '../src/sim/Assignments';
import {HQ} from '../src/world/Layout';
import {roomPoint} from '../src/world/Indoor';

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
test.each([[-40,20],[20,20],[60,20],[-40,30]])('autonomous pickup, ride to treatment, discharge and release (lane %i, %i Hz)',(offset,hz)=>{
  const {m,w,v,p,s,log}=setup(true,offset);
  let aboard=false,distance=0;
  const start=p.pos.clone();
  for(let i=0;i<35*hz&&p.state==='down';i++){
    m.update(1/hz);
    if(p.vehicle===v){aboard=true;distance=Math.max(distance,p.pos.distanceTo(start));}
  }
  expect(Math.hypot(v.pos.x-HQ[0].x,v.pos.z-HQ[0].z)).toBeLessThan(11);
  expect(aboard).toBe(true);
  expect(distance).toBeGreaterThan(10);
  expect(p.state).toBe('alive');expect(p.vehicle).toBeFalsy();
  expect(log[0]).toMatchObject({owner:s.id,duty:'transport',outcome:'complete',reason:'revived'});
  expect(m.tasks.owner(p)).toBeUndefined();cleanup(w,m);
});

test('an earlier detour does not end the pickup as soon as the patient receives aid',()=>{
  const {m,w,v,p,s,log}=setup(true,60);
  m.update(.05);
  expect(v.driver===s).toBe(true);
  v.ai!.fails=1;
  p.pos.copy(v.pos);p.pos.x+=6;
  p.pos.y=m.terrain.heightAt(p.pos.x,p.pos.z);
  m.update(.05);
  expect(p.aid).toBe('Medical transport');
  for(let i=0;i<100 && !p.vehicle;i++)m.update(.05);
  expect(p.vehicle===v).toBe(true);
  expect(log).toHaveLength(0);
  cleanup(w,m);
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

test('lost connection does not trigger immediate repeat pickup by the same rig crew',()=>{
  const {m,w,v,q,s,log}=setup(false);
  for(let i=0;i<200&&!v.tow;i++)m.update(0.05);
  expect(v.tow===q).toBe(true);
  run(m,0.2);
  v.tow=null;
  run(m,1);
  expect(log[0]).toMatchObject({outcome:'cancel',reason:'connection lost'});
  expect(m.tasks.owner(q)).toBeUndefined();
  expect(m.tasks.available(s,q,m.time)).toBe(false);
  expect(m.tasks.available(s,q,m.time+31)).toBe(true);
  cleanup(w,m);
});

test('a blocked connection never attaches or credits a tow and throttles retries',()=>{
  const {m,w,v,q,s,log}=setup(false);
  const wall=m.col.addBox(v.pos.x+6,v.pos.z,0.5,35,0,v.pos.y-5,v.pos.y+8);
  run(m,10);
  expect(log[0]).toMatchObject({duty:'recovery',outcome:'failed',reason:'connection blocked'});
  expect(m.tasks.owner(q)).toBeUndefined();expect(v.tow).toBeFalsy();
  expect(m.tasks.available(s,q,m.time)).toBe(false);
  expect(m.tasks.available(s,q,m.time+13)).toBe(true);
  m.col.remove(wall);cleanup(w,m);
});

test('a temporary obstruction in hookup range can clear without losing the dispatch',()=>{
  const {m,w,v,q,s,log}=setup(false);
  const wall=m.col.addBox(v.pos.x+6,v.pos.z,0.5,35,0,v.pos.y-5,v.pos.y+8);
  for(let i=0;i<600 && v.pos.distanceTo(q.pos)>10;i++)m.update(1/60);
  expect(v.pos.distanceTo(q.pos)).toBeLessThanOrEqual(10);
  expect(m.clearTowLine(v,q)).toBe(false);
  run(m,1,1/60);
  expect(v.tow).toBeFalsy();
  expect(m.tasks.owner(q)).toBe(s);
  m.col.remove(wall);
  for(let i=0;i<180 && !v.tow;i++)m.update(1/60);
  expect(v.tow===q).toBe(true);
  expect(log).toHaveLength(0);
  cleanup(w,m);
});

test('a recovery driver can detour around a short wall before connecting',()=>{
  const {m,w,v,q,log}=setup(false);
  const wall=m.col.addBox(v.pos.x+6,v.pos.z,0.5,5,0,v.pos.y-5,v.pos.y+8);
  expect(m.clearTowLine(v,q)).toBe(false);
  for(let i=0;i<240 && !v.tow;i++)m.update(.05);
  expect(v.tow===q).toBe(true);
  expect(m.clearTowLine(v,q)).toBe(true);
  expect(log).toHaveLength(0);
  m.col.remove(wall);cleanup(w,m);
});

test.each(['frostwatch','oakheart','sunstone'])('%s a medic descends a gallery to treat a casualty outside',id=>{
  seed(93);
  const w=world(id,undefined,true),m=match(w,{mode:'siege',vehicles:false,teamSize:6,events:false});
  const room=m.dyn.indoor.rooms.find(r=>r.gallery)!;
  const s=m.teams[0].find(s=>s.ai)!,p=m.player;
  for(const unit of m.soldiers)unit.respawnT=100;
  m.spawn(s,'hq');m.spawn(p,'hq');s.cls='medic';
  s.ai!.idleT=s.ai!.thinkT=0;
  const above=roomPoint(room,1,1),below=roomPoint(room,0,-6.2);
  s.pos.set(above.x,room.y+2.88,above.z);
  p.pos.set(below.x,m.terrain.heightAt(below.x,below.z),below.z);
  p.state='down';p.hp=0;p.downT=25;
  m.dyn.setDoor(m.col,room.door!,false);
  const log:TaskRecord[]=[];m.tasks.report=r=>log.push(r);
  for(let i=0;i<400&&p.state==='down';i++)m.update(0.05);
  expect(log[0]).toMatchObject({duty:'rescue',outcome:'complete'});
  expect(p.state).toBe('alive');expect(room.door!.open).toBe(true);
  expect(m.ai.navFails).toBe(0);
  cleanup(w,m);
});
