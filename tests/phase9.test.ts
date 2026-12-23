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
test('Skirmish has one site, rapid redeployment and no fleet',()=>{
  const m=match(world('valley'),{mode:'skirmish',minutes:15,vehicles:true}),p=m.player;
  expect(m.vehicles).toHaveLength(0);expect(m.objectives).toHaveLength(1);
  expect(m.duration).toBe(300);m.spawn(p,'hq');m.kill(p);expect(p.respawnT).toBe(3);
});

test('Hidden Supplies keeps search state per team and rewards nearby scouts',()=>{
  const w=world('valley'),m=match(w,{mode:'caches',seed:71},{cls:'scout'}),p=m.player;
  const o=m.objectives[0];m.spawn(p,'hq');p.pos.x=o.def.x+o.def.r+20;p.pos.z=o.def.z;
  expect(m.known(o,p.team)).toBe(false);m.mode.tick(m,2);expect(m.known(o,p.team)).toBe(false);
  m.mode.tick(m,0.6);expect(m.known(o,p.team)).toBe(true);expect(m.known(o,1-p.team)).toBe(false);
  cleanup(w,m);
  expect(match(w,{mode:'caches',seed:71}).objectives.map(q=>q.defIdx)).toEqual(m.objectives.map(q=>q.defIdx));
});

test.each(['valley','oakheart'])('%s sequential crowns clear blockers and reset cleanly',id=>{
  const w=world(id,undefined,true),m=match(w,{mode:'crowns',events:false,vehicles:false});
  expect(m.dyn.pedestals.size).toBeGreaterThan(0);
  expect(m.mode.canCapture(m,m.objectives[m.chain[1]],0)).toBe(false);
  for(const index of m.chain){
    const o=m.objectives[index],b=o.crown!;
    expect(m.mode.canCapture(m,o,0)).toBe(true);
    o.owner=0;m.ev.emit('capture',{obj:o,team:0,prev:-1});
    expect(b.broken).toBe(true);if(b.col)expect(m.col.all).not.toContain(b.col);
  }
  expect(m.mode.verdict(m)?.winner).toBe(0);
  cleanup(w,m);const fresh=match(w,{mode:'crowns'});const old=[...fresh.dyn.pedestals];
  cleanup(w,fresh);match(w);
  for(const block of old)expect(w.col.all).not.toContain(block);
});
