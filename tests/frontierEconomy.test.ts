import { afterEach, describe, expect, it, vi } from 'vitest';
import { Mesh, Scene } from 'three/webgpu';
import type { Game } from '../src/Game';
import { firstCamp } from '../src/core/Hearth';
import { DEFAULT_LOOK } from '../src/core/Career';
import { deliver } from '../src/core/Deliveries';
import { collect, consumeProvision, equip } from '../src/core/Economy';
import { GOODS, GOODS_IDS, cargoMass, cargoValue } from '../src/core/FrontierGoods';
import { craftFrontier, frontierRecipes, frontierRequirement } from '../src/core/FrontierForge';
import { FIELD_IDS, type FrontierRun } from '../src/core/FrontierLedger';
import { frontierBonus, newRunId, settleFrontier } from '../src/core/FrontierSave';
import { HUNTER_KEY, concludeHunt, hunterLook, loadHunter, newHunter, saveHunter, validHunter } from '../src/core/Hunts';
import { kingdom } from '../src/core/Kingdom';
import { found, readRealm, saveRealm } from '../src/core/Realm';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { fieldGuide } from '../src/ui/FrontierCrests';
import { FrontierLodge } from '../src/ui/FrontierLodge';
import { Homecoming } from '../src/warcamp/Homecoming';
import { site } from '../src/warcamp/Places';

function storage() {
  const data=new Map<string,string>();
  return {
    get length(){return data.size;},
    key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>{data.set(k,v);},
    removeItem:(k:string)=>{data.delete(k);},
  };
}
const run=(fields:Partial<FrontierRun>={}):FrontierRun=>({
  id:newRunId(),team:0,map:'valley',banks:[{supplies:2},{heart:1}],xp:25,...fields,
});
afterEach(()=>vi.unstubAllGlobals());

describe('Wild Frontiers · extraction ledger',()=>{
  it('keeps both hauls after a defeat, even when the player changes sides',()=>{
    const s=storage();
    expect(settleFrontier(run({final:true}),s)).toBe(true);
    expect(settleFrontier(run({team:1,banks:[{relic:1},{chitin:1}],final:true}),s)).toBe(true);
    expect(loadHunter(s)).toMatchObject({xp:50,frontier:{
      stock:{supplies:2,chitin:1},rival:{heart:1,relic:1},
    }});
    expect(loadHunter(s).frontier!.stock.heart).toBeUndefined();
    expect(craftFrontier(loadHunter(s),'treasure')).toBeNull();
  });
  it('records encounters on a failed extraction without paying for kills or carried cargo',()=>{
    const s=storage();
    const report=run({banks:[{},{iron:1}],kills:{razorbug:4},seen:['razorbug','thornback']});
    expect(settleFrontier(report,s)).toBe(true);
    const h=loadHunter(s);
    expect(h.xp).toBe(0);
    expect(h.frontier!.stock).toEqual({});
    expect(h.frontier!.studies).toMatchObject({razorbug:{kills:4},thornback:{kills:0}});
    expect(h.frontier!.trophy).toBe('razorbug');
  });
  it('checkpoints only new deposits, mastery and sightings, including after spending the old haul',()=>{
    const s=storage();
    const first=run({seen:['ironclaw'],kills:{ironclaw:1}});
    expect(settleFrontier(first,s)).toBe(true);
    const h=loadHunter(s);
    const spent=craftFrontier(h,'sling')!;
    expect(saveHunter(spent,h,s)).toBe(true);
    expect(settleFrontier(first,s)).toBe(true);
    expect(loadHunter(s).frontier!.stock.supplies).toBe(0);
    expect(settleFrontier({...first,map:'coast'},s)).toBe(false);
    expect(settleFrontier({...first,team:1},s)).toBe(false);
    const later=run({...first,banks:[{supplies:3,iron:1},{heart:2}],kills:{ironclaw:3},xp:60});
    expect(settleFrontier(later,s)).toBe(true);
    expect(settleFrontier(first,s)).toBe(true);
    expect(settleFrontier({...later,final:true},s)).toBe(true);
    expect(settleFrontier({...later,banks:[{supplies:9},{heart:9}],xp:100},s)).toBe(true);
    const after=loadHunter(s);
    expect(after.xp).toBe(60);
    expect(after.frontier).toMatchObject({
      stock:{supplies:1,iron:1},recovered:{supplies:3,iron:1},rival:{heart:2},
      studies:{ironclaw:{encounters:1,kills:3,regions:['valley']}},receipts:{[first.id]:true},
    });
    expect(frontierBonus(after).pack).toBe(4);
    expect(saveHunter(spent,h,s)).toBe(false);
  });
  it('fails closed on invalid input, interrupted or damaged saves, and resumes from a good backup',()=>{
    const s=storage(),backup=storage(),shipment=run();
    for(const fields of [{id:'__proto__'},{map:'<span>'},{xp:-1},{team:2},{seen:['other']},
      {kills:{razorbug:-2}},{banks:[{iron:1.3},{}]},{banks:[{parts:-1},{}]},{banks:[{},{} ,{}]}]){
      expect(settleFrontier({...shipment,...fields},s)).toBe(false);
    }
    expect(settleFrontier(shipment,{...s,setItem(){throw Error('full');}})).toBe(false);
    expect(s.length).toBe(0);
    expect(settleFrontier(shipment,s)).toBe(true);
    const doc=exportSaves(s);
    expect(importSaves(doc,backup).ok).toBe(true);
    const broken=loadHunter(s);
    broken.frontier!.stock.supplies=8;
    s.setItem(HUNTER_KEY,JSON.stringify(broken));
    expect(importSaves(exportSaves(s),backup).ok).toBe(false);
    const damaged=s.getItem(HUNTER_KEY);
    expect(settleFrontier(shipment,s)).toBe(false);
    expect(s.getItem(HUNTER_KEY)).toBe(damaged);
    expect(importSaves(doc,s).ok).toBe(true);
    expect(settleFrontier(shipment,s)).toBe(true);
    expect(loadHunter(s)).toEqual(loadHunter(backup));
  });
});

describe('Wild Frontiers · expedition lodge',()=>{
  it('supports every recipe, preserves traditional outfits, and exposes upgrades only through expedition bonuses',()=>{
    const s=storage();
    expect(GOODS_IDS).toHaveLength(20);
    expect(cargoMass({timber:2,crystal:1})).toBe(9);
    expect(cargoValue({timber:2,crystal:1,relic:1})).toBe(585);
    const all=Object.fromEntries(GOODS_IDS.map(k=>[k,100]));
    expect(settleFrontier(run({banks:[all,{}],xp:450,final:true}),s)).toBe(true);
    let h=loadHunter(s);
    expect(frontierBonus(h)).toEqual({pack:0,vehicle:0,harvest:1,resist:1});
    expect(craftFrontier(h,'harness')).toBeNull();
    expect(new Set(frontierRecipes.map(r=>r.id)).size).toBe(32);
    for(const k of GOODS_IDS){
      expect(GOODS[k].value).toBeGreaterThan(0);
      expect(frontierRecipes.some(r=>r.cost[k])).toBe(true);
    }
    for(const r of frontierRecipes) {
      expect(frontierRequirement(h,r)).toBe('');
      const before=structuredClone(h);
      const next=craftFrontier(h,r.id)!;
      expect(h).toEqual(before);
      expect(validHunter(next),r.id).toBe(true);
      expect(cargoValue(next.frontier!.stock)).toBe(cargoValue(h.frontier!.stock)-cargoValue(r.cost));
      if(r.upgrade||r.stitchId||r.artisan&&r.artisan.kind!=='meal')expect(craftFrontier(next,r.id)).toBeNull();
      if(r.upgrade)expect(hunterLook(DEFAULT_LOOK,next)).toBe(DEFAULT_LOOK);
      h=next;
    }
    expect(frontierBonus(h)).toEqual({pack:8,vehicle:50,harvest:.8,resist:.88});
    expect(hunterLook(DEFAULT_LOOK,h)).toMatchObject({vehicle:'made-panels',cape:'made-cape'});
    const dose=consumeProvision(equip(h,'medicine')!)!;
    expect(dose.id).toBe('medicine');
    expect(dose.next.works!.meals.medicine).toBe(0);
    expect(dose.next.frontier).toEqual(h.frontier);
  });
  it('upgrades a legacy hunter and sends expedition supplies through the guild to a kingdom exactly once',()=>{
    const s=storage(),hunt=concludeHunt(newHunter(),'thornback',true,92,[1,1,1]).next;
    expect(saveHunter(hunt,newHunter(),s)).toBe(true);
    expect(settleFrontier(run({banks:[{iron:3},{}],final:true}),s)).toBe(true);
    const h=loadHunter(s),gathered=collect(h,'herb','garden')!.next;
    const supply=craftFrontier(gathered,'iron')!;
    expect(supply.xp).toBe(hunt.xp+25);
    expect(supply.records).toEqual(hunt.records);
    expect(supply.inventory['Iron ingot']).toBe(3);
    expect(saveHunter(supply,h,s)).toBe(true);
    const realm=found('nwc',78);
    expect(saveRealm(0,realm,null,s)).toBe(true);
    deliver(supply,0,realm,'iron',s);
    deliver(supply,0,realm,'iron',s);
    expect(kingdom(readRealm(0,s)!).stock.iron).toBe(kingdom(realm).stock.iron+1);
    expect(loadHunter(s).inventory['Iron ingot']).toBe(0);
    expect(loadHunter(s).frontier).toEqual(supply.frontier);
  });
  it('renders actionable recipes and records all discovered species across regions',()=>{
    const s=storage();
    vi.stubGlobal('localStorage',s);
    const report=run({seen:FIELD_IDS,kills:{stonemaw:1},final:true});
    expect(settleFrontier(report)).toBe(true);
    expect(settleFrontier(run({map:'alpine',seen:['stonemaw']}))).toBe(true);
    const f=loadHunter().frontier!;
    expect(f.studies.stonemaw).toMatchObject({encounters:2,regions:['valley','alpine']});
    expect(Object.keys(fieldGuide)).toEqual(expect.arrayContaining(FIELD_IDS.slice()));
    for(const id of FIELD_IDS)expect(f.studies[id]).toBeDefined();
    const lodge=new FrontierLodge();
    const html=lodge.render();
    expect(html).toContain('Trail sling');
    expect(html).toContain('data-act="lodge-make"');
    expect(html).toContain('data-act="frontier-open"');
  });

  it('displays one selectable species crest on the lodge wall without extra draws or lost hunt stands',()=>{
    const scene=new Scene(),lodge=site('lodge');
    const gallery=new Homecoming({gr:{scene},terrain:{heightAt:()=>0}} as unknown as Game);
    const hearth=firstCamp();
    gallery.sync(hearth,['thornback']);
    const initial=(scene.children[0] as Mesh).geometry.getAttribute('position').count;
    for(const id of FIELD_IDS){
      gallery.sync(hearth,['thornback'],id);
      expect(scene.children).toHaveLength(1);
      const plaque=scene.children[0] as Mesh;
      const positions=plaque.geometry.getAttribute('position');
      expect(positions.count).toBeGreaterThan(initial);
      expect([...positions.array].every(Number.isFinite),id).toBe(true);
      const bounds=plaque.geometry.boundingBox!;
      expect(bounds.max.x).toBeCloseTo(lodge.x+9.16,1);
      expect(bounds.max.y).toBeLessThan(3.9);
      expect(bounds.min.y).toBeCloseTo(1.344);
      gallery.sync(hearth,['thornback'],id);
      expect(scene.children[0]).toBe(plaque);
    }
    gallery.sync(hearth,['thornback'],null);
    expect((scene.children[0] as Mesh).geometry.getAttribute('position').count).toBe(initial);
    gallery.dispose();
    expect(scene.children).toHaveLength(0);
  });
});
