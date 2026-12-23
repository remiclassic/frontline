import { expect, test, vi } from 'vitest';
import * as T from 'three/webgpu';
import { arsenal } from '../src/core/Arsenal';
import type { CareerData } from '../src/core/Career';
import { Hearth } from '../src/core/Hearth';
import { HUNTER_KEY, newHunter } from '../src/core/Hunts';
import type { Game } from '../src/Game';
import { generateItem } from '../src/loot/Catalog';
import { newProfile, readProfile, transact } from '../src/loot/Store';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import type { Walker } from '../src/warcamp/Walker';
import { furniture, furnitureMesh } from '../src/warcamp/housing/Furniture';
import { firstHome, piece, snap, validHome } from '../src/warcamp/housing/HomePlan';
import { HomeStore } from '../src/warcamp/housing/HomeStore';
import { HomeView } from '../src/warcamp/housing/HomeView';
import { ROOMS } from '../src/warcamp/housing/InnPlan';
import { rackDisplay, rackLabel } from '../src/warcamp/housing/WeaponRack';
import { world } from './harness';

function memory(){
  const data=new Map<string,string>();
  return {getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
}
const r=ROOMS[0];
const rack=()=>snap(r,[],piece('rack',r.x+2,r.z+5),true);

test('rack is a craftable wall furnishing compatible with existing homes and the starter room',()=>{
  const store=memory();
  const open=()=>new HomeStore(new Hearth(store),{} as CareerData,store);
  const h=newHunter();
  Object.assign(h.inventory,furniture('rack').cost);
  store.setItem(HUNTER_KEY,JSON.stringify(h));
  const home=open(),suite=structuredClone(home.home.rooms[r.id]);
  suite.items.push(rack());
  expect(home.arrange(r,suite)).toMatch(/spare/);
  expect(home.acquire(furniture('rack'),true)).toBe('');
  expect(home.arrange(r,suite)).toBe('');
  expect(open().stock().rack).toBe(0);
  expect(validHome(open().home)).toBe(true);
  expect(open().acquire(furniture('rack'))).toBe('');
  expect(open().stock().rack).toBe(1);
});

test('the rack displays equipped gear without copying ownership and fits all 98 silhouettes into one batch',()=>{
  const p=newProfile('home');
  expect(rackDisplay(p)).toBeUndefined();
  expect(rackLabel()).toContain('empty');
  const [primary,,mod]=p.items;
  p.equipped.primary=primary.id;
  p.mods[primary.id]=[mod.id];
  expect(rackDisplay(p)).toEqual({item:primary,mods:['optic']});
  expect(rackLabel(rackDisplay(p))).toContain(primary.name);
  const f=furniture('rack');
  for(const a of arsenal){
    const i=generateItem({baseId:a.id,seed:12,id:'chosen',source:'Gallery',level:50,rarity:6});
    i.upgrade=5;
    p.items=[i];
    p.equipped={[i.slot]:i.id};
    const selection=rackDisplay(p);
    expect(selection?.item).toBe(i);
    const mesh=furnitureMesh('rack',1,true,selection);
    const {geometry:g}=mesh, bounds=g.boundingBox!;
    expect(g.attributes.position.count/3).toBeLessThan(1800);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.max.y).toBeCloseTo(f.h);
    expect(bounds.max.x).toBeLessThanOrEqual(f.w/2+.00001);
    expect(bounds.max.z).toBeLessThanOrEqual(f.d/2+.00001);
    expect(g.attributes.normal.array.every(Number.isFinite)).toBe(true);
    g.dispose();mesh.material.dispose();
  }
});

test('closing the locker refreshes only the affected room without extra collisions or save changes',()=>{
  const store=memory();
  vi.stubGlobal('localStorage',store);
  const {terrain,col}=world('warcamp',CAMP_MAP,true), count=col.count;
  const scene=new T.Scene();
  const view=new HomeView({terrain,col,gr:{scene}} as unknown as Game,{} as Walker);
  try{
    const home=firstHome();
    home.rooms[r.id].items.push(rack());
    home.owned.rack=1;
    const saved=structuredClone(home);
    view.sync(home);
    const room=(id:number)=>scene.getObjectByName('Golden Fox · Furnishings '+id) as T.Mesh;
    const old=room(r.id),other=room(ROOMS[1].id),blockers=col.count;
    expect(old).toBeDefined();
    const item=readProfile(store).items[0];
    expect(transact({type:'equip',id:item.id},0,store).ok).toBe(true);
    view.refreshRack();
    view.sync(home);
    const next=room(r.id);
    expect(next).not.toBe(old);
    expect(next.geometry.attributes.position.count).toBeGreaterThan(old.geometry.attributes.position.count);
    expect(room(ROOMS[1].id)).toBe(other);
    expect(col.count).toBe(blockers);
    expect(home).toEqual(saved);
    expect(readProfile(store).items).toHaveLength(4);
  }finally{
    view.dispose();
    vi.unstubAllGlobals();
  }
  expect(col.count).toBe(count);
});
