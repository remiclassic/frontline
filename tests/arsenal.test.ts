import { afterEach, describe, expect, it, vi } from 'vitest';
import { CLASS_IDS, WEAPONS } from '../src/config';
import { arsenal, arsenalItem, familyIds } from '../src/core/Arsenal';
import { classKits, kitFor, kitSlots, savedKit, saveKit, setKitItem, stockKit } from '../src/core/Kits';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { Soldier } from '../src/sim/Soldier';
import { ArsenalPicker } from '../src/ui/ArsenalPicker';
import { arsenalArt } from '../src/ui/ArsenalArt';

function storage(){
  const data=new Map<string,string>();
  return {get length(){return data.size;},key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v),
    removeItem:(k:string)=>data.delete(k)};
}
afterEach(()=>vi.unstubAllGlobals());

describe('Frontline arsenal',()=>{
  it('covers the 98 distinct designs and the 13 requested families',()=>{
    expect(Object.fromEntries(familyIds.map(f=>[f,arsenal.filter(a=>a.family===f).length]))).toEqual({
      assault:12,battle:6,carbine:6,smg:6,marksman:6,sniper:6,light:6,heavy:6,pistol:8,
      shotgun:6,launcher:8,melee:10,hunt:12,
    });
    expect(new Set(arsenal.map(a=>a.id)).size).toBe(98);
    expect(new Set(arsenal.map(a=>a.name)).size).toBe(98);
    expect(new Set(arsenal.map(arsenalArt)).size).toBe(98);
    for(const a of arsenal){
      expect(arsenalItem(a.id)).toBe(a);
      const d=WEAPONS[a.id];
      expect(d.name).toBe(a.name);
      expect(d.kind).toBe('gun');
      for(const v of [d.dmg,d.mag,d.rpm,d.range,d.zoom])expect(Number.isFinite(v)&&v>0).toBe(true);
      expect(d.modes[0]).toBe(d.auto?'auto':'semi');
      expect(arsenalArt(a)).not.toMatch(/undefined|NaN/);
    }
  });

  it('round trips every item for every class while preserving tools and medical supplies',()=>{
    const store=storage();
    for(const cls of CLASS_IDS){
      const soldier=new Soldier(1,'Tester',0,cls);
      for(const base of classKits(cls)){
        for(const a of arsenal){
          const kit=setKitItem(cls,base,a.slot,a.id);
          if(a.slot==='secondary'&&base.slots[1]!=='pistol'){
            expect(kit).toBeUndefined();
            continue;
          }
          if(!kit)throw new Error(a.id);
          expect(saveKit(cls,kit.id,store)).toBe(true);
          soldier.kit=savedKit(cls,store).id;
          soldier.equip();
          expect(soldier.slots.slice(2).map(s=>s.def.id)).toEqual(base.slots.slice(2));
          expect([soldier.bandages,soldier.smokes]).toEqual([base.dressings,base.smoke]);
          if(a.slot==='hunt'){
            expect(soldier.slots[0].def.id).toBe(base.slots[0]);
            soldier.equip(true);
          }
          expect(soldier.slots[a.slot==='secondary'?1:0].def.id).toBe(a.id);
        }
      }
    }
  });

  it('keeps distinct field and hunt choices in a backup, with canonical reset and bad save handling',()=>{
    const store=storage(), copy=storage(), cls='medic';
    const custom='aid.starfall.briar.stormwing';
    expect(saveKit(cls,custom,store)).toBe(true);
    expect(importSaves(exportSaves(store),copy).ok).toBe(true);
    const kit=savedKit(cls,copy);
    expect(kitSlots(kit)).toEqual(['starfall','briar','medkit']);
    expect(kitSlots(kit,true)).toEqual(['stormwing','briar','medkit']);
    expect(savedKit('leader',copy).id).toBe('standard');
    const evac=stockKit(cls,'evac',kit);
    expect(kitSlots(evac,true)).toEqual(['stormwing','optic','medkit']);
    expect(setKitItem(cls,evac,'hunt','')?.id).toBe('evac');
    for(const id of ['aid.stormwing.pistol.','standard.rifle.pistol.starfall','aid.pistol.rifle.',
      'evac.rifle.pistol.','aid.rifle.__proto__.','aid.rifle.pistol.foo.bar','aid..pistol.','aid.unknown.pistol.']){
      expect(saveKit(cls,id,copy)).toBe(false);
      expect(kitFor(cls,id).id).toBe('standard');
    }
    expect(savedKit(cls,copy).id).toBe(custom);
  });

  it('previews before saving, supports controller cycling and lets the player clear hunt equipment',()=>{
    const store=storage(), cls='leader', picker=new ArsenalPicker();
    vi.stubGlobal('localStorage',store);
    const act=(cmd:string)=>picker.act(cmd,cls,savedKit(cls));
    picker.reset(savedKit(cls));
    act('prev');
    expect(picker.selected.family).toBe('hunt');
    act('next');
    expect(picker.selected.family).toBe('assault');
    act('family-shotgun');act('item-thunderbark');
    expect(savedKit(cls).id).toBe('standard');
    act('equip');act('slot-secondary');act('family-melee');act('item-timber');act('equip');
    act('slot-hunt');act('item-frostfang');act('equip');
    expect(savedKit(cls).id).toBe('standard.thunderbark.timber.frostfang');
    act('clear');
    expect(savedKit(cls).hunt).toBeUndefined();
    expect(kitSlots(savedKit(cls),true).slice(0,2)).toEqual(['thunderbark','timber']);
  });
});
