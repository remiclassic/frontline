import { expect, test } from 'vitest';
import { STAMINA, type ClassId } from '../src/config';
import { scene } from './movementScene';

function actor(cls:ClassId) {
  const q=scene();
  q.settings.data.touchAutoAbilities=false; // isolate species movement from automatic Spring
  q.s.cls=cls;q.s.equip();
  return q;
}

test('Hawthorn steers a pounce directly out of a slide',()=>{
  const {step,sprint,pc,keys}=actor('leader');
  sprint();step(10,'KeyC');keys.clear();keys.add('KeyA');step(1,'Space');
  expect(pc.velX).toBeLessThan(-4);
  expect(pc.velZ).toBeLessThan(-8);
});

test('Bramble rolls farther and makes one heavy contact on a Power dive',()=>{
  function roll(cls:ClassId) {
    const {step,s,m,keys}=actor(cls);
    const contacts:boolean[]=[];
    m.ev.on('land',e=>contacts.push(!!e?.heavy));
    keys.add('KeyD');step(1,'KeyC');step(32,'Backslash');
    const distance=s.pos.x;
    step(2,'KeyC');step(14,'Space');step(26,'Backslash');
    expect(contacts).toEqual([cls==='rifleman']);
    return distance;
  }
  expect(roll('rifleman')).toBeGreaterThan(roll('leader')+.3);
});

test('Clover can rescue from a slide and loses the bonus after interrupting aid',()=>{
  const {m,s,keys,step,sprint}=actor('medic');
  sprint();step(7,'KeyC');
  const ally=m.squad.find(q=>q!==s)!;
  m.spawn(ally,'hq');ally.state='down';ally.pos.copy(s.pos);ally.pos.z-=1;
  keys.add('KeyF');step(30);
  expect(ally.reviveProg).toBeCloseTo(.5/1.15);
  expect(s.speed).toBeLessThan(.1);
  const before=ally.reviveProg;
  keys.clear();step(2);
  keys.add('KeyF');step(12);
  expect(ally.reviveProg-before).toBeCloseTo(.2/1.5);
});

test('Clover gets a longer late dodge jump',()=>{
  function cross(cls:ClassId) {
    const {s,keys,step}=actor(cls);
    keys.add('KeyA');step(18,'Backslash');step(35,'Space');
    return -s.pos.x;
  }
  expect(cross('medic')).toBeGreaterThan(cross('leader')+.8);
});

test('Rivet turns during a longer slide then pays only for the jump on a timed landing',()=>{
  const {s,pc,step,sprint,keys}=actor('engineer');
  sprint();step(6,'KeyC');keys.add('KeyD');step(34);
  expect(s.gait.mode).toBe('slide');
  expect(s.pos.x).toBeGreaterThan(1);
  step(1,'Space');
  for(let i=0;i<60&&pc.velY> -3.9;i++)step();
  step(10,'KeyC');
  expect(s.gait.mode).toBe('slide');
  expect(s.stamina).toBeCloseTo(1-STAMINA.slide-STAMINA.jump);
});

test('Oak carries sprint speed over a wide gap without spending his second jump',()=>{
  const {s,step,sprint}=actor('support');
  sprint();const z=s.pos.z;
  step(36,'Space');
  expect(z-s.pos.z).toBeGreaterThan(5.4);
  expect(s.airborne).toBe(true);
  step(8,'Space');expect(s.gait.relaunchLift).toBeGreaterThan(.8);
});

test('Wisp glides after release, with the air move still available',()=>{
  const {s,pc,step,sprint,keys,box}=actor('marksman');
  box(-1,-10,.4,18,0,80,85);
  sprint();keys.add('Space');step(20,'Space');
  keys.delete('Space');step(40);
  expect(s.airborne).toBe(true);
  expect(pc.velY).toBeCloseTo(-2.1);
  step(1,'Space');expect(pc.velY).toBeGreaterThan(5);
});

test('Timber can kick backward and recover early from a roll',()=>{
  const {pc,s,step,keys}=actor('crewman');
  keys.add('KeyA');step(1,'KeyC');step(27,'Backslash');
  expect(s.gait.rollPhase).toBe(1);
  expect(s.crouch).toBe(true);
  keys.clear();step(1,'KeyC');step(12,'Space');
  keys.add('KeyS');step(1,'Backslash');
  expect(pc.velZ).toBeGreaterThan(12);
});
