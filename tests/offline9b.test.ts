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
test('vehicle routes notice new closures immediately and stay valid on release',()=>{
  const w=world('valley',undefined,true),m=match(w,{teamSize:6});
  const nav=m.nav,version=nav.vehicleVersion;
  const cells=nav.addDynamic(-200,100,2,2,0);
  expect(nav.vehicleVersion).toBeGreaterThan(version);
  expect(nav.vehicleBlocked(-200,100)).toBe(true);
  const closed=nav.vehicleVersion;
  nav.removeDynamic(cells);
  while(nav.pending)nav.flush(m.col,(x,z)=>m.terrain.heightAt(x,z));
  expect(nav.vehicleVersion).toBe(closed);
  cleanup(w,m);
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
test('Frostwatch HQ deployment clears parked vehicle hulls on both teams',()=>{
  const w=world('frostwatch',undefined,true);
  for(const team of [0,1]){
    seed(93);
    const m=match(w,{mode:'siege',teamSize:12,vehicles:true},{team});
    expect(m.vehicles.length).toBeGreaterThan(0);
    for(let i=0;i<120;i++){
      m.spawn(m.player,'hq');
      for(const v of m.vehicles){
        const d=m.player.pos.clone().sub(v.pos),c=Math.cos(v.yaw),s=Math.sin(v.yaw);
        expect(Math.abs(d.x*c-d.z*s)>v.spec.hx+0.4||Math.abs(d.x*s+d.z*c)>v.spec.hz+0.4||d.y>v.spec.height+0.5||d.y< -2).toBe(true);
      }
    }
    cleanup(w,m);
  }
});
