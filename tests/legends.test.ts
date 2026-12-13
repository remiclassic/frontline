import { expect, test } from 'vitest';
import { LEGENDS } from '../src/core/Legends';
import { BattleFilm } from '../src/core/BattleFilm';
import { Match } from '../src/sim/Match';
import { scenarioBattle, validateScenario, type Scenario } from '../src/sim/Scenario';
import { MAPS } from '../src/world/maps';
import { buoy, maritime, pearlSound, port, pier } from '../src/sim/Journey';
import { moveAgainstPlayer, moveOnFoot } from '../src/sim/VehicleContact';
import { seed, world, sane } from './harness';

function play(sc:Scenario){
  seed(23);
  const def=MAPS[sc.map];
  const w=maritime(sc)?world('pearl',pearlSound(def)):world(sc.map);
  const m=new Match(w.terrain,w.col,w.nav,{battle:scenarioBattle(sc),training:false,scenario:sc,playerTeam:0,playerClass:'leader'},w.builder.vehicleSpawns,w.builder.dyn);
  expect(m.deployPlayer('hq')).toBe(true);
  return m;
}
for(const op of LEGENDS) for(const chapter of op.missions){
  const sc=chapter.scenario;
  test(sc.name+' starts, tracks its real goal and can reach a verdict',()=>{
    const checked=validateScenario(sc);
    expect(checked.errors).toEqual([]);expect(checked.warnings).toEqual([]);
    const m=play(checked.sc!);
    const r=m.scenario!,j=r.journey,p=m.player;
    const drive=j?.ride;
    expect(sane(m)).toBe('');
    try{
      expect(r.verdict()).toBeNull();
      if(drive){
        expect(drive.reserved).toBe(true);
        if(j!.carrier){
          expect(m.terrain.heightAt(port.x,port.z)).toBeLessThan(-1);
          expect(m.infantryFloor(p)).toBeCloseTo(port.y);
          expect(m.terrain.heightAt(0,220)).toBeGreaterThan(0);
          expect(m.terrain.heightAt(buoy.x,buoy.z)).toBeLessThan(-.35);
          moveOnFoot(m,sc.id==='pearl-flight'?-1.5:0,sc.id==='pearl-flight'?0:-2.8,1.7);
          expect(m.canBoard(p,drive)).toBe(true);
          expect(m.enterVehicle(p,drive)).toBe(true);
        }
        expect(drive.driver).toBe(p);
        if(drive.freighter||drive.railLength){
          for(let i=0;i<310&&!r.goals[0].done;i++){
            drive.throttle=drive.pos.x<buoy.x-4||drive.railLength?1:0;
            drive.braking=!drive.throttle;
            m.update(.05);
          }
          expect(r.goals[0].done,JSON.stringify(drive.pos)).toBe(true);
          if(drive.freighter){
            expect(j?.built).toBe(true);expect(drive.cargo).toBe(180);
            expect(drive.passengers).toBeGreaterThan(0);
            expect(drive.pos.x).toBeCloseTo(buoy.x);
            expect(drive.pos.z).toBeCloseTo(buoy.z);
            expect(m.spawnPoints(0,true)[0].x).toBe(port.x);
            expect(m.spawnPoints(0).some(pt=>pt.key==='pier')).toBe(true);
            m.exitVehicle(p);
            const old=p.pos.clone(),base=drive.pos.clone();
            drive.pos.x+=.32;
            moveAgainstPlayer(m,drive,.05,base.x,base.y,base.z,drive.yaw,0);
            expect(p.pos.x).toBeCloseTo(old.x+.32);
            expect(m.infantryFloor(p)).toBeCloseTo(drive.pos.y+drive.spec.height);
            moveOnFoot(m,0,pier.z-p.pos.z,1.7);
            expect(p.pos.z).toBeCloseTo(pier.z);
            for(let k=0;k<160&&p.pos.x<-6;k++){
              p.pos.y=m.infantryFloor(p);
              expect(p.pos.y).toBeGreaterThan(.5);
              moveOnFoot(m,.32,0,1.7);
            }
            expect(p.pos.x).toBeGreaterThanOrEqual(-6);
            expect(m.terrain.heightAt(-25,220)).toBeCloseTo(1.22);
            expect(m.groundAt(-25,220,6.2)).toBeCloseTo(6.02);
          }
        }else if(drive.variant==='amphibian'){
          drive.throttle=1;
          for(let i=0;i<190&&!r.goals[0].done;i++)m.update(.05);
          expect(r.goals[0].done,JSON.stringify(drive.pos)).toBe(true);
        }else{
          const goal=m.objectives.find(o=>o.def.id===(j!.carrier?'B':'A'))!.def;
          drive.pos.x=goal.x;drive.pos.z=goal.z;
          r.tick(.1);expect(r.goals[0].done).toBe(false);
          if(drive.variant==='airship'){
            drive.alt=13;drive.pos.y=m.terrain.heightAt(goal.x,goal.z)+13;
            m.exitVehicle(p,false,true);
            expect(drive.walker).toBe(p);
            moveOnFoot(m,17,-10,1.7);
            expect(p.pos.distanceTo(drive.pos)).toBeLessThan(4);
            expect(m.infantryFloor(p)).toBeCloseTo(drive.pos.y+1.28);
            expect(m.canBoard(p,drive)).toBe(true);
            m.enterVehicle(p,drive);expect(drive.walker).toBe(null);
          }
          else expect(drive.type).toBe('truck');
          r.tick(5.1);expect(r.goals[0].done).toBe(true);
        }
      }
      for(const o of m.objectives)o.owner=0;
      for(let i=0;i<4;i++)r.tick(95);
      expect(r.verdict()?.winner).toBe(0);
      expect(sane(m)).toBe('');
    }finally{m.disposeBattleObjects();}
  },30000);
}

test('3D film interpolates turns, records cargo, flags, highlights and respawns, and leaves the match untouched',()=>{
  const m=play(LEGENDS[0].missions[0].scenario);
  try {
    const p=m.player,v=m.scenario!.journey!.ride!,o=m.objectives[0];
    p.yaw=3.1;p.gait.mode='swim';p.gait.strokePhase=1;
    const film=new BattleFilm(m),x=p.pos.x;
    p.yaw=-3.1;p.pos.x+=2;p.gait.strokePhase=2;m.time=.2;
    o.owner=1;m.ev.emit('capture',{obj:o,team:1,prev:0});
    m.ev.emit('explosion',{x:3,y:2,z:9,r:5});
    film.record(15,'rain');
    p.spawnCount++;p.pos.x+=180;p.gait.mode='idle';p.gait.strokePhase=0;v.cargo=0;m.time=.4;film.record();
    const pose=film.sample(.1),s=pose.people[m.soldiers.indexOf(p)];
    expect(s.pos.x).toBeCloseTo(x+1);
    expect(s.gait.mode).toBe('swim');expect(s.gait.strokePhase).toBeCloseTo(1.5);
    expect(Math.abs(s.yaw)).toBeCloseTo(Math.PI);
    expect(pose.fleet[m.vehicles.indexOf(v)].cargo).toBe(360);
    expect(film.marks[0].label).toContain('Rivals');
    expect(film.sample(.3).weather).toBe('rain');
    const seen:string[]=[];
    film.between(0,.2,cue=>seen.push(cue.kind));
    film.between(.2,.4,cue=>seen.push(cue.kind));
    expect(seen).toEqual(['burst']);
    expect(film.sample(.3).flags[0]).toBe(1);
    expect(s.pos.x).toBeCloseTo(x+2);
    expect(film.sample(10).time).toBe(.4);
    expect(film.sample(-10).time).toBe(0);
    expect(p.pos.x).toBe(x+182);expect(p.yaw).toBe(-3.1);expect(v.cargo).toBe(0);
    for(let i=1;i<=5600;i++){m.time=.4+i*.11;film.record();}
    expect(film.length).toBeLessThanOrEqual(4800);
    expect(film.start).toBe(0);expect(film.end).toBe(m.time);
    // The archive must keep samples throughout a full hour even when the
    // battle is big enough to limit it to the smallest buffer.
    Object.assign(film,{limit:960});
    for(let i=1;i<=27500;i++){m.time+=.11;p.pos.x=Math.sin(m.time/30)*100;film.record();}
    expect(film.length).toBeLessThanOrEqual(960);
    for(let t=680;t<3600;t+=113)expect(film.sample(t).people[m.soldiers.indexOf(p)].pos.x).toBeCloseTo(Math.sin(t/30)*100,-1);
  } finally {m.disposeBattleObjects();}
},30000);

test('journey imports cannot remove the vehicle, change the objective layout or commandeer the mission transport',()=>{
  const sc=LEGENDS[1].missions[0].scenario;
  for(const changes of [{vehicles:['boat']},{mode:'tdm'},{layer:'reverse'},{battlegroups:['mechanized','combined']}]){
    const checked=validateScenario({...sc,...changes});
    expect(checked.warnings).toContain('A journey needs its original operation layout.');
    expect(checked.sc?.goals.some(g=>g.kind==='journey')).toBe(false);
  }
  expect(validateScenario({...sc,goals:[...sc.goals,{kind:'recover',team:0}]}).sc).toBeNull();
});

test('abandoning the Otter Ferry recovers the objective to its berth for another deployment',()=>{
  const m=play(LEGENDS[1].missions[2].scenario);
  try{
    const route=m.scenario!.journey!,v=route.ride!;
    m.exitVehicle(m.player);
    v.pos.x+=90;m.player.pos.x=v.home.x;
    route.tick(25.5);
    expect(v.pos.x).toBe(v.home.x);
    route.deploy(m.player,'hq');
    expect(v.driver).toBe(m.player);
  }finally{m.disposeBattleObjects();}
});

test('the winter watch begins after delivery, and the truck can be refilled at headquarters',()=>{
  const m=play(LEGENDS[1].missions[1].scenario);
  try{
    const r=m.scenario!,j=r.journey!,v=j.ride!;
    v.cargo=0;r.tick(95);
    expect(r.goals[1].progress).toBe(0);
    expect(j.marker()?.label).toContain('Refill');
    m.update(.05);
    expect(v.cargo).toBeGreaterThan(0);
    const camp=m.objectives.find(o=>o.def.id==='A')!.def;
    v.pos.x=camp.x;v.pos.z=camp.z;v.speed=0;
    r.tick(3);expect(j.reached).toBe(false);
    v.speed=2;r.tick(3);v.speed=0;r.tick(4);
    expect(j.reached).toBe(false);
    r.tick(1);expect(j.reached).toBe(true);
    expect(r.goals[1].done).toBe(false);
    r.tick(90);expect(r.verdict()?.winner).toBe(0);
  }finally{m.disposeBattleObjects();}
});
