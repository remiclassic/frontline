import { describe, expect, it } from 'vitest';
import { WEAPONS } from '../src/config';
import { arsenal, arsenalItem, familyIds } from '../src/core/Arsenal';
import { POWERS, type PowerId } from '../src/sim/Powers';
import {
  canRoll, compatible, generateItem, MAKERS, MAX_UPGRADE, MODS, NAMED, RARITIES,
  RARITY_WEIGHTS, scoreOf, SETS, SKILL_VARIANTS, SPECS, SPEC_CAP, statCap, STAT_CAPS, STATS,
  validItem,
} from '../src/loot/Catalog';
import { buildStats, itemStats, weaponStats } from '../src/loot/Build';
import { recipes, salvage, vendor } from '../src/loot/Economy';
import { BACKUP_KEY, decodeProfile, LOCKER_KEY, newProfile, readProfile, transact, validProfile } from '../src/loot/Store';
import { createLootLab } from '../src/dev/LootLab';
import { SLOTS, type Item, type RollOptions } from '../src/loot/Types';

function roll(options:Partial<RollOptions>={}){
  return generateItem({id:'test-1',source:'Test',seed:350,level:9,...options});
}
function load(...items:Item[]){
  const p=newProfile('test');
  p.items=items;
  for(const item of items)if(item.slot!=='mod')p.equipped[item.slot]=item.id;
  return p;
}

describe('Deterministic loot catalogue',()=>{
  it('migrates stale derived fields across pack, stash and unclaimed gear without rerolling or writing on read',()=>{
    const expected=newProfile('retune');
    const [weapon,armor]=expected.items;
    expected.equipped.primary=weapon.id;
    weapon.upgrade=3;
    weapon.calibrated=0;
    weapon.affixes[0]={stat:'dmg',value:statCap(weapon,'dmg')};
    weapon.score=scoreOf(weapon);
    armor.stash=true;
    expected.pending.push(roll({id:'retune-'+expected.next++,named:'worldbreaker',level:1}));
    const previous=structuredClone(expected);
    for(const i of [...previous.items,...previous.pending]){
      i.name='Retired name';
      i.description='Previous catalogue copy';
      i.score+=15;
      i.value+=123;
    }
    expect(validProfile(previous)).toBe(false);
    const raw=JSON.stringify(previous);
    expect(decodeProfile(raw)).toEqual(expected);
    const data=new Map([[LOCKER_KEY,'{'],[BACKUP_KEY,raw]]);
    const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
    expect(readProfile(store)).toEqual(expected);
    expect(data.get(LOCKER_KEY)).toBe('{');
    expect(data.get(BACKUP_KEY)).toBe(raw);
    const sale=transact({type:'sell',id:armor.id},expected.revision,store);
    expect(sale.ok).toBe(true);
    expect(sale.profile.credits).toBe(expected.credits+armor.value);
    const saved=JSON.parse(data.get(LOCKER_KEY)!);
    expect(validProfile(saved)).toBe(true);
    expect(saved.items[0]).toEqual(weapon);
    expect(saved.pending).toEqual(expected.pending);
  });

  it('never migrates invalid rolls, ownership, slot links, malformed cached values or future saves',()=>{
    const p=newProfile('retune');
    p.items[0].description='Previous text';
    const decode=(changes:Record<string,unknown>)=>decodeProfile(JSON.stringify({...p,...changes}));
    for(const invalid of [
      {maker:'missing'}, {baseId:'toString'}, {id:'another-1'}, {slot:'head'}, {named:'ironfang'},
      {affixes:[{stat:'dmg',value:999}]}, {affixes:[{stat:'shield',value:1}]},
      {value:-10}, {score:'200'}, {description:null}, {name:{}}
    ])expect(decode({items:[{...p.items[0],...invalid},...p.items.slice(1)]})).toBeUndefined();
    expect(decode({equipped:{primary:p.items[1].id}})).toBeUndefined();
    expect(decode({pending:[p.items[0]]})).toBeUndefined();
    expect(decode({version:2})).toBeUndefined();
  });

  it('migrates old blades in builds, stash and overflow while leaving pistol choices untouched',()=>{
    const expected=newProfile('heritage');
    const add=(baseId:string)=>roll({id:'heritage-'+expected.next++,baseId,level:1,rarity:2});
    const weapon=add('sabre'),sidearm=add('silverclaw'),blade=add('briar');
    blade.stash=true;
    expected.items.push(weapon,sidearm,blade);
    expected.pending.push(add('timber'));
    expected.equipped={primary:expected.items[0].id,melee:weapon.id};
    expected.loadouts.Captain={equipped:{...expected.equipped},mods:{},specs:{}};
    expected.loadouts.Scout={equipped:{secondary:sidearm.id},mods:{},specs:{}};
    const old=structuredClone(expected);
    for(const item of [...old.items,...old.pending])if(item.slot==='melee')item.slot='secondary';
    for(const {equipped} of [old,old.loadouts.Captain]){
      equipped.secondary=equipped.melee;
      delete equipped.melee;
    }
    expect(decodeProfile(JSON.stringify(old))).toEqual(expected);
    old.equipped.melee=sidearm.id;
    expect(decodeProfile(JSON.stringify(old))).toBeUndefined();
  });

  it('replays all slots from an acquisition seed, with a separate instance ID',()=>{
    for(const slot of SLOTS){
      const item=roll({slot,minRarity:2});
      expect(item.slot).toBe(slot);
      expect(item.rarity).toBeGreaterThanOrEqual(2);
      expect(roll({slot,minRarity:2,id:'another'})).toEqual({...item,id:'another'});
      expect(validItem(JSON.parse(JSON.stringify(item)))).toBe(true);
    }
    expect(new Set(RARITIES.map(r=>r.icon)).size).toBe(7);
    expect(new Set(Object.values(MAKERS).map(m=>m.chime)).size).toBe(8);
    expect(()=>roll({kind:'armor',family:'sniper'})).toThrow();
    expect(()=>roll({slot:'primary',family:'melee'})).toThrow();
    expect(()=>roll({slot:'secondary',family:'melee'})).toThrow();
    expect(()=>roll({slot:'melee',family:'pistol'})).toThrow();
    expect(()=>roll({baseId:'emberwake'})).toThrow();
  });

  it('supports every arsenal entry including melee and hunt equipment',()=>{
    for(const family of familyIds)expect(arsenalItem(roll({family}).baseId)?.family).toBe(family);
    for(const a of arsenal){
      const i=roll({baseId:a.id,rarity:6});
      expect(i.slot).toBe(a.slot==='hunt'?'primary':a.slot);
      const weapon=weaponStats(i);
      const def=WEAPONS[a.id];
      expect(weapon.id).toBe(a.id);
      expect(weapon.modes).not.toBe(def.modes);
      expect(weapon.dmg).toBeGreaterThan(def.dmg);
      expect(weapon.rpm).toBeGreaterThanOrEqual(def.rpm);
      if(a.family==='melee'){
        expect([weapon.mag,weapon.reserve,weapon.reload]).toEqual([1,0,0]);
        expect(i.affixes.some(t=>['reload','mag','accuracy','recoil','reserve'].includes(t.stat))).toBe(false);
      }
      expect(validItem(i)).toBe(true);
    }
  });

  it('keeps named items exclusive to explicit grants and validates immutable fields',()=>{
    for(const [named,n] of Object.entries(NAMED)){
      const i=roll({named});
      expect(i).toMatchObject({name:n.name,slot:n.slot,rarity:n.rarity,description:n.description});
      expect(validItem(i)).toBe(true);
      for(const changes of [{name:'Edited'},{score:i.score+1},{value:i.value+1},{maker:'__proto__'},
        {seed:-1},{upgrade:MAX_UPGRADE+1},{named:undefined},{slot:'skill1'},{calibrated:i.affixes.length}])
        expect(validItem({...i,...changes})).toBe(false);
    }
    const i=roll({baseId:'rifle',rarity:4});
    i.affixes[0].value=statCap(i,i.affixes[0].stat);
    i.upgrade=MAX_UPGRADE;
    i.score=scoreOf(i);
    expect(validItem(i)).toBe(true);
    i.affixes[0].value++;
    i.score=scoreOf(i);
    expect(validItem(i)).toBe(false);
    i.affixes[0]={...i.affixes[1]};
    i.score=scoreOf(i);
    expect(validItem(i)).toBe(false);
  });

  it('allows a legal recalibration while rejecting incompatible library entries',()=>{
    const item=roll({baseId:'briar',rarity:2});
    const stat=STATS.find(s=>canRoll(item,s)&&!item.affixes.some(a=>a.stat===s))!;
    item.calibrated=0;
    item.affixes[0]={stat,value:statCap(item,stat)};
    item.score=scoreOf(item);
    expect(validItem(item)).toBe(true);
    item.affixes[0]={stat:'mag',value:1};
    expect(validItem(item)).toBe(false);
    expect(validItem(null)).toBe(false);
    expect(validItem({})).toBe(false);
  });
});

describe('Build resolution',()=>{
  it('compares exact values to stock and never changes the global definition',()=>{
    const weapon=roll({baseId:'rifle'});
    const p=load(weapon);
    const bonuses={...buildStats(p,{competitive:true}),dmg:10,rpm:5,mag:20,reserve:10,range:10,reload:10,recoil:25,accuracy:25};
    const base=structuredClone(WEAPONS.rifle);
    const actual=weaponStats(weapon,bonuses);
    expect(actual.dmg).toBeCloseTo(33);
    expect(actual.rpm).toBeCloseTo(651);
    expect(actual.mag).toBe(36);
    expect(actual.reserve).toBe(165);
    expect(actual.range).toBeCloseTo(99);
    expect(actual.reload).toBeCloseTo(base.reload/1.1);
    expect(actual.hip).toBeCloseTo(.75*base.hip);
    expect(actual.ads).toBeCloseTo(.75*base.ads);
    expect(actual.recoil).toBe(.75);
    expect(WEAPONS.rifle).toEqual(base);
    expect(weaponStats(WEAPONS.emberwake,bonuses).reserve).toBe(0);
    expect(weaponStats(WEAPONS.shatterbell,bonuses).mag).toBe(WEAPONS.shatterbell.mag);
  });

  it('checks sockets, isolates equipped hands and applies both sides of a mod trade-off',()=>{
    const rifle=roll({baseId:'rifle'}), blade=roll({id:'test-2',baseId:'briar'});
    for(const baseId of Object.keys(MODS)){
      const mod=roll({baseId});
      expect(arsenal.some(a=>compatible(roll({baseId:a.id}),mod))).toBe(true);
      expect(compatible(blade,mod)).toBe(baseId==='module');
    }
    const magazine=roll({id:'test-3',kind:'mod',baseId:'magazine',rarity:0});
    const pistol=roll({id:'test-4',baseId:'pistol'});
    const p=load(rifle,blade,magazine,pistol);
    const before=weaponStats(rifle,buildStats(p));
    p.mods[rifle.id]=[magazine.id];
    const stats=buildStats(p), after=weaponStats(rifle,stats);
    expect(after.mag).toBeGreaterThan(before.mag);
    expect(after.reload).toBeGreaterThan(before.reload);
    expect(buildStats(p,{weapon:'secondary'})).toEqual(itemStats(pistol));
    expect(buildStats(p,{weapon:'melee'})).toEqual(itemStats(blade));
    p.mods[rifle.id].push(magazine.id);
    expect(buildStats(p)).toEqual(stats);
    expect(Object.values(buildStats(p,{weapon:null})).every(n=>n===0)).toBe(true);
  });

  it('applies only the matching skill module and prevents irrelevant rolls',()=>{
    for(const baseId of Object.keys(POWERS) as PowerId[]){
      const i=roll({kind:'skill',baseId,rarity:5});
      const p=load(i);
      expect(validItem(i)).toBe(true);
      expect(i.description).toContain('Two charges');
      expect(SKILL_VARIANTS[baseId]).toBeTruthy();
      expect(canRoll(i,'radius')).toBe(['echo','roots','mending','sentry','bulwark','rally','tracker','jammer','cache'].includes(baseId));
      expect(canRoll(i,'skillPower')).toBe(['bramble','spring','mending','sentry','bulwark','rally','cache'].includes(baseId));
      expect(buildStats(p).duration).toBe(0);
      const before=buildStats(p,{power:baseId});
      expect(before.duration).toBeGreaterThan(0);
      i.upgrade=3;
      expect(buildStats(p,{power:baseId}).duration).toBe(before.duration+3);
    }
  });

  it('grants exactly the cumulative two-, three- and four-piece thresholds',()=>{
    for(const [set,track] of Object.entries(SETS)){
      const pieces=(['head','chest','gloves','boots','legs'] as const).map((slot,n)=>roll({slot,set,id:'set-'+n,rarity:0}));
      for(let count=1;count<=5;count++){
        const equipped=pieces.slice(0,count), stats=buildStats(load(...equipped));
        for(const stat of STATS){
          const base=equipped.reduce((sum,item)=>sum+itemStats(item)[stat],0);
          const bonus=track.bonuses.slice(0,count-1).reduce((sum,b)=>sum+(b[stat]??0),0);
          expect(stats[stat]).toBe(Math.min(STAT_CAPS[stat],base+bonus));
        }
      }
    }
  });

  it('caps a mixed build and normalizes competitive play',()=>{
    const pieces=SLOTS.map((slot,n)=>roll({slot,id:'gear-'+n,rarity:4,level:50}));
    for(const i of pieces){i.upgrade=MAX_UPGRADE;i.score=scoreOf(i);}
    const p=load(...pieces);
    for(const [id,spec] of Object.entries(SPECS)){
      expect(spec.bonuses.length).toBe(SPEC_CAP);
      p.specs[id]=SPEC_CAP;
    }
    const stats=buildStats(p);
    for(const key of STATS)expect(stats[key]).toBeLessThanOrEqual(STAT_CAPS[key]);
    expect(stats.vehiclePower).toBeGreaterThan(0);
    expect(stats.mechPower).toBeGreaterThan(0);
    expect(stats.armor).toBe(STAT_CAPS.armor);
    expect(Object.values(buildStats(p,{competitive:true})).every(n=>n===0)).toBe(true);
  });
});

describe('Loot distribution and economy',()=>{
  it('previews without writes and exercises the dev grant path through the real store',()=>{
    const data=new Map<string,string>();
    const lab=createLootLab({getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,v);}});
    const original=lab.weights(0);
    try{
      expect(()=>lab.setWeights(0,original.map(()=>0))).toThrow();
      lab.setWeights(0,[0,0,0,10,0,0,0]);
      lab.setWeights('kinds',[0,0,0,0,0,10]);
      const options={seed:107};
      const sample=lab.sample(100,options);
      expect(sample.kinds).toEqual([0,0,0,0,0,100]);
      expect(sample.tiers).toEqual([0,0,0,100,0,0,0]);
      const preview=lab.preview(options);
      expect(data.size).toBe(0);
      const granted=lab.spawn(options);
      expect(granted.ok).toBe(true);
      expect(granted.profile.items.at(-1)).toEqual(preview.item);
      expect(lab.progress(-1).ok).toBe(false);
      const award=lab.progress(100,50,2);
      expect(award.profile.xp).toBe(100);
      expect(award.profile.credits).toBe(250);
      expect(award.profile.materials.alloy).toBe(2);
      expect(lab.preview({named:'ironfang'}).weapon?.id).toBe('rifle');
    }finally{lab.reset();}
    expect(lab.weights(0)).toEqual(original);
  });

  it('prevents arbitrage at every level on crafted and vendor equipment',()=>{
    const profile=newProfile('pricing');
    for(let n=0;n<50;n++){
      profile.xp=100*n+5*n*(n-1);
      for(const offer of [...recipes(profile),...vendor(profile)])if(offer.item){
        expect(offer.item.value).toBeLessThan(offer.cost.credits!);
        expect(validItem(offer.item)).toBe(true);
      }
    }
  });

  it('simulates 100,000 drops over four risk bands and checks calibrated odds and economy',()=>{
    const count=25000, means:number[]=[];
    const names=new Set<string>(), weapons=new Set<string>(), makers=new Set<string>();
    const summary=[];
    for(const [risk,weights] of RARITY_WEIGHTS.entries()){
      expect(weights.reduce((a,b)=>a+b,0)).toBe(10000);
      const tiers=Array<number>(RARITIES.length).fill(0);
      let credits=0,scrap=0;
      for(let n=0;n<count;n++){
        const seed=risk*count+n;
        const item=roll({seed,level:25,id:'sim-'+seed,risk});
        if(!validItem(item)||item.named||item.affixes.some(a=>!canRoll(item,a.stat)))
          throw new Error('Invalid procedural drop at seed '+seed);
        tiers[item.rarity]++;
        names.add(item.name);
        makers.add(item.maker);
        if(item.kind==='weapon')weapons.add(item.baseId);
        credits+=item.value;
        scrap+=salvage(item).scrap!;
      }
      for(const [tier,weight] of weights.entries()){
        const probability=weight/10000;
        const error=Math.abs(tiers[tier]-probability*count);
        expect(error).toBeLessThanOrEqual(5*Math.sqrt(count*probability*(1-probability)));
      }
      means.push(credits/count);
      expect(scrap/count).toBeGreaterThan(1);
      expect(credits/count).toBeLessThan(55);
      summary.push({risk,tiers,meanCredits:credits/count,meanScrap:scrap/count});
    }
    expect(means).toEqual([...means].sort((a,b)=>a-b));
    expect(names.size).toBeGreaterThan(4000);
    expect(weapons.size).toBe(arsenal.length);
    expect(makers.size).toBe(8);
    console.info('100,000 validated drops',JSON.stringify(summary),names.size,'distinct names');
  });
});
