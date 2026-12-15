import { describe, expect, it } from 'vitest';
import {
  FROST_CAPACITY, FROST_MISSIONS, FROST_RECOVERY_MS, Frostfall,
} from '../src/core/Frostfall';
import { exportSaves, importSaves } from '../src/core/SaveData';
import {
  BACKUP_KEY, commit, decodeProfile, LOCKER_KEY, newProfile, readProfile, transact,
} from '../src/loot/Store';
import { frostEntries, frostSites } from '../src/world/Frostfall';

function memory(owner='rime'){
  const data=new Map<string,string>([[LOCKER_KEY,JSON.stringify(newProfile(owner))]]);
  return {
    fail:false,get length(){return data.size;},key:(n:number)=>[...data.keys()][n]??null,
    getItem:(key:string)=>data.get(key)??null,removeItem:(key:string)=>{data.delete(key);},
    setItem(key:string,value:string){
      if(this.fail&&key===LOCKER_KEY)throw new DOMException('full','QuotaExceededError');
      data.set(key,value);
    },
  };
}
const entry=frostEntries[0].name,pos={x:25,y:8,z:35},stats={time:115.1,distance:230,kills:4};
const run=(f:Frostfall,insure=false)=>expect(f.start('watch',insure,entry).ok).toBe(true);
const take=(f:Frostfall,...ids:string[])=>{
  for(const id of ids){
    const preview=f.preview(id);
    expect(f.loot(id).ok).toBe(true);
    expect(f.run!.bag.at(-1)).toEqual(preview);
    expect(f.preview(id)).toBeUndefined();
    expect(f.loot(id).ok).toBe(false);
  }
};

describe('Frostfall extraction ledger',()=>{
  it.each(FROST_MISSIONS)('takes $name from briefing to the ledger, including out-of-order investigation',mission=>{
    const s=memory(),f=new Frostfall(s),starting=readProfile(s);
    expect(f.start(mission.id,false,entry).ok).toBe(true);
    expect(f.target()).toBe(mission.sites[0]);
    for(const id of [...mission.sites].reverse()){
      const note=f.preview(id)?.note;
      expect(note).toBeTruthy();
      take(f,id);
      expect(f.state.records).toContain(note);
    }
    expect(f.target()).toBeUndefined();
    expect(f.objective()).toMatch(/extract/i);
    expect(f.run!.stage).toBe(mission.sites.length);
    expect(readProfile(s).items).toEqual(starting.items);
    expect(f.finish('extracted',pos,stats).ok).toBe(true);
    const after=readProfile(s),report=after.frostfall!.report!;
    expect(report).toMatchObject({...stats,result:'extracted',mission:mission.id,completed:true,rep:mission.rep});
    expect(report.credits).toBeGreaterThanOrEqual(mission.credits);
    expect(after.credits).toBe(starting.credits+report.credits);
    expect(after.xp).toBe(starting.xp+report.xp);
    expect(f.premium).toBe(30-mission.rep);
    expect(f.finish('extracted',pos,stats).ok).toBe(false);
    expect(new Frostfall(s).run).toBeUndefined();
    expect(readProfile(s)).toEqual(after);
  });

  it('keeps previews and checkpoints stable through export, reload and unrelated locker spending',()=>{
    const s=memory(),f=new Frostfall(s);
    const west=frostEntries[1].name;
    expect(f.start('relay',true,west,true,'medic').ok).toBe(true);
    const initial=f.preview('aurora');
    take(f,'switch');
    expect(transact({type:'use',supply:'medical'},undefined,s).ok).toBe(true);
    expect(f.checkpoint(pos,stats,36.5,27).ok).toBe(true);
    const copy=memory('other');
    expect(importSaves(exportSaves(s),copy).ok).toBe(true);
    const resumed=new Frostfall(copy);
    expect(resumed.run).toMatchObject({entry:west,squad:true,cls:'medic',checkpoint:{...pos,...stats,hp:36.5,exposure:27}});
    expect(resumed.start('watch',false,entry).ok).toBe(false);
    expect(resumed.preview('aurora')).toEqual(initial);
    expect(resumed.target()).toBe('dispatch');
    expect(resumed.preview('switch')).toBeUndefined();
    expect(readProfile(copy).supplies.medical).toBe(0);
    take(resumed,'dispatch');
    expect(resumed.finish('abandoned',pos,stats).ok).toBe(true);
    expect(resumed.state.death).toBeUndefined();
    expect(resumed.state.report!.completed).toBe(false);
    expect(resumed.state.records).toHaveLength(2);
  });

  it('makes a locker deposit immediately, protects one more item on death and transfers recovered gear only once',()=>{
    const s=memory(),f=new Frostfall(s),pre=readProfile(s);
    run(f,true);
    expect(f.credits).toBe(pre.credits-30);
    take(f,'aid','tram','switch','aurora','plant');
    const finds=[...f.run!.bag].sort((a,b)=>b.value-a.value);
    expect(f.deposit().ok).toBe(true);
    expect(f.deposit().ok).toBe(false);
    expect(f.run!.secured[0].id).toBe(finds[0].id);
    const banked=readProfile(s);
    expect(banked.items.length-pre.items.length).toBe(Number(!!finds[0].gear));
    expect(f.finish('dead',pos,stats).ok).toBe(true);
    expect(f.state.report!.secured.map(i=>i.id)).toEqual(finds.slice(0,2).map(i=>i.id));
    expect(f.state.report!.completed).toBe(false);
    expect(f.state.death).toMatchObject(pos);
    expect(f.state.death!.items).toHaveLength(3);
    const g=new Frostfall(s);
    run(g);
    expect(g.recover().ok).toBe(true);
    expect(g.recover().ok).toBe(false);
    expect(g.run!.bag).toHaveLength(3);
    expect(g.finish('extracted',pos,stats).ok).toBe(true);
    expect(g.state.report!.completed).toBe(false);
    const post=readProfile(s),gear=finds.flatMap(i=>i.gear?[i.gear]:[]);
    expect(gear.length).toBeGreaterThan(0);
    expect(post.items.slice(pre.items.length).map(i=>i.seed).sort()).toEqual(gear.map(i=>i.seed).sort());
    expect(new Set(post.items.map(i=>i.id)).size).toBe(post.items.length);
    expect(post.credits).toBe(pre.credits-30+finds.reduce((n,i)=>n+(i.good?i.value:0),0));
  });

  it('limits capacity, rejects fabricated drops, remembers discarded finds and budgets scavenger theft',()=>{
    let now=1000;
    const s=memory(),f=new Frostfall(s,()=>now);
    run(f);
    expect(f.loot('not-here').ok).toBe(false);
    expect(f.harvest('aid').ok).toBe(false);
    expect(f.harvest('frost-24').ok).toBe(true);
    expect(f.harvest('frost-24').ok).toBe(false);
    take(f,...frostSites.slice(0,FROST_CAPACITY-1).map(i=>i.id));
    expect(f.loot('aurora').ok).toBe(false);
    expect(f.discard('ff-1-frost-24').ok).toBe(true);
    expect(f.harvest('frost-24').ok).toBe(false);
    take(f,'aurora');
    expect(f.finish('dead',pos,stats).ok).toBe(true);
    expect(f.state.death?.expires).toBe(now+FROST_RECOVERY_MS);
    run(f);
    expect(f.scavenge().ok).toBe(true);
    expect(f.state.death!.items).toHaveLength(7);
    take(f,'aid','tram','switch');
    expect(f.recover().ok).toBe(true);
    expect(f.run!.bag).toHaveLength(8);
    expect(f.state.death!.items).toHaveLength(2);
    now+=FROST_RECOVERY_MS;
    expect(f.state.death).toBeUndefined();
    expect(f.recover().ok).toBe(false);
    const g=new Frostfall(s,()=>now);
    expect(g.state.death).toBeUndefined();
    expect(g.scavenge().ok).toBe(false);
  });

  it('fails closed on invalid saves, storage exhaustion, insufficient credit and stale sessions',()=>{
    const s=memory(),f=new Frostfall(s);
    run(f);
    const stale=new Frostfall(s);
    take(f,'aid');
    expect(stale.finish('abandoned',pos,stats).ok).toBe(false);
    const before=readProfile(s);
    s.fail=true;
    expect(f.finish('extracted',pos,stats).ok).toBe(false);
    expect(readProfile(s)).toEqual(before);
    expect(f.run?.bag).toHaveLength(1);
    s.fail=false;
    expect(f.finish('extracted',pos,stats).ok).toBe(true);
    expect(stale.finish('extracted',pos,stats).ok).toBe(false);
    const bad=structuredClone(before);
    bad.frostfall!.active!.bag.push(bad.frostfall!.active!.bag[0]);
    expect(decodeProfile(JSON.stringify(bad))).toBeUndefined();
    bad.frostfall!.active!.bag.pop();
    bad.frostfall!.active!.bag[0].value=100000;
    expect(decodeProfile(JSON.stringify(bad))).toBeUndefined();
    s.setItem(LOCKER_KEY,'{');
    const recovered=new Frostfall(s);
    expect(recovered.warning).toContain('backup');
    expect(recovered.run?.bag).toHaveLength(1);
    expect(recovered.finish('extracted',pos,stats).ok).toBe(true);
    expect(readProfile(s).xp).toBe(f.state.report!.xp);
    commit(p=>{p.credits=1;return '';},undefined,s);
    expect(new Frostfall(s).start('watch',true,entry).ok).toBe(false);
    expect(readProfile(s).credits).toBe(1);
    s.setItem(LOCKER_KEY,'{');s.setItem(BACKUP_KEY,'{');
    expect(new Frostfall(s).start('watch',false,entry).ok).toBe(false);
  });

  it('gives deep caches stronger average finds and assigns independent IDs each expedition',()=>{
    const totals=[0,0,0],counts=[0,0,0],ids=new Set<string>();
    const f=new Frostfall(memory());
    for(let i=0;i<100;i++){
      run(f);
      for(const site of frostSites){
        const item=f.preview(site.id)!;
        totals[site.tier-1]+=item.value;
        counts[site.tier-1]++;
        ids.add(item.id);
      }
      expect(f.finish('extracted',pos,stats).ok).toBe(true);
    }
    expect(ids.size).toBe(100*frostSites.length);
    const avg=totals.map((v,i)=>v/counts[i]);
    expect(avg[1]).toBeGreaterThan(avg[0]);
    expect(avg[2]).toBeGreaterThan(avg[1]);
    expect(f.state.report!.xp).toBe(0);
  });
});
