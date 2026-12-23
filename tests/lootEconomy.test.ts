import {describe,it,expect} from 'vitest';
import {acquire, applyAction, BAG_CAP, PENDING_CAP, checkBuild, levelOf, recipes, roll, space, vendor} from '../src/loot/Economy';
import {commit, decodeProfile, readLocker, readProfile, newProfile, transact, LOCKER_KEY, BACKUP_KEY, validProfile} from '../src/loot/Store';
import {exportSaves, importSaves} from '../src/core/SaveData';
import {Frostfall} from '../src/core/Frostfall';
import {frostEntries, frostSites} from '../src/world/Frostfall';
import {validItem, statCap} from '../src/loot/Catalog';
import type {Action, Profile} from '../src/loot/Types';

function memory(){
  const data=new Map<string,string>();
  return {data,get length(){return data.size;},key:(n:number)=>[...data.keys()][n]??null,
    getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);},removeItem:(k:string)=>{data.delete(k);}};
}
function stock(p:Profile){
  p.credits=10000;
  Object.keys(p.materials).forEach(k=>p.materials[k as keyof Profile['materials']]=100);
}
function legacyExpedition(){
  const s=memory(),pos={x:2,y:3,z:4},stats={time:45,distance:60,kills:1};
  s.setItem(LOCKER_KEY,JSON.stringify(newProfile('winter')));
  const f=new Frostfall(s);
  for(const first of [true,false]){
    expect(f.start('watch',false,frostEntries[0].name).ok).toBe(true);
    const sites=frostSites.filter(site=>f.preview(site.id)?.gear).slice(0,2);
    expect(sites).toHaveLength(2);
    for(const site of sites)expect(f.loot(site.id).ok).toBe(true);
    expect(f.deposit().ok).toBe(true);
    expect(f.harvest('frost-3').ok).toBe(true);
    if(first)expect(f.finish('dead',pos,stats).ok).toBe(true);
    else expect(f.checkpoint(pos,stats,65).ok).toBe(true);
  }
  const current=readProfile(s),old=structuredClone(current);
  const {active,death,report}=old.frostfall!;
  for(const list of [active!.bag,active!.secured,death!.items,report!.lost,report!.secured]){
    const item=list[0],gear=item.gear!;
    item.name=gear.name='Old catalogue name';
    item.value=gear.value+=2;
    gear.description='Retired description';
    gear.score++;
  }
  report!.value+=2;
  return {current,old};
}
describe('Locker persistence and ownership',()=>{
  it('preserves legacy records and issues an opt-in starter pack only once',()=>{
    const s=memory();
    s.setItem('frontline.career.v1',JSON.stringify({xp:1000,totals:{rep_nwc:3}}));
    s.setItem('frontline.hunter.v1',JSON.stringify({records:{thornback:{wins:2}}}));
    const p=readProfile(s);
    expect(p.xp).toBe(100);expect(p.rep.nwc).toBe(3);expect(p.hunts.thornback).toBe(2);
    expect(p.equipped).toEqual({});expect(p.items).toHaveLength(4);
    expect(validProfile(p)).toBe(true);
    expect(transact({type:'sell',id:p.items[0].id},p.revision,s).ok).toBe(true);
    expect(readProfile(s).items).toHaveLength(3);
    expect(s.data.get('frontline.career.v1')).toContain('1000');
  });
  it('refuses stale tabs, interrupted writes and malformed imports, recovers backup',()=>{
    const s=memory(),a:Action={type:'autoCollect'};
    expect(transact(a,0,s).ok).toBe(true);
    expect(transact(a,0,s).ok).toBe(false);
    const one=readProfile(s);
    expect(transact(a,1,{...s,setItem(){throw Error('quota');}}).ok).toBe(false);
    expect(readProfile(s)).toEqual(one);
    expect(transact(a,1,s).ok).toBe(true);
    expect(JSON.parse(s.getItem(BACKUP_KEY)!)).toEqual(one);
    s.setItem(LOCKER_KEY,'{');
    expect(readProfile(s)).toEqual(one);
    expect(transact(a,1,s).message).toContain('recovered');
    const bad=structuredClone(one);
    bad.items[0].id='other-12';
    expect(validProfile(bad)).toBe(false);
    expect(importSaves(JSON.stringify({app:'frontline',data:{[LOCKER_KEY]:JSON.stringify(bad)}}),s).ok).toBe(false);
    s.setItem(LOCKER_KEY,'{}');s.setItem(BACKUP_KEY,'{}');
    expect(readLocker(s).warning).toContain('damaged');
    expect(transact(a,undefined,s).ok).toBe(false);
    expect(s.getItem(LOCKER_KEY)).toBe('{}');
  });
  it('exports a recoverable locker without touching damaged data or losing its original bytes',()=>{
    const raw=JSON.stringify(newProfile('traveler'));
    for(const key of [LOCKER_KEY,BACKUP_KEY]){
      const a=memory(),b=memory();
      a.setItem(key,'broken');
      a.setItem(key===LOCKER_KEY?BACKUP_KEY:LOCKER_KEY,raw);
      expect(importSaves(exportSaves(a,new Date(0)),b).ok).toBe(true);
      expect(a.getItem(key)).toBe('broken');
      expect(b.getItem(LOCKER_KEY)).toBe(raw);
      expect(b.getItem(BACKUP_KEY)).toBe(raw);
      expect(JSON.parse(b.getItem('frontline.recovery.raw.0.0')!)).toEqual({key,raw:'broken'});
    }
    const a=memory(),b=memory();
    a.setItem(BACKUP_KEY,raw);
    expect(importSaves(exportSaves(a),b).ok).toBe(true);
    expect(b.getItem(LOCKER_KEY)).toBe(raw);
  });
  it('restores old Frostfall gear in the pack, courier, cache and report without writing until the next transaction',()=>{
    const {current,old}=legacyExpedition(),s=memory(),raw=JSON.stringify(old);
    const backup=JSON.stringify(newProfile('older'));
    s.setItem(LOCKER_KEY,raw);
    s.setItem(BACKUP_KEY,backup);
    expect(readLocker(s)).toEqual({profile:current,warning:''});
    expect(s.getItem(LOCKER_KEY)).toBe(raw);
    expect(s.getItem(BACKUP_KEY)).toBe(backup);
    expect(transact({type:'autoCollect'},current.revision,s).ok).toBe(true);
    expect(JSON.parse(s.getItem(LOCKER_KEY)!).frostfall).toEqual(current.frostfall);
    expect(s.getItem(BACKUP_KEY)).toBe(raw);
  });
  it('rejects inconsistent Frostfall manifests and invalid rolls even during catalogue migration',()=>{
    const {old}=legacyExpedition();
    const edits:((p:Profile)=>void)[]=[
      p=>p.frostfall!.active!.bag[0].value++,
      p=>p.frostfall!.active!.secured[0].gear!.level=0,
      p=>p.frostfall!.death!.items[0].gear!.id='other',
      p=>p.frostfall!.report!.lost[0].name='Forged',
      p=>p.frostfall!.report!.lost[1].value++,
      p=>p.frostfall!.report!.secured[0].rarity++,
      p=>p.frostfall!.report!.value++,
    ];
    for(const edit of edits){
      const p=structuredClone(old);
      edit(p);
      expect(decodeProfile(JSON.stringify(p))).toBeUndefined();
    }
  });
  it('allows a size-reducing sale when the backup cannot grow, without deleting the backup',()=>{
    const s=memory(),a:Action={type:'autoCollect'};
    transact(a,0,s);transact(a,1,s);
    const backup=s.getItem(BACKUP_KEY),p=readProfile(s);
    const full={...s,setItem(k:string,v:string){
      if(k===BACKUP_KEY)throw new DOMException('quota','QuotaExceededError');
      s.setItem(k,v);
    }};
    expect(transact({type:'craft',id:'chest'},p.revision,full).ok).toBe(false);
    expect(readProfile(s)).toEqual(p);
    const sale=transact({type:'sell',id:p.items[0].id},p.revision,full);
    expect(sale.ok).toBe(true);
    expect(sale.message).toContain('Storage low');
    expect(readProfile(s).items.length).toBe(3);
    expect(s.getItem(BACKUP_KEY)).toBe(backup);
  });
  it('rejects duplicate instances, overspending and foreign equipment without a partial write',()=>{
    const s=memory();
    for(const edit of [(p:Profile)=>p.items.push(p.items[0]),(p:Profile)=>p.credits=-1,(p:Profile)=>p.equipped.primary='lost']){
      const r=commit(p=>{edit(p);return 'bad';},0,s);
      expect(r.ok).toBe(false);expect(s.getItem(LOCKER_KEY)).toBeNull();
    }
  });
});
describe('Equipment, crafting and inventory',()=>{
  it('checks sockets, restores saved builds, protects linked items and caps points',()=>{
    const p=newProfile(),[w,armor,mod]=p.items;
    const act=(a:Action)=>applyAction(p,a);
    act({type:'equip',id:w.id});
    act({type:'install',id:mod.id,weapon:w.id});
    act({type:'spec',id:'medic'});
    act({type:'save',name:'Rescue 1'});
    act({type:'unequip',slot:'primary'});act({type:'remove',id:mod.id});
    expect(()=>act({type:'sell',id:w.id})).toThrow();
    act({type:'load',name:'Rescue 1'});
    expect(p.equipped.primary).toBe(w.id);
    expect(p.mods[w.id]).toEqual([mod.id]);
    for(const a of [{type:'spec',id:'medic'},{type:'install',id:mod.id,weapon:w.id},{type:'equip',id:armor.id,slot:'primary'}] as const)
      expect(()=>applyAction(structuredClone(p),a)).toThrow();
    expect(validProfile(p)).toBe(true);
    expect(levelOf(100000).mastery).toBeGreaterThan(0);
  });
  it('respects bulk scope, protection and stash overflow without lost boss rewards',()=>{
    const p=newProfile();
    const [w,a,b,c]=p.items;
    applyAction(p,{type:'lock',id:w.id});applyAction(p,{type:'favorite',id:a.id});
    for(const i of [w,a])expect(()=>applyAction(p,{type:'salvage',id:i.id})).toThrow();
    b.junk=c.junk=true;c.stash=true;
    applyAction(p,{type:'bulkSell'});
    expect(p.items).toEqual([w,a,c]);
    while(space(p))acquire(p,roll(p,'Test','test-'+p.next));
    expect(p.items.length).toBe(BAG_CAP+1);
    expect(()=>acquire(p,roll(p,'Test','x'))).toThrow();
    while(space(p,true))acquire(p,roll(p,'Test','test-'+p.next),true);
    acquire(p,roll(p,'Boss','boss',{named:'worldbreaker'}),true);
    expect(p.pending).toHaveLength(1);expect(validProfile(p)).toBe(true);
    applyAction(p,{type:'sell',id:p.items.at(3)!.id});
    applyAction(p,{type:'claim'});
    expect(p.items.at(-1)?.named).toBe('worldbreaker');expect(validProfile(p)).toBe(true);
  });
  it('charges the advertised price and verifies every recipe, including locked patterns',()=>{
    for(const xp of [0,90000]){
      const p=newProfile('shop');
      p.xp=xp;stock(p);
      for(const o of [...recipes(p),...vendor(p)]){
        if(o.item){
          expect(validItem(o.item),o.id).toBe(true);
          expect(o.item.value,o.id).toBeLessThan(o.cost.credits!);
        }
        const q=structuredClone(p);
        const action={type:o.id.startsWith('contract-')?'buy':'craft',id:o.id} as Action;
        if(o.locked){expect(()=>applyAction(q,action)).toThrow();continue;}
        applyAction(q,action);
        expect(p.credits-q.credits).toBe(o.cost.credits);
        if(o.item)expect(q.items.at(-1)).toEqual(o.item);
        expect(validProfile(q),o.id).toBe(true);
      }
    }
  });
  it('keeps unclaimed signatures and high rolls when overflow fills, recycling only overflow',()=>{
    const p=newProfile('space');
    while(space(p)||space(p,true)||p.pending.length<PENDING_CAP)acquire(p,roll(p,'Test','test-'+p.next,{rarity:2}),true);
    const owned=structuredClone(p.items),credits=p.credits;
    expect(acquire(p,roll(p,'Boss','boss',{named:'ironfang'}),true)).toBe('pending');
    expect(acquire(p,roll(p,'Test','low',{rarity:0}),true)).toBe('recycled');
    expect(acquire(p,roll(p,'Test','high',{rarity:6}),true)).toBe('pending');
    expect(p.pending).toHaveLength(PENDING_CAP);
    expect(p.pending.some(i=>i.named==='ironfang')).toBe(true);
    expect(p.pending.some(i=>i.rarity===6)).toBe(true);
    expect(p.items).toEqual(owned);expect(p.credits).toBeGreaterThan(credits);
    expect(validProfile(p)).toBe(true);
  });
  it('consumes donors, limits recalibration to one slot and enforces upgrade caps',()=>{
    const p=newProfile('rolls');stock(p);
    const i=p.items[1],a=i.affixes[0];
    const donor=roll(p,'Workshop','donor',{kind:'armor',rarity:6});
    acquire(p,donor);
    const index=donor.affixes.findIndex(f=>!i.affixes.some(v=>v.stat===f.stat));
    applyAction(p,{type:'extract',id:donor.id,index});
    const stat=donor.affixes[index].stat;
    expect(p.items.find(v=>v.id===donor.id)).toBeUndefined();
    applyAction(p,{type:'calibrate',id:i.id,index:0,stat});
    p.library[a.stat]=a.value;
    expect(()=>applyAction(p,{type:'calibrate',id:i.id,index:1,stat:a.stat})).toThrow();
    while(i.affixes[0].value<statCap(i,stat))applyAction(p,{type:'optimize',id:i.id,index:0});
    expect(()=>applyAction(p,{type:'optimize',id:i.id,index:0})).toThrow();
    for(let j=0;j<5;j++)applyAction(p,{type:'upgrade',id:i.id});
    expect(()=>applyAction(p,{type:'upgrade',id:i.id})).toThrow();
    expect(validProfile(p)).toBe(true);
  });
});
