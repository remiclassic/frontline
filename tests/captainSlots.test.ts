import { eraseCaptain, fullRoster } from '../src/core/CaptainRoster';
test('five named saves, exact name, stale register protection and isolated removal',()=>{
  const db=memory();
  db.setItem('frontline.settings.v1','{}');
  db.setItem('frontline.career.v1','{"xp":45}');
  saveIdentity(register(reed),db);
  for(let i=1;i<5;i++){
    const id=newId(),store=slotStore(db,id);
    saveIdentity({...register({...reed,name:'Reed '+i}),captainId:id},store);
    store.setItem('frontline.career.v1','{"xp":5}');
  }
  expect(fullRoster(db)).toBe(true);
  const [first,second,third]=captainSlots(db);
  expect(()=>eraseCaptain(db,second,'reed 1')).toThrow();
  expect(fullRoster(db)).toBe(true);
  eraseCaptain(db,second,'Reed 1');
  expect(fullRoster(db)).toBe(false);
  expect(slotStore(db,second.id).length).toBe(0);
  expect(()=>eraseCaptain(db,second,'Reed 1')).toThrow();
  expect(db.getItem('frontline.career.v1')).toContain('45');
  eraseCaptain(db,first,'Reed');
  expect(db.getItem('frontline.career.v1')).toBeNull();
  expect(db.getItem('frontline.settings.v1')).toBe('{}');
  expect(loadIdentity(slotStore(db,third.id))).toEqual(third.identity);
});
test('a failed delete restores earlier records',()=>{
  const db=memory();
  db.setItem('frontline.career.v1','{"xp":51}');
  saveIdentity(register(reed),db);
  const remove=db.removeItem;
  db.removeItem=k=>{if(k===captainKey)throw Error();remove(k)};
  expect(()=>eraseCaptain(db,captainSlots(db)[0],'Reed')).toThrow();
  expect(db.getItem('frontline.career.v1')).toContain('51');
  expect(loadIdentity(db)?.captain.name).toBe('Reed');
});
import { afterEach, expect, test, vi } from 'vitest';
import { captainKey, captainSlots, loadIdentity, register, saveIdentity, type Captain } from '../src/core/Captain';
import { bindSlot, newId, progressStore, slotStore, rememberSlot } from '../src/core/CaptainStorage';
import { Career } from '../src/core/Career';
import { StorySave, storyKey } from '../src/core/StorySave';
import { readProfile, commit } from '../src/loot/Store';
import { exportSaves, importSaves } from '../src/core/SaveData';

function memory():Storage{
  const map=new Map<string,string>();
  return {get length(){return map.size},key:(i:number)=>[...map.keys()][i]??null,
    getItem:k=>map.get(k)??null,setItem:(k,v)=>{map.set(k,v)},removeItem:k=>{map.delete(k)},clear:()=>map.clear()};
}
const reed:Captain={name:'Reed',species:'owl',coat:'frost',silk:'pine'};
afterEach(()=>{bindSlot('');vi.unstubAllGlobals();});

test('legacy progress remains playable, new Captains have their own records across export and reload',()=>{
  const db=memory(),copy=memory();
  vi.stubGlobal('localStorage',db);
  db.setItem('frontline.career.v1','{"xp":4200}');
  expect(captainSlots()).toEqual([{id:'',identity:undefined}]);
  const original=register(reed);
  delete original.captainId;
  expect(saveIdentity(original)).toBe(true);
  const story=new StorySave();
  expect(story.write({...story.data,revision:3})).toBe(true);
  expect(commit(p=>{p.credits=650;return 'earned'}).ok).toBe(true);
  const id=newId();
  bindSlot(id,original.profileId);
  expect(loadIdentity()).toBeUndefined();
  expect(new Career().data.xp).toBe(0);
  expect(readProfile().credits).toBe(200);
  expect(new StorySave().data.revision).toBe(0);
  const second=register({...reed,name:'Flint',species:'fox'});
  expect(second.profileId).toBe(original.profileId);
  expect(second.captainId).toBe(id);
  expect(saveIdentity(second)).toBe(true);
  expect(commit(p=>{p.credits=270;return 'earned'}).ok).toBe(true);
  const next=new StorySave();
  expect(next.write({...next.data,revision:1})).toBe(true);
  rememberSlot();
  expect(captainSlots().map(s=>s.identity?.captain.name)).toEqual(['Reed','Flint']);
  expect(importSaves(exportSaves(db),copy).ok).toBe(true);
  expect(loadIdentity(slotStore(copy,id))).toEqual(second);
  expect(readProfile(slotStore(copy,id)).credits).toBe(270);
  expect(new StorySave(slotStore(copy,id)).data.revision).toBe(1);
  expect(register({...reed,name:'Ash'},second).captainId).toBe(id);
  bindSlot('');
  expect(new Career().data.xp).toBe(4200);
  expect(readProfile().credits).toBe(650);
  expect(new StorySave().data.revision).toBe(3);
  expect(loadIdentity()).toEqual({...original,captainId:original.profileId});
  expect(progressStore()).toBe(db);
});

test('a malformed scoped story or mismatched character cannot overwrite existing saves',()=>{
  const db=memory(),copy=memory(),id=newId();
  const slot=slotStore(db,id);
  copy.setItem('frontline.career.v1','{"xp":42}');
  slot.setItem(captainKey,JSON.stringify(register(reed)));
  expect(importSaves(exportSaves(db),copy).ok).toBe(false);
  slot.setItem(captainKey,JSON.stringify({...register(reed),captainId:id}));
  slot.setItem(storyKey,'{}');
  expect(importSaves(exportSaves(db),copy).ok).toBe(false);
  expect(copy.length).toBe(1);
});
