import { expect,it } from 'vitest';
import { found, archiveDamaged, realmKey, battlefield, validRealm, resolveTurn, plan, fate, targets, saveRealm, readRealm } from '../src/core/Realm';
import { importSaves } from '../src/core/SaveData';
import { FACTION_IDS } from '../src/sim/Factions';
import { MAPS } from '../src/world/maps';

it('links all six factions to real maps, rival attacks and three-keep victory',()=>{
  for(const f of FACTION_IDS){
    let r=found(f);
    for(const i of [1,2,1,7,8]){
      expect(targets(r)).toContain(i);
      const e=plan(0,r,i,'light'),b=battlefield(e);
      expect(b.factions![e.team]).toBe(f);
      expect(MAPS[b.map]).toBeTruthy();
      if(i===2||i===8)expect(b.mode).toBe('siege');
      r=resolveTurn(e,1);
      expect(validRealm(r)).toBe(true);
    }
    expect(fate(r)).toBe('Victory');
    expect(targets(r)).toEqual([]);
  }
});
it('holds ground on draws, loses territory on failed defense and stops at defeat',()=>{
  let r=found('aurora');
  expect(()=>plan(0,r,8,'light')).toThrow();
  for(let i=0;i<3;i++){
    r=resolveTurn(plan(0,r,targets(r)[0],'combined'),-1);
    const e=plan(0,r,r.threat,'combined');
    expect(e.team).toBe(1);
    expect(resolveTurn(e,0).held).toContain(e.target);
    r=resolveTurn(e,-1);
  }
  expect(fate(r)).toBe('Defeat');
});
it('rejects stale updates, bad regions and partial imports',()=>{
  const data=new Map<string,string>();
  const s={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{if(k.endsWith('full'))throw Error();data.set(k,v);},removeItem:(k:string)=>{data.delete(k);},key:()=>null,length:0};
  const r=found('karst');
  expect(saveRealm(0,r,null,s)).toBe(true);
  expect(saveRealm(0,found('mdp'),null,s)).toBe(false);
  expect(readRealm(0,s)).toEqual(r);
  expect(validRealm({...r,held:[40]})).toBe(false);
  const restore=(entries:object)=>importSaves(JSON.stringify({app:'frontline',data:entries}),s);
  expect(restore({'frontline.realm.1.1':'{}'}).ok).toBe(false);
  expect(restore({'frontline.realm.1.0':JSON.stringify(found('aurora')),'frontline.x':'{}','frontline.full':'{}'}).ok).toBe(false);
  expect(readRealm(0,s)).toEqual(r);
  expect(data.size).toBe(1);
});
it('only releases a damaged kingdom after a verified copy and guards other tabs',()=>{
  const key=realmKey(0), data=new Map([[key,'bad']]);
  const s={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v),removeItem:(k:string)=>data.delete(k)};
  expect(archiveDamaged(0,'old',s)).toBe(false);
  expect(archiveDamaged(0,'bad',{...s,setItem:()=>{throw Error('full');}})).toBe(false);
  expect(data.get(key)).toBe('bad');
  expect(archiveDamaged(0,'bad',s)).toBe(true);
  expect(readRealm(0,s)).toBeNull();
  expect(JSON.parse([...data.values()][0]).raw).toBe('bad');
  expect(saveRealm(0,found('karst'),null,s)).toBe(true);
  expect(archiveDamaged(0,data.get(key)!,s)).toBe(false);
});
