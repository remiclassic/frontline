import {it,expect} from 'vitest';
import {seed,world,match,cleanup,sane} from './harness';
import {BATTLEGROUPS,BATTLEGROUP_IDS,bgOf} from '../src/sim/Battlegroups';
import {FACTION_IDS} from '../src/sim/Factions';
import {CLASSES} from '../src/config';

it('keeps every faction/group pairing compatible in actual match initialization',()=>{
  const w=world('valley',undefined,true);
  const effective=new Set<string>();
  for(const [i,faction] of FACTION_IDS.entries()){
    const other=FACTION_IDS[(i+1)%FACTION_IDS.length];
    for(const group of BATTLEGROUP_IDS){
      seed(154);
      const m=match(w,{teamSize:12,mode:'conquest',vehicles:true,factions:[faction,other],battlegroups:[group,group]});
      for(const side of [0,1]){
        const selected=BATTLEGROUPS[group],id=side===0?faction:other;
        const expected=selected.faction&&id!==selected.faction?BATTLEGROUPS[selected.base!]:selected;
        expect(m.bgs[side]).toBe(expected);effective.add(expected.id);
        expect(m.tickets[side]).toBe(Math.round(m.ticketsStart*expected.tickets));
        for(const v of m.vehicles)if(v.team===side&&v.type==='truck'){
          expect(v.cargo).toBe(v.spec.cargo*expected.cargo);
        }
        expect(m.teams[side].every(s=>CLASSES[s.cls])).toBe(true);
        expect(m.commanders[side].supportStatus('medical')).toBe('No unassigned casualty');
        expect(m.commanders[side].supportStatus('engineering')).toBe('No eligible damaged vehicle');
      }
      m.update(0.05);
      expect(sane(m)).toBe('');
      cleanup(w,m);
    }
  }
  expect(effective.size).toBe(13);
});

it('invalid persisted group names cannot bypass the standard force fallback',()=>{
  for(const id of ['constructor','__proto__','toString','unknown',undefined]){
    expect(bgOf(id)).toBe(BATTLEGROUPS.combined);
  }
});
