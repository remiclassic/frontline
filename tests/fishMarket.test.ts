import {expect,test} from 'vitest';
import {Hearth,validHearth} from '../src/core/Hearth';
import {riverSpecies} from '../src/world/RiverSpecies';
import {fishPrice,sellFish,fishMarket} from '../src/core/FishMarket';

function memory(){
  const data=new Map<string,string>();
  return {getItem:(key:string)=>data.get(key)??null,setItem:(key:string,v:string)=>data.set(key,v)};
}

test('length bands and rarity increase offers',()=>{
  for(const fish of riverSpecies)expect(fishPrice(fish,fish.max)).toBeGreaterThan(fishPrice(fish,fish.min));
  const prices=riverSpecies.slice(1).map(s=>fishPrice(s,50));
  prices.slice(1).forEach((price,i)=>expect(price).toBeGreaterThan(prices[i]));
});

test('each trade consumes one fish and saves crowns and personal bests together',()=>{
  const store=memory(),camp=new Hearth(store),species=riverSpecies[3];
  for(const cm of [55,55,64])expect(camp.catchFish('bank',{species,cm})).toBe(true);
  const initial=camp.data.crowns;
  expect(sellFish(camp,3,54)).toBe(0);
  expect(sellFish(camp,3,64)).toBe(11);
  expect(sellFish(camp,3,64)).toBe(0);
  expect(sellFish(camp,3,55)).toBe(10);
  const next=new Hearth(store);
  expect(next.data.crowns).toBe(initial+21);
  expect(next.data.fishRecords?.Rosefin).toEqual({count:3,best:64,stock:{55:1}});
  expect(next.data.catches).toBe(3);
  expect(sellFish(next,3,55)).toBe(10);
  expect(sellFish(camp,3,55)).toBe(0);
  expect(new Hearth(store).data.crowns).toBe(initial+31);
});

test('legacy journal entries grant no stock and new club catches can be sold',()=>{
  const camp=new Hearth(memory());
  camp.change(d=>{d.catches=4;d.fishRecords={Rosefin:{best:55,count:4}};return true});
  expect(sellFish(camp,3,55)).toBe(0);
  expect(fishMarket(camp.data)).not.toContain('data-camp="sellfish');
  expect(camp.build('workshop')).toBe(true);
  expect(camp.catchFish('club',{species:riverSpecies[3],cm:49})).toBe(true);
  expect(sellFish(camp,3,49)).toBe(9);
  expect(camp.data.fishRecords?.Rosefin?.best).toBe(55);
  expect(validHearth({...camp.data,fishRecords:{Rosefin:{count:1,best:55,stock:{55:2}}}})).toBe(false);
});
