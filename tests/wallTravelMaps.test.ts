import { expect, test } from 'vitest';
import { STAMINA } from '../src/config';
import { scene } from './movementScene';

test('a low stone boundary wall in Green Valley carries a run across its joints',()=>{
  const {m,s,pc,sprint,keys,step}=scene();
  // Stand beside the wall from (40,84) to (44,98), facing its lower end.
  pc.yaw=Math.atan2(4,14);
  const x=44-.72*Math.cos(pc.yaw),z=98+.72*Math.sin(pc.yaw);
  s.pos.set(x,m.terrain.heightAt(x,z),z);
  sprint();keys.add('Space');step(30,'Space');
  expect(s.gait.mode).toBe('wallRun');
  expect(s.gait.wallPhase).toBeGreaterThan(.95);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.wallRun);
});

test('holding forward follows the Blackhammer storage tank and kicks off its curved side',()=>{
  const {m,s,pc,sprint,keys,step}=scene(60,'blackhammer');
  const cx=-33,cz=55,r=6,x=cx-r-.43,z=cz+3.7;
  s.pos.set(x,m.terrain.heightAt(x,z),z);
  sprint();keys.add('Space');step(34,'Space');
  expect(s.gait.mode).toBe('wallRun');
  const dx=s.pos.x-cx,dz=s.pos.z-cz,d=Math.hypot(dx,dz);
  expect(d-r).toBeCloseTo(.43,1);
  expect(s.pos.x-x).toBeGreaterThan(1);
  expect(dz).toBeLessThan(-3);
  keys.delete('Space');step(2);
  expect(s.gait.wallKick).toBeGreaterThan(0);
  // Keep forward momentum along the new tangent while pushing out radially.
  expect((pc.velX*dx+pc.velZ*dz)/d).toBeGreaterThan(4);
  expect((pc.velZ*dx-pc.velX*dz)/d).toBeGreaterThan(4);
});

test('a run spans both jambs of a recessed closed door at Blackhammer Works',()=>{
  const {m,s,pc,sprint,keys,step}=scene(60,'blackhammer');
  const x=-72,z=-37.43;
  s.pos.set(x,m.terrain.heightAt(x,z),z);pc.yaw=-Math.PI/2;
  sprint();keys.add('Space');step(10,'Space');
  // The 1.5 m door between the two front wall panels is set back 10.5 cm.
  expect(s.pos.x).toBeLessThan(-66.75);
  for(let i=0;i<24;i++){
    step();
    expect(s.gait.onWall,`lost support at x=${s.pos.x}`).toBe(true);
  }
  expect(s.pos.x).toBeGreaterThan(-65.25);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-STAMINA.wallRun);
});
