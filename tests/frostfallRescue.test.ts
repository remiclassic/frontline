import {describe,expect,it} from 'vitest';
import {Frostfall,FROST_CONTRACTS,FROST_MISSIONS,NIGHT_PAY,validFrostState,type FrostPos} from '../src/core/Frostfall';
import {exportSaves,importSaves} from '../src/core/SaveData';
import {LOCKER_KEY,newProfile,readProfile} from '../src/loot/Store';
import {frostPolitics} from '../src/sim/FrostCity';
import {frostRescues,rescueFor} from '../src/sim/FrostRescue';
import {frostSurvivors} from '../src/sim/FrostSurvivors';
import {frostBuildings,frostEntries,frostExits,frostSites} from '../src/world/Frostfall';
import {frostFixtures} from '../src/world/FrostfallAddresses';

function memory(owner='lifeboat'){
  const values=new Map([[LOCKER_KEY,JSON.stringify(newProfile(owner))]]);
  return {
    full:false,get length(){return values.size;},key:(i:number)=>[...values.keys()][i]??null,
    getItem:(k:string)=>values.get(k)??null,removeItem:(k:string)=>{values.delete(k);},
    setItem(k:string,v:string){
      if(this.full&&k===LOCKER_KEY)throw new DOMException('full','QuotaExceededError');
      values.set(k,v);
    },
  };
}
const entry=frostEntries[0].name,stats={time:187,distance:310,kills:0};
const [etta,soren,miko]=frostRescues,[convoy,beacon,service]=frostExits;
const progress=(id:string,p:FrostPos)=>({
  politics:frostPolitics(),events:[],rescue:{id,x:p.x,y:p.y,z:p.z},
});

describe('Night rescue contracts',()=>{
  it('adds a distinct survivor in each district, clear of ordinary caches, controls and residents',()=>{
    expect(new Set(frostRescues.map(q=>q.district))).toEqual(new Set(['outer','hollow','mile']));
    expect(new Set(FROST_CONTRACTS.map(q=>q.id)).size).toBe(FROST_MISSIONS.length+3);
    for(const q of frostRescues){
      const b=frostBuildings.find(b=>b.id===q.lot)!;
      expect(b.name).toBe(q.building);
      expect(b.kind).not.toBe('home');
      expect(Math.abs(b.x-q.x)).toBeLessThan(b.w/2-1);
      expect(Math.abs(b.z-q.z)).toBeLessThan(b.d/2-1);
      expect(q.y).toBe(8);
      for(const target of [...frostSurvivors,...frostSites,...frostFixtures]){
        if(Math.abs(q.y-target.y)<1.5)
          expect(Math.hypot(q.x-target.x,q.z-target.z),q.person+' and '+target.name).toBeGreaterThan(3.4);
      }
    }
  });

  it.each(frostRescues)('finds $person after dark, then saves one crossing across reload and import',q=>{
    const store=memory(),f=new Frostfall(store),initial=readProfile(store);
    expect(f.start(q.id,false,entry,true,'medic',false).ok).toBe(true);
    expect(f.run).toMatchObject({mission:q.id,startDark:true,squad:true,cls:'medic',stage:0});
    expect(f.target()).toBe(q.id);
    expect(f.objective()).toContain(q.building);
    expect(f.recruit('wrong',q).ok).toBe(false);
    expect(f.recruit(q.id,{...q,y:q.y+4}).ok).toBe(false);
    expect(f.recruit(q.id,{...q,x:q.x+3}).ok).toBe(false);
    expect(f.recruit(q.id,{...q,x:NaN}).ok).toBe(false);
    expect(f.run!.stage).toBe(0);
    expect(f.recruit(q.id,q).ok).toBe(true);
    // A crash before the next simulation checkpoint can require meeting
    // the survivor again. No credits or passage are issued on meeting.
    const resumed=new Frostfall(store);
    expect(resumed.recruit(q.id,q).ok).toBe(true);
    expect(resumed.run!.stage).toBe(1);
    expect(resumed.target()).toBeUndefined();
    expect(resumed.objective()).toContain('Escort '+q.person);
    expect(resumed.credits).toBe(initial.credits);
    expect(resumed.state.rescued).toBeUndefined();
    expect(resumed.finish('extracted',convoy,stats,progress(q.id,convoy)).ok).toBe(true);
    expect(resumed.state.report).toMatchObject({completed:true,mission:q.id,credits:q.credits,rep:q.rep});
    expect(resumed.state.rescued).toEqual([q.id]);
    expect(resumed.finish('extracted',convoy,stats,progress(q.id,convoy)).ok).toBe(false);
    expect(f.finish('extracted',convoy,stats,progress(q.id,convoy)).ok).toBe(false);
    const copy=memory('other');
    expect(importSaves(exportSaves(store),copy).ok).toBe(true);
    const restored=new Frostfall(copy);
    expect(restored.start(q.id,true,entry).ok).toBe(false);
    expect(restored.credits).toBe(initial.credits+q.credits);
    expect(restored.state.rescued?.map(id=>rescueFor(id)?.person)).toEqual([q.person]);
  });

  it('allows retries after failure and requires both travellers at the same exit on a live handoff',()=>{
    const f=new Frostfall(memory()),credits=f.credits;
    const real=progress(etta.id,convoy);
    for(const [outcome,meet,exit,live] of [
      ['dead',true,convoy,real],['abandoned',true,convoy,real],
      ['extracted',false,convoy,real],['extracted',true,convoy,undefined],
      ['extracted',true,convoy,progress(soren.id,convoy)],
      ['extracted',true,convoy,progress(etta.id,beacon)],
      ['extracted',true,convoy,progress(etta.id,{...convoy,x:convoy.x+convoy.route.radius+2.1})],
      ['extracted',true,service,progress(etta.id,{...service,y:8})],
      ['extracted',true,{...convoy,x:convoy.x+convoy.route.radius+.1},real],
    ] as const){
      expect(f.start(etta.id,false,entry).ok).toBe(true);
      if(meet)expect(f.recruit(etta.id,etta).ok).toBe(true);
      expect(f.checkpoint(convoy,stats,85,0,undefined,undefined,real).ok).toBe(true);
      expect(f.finish(outcome,exit,stats,live).ok).toBe(true);
      expect(f.state.report).toMatchObject({completed:false,credits:0,rep:0});
      expect(f.state.rescued).toBeUndefined();
      expect(f.credits).toBe(credits);
    }
    expect(f.start(etta.id,false,entry).ok).toBe(true);
    expect(f.recruit(etta.id,etta).ok).toBe(true);
    expect(f.finish('extracted',service,stats,progress(etta.id,service)).ok).toBe(true);
    expect(f.state.rescued).toEqual([etta.id]);
  });

  it('rolls back failed writes and preserves earlier passengers through other contracts',()=>{
    const store=memory(),f=new Frostfall(store);
    const start=f.credits;
    for(const [i,q] of frostRescues.entries()){
      expect(f.start(q.id,false,entry).ok).toBe(true);
      store.full=true;
      expect(f.recruit(q.id,q).ok).toBe(false);
      expect(f.target()).toBe(q.id);
      store.full=false;
      expect(f.recruit(q.id,q).ok).toBe(true);
      const exit=frostExits[i+1],edge={...exit,x:exit.x+exit.route.radius};
      const escort={...progress(q.id,{...edge,x:edge.x+2}),survived:[q.district,q.district]};
      const before=readProfile(store);
      store.full=true;
      expect(f.finish('extracted',edge,stats,escort).ok).toBe(false);
      expect(readProfile(store)).toEqual(before);
      expect(f.run!.stage).toBe(1);
      store.full=false;
      expect(f.finish('extracted',edge,stats,escort).ok).toBe(true);
      expect(f.state.report).toMatchObject({completed:true,nightPay:NIGHT_PAY,credits:q.credits+NIGHT_PAY});
    }
    expect(f.credits).toBe(start+etta.credits+soren.credits+miko.credits+3*NIGHT_PAY);
    expect(f.start('watch',false,entry).ok).toBe(true);
    expect(f.run!.startDark).toBe(false);
    expect(f.recruit(etta.id,etta).ok).toBe(false);
    expect(f.target()).toBe('aid');
    expect(f.finish('extracted',convoy,stats,progress(etta.id,convoy)).ok).toBe(true);
    expect(f.state.report!.completed).toBe(false);
    expect(new Frostfall(store).state.rescued).toEqual(frostRescues.map(q=>q.id));
  });

  it('accepts old saves and rejects impossible passage, stage and report combinations',()=>{
    const f=new Frostfall(memory());
    expect(validFrostState(f.state)).toBe(true);
    expect(f.start(miko.id,false,entry).ok).toBe(true);
    const s=f.state;
    expect(validFrostState({...s,active:{...f.run!,startDark:false}})).toBe(false);
    expect(validFrostState({...s,active:{...f.run!,stage:2}})).toBe(false);
    for(const rescued of [[miko.id],['watch'],[soren.id,soren.id]]){
      expect(validFrostState({...s,runs:3,active:{...f.run!,id:'ff-3'},rescued})).toBe(false);
    }
    expect(f.recruit(miko.id,miko).ok).toBe(true);
    expect(f.finish('extracted',convoy,stats,progress(miko.id,convoy)).ok).toBe(true);
    expect(validFrostState({...f.state,rescued:[]})).toBe(false);
    expect(validFrostState({...f.state,report:{...f.state.report!,result:'abandoned'}})).toBe(false);
  });
});
