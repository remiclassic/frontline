import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  buildingBenefit, capacity, claim, collect, consumeProvision, cooldown, craft, dispatch, donateOverflow, draft, equip, equipped,
  gather, medicineHealing, rankOf, requirements, skill, validWorks, workshopHarvest,
} from '../src/core/Economy';
import { deliver } from '../src/core/Deliveries';
import { HUNTER_KEY, concludeHunt, forge, loadHunter, newHunter, saveHunter, validHunter, wear } from '../src/core/Hunts';
import { recipes, type Cost } from '../src/core/Recipes';
import { found, readRealm, realmKey, saveRealm } from '../src/core/Realm';
import { exportSaves, importSaves } from '../src/core/SaveData';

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
const stocked=(items:Cost={})=>{
  const h=draft(newHunter());
  Object.assign(h.inventory,items);
  return h;
};
const recipe=(id:string)=>recipes.find(r=>r.id===id)!;
afterEach(()=>{vi.unstubAllGlobals();vi.restoreAllMocks();});

describe('Gathering and professions',()=>{
  it('saves one harvest per site cooldown and leaves the starter record untouched',()=>{
    const store=storage();
    vi.stubGlobal('localStorage',store);
    const clock=vi.spyOn(Date,'now').mockReturnValue(1000);
    expect(gather('wood','wood1')).toContain('+5 Timber');
    const first=loadHunter(store);
    expect(skill(first,'Lumberjack')).toBe(15);
    expect(rankOf(skill(first,'Lumberjack'))).toBe(2);
    expect(skill(first,'Miner')).toBe(0);
    expect(cooldown('wood1',30999,first.works)).toBe(1);
    expect(gather('wood','wood1')).toContain('30s');
    expect(loadHunter(store)).toEqual(first);
    expect(gather('wood','wood2')).toContain('Ironwood');
    clock.mockReturnValue(31000);
    expect(gather('wood','wood1')).toContain('Timber');
    expect(loadHunter(store).inventory.Timber).toBe(15);
    expect(first.inventory.Timber).toBe(5);
  });

  it('caps each stack independently and skips full rare drops without awarding empty visits',()=>{
    const h=stocked({Stone:49,Coal:50,'Iron ore':50,Copper:50,Silver:50,Gold:49,'Rare crystals':50});
    h.works.xp.Miner=150;
    const result=collect(h,'ore','ore1',100)!;
    expect(result.loot).toEqual({Stone:1,Gold:1});
    expect(result.next.inventory.Gold).toBe(capacity(h.works));
    expect(collect(result.next,'ore','ore2',100)).toBeNull();
    expect(result.next.works.counts.ore).toBe(1);
    expect(h.inventory.Gold).toBe(49);
  });

  it('applies crafted tools and training to later visits without consuming tools',()=>{
    const h=stocked({Timber:2,Stone:3});
    h.works.buildings.training=1;
    h.works.buildings.keep=2;
    const tool=craft(h,'axe')!;
    const {next,loot}=collect(tool,'wood','wood1',1)!;
    expect(loot).toMatchObject({Timber:7,Hardwood:3,Ironwood:1});
    expect(next.works.xp.Lumberjack).toBe(18);
    expect(cooldown('wood1',1,next.works)).toBe(15);
    expect(next.works.owned).toEqual(['axe']);
    expect(craft(next,'axe')).toBeNull();
  });
});

describe('Guild building benefits',()=>{
  it('gives every improvement a distinct total for each level',()=>{
    for(const {id} of recipes.filter(r=>r.kind==='build')){
      expect(buildingBenefit(id,0)).toBe('');
      expect(buildingBenefit(id,1),id).toMatch(/\d/);
      expect(buildingBenefit(id,2),id).toMatch(/\d/);
      expect(buildingBenefit(id,2),id).not.toBe(buildingBenefit(id,1));
    }
  });

  it.each([
    ['smith','ingot'],['tailor','cloth'],['workshop','copper'],['alchemist','oil'],
  ])('adds %s XP to training before rounding and leaves perfect-work XP flat',(id,job)=>{
    const r=recipe(job),h=stocked(r.cost);
    for(const [level,percent] of [[1,20],[2,50]]){
      h.works.buildings[id]=level;
      expect(buildingBenefit(id,level)).toBe('+'+percent+'% '+r.profession+' XP');
      const solo=craft(h,job)!;
      expect(skill(solo,r.profession)).toBe(Math.ceil(r.xp*(100+percent)/100));
    }
    h.works.buildings.training=2;
    const combined=craft(h,job,{bonusXp:5})!;
    expect(skill(combined,r.profession)).toBe(r.xp*2+5);
  });

  it.each([[1,1,25,18,120,35],[2,3,15,23,150,45]])('pays level %i bonuses on new work',(level,units,seconds,craftXp,huntXp,hp)=>{
    const h=stocked({Timber:4,Stone:3,Coal:2,'Iron ore':2,Copper:2});
    for(const id of Object.keys(h.works.buildings))h.works.buildings[id]=level;
    const wood=collect(h,'wood','wood1',0)!.next;
    expect(skill(wood,'Lumberjack')).toBe(craftXp);
    expect(cooldown('wood1',0,wood.works)).toBe(seconds);
    expect(buildingBenefit('keep',level)).toContain(seconds+'s');
    expect(craft(h,'planks')!.inventory.Planks).toBe(3+units);
    expect(craft(h,'ingot')!.inventory['Iron ingot']).toBe(4+units);
    expect(craft(h,'copper')!.inventory['Copper wire']).toBe(4+units);
    expect(dispatch(h,'emberdrake',1,0)!.works.journeys[0].loot).toEqual({
      Coal:6,'Ember scales':3+units,'Volcanic crystals':2+units,'Fire-resistant hide':2+units,
    });
    const hunt=workshopHarvest(concludeHunt(h,'thornback',true,90,[1,1,1]));
    expect(hunt.loot.Thornhide).toBe(2+units);
    expect(hunt.xp).toBe(huntXp);
    expect(medicineHealing[level]).toBe(hp);
    expect(buildingBenefit('clinic',level)).toContain(hp+' HP');
  });
});

describe('Manufacturing and equipment',()=>{
  it('gates construction on skill, doubles the second cost and increases production and storage',()=>{
    const h=stocked({Timber:30,Stone:12,Planks:15});
    expect(craft(h,'warehouse')).toBeNull();
    const mill=craft(h,'mill')!;
    expect(requirements(mill,recipe('mill')).cost).toEqual({Timber:10});
    const upgraded=craft(mill,'mill')!;
    expect(craft(upgraded,'mill')).toBeNull();
    const boards=craft(upgraded,'planks')!;
    expect(boards.inventory.Planks).toBe(21);
    const first=craft(boards,'warehouse')!;
    expect(capacity(first.works)).toBe(75);
    const second=craft(first,'warehouse')!;
    expect(capacity(second.works)).toBe(100);
    expect(second.inventory.Planks).toBe(6);
    second.inventory.Planks=98;
    expect(craft(second,'planks')).toBeNull();
  });

  it('crafts Rare Thornback Armor from the example quantities, charging once and switching lodge outfits',()=>{
    const harvest=concludeHunt(newHunter(),'thornback',true,90,[1,1,1]);
    const h=forge(harvest.next,'thornback')!;
    Object.assign(h.inventory,{Thornhide:12,'Iron ingot':20,'Forest resin':6,Leather:15,Stone:4});
    expect(craft(h,'thornback')).toBeNull();
    const smith=craft(h,'smith')!;
    expect(recipe('thornback')).toMatchObject({name:'Thornback Armor',rarity:'Rare'});
    const set=craft(smith,'thornback')!;
    expect(set.inventory).toMatchObject({Thornhide:4,'Iron ingot':8,'Forest resin':2,Leather:9});
    expect(set.equipped).toBeNull();
    expect(equipped(set.works,'thornback')).toBe(true);
    expect(craft(set,'thornback')).toBeNull();
    expect(wear(set,'thornback')!.works?.armor).toBeNull();
    expect(equip(set,'thornback')!.works.armor).toBeNull();
    expect(smith.equipped).toBe('thornback');
    expect(validHunter(set)).toBe(true);
  });

  it('equips cosmetic pieces separately and consumes packed hunt supplies exactly once',()=>{
    const h=stocked({Cloth:2,Flax:3,'Medicinal herbs':2});
    const dressed=craft(craft(h,'hood')!,'gloves')!;
    expect(dressed.works.gear).toEqual({head:'hood',hands:'gloves'});
    expect(equip(dressed,'goggles')).toBeNull();
    expect(equip(dressed,'hood')!.works.gear).toEqual({hands:'gloves'});
    const food=craft(dressed,'medicine')!;
    expect(consumeProvision(food)).toBeNull();
    const packed=equip(food,'medicine')!;
    const used=consumeProvision(packed)!;
    expect(used.id).toBe('medicine');
    expect(used.next.works.meals.medicine).toBe(0);
    expect(consumeProvision(used.next)).toBeNull();
    expect(equip(used.next,'medicine')).toBeNull();
  });

  it('only credits extra parts and mastery for successful hunts',()=>{
    const h=stocked();
    h.works.owned.push('kit');
    h.works.buildings.hall=2;
    h.works.buildings.training=1;
    const lost=workshopHarvest(concludeHunt(h,'thornback',false,90,[1,1,1]));
    expect(lost.loot).toEqual({});
    expect(lost.next.inventory).toEqual(h.inventory);
    const won=workshopHarvest(concludeHunt(h,'thornback',true,90,[1,1,1]));
    expect(won.loot).toMatchObject({Thornhide:6,Tusks:2,Ironwood:2});
    expect(won.loot['Forest resin']).toBeGreaterThan(0);
    expect(won.next.inventory).toMatchObject(won.loot);
    expect(skill(won.next,'Hunter')).toBe(120);
  });
});

describe('Expeditions and storage',()=>{
  it('pays for travel once, reserves a leader and keeps expedition meals out of hunts',()=>{
    const h=stocked({Timber:12,Fish:6,Berries:2,Roots:2,Stone:3,Coal:2,Hardwood:2,Planks:3,'Scrap metal':7});
    const rack=craft(craft(h,'workshop')!,'rack')!;
    expect(rack.works.vehicle).toBe('rack');
    const ready=equip(craft(rack,'bread')!,'bread')!;
    expect(consumeProvision(ready)).toBeNull();
    const sent=dispatch(ready,'tidebreaker',0,10)!;
    expect(sent.inventory).toMatchObject({Timber:5,Fish:4});
    expect(sent.works.meals.bread).toBe(0);
    expect(dispatch(sent,'emberdrake',1,10)).toBeNull();
    sent.works.buildings.barracks=1;
    expect(dispatch(sent,'emberdrake',0,10)).toBeNull();
    expect(dispatch(sent,'tidebreaker',1,10)).toBeNull();
    expect(dispatch(sent,'emberdrake',1,10)?.works.journeys).toHaveLength(2);
    expect(claim(sent,'tidebreaker',96009)).toBeNull();
    const result=claim(sent,'tidebreaker',96010)!;
    expect(result.loot).toMatchObject({Fish:12,Timber:2,'Ocean scales':3,'Aquatic crystals':2,'Leviathan pearls':2});
    expect(result.next.inventory).toMatchObject({Fish:16,Timber:7});
    expect(claim(result.next,'tidebreaker',96011)).toBeNull();
  });
  it('lets a scout donate only the unclaimable balance after returning',()=>{
    const home=draft(newHunter());
    Object.assign(home.inventory,{Timber:4,Fish:4});
    const sent=dispatch(home,'tidebreaker',1,0)!;
    expect(donateOverflow(sent,'tidebreaker',120000)).toBeNull();
    for(const name of Object.keys(sent.works.journeys[0].loot))sent.inventory[name]=50;
    expect(donateOverflow(sent,'tidebreaker',119999)).toBeNull();
    expect(claim(sent,'tidebreaker',120000)).toBeNull();
    const donated=donateOverflow(sent,'tidebreaker',120000)!;
    expect(donated.works.journeys).toEqual([]);
    expect(donated.inventory).toEqual(sent.inventory);
    expect(sent.works.journeys.length).toBe(1);
  });

  it('holds cargo that did not fit, then lets you claim only the remainder',()=>{
    const h=stocked({Stone:3,Coal:50,Roots:2,'Fish oil':1,Wildflowers:1});
    h.works.buildings.lab=2;
    h.works.buildings.alchemist=1;
    const sent=dispatch(equip(craft(h,'tonic')!,'tonic')!,'emberdrake',1,0)!;
    expect(sent.works.journeys[0].returnAt).toBe(60000);
    const first=claim(sent,'emberdrake',60000)!;
    expect(first.loot).toMatchObject({Coal:2,'Ember scales':6});
    expect(first.next.works.journeys[0].loot).toEqual({Coal:4});
    expect(claim(first.next,'emberdrake',70000)).toBeNull();
    first.next.inventory.Coal-=4;
    const last=claim(first.next,'emberdrake',70001)!;
    expect(last.loot).toEqual({Coal:4});
    expect(last.next.works.journeys).toEqual([]);
  });

  it('preserves old lodge saves and round-trips workshops and journeys through backups',()=>{
    const a=storage(),b=storage();
    const legacy=concludeHunt(newHunter(),'thornback',true,90,[1,1,1]).next;
    expect(legacy.works).toBeUndefined();
    expect(saveHunter(legacy,newHunter(),a)).toBe(true);
    expect(importSaves(exportSaves(a),b).ok).toBe(true);
    expect(loadHunter(b)).toEqual(legacy);
    const ore=collect(legacy,'ore','ore1',100)!.next;
    const sent=dispatch(ore,'emberdrake',2,100)!;
    expect(saveHunter(sent,legacy,b)).toBe(true);
    expect(saveHunter(ore,legacy,b)).toBe(false);
    expect(importSaves(exportSaves(b),a).ok).toBe(true);
    expect(loadHunter(a)).toEqual(sent);
    const w=sent.works;
    expect(validWorks({...w,gear:{feet:'hood'}})).toBe(false);
    expect(validWorks({...w,packed:'medicine'})).toBe(false);
    expect(validWorks({...w,owned:['rod','rod']})).toBe(false);
    expect(validWorks({...w,buildings:{...w.buildings,mill:3}})).toBe(false);
    expect(validWorks({...w,xp:{Cook:-1}})).toBe(false);
    const trip=w.journeys[0];
    for(const loot of [{},{Coal:0},{'Unknown cargo':2}] as Cost[]){
      expect(validWorks({...w,journeys:[{...trip,loot}]})).toBe(false);
    }
    expect(validWorks({...w,buildings:{...w.buildings,barracks:1},
      journeys:[trip,{...trip,route:'stormwing'}]})).toBe(false);
    b.setItem(HUNTER_KEY,JSON.stringify({...sent,works:{...w,vehicle:'rack'}}));
    expect(importSaves(exportSaves(b),a).ok).toBe(false);
    expect(loadHunter(a)).toEqual(sent);
  });
});

describe('Campaign deliveries',()=>{
  function ready(){
    const store=storage(),h=stocked({Planks:6}),r=found('nwc',42);
    expect(saveHunter(h,newHunter(),store)).toBe(true);
    expect(saveRealm(0,r,null,store)).toBe(true);
    return {store,h,r};
  }
  it('exchanges materials for campaign stock and refuses stale or full destinations',()=>{
    const {store,h,r}=ready();
    deliver(h,0,r,'timber',store);
    expect(loadHunter(store).inventory.Planks).toBe(3);
    const paid=readRealm(0,store)!;
    expect(paid.kingdom!.stock.timber).toBe(r.kingdom!.stock.timber+1);
    deliver(loadHunter(store),0,r,'timber',store);
    expect(loadHunter(store).inventory.Planks).toBe(3);
    const full=structuredClone(paid);
    full.kingdom!.stock.timber=12;
    expect(saveRealm(0,full,paid,store)).toBe(true);
    deliver(loadHunter(store),0,full,'timber',store);
    expect(loadHunter(store).inventory.Planks).toBe(3);
    expect(readRealm(0,store)).toEqual(full);
  });
  it('refunds our own debit if the campaign save fails after the inventory write',()=>{
    const {store,h,r}=ready(),write=store.setItem;
    const writes:string[]=[];
    store.setItem=(key,value)=>{
      writes.push(key);
      if(key===realmKey(0))throw Error('Storage full');
      write(key,value);
    };
    deliver(h,0,r,'timber',store);
    expect(writes).toEqual([HUNTER_KEY,realmKey(0),HUNTER_KEY]);
    expect(loadHunter(store)).toEqual(h);
    expect(readRealm(0,store)).toEqual(r);
  });
  it('never rolls a concurrent inventory update back to the displayed snapshot',()=>{
    const {store,h,r}=ready(),write=store.setItem;
    const other=stocked({Planks:9});
    store.setItem=(key,value)=>{
      if(key===realmKey(0)){write(HUNTER_KEY,JSON.stringify(other));return;}
      write(key,value);
    };
    deliver(h,0,r,'timber',store);
    expect(loadHunter(store)).toEqual(other);
    expect(readRealm(0,store)).toEqual(r);
  });
});
