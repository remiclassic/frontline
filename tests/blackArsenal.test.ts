import {afterEach,beforeEach,expect,it,vi} from 'vitest';
import {arsenalIds,pressSeal,unlockOrder,validArsenal} from '../src/core/BlackArsenal';
import {arsenal,changeArsenal,discoverMoon,moon,recoverRelic,wearRelic,salvage,discoveriesKey,validDiscoveries} from '../src/core/CampDiscoveries';
import {bindSlot} from '../src/core/CaptainStorage';
import {exportSaves,importSaves} from '../src/core/SaveData';

beforeEach(()=>{
  const db=new Map<string,string>();
  vi.stubGlobal('localStorage',{
    get length(){return db.size;},
    key:(i:number)=>[...db.keys()][i]??null,
    getItem:(key:string)=>db.get(key)??null,
    setItem:(key:string,value:string)=>db.set(key,value),
    removeItem:(key:string)=>db.delete(key),
    clear:()=>db.clear()
  });
});
afterEach(()=>{bindSlot('');vi.unstubAllGlobals();});
const open=()=>changeArsenal('open',unlockOrder.join('/'));
it('resets the tumblers on a bad strike and requires five records before commissioning Rook',()=>{
  expect(pressSeal(pressSeal([],'Anvil'),'Raven')).toEqual([]);
  expect(unlockOrder.reduce<string[]>(pressSeal,[])).toEqual(unlockOrder);
  expect(changeArsenal('open','wrong').ok).toBe(false);
  expect(changeArsenal('claim','tags').ok).toBe(false);
  expect(open().ok).toBe(true);
  expect(changeArsenal('wear','sabre').ok).toBe(false);
  expect(changeArsenal('claim','raven').ok).toBe(false);
  for(const id of arsenalIds)expect(changeArsenal('claim',id).ok).toBe(true);
  expect(changeArsenal('claim','raven').ok).toBe(false);
  expect(arsenal().equipped).toEqual(arsenalIds);
});
it('switches shared slots both ways without losing old discoveries or leaking across Captains',()=>{
  bindSlot('b'.repeat(32));
  for(const a of ['read','follow','meet'] as const)discoverMoon(a);
  for(const r of ['kettle','casing','anchor'] as const)recoverRelic(r);
  open();
  for(const id of arsenalIds)changeArsenal('claim',id);
  expect(moon().cosmetic).toBe(false);
  expect(salvage().equipped).toEqual(['anchor']);
  discoverMoon('cosmetic');
  wearRelic('kettle');
  wearRelic('casing');
  expect(arsenal().equipped).toEqual(['mask','tags','cape']);
  const backup=exportSaves();
  localStorage.clear();
  importSaves(backup);
  expect(arsenal().owned).toEqual(arsenalIds);
  expect(changeArsenal('wear','raven').ok).toBe(true);
  expect(moon().stage).toBe('found');
  expect(moon().cosmetic).toBe(false);
  bindSlot('');
  expect(arsenal().open).toBe(false);
});
it('rejects forged records and preserves damaged journals',()=>{
  expect(validArsenal({open:true,owned:['raven'],equipped:['raven']})).toBe(false);
  expect(validArsenal({open:false,owned:['cape'],equipped:[]})).toBe(false);
  open();
  const raw=JSON.parse(localStorage.getItem(discoveriesKey)!);
  raw.arsenal.equipped=['sabre'];
  expect(validDiscoveries(raw)).toBe(false);
  localStorage.setItem(discoveriesKey,JSON.stringify(raw));
  expect(changeArsenal('claim','sabre').ok).toBe(false);
  expect(localStorage.getItem(discoveriesKey)).toBe(JSON.stringify(raw));
});
