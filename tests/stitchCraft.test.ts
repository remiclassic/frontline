import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Game } from '../src/Game';
import { Career, DEFAULT_LOOK, validStitchPurchases } from '../src/core/Career';
import { signaturesFor } from '../src/core/Celebrations';
import { armorFor, claim, collect, craft, dispatch, draft, skill, workshopHarvest } from '../src/core/Economy';
import { frontierRecipes } from '../src/core/FrontierForge';
import { freshFrontier } from '../src/core/FrontierLedger';
import { concludeHunt, forge, hunterLook, loadHunter, newHunter, saveHunter, validHunter } from '../src/core/Hunts';
import { benchRecipes, recipes } from '../src/core/Recipes';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { craftStitch, stitchRequirements } from '../src/core/StitchCraft';
import { stitches, stitchById, stitchesOf } from '../src/core/Stitches';
import { Crafting } from '../src/warcamp/Crafting';
import type { CraftTables } from '../src/warcamp/CraftTables';

function storage(career?:unknown){
  const db=new Map<string,string>();
  if(career)db.set('frontline.career.v1',JSON.stringify(career));
  return {
    get length(){return db.size;},
    key:(i:number)=>[...db.keys()][i]??null,
    getItem:(k:string)=>db.get(k)??null,
    setItem:(k:string,v:string)=>{db.set(k,v);},
    removeItem:(k:string)=>{db.delete(k);},
  };
}
afterEach(()=>vi.unstubAllGlobals());

describe('The Forty Stitches · crafting',()=>{
  it('lists every pattern exactly once at its bench, with no earnable or purchasable items',()=>{
    const guild=[...benchRecipes('smith'),...benchRecipes('tailor')].filter(r=>r.stitchId);
    const frontier=frontierRecipes.filter(r=>r.stitchId);
    expect(guild).toHaveLength(12);
    expect(frontier).toHaveLength(2);
    expect([...guild,...frontier].map(r=>r.stitchId).sort()).toEqual(
      stitches.filter(s=>s.route==='Craft').map(s=>s.id).sort());
    for(const r of guild){
      const s=stitchById(r.stitchId!)!;
      expect(r.cost).toEqual(s.cost);
      expect(r.xp).toBe(s.tier<3?10:20);
      expect(r.kind).toBe('stitch');
    }
    for(const id of ['','__proto__','05','27','12','S01','stitch-01']){
      expect(stitchRequirements(newHunter(),id)).not.toBe('');
      expect(craftStitch(newHunter(),id)).toBeNull();
    }
  });
  it('grants the two free lesson rewards at the same time as the original gear',()=>{
    const h=newHunter();
    const cape=craft(h,'rowancape',{autoEquip:false})!;
    const both=craft(cape,'sunbands')!;
    expect(cape.stitches?.owned).toEqual(['S01']);
    expect(both.stitches?.owned).toEqual(['S01','S02']);
    expect(both.works.owned).toEqual(['rowancape','sunbands']);
    expect(both.stitches?.fits).toEqual({});
    expect(both.inventory).toEqual(h.inventory);
    expect(validHunter(both)).toBe(true);
  });
  it.each(['02','20'])('unpins %s and grants the collector design on the thirtieth set in the same draft',id=>{
    const h=newHunter();
    h.xp=100;
    h.frontier=freshFrontier();
    h.frontier.stock={chitin:5,resin:4,silk:3};
    h.frontier.recovered={...h.frontier.stock};
    Object.assign(h.inventory,{'Iron ingot':4,Copper:2});
    const owned=stitches.filter(s=>s.slot===undefined&&s.id!==id&&s.id!=='40'&&s.route!=='Laurels').slice(0,29).map(s=>s.id);
    h.stitches={...stitchesOf(h),owned,pin:id};
    const result=craftStitch(h,id)!;
    expect(result.stitches?.pin).toBeUndefined();
    expect(result.stitches?.owned).toEqual([...owned,id,'40']);
    expect(h.stitches.owned).toHaveLength(29);
    expect(validHunter(result)).toBe(true);
  });

  it.each([['herb','cloth','01','Tailor'],['ore','ingot','02','Blacksmith']] as const)(
    'unlocks the %s starter after one gathering visit and one batch without overwriting a fitting',
    (source,refine,id,profession)=>{
      const h=craft(collect(newHunter(),source,'first')!.next,refine)!;
      const saved=structuredClone(h);
      expect(stitchRequirements(h,id)).toBe('');
      expect(hunterLook(DEFAULT_LOOK,h,undefined,'medic','stitch-'+id)).toMatchObject({
        helmet:'stitch-'+id,uniform:'stitch-'+id,gloves:'stitch-'+id,cape:'stitch-'+id});
      expect(craftStitch(h,id,100)).toBeNull();
      const result=craftStitch(h,id)!;
      expect(h).toEqual(saved);
      expect(result.stitches).toMatchObject({owned:[id],fits:{}});
      expect(result.works?.owned).toEqual([]);
      expect(armorFor(result,'medic')).toBeNull();
      expect(hunterLook(DEFAULT_LOOK,result,undefined,'medic')).toBe(DEFAULT_LOOK);
      expect(skill(result,profession)-skill(h,profession)).toBe(10);
      for(const [key,n] of Object.entries(stitchById(id)!.cost))
        expect(result.inventory[key]).toBe(h.inventory[key]-n);
      expect(craftStitch(result,id)).toBeNull();
      expect(craft(result,'stitch-'+id)).toBeNull();
      expect(validHunter(result)).toBe(true);
    });

  it('keeps a cancelled job free, validates the final untimed strike and redirects to the selected character',()=>{
    vi.stubGlobal('localStorage',storage());
    const h=craft(collect(newHunter(),'ore','first')!.next,'ingot')!;
    expect(saveHunter(h,newHunter())).toBe(true);
    const g={choice:{cls:'medic'},audio:{play:vi.fn(),kingdom:vi.fn(),deny:vi.fn()},
      input:{padActive:false},settings:{data:{reducedMotion:false}}} as unknown as Game;
    const panel={scrollTop:0,querySelector:()=>null} as unknown as HTMLElement;
    const session=new Crafting(g,{strike:vi.fn(),display:vi.fn()} as unknown as CraftTables);
    const act=(op:string,arg?:string)=>session.act(op,arg,panel);
    session.visit('smith');
    act('filter','Skins');
    expect(session.render()).toContain('Tin Kestrel');
    act('start');
    act('steady');
    for(const i of [1,2,0])act('hit',String(i));
    expect(session.cancel()).toBe(true);
    expect(loadHunter()).toEqual(h);
    act('start');
    act('steady');
    for(const i of [1,2,0,1])act('hit',String(i));
    expect(loadHunter().works?.xp.Blacksmith).toBe(30);
    expect(loadHunter().stitches?.owned).toEqual(['02']);
    expect(session.render()).toContain('data-camp="stitches:02:medic"');
  });

  it.each([['06','thornback',1],['07','frostfang',2],['08','stonemaw',2]] as const)(
    'requires the first %s Lodge fitting, then only the intended extra ordinary harvests',
    (id,beast,returns)=>{
      const r=recipes.find(q=>q.stitchId===id)!;
      const h=draft(newHunter());
      h.xp=250;
      h.works.xp[r.profession]=r.requires!;
      h.works.buildings[r.building!]=r.level!;
      Object.assign(h.inventory,{'Iron ingot':4,Cloth:4});
      const harvest=(player:ReturnType<typeof newHunter>)=>workshopHarvest(concludeHunt(player,beast,true,180,[1,1,1])).next;
      let hunter=harvest(h);
      expect(stitchRequirements(hunter,id)).toMatch(/Lodge/);
      expect(craftStitch(hunter,id)).toBeNull();
      hunter=forge(hunter,beast)!;
      for(let n=0;n<returns;n++){
        expect(craftStitch(hunter,id)).toBeNull();
        hunter=harvest(hunter);
      }
      const result=craftStitch(hunter,id,5)!;
      expect(result.equipped).toBe(beast);
      expect(result.stitches?.owned).toEqual([id]);
      expect(skill(result,r.profession)-skill(hunter,r.profession)).toBe(r.xp*(r.level===2?1.5:1.2)+5);
      expect(validHunter(result)).toBe(true);
    });

  it.each([['17','tidebreaker',1],['18','emberdrake',2],['19','stormwing',2]] as const)(
    'uses claimed cargo for %s and enforces the station and profession gates',
    (id,route,trips)=>{
      const r=recipes.find(q=>q.stitchId===id)!;
      let h=draft(newHunter());
      Object.assign(h.inventory,{Timber:3,Fish:2,Stone:6,Coal:4,'Scrap metal':6,Berries:4,Cloth:6,Silver:2,'Iron ingot':4});
      h.works.buildings[r.building!]=r.level!;
      h.works.xp[r.profession]=r.requires!;
      for(let i=0;i<trips;i++){
        const sent=dispatch(h,route,0,0)!;
        expect(craftStitch(sent,id)).toBeNull();
        h=claim(sent,route,120000)!.next;
      }
      h.works.buildings[r.building!]--;
      expect(craftStitch(h,id)).toBeNull();
      h.works.buildings[r.building!]++;
      h.works.xp[r.profession]--;
      expect(craftStitch(h,id)).toBeNull();
      h.works.xp[r.profession]++;
      expect(craftStitch(h,id)?.stitches?.owned).toEqual([id]);
    });

  it.each([['20',100,{chitin:5,resin:4,silk:3}],['29',450,{heart:1,fragment:3,relic:1,amber:4}]] as const)(
    'commissions %s only from banked Frontier stock at the required mastery',
    (id,xp,stock)=>{
      const h=newHunter();
      h.frontier=freshFrontier();
      h.xp=xp;
      h.inventory['Titan fragments']=50;
      expect(craftStitch(h,id)).toBeNull();
      h.frontier.stock={...stock};
      h.frontier.recovered={...stock};
      h.xp--;
      expect(stitchRequirements(h,id)).toContain(String(xp));
      h.xp++;
      expect(stitchRequirements(h,id)).toBe('');
      expect(craftStitch(h,id,5)).toBeNull();
      const result=craftStitch(h,id)!;
      expect(result.inventory).toEqual(h.inventory);
      expect(Object.values(result.frontier!.stock).every(n=>n===0)).toBe(true);
      expect(result.frontier!.recovered).toEqual(stock);
      expect(result.stitches?.owned).toEqual([id]);
      expect(validHunter(result)).toBe(true);
      expect(craftStitch(result,id)).toBeNull();
    });
});

describe('The Forty Stitches · Laurel purchases',()=>{
  it('pays the displayed prices once from the shared balance and restores, exports and resets them',()=>{
    const db=storage({totals:{matches:17,wins:1}}),career=new Career(db);
    expect(career.buySet('wildwood')).toBe(true);
    expect(career.buyCelebration(signaturesFor('fox')[1].id)).toBe(true);
    expect(career.laurels).toBe(1200);
    expect(career.buyStitch('05')).toBe(true);
    expect(career.laurels).toBe(900);
    expect(career.buyStitch('05')).toBe(false);
    expect(career.buyStitch('27')).toBe(true);
    expect(career.laurels).toBe(0);
    expect(career.buySet('dawn')).toBe(false);
    expect(career.buyCelebration(signaturesFor('fox')[2].id)).toBe(false);
    const other=storage();
    expect(importSaves(exportSaves(db),other).ok).toBe(true);
    const loaded=new Career(other);
    expect(loaded.data.stitchPurchases).toEqual(['05','27']);
    expect(loaded.laurels).toBe(0);
    loaded.reset();
    expect(new Career(other).data.stitchPurchases??[]).toEqual([]);
  });
  it('rejects stale or failed payments and non-purchasable entries without debiting Laurels',()=>{
    const db=storage({totals:{matches:3}}),career=new Career(db),stale=new Career(db);
    for(const id of ['27','01','S03','40','__proto__',''])expect(career.buyStitch(id)).toBe(false);
    expect(career.buyStitch('05')).toBe(true);
    expect(stale.buyStitch('05')).toBe(false);
    expect(stale.data.stitchPurchases).toBeUndefined();
    const broken=new Career({...db,getItem:()=>JSON.stringify({totals:{matches:3}}),setItem:()=>{throw Error('quota');}});
    expect(broken.buyStitch('05')).toBe(false);
    expect(broken.laurels).toBe(300);
  });
  it('repairs a damaged local list only after old purchases, rejects the same backup and preserves the target',()=>{
    const db=storage({totals:{matches:9},regalia:{owned:['wildwood'],equipped:{}},
      celebrations:{owned:[signaturesFor('fox')[1].id],equipped:{}},stitchPurchases:['27','05','05','S08']});
    const c=new Career(db);
    expect(c.data.stitchPurchases).toEqual(['05']);
    expect(c.laurels).toBe(50);
    expect(validStitchPurchases(c.data)).toBe(true);
    const old=storage({xp:42});
    expect(importSaves(exportSaves(db),old).ok).toBe(false);
    expect(new Career(old).data.xp).toBe(42);
  });
});
