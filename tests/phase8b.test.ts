import {HQ} from '../src/world/Layout';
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
  if(!room.door)throw Error('Missing gallery door');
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

test('recovery crew connects, restores mobility and releases its claim',()=>{
  seed(119);
  const m=match(world('valley'),{transport:'recovery',events:false}),p=m.player;
  const v=m.vehicles.find(v=>v.variant==='recovery' && v.team===p.team)!;
  const q=m.vehicles.find(t=>t.team===p.team && t.type==='truck')!;
  const driver=m.teams[p.team].find(s=>s.ai)!;
  m.spawn(driver,'hq'); expect(m.ai.crew(driver,v,0)).toBe(true);
  q.pos.copy(v.pos); q.pos.x+=9; q.hp=100; q.mob=0; q.requested=true;
  run(m,0.2);
  expect(v.tow).toBe(q); expect(m.tasks.owner(q)).toBe(driver);
  run(m,20);
  expect(q.mob).toBeGreaterThanOrEqual(0.75);
  expect(v.tow).toBeNull(); expect(m.tasks.owner(q)).toBeUndefined();
  expect(q.requested).toBe(false); expect(m.tasks.completed).toBeGreaterThan(0);
});

test('braking never reverses and switching seats drops the cable',()=>{
  const m=match(world('valley'),{transport:'recovery'}),p=m.player;
  m.spawn(p,'hq');
  const v=m.vehicles.find(v=>v.variant==='recovery' && v.team===p.team)!;
  const q=m.vehicles.find(t=>t.team===p.team && t.type==='truck')!;
  m.enterVehicle(p,v); q.pos.copy(v.pos); q.pos.x+=9;
  v.speed=0.51; v.braking=true; v.throttle=-1; run(m,0.1);
  expect(v.speed).toBe(0);
  m.toggleTow(v); expect(v.tow).toBe(q);
  m.switchSeat(p); expect(v.tow).toBeNull(); expect(v.braking).toBe(false);
});

test('field recovery drives a disabled transport back toward service',()=>{
  seed(119);
  const m=match(world('valley'),{transport:'recovery',events:false}),p=m.player;
  const v=m.vehicles.find(v=>v.variant==='recovery' && v.team===p.team)!;
  const q=m.vehicles.find(t=>t.team===p.team && t.type==='truck')!;
  const driver=m.teams[p.team].find(s=>s.ai)!;
  m.spawn(driver,'hq'); expect(m.ai.crew(driver,v,0)).toBe(true);
  const h=HQ[p.team];
  for(const [unit,d] of [[v,101],[q,85]] as const){
    unit.pos.set(h.x+d,m.terrain.heightAt(h.x+d,h.z),h.z); unit.yaw=Math.PI/2;
  }
  q.hp=80; q.mob=0; q.requested=true;
  let hooked=false;
  for(let i=0;i<800 && q.requested;i++){m.update(0.05); hooked ||= v.tow===q;}
  expect(hooked).toBe(true); expect(q.pos.x-h.x).toBeLessThan(83);
  expect(q.mob).toBeGreaterThanOrEqual(0.75); expect(q.requested).toBe(false);
});

test('wreck collision and local navigation expire on respawn or map reuse',()=>{
  seed(905);
  const w=world('valley',undefined,true),m=match(w,{events:false});
  const v=m.vehicles.find(v=>v.type==='truck')!;
  const {x,z}=v.pos;
  m.damageVehicle(v,1e5,null);
  const block=m.dyn.wrecks.get(v.id)!;
  expect(w.col.all).toContain(block.col); run(m,0.6);
  expect(m.nav.vehicleBlocked(x,z)).toBe(true);
  v.respawnT=0.01; run(m,0.6);
  expect(v.alive).toBe(true); expect(w.col.all).not.toContain(block.col);
  expect(m.dyn.wrecks.size).toBe(0);
  m.damageVehicle(v,1e5,null);
  const again=m.dyn.wrecks.get(v.id)!;
  cleanup(w,m); const next=match(w);
  expect(next.dyn.wrecks.size).toBe(0); expect(w.col.all).not.toContain(again.col);
});

test.each(['oakheart','sunstone','frostwatch'])('%s safe gate cycle preserves prior damage and cannot seal a route',id=>{
  const m=match(world(id,undefined,true),{mode:'siege',events:false}),p=m.player;
  m.spawn(p,'hq');
  const deck=m.dyn.bridges[0],b=deck.gate!;
  p.pos.set(b.x+Math.cos(b.yaw)*(b.w/2+1),b.y,b.z-Math.sin(b.yaw)*(b.w/2+1));
  expect(m.gateNear(p)).toBe(b);
  expect(m.operateGate(p)).toBe(false);
  m.damageSection(b); m.raiseGate(b);
  expect(m.operateGate(p)).toBe(false);
  m.time+=1;
  const mate=m.teams[p.team].find(s=>s.ai)!;
  m.spawn(mate,'hq'); mate.pos.set(deck.x,deck.y,deck.z);
  expect(m.operateGate(p)).toBe(false);
  mate.pos.copy(p.pos);
  expect(m.operateGate(p)).toBe(true); expect(deck.down).toBe(false);
  expect(b.stage).toBe(1); expect(b.nav).toBeDefined();
  m.time+=10; run(m,0.3);
  expect(deck.down).toBe(true); expect(b.nav).toBeUndefined();
});

test.each(['oakheart','sunstone','frostwatch'])('%s medic uses the exterior ladder to reach a roof patient',id=>{
  const w=world(id,undefined,true);
  // Keep the rescue scenario independent of Three.js UUID allocation during map construction.
  seed(84);
  const m=match(w,{mode:'siege',vehicles:false,events:false,teamSize:6});
  const p=m.player, medic=m.teams[p.team].find(o=>o.ai)!;
  m.spawn(p,'hq'); medic.cls='medic'; m.spawn(medic,'hq');
  const l=m.dyn.ladders.find(l=>l.y1-l.y0>8)!;
  const fx=-Math.sin(l.yaw),fz=-Math.cos(l.yaw);
  p.pos.set(l.x+3.3*fx,l.y1,l.z+3.3*fz); p.state='down'; p.hp=0; p.downT=26;
  for (const entry of m.dyn.ladders.filter(q=>q.roof)) for(let d=0;d<=2;d+=0.25) {
    const x=entry.x+d*Math.sin(entry.yaw),z=entry.z+d*Math.cos(entry.yaw),probe={x,z};
    m.col.resolveCircle(probe,0.4,entry.y0,1.7);
    expect(Math.hypot(probe.x-x,probe.z-z),JSON.stringify(entry)).toBeLessThan(0.05);
  }
  medic.pos.set(l.x-3*fx,l.y0,l.z-3*fz);
  medic.ai!.idleT=medic.ai!.thinkT=0;
  let climbed=false;
  for(let i=0;i<380 && p.hp===0;i++){m.update(0.05); climbed ||= medic.climbing;}
  expect(climbed).toBe(true);
  expect(p.state).toBe('alive'); expect(medic.revives).toBe(1);
  expect(medic.pos.y).toBeCloseTo(l.y1,0);
  p.pos.set(l.x-4*fx,l.y0,l.z-4*fz); medic.ai!.order='follow'; medic.ai!.thinkT=0;
  run(m,7);
  expect(medic.climbing).toBe(false); expect(medic.pos.y-l.y0).toBeLessThan(1);
  cleanup(w,m);
});
