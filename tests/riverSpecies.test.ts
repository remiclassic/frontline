import {expect,test} from 'vitest';
import {rollFish,riverSpecies} from '../src/world/RiverSpecies';

test('every river species occupies its stated share of the catch table',()=>{
  const counts=new Map<string,number>();
  for(let ticket=0;ticket<100;ticket++){
    const {species}=rollFish(()=>ticket/100);
    counts.set(species.name,1+(counts.get(species.name)??0));
  }
  for(const s of riverSpecies)expect(counts.get(s.name)).toBe(s.weight);
});

test('minimum and maximum catch lengths include both endpoints',()=>{
  let ticket=0;
  for(const s of riverSpecies){
    for(const size of [0,.999999]){
      const draws=[(ticket+.5)/100,size];
      const catchInfo=rollFish(()=>draws.shift()!);
      expect(catchInfo.species).toBe(s);
      expect(catchInfo.cm).toBe(size?s.max:s.min);
    }
    ticket+=s.weight;
  }
});
