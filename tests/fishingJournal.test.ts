import {expect, test} from 'vitest';
import {Hearth,validHearth} from '../src/core/Hearth';
import {riverSpecies} from '../src/world/RiverSpecies';

test('bank and club share species records while old catches remain unattributed',()=>{
  const data=new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)};
  const h=new Hearth(store);
  h.change(d=>{d.catches=8;return true});
  const species=riverSpecies[0];
  expect(h.catchFish('club',{species,cm:34})).toBe(false);
  expect(h.data.fishRecords).toBeUndefined();
  expect(h.catchFish('bank',{species,cm:23})).toBe(true);
  expect(h.build('workshop')).toBe(true);
  expect(h.catchFish('club',{species,cm:32})).toBe(true);
  expect(h.catchFish('bank',{species,cm:19})).toBe(true);
  expect(h.catchFish('bank',{species:riverSpecies[5],cm:142})).toBe(true);
  const saved=new Hearth(store).data;
  expect(saved.catches).toBe(12);
  expect(saved.fishRecords).toMatchObject({'Silver chub':{count:3,best:32},'Crown sturgeon':{count:1,best:142}});
  expect(validHearth({...saved,catches:3})).toBe(false);
  expect(validHearth({...saved,fishRecords:{'Silver chub':{count:1,best:99}}})).toBe(false);
});
