import {expect,test} from 'vitest';
import {loadHunter,newHunter,saveHunter,validHunter} from '../src/core/Hunts';
import {blankBook,dishes,foods,keepsakes,validBook} from '../src/living/FieldBook';
import {mix} from '../src/living/FieldNotes';
import {carving} from '../src/living/Ornaments';

test('legacy inventory, atomic cooking and stale save rejection',()=>{
 let data:string|null=null;
 const store={getItem:()=>data,setItem:(_:string,value:string)=>{data=value;}};
 const h=newHunter();
 expect(validHunter(h)).toBeTruthy();
 expect(h.fieldBook).toBeUndefined();
 h.inventory.Mushrooms=2;h.inventory.Roots=1;
 expect(saveHunter(h,newHunter(),store)).toBeTruthy();
 const meal=mix(h,2,0,false,100)!;
 expect(meal.fieldBook).toEqual({found:[19],display:{},recipes:[0],meal:0,until:180100});
 expect(saveHunter(meal,h,store)).toBeTruthy();
 expect(saveHunter(mix(h,0,5,true)!,h,store)).toBeFalsy();
 expect(loadHunter(store).inventory.Mushrooms).toBe(1);
 expect(mix(meal,0,5,true)).toBeUndefined();
 expect(mix(h,0,5,false)).toBeUndefined();
 expect(mix(h,0,0,true)).toBeUndefined();
 expect(h.inventory.Mushrooms).toBe(2);
});
test('recipes accept either order and repeat without duplicate finds',()=>{
 const h=newHunter();
 for(const key of foods.slice(0,5))h.inventory[key]=4;
 dishes.forEach(([a,b],i)=>{
   const next=mix(mix(h,b,a,true)!,a,b,true)!;
   expect(validHunter(next)).toBeTruthy();
   expect(next.fieldBook?.recipes).toEqual([i]);
   expect(next.fieldBook?.found).toEqual([19]);
 });
});
test('all thirty finds have named finite meshes and require discovery before mounting',()=>{
 expect(new Set(keepsakes.map(k=>k[0])).size).toBe(30);
 keepsakes.forEach((_,i)=>{
   const mesh=carving(i),vertices=mesh.getAttribute('position');
   expect(vertices.count).toBeGreaterThan(12);
   expect(vertices.array.every(Number.isFinite)).toBe(true);
   expect(validBook({...blankBook(),display:{belt:i}})).toBe(false);
   expect(validBook({...blankBook(),found:[i],display:{belt:i}})).toBe(true);
 });
 expect(validBook({...blankBook(),found:[30]})).toBe(false);
});
