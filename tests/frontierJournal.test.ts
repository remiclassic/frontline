import {it,expect} from 'vitest';
import {Hearth,firstCamp,validHearth} from '../src/core/Hearth';
import {blankBook,validBook} from '../src/living/FieldBook';
import {bankBehaviour,pagesFor} from '../src/living/FrontierNotes';
import {beat,riverWeight} from '../src/living/Angling';
import {riverSpecies} from '../src/world/RiverSpecies';
import {frontierFeature} from '../src/living/FrontierFlags';
it('reserves each river reach in the catch write and rejects a stale tab',()=>{
 let raw:string|null=null;
 const store={getItem:()=>raw,setItem:(_:string,x:string)=>{raw=x;}};
 const a=new Hearth(store),b=new Hearth(store),fish={species:riverSpecies[3],cm:61};
 expect(a.catchFish('bank',fish,beat(-52))).toBe(true);
 expect(b.catchFish('bank',fish,beat(-52))).toBe(false);
 const after=new Hearth(store);
 expect(after.catchFish('bank',fish,beat(-49))).toBe(false);
 expect(after.catchFish('bank',fish,beat(68))).toBe(true);
 expect(after.data.fishRecords?.Rosefin?.count).toBe(2);
 expect(after.data.catches).toBe(2);
 expect(validHearth({...firstCamp(),riverRest:[1]})).toBe(false);
});
it('keeps habitat weights tied to weather, geography and hour',()=>{
 expect(riverWeight(riverSpecies[3],6,false,-52)).toBeGreaterThan(riverWeight(riverSpecies[3],9,false,-52));
 expect(riverWeight(riverSpecies[5],9,true,-110)).toBeGreaterThan(riverWeight(riverSpecies[5],9,true,21));
 expect(riverWeight(riverSpecies[4],22,false,0)).toBeGreaterThan(riverWeight(riverSpecies[4],14,false,0));
});
it('prioritises threats and shelter, then water and forage',()=>{
 expect(bankBehaviour(.4,8,true,true,9,false,.6)).toBe('flee');
 expect(bankBehaviour(0,6,false,false,9,false,.2)).toBe('flee');
 expect(bankBehaviour(0,6,false,true,9,false,.6)).toBe('feed');
 expect(bankBehaviour(0,6,false,false,22,false,.6)).toBe('rest');
 expect(bankBehaviour(0,6,false,false,9,true,.6)).toBe('rest');
 expect(bankBehaviour(0,6,false,false,9,false,.6)).toBe('drink');
 expect(bankBehaviour(0,6,false,false,9,false,.8)).toBe('forage');
});
it('shows only observed journal entries on old and new saves',()=>{
 const book=blankBook(),d=firstCamp();
 expect(validBook(book)).toBe(true);
 expect(pagesFor(book,d,'shore',{})).not.toContain('Copper kite');
 book.observations=3;expect(pagesFor(book,d,'shore',{})).toContain('Copper kite');
 expect(pagesFor(book,d,'ways',{})).not.toContain('Quartz grotto');
 book.observations=256;expect(validBook(book)).toBe(false);
});
it('keeps the frontier off public and account routes',()=>{
 for(const q of ['','?living&region','?living&region&frontier&gateQA','?living&region&accountQA=1&frontier'])
   expect(frontierFeature('mount',q)).toBe(false);
 expect(frontierFeature('angling','?living&region&frontier')).toBe(true);
});
