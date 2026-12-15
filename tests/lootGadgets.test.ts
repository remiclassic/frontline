import { afterEach, expect, onTestFinished, test, vi } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { cleanup, match, seed, world } from './harness';
import { scoreOf } from '../src/loot/Catalog';
import { acquire, applyAction, roll } from '../src/loot/Economy';
import { equipLoot } from '../src/loot/Effects';
import { LOCKER_KEY, newProfile, validProfile } from '../src/loot/Store';
import { activatePower, powerState, updatePowers } from '../src/sim/Powers';
import { GADGETS, type GadgetId } from '../src/sim/FieldGadgets';
import { AbilityPicker } from '../src/ui/AbilityPicker';
import { savedAbilities } from '../src/core/AbilityLoadout';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import type { Input } from '../src/core/Input';
import { MAT_STONE } from '../src/world/Colliders';
import { Match } from '../src/sim/Match';
import { defaultFrontier, frontierBattle } from '../src/sim/FrontierRules';

afterEach(()=>vi.unstubAllGlobals());

function deploy(a:GadgetId,b:GadgetId,level=5,wild=false,competitive=false){
  const w=world(wild?defaultFrontier.map:'valley');
  seed(125);
  const m=wild?new Match(w.terrain,w.col,w.nav,{playerTeam:0,playerClass:'rifleman',training:false,
    frontier:defaultFrontier,battle:frontierBattle(defaultFrontier)},w.builder.vehicleSpawns,w.builder.dyn)
    :match(w,{teamSize:8,events:false});
  onTestFinished(()=>cleanup(w,m));
  const p=newProfile('gadget');
  for(const id of [a,b]){
    const i=roll(p,'Workshop',id,{kind:'skill',slot:id===a?'skill1':'skill2',baseId:id,rarity:3});
    i.upgrade=level;i.score=scoreOf(i);
    acquire(p,i);applyAction(p,{type:'equip',id:i.id});
  }
  expect(validProfile(p)).toBe(true);
  equipLoot(m,p,competitive);
  expect(m.deployPlayer('hq')).toBe(true);
  m.time=10;m.player.pos.set(0,90,0);
  return m;
}

test('the class picker unlocks the base gadget once its module has been recovered, including after a sale',()=>{
  const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(key:string)=>data.get(key)??null,setItem:(k:string,v:string)=>data.set(k,v)});
  const picker=new AbilityPicker(),profile=newProfile('craft');
  expect(picker.render('scout',false).match(/Locked · Recover/g)).toHaveLength(8);
  for(const id of Object.keys(GADGETS) as GadgetId[]){
    picker.act(id,'scout');
    expect(savedAbilities('scout')).not.toContain(id);
    const i=roll(profile,'Workshop',id,{kind:'skill',baseId:id});
    acquire(profile,i);applyAction(profile,{type:'sell',id:i.id});
    localStorage.setItem(LOCKER_KEY,JSON.stringify(profile));
    picker.act(id,'scout');
    expect(savedAbilities('scout')[0]).toBe(id);
  }
  expect(picker.render('scout',true)).not.toContain('Locked · Recover');
});

test('sentry pulses visible enemies, respects cover, and marks two distinct targets at +5',()=>{
  const m=deploy('sentry','tracker'),[one,two,hidden]=m.teams[1];
  for(const foe of [one,two,hidden])m.spawn(foe,'hq');
  one.pos.set(0,90,-8);two.pos.set(-8,90,0);hidden.pos.set(4,90,0);
  const wall=m.col.addBox(2,0,.2,1,0,89,96,MAT_STONE);
  onTestFinished(()=>m.col.remove(wall));
  expect(activatePower(m,'sentry')).toBe(true);
  m.time+=.4;updatePowers(m,.04);
  expect(one.hp).toBeLessThan(100);expect(two.hp).toBeLessThan(100);expect(hidden.hp).toBe(100);
  expect(m.marks.map(k=>k.soldier)).toEqual([one,two]);
  const hp=one.hp;
  updatePowers(m,.04);expect(one.hp).toBe(hp);
  m.time=m.powers.sentry!.until;updatePowers(m,.1);
  expect(one.hp).toBe(hp);
});

test('the banner and supplies follow the squad, pay once per ally and stop moving on respawn',()=>{
  const m=deploy('rally','cache'),p=m.player,mate=m.squad[1];
  mate.pos.copy(p.pos);mate.stamina=.1;mate.winded=true;mate.suppress=.9;mate.taggedFor=3;
  mate.bandages=0;mate.slots[0].reserve=0;
  activatePower(m,'cache');activatePower(m,'rally');
  updatePowers(m,2);
  expect(mate.suppress).toBe(0);expect(mate.taggedFor).toBe(0);
  expect(mate.stamina).toBeGreaterThan(.5);expect(mate.winded).toBe(false);
  expect(mate.bandages).toBe(1);expect(mate.slots[0].reserve).toBeGreaterThan(0);
  mate.slots[0].reserve=0;
  p.pos.x=mate.pos.x=31;m.time++;updatePowers(m,.1);
  expect(m.powers.cache!.pos.x).toBe(31);expect(m.powers.rally!.pos.x).toBe(31);
  expect(mate.slots[0].reserve).toBe(0);
  p.spawnCount++;p.pos.x=60;m.time++;updatePowers(m,.1);
  expect(m.powers.cache!.pos.x).toBe(31);expect(m.powers.rally!.pos.x).toBe(31);
});

test('barricade shares a bounded shield within the field, then stops healing after it breaks',()=>{
  const m=deploy('bulwark','rally'),[p,mate,other]=m.squad;
  mate.pos.copy(p.pos);other.pos.copy(p.pos);other.pos.x=11;
  activatePower(m,'bulwark');
  const wall=m.powers.bulwark!;
  expect(wall.shield).toBeGreaterThanOrEqual(90);
  const start=wall.shield;
  m.damage(mate,30,null);m.damage(other,30,null);
  expect(mate.hp).toBe(85);expect(other.hp).toBe(70);expect(wall.shield).toBe(start-15);
  updatePowers(m,.5);expect(mate.hp).toBe(86.5);
  m.damage(p,400,null);
  expect(wall.shield).toBe(0);
  updatePowers(m,.5);expect(mate.hp).toBe(86.5);
});

test('static interrupts a first wave and late arrivals only until the same expiry',()=>{
  const m=deploy('jammer','rally'),[foe,late]=m.teams[1];
  expect(activatePower(m,'jammer',true)).toBe(false);
  m.spawn(foe,'hq');m.spawn(late,'hq');
  foe.pos.copy(m.player.pos);foe.burstLeft=2;
  expect(activatePower(m,'jammer')).toBe(true);
  expect(foe.burstLeft).toBe(0);
  expect(foe.taggedFor).toBeGreaterThan(0);
  const end=m.powers.jammer!.until;
  expect(foe.ai!.reactT).toBe(end);
  m.time++;late.pos.copy(foe.pos);updatePowers(m,.1);
  expect(late.cooldown).toBeCloseTo(end-m.time);
  expect(late.taggedFor).toBeCloseTo(end-m.time);
  expect(late.ai!.reactT).toBe(end);
});

test('Hearth recall returns a living player and one downed squadmate without an extra spawn or automatic cast',()=>{
  const m=deploy('recall','rally'),p=m.player,mate=m.squad[1],life=p.spawnCount;
  mate.pos.copy(p.pos);mate.state='down';mate.hp=0;p.hp=60;
  expect(activatePower(m,'recall',true)).toBe(false);
  expect(activatePower(m,'recall')).toBe(true);
  const home=m.spawnPoints(p.team)[0];
  expect(Math.hypot(p.pos.x-home.x,p.pos.z-home.z)).toBeLessThan(12);
  expect(mate.pos.distanceTo(p.pos)).toBeLessThan(20);
  expect(mate.state).toBe('alive');expect(p.revives).toBe(1);
  expect(p.spawnCount).toBe(life);expect(p.hp).toBe(80);
  p.stamina=0;updatePowers(m,.1);expect(p.stamina).toBe(1);
});

test('Trailseeker updates actual beast locations and refuses to carry cargo through recall',()=>{
  const m=deploy('tracker','recall',5,true);
  const beast=m.frontier!.wild.beasts[0];
  m.player.pos.copy(beast.pos);
  expect(activatePower(m,'tracker')).toBe(true);
  expect(m.powers.tracker!.targets!.some(t=>t.entity===beast)).toBe(true);
  beast.pos.z+=12;m.player.pos.x+=7;m.time+=2.1;updatePowers(m,.1);
  expect(m.powers.tracker!.pos.equals(m.player.pos)).toBe(true);
  expect(m.marks.some(mark=>mark.z===beast.pos.z)).toBe(true);
  vi.spyOn(m.frontier!,'load').mockReturnValue(7);
  expect(activatePower(m,'recall')).toBe(false);
  expect(powerState(m,'recall').charges).toBe(2);
});

test('Windline pulls through the foot solver, reaches the anchor, then releases without a second cast',()=>{
  const m=deploy('grapple','tracker'),p=m.player;
  const floor=m.col.addBox(0,0,30,30,0,89,90,MAT_STONE);
  onTestFinished(()=>m.col.remove(floor));
  p.yaw=0;p.pitch=0;p.stamina=.2;
  const input={active:true,mouseDX:0,mouseDY:0,moveX:0,moveY:0,buttons:[],btnPressed:[],hit:()=>false,down:()=>false};
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
  expect(activatePower(m,'grapple',true)).toBe(false);
  expect(activatePower(m,'grapple')).toBe(true);
  const shield=m.loot!.shield;
  for(let i=0;i<64;i++){pc.update(1/60);m.time+=1/60;}
  expect(p.pos.z).toBeLessThan(-14);expect(p.pos.z).toBeGreaterThan(-17);
  expect(m.powers.grapple!.anchor).toBeUndefined();
  expect(p.stamina).toBe(1);expect(m.loot!.shield).toBe(shield+12);
  expect(activatePower(m,'grapple')).toBe(false);
});

test('blocked Windline and normalized gadgets preserve all charges and forbid recall',()=>{
  const m=deploy('grapple','recall',5,false,true),p=m.player;
  p.yaw=p.pitch=0;
  const wall=m.col.addBox(0,-1.5,3,.1,0,89,96,MAT_STONE);
  onTestFinished(()=>m.col.remove(wall));
  expect(activatePower(m,'grapple')).toBe(false);
  expect(activatePower(m,'recall')).toBe(false);
  expect(powerState(m,'grapple').charges).toBe(1);
  expect(powerState(m,'recall').charges).toBe(1);
});
