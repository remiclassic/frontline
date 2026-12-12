import {test,expect} from 'vitest';
import {world,match,run,cleanup,seed} from './harness';

test('protected props survive, adjacent crates break independently and repeated wall resets release their own navigation cells',()=>{
  seed(124);
  const w=world('valley',undefined,true);
  let m=match(w,{destruction:false});
  const prop=m.dyn.breakables[0],pane=m.dyn.panes[0],wall=m.dyn.sections.find(s=>s.kind==='wall')!;
  m.breakProp(prop);m.breakPane(pane);m.damageSection(wall,3);
  expect(prop.alive).toBe(true);expect(pane.broken).toBe(false);expect(wall.stage).toBe(0);
  const crates=m.dyn.sections.filter(s=>s.kind==='crate');
  expect(crates.length).toBeGreaterThan(4);
  const original=w.col.all.length;
  cleanup(w,m);
  for(let i=0;i<4;i++){
    m=match(w,{teamSize:6,destruction:true,events:false});
    expect(w.col.all.length).toBe(original);
    expect(m.nav.vehicleBlocked(wall.x,wall.z)).toBe(true);
    const old=wall.col!;
    const other=m.nav.addDynamic(wall.x,wall.z,1,1,0);
    m.damageSection(wall,3);m.damageSection(crates[1],3);
    expect(m.col.all.includes(old)).toBe(false);
    expect(m.nav.isBlocked(wall.x,wall.z)).toBe(true);
    expect(crates[0].col).toBeTruthy();expect(crates[1].col).toBeNull();
    m.nav.removeDynamic(other);run(m,0.6);
    expect(m.nav.pending).toBe(0);
    cleanup(w,m);
  }
});

test('remote towing reservations prevent abandoned vehicles from snapping back to base',()=>{
  const w=world('valley',undefined,true),m=match(w,{transport:'recovery'});
  m.spawn(m.player,'hq');
  const rig=m.vehicles.find(v=>v.variant==='recovery')!;
  const truck=m.vehicles.find(v=>v.team===rig.team&&v.type==='truck')!;
  rig.pos.set(0,8,0);truck.pos.set(0,8,7);
  const bot=m.teams[rig.team].find(s=>s.ai)!;
  m.spawn(bot,'hq');expect(m.ai.crew(bot,rig,0)).toBe(true);
  rig.tow=truck;truck.idleT=rig.idleT=119.99;
  m.update(0.05);
  expect(rig.idleT).toBe(0);expect(truck.idleT).toBe(0);
  expect(Math.abs(truck.pos.x)).toBeLessThan(20);
  expect(rig.tow===truck).toBe(true);
  cleanup(w,m);
});
