import { PerspectiveCamera } from 'three/webgpu';
import { afterEach, expect, onTestFinished, test, vi } from 'vitest';
import { DEFAULT_BATTLE, MEDICAL, type ClassId } from '../src/config';
import { ABILITY_PREFIX } from '../src/core/AbilityLoadout';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { InfantryBar } from '../src/player/InfantryBar';
import { PlayerController } from '../src/player/PlayerController';
import { Match } from '../src/sim/Match';
import type { PowerId } from '../src/sim/Powers';
import { MAT_STONE } from '../src/world/Colliders';
import { cleanup, match, seed, world } from './harness';

afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});

function setup(cls:ClassId, powers?:PowerId[]) {
  seed(136);
  const w=world('valley'), m=match(w,{teamSize:8,events:false},{cls});
  onTestFinished(()=>cleanup(w,m));
  expect(m.deployPlayer('hq')).toBe(true);
  const p=m.player, mate=m.squad[1], foe=m.teams[1][0], bar=new InfantryBar();
  p.pos.set(0,90,0);
  p.yaw=0;
  if (powers) vi.stubGlobal('localStorage',{getItem:(k:string)=>k===ABILITY_PREFIX+cls?JSON.stringify(powers):null});
  const input={hit:()=>false,buttons:[false],btnPressed:[false]};
  const check=(dt=.25)=>{m.time+=dt;bar.handle(m,input,true);};
  return {m,p,mate,foe,bar,input,check};
}

test('only the slotted powers trigger, with no denial spam and no overlapping defenses',()=>{
  const {m,p,foe,bar,input,check}=setup('rifleman');
  const notices=vi.spyOn(m,'notice');
  check();
  p.hp=50;
  p.lastHurtT=m.time;
  bar.handle(m,input); // manual mode
  p.airborne=true;
  check();
  expect(m.powers).toEqual({});
  expect(m.signature).toBeUndefined();
  expect(notices).not.toHaveBeenCalled();
  p.airborne=false;
  m.spawn(foe,'hq');
  foe.pos.set(0,90,-5);
  check();
  expect(Object.keys(m.powers)).toEqual(['bramble']);
  check(.5);
  expect(notices).toHaveBeenCalledTimes(1);
  check(.5);
  expect(foe.taggedFor).toBe(4);
  p.lastHurtT=m.time;
  check(.25);
  check(.75);
  expect(m.signature).toBeUndefined();
  check(6);
  p.lastHurtT=m.time;
  check();
  expect(m.signature?.id).toBe('rifleman');
  expect(notices.mock.calls.every(([,good])=>good)).toBe(true);
});

test('Moss veil waits for a distant threat and a pause in attacks',()=>{
  const {m,p,foe,check,input}=setup('scout');
  m.spawn(foe,'hq');
  m.damage(p,8,foe);
  foe.pos.set(0,90,-10);
  check();
  foe.pos.z=-30;
  input.buttons[0]=true;
  check();
  input.buttons[0]=false;
  p.lastShotT=m.time;
  check();
  expect(m.powers.veil).toBeUndefined();
  check(.5);
  expect(m.powers.veil?.start).toBe(m.time);
});

test('Mending mist waits for a pause and respects walls and the injury threshold',()=>{
  const {m,mate,p,check}=setup('scout',['mending','spring']);
  mate.pos.set(3,90,0);
  mate.hp=80;
  check();
  mate.hp=60;
  p.speed=5;
  check();
  p.speed=0;
  const wall=m.col.addBox(1.5,0,.2,1,0,89,95,MAT_STONE);
  try {
    check();
    expect(m.powers).toEqual({});
  } finally { m.col.remove(wall); }
  check();
  expect(m.powers.mending?.pos).toEqual(p.pos);
});

test('Triage keeps one revive in reserve and ignores minor wounds',()=>{
  const {m,p,check}=setup('medic');
  p.hp=85;
  check();
  p.bleed=1;
  p.medSupply=MEDICAL.reviveCost;
  check();
  expect(m.signature).toBeUndefined();
  p.medSupply=MEDICAL.supply;
  check();
  expect(m.signature?.id).toBe('medic');
  expect([p.hp,p.bleed]).toEqual([100,0]);
});

test('Survey waits for a clear view and keeps Echo in reserve during its marks',()=>{
  const {m,p,foe,check}=setup('marksman');
  m.spawn(foe,'hq');
  foe.pos.set(0,90,-60);
  check();
  p.aimWeight=1;
  const wall=m.col.addBox(0,-3,2,.2,0,89,95,MAT_STONE);
  try {
    check();
    expect(m.signature).toBeUndefined();
  } finally {m.col.remove(wall);}
  check();
  expect(m.signature?.id).toBe('marksman');
  foe.pos.z=-30;
  check(1);
  expect(m.powers.echo).toBeUndefined();
  check(7);
  expect(m.powers.echo?.targets?.[0].entity).toBe(foe);
});

test('Rally, Trail rush and Resupply wait for relevant squad needs',()=>{
  const {m,p,mate,check}=setup('leader',['spring','veil']);
  mate.pos.copy(p.pos);
  check();
  expect(m.signature).toBeUndefined();
  mate.suppress=.6;
  check();
  expect(mate.suppress).toBe(0);
  p.cls='scout';
  p.stamina=.25;
  check(30);
  expect(p.stamina).toBe(.25);
  p.sprinting=true;
  check();
  expect(p.stamina).toBe(1);
  p.cls='support';
  mate.slots[0].reserve=0;
  check(30);
  expect(mate.slots[0].reserve).toBeGreaterThan(0);
});

test('Recovery saves the last bandage and Fortify can restore spent equipment',()=>{
  const {m,p,mate,check}=setup('crewman');
  mate.pos.copy(p.pos);
  mate.state='down';
  p.bandages=1;
  check();
  expect(m.signature).toBeUndefined();
  p.bandages=2;
  check();
  expect(mate.stabT).toBeGreaterThan(m.time);
  p.cls='engineer';
  p.equip();
  const bag=p.slots.find(s=>s.def.kind==='sandbag')!;
  bag.ammo--;
  check(30);
  expect(bag.ammo).toBe(bag.def.mag);
});

test('hunt signatures react to windups and frost without spending on a dormant beast',()=>{
  const w=world('valley');
  const m=new Match(w.terrain,w.col,w.nav,{
    playerTeam:0,playerClass:'leader',training:false,battle:{...DEFAULT_BATTLE,teamSize:8},hunt:'thornback'
  },w.builder.vehicleSpawns,w.builder.dyn);
  onTestFinished(()=>cleanup(w,m));
  m.deployPlayer('hq');
  const bar=new InfantryBar(), b=m.hunt!;
  const check=()=>bar.handle(m,{hit:()=>false},true);
  m.signatureGear.leader='thornback';
  check();
  expect(m.signature).toBeUndefined();
  expect(m.powers).toEqual({});
  b.state='windup';
  b.attack='charge';
  const aim=Math.atan2(b.pos.x-m.player.pos.x,b.pos.z-m.player.pos.z);
  b.yaw=aim+Math.PI;
  m.time=.5;
  check();
  expect(m.signature).toBeUndefined();
  b.yaw=aim;
  m.time=1.5;
  check();
  expect(m.signature?.id).toBe('thornback');
  m.signatureGear.leader='stonemaw';
  m.time=40;
  check();
  expect(m.signature?.id).toBe('stonemaw');
  m.signatureGear.leader='frostfang';
  m.player.taggedFor=2;
  m.time=80;
  check();
  expect(m.signature?.id).toBe('frostfang');
  expect(m.player.taggedFor).toBe(0);
});

test.each([[true,true,1.25],[false,true,1.25],[true,false,1],[false,false,1]])(
  'Spring step boosts the first jump only with touch %s and auto %s', (touchMode,auto,lift)=>{
    const {m,p}=setup('scout');
    const floor=m.col.addBox(0,0,10,10,0,89.9,90,MAT_STONE);
    onTestFinished(()=>m.col.remove(floor));
    const settings=new Settings();
    settings.data.touchAutoAbilities=auto;
    const input={active:true,touchMode,mouseDX:0,mouseDY:0,moveX:0,moveY:0,buttons:[],btnPressed:[],
      hit:(code:string)=>code==='Space',down:()=>false};
    const pc=new PlayerController(m,input as unknown as Input,settings,new PerspectiveCamera());
    pc.update(1/60);
    expect(p.airborne).toBe(true);
    expect(pc.velY).toBeCloseTo(5.5*lift-17/60);
    expect(!!m.powers.spring).toBe(auto);
  }
);
