import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { CLASS_IDS, DEFAULT_BATTLE, MEDICAL, type ClassId } from '../src/config';
import { freshWorks } from '../src/core/Economy';
import { concludeHunt, forge, newHunter, type BeastId } from '../src/core/Hunts';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { beastStrike } from '../src/sim/BeastEncounter';
import { defaultFrontier, frontierBattle } from '../src/sim/FrontierRules';
import { Match } from '../src/sim/Match';
import { activateSignature, activeSignature, equipSignatures, signatureFor, signatureState } from '../src/sim/Signatures';
import { MAT_STONE } from '../src/world/Colliders';
import { cleanup, seed, world } from './harness';

function deploy(cls:ClassId, mode:'battle'|'hunt'|'frontier'='battle') {
  seed(301);
  const w=world('valley');
  const frontier=mode==='frontier'?defaultFrontier:undefined;
  const m=new Match(w.terrain,w.col,w.nav,{
    playerClass:cls, playerTeam:0, training:false, frontier, hunt:mode==='hunt'?'thornback':undefined,
    battle:frontier?frontierBattle(frontier):{...DEFAULT_BATTLE,teamSize:8,events:false,switching:'squad'}
  },w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  expect(m.deployPlayer('hq')).toBe(true);
  return m;
}

function outfit(id:BeastId) {
  return forge(concludeHunt(newHunter(),id,true,80,[1,1,1]).next,id)!;
}

test('all eight classes have a short signature and a bounded duty cycle',()=>{
  for (const cls of CLASS_IDS) {
    const skill=signatureFor(cls);
    expect(skill.id).toBe(cls);
    expect(skill.name.length).toBeLessThanOrEqual(12);
    expect(skill.cooldown).toBeGreaterThan(skill.duration);
  }
});

test('a blocked action does not spend the charge, cooldown uses game time and survives control changes',()=>{
  const m=deploy('rifleman'), p=m.player, mate=m.squad[1];
  p.swimming=true;
  activateSignature(m);
  expect(m.signature).toBeUndefined();
  p.swimming=false;
  p.stamina=0;
  p.winded=true;
  activateSignature(m);
  expect([p.stamina,p.winded]).toEqual([1,false]);
  m.damage(p,10,null);
  expect(p.hp).toBeCloseTo(91.5);
  m.shopping=true;
  m.update(20);
  m.shopping=false;
  expect(signatureState(m)).toMatchObject({readyIn:32,activeFor:6});
  m.time=2;
  p.stamina=.4;
  activateSignature(m);
  expect(p.stamina).toBe(.4);
  expect(m.control.take(mate)).toBe('');
  expect(signatureState(m)).toMatchObject({id:mate.cls,readyIn:30,activeFor:0});
  expect(activeSignature(m,p)).toBeUndefined();
  expect(m.control.take(p)).toBe('');
  p.spawnCount++;
  expect(signatureState(m)).toMatchObject({readyIn:30,activeFor:0});
  m.damage(p,10,null);
  expect(p.hp).toBeCloseTo(81.5);
  m.time=32;
  activateSignature(m);
  expect(signatureState(m).activeFor).toBe(6);
});

test('the signature key triggers Trail rush through the controller, but never while look is frozen',()=>{
  const m=deploy('scout');
  const input={
    active:true, buttons:[false,false,false], btnPressed:[false,false,false],
    mouseDX:0,mouseDY:0,moveX:0,moveY:0,down:()=>false,hit:(k:string)=>k==='Slash',
  } as unknown as Input;
  const pc=new PlayerController(m,input,new Settings(),new PerspectiveCamera());
  pc.lookFrozen=true;
  pc.update(1/60);
  expect(m.signature).toBeUndefined();
  pc.lookFrozen=false;
  pc.update(1/60);
  expect(signatureState(m)).toMatchObject({activeFor:5,readyIn:25});
  m.time=5;
  expect(activeSignature(m,m.player)).toBeUndefined();
});

test('Rally cry reaches tired squadmates only within its radius',()=>{
  const m=deploy('leader'), p=m.player;
  const [,near,far]=m.squad;
  for (const mate of [near,far]) {
    mate.pos.copy(p.pos);
    mate.winded=true;
    mate.stamina=0;
    mate.suppress=1;
  }
  far.pos.z+=19;
  activateSignature(m);
  expect([near.stamina,near.winded,near.suppress]).toEqual([1,false,0]);
  expect([far.stamina,far.winded,far.suppress]).toEqual([0,true,1]);
  m.suppressSoldier(near,.4);
  expect(near.suppress).toBeCloseTo(.2);
  m.time=6;
  m.suppressSoldier(near,.4);
  expect(near.suppress).toBeCloseTo(.6);
});

test('Triage spends kit supplies and can neither revive nor treat through a wall',()=>{
  const m=deploy('medic'),p=m.player, [,mate,down]=m.squad;
  p.pos.set(0,90,0);
  mate.pos.set(3,90,0);
  mate.hp=50;
  m.startBleed(mate);
  down.pos.copy(p.pos);
  down.state='down';
  const wall=m.col.addBox(1.5,0,.2,1,0,89,95,MAT_STONE);
  try {
    activateSignature(m);
    expect(m.signature).toBeUndefined();
    expect(mate.hp).toBe(50);
  } finally { m.col.remove(wall); }
  activateSignature(m);
  expect(mate.hp).toBe(74);
  expect(m.signature?.targets[0]).toEqual(mate.pos);
  expect(m.signature?.targets[0]).not.toBe(mate.pos);
  expect(mate.bleed).toBe(0);
  expect(p.medSupply).toBeCloseTo(MEDICAL.supply-24*MEDICAL.healCost);
  expect(down.state).toBe('down');
});

test('Fortify replaces a spent sandbag and a full kit keeps its charge',()=>{
  const m=deploy('engineer');
  const bag=m.player.slots.find(s=>s.def.kind==='sandbag')!;
  activateSignature(m);
  expect(m.signature).toBeUndefined();
  bag.ammo--;
  activateSignature(m);
  expect(bag.ammo).toBe(bag.def.mag);
  expect(signatureState(m).readyIn).toBeGreaterThan(0);
});

test('Resupply restores one unit for each eligible teammate on foot',()=>{
  const m=deploy('support'), p=m.player, mate=m.squad[1];
  mate.pos.copy(p.pos);
  p.smokes=mate.bandages=0;
  activateSignature(m);
  expect(p.smokes).toBe(1);
  expect(mate.bandages).toBe(1);
});

test('Survey ignores occluded contacts and marks a visible hunt target',()=>{
  const m=deploy('marksman','hunt'), p=m.player, beast=m.hunt!;
  const at=p.pos.clone().lerp(beast.pos,.5);
  const wall=m.col.addBox(at.x,at.z,2,2,0,at.y-1,at.y+8,MAT_STONE);
  try {
    activateSignature(m);
    expect(m.signature).toBeUndefined();
    expect(m.marks).toHaveLength(0);
  } finally { m.col.remove(wall); }
  activateSignature(m);
  expect(m.marks).toHaveLength(1);
  expect(m.marks[0]).toMatchObject({x:beast.pos.x,z:beast.pos.z,life:8});
});

test('Recovery favours a damaged friendly vehicle over a closer enemy',()=>{
  const m=deploy('crewman');
  m.player.pos.set(0,90,0);
  const friend=m.vehicles.find(v=>v.team===0)!, foe=m.vehicles.find(v=>v.team===1)!;
  friend.pos.set(2,90,0);
  foe.pos.set(1,90,0);
  friend.hp=foe.hp=10;
  activateSignature(m);
  expect(friend.hp).toBe(130);
  expect(foe.hp).toBe(10);
});

test('a forged set is inactive in regular battles or under personal armor',()=>{
  const h=outfit('thornback');
  const m=deploy('medic');
  equipSignatures(m,h);
  expect(signatureState(m).id).toBe('medic');
  const hunt=deploy('medic','hunt');
  h.works={...freshWorks(),outfits:{medic:{armor:'brigandine',gear:{}}}};
  equipSignatures(hunt,h);
  expect(signatureState(hunt).id).toBe('medic');
  delete h.works.outfits!.medic;
  equipSignatures(hunt,h);
  expect(signatureState(hunt).id).toBe('thornback');
  activateSignature(hunt);
  beastStrike(hunt,hunt.player,'sweep',10,'Thornback',true);
  expect(hunt.player.hp).toBeCloseTo(93.5);
  hunt.damage(hunt.player,10,null);
  expect(hunt.player.hp).toBeCloseTo(83.5);
});

test('Frost shield clears a slow immediately and wears off on the hunt clock',()=>{
  const m=deploy('leader','hunt'), p=m.player;
  equipSignatures(m,outfit('frostfang'));
  p.taggedFor=2;
  activateSignature(m);
  expect(p.taggedFor).toBe(0);
  beastStrike(m,p,'frost',20,'Frostfang',true);
  expect([p.hp,p.taggedFor]).toEqual([95,0]);
  m.time=8;
  beastStrike(m,p,'frost',20,'Frostfang',true);
  expect([p.hp,p.taggedFor]).toEqual([75,2.8]);
});

test('Titan might extends pack space and prevents heavy beast knockdowns during its window',()=>{
  const m=deploy('support','frontier'), p=m.player, f=m.frontier!;
  equipSignatures(m,outfit('stonemaw'));
  const base=f.capacity(p);
  activateSignature(m);
  beastStrike(m,p,'slam',10,'Stonemaw',true);
  expect(p.knockdownT).toBe(0);
  expect(f.capacity(p)).toBe(base+10);
  m.time=12;
  beastStrike(m,p,'slam',10,'Stonemaw',true);
  expect(p.knockdownT).toBeGreaterThan(0);
  expect(f.capacity(p)).toBe(base);
});
