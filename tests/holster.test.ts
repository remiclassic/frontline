import {afterEach, expect, it} from 'vitest';
import {PerspectiveCamera} from 'three/webgpu';
import {RemoteActors} from '../src/core/ActorSnapshot';
import type {Input} from '../src/core/Input';
import {Settings} from '../src/core/Settings';
import {Preview} from '../src/dev/ViewmodelPreview';
import {PlayerController} from '../src/player/PlayerController';
import type {Match} from '../src/sim/Match';
import {match, seed, world} from './harness';

let battle:Match|undefined;
afterEach(()=>{battle?.disposeBattleObjects();battle=undefined;});

function play(){
  seed(548);
  const m=battle=match(world('valley'),{teamSize:6});
  m.deployPlayer('hq');
  const s=m.player;
  s.cls='leader';
  s.kit='standard.rifle.silverclaw..sabre';
  s.equip();
  let key='';
  const input={active:true,padActive:false,buttons:[false,false,false],btnPressed:[false,false,false],
    mouseDX:0,mouseDY:0,moveX:0,moveY:0,wheel:0,keys:new Set<string>(),
    hit:(code:string)=>code===key,down:(code:string)=>input.keys.has(code)};
  const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
  function step(code=''){
    key=code;
    pc.update(1/60);
    input.wheel=0;
    input.btnPressed.fill(false);
  }
  function settle(){for(let i=0;i<26;i++)step();}
  return {s,m,input,pc,step,settle};
}

it('walks with all slots intact and cancels aim, reload and burst state',()=>{
  const {s,m,pc,input,step,settle}=play();
  const before=s.slots.slice(),ammo=s.slot.ammo;
  pc.ads=1;pc.scoped=true;s.aimWeight=1;
  s.reloadT=1;s.burstLeft=2;
  let events=0;
  m.ev.on('switch',()=>events++);
  step('Quote');
  expect(s.holstered).toBe(true);
  expect(s.slots).toEqual(before);
  expect(s.slot).toBe(before[0]);
  expect([pc.ads,s.aimWeight,s.reloadT,s.burstLeft]).toEqual([0,0,0,0]);
  expect(pc.scoped).toBe(false);
  const start=s.pos.clone();
  input.keys.add('KeyW');
  settle();
  expect(s.pos.distanceTo(start)).toBeGreaterThan(.1);
  expect(s.holstered).toBe(true);
  m.fireGun(s,0,0,0,0,0,1);
  expect(s.slot.ammo).toBe(ammo);
  s.slot.ammo--;
  step('KeyR');
  expect(s.reloadT).toBe(0);
  step('Quote');
  expect(s.holstered).toBe(false);
  expect(events).toBe(2);
  expect(pc.switchT).toBeCloseTo(.32*s.handling.swap);
});

it('draws the same or a different item via slot, pad, wheel and aim, then resets on reissue',()=>{
  const {s,step,input,settle}=play();
  for(const n of [1,2,5,3,4,1]){
    step('Quote');
    expect(s.holstered).toBe(true);
    step('Digit'+n);
    expect(s.holstered).toBe(false);
    expect(s.cur).toBe(n-1);
  }
  step('Digit2');
  input.padActive=true;
  step('Quote');step('Digit2');
  expect(s.slot.def.id).toBe('silverclaw');
  step('Digit2');
  expect(s.slot.def.id).toBe('sabre');
  step('Quote');settle();
  input.wheel=1;
  step();
  expect([s.holstered,s.cur]).toEqual([false,0]);
  step('Quote');
  input.btnPressed[2]=true;
  step();
  expect(s.holstered).toBe(false);
  step('Quote');
  s.equip();
  expect(s.holstered).toBe(false);
});

it('consumes the full draw press so holding fire cannot also activate the item',()=>{
  const {s,m,step,input,settle}=play();
  let attacks=0;
  m.ev.on('playerFire',()=>attacks++);
  for(const n of [1,2,5]){
    step('Digit'+n);
    step('Quote');settle();
    input.btnPressed[0]=input.buttons[0]=true;
    step();settle();
    expect(s.holstered).toBe(false);
    expect(attacks).toBe(0);
    input.buttons[0]=false;step();
  }
  input.btnPressed[0]=true;step();
  expect(attacks).toBe(1);
});

it('lowers the first-person model, stays empty through a camera change and draws the chosen model',()=>{
  const d=new Preview(), {player:p,model:vm,pc}=d;
  try{
    d.select('fox','rifle','idle');
    const frame=()=>vm.update(1/60,pc,d.match);
    frame();
    p.holstered=true;pc.switchT=.32;
    frame();expect(vm.root.visible).toBe(true);
    for(let i=0;i<20;i++)frame();
    expect(vm.root.visible).toBe(false);
    p.showBody=true;frame();p.showBody=false;frame();
    expect(vm.root.visible).toBe(false);
    p.cur=1;p.holstered=false;pc.switchT=.32;frame();
    expect(vm.root.visible).toBe(true);
    expect(vm.cur).toBe(p.slot.def.id);
  }finally{vm.dispose();}
});

it('records the empty state separately from the last selected slot',()=>{
  const {s}=play();
  const remote=new RemoteActors([s],[]);
  s.cur=1;s.holstered=true;
  expect(remote.push(RemoteActors.capture(1,[s],[]))).toBe(true);
  s.holstered=false;
  expect(remote.push(RemoteActors.capture(1.1,[s],[]))).toBe(true);
  remote.sample(1);
  expect(remote.people[0].holstered).toBe(true);
  expect(remote.people[0].cur).toBe(1);
  remote.sample(1.1);
  expect(remote.people[0].holstered).toBe(false);
});
