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
          expect(soldier.slots.slice(2,base.slots.length).map(s=>s.def.id)).toEqual(base.slots.slice(2));
          expect(soldier.slots.length).toBe(base.slots.length+Number(a.family==='melee'));
          expect([soldier.bandages,soldier.smokes]).toEqual([base.dressings,base.smoke]);
          if(a.slot==='hunt'){
            expect(soldier.slots[0].def.id).toBe(base.slots[0]);
            soldier.equip(true);
          }
          if(a.family==='melee'){
            expect(a.slot).toBe('melee');
            expect(soldier.slots[1].def.id).toBe(base.slots[1]);
            expect(soldier.slots.at(-1)?.def.id).toBe(a.id);
          }else expect(soldier.slots[a.slot==='secondary'?1:0].def.id).toBe(a.id);
        }
      }
    }
  });

  it('restores sidearms in legacy melee backups and preserves both optional slots across presets',()=>{
    const store=storage(), copy=storage(), cls='medic';
    const custom='aid.starfall.briar.stormwing';
    expect(saveKit(cls,custom,store)).toBe(true);
    expect(importSaves(exportSaves(store),copy).ok).toBe(true);
    const kit=savedKit(cls,copy);
    expect(kitSlots(kit)).toEqual(['starfall','pistol','medkit','briar']);
    expect(kitSlots(kit,true)).toEqual(['stormwing','pistol','medkit','briar']);
    expect(savedKit('leader',copy).id).toBe('standard');
    const upgraded=setKitItem(cls,kit,'secondary','silverclaw')!;
    expect(upgraded.id).toBe('aid.starfall.silverclaw.stormwing.briar');
    expect(saveKit(cls,upgraded.id,store)).toBe(true);
    expect(importSaves(exportSaves(store),storage()).ok).toBe(true);
    const evac=stockKit(cls,'evac',kit);
    expect(kitSlots(evac,true)).toEqual(['stormwing','optic','medkit','briar']);
    const field=setKitItem(cls,evac,'hunt','')!;
    expect(field.id).toBe('evac.pdw.optic..briar');
    expect(setKitItem(cls,field,'melee','')?.id).toBe('evac');
    expect(setKitItem(cls,field,'secondary','pistol')).toBeUndefined();
    expect(setKitItem(cls,kit,'secondary','sabre')).toBeUndefined();
    expect(setKitItem(cls,kit,'melee','pistol')).toBeUndefined();
    for(const id of ['aid.stormwing.pistol.','standard.rifle.pistol.starfall','aid.pistol.rifle.',
      'evac.rifle.pistol.','aid.rifle.__proto__.','aid.rifle.pistol.foo.bar','aid..pistol.','aid.unknown.pistol.',
      'evac.pdw.sabre.','aid.rifle.sabre..timber','aid.rifle.pistol..stormwing','aid.rifle.pistol..']){
      expect(saveKit(cls,id,copy)).toBe(false);
      expect(kitFor(cls,id).id).toBe('standard');
    }
    expect(savedKit(cls,copy).id).toBe(custom);
  });

  it('lets the player equip and clear melee and hunt items independently from the sidearm',()=>{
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
    act('equip');act('slot-secondary');act('item-silverclaw');act('equip');
    act('slot-melee');act('item-timber');
    const preview=picker.render(savedKit(cls),true);
    expect(preview).toContain('fit:rack-slot-melee');
    expect(preview).toContain('Equip melee');
    expect(preview).not.toContain('Compared with');
    act('equip');
    expect(picker.render(savedKit(cls),false)).toContain('Clear melee');
    act('slot-hunt');act('item-frostfang');act('equip');
    expect(savedKit(cls).id).toBe('standard.thunderbark.silverclaw.frostfang.timber');
    expect(kitSlots(savedKit(cls),true)).toEqual(['frostfang','silverclaw','optic','grenade','timber']);
    act('clear');
    expect(savedKit(cls).hunt).toBeUndefined();
    expect(kitSlots(savedKit(cls),true)).toEqual(['thunderbark','silverclaw','optic','grenade','timber']);
    act('slot-melee');
    expect(picker.selected.id).toBe('timber');
    act('clear');
    expect(savedKit(cls).id).toBe('standard.thunderbark.silverclaw.');
    expect(kitSlots(savedKit(cls))).toEqual(['thunderbark','silverclaw','optic','grenade']);
  });
});
