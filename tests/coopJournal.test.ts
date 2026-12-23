import {it,expect,vi,afterEach} from 'vitest';
import {Career} from '../src/core/Career';
import {collect,type Entry} from '../src/loot/Coop';
import {readProfile,LOCKER_KEY} from '../src/loot/Store';
import {beastPatterns} from '../src/loot/BeastPatterns';
import {bellMission,freshBell} from '../src/sim/BellRun';

afterEach(()=>vi.unstubAllGlobals());
const entry:Entry={route:'bell-fields',chapter:0,won:false,checkpoint:null};
function device(data=new Map<string,string>()){
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)});
  return new Career();
}
it('credits each milestone once including loss followed by victory on a fresh device',async()=>{
  const data=new Map<string,string>(),one=device(data);
  await collect(one,[entry]);
  expect(one.data.xp).toBe(25);
  const remote=new Map(data),two=device(remote);
  const win={...entry,won:true};
  await collect(two,[win]);
  expect(two.data.xp).toBe(125);
  const locker=readProfile();
  expect(locker.xp).toBe(125);
  expect(locker.items).toHaveLength(5);
  expect(locker.materials.scrap).toBe(18);
  await collect(device(remote),[win,win]);
  expect(readProfile()).toEqual(locker);
  expect(new Career().data.xp).toBe(125);
});
it('repairs a missing career or locker receipt independently',async()=>{
  const data=new Map<string,string>();
  await collect(device(data),[entry]);
  const partial=new Map([[LOCKER_KEY,data.get(LOCKER_KEY)!]]);
  await collect(device(partial),[entry]);
  expect(readProfile().xp).toBe(25);
  expect(new Career().data.xp).toBe(25);
  partial.delete(LOCKER_KEY);
  await collect(device(partial),[entry]);
  expect(readProfile().xp).toBe(25);
  expect(new Career().data.xp).toBe(25);
});

it('recovers first-win workshop harvests for the three story hunts across devices',async()=>{
  const data=new Map<string,string>(),career=device(data);
  const entries=['05','D04','D05'].map(id=>{
    const mission=bellMission({...freshBell(),id,stage:'battle'});
    return {route:mission.chapter.id,chapter:mission.chapter.index,won:true,checkpoint:null};
  });
  expect(entries.map(e=>e.chapter)).toEqual([4,21,22]);
  await collect(career,entries.map(e=>({...e,won:false})));
  await collect(career,entries.map(e=>({...e,route:'bell-fields'})));
  expect(readProfile().hunts).toEqual({});
  await collect(career,entries);
  const p=readProfile();
  expect(p.hunts).toEqual({thornback:1,frostfang:1,stonemaw:1});
  expect(p.materials).toMatchObject({hide:3,horn:2,crystal:1});
  expect(beastPatterns(p).filter(o=>!o.locked)).toHaveLength(9);
  const remote=new Map(data);
  await collect(device(remote),[...entries,...entries]);
  expect(readProfile()).toEqual(p);
  // Simulate a locker that received base victory rewards before harvests shipped.
  const old=JSON.parse(remote.get(LOCKER_KEY)!);
  delete old.receipts['coop-ninth-bell-21-harvest'];
  delete old.hunts.frostfang;
  old.materials.crystal--;old.materials.hide--;
  remote.set(LOCKER_KEY,JSON.stringify(old));
  await collect(device(remote),entries);
  expect(readProfile()).toMatchObject({xp:p.xp,items:p.items,materials:p.materials,hunts:p.hunts});
  expect(new Career().data.xp).toBe(p.xp);
});
