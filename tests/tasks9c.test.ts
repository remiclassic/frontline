import {expect,test} from 'vitest';
import {world,match,cleanup,run,seed} from './harness';
import type {TaskRecord} from '../src/sim/Assignments';
import type {Fob} from '../src/sim/Match';
import {BUILD,FOB_MAX_SUPPLY} from '../src/config';

function setup(){
  seed(18);
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false,transport:'recovery'});
  const p=m.player,s=m.teams[p.team].find(o=>o.ai)!,cmd=m.commanders[p.team];
  const truck=m.vehicles.find(v=>v.team===p.team&&v.type==='truck')!;
  const log:TaskRecord[]=[];m.tasks.report=r=>log.push(r);
  for(const q of m.soldiers)q.respawnT=999;
  m.spawn(s,'hq');s.ai!.idleT=s.ai!.thinkT=0;
  return {w,m,p,s,cmd,truck,log};
}

test('command medical van treats a casualty, prevents duplicate responders and releases the crew',()=>{
  const {w,m,p,s,cmd,log}=setup();
  const van=m.vehicles.find(v=>v.spec.heal&&v.team===p.team)!;
  m.spawn(p,'hq');p.state='down';p.hp=0;p.downT=25;
  p.pos.copy(van.pos);p.pos.x+=4;
  s.pos.copy(van.pos);s.pos.x-=2;
  expect(cmd.supportStatus('medical')).toBe('');
  expect(m.tasks.jobs.size).toBe(0);
  expect(cmd.requestSupport('medical')).toBe('');
  expect(cmd.requestSupport('medical')).toContain('recharging');
  expect(m.tasks.owner(p)).toBe(s);
  run(m,6);
  expect(p.state).toBe('alive');expect(m.tasks.owner(p)).toBeUndefined();
  expect(log[0]).toMatchObject({duty:'transport',owner:s.id,outcome:'complete',reason:'revived'});
  expect(van.braking).toBe(false);cleanup(w,m);
});

test('engineer completes field service, then resumes normal duties',()=>{
  const {w,m,s,truck,cmd,log}=setup();
  s.cls='engineer';truck.hp=truck.spec.hp*0.4;s.pos.copy(truck.pos);s.pos.z+=3;
  expect(cmd.requestSupport('engineering')).toBe('');
  run(m,8);
  expect(truck.hp).toBeGreaterThanOrEqual(truck.spec.hp*0.75);
  expect(m.tasks.owner(truck)).toBeUndefined();
  expect(log[0]).toMatchObject({duty:'engineering',outcome:'complete'});
  cleanup(w,m);
});

test('recovery reservation cancels when driver leaves controls',()=>{
  const {w,m,s,truck,cmd,log}=setup();
  const rig=m.vehicles.find(v=>v.team===s.team&&v.variant==='recovery')!;
  s.pos.copy(rig.pos);s.pos.x+=2;
  truck.mob=0;
  expect(cmd.requestSupport('recovery')).toBe('');
  expect(m.tasks.owner(truck)).toBe(s);
  m.exitVehicle(s);
  expect(m.tasks.jobs.size).toBe(0);
  expect(log[0].reason).toBe('driver left controls');cleanup(w,m);
});

test('supply run abandons lost outpost, services two remaining sites and returns the truck',()=>{
  const {w,m,s,truck,cmd,log}=setup();
  const add=(id:number,dx:number,supplies:number)=>{
    const f:Fob={id,team:s.team,x:truck.pos.x+dx,z:truck.pos.z,y:truck.pos.y,ammo:BUILD.fobAmmo,supplies,hp:500,capT:0,yaw:0,cols:[]};
    m.fobs.push(f);return f;
  };
  const lost=add(1,120,0),a=add(2,8,FOB_MAX_SUPPLY-20),b=add(3,16,10);
  cmd.auto=false;
  cmd.crewTruck(s,truck,'supply',lost.x,lost.z);
  lost.team=1-s.team;
  a.supplies=5;truck.cargo=FOB_MAX_SUPPLY;
  run(m,2.5);
  expect(log[0].waiting).toBeGreaterThan(1);
  expect(lost.supplies).toBe(0);
  expect(a.supplies).toBe(FOB_MAX_SUPPLY);expect(b.supplies).toBeGreaterThan(10);
  expect(truck.driver).toBeFalsy();
  expect(log[0]).toMatchObject({duty:'supply',outcome:'complete',reason:'returned to base'});
  cleanup(w,m);
});

test('retry limits survive alternating tasks, with reasons retained on reassignment',()=>{
  const {w,m,s,p,truck,log}=setup();
  const other=m.teams[s.team].find(q=>q.ai&&q!==s)!;
  m.tasks.reserve(s,truck,'recovery',1,0);m.tasks.release(s,2,'failed','blocked');
  m.tasks.reserve(s,p,'rescue',1,3);m.tasks.release(s,4,'failed');
  expect(m.tasks.available(s,truck,6)).toBe(false);
  expect(m.tasks.reserve(other,truck,'recovery',1,6)?.previous).toBe('blocked');
  m.tasks.release(other,7,'cancel');
  expect(log[2].seconds).toBe(1);
  expect(m.tasks.available(s,truck,15)).toBe(true);
  cleanup(w,m);
});

test.each([true,false])('cancelling a supply order frees the truck, crew available %s',available=>{
  const {w,m,s,truck,cmd,log}=setup();
  const f:Fob={id:1,team:s.team,x:truck.pos.x+150,z:truck.pos.z,y:truck.pos.y,ammo:0,supplies:0,hp:500,capT:0,yaw:0,cols:[]};
  m.fobs.push(f);m.setCommanding(true);s.ai!.passive=!available;
  const order=cmd.orderLogistics('supply',f.x,f.z);
  if(typeof order==='string')throw Error(order);
  if(available)expect(m.tasks.owner(truck)).toBe(s);
  else expect(cmd.errand?.truck).toBe(truck);
  cmd.cancel(order);
  expect(m.tasks.owner(truck)).toBeUndefined();
  expect(cmd.errand).toBeNull();
  run(m,0.25);expect(truck.driver).toBeFalsy();
  if(available)expect(log[0].reason).toBe('commander cancelled');
  cleanup(w,m);
});
