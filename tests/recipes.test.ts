import { describe, expect, it } from 'vitest';
import { gearSlots, materials, professions, recipes, type Source } from '../src/core/Recipes';
import { BEAST_IDS, concludeHunt, forge, newHunter, validHunter } from '../src/core/Hunts';
import { claim, collect, craft, dispatch, gathers, routes, workshopHarvest, type Route } from '../src/core/Economy';
import { armorDyes, coachPaint } from '../src/core/ArtisanLook';

const sources=Object.keys(gathers) as Source[];
const raw=Object.keys(materials).filter(k=>materials[k].source!=='refine');
const ids=(kind:string)=>recipes.filter(r=>r.kind===kind).map(r=>r.id);

describe('Warcamp catalog',()=>{
  it('uses every material, unique IDs and craftable quantities within starter storage',()=>{
    expect(new Set(recipes.map(r=>r.id)).size).toBe(recipes.length);
    expect(new Set(professions).size).toBe(13);
    expect(raw.length).toBeGreaterThanOrEqual(50);
    const used=new Set<string>(), refined=new Set<string>();
    for(const r of recipes){
      expect(professions).toContain(r.profession);
      expect(r.xp).toBeGreaterThan(0);
      expect(Object.keys(r.cost)).not.toHaveLength(0);
      expect(!!r.output).toBe(r.kind==='refine');
      if(r.building)expect(ids('build')).toContain(r.building);
      for(const [name,n] of Object.entries(r.cost)){
        expect(Number.isInteger(n)&&n>0&&n*(r.kind==='build'?2:1)<=50).toBe(true);
        used.add(name);
      }
      for(const [name,n] of Object.entries(r.output??{})){
        expect(Number.isInteger(n)&&n>0&&n<=50).toBe(true);
        refined.add(name);
      }
    }
    expect(used).toEqual(new Set(Object.keys(materials)));
    expect(refined).toEqual(new Set(Object.keys(materials).filter(k=>materials[k].source==='refine')));
    expect(ids('build')).toHaveLength(13);
    expect(new Set(ids('gear'))).toEqual(new Set(Object.keys(gearSlots)));
    expect(new Set(Object.values(gearSlots)).size).toBe(8);
    expect(new Set(ids('vehicle'))).toEqual(new Set(Object.keys(coachPaint)));
    expect(new Set(ids('armor'))).toEqual(new Set(Object.keys(armorDyes)));
  });

  it('offers a craft after one visit to any source and pays every raw material through actual play',()=>{
    let h=newHunter();
    for(const source of sources){
      const first=collect(newHunter(),source,source,0)!.next;
      expect(recipes.some(r=>craft(first,r.id)),source).toBe(true);
      for(let i=0;i<6;i++)h=collect(h,source,source,i*30000)!.next;
    }
    for(const id of BEAST_IDS)h=workshopHarvest(concludeHunt(h,id,true,120,[1,1,1])).next;
    for(const route of Object.keys(routes) as Route[]){
      const sent=dispatch(h,route,0,0)!;
      h=claim(sent,route,sent.works.journeys[0].returnAt)!.next;
    }
    expect(raw.filter(k=>!(h.inventory[k]>0))).toEqual([]);
    expect(validHunter(h)).toBe(true);
  });

  it('reaches every recipe and both building levels without granting XP or refined goods',()=>{
    let h=newHunter();
    // The three advanced hunting patterns preserve the first Lodge fitting.
    for(const id of BEAST_IDS)h=forge(workshopHarvest(concludeHunt(h,id,true,120,[1,1,1])).next,id)!;
    const pending=new Set(recipes.map(r=>r.id));
    // Replace only the renewable inputs each round. Repeat cooking and
    // refining so all unlocks still depend on earning their profession XP.
    for(let round=0;round<45&&pending.size;round++){
      for(const name of raw)h.inventory[name]=50;
      for(const r of recipes){
        if(!pending.has(r.id)&&r.kind!=='refine'&&r.kind!=='meal')continue;
        const next=craft(h,r.id);
        if(!next)continue;
        h=next;
        if(r.kind!=='build'||next.works.buildings[r.id]===2)pending.delete(r.id);
      }
    }
    expect([...pending]).toEqual([]);
    expect(validHunter(h)).toBe(true);
  });
});
