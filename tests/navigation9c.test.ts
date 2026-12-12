import {expect,test} from 'vitest';
import {AIState} from '../src/sim/AI';
import {ColliderWorld} from '../src/world/Colliders';
import {localPassage} from '../src/world/LocalPassage';
import {HQ} from '../src/world/Layout';
import {roomPoint} from '../src/world/Indoor';
import {cleanup,match,seed,world} from './harness';

test('local passage takes a walkable corner around a thin wall without sealing the aisle',()=>{
  const col=new ColliderWorld();
  col.addBox(0,0,0.18,3.3,0,0,3);
  const path=localPassage(col,{x:-2,y:0,z:0},3,0)!;
  let x=-2,z=0;
  for(let i=0;i<path.length;i+=2){
    const dx=path[i]-x,dz=path[i+1]-z;
    for(let j=0;j<=20;j++){
      expect(col.resolveCircle({x:x+dx*j/20,z:z+dz*j/20},0.4,0,1.7)).toBe(false);
    }
    x+=dx;z+=dz;
  }
  expect(x).toBeGreaterThan(2);
});

test('Frostwatch defenders can regroup while waiting and replan when the gate opens',()=>{
  seed(93);
  const w=world('frostwatch',undefined,true),m=match(w,{mode:'siege',vehicles:false,teamSize:6,events:false});
  const s=m.teams[1][0],b=s.ai!;
  for(const unit of m.soldiers)unit.respawnT=100;
  m.spawn(s,'hq');s.pos.set(135,m.terrain.heightAt(135,-7),-7);
  b.state=AIState.Move;b.gx=43;b.gz=43;b.goal=2;b.thinkT=100;
  const tick=()=>{m.time+=0.05;m.ai.update(0.05);};
  for(let i=0;i<120&&!b.diversion;i++)tick();
  expect(m.ai.navigation.partialSearches).toBeGreaterThan(0);
  expect(m.ai.navigation.regrouped).toBeGreaterThan(0);
  expect(b.blockedFor).toBeGreaterThanOrEqual(2);
  expect(m.tasks.jobs.has(s)).toBe(false);
  for(let i=0;i<12;i++)tick();
  expect(Math.hypot(s.pos.x-135,s.pos.z+7)).toBeGreaterThan(1);
  for(const gate of m.dyn.sections.filter(o=>o.kind==='gate'))m.raiseGate(gate);
  tick();
  expect(b.diversion).toBeUndefined();
  expect(b.navV).toBe(m.nav.version);
  expect(b.partial).toBe(false);
  expect(m.ai.navFails).toBe(0);
  cleanup(w,m);
});

test('fully blocked headquarters defer deployment without spending tickets and recover after clearing',()=>{
  seed(15);
  const w=world('valley',undefined,true),m=match(w),p=m.player;
  const h=HQ[p.team],tickets=m.tickets[p.team],count=p.spawnCount;
  const cells=m.nav.addDynamic(h.x,h.z,56,56,0);
  expect(m.spawn(p,'hq')).toBe(false);
  expect(p.spawnCount).toBe(count);
  expect(m.tickets[p.team]).toBe(tickets);
  m.nav.removeDynamic(cells);
  expect(m.spawn(p,'hq')).toBe(true);
  expect(p.spawnCount).toBe(count+1);
  cleanup(w,m);
});

test('a moving truck reserves clearance ahead of its current hull in either direction',()=>{
  seed(33);
  const w=world('valley',undefined,true),m=match(w);
  const truck=m.vehicles.find(v=>v.type==='truck')!;
  truck.yaw=0;truck.pos.set(0,10,0);
  const at=(z:number)=>m['vehicleAtSpawn'](0,10,z);
  truck.speed=0;expect(at(-6)).toBe(false);
  truck.speed=12;expect(at(-6)).toBe(true);expect(at(6)).toBe(false);
  truck.speed=-12;expect(at(6)).toBe(true);expect(at(-6)).toBe(false);
  cleanup(w,m);
});

test.each(['oakheart','sunstone','frostwatch'])('%s two followers queue, cross a closed doorway and reach the upstairs leader',id=>{
  seed(93);
  const w=world(id,undefined,true),m=match(w,{mode:'siege',vehicles:false,teamSize:6,events:false});
  const room=m.dyn.indoor.rooms.find(r=>r.gallery)!;
  const followers=m.teams[m.player.team].filter(s=>s.ai).slice(0,2);
  for(const unit of m.soldiers)unit.respawnT=100;
  m.spawn(m.player,'hq');
  const dest=roomPoint(room,1,1);
  m.player.pos.set(dest.x,room.y+2.88,dest.z);
  if(!room.door)throw Error('Missing gallery door');
  m.dyn.setDoor(m.col,room.door,false);
  followers.forEach((s,i)=>{
    m.spawn(s,'hq');
    const entry=roomPoint(room,i?0.55:-0.55,-6.2);
    s.pos.set(entry.x,m.terrain.heightAt(entry.x,entry.z),entry.z);
    s.ai!.state=AIState.Follow;
    s.ai!.thinkT=100;
  });
  for(let tick=0;tick<300;tick++){m.time+=0.05;m.ai.update(0.05);}
  expect(room.door.open).toBe(true);
  expect(m.ai.navigation.queueSeconds).toBeGreaterThan(0);
  expect(m.ai.navFails).toBe(0);
  for(const s of followers)expect(s.pos.y-room.y).toBeGreaterThan(2.6);
  cleanup(w,m);
});
