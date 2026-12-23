import { afterEach,beforeEach,expect,it,vi } from 'vitest';
import { discover,discoverMoon,moon,discoveriesKey,quartermaster,validDiscoveries,
  salvage,recoverRelic,wearRelic,relics } from '../src/core/CampDiscoveries';
import { bindSlot } from '../src/core/CaptainStorage';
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

it('recovers four independent cosmetics without displacing the key or moth',()=>{
  discover('key');
  discover('cosmetic');
  discoverMoon('read');
  discoverMoon('follow');
  discoverMoon('meet');
  expect(salvage()).toEqual({owned:[],equipped:[],casts:0});
  expect(wearRelic('fang').ok).toBe(false);
  for(const r of relics)expect(recoverRelic(r.id).ok).toBe(true);
  const ids=relics.map(r=>r.id);
  expect(salvage()).toEqual({owned:ids,equipped:ids,casts:4});
  expect(wearRelic('anchor').ok).toBe(true);
  expect(recoverRelic('anchor').ok).toBe(false);
  expect(salvage()).toEqual({owned:ids,equipped:ids.filter(i=>i!=='anchor'),casts:4});
  expect(wearRelic('anchor').ok).toBe(true);
  expect(salvage().equipped).toContain('anchor');
  expect(moon().cosmetic&&quartermaster().cosmetic).toBe(true);
});

it('keeps recoveries per Captain and preserves stowed gear through import',()=>{
  bindSlot('a'.repeat(32));
  recoverRelic('kettle');
  recoverRelic('fang');
  wearRelic('kettle');
  discover('key');
  discoverMoon('read');
  const backup=exportSaves();
  localStorage.clear();
  importSaves(backup);
  expect(salvage()).toEqual({owned:['kettle','fang'],equipped:['fang'],casts:2});
  bindSlot('');
  expect(salvage().owned).toHaveLength(0);
});

it('rejects invalid relic lists and refuses to overwrite damaged saves',()=>{
  for(const gear of [null,{}, {owned:['bad'],equipped:[]},{owned:[],equipped:['fang']},
    {owned:['fang','fang'],equipped:[]},{owned:['fang'],equipped:['fang','fang']}]){
    const forged={quartermaster:{stage:'hidden',companion:false,cosmetic:false},salvage:gear};
    expect(validDiscoveries(forged)).toBe(false);
    localStorage.setItem(discoveriesKey,JSON.stringify(forged));
    expect(recoverRelic('casing').ok).toBe(false);
    expect(localStorage.getItem(discoveriesKey)).toBe(JSON.stringify(forged));
  }
});
