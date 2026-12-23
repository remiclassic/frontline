import {test,expect} from 'vitest';
import {PerspectiveCamera} from 'three/webgpu';
import {world,match,cleanup} from './harness';
import {CLASS_IDS,CLASSES,WEAPONS} from '../src/config';
import {classKits,savedKit,saveKit,kitFor} from '../src/core/Kits';
import {Settings} from '../src/core/Settings';
import {PlayerController} from '../src/player/PlayerController';
import type {Input} from '../src/core/Input';
import {Soldier} from '../src/sim/Soldier';

const storage=()=>{
  const data=new Map<string,string>();
  return {data,getItem:(key:string)=>data.get(key)??null,setItem:(key:string,v:string)=>data.set(key,v)};
};

test('each class retains its core tools, stores an independent preset and ignores broken saves',()=>{
  const store=storage();
  for(const cls of CLASS_IDS){
    expect(savedKit(cls,store).id).toBe('standard');
    const ai=new Soldier(1,'Kit tester',0,cls);
    for(const k of classKits(cls)){
      expect(saveKit(cls,k.id,store)).toBe(true);
      ai.kit=savedKit(cls,store).id;
      ai.equip();
      expect(ai.slots.map(s=>s.def.id)).toEqual(k.slots);
      expect(k.slots.slice(2)).toEqual(CLASSES[cls].slots.slice(2));
      for(const id of k.slots)expect(WEAPONS[id]).toBeDefined();
    }
  }
  for(const cls of CLASS_IDS)expect(savedKit(cls,store).id).toBe(classKits(cls)[2].id);
  expect(saveKit('medic','pilot',store)).toBe(false);
  expect(saveKit('medic','aid',{...store,setItem:()=>{throw Error('quota');}})).toBe(false);
  expect(savedKit('medic',store).id).toBe('evac');
  for(const bad of ['{','"pilot"','null','[]','"constructor"']){
    store.data.set('frontline.kit.v1.medic',bad);
    expect(savedKit('medic',store).id).toBe('standard');
  }
});

test('equipment survives boarding and respawn, sharing and restocking obey kit limits',()=>{
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,vehicles:true}),p=m.player;
  const mate=m.teams[0].find(s=>s!==p)!;
  p.kit='aid';
  m.spawn(p,'hq');m.spawn(mate,'hq');mate.pos.copy(p.pos);mate.bandages--;
  const cap=kitFor(p.cls,'aid').dressings;
  expect(p.bandages).toBe(cap);expect(p.smokes).toBe(1);
  expect(m.transfer(p,'bandage','share')).toContain('Shared');
  expect(p.bandages).toBe(cap-1);
  expect(m.transfer(mate,'smoke','share')).toContain('No nearby');
  expect(m.transfer(p,'smoke','drop')).toBe('Dropped');
  expect(m.transfer(p,'smoke','take')).toBe('Collected');
  m.resupply(p);expect(p.smokes).toBe(1);expect(p.bandages).toBe(cap);
  expect(m.enterVehicle(p,m.vehicles.find(v=>v.team===0&&!v.convoy)!)).toBe(true);
  m.exitVehicle(p);expect(p.kit).toBe('aid');
  m.spawn(p,'hq');expect(p.bandages).toBe(cap);
  p.cls='engineer';p.kit='technician';m.spawn(p,'hq');p.preferredSlot=3;
  p.cls='medic';m.spawn(p,'hq');
  expect(p.kit).toBe('standard');expect(p.preferredSlot).toBe(0);
  cleanup(w,m);
});

test('boarding and redeployment clear stale ladder, posture and build state',()=>{
  const w=world('valley',undefined,true),m=match(w,{teamSize:6,vehicles:true}),p=m.player;
  const pc=new PlayerController(m,{} as Input,new Settings(),new PerspectiveCamera());
  m.spawn(p,'hq');
  const latch=()=>{
    pc.ladder={x:0,z:0,yaw:0,y0:0,y1:5};
    pc.aimOn=pc.sprintOn=pc.scoped=pc.build.open=pc.proneToggle=pc.freeLook=p.climbing=true;
  };
  latch();
  expect(m.enterVehicle(p,m.vehicles.find(v=>v.team===0&&!v.convoy)!)).toBe(true);
  expect(pc.ladder).toBeNull();
  expect([pc.aimOn,pc.sprintOn,pc.scoped,pc.build.open,pc.proneToggle,pc.freeLook,p.climbing].some(Boolean)).toBe(false);
  m.exitVehicle(p);latch();m.spawn(p,'hq');
  expect(pc.ladder).toBeNull();expect(pc.build.open).toBe(false);expect(pc.sprintOn).toBe(false);
  cleanup(w,m);
});
