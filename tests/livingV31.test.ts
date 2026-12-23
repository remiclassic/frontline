import {test,expect,vi} from 'vitest';
import {Scene} from 'three/webgpu';
import type {Game} from '../src/Game';
import type {Walker} from '../src/warcamp/Walker';
import {ColliderWorld} from '../src/world/Colliders';
import {loadHunter,newHunter,saveHunter} from '../src/core/Hunts';
import {blankBook,validBook} from '../src/living/FieldBook';
import {Region} from '../src/living/Region';
import {FieldNotes} from '../src/living/FieldNotes';
import {trails} from '../src/living/Trails';

test('roll call restores older discovery records and validates prerequisites',()=>{
 const legacy={...blankBook(),tow:3,sites:[2,3,4,5]};
 expect(validBook(legacy)).toBe(true);
 expect(validBook({...legacy,roll:1,tow:1})).toBe(false);
 expect(validBook({...legacy,roll:2,sites:[2,3]})).toBe(false);
 expect(validBook({...legacy,roll:3})).toBe(false);
 expect(validBook({...legacy,roll:3,found:[28]})).toBe(true);
});

test('returning Captain can finish the roll call once, no rewards after a failed write or in a live room',()=>{
 const slots=new Map<string,string>();
 let deny=false;
 vi.stubGlobal('localStorage',{getItem:(k:string)=>slots.get(k)??null,setItem:(k:string,s:string)=>{
   if(deny)throw Error('quota');slots.set(k,s);
 }});
 vi.stubGlobal('location',{search:'?living&region',origin:'http://localhost'});
 const game={gr:{scene:new Scene(),hour:12},camp:{livingOnline:false},terrain:{heightAt:()=>4},col:new ColliderWorld(),
   settings:{data:{reducedMotion:true}},cues:{time:10,noise:vi.fn()},fieldwork:{harvest:vi.fn()},audio:{play:vi.fn(),award:vi.fn()}} as unknown as Game;
 const w={x:0,z:0,y:4} as Walker;
 const old=newHunter();
 old.fieldBook={...blankBook(),tow:3,sites:[2,3,4,5],found:[3,8,9,25]};
 expect(saveHunter(old,newHunter())).toBeTruthy();
 const region=new Region(game,w,new FieldNotes(()=>game.camp!.livingOnline,vi.fn()),vi.fn());
 const move=(i:number)=>{
   [w.x,w.z]=trails[i];for(let n=0;n<12;n++)region.tick(.15,true);
 };
 try{
   move(3);region.use();expect(loadHunter().fieldBook?.roll).toBe(1);
   move(4);deny=true;region.use();deny=false;
   expect(loadHunter().fieldBook?.roll).toBe(1);
   expect(game.fieldwork.harvest).not.toHaveBeenCalled();
   move(4);region.use();expect(loadHunter().fieldBook?.roll).toBe(2);
   move(5);Object.assign(game.camp!,{livingOnline:true});region.use();
   expect(loadHunter().fieldBook?.found).not.toContain(28);
   Object.assign(game.camp!,{livingOnline:false});region.use();
   move(5);region.use();
   expect(loadHunter().fieldBook?.found.filter(i=>i===28)).toHaveLength(1);
   expect(loadHunter().fieldBook?.roll).toBe(3);
   move(18);move(3);
 }finally{region.dispose();vi.unstubAllGlobals();}
 expect(game.gr.scene.children).toHaveLength(0);
 expect(game.col.all).toHaveLength(0);
});
