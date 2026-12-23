import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { DEFAULT_BATTLE } from '../src/config';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { defaultFrontier, frontierBattle } from '../src/sim/FrontierRules';
import { Match } from '../src/sim/Match';
import { POWERS, activatePower, powerActive, powerState, updatePowers, type PowerId } from '../src/sim/Powers';
import { activateSignature, signatureState } from '../src/sim/Signatures';
import { nightBattle } from '../src/sim/ZombieSurvival';
import { MAT_STONE } from '../src/world/Colliders';
import { cleanup, run, seed, world } from './harness';

function deploy(mode:'battle'|'hunt'|'wild'|'night'='battle') {
  const w=world(mode==='night'?'mourning':'valley');
  seed(373);
  const frontier=mode==='wild'?defaultFrontier:undefined;
  const m=new Match(w.terrain,w.col,w.nav,{
    playerClass:'rifleman', playerTeam:0, training:false, frontier, hunt:mode==='hunt'?'thornback':undefined,
    zombies:mode==='night'?'normal':undefined,
    battle:frontier?frontierBattle(frontier):mode==='night'?nightBattle():{...DEFAULT_BATTLE,teamSize:8,events:false,switching:'squad'}
  },w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  expect(m.deployPlayer('hq')).toBe(true);
  return m;
}

test('unavailable powers keep all charges, including empty pulses and a mist with no patients',()=>{
  const m=deploy(), p=m.player;
  const ids=Object.keys(POWERS) as PowerId[];
  expect(ids).toHaveLength(14);
  for (const id of ids) {
    p.airborne=true;
    expect(activatePower(m,id)).toBe(false);
    p.airborne=false;
    m.shopping=true;
    expect(activatePower(m,id)).toBe(false);
    m.shopping=false;
    expect(powerState(m,id).readyIn).toBe(0);
  }
  expect(activatePower(m,'echo')).toBe(false);
  expect(activatePower(m,'roots')).toBe(false);
  expect(activatePower(m,'mending')).toBe(false);
  expect(m.powers).toEqual({});
});

test('Bramble ward absorbs post-mitigation damage once, then only the remainder reaches health',()=>{
  const m=deploy(),p=m.player;
  expect(activatePower(m,'bramble')).toBe(true);
  activateSignature(m);
  expect(signatureState(m).activeFor).toBeGreaterThan(0);
  m.damage(p,20,null);
  expect(p.hp).toBe(100);
  expect(powerState(m,'bramble').shield).toBe(7);
  expect(activatePower(m,'bramble')).toBe(false);
  m.damage(p,20,null);
  expect(p.hp).toBe(90);
  expect(powerState(m,'bramble')).toMatchObject({activeFor:0,readyIn:35,shield:0});
  m.time=35;
  expect(activatePower(m,'bramble')).toBe(true);
  m.time+=7;
  m.damage(p,10,null);
  expect(p.hp).toBe(80);
});

test('personal effects belong to one life, cooldowns follow control changes and pause with battle time',()=>{
  const m=deploy(),p=m.player,mate=m.squad[1];
  activatePower(m,'bramble');
  m.shopping=true;
  m.update(5);
  m.shopping=false;
  expect(powerState(m,'bramble').activeFor).toBe(7);
  m.time+=2;
  expect(m.control.take(mate)).toBe('');
  expect(powerState(m,'bramble')).toMatchObject({activeFor:0,readyIn:33});
  m.damage(mate,10,null);
  expect(mate.hp).toBe(90);
  expect(m.control.take(p)).toBe('');
  p.spawnCount++;
  expect(powerState(m,'bramble')).toMatchObject({activeFor:0,readyIn:33});
  expect(powerState(m,'spring').readyIn).toBe(0);
});

test('Mending mist stays planted, respects walls, heals new arrivals and stops at the end of its final frame',()=>{
  const m=deploy(),p=m.player,[,mate,blocked]=m.squad;
  p.pos.set(0,90,0);
  p.hp=mate.hp=blocked.hp=50;
  mate.pos.set(-9,90,0);
  blocked.pos.set(4,90,0);
  const wall=m.col.addBox(2,0,.2,1,0,89,95,MAT_STONE);
  onTestFinished(()=>m.col.remove(wall));
  expect(activatePower(m,'mending')).toBe(true);
  updatePowers(m,1);
  expect([p.hp,mate.hp,blocked.hp]).toEqual([54,50,50]);
  p.pos.x=-12;
  mate.pos.x=-5;
  m.time=7.75;
  updatePowers(m,1);
  expect([p.hp,mate.hp,blocked.hp]).toEqual([54,51,50]);
  m.time=8;
  updatePowers(m,1);
  expect(mate.hp).toBe(51);
});

test('Spring step raises the ground jump without consuming a second jump',()=>{
  const m=deploy(), p=m.player;
  const floor=m.col.addBox(0,0,10,10,0,79.9,80,MAT_STONE);
  onTestFinished(()=>m.col.remove(floor));
  p.pos.set(0,80,0);
  const input={active:true,mouseDX:0,mouseDY:0,moveX:0,moveY:0,buttons:[],btnPressed:[],
    hit:(code:string)=>code==='Space',down:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
  expect(activatePower(m,'spring')).toBe(true);
  pc.update(1/60);
  expect(pc.velY).toBeCloseTo(5.5*1.25-17/60);
  expect(p.airborne).toBe(true);
  m.time=8;
  expect(powerActive(m,'spring')).toBe(false);
});

test('Echo pulse reaches beyond the snare, which slows only nearby foes on foot when cast',()=>{
  const m=deploy(),p=m.player,[near,far,rider]=m.teams[1];
  for (const s of [near,far,rider]) m.spawn(s,'hq');
  p.pos.set(0,90,0);
  near.pos.set(10,90,0); far.pos.set(27,90,0);
  const v=m.vehicles.find(v=>v.team===1)!;
  rider.pos.copy(v.pos);
  expect(m.enterVehicle(rider,v)).toBe(true);
  rider.pos.set(7,90,0);
  const wall=m.col.addBox(4,0,.2,1,0,89,95,MAT_STONE);
  onTestFinished(()=>m.col.remove(wall));
  const speed=near.classSpeed;
  expect(activatePower(m,'echo')).toBe(true);
  expect(m.marks.map(mark=>mark.soldier)).toEqual([near,far]);
  expect(m.powers.echo?.targets?.map(t=>t.entity)).toEqual([near,far]);
  expect(activatePower(m,'roots')).toBe(true);
  expect(near.classSpeed).toBeCloseTo(.55*speed);
  far.pos.x=8;
  expect(m.powers.roots?.targets?.map(t=>t.entity)).toEqual([near]);
  expect(m.powers.roots?.targets?.[0].spawn).toBe(near.spawnCount);
  expect([far.taggedFor,rider.taggedFor,p.taggedFor]).toEqual([0,0,0]);
});

test('Moss veil drops distant targets, allows up-close detection and ends on attack',()=>{
  const m=deploy(),p=m.player,foe=m.teams[1][0],brain=foe.ai!;
  m.spawn(foe,'hq');
  p.pos.set(0,90,0);
  foe.pos.set(0,90,20);
  foe.yaw=0;
  brain.target=p;brain.seen=true;
  expect(activatePower(m,'veil')).toBe(true);
  expect(brain.target).toBeNull();
  brain.thinkT=0;
  m.update(.05);
  expect(brain.target).not.toBe(p);
  foe.pos.set(0,90,8);
  brain.thinkT=0;
  m.update(.05);
  expect(brain.target).toBe(p);
  p.lastShotT=m.time;
  expect(powerActive(m,'veil')).toBe(false);
  expect(powerState(m,'veil').readyIn).toBeGreaterThan(0);
});

test('Beast Hunts support echo, stealth and snares, including a dormant beast',()=>{
  const m=deploy('hunt'),p=m.player,b=m.hunt!;
  expect(activatePower(m,'echo')).toBe(true);
  expect(m.marks[0].label).toBe('Beast');
  expect(m.powers.echo?.targets?.[0].entity).toBe(b);
  p.pos.copy(b.pos);p.pos.x+=13;
  activatePower(m,'veil');
  b.update(.05);
  expect(b.engaged).toBe(false);
  expect(activatePower(m,'roots')).toBe(true);
  expect(b.snaredUntil).toBe(m.time+4);
  p.pos.x-=2;
  b.update(.05);
  expect(b.engaged).toBe(true);
});

test('a Wild Frontiers beast loses a veiled target and a recycled body loses its snare',()=>{
  const m=deploy('wild'),p=m.player,d=m.frontier!.wild,b=d.beasts.find(b=>b.id==='thornback')!;
  p.pos.set(0,90,0);
  b.pos.set(13,90,0);
  d.sense(b);
  expect(b.prey).toBe(p);
  activatePower(m,'veil');
  d.sense(b);
  expect(b.prey).not.toBe(p);
  activatePower(m,'roots');
  expect(b.snaredUntil).toBe(4);
  b.reset(900,0,90,0,0);
  expect(b.snaredUntil).toBe(0);
});

test('Hollow Night creatures can switch to a visible target while the player is veiled',()=>{
  const m=deploy('night'),p=m.player;
  run(m,5.6);
  // Keep the player closest even when the travelling formation has scouts ahead.
  const mates=m.squad.filter(s=>s!==p && s.state==='alive');
  mates.forEach((s,i)=>{s.pos.copy(p.pos).x+=3*(i+1);});
  const z=m.teams[1].find(s=>s.state==='alive')!;
  z.pos.copy(p.pos);z.pos.z-=17;
  m.zombies!.pursue(z,.05);
  expect(z.ai!.target).toBe(p);
  activatePower(m,'veil');
  m.zombies!.pursue(z,.05);
  expect(z.ai!.target).toBe(mates[0]);
});
