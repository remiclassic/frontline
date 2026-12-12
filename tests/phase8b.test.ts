import {roomPoint} from '../src/world/Indoor';
import {test,expect} from 'vitest';
import {world,match,run,seed,cleanup} from './harness';

test('mixed parcels remain accessible, conserve stock and cannot pass through walls',()=>{
  const m=match(world('valley')),p=m.player;
  m.spawn(p,'hq'); p.pos.set(10,100,10);
  const n=p.bandages, k=p.smokes;
  expect(m.transfer(p,'bandage','drop')).toBe('Dropped');
  expect(m.transfer(p,'smoke','drop')).toBe('Dropped');
  p.pos.x+=2;
  const wall=m.col.addBox(11,10,0.1,1,0,100,103);
  expect(m.parcel(p)).toBeUndefined();
  m.col.remove(wall);
  expect(m.transfer(p,'smoke','take')).toBe('Collected');
  expect(m.transfer(p,'smoke','take')).toBe('No parcel nearby');
  expect(m.transfer(p,'bandage','take')).toBe('Collected');
  expect([p.bandages,p.smokes]).toEqual([n,k]);
});

test('automatic care handles a critical patient without granting self-revive rewards',()=>{
  const w=world('oakheart'),m=match(w,{vehicles:false,mode:'siege',events:false}),p=m.player;
  m.spawn(p,'hq');
  const post=w.def.props.find(q=>q.k==='aidpost')!;
  p.pos.set(post.x,w.terrain.heightAt(post.x,post.z),post.z);
  p.state='down'; p.downT=1; p.hp=0;
  run(m,2);
  expect(p.aid).toBe('Aid station'); expect(p.reviveProg).toBeCloseTo(0.4);
  run(m,3.2);
  expect(p.state).toBe('alive'); expect(p.revives).toBe(0);
  cleanup(w,m);
});

test('two medics coordinate a single rescue and the second can take over',()=>{
  seed(424);
  const w=world('valley'),m=match(w,{vehicles:false,events:false,teamSize:12}),p=m.player;
  m.spawn(p,'hq');
  const medics=m.teams[p.team].filter(s=>s.ai).slice(0,2);
  for(const [i,s] of medics.entries()){
    s.cls='medic'; m.spawn(s,'hq'); s.pos.copy(p.pos); s.pos.x+=5+i*2;
    s.ai!.idleT=0; s.ai!.thinkT=0;
  }
  p.state='down'; p.hp=0; p.downT=22;
  m.update(0.05);
  const first=m.tasks.owner(p)!;
  expect(medics).toContain(first);
  expect(p.reviver).toBeNull();
  first.state='dead'; first.respawnT=30;
  run(m,1.3);
  expect(m.tasks.owner(p)).toBeTruthy(); expect(m.tasks.owner(p)).not.toBe(first);
  expect(m.tasks.reassigned).toBeGreaterThan(0);
  run(m,6);
  expect(p.state).toBe('alive'); expect(m.tasks.owner(p)).toBeUndefined();
  expect(m.teams[p.team].reduce((n,s)=>n+s.revives,0)).toBe(1);
  cleanup(w,m);
});

test.each(['oakheart','frostwatch','sunstone'])('%s medic enters closed bastion and reaches a casualty upstairs',id=>{
  seed(84);
  const w=world(id,undefined,true),m=match(w,{mode:'siege',vehicles:false,events:false,teamSize:6});
  const p=m.player, medic=m.teams[p.team].find(o=>o.ai)!;
  m.spawn(p,'hq'); medic.cls='medic'; m.spawn(medic,'hq');
  const room=m.dyn.indoor.rooms.find(r=>r.gallery)!;
  m.dyn.setDoor(m.col,room.door,false);
  const outer=roomPoint(room,0,-6.2), top=roomPoint(room,0,0);
  p.pos.set(top.x,room.y+2.88,top.z); p.state='down'; p.hp=0; p.downT=23;
  medic.pos.set(outer.x,m.terrain.heightAt(outer.x,outer.z),outer.z);
  medic.ai!.idleT=medic.ai!.thinkT=0;
  const trace:string[]=[];
  for(let i=0;i<350 && p.hp===0;i++) {
    m.update(0.05);
    if(i%20===0) trace.push([medic.pos.x-room.x,medic.pos.y-room.y,medic.pos.z-room.z,medic.ai!.journey?.index??-1].map(v=>v.toFixed(1)).join(','));
  }
  expect(p.state,trace.join(' / ')).toBe('alive');
  expect(medic.revives).toBe(1);
  expect(medic.pos.y-room.y).toBeGreaterThan(2.6);
  p.pos.set(outer.x,room.y,outer.z); medic.ai!.order='follow'; medic.ai!.thinkT=0;
  run(m,8);
  expect(medic.pos.y-room.y).toBeLessThan(1);
  expect(m.dyn.indoor.at(medic.pos.x,medic.pos.z,medic.pos.y)).toBeUndefined();
  cleanup(w,m);
});

test('rear breach becomes a second doorway and is sealed again on reset',()=>{
  const w=world('valley',undefined,true),m=match(w), net=m.dyn.indoor;
  const r=net.rooms.find(q=>q.rear)!;
  const outside={...roomPoint(r,0,r.d/2+2),y:r.y};
  expect(net.route(outside,r,r.y,0)?.rear).toBeUndefined();
  m.damageSection(r.rear!,3);
  expect(net.route(outside,r,r.y,0)?.rear).toBe(r.rear);
  match(w);
  expect(net.route(outside,r,r.y,0)?.rear).toBeUndefined();
});
