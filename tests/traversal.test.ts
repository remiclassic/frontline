import { expect, test } from 'vitest';
import { STAMINA } from '../src/config';
import { RemoteActors } from '../src/core/ActorSnapshot';
import { Traversal } from '../src/sim/Traversal';
import type { Terrain } from '../src/world/Terrain';
import { Soldier } from '../src/sim/Soldier';
import { scene } from './movementScene';

test.each([20,30,60,120])('slide, jump, slide and roll retain speed and finish low at %i Hz',hz=>{
  const {s,pc,step,sprint}=scene(hz);
  sprint();
  step(Math.round(hz*.2),'KeyC');
  expect(s.gait.mode).toBe('slide');
  expect(s.crouch && !s.sprinting).toBe(true);
  expect(s.eye).toBeLessThan(.9);
  const z=s.pos.z;
  step(1,'Space');
  expect(s.airborne && !s.crouch).toBe(true);
  for(let i=0;i<hz && pc.velY>-3.5;i++)step();
  step(1,'ControlLeft');
  for(let i=0;i<hz && s.gait.mode!=='slide';i++)step();
  expect(s.gait.mode).toBe('slide');
  expect(z-s.pos.z).toBeGreaterThan(5);
  expect(s.speed).toBeGreaterThan(7);
  step(Math.round(hz*.16),'Backslash');
  expect(s.gait.mode).toBe('roll');
  expect(s.gait.roll).toBeGreaterThan(.95);
  step(Math.round(hz*.45));
  expect(s.gait.mode).toBe('crouch');
  expect(s.stamina).toBeCloseTo(1-2*STAMINA.slide-STAMINA.jump-STAMINA.roll);
});

test('a slide can brake for aim or carry forward under a lintel without standing up',()=>{
  const {s,pc,input,step,keys,box,sprint}=scene();
  sprint();const z=s.pos.z;
  box(0,z-2.6,2,1.5,0,81.24,81.42);
  step(12,'KeyC');input.buttons[2]=true;step(10);
  expect(s.gait.mode).toBe('crouch');
  expect(z-s.pos.z).toBeLessThan(3);
  keys.delete('ShiftLeft');step(1,'KeyC');
  expect(s.crouch).toBe(true);
  expect(pc.eyeH).toBeLessThan(1.15);
  // Allow the crouched walk to clear the far edge of the lintel.
  step(360);
  expect(s.crouch).toBe(false);
  expect(pc.ads).toBeGreaterThan(.95);
});

test('a jump queued after a landing crouch waits for contact and preserves the air move',()=>{
  const {s,pc,sprint,step}=scene();
  sprint();step(12,'KeyC');step(1,'Space');
  for (let i=0;i<45 && pc.velY>-4.3;i++) step();
  step(1,'KeyC','Space');
  expect(pc.velY).toBeLessThan(-4);
  step(10);
  expect(s.airborne && pc.velY>0).toBe(true);
  expect(s.gait.chainJump).toBeGreaterThan(.5);
  expect(s.speed).toBeGreaterThan(8);
  expect(s.stamina).toBeCloseTo(1-2*STAMINA.slide-2*STAMINA.jump);
  step(12,'Space');
  expect(s.gait.relaunchLift).toBeGreaterThan(.5);
});

test('an interrupted slide cannot pay for a second burst into a wall',()=>{
  const {s,pc,step,sprint,box}=scene();
  sprint();
  const z=s.pos.z;
  box(0,z-1.4,4,.02,0,80,85);
  step(8,'KeyC');step(2);
  expect(s.pos.z).toBeCloseTo(z-.98);
  expect(pc.velZ).toBeCloseTo(0);
  step(1,'Space');
  expect(s.gait.chainJump).toBe(0);
  expect(pc.velZ).toBeCloseTo(0);
});

test('stamina gates slides and dives and leaves ordinary prone available',()=>{
  const {s,pc,step,sprint}=scene();
  sprint();
  s.stamina=.03;
  expect(pc.canSlide || pc.canDive).toBe(false);
  step(1,'KeyH');
  expect(s.prone && !s.airborne).toBe(true);
  expect(s.gait.combatDive).toBe(0);
});

test('a slide can vault into a low barrier and the collision solver clips a tall one',()=>{
  const {s,pc,step,box,sprint}=scene();
  sprint();const z=s.pos.z;
  box(0,z-2.5,4,.25,0,80,80.92);
  box(0,z-5,4,.02,0,80,84);
  step(10,'KeyC');step(1,'Space');
  expect(s.vaulting).toBe(true);
  step(65);
  expect(s.pos.z).toBeCloseTo(z-4.58,2);
  expect(pc.velZ).toBeCloseTo(0);
});

test.each(['KeyS','KeyA','KeyD'])('a directional dive (%s) follows the launch, locks out the air move and ends prone',direction=>{
  const {s,pc,keys,step,sprint}=scene();
  sprint();const start=s.pos.clone();
  keys.clear();keys.add(direction);
  step(2);step(6,'KeyH');
  expect(s.gait.mode).toBe('combatDive');
  expect(s.airborne).toBe(true);
  pc.yaw=Math.PI/2;keys.clear();step(22,'Space','Backslash');
  expect(s.prone && pc.onGround).toBe(true);
  step(20);
  const d=s.pos.clone().sub(start);
  expect(direction==='KeyS'?d.z:direction==='KeyA'?-d.x:d.x).toBeGreaterThan(3.8);
  expect(s.gait.combatDive).toBe(0);
  expect(s.stamina).toBeCloseTo(1-STAMINA.combatDive);
});

test('a slide can feed a directional dive without a second run-up',()=>{
  const {s,keys,step,sprint}=scene();
  sprint();step(11,'KeyC');
  keys.clear();keys.add('KeyA');
  const start=s.pos.clone();
  step(10,'KeyH');
  expect(s.gait.mode).toBe('combatDive');
  expect(s.gait.travelSide).toBeCloseTo(-1);
  step(35);
  expect(s.prone).toBe(true);
  expect(s.pos.x).toBeLessThan(start.x-3.8);
  expect(s.stamina).toBeCloseTo(1-STAMINA.slide-STAMINA.combatDive);
});

test('jumping out of the crouch after a roll allows sprint on the next landing',()=>{
  const {s,step,sprint}=scene();
  sprint();step(8,'KeyC');step(38,'Backslash');
  expect(s.crouch).toBe(true);
  step(55,'Space');
  expect(s.sprinting && !s.crouch).toBe(true);
});

test.each(['roll','dive'])('Jump pressed during the last frames of a %s queues a single launch',move=>{
  const {s,keys,step,sprint}=scene();
  if(move==='roll'){keys.add('KeyD');step(1,'KeyC');step(27,'Backslash');}
  else {sprint();step(36,'KeyH');}
  step(1,'Space');
  expect(s.airborne).toBe(false);
  step(8);
  expect(s.airborne && !s.prone && !s.crouch).toBe(true);
  expect(s.stamina).toBeCloseTo(1-STAMINA.jump-(move==='roll'?STAMINA.roll:STAMINA.combatDive));
});

test('the dodge catch can launch a bound with a free hand to steer the air move',()=>{
  const {s,pc,keys,step}=scene();
  keys.add('KeyD');step(11,'Backslash');keys.clear();
  step(7,'Space');
  expect(s.gait.chainJump).toBeGreaterThan(.5);
  expect(s.gait.dodge).toBe(0);
  expect(pc.velX).toBeGreaterThan(8);
  step(10);
  expect(s.pos.x).toBeGreaterThan(4);
  step(2,'Space');step(2,'Space');
  expect(s.stamina).toBeCloseTo(1-STAMINA.dodge-2*STAMINA.jump);
});

test.each([true,false])('a fresh crouch on a long drop earns a landing roll only within its window (%s)',timed=>{
  const {s,pc,step,keys}=scene();
  keys.add('KeyW');s.pos.y=83;pc.onGround=false;
  step(1);step(1,...timed?[]:['KeyC']);
  for(let i=0;i<60 && pc.velY>-8;i++) step();
  step(9,...timed?['KeyC']:[]);
  expect(s.gait.mode==='roll').toBe(timed);
  expect(s.stamina).toBeCloseTo(1-(timed?STAMINA.landingRoll:0));
});

test('slope changes the slide distance on soil but never on the floor above it',()=>{
  function distance(grade:number,raised=false) {
    const travel=new Traversal(),s=new Soldier(0,'A',0,'medic');
    const q={velX:7.7,velZ:0,stepX:0,stepZ:0};
    const terrain={heightAt:(x:number)=>x*grade} as Terrain;
    travel.start('slide',q,1,0);
    for(let i=0;i<65 && !travel.ending;i++) {
      s.pos.y=raised?25:grade*s.pos.x;
      travel.move(q,s,terrain,1,0,1/60,false);
      s.pos.x+=q.stepX;
    }
    return s.pos.x;
  }
  const flat=distance(0);
  expect(flat).toBeGreaterThan(4);expect(flat).toBeLessThan(5);
  expect(distance(.3)).toBeLessThan(flat);
  expect(distance(-.3)).toBeGreaterThan(flat+1);
  expect(distance(-.3,true)).toBeCloseTo(flat);
});

test('switching soldiers hands the previous actor back to AI without a frozen roll',()=>{
  const {m,s,step,keys}=scene();
  const ally=m.squad.find(q=>q!==s)!;
  expect(m.spawn(ally,'hq')).toBe(true);
  keys.add('KeyA');step(1,'KeyC');step(14,'Backslash');
  expect(s.gait.roll).toBeGreaterThan(.9);
  expect(m.control.take(ally)).toBe('');
  s.gait.step(s,1/60,0,0,0);
  expect(s.gait.mode).not.toBe('roll');
  expect(s.gait.roll).toBe(0);
  expect(s.gait.rollPhase).toBe(1);
  expect(ally.gait.roll).toBe(0);
});

test('incapacitation clears the move, including its pending exit, and snapshots preserve the pose',()=>{
  const {s,pc,keys,step}=scene();
  keys.add('KeyA');step(1,'KeyC');step(26,'Backslash');
  const remote=new RemoteActors([s],[]);
  expect(remote.push(RemoteActors.capture(0,[s]))).toBe(true);
  remote.sample(0);
  const g=remote.people[0].gait;
  expect(g.mode).toBe('roll');expect(g.travelSide).toBeCloseTo(-1);
  expect(g.rollPhase).toBeCloseTo(s.gait.rollPhase);
  step(1,'Space');s.state='down';step(2);s.state='alive';step(10);
  expect(s.gait.roll).toBe(0);
  expect(pc.onGround).toBe(true);
});

test('drawn sabre uses infantry evade and crouch without a second dodge or a roll',()=>{
  const {s,m,pc,keys,step}=scene();
  step(24,'KeyL');
  expect(m.blades?.active).toBe(true);
  keys.add('KeyD');
  step(6,'Backslash');
  expect(s.gait.mode).toBe('dodge');
  expect(m.blades?.fighter.phase).not.toBe('dodge');
  step(75);
  step(3,'KeyC');
  expect(pc.canRoll).toBe(false);
  step(9,'Backslash');
  expect(s.gait.roll).toBe(0);
  expect(s.gait.mode).not.toBe('roll');
});
