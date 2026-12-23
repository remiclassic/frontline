import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { discover,discoverMoon,moon,discoveriesKey,quartermaster,validDiscoveries } from '../src/core/CampDiscoveries';
import { bindSlot } from '../src/core/CaptainStorage';
import { gather } from '../src/core/Economy';
import { loadHunter } from '../src/core/Hunts';
import { exportSaves,importSaves } from '../src/core/SaveData';

beforeEach(()=>{
  const db=new Map<string,string>();
  vi.stubGlobal('localStorage',{
    get length(){return db.size;},
    key:(n:number)=>[...db.keys()][n]??null,
    getItem:(key:string)=>db.get(key)??null,
    setItem:(key:string,value:string)=>db.set(key,value),
    removeItem:(key:string)=>db.delete(key),
    clear:()=>db.clear(),
  });
});
afterEach(()=>{bindSlot('');vi.unstubAllGlobals();});

it('adds the moth to a pre-existing journal without replacing the brass key',()=>{
  discover('key');
  discover('cosmetic');
  expect(moon().stage).toBe('hidden');
  for(const action of ['follow','meet','cosmetic'] as const)expect(discoverMoon(action).ok).toBe(false);
  expect(discoverMoon('read').ok).toBe(true);
  expect(discoverMoon('meet').ok).toBe(false);
  expect(discoverMoon('follow').ok).toBe(true);
  expect(discoverMoon('read').ok).toBe(false);
  expect(discoverMoon('meet').ok).toBe(true);
  expect(moon()).toMatchObject({stage:'found',cosmetic:true});
  expect(quartermaster().cosmetic).toBe(true);
  discoverMoon('cosmetic');
  expect(discoverMoon('meet').ok).toBe(false);
  expect(moon().cosmetic).toBe(false);
  discover('dig');
  expect(moon().stage).toBe('found');
  expect(quartermaster().cosmetic).toBe(true);
});

it('restores Captain-specific moth progress and rejects premature cosmetic ownership',()=>{
  bindSlot('b'.repeat(32));
  discoverMoon('read');
  const backup=exportSaves();
  localStorage.clear();
  importSaves(backup);
  expect(moon().stage).toBe('read');
  bindSlot('');
  expect(moon().stage).toBe('hidden');
  const forged={quartermaster:quartermaster(),moon:{stage:'followed',cosmetic:true}};
  expect(validDiscoveries(forged)).toBe(false);
  localStorage.setItem(discoveriesKey,JSON.stringify(forged));
  expect(discoverMoon('meet').ok).toBe(false);
  expect(localStorage.getItem(discoveriesKey)).toBe(JSON.stringify(forged));
});

it('requires ordered finds and a successful salvage before repair, leaving supplies intact',()=>{
  for(const a of ['dig','repair','cosmetic','companion'] as const)expect(discover(a).ok).toBe(false);
  expect(discover('key').ok).toBe(true);
  expect(discover('key').ok).toBe(false);
  expect(discover('cosmetic').ok).toBe(true);
  expect(discover('dig').ok).toBe(true);
  expect(discover('repair').ok).toBe(false);
  expect(quartermaster().hint).toContain('Breaker');
  gather('scrap','scrap1');
  const before=loadHunter();
  expect(quartermaster().hint).toContain('Armory');
  expect(discover('repair').ok).toBe(true);
  expect(loadHunter()).toEqual(before);
  expect(discover('repair').ok).toBe(false);
  expect(quartermaster()).toMatchObject({stage:'repaired',companion:true,cosmetic:true});
  discover('companion');
  discover('cosmetic');
  expect(quartermaster()).toMatchObject({stage:'repaired',companion:false,cosmetic:false});
});

it('respects captain slots and restores the journal from backups',()=>{
  bindSlot('a'.repeat(32));
  discover('key');
  const backup=exportSaves();
  localStorage.clear();
  expect(quartermaster().stage).toBe('hidden');
  importSaves(backup);
  expect(quartermaster().stage).toBe('key');
  bindSlot('');
  expect(quartermaster().stage).toBe('hidden');
});

it('rejects impossible rewards and preserves corrupt saves',()=>{
  expect(validDiscoveries({quartermaster:{stage:'key',cosmetic:true,companion:true}})).toBe(false);
  localStorage.setItem(discoveriesKey,'broken');
  expect(discover('key').ok).toBe(false);
  expect(localStorage.getItem(discoveriesKey)).toBe('broken');
});
