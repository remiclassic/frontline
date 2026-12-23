import { expect, test } from 'vitest';
import { CLASS_IDS } from '../src/config';
import { Career, DEFAULT_LOOK } from '../src/core/Career';
import { Hearth } from '../src/core/Hearth';
import { newHunter, hunterLook } from '../src/core/Hunts';
import type { QuayRoute, BankEvent } from '../src/core/Quay';
import { fullSet } from '../src/core/Regalia';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { characterKit, CLASS_CHARACTER } from '../src/render/creatures/Species';
import { furniture } from '../src/warcamp/housing/FurnitureCatalog';
import { capacity, firstHome, piece, plan, support, validHome } from '../src/warcamp/housing/HomePlan';
import { HomeStore, placePilotLamp } from '../src/warcamp/housing/HomeStore';

function memory(){
  const data=new Map<string,string>();
  return {
    get length(){return data.size},
    key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>{data.set(k,v)},
    removeItem:(k:string)=>{data.delete(k)},
  };
}
function arrive(route:QuayRoute){
  const db=memory(),h=new Hearth(db),career=new Career(db);
  const store=new HomeStore(h,career.data,db);
  const captain={cls:'leader',look:DEFAULT_LOOK} as const;
  h.advanceQuay({type:'intro',...captain});
  h.advanceQuay({type:'race',time:22});
  h.advanceQuay({type:'choose',route});
  for(const type of ['rescued','ending','sign'] as const)h.advanceQuay({type});
  const steps:BankEvent[]=[
    {type:'depart',...captain},{type:'midway'},{type:'land'},{type:'passage'},
    {type:'speak',worker:'porter'},{type:'speak',worker:'baker'},{type:'letters'},{type:'post'},
  ];
  for(const e of steps)expect(h.advanceBank(e)).toBe(true);
  return {db,h,career,store,place:()=>placePilotLamp(h,career.data,db)};
}
test.each([
  ['alongside','tidekeeper','dawnfire'],
  ['beacon','dawnfire','tidekeeper'],
] as const)('%s grants the matching cape and one lamp, including through save transfer',(route,earned,other)=>{
  const {db,h,career,store,place}=arrive(route);
  const lamp=furniture('pilotlamp');
  expect(store.acquire(lamp)).toContain('The Unlit Bank');
  expect(place()).toContain('The Unlit Bank');
  expect(career.setLook('cape',earned)).toBe(false);
  expect(h.advanceBank({type:'sign'})).toBe(true);
  expect(h.advanceBank({type:'sign'})).toBe(false);
  expect(career.setLook('cape',earned)).toBe(true);
  expect(career.setLook('cape',other)).toBe(false);
  expect(career.setLook('scarf','wake')).toBe(true);
  const coins=h.data.crowns,before=structuredClone(store.home.rooms[201]);
  expect(store.stock().pilotlamp).toBe(1);
  expect(store.acquire(lamp)).toBe('Already collected.');
  expect(store.acquire(lamp,true)).toBe('No recipe available.');
  expect(place()).toContain('Lamp lit');
  expect(place()).toContain('already');
  expect(store.home.rooms[201].items.slice(0,-1)).toEqual(before.items);
  const items=store.home.rooms[201].items;
  expect(items.at(-1)).toMatchObject({id:'pilotlamp',on:true});
  expect(support(items,items.at(-1)!)).toBeTruthy();
  expect(store.stock().pilotlamp).toBe(0);
  expect(h.data.crowns).toBe(coins);
  const moved=memory();
  expect(importSaves(exportSaves(db),moved).ok).toBe(true);
  const backup=new Career(moved),imported=new Hearth(moved);
  expect(backup.data.look).toMatchObject({cape:earned,scarf:'wake'});
  expect(backup.unlocked('cape',other)).toBe(false);
  const reopened=new HomeStore(imported,backup.data,moved);
  expect(reopened.home.owned.pilotlamp).toBe(1);
  expect(reopened.stock().pilotlamp).toBe(0);
  expect(reopened.arrange(plan(201),before)).toBe('');
  expect(reopened.stock().pilotlamp).toBe(1);
});
test('a full apartment keeps its arrangement and the lamp stays in storage',()=>{
  const {h,store,place}=arrive('beacon');
  const home=firstHome(),r=plan(201),room=home.rooms[201];
  room.items=Array.from({length:capacity(201,0)},(_,i)=>
    piece('lamp',r.x+(i%2?2.5:-2.5),-5.95+Math.floor(i/2)*.76));
  home.owned.lamp=room.items.length;
  expect(validHome(home)).toBe(true);
  expect(h.change(d=>{d.housing=home;return true})).toBe(true);
  expect(h.advanceBank({type:'sign'})).toBe(true);
  expect(place()).toContain('full');
  expect(store.home.rooms[201]).toEqual(room);
  expect(store.stock().pilotlamp).toBe(1);
  expect(store.arrange(r,{...room,items:[]})).toBe('');
  expect(place()).toContain('Clear a tabletop');
  expect(store.stock().pilotlamp).toBe(1);
});
test('both capes have distinct embroidered yokes on every main and preserve the Wake scarf',()=>{
  for(const cls of CLASS_IDS)for(const detail of [0,1] as const){
    const yoke=(cape:string)=>{
      const look=hunterLook({...DEFAULT_LOOK,cape,scarf:'wake'},newHunter(),fullSet('dawn'),cls);
      expect(look).toMatchObject({cape,scarf:'wake'});
      return characterKit(CLASS_CHARACTER[cls]!,detail,'nwc',false,look).cape[0];
    };
    const a=yoke('dawnfire'),b=yoke('tidekeeper');
    expect(a.attributes.position.count).not.toBe(b.attributes.position.count);
    for(const g of [a,b])for(const k of ['position','normal','color'])expect(g.attributes[k].array.every(Number.isFinite)).toBe(true);
  }
});
