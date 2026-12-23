import {test,expect} from 'vitest';
import {world,match,cleanup,seed,run} from './harness';
import {parkOrRequest,pushVehicle} from '../src/sim/VehicleActions';
import {VEHICLE_SPECS,type Transport} from '../src/sim/Vehicle';

const variants:Transport[]=['sidecar','amphibian','train','recovery','airship','plane'];
for(const family of [...Object.keys(VEHICLE_SPECS),...variants])test(family+' parks, ignores controls until restarted, then travels',()=>{
  seed(93);
  const w=world(family==='boat'?'coast':'valley');
  const transport=variants.find(k=>k===family)??'standard';
  const m=match(w,{transport,events:false,teamSize:6}),p=m.player;
  // Test solo switching while moving. An active AI crew can accept a handoff.
  for(const s of m.soldiers) if(s.ai)s.respawnT=Infinity;
  m.spawn(p,'hq');
  const v=m.vehicles.find(v=>v.team===p.team&&(transport==='standard'?v.type===family:v.variant===transport))!;
  expect(m.enterVehicle(p,v)).toBe(true);
  const origin=v.pos.clone();
  expect(parkOrRequest(m,p)).toContain('Parked');
  for(let i=0;i<10;i++){v.throttle=v.lift=1;m.update(0.05);}
  expect(v.speed).toBe(0);
  expect(Math.hypot(v.pos.x-origin.x,v.pos.z-origin.z)).toBeLessThan(0.01);
  expect(parkOrRequest(m,p)).toContain('started');
  const parked=v.pos.clone();
  for(let i=0;i<14;i++){v.throttle=v.lift=1;m.update(0.05);}
  expect(v.pos.distanceTo(parked)).toBeGreaterThan(0.1);
  expect(parkOrRequest(m,p)).toMatch(/Slow|Land/);
  m.switchSeat(p);
  expect(v.driver).toBe(p);
  cleanup(w,m);
});

test('light vehicle takes a short impulse only from an accessible end while unassigned',()=>{
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false},{training:true}),p=m.player;
  m.spawn(p,'hq');
  const v=m.vehicles.find(q=>q.type==='atv'&&q.team===p.team)!;
  p.pos.copy(v.pos);
  expect(pushVehicle(m,p,v)).toContain('front');
  p.pos.x+=Math.sin(v.yaw)*(v.spec.hz+0.7);p.pos.z+=Math.cos(v.yaw)*(v.spec.hz+0.7);
  v.requested=true;expect(pushVehicle(m,p,v)).toContain('unassigned');v.requested=false;
  const start=v.pos.clone();
  expect(pushVehicle(m,p,v)).toContain('Pushing');
  expect(pushVehicle(m,p,v)).toContain('stop');
  run(m,1);
  const d=Math.hypot(v.pos.x-start.x,v.pos.z-start.z);
  expect(d).toBeGreaterThan(0.2);expect(d).toBeLessThan(1);
  cleanup(w,m);
});

test('ground passenger stop is bounded, keeps the AI driver and cannot be repeated during the stop',()=>{
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,events:false}),p=m.player;
  const driver=m.teams[p.team].find(s=>s!==p)!;
  m.spawn(p,'hq');m.spawn(driver,'hq');
  const v=m.vehicles.find(q=>q.type==='rover'&&q.team===p.team)!;
  expect(m.ai.crew(driver,v,0)).toBe(true);
  expect(m.enterVehicle(p,v)).toBe(true);
  v.speed=7;
  expect(parkOrRequest(m,p)).toContain('6 seconds');
  expect(parkOrRequest(m,p)).toContain('already');
  run(m,1);expect(v.speed).toBe(0);expect(v.driver).toBe(driver);
  m.exitVehicle(p);
  run(m,5.2);expect(v.stopUntil).toBe(0);
  cleanup(w,m);
});
