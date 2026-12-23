import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {bindSlot} from '../src/core/CaptainStorage';
import {saveAbilities,savedAbilities} from '../src/core/AbilityLoadout';
import {acquire,applyAction,roll} from '../src/loot/Economy';
import {equipLoot} from '../src/loot/Effects';
import {LOCKER_KEY,newProfile,readProfile,validProfile} from '../src/loot/Store';
import {changeFavorite,combatPlan,equipFavorite,favorites,type Favorite} from '../src/warcamp/TrainingFavorites';
import {match,world,cleanup} from './harness';

const f:Favorite={first:'tracker',second:'bramble',element:'shock'};
let fail=false;
beforeEach(()=>{
 const data=new Map<string,string>();
 fail=false;
 vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,removeItem:(k:string)=>data.delete(k),
   setItem:(k:string,v:string)=>{if(fail&&k===LOCKER_KEY)throw Error('Full');data.set(k,v);}});
});
afterEach(()=>{bindSlot('');vi.unstubAllGlobals();});
function profile(baseId='rifle'){
 const p=newProfile('favorite');
 for(let seed=1;seed<500;seed++){
   const item=roll(p,'Workshop','roll',{baseId,rarity:3,seed});
   if(item.affixes.some(a=>a.stat==='shock')){acquire(p,item);break;}
 }
 const module=roll(p,'Workshop','skill',{baseId:'tracker',kind:'skill',slot:'skill2',rarity:2});
 acquire(p,module);applyAction(p,{type:'equip',id:module.id,slot:'skill2'});
 expect(validProfile(p)).toBe(true);
 localStorage.setItem(LOCKER_KEY,JSON.stringify(p));
 return p;
}
test('favorites belong to each captain, deduplicate and can be removed before unlock',async()=>{
 bindSlot('a'.repeat(32));expect(changeFavorite(f,true)).toBe(true);changeFavorite(f,true);
 expect(favorites()).toEqual([f]);
 expect(await equipFavorite(f,'rifleman',0)).toContain('unavailable');
 expect(localStorage.getItem(LOCKER_KEY)).toBeNull();
 bindSlot('b'.repeat(32));expect(favorites()).toEqual([]);
 bindSlot('a'.repeat(32));changeFavorite(f,false);expect(favorites()).toEqual([]);
});
test.each(['rifle','module'])('owned %s and reordered skill slots transfer to a real combat spawn',async base=>{
 const p=profile(base);
 changeFavorite(f,true);
 const plan=combatPlan(p,f);
 expect(plan.kit).toBeDefined();
 expect(await equipFavorite(f,'medic',0)).toContain('Equipped');
 const saved=readProfile();
 expect(saved.equipped.skill1).toBe(p.equipped.skill2);
 expect(saved.items).toEqual(p.items);
 expect(savedAbilities('medic')).toEqual(['tracker','bramble']);
 expect(savedAbilities('rifleman')).toEqual(['bramble','roots']);
 const w=world('valley'),m=match(w,{teamSize:4},{cls:'medic'});
 try{
   equipLoot(m,saved,false);m.deployPlayer('hq');
   expect(m.loot!.held.shock).toBeGreaterThan(0);
   expect(m.loot!.picks(savedAbilities('medic'))).toEqual(['tracker','bramble']);
 }finally{cleanup(w,m);}
});
test('stale, missing, or failed locker writes never change the old class bar',async()=>{
 const p=profile();changeFavorite(f,true);
 saveAbilities('scout',['veil','spring']);
 expect(await equipFavorite(f,'scout',1)).toContain('changed');
 fail=true;expect(await equipFavorite(f,'scout',0)).toBe('Full');fail=false;
 expect(readProfile().revision).toBe(0);
 p.blueprints=[];localStorage.setItem(LOCKER_KEY,JSON.stringify(p));
 expect(await equipFavorite(f,'scout',0)).toContain('unavailable');
 expect(savedAbilities('scout')).toEqual(['veil','spring']);
});
