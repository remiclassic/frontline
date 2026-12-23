import {expect,test} from 'vitest';
import {district,districts,trails,policy} from '../src/living/Trails';
import {blankBook,validBook} from '../src/living/FieldBook';
import {newHunter,validHunter} from '../src/core/Hunts';
import {collect,debit} from '../src/core/Economy';
import {mix} from '../src/living/FieldNotes';
import {regionMap} from '../src/living/RegionMap';

test('the five roads have twenty unique sites in bounds and no public encounter',()=>{
 expect(trails).toHaveLength(20);
 expect(new Set(trails.map(t=>t[3])).size).toBe(20);
 expect(new Set(trails.map((_,i)=>district(i))).size).toBe(districts.length);
 for(const [x,z,k,,,_] of trails){
   expect(Math.max(Math.abs(x),Math.abs(z))).toBeLessThan(145);
   expect(policy(x,z)).not.toBe('social');
   if(k==='watch')expect(policy(x,z)).toBe('training');
 }
 expect(policy(0,27)).toBe('social');
 expect(regionMap(0,0,[])).not.toContain('Roll of the missing');
});
test('field journal rejects invalid repairs and duplicate sites while retaining V2',()=>{
 expect(validBook(blankBook())).toBe(true);
 for(const b of [{tow:4},{sites:[-1]},{sites:[20]},{sites:[2,2]},{tow:.5}])
   expect(validBook({...blankBook(),...b})).toBe(false);
});
test('southern walk funds a meal and the two mechanical costs without a second harvest',()=>{
 const h=collect(newHunter(),'herb','trail-0')!.next;
 const meal=mix(h,1,0,false)!;
 expect(meal.fieldBook?.recipes).toEqual([6]);
 const cart=collect(meal,'scrap','trail-2')!.next;
 expect(collect(cart,'scrap','trail-2')).toBeNull();
 expect(debit(cart,{'Scrap metal':2,Gears:1})).toBe(true);
 expect(debit(cart,{'Mechanical components':1})).toBe(true);
 cart.fieldBook!.tow=3;cart.fieldBook!.sites=[0,1,2,3,4];
 expect(validHunter(cart)).toBeTruthy();
});
