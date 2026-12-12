import {test,expect} from 'vitest';
import {world,match,seed,run,cleanup} from './harness';
import {DEFAULT_BATTLE,infantryPace} from '../src/config';

test('infantry pace preserves old defaults and changes the stamina budget for both teams',()=>{
  expect(infantryPace(undefined)).toEqual(infantryPace(DEFAULT_BATTLE.pace));
  const w=world('valley');
  const spent=(['arcade','tactical','simulation'] as const).map(pace=>{
    const m=match(w,{pace}),p=m.player;
    m.spawn(p,'hq'); m.exert(p,0.1);
    const result=1-p.stamina; cleanup(w,m); return result;
  });
  expect(spent[0]).toBeLessThan(spent[1]);expect(spent[1]).toBeLessThan(spent[2]);
});

test('an explicit recovery request recruits a nearby idle driver and releases the claim on boarding',()=>{
  seed(9);
  const m=match(world('valley'),{transport:'recovery',events:false}),p=m.player;
  const rig=m.vehicles.find(v=>v.team===p.team && v.variant==='recovery')!;
  const truck=m.vehicles.find(v=>v.team===p.team && v.type==='truck')!;
  const mate=m.teams[p.team].find(q=>q.ai)!;
  m.spawn(mate,'hq'); mate.pos.copy(rig.pos); mate.pos.z+=2;
  truck.pos.copy(rig.pos); truck.pos.x+=9; truck.hp=140; truck.requested=true;
  run(m,0.2);
  expect(rig.driver).toBe(mate); expect(m.tasks.owner(truck)).toBe(mate);
  m.spawn(p,'hq');p.pos.copy(truck.pos);p.pos.y+=5;
  expect(m.canBoard(p,truck)).toBe(false);
  p.pos.copy(truck.pos);expect(m.canBoard(p,truck)).toBe(true);
  expect(m.enterVehicle(p,truck)).toBe(true);run(m,0.1);
  expect(m.tasks.owner(truck)).toBeUndefined();expect(rig.tow).toBeNull();
});

test('reinforcement waves synchronize losses and a single muster advances only eligible deployments',()=>{
  const m=match(world('valley'),{waves:15,events:false}),p=m.player,cmd=m.commanders[p.team];
  const mate=m.teams[p.team].find(q=>q.ai)!;
  m.spawn(p,'hq');m.spawn(mate,'hq');
  m.time=2;m.kill(p);m.time=5;m.kill(mate);
  expect(p.respawnT+2).toBe(15);expect(mate.respawnT+5).toBe(15);
  mate.respawnT=Infinity;
  expect(cmd.requestSupport('muster')).toBe('');
  expect(p.respawnT).toBe(2);expect(mate.respawnT).toBe(Infinity);
  expect(cmd.requestSupport('muster')).not.toBe('');
  expect(cmd.favour).toBe(30);
});
