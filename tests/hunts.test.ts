import { describe, expect, it } from 'vitest';
import { BEAST_IDS, HUNTER_KEY, available, brew, concludeHunt, forge, hunterLook, loadHunter, mastery,
  newHunter, recipe, research, saveHunter, surplus, useTonic, validHunter, wear } from '../src/core/Hunts';
import { DEFAULT_LOOK, cosmetic } from '../src/core/Career';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { aidTown, migration } from '../src/core/Migration';
import { found, readRealm, saveRealm, validRealm } from '../src/core/Realm';
import { specialty } from '../src/core/Kingdom';

function storage(){
  const data=new Map<string,string>();
  return {
    get length(){return data.size;},
    key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>{data.set(k,v);},
    removeItem:(k:string)=>{data.delete(k);},
  };
}
const first=()=>concludeHunt(newHunter(),'thornback',true,97.3,[0,.4,.1]);

describe('Beasts of the Wild · hunter record',()=>{
  it('unlocks every contract in order without requiring a second harvest',()=>{
    let h=newHunter();
    expect(BEAST_IDS.map(id=>available(h,id))).toEqual([true,false,false]);
    for(const id of BEAST_IDS){
      expect(available(h,id)).toBe(true);
      const {next}=concludeHunt(h,id,true,71,[1,1,1]);
      const crafted=forge(next,id)!;
      expect(validHunter(crafted)).toBe(true);
      expect(crafted.equipped).toBe(id);
      expect(recipe(id).every(m=>!crafted.inventory[m.name])).toBe(true);
      expect(forge(crafted,id)).toBeNull();
      expect(next.equipped).toBe(h.equipped);
      h=crafted;
    }
    expect(h.xp).toBe(450);
    expect(mastery(h.xp)).toMatchObject({name:'Huntsmaster',next:null});
  });
  it('counts distinct armor research across attempts, with no harvest for a timeout',()=>{
    const {next,loot,xp}=first();
    expect(loot).toEqual({Thornhide:2,Tusks:2,Ironwood:1});
    expect(xp).toBe(115);
    const lost=concludeHunt(next,'thornback',false,720,[0,0,1]);
    expect(lost.next.xp).toBe(xp);
    expect(lost.loot).toEqual({});
    expect(lost.next.inventory).toEqual(next.inventory);
    expect(research(lost.next.records.thornback)).toBe(85);
    const {next:h}=concludeHunt(lost.next,'thornback',true,90,[.4,1,0]);
    expect(h.records.thornback).toMatchObject({attempts:3,wins:2,best:90,broken:7});
    expect(research(h.records.thornback)).toBe(100);
    expect(next.records.thornback.best).toBe(98);
  });
  it('keeps career outfits intact underneath crafted cosmetics',()=>{
    const h=first().next;
    expect(wear(h,'thornback')).toBeNull();
    const equipped=forge(h,'thornback')!;
    const look=hunterLook(DEFAULT_LOOK,equipped);
    for(const slot of ['cape','gloves','shoulders','scarf'] as const){
      expect(cosmetic(slot,look[slot]).colors?.length).toBeGreaterThan(0);
    }
    expect(hunterLook(DEFAULT_LOOK,wear(equipped,null)!)).toBe(DEFAULT_LOOK);
    expect(forge(h,'frostfang')).toBeNull();
  });
  it('trades only surplus materials and consumes a packed dose just once',()=>{
    const h=first().next,s=storage();
    expect(surplus(h,'thornback').map(c=>c.name)).toEqual(['Tusks']);
    expect(brew(h,'thornback','Ironwood')).toBeNull();
    const packed=brew(h,'thornback','Tusks')!;
    expect(forge(packed,'thornback')).toBeTruthy();
    expect(brew(packed,'thornback','Tusks')).toBeNull();
    expect(saveHunter(packed,newHunter(),s)).toBe(true);
    expect(useTonic(s)).toBe(true);
    expect(useTonic(s)).toBe(false);
    expect(loadHunter(s).inventory.Tusks).toBe(1);
  });
  it('backs up the record, rejects partial imports and preserves newer or damaged data',()=>{
    const a=storage(),b=storage(),h=first().next;
    expect(saveHunter(h,newHunter(),a)).toBe(true);
    expect(saveHunter(newHunter(),newHunter(),a)).toBe(false);
    expect(importSaves(exportSaves(a),b).ok).toBe(true);
    expect(loadHunter(b)).toEqual(h);
    a.setItem(HUNTER_KEY,JSON.stringify({...h,inventory:{...h.inventory,Tusks:-1}}));
    expect(importSaves(exportSaves(a),b).ok).toBe(false);
    expect(loadHunter(b)).toEqual(h);
    a.setItem(HUNTER_KEY,'corrupt');
    expect(saveHunter(h,newHunter(),a)).toBe(false);
    expect(a.getItem(HUNTER_KEY)).toBe('corrupt');
  });
});

describe('Grand Campaign · migration',()=>{
  it('prioritizes shortages, restores production, caps stock and pays once per turn',()=>{
    const r=found('nwc',42);
    r.held.push(1);
    r.kingdom!.towns[1].shortage=2;
    r.kingdom!.stock[specialty[1]]=11;
    const offer=migration(0,r)!;
    expect(offer).toMatchObject({id:'frostfang',town:1});
    expect(aidTown({...offer,id:'stonemaw'})).toBeNull();
    const next=aidTown(offer)!;
    expect(next.kingdom!.stock[specialty[1]]).toBe(12);
    expect(next.kingdom!.towns[1].shortage).toBe(0);
    expect(r.kingdom!.towns[1].shortage).toBe(2);
    expect(next.stores).toBe(r.stores+1);
    expect(next.turn).toBe(r.turn);
    expect(validRealm(next)).toBe(true);
    expect(migration(0,next)).toBeNull();
    expect(migration(0,{...next,turn:2})).not.toBeNull();
  });
  it('supports old kingdoms, rejects changed slots and skips resolved campaigns',()=>{
    const r=found('nwc',73),s=storage();
    delete r.kingdom;
    expect(saveRealm(1,r,null,s)).toBe(true);
    const offer=migration(1,r)!;
    expect(saveRealm(1,aidTown(offer)!,r,s)).toBe(true);
    expect(saveRealm(1,aidTown(offer)!,r,s)).toBe(false);
    expect(readRealm(1,s)?.kingdom?.huntTurn).toBe(1);
    expect(migration(1,{...r,held:[0,2,8]})).toBeNull();
  });
});
