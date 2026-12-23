import { describe, expect, it } from 'vitest';
import { arsenal } from '../src/core/Arsenal';
import { fieldNotes } from '../src/core/FrostfallSave';
import { generateItem, RARITIES, SKILL_VARIANTS } from '../src/loot/Catalog';
import { acquire, applyAction, recipes, roll, vendor } from '../src/loot/Economy';
import { newProfile } from '../src/loot/Store';
import { lockerView } from '../src/ui/Locker';
import { art } from '../src/ui/LockerArt';
import { freshView, pages, type LockerPage } from '../src/ui/LockerCommon';
import { inspect, inventoryItems } from '../src/ui/LockerGear';

describe('Field locker',()=>{
  it('lists and filters a separate melee slot beside the primary and sidearm',()=>{
    const p=newProfile('blades');
    for(const baseId of ['silverclaw','sabre']){
      const item=roll(p,'Field rewards',baseId,{baseId,rarity:1});
      acquire(p,item);
      applyAction(p,{type:'equip',id:item.id});
    }
    const view=freshView('inventory');
    expect(inventoryItems(p,{...view,status:'slot-melee'}).map(i=>i.baseId)).toEqual(['sabre']);
    expect(inventoryItems(p,{...view,status:'slot-secondary'}).map(i=>i.baseId)).toEqual(['silverclaw']);
    expect(lockerView(p,freshView('build'))).toContain('Melee ·');
    expect(lockerView(p,{...view,selected:p.equipped.melee!})).toContain('Unequip · Melee');
  });
  it('links a Frostfall report to the current item without reissuing or changing it',()=>{
    const p=newProfile('tester');
    const view={...freshView('records'),selected:'frostfall'};
    const render=()=>lockerView(p,view);
    expect(render()).toContain('Choose Frostfall at the War Table');
    const item=roll(p,'Frostfall · Finch Infirmary','receipt',{kind:'armor'});
    acquire(p,item);
    const gear={...item,id:'ff-1-aid'};
    const find={id:gear.id,gear,name:gear.name,value:gear.value,rarity:gear.rarity};
    p.frostfall={version:1,runs:1,revision:1,records:[fieldNotes.aid],rep:1,report:{
      result:'extracted',mission:'watch',completed:true,secured:[find],lost:[],time:80,distance:70,kills:0,
      value:item.value,xp:47,credits:45,rep:1,
    }};
    const copy=structuredClone(p);
    expect(render()).toContain('Night shift');
    expect(render()).toContain('1 record found');
    expect(render()).toContain('Recovered records');
    expect(render()).toContain('&quot;item&quot;:&quot;'+item.id+'&quot;');
    expect(p).toEqual(copy);
    const stored=p.items.pop()!;
    stored.stash=true;
    p.items.push(stored);
    expect(render()).toContain('View in stash');
    p.pending.push(p.items.pop()!);
    expect(render()).toContain('Waiting to claim');
    p.pending=[];
    expect(render()).toContain('No longer stored');
    p.frostfall.death={x:0,y:8,z:-160,items:[find],expires:Date.now()+30000};
    expect(render()).toContain('Hollow Streets');
    p.frostfall.death.expires=1;
    expect(render()).not.toContain('Lost pack');
  });

  it('renders all tabs, roles, equipment and recipes without mutating the save',()=>{
    const profile=newProfile('tester');
    const copy=structuredClone(profile);
    for(const key of Object.keys(pages) as LockerPage[]){
      const html=lockerView(profile,freshView(key));
      expect(html).toContain('Field locker');
      expect(html).toContain('data-page="'+key+'"');
      expect(html.match(/.{0,60}(?:undefined|NaN).{0,60}/g),key).toBeNull();
    }
    for(const o of [...recipes(profile),...vendor(profile)]){
      if(!o.item)continue;
      expect(art(o.item,true)).toContain('<svg');
      expect(inspect(profile,o.item,o.item.slot==='mod'?undefined:o.item.slot).match(/.{0,60}(?:undefined|NaN).{0,60}/g),o.id).toBeNull();
    }
    expect(profile).toEqual(copy);
  });
  it('includes icon and name for every rarity and an illustration per arsenal entry',()=>{
    const p=newProfile('art');
    arsenal.forEach((a,index)=>{
      const rarity=index%RARITIES.length;
      const i=generateItem({id:'i'+index,level:4,seed:72,kind:'weapon',baseId:a.id,rarity,source:'test'});
      p.items=[i];
      const html=lockerView(p,freshView('inventory'));
      expect(html).toContain(RARITIES[rarity].icon);
      expect(html).toContain(RARITIES[rarity].name);
      expect(html).toContain('arsenal-art');
      expect(html).not.toMatch(/undefined|NaN/);
    });
  });
  it('combines search, category, tag, rarity, ordering and storage filters',()=>{
    const p=newProfile('filter');
    const [first,body]=p.items;
    const copy=roll(p,'Field rewards','copy',{kind:'weapon',baseId:first.baseId,rarity:6});
    acquire(p,copy);
    const v=freshView('inventory');
    v.status='duplicate';v.sort='score';v.filter='weapon';
    expect(inventoryItems(p,v)).toEqual([copy,first]);
    v.rarity='r6';v.query='field REWARDS';
    expect(inventoryItems(p,v)).toEqual([copy]);
    applyAction(p,{type:'favorite',id:body.id});
    expect(inventoryItems(p,{...freshView('inventory'),status:'favorite'})).toEqual([body]);
    applyAction(p,{type:'stash',id:copy.id});
    expect(inventoryItems(p,v)).toEqual([]);
    expect(inventoryItems(p,{...v,page:'stash'})).toEqual([{...copy,stash:true}]);
    v.query='"><img src=x onerror=alert(1)>';
    expect(lockerView(p,v)).not.toContain('<img');
  });
  it('keeps signature finds separate from ordinary rolls of the same design',()=>{
    const p=newProfile('signatures');
    const first=roll(p,'Hunts','first',{named:'ironfang'});
    acquire(p,first);
    const filter={...freshView('inventory'),status:'duplicate'};
    expect(first.baseId).toBe(p.items[0].baseId);
    expect(inventoryItems(p,filter)).toEqual([]);
    const copy=roll(p,'Workshop','second',{named:'ironfang'});
    acquire(p,copy);
    expect(inventoryItems(p,filter)).toEqual([copy,first]);
  });
  it('prioritizes a signature over partial matches and groups all four patterns by beast name',()=>{
    const p=newProfile('workshop');
    const search={...freshView('forge'),query:'Ironfang'};
    // Find a deterministic preview with the ordinary Ironfang and the signature.
    while(p.next<100&&!recipes(p).some(o=>!o.item?.named&&o.name.includes('Ironfang')))p.next++;
    expect(p.next).toBeLessThan(100);
    lockerView(p,search);
    expect(search.selected).toBe('ironfang');
    p.hunts.nightstalker=1;
    const html=lockerView(p,{...freshView('forge'),filter:'hunt',query:'Night Stalker',status:'ready'});
    expect(html).toContain('4 shown');
  });
  it('compares stashed gear against the worn item and offers safe, confirmed destructive actions',()=>{
    const p=newProfile('comparison');
    const worn=p.items[0];
    const next=roll(p,'Hunts','next',{named:'ironfang'});
    acquire(p,next);
    applyAction(p,{type:'equip',id:worn.id});
    applyAction(p,{type:'stash',id:next.id});
    const comparison=lockerView(p,freshView('stash'));
    expect(comparison).toContain('Compared with '+worn.name);
    expect(comparison).toContain('Beast Slayer');
    expect(comparison).toContain('lk-up');
    const html=lockerView(p,{...freshView('inventory'),selected:worn.id,section:'manage'});
    expect(html).toContain('cannot be undone');
    expect(html).toContain('This item is protected');
    const modify=lockerView(p,{...freshView('inventory'),selected:worn.id,section:'modify'});
    expect(modify).toContain('Install');
    expect(modify).toContain('Protected items cannot be extracted');
  });
  it('exposes skill variants, equipment sets, library, trophies and claimable overflow',()=>{
    const p=newProfile('mender');
    const skill=p.items.find(i=>i.kind==='skill')!;
    expect(inspect(p,skill,'skill1')).toContain(SKILL_VARIANTS.mending);
    const suit=roll(p,'Hunts','armor',{slot:'boots',set:'hunter'});
    expect(inspect(p,suit,'boots')).toContain('Beast Hunter');
    p.library={healing:7};
    expect(lockerView(p,{...freshView('forge'),section:'stock'})).toContain('+7%');
    p.hunts.thornback=1;
    p.pending.push(suit);
    p.history=['Test <script>'];
    const rewards=lockerView(p,freshView('records'));
    expect(rewards).toContain('Claim '+suit.name);
    expect(rewards).toContain('Test &lt;script&gt;');
    expect(lockerView(p,{...freshView('records'),selected:'hunts'})).toContain('Display');
  });
  it('shows the assigned fleet parts even after changing default equipment',()=>{
    const p=newProfile('pilot');
    const drive=roll(p,'Garage','engine',{slot:'vehicleEngine'});
    acquire(p,drive);
    applyAction(p,{type:'equip',id:drive.id});
    applyAction(p,{type:'assign',id:'rover'});
    applyAction(p,{type:'unequip',slot:'vehicleEngine'});
    const v={...freshView('garage'),section:'fleet',selected:'rover'};
    expect(lockerView(p,v)).toContain(drive.name);
    expect(lockerView(p,{...v,selected:'truck'})).not.toContain(drive.name);
    expect(lockerView(p,{...freshView('inventory'),section:'manage',selected:drive.id})).toContain('Assigned to Lynx transport');
  });
});
