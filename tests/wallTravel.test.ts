import { expect, onTestFinished, test } from 'vitest';
import { STAMINA } from '../src/config';
import { RemoteActors } from '../src/core/ActorSnapshot';
import { scene } from './movementScene';

test('a real Blackhammer Works container supports a run, kick and landing',()=>{
  const {m,s,keys,step,sprint,pc}=scene(60,'blackhammer');
  const x=-52+1.84,z=-19+6.5;
  s.pos.set(x,m.terrain.heightAt(x,z),z);
  sprint();keys.add('Space');step(18,'Space');
  expect(s.gait.mode).toBe('wallRun');
  keys.delete('Space');step(4);
  expect(s.gait.wallKick).toBeGreaterThan(.5);
  expect(pc.velX).toBeGreaterThan(2);
  step(54);
  expect(pc.onGround).toBe(true);
  expect(s.pos.x).toBeGreaterThan(x+1);
});

test.each([20,30,60,120])('sprint slide → wall run → kick → timed landing at %i Hz',hz=>{
  const {m,s,step,sprint,box,keys,pc}=scene(hz);
  s.cls='leader';s.equip();
  box(-1,-8,.42,18,0,80,84);
  sprint();step(Math.round(.2*hz),'KeyC');
  keys.add('Space');step(Math.round(.31*hz),'Space');
  expect(s.gait.mode).toBe('wallRun');
  expect(s.gait.wallSide).toBeCloseTo(-1);
  expect(s.gait.wallPhase).toBeGreaterThan(.4);
  expect(s.pos.x).toBeCloseTo(-.15,1);
  const z=s.pos.z;
  const remote=new RemoteActors([s],[]);
  expect(remote.push(RemoteActors.capture(0,[s]))).toBe(true);remote.sample(0);
  expect(remote.people[0].gait.mode).toBe('wallRun');
  expect(remote.people[0].gait.wallPhase).toBeCloseTo(s.gait.wallPhase);
  keys.delete('Space');step(Math.ceil(hz*.11));
  expect(pc.velY).toBeGreaterThan(1);
  expect(s.gait.wallKick).toBeGreaterThan(.7);
  expect(s.stamina).toBeCloseTo(1-STAMINA.slide-STAMINA.jump-STAMINA.wallRun-STAMINA.wallKick);
  for(let i=0;i<hz && pc.velY> -4.25 && s.airborne;i++)step();
  step(1,'KeyC');
  for(let i=0;i<hz&&s.airborne;i++)step();
  step(2);
  expect(s.pos.x).toBeGreaterThan(1);
  expect(z-s.pos.z).toBeGreaterThan(3.6);
  expect(['slide','roll']).toContain(s.gait.mode);
});

test.each([20,30,60,120])('scramble gets the hands on the edge, then restores the grounded stride at %i Hz',hz=>{
  const {s,step,sprint,box,keys,pc}=scene(hz);
  sprint(); const z=s.pos.z-2.1;
  box(0,z-3,3,3,0,80,82.45);
  keys.add('Space');step(Math.ceil(.32*hz),'Space');
  expect(s.gait.mode).toBe('scramble');
  expect(s.vaultPoint?.z).toBeCloseTo(z-.08);
  expect(s.airborne&&!s.vaulting).toBe(true);
  expect(s.gait.ledgeHeight).toBeCloseTo(82.45-s.pos.y);
  step(Math.round(.56*hz));
  expect(s.pos.y).toBeCloseTo(82.45);
  expect(s.pos.z).toBeLessThan(z-.6);
  expect(pc.onGround&&s.sprinting).toBe(true);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.scramble);
  expect(s.vaultPoint).toBeUndefined();
});

test.each(['blocked','too high','too thin','tap','exhausted'])('no scramble into an ineligible ledge (%s)',condition=>{
  const {s,step,sprint,box,keys}=scene();
  sprint();const z=s.pos.z-1.9, depth=condition==='too thin'?.1:2;
  box(0,z-depth,3,depth,0,80,condition==='too high'?83:82.5);
  if(condition==='blocked')box(0,z-1,1,1,0,83.8,84);
  if(condition==='exhausted')s.stamina=.11;
  if(condition!=='tap')keys.add('Space');
  step(20,'Space');expect(s.gait.scramble).toBe(0);
  step(36);expect(s.pos.y).toBeCloseTo(80);
  expect(s.pos.z).toBeGreaterThanOrEqual(z+.39);
});

test('an angled wall tracks the outside foot and removal drops support without a phantom kick',()=>{
  const {m,pc,s,step,sprint,box,keys}=scene();
  const yaw=.74;pc.yaw=yaw;
  const c=box(Math.cos(yaw),-Math.sin(yaw),.41,20,yaw,80,85);
  sprint();keys.add('Space');step(15,'Space');
  expect(s.gait.wallSide).toBeCloseTo(1);
  expect(s.gait.mode).toBe('wallRun');
  m.col.remove(c);step(1);
  expect(s.gait.mode).not.toBe('wallRun');
  keys.delete('Space');step(8);
  expect(s.gait.wallKick+s.gait.wallRun).toBe(0);
});

test('flush panels share the same stride clock and spend only one wall run',()=>{
  const {s,step,sprint,box,keys}=scene();
  sprint();const z=s.pos.z;
  box(1,z,.4,2,0,80,84);
  box(1,z-5,.4,3,0,80,84);
  keys.add('Space');step(30,'Space');
  expect(s.gait.mode).toBe('wallRun');
  expect(s.pos.z).toBeLessThan(z-3);
  expect(s.gait.wallPhase).toBeGreaterThan(.9);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.wallRun);
});

test.each([20,60,120])('a run spans low, narrow panels and recessed seams at %i Hz',hz=>{
  const {s,step,sprint,box,keys}=scene(hz);
  sprint();
  for(let i=0;i<10;i++)box(.72+(i%2)*.105,s.pos.z-i*.8,.14,.36,0,80,81.05,i%4);
  keys.add('Space');step(Math.round(.18*hz),'Space');
  let phase=s.gait.wallPhase;
  for(let i=0;i<Math.round(.37*hz);i++){
    step();
    expect(s.gait.mode).toBe('wallRun');
    expect(s.gait.wallPhase).toBeGreaterThan(phase);
    phase=s.gait.wallPhase;
  }
  expect(phase).toBeGreaterThan(.96);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.wallRun);
});

test('a shallow change of wall angle turns the run without starting another one',()=>{
  const {s,pc,step,sprint,box,keys}=scene();
  sprint();
  const yaw=-.28, edge=s.pos.z-2;
  box(1,edge+2,.4,2,0,80,84);
  box(.6+.4*Math.cos(yaw)-3*Math.sin(yaw),edge-.4*Math.sin(yaw)-3*Math.cos(yaw),.4,3,yaw,80,84);
  keys.add('Space');step(32,'Space');
  expect(s.gait.mode).toBe('wallRun');
  expect(pc.velX).toBeGreaterThan(1.9);
  expect(s.gait.wallForward).toBeCloseTo(Math.sin(yaw));
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.wallRun);
});

test.each([20,60,120].flatMap(hz=>[-1,1].map(side=>({hz,side}))))(
  'curved wall on side $side carries the stride and kicks along the new normal at $hz Hz',({side,hz})=>{
    const {s,m,pc,step,sprint,keys}=scene(hz);
    s.cls='leader';s.equip();sprint();
    const c=m.col.addCyl(side*2.06,s.pos.z-.6,1.6,80,85);
    onTestFinished(()=>m.col.remove(c));
    keys.add('Space');step(Math.round(.22*hz),'Space');
    for(let i=0;i<Math.round(.32*hz);i++){
      step();
      const r=Math.hypot(s.pos.x-c.x,s.pos.z-c.z);
      expect(s.gait.mode).toBe('wallRun');
      expect(r-c.r).toBeCloseTo(.43,2);
      expect(s.gait.wallSide).toBeCloseTo((c.x-s.pos.x)/r);
      expect(s.gait.wallForward).toBeCloseTo((s.pos.z-c.z)/r);
      expect(pc.yaw).toBeCloseTo(0);
    }
    expect(side*pc.velX).toBeGreaterThan(6);
    const nx=-s.gait.wallSide,nz=s.gait.wallForward;
    keys.delete('Space');step();
    expect(pc.velX*nx+pc.velZ*nz).toBeGreaterThan(4);
    expect(side*(pc.velZ*nx-pc.velX*nz)).toBeGreaterThan(3);
    expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.wallRun-STAMINA.wallKick);
  });

test.each(['post','tree','rail','thin slab','curb'])('a %s cannot start a wall run',kind=>{
  const {m,s,step,sprint,keys,box}=scene();
  s.cls='scout';s.equip();sprint();
  if(kind==='tree'||kind==='post'){
    const r=kind==='tree'?1.5:.35;
    const c=m.col.addCyl(r+.45,s.pos.z-.64,r,80,85);
    c.trunk=kind==='tree';onTestFinished(()=>m.col.remove(c));
  } else if(kind==='rail')box(.66,s.pos.z-.6,.12,.12,0,80,85);
  else if(kind==='thin slab')box(.66,s.pos.z,.12,8,0,80.82,80.95);
  else box(.66,s.pos.z,.12,8,0,80,80.45);
  keys.add('Space');step(20,'Space');
  expect(s.gait.wallPhase).toBe(0);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump);
});

test('a real opening in a wall ends the stride without a kick',()=>{
  const {s,step,sprint,box,keys}=scene();
  sprint();
  box(1,s.pos.z,.4,1.7,0,80,84);
  box(1,s.pos.z-6.2,.4,3,0,80,84);
  keys.add('Space');step(11,'Space');
  expect(s.gait.onWall).toBe(true);
  step(9);
  expect(s.gait.onWall).toBe(false);
  keys.delete('Space');step(5);
  expect(s.gait.wallKick).toBe(0);
});

test('a kick can carry into the opposite wall without refilling an air jump',()=>{
  const {s,step,sprint,box,keys}=scene();
  s.cls='leader';s.equip();
  box(-1,-10,.42,15,0,80,85);
  box(2.05,-10,.45,15,0,80,85);
  sprint();keys.add('Space');step(17,'Space');
  expect(s.gait.wallSide).toBeCloseTo(-1);
  keys.delete('Space');step(12);
  keys.add('Space');step(12,'Space');
  expect(s.gait.mode).toBe('wallRun');
  expect(s.gait.wallSide).toBeCloseTo(1);
  keys.delete('Space');step(6);
  expect(s.gait.wallKick).toBeGreaterThan(.9);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-2*(STAMINA.wallRun+STAMINA.wallKick));
  keys.add('Space');step(24);
  expect(s.gait.mode).not.toBe('wallRun');
});

test('a vanished ledge releases the hands and cannot propel a player into the air',()=>{
  const {m,pc,s,step,sprint,box,keys}=scene();
  sprint();
  const lip=box(0,s.pos.z-4,3,2,0,80,82.45);
  keys.add('Space');step(14,'Space');
  expect(s.gait.mode).toBe('scramble');
  m.col.remove(lip);step(1);
  expect(pc.velY).toBeLessThanOrEqual(0);
  expect(s.vaultPoint).toBeUndefined();
  expect(s.gait.scramble).toBe(0);
  step(45);expect(pc.onGround).toBe(true);
});

test('an air dodge can kick straight back, but cannot re-use the same face before landing',()=>{
  const {pc,s,step,sprint,box,keys}=scene();
  s.cls='leader';s.equip();
  sprint();box(0,s.pos.z-1.6,4,.2,0,80,85);
  step(14,'Space');step(3,'Backslash');
  expect(pc.velZ).toBeGreaterThan(2);
  const before=s.stamina;
  keys.add('Space');step(14);
  step(2,'Backslash');expect(s.stamina).toBeCloseTo(before);
  expect(s.gait.wallForward).toBeCloseTo(1);
});

test.each(['scout','leader','post'])('Acorn can kick off actual tree trunks (%s)',kind=>{
  const {m,pc,s,step,sprint}=scene();
  s.cls=kind==='leader'?'leader':'scout';s.equip();
  sprint();const c=m.col.addCyl(0,s.pos.z-1.65,.3,80,84);
  c.trunk=kind!=='post';onTestFinished(()=>m.col.remove(c));
  step(16,'Space');step(2,'Backslash');
  expect(pc.velZ>1).toBe(kind==='scout');
  expect(s.gait.wallKick>0).toBe(kind==='scout');
});

test.each(['leader','scout'])('a held key never restarts an expired run on the same wall (%s)',cls=>{
  const {s,step,sprint,box,keys}=scene();
  s.cls=cls==='leader'?'leader':'scout';s.equip();
  sprint();box(1,-12,.4,19,0,80,84);
  keys.add('Space');step(49,'Space');
  expect(s.gait.mode==='wallRun').toBe(cls==='scout');
  step(38);
  expect(s.gait.mode).not.toBe('wallRun');
  expect(s.gait.wallKick).toBe(0);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.wallRun);
});
