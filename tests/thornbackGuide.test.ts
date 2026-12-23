import { expect,test } from 'vitest';
import { Vector3 } from 'three/webgpu';
import { BEASTS } from '../src/core/Hunts';
import { BIG_VALLEY } from '../src/world/BigValley';
import { Match } from '../src/sim/Match';
import { chargePlan,laneDistance } from '../src/sim/ThornbackGuide';
import { DEFAULT_BATTLE } from '../src/config';
import { run,world,seed } from './harness';

test('Thornback remains the intro contract and danger ends at the tip of the charge',()=>{
  expect(BEASTS.thornback.name).toBe('Thornback');
  expect(laneDistance({x:0,z:4},{x:0,z:0},0,32)).toBeCloseTo(4);
  expect(laneDistance({x:-34,z:0},{x:0,z:0},Math.PI/2,32)).toBeCloseTo(2);
  expect(laneDistance({x:5,z:-10},{x:0,z:0},0,32)).toBeCloseTo(5);
});

test('the lure leads to a stun, and a locked rush can hit the herd and push a hunter out of the boss',()=>{
  const w=world(BIG_VALLEY.id,BIG_VALLEY,true);
  seed(53);
  const m=new Match(w.terrain,w.col,w.nav,{hunt:'thornback',training:false,playerTeam:0,playerClass:'rifleman',
    battle:{...DEFAULT_BATTLE,mode:'tdm',map:'valley',teamSize:4}},[],w.builder.dyn);
  try{
    m.deployPlayer('hq');
    const h=m.hunt!,v=h.valley!,p=m.player,guide=h.guide!;
    const rock=v.rocks[0],at=(x:number,z:number)=>{
      const spot=rock.clone();spot.x+=x;spot.z+=z;
      spot.y=w.terrain.heightAt(spot.x,spot.z);
      return spot;
    };
    h.pos.copy(at(0,29));h.yaw=0;
    p.pos.copy(at(11,9));
    h.hit(p,1,-1);
    run(m,.05);guide.update();
    expect(guide.showSpot).toBe(true);
    expect(guide.rock).toBe(rock);
    p.pos.copy(guide.spot);
    run(m,1.25);guide.update();
    expect(h.state).toBe('windup');
    expect(guide.aligned&&guide.danger).toBe(true);
    expect(chargePlan(h,at(6,8)).danger).toBe(false);
    expect(chargePlan(h,p.pos).danger).toBe(true);
    const mini=v.herd.find(a=>!a.cave&&!a.leader)!;
    run(m,h.remaining+.02,.025);
    mini.pos.copy(at(0,17));
    mini.phase='recover';
    let trampled=0;
    m.ev.on('trampled',()=>trampled++);
    run(m,1.65,.025);guide.update();
    expect(h.state).toBe('stagger');
    expect(trampled).toBeGreaterThan(0);
    expect(mini.hp).toBe(0);
    expect(p.hp).toBeLessThan(100);
    expect(p.pos.distanceTo(h.pos)).toBeGreaterThan(4);
    expect(guide.showSpot).toBe(false);
    p.pos.copy(at(8,6));run(m,.16);guide.update();
    expect(guide.plate).toBeGreaterThanOrEqual(0);
    expect(guide.weakPoint).toBeInstanceOf(Vector3);
    const d=guide.weakPoint.clone().sub(p.pos);d.y-=p.eye;d.normalize();
    const r=m.trace(p.team,p.pos.x,p.pos.y+p.eye,p.pos.z,d.x,d.y,d.z,30,null,p);
    expect(r.part).toBe(guide.plate);
  }finally{m.disposeBattleObjects();}
});
