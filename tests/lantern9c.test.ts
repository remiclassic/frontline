import {test,expect,vi} from 'vitest';
import {world,seed,run,cleanup} from './harness';
import {OPERATIONS,recordMission,missionScenario} from '../src/core/Operations';
import {Match} from '../src/sim/Match';
import {scenarioBattle} from '../src/sim/Scenario';
import {AIBrain} from '../src/sim/AI';

const op=OPERATIONS.find(o=>o.id==='lantern')!;
function setup(i:number){
  seed(93);
  const sc=op.missions[i].scenario,w=world(sc.map,undefined,true);
  const m=new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'medic',training:false,battle:scenarioBattle(sc),scenario:sc},w.builder.vehicleSpawns,w.builder.dyn);
  return {w,m,p:m.player};
}
test('Lantern Road preserves the loss route, supply carry-over and final mission state',()=>{
  const mem=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>mem.get(k),setItem:(k:string,v:string)=>mem.set(k,v)});
  try{
    const result={outcome:'loss' as const,score:0,kills:0,tickets:80,reason:'time'};
    let p=recordMission(op.id,0,result);
    expect(p.cur).toBe(2);expect(missionScenario(op,p).tickets[0]).toBe(200);
    p=recordMission(op.id,2,{...result,outcome:'win'});
    expect(p.cur).toBe(3);expect(missionScenario(op,p).supplies[0]).toBe(100);
    expect(recordMission(op.id,3,{...result,outcome:'win'}).done).toBe(true);
  }finally{vi.unstubAllGlobals();}
});

test('the recovery objective starts with a damaged truck, excludes destruction and accepts actual field service',()=>{
  const {w,m}=setup(2);
  const v=m.vehicles.find(q=>q.type==='truck'&&q.team===0)!;
  expect(v.requested).toBe(true);
  expect(m.vehicles.some(q=>q.variant==='recovery'&&q.team===0)).toBe(true);
  m.damageVehicle(v,v.spec.hp*3,null);
  run(m,0.1);expect(m.over).toBe(false);
  v.respawnT=0;run(m,0.1);
  expect(v.mob).toBe(0);
  m.repairVehicle(v,v.spec.hp,true);
  run(m,0.1);expect(m.over).toBe(false);
  m.repairVehicle(v,v.spec.hp,true);
  run(m,0.1);expect(m.over).toBe(true);expect(m.winner).toBe(0);
  cleanup(w,m);
});

test('the escort tally ignores empty seats, wheel spin and teleportation',()=>{
  const {w,m,p}=setup(1);
  const v=m.vehicles.find(q=>q.team===0)!;
  const mate=m.teams[0].find(s=>s!==p)!;
  m.spawn(p,'hq');m.spawn(mate,'hq');
  m.enterVehicle(p,v);
  const check=()=>{m.scenario!.tick(0.05);return m.scenario!.goals[0].progress;};
  v.speed=10;
  v.pos.x+=0.5;expect(check()).toBe(0);
  m.enterVehicle(mate,v);expect(check()).toBe(0);
  expect(check()).toBe(0);
  v.pos.x+=140;expect(check()).toBe(0);
  v.pos.x+=0.5;expect(check()).toBeCloseTo(0.5/120);
  cleanup(w,m);
});
for(const i of [0,1,2,3])test('Lantern Road autonomous round '+i+' reaches a natural outcome',()=>{
  const {w,m,p}=setup(i);
  p.isPlayer=false;p.ai=new AIBrain();p.respawnT=0.5;m.setCommanding(true);
  run(m,m.duration+2);
  expect(m.over).toBe(true);
  expect(p.spawnCount).toBeGreaterThan(0);
  console.log(op.missions[i].title,Math.round(m.time),m.winner,m.scenario?.goalLines(0));
  cleanup(w,m);
},30000);
