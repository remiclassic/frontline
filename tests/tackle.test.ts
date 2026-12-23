import {test,expect} from 'vitest';
import {Hearth} from '../src/core/Hearth';
import {prepareCast,chooseHook,selectTackle} from '../src/core/Tackle';
import {riverSpecies} from '../src/world/RiverSpecies';

test('equipment persists, rods are permanent, and casts consume bait down to a bare hook',()=>{
  const data=new Map<string,string>();
  const store={getItem:(key:string)=>data.get(key)??null,setItem:(key:string,v:string)=>data.set(key,v)};
  const h=new Hearth(store);
  expect(selectTackle(h,'rod',2)).toBe(false);
  expect(selectTackle(h,'pack',-1)).toBe(false);
  expect(selectTackle(h,'pack',1)).toBe(true);
  expect(h.data.crowns).toBe(3);
  expect(selectTackle(h,'bait',0)).toBe(true);
  expect(prepareCast(h)?.bait).toBe(0);
  expect(selectTackle(h,'bait',1)).toBe(true);
  const next=new Hearth(store);
  for(let i=0;i<5;i++)expect(prepareCast(next)?.bait).toBe(1);
  expect(prepareCast(next)?.bait).toBe(0);
  next.change(d=>{d.crowns=30;return true});
  expect(selectTackle(next,'rod',2)).toBe(true);
  expect(selectTackle(next,'rod',0)).toBe(true);
  expect(selectTackle(next,'rod',2)).toBe(true);
  expect(new Hearth(store).data.crowns).toBe(12);
});

test('upgrades increase odds of long or rare fish without adding fish to the school',()=>{
  function count(rod:number,bait:number,rare=false){
    const pool=[{species:riverSpecies[1],cm:28},{species:riverSpecies[rare?3:1],cm:53}];
    return Array.from({length:100},(_,i)=>chooseHook({rod,bait},pool,()=>i/100).fish).filter(f=>f===pool[1]).length;
  }
  expect(count(0,0)).toBe(50);
  expect(count(1,0)).toBeGreaterThan(50);
  expect(count(2,0)).toBeGreaterThan(count(1,0));
  expect(count(0,1,true)).toBeGreaterThan(50);
  expect(count(0,2,true)).toBeGreaterThan(count(0,1,true));
});
