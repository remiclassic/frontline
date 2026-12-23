import {describe, expect, it} from 'vitest';
import {CLASS_IDS} from '../src/config';
import {ABILITY_PREFIX, defaultAbilities, savedAbilities, saveAbilities} from '../src/core/AbilityLoadout';
import {POWERS, type PowerId} from '../src/sim/Powers';
import {exportSaves, importSaves, listSaves} from '../src/core/SaveData';

function memory(){
  const m=new Map<string,string>();
  return {
    get length(){return m.size;},key:(i:number)=>[...m.keys()][i]??null,
    getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v);},
    removeItem:(k:string)=>{m.delete(k);},
  };
}

describe('Ability bar preferences',()=>{
  it('starts all classes with two different powers and allows every pair',()=>{
    const choices=Object.keys(POWERS) as PowerId[];
    expect(choices).toHaveLength(14);
    for(const cls of CLASS_IDS){
      const store=memory(),initial=savedAbilities(cls,store);
      expect(initial).toHaveLength(2);
      expect(new Set(initial).size).toBe(2);
      expect(initial.every(id=>choices.includes(id))).toBe(true);
      expect(store.length).toBe(0);
      for(const a of choices)for(const b of choices){
        expect(saveAbilities(cls,[a,b],store)).toBe(a!==b);
        if(a!==b)expect(savedAbilities(cls,store)).toEqual([a,b]);
      }
    }
  });
  it('keeps each class independent and resets only the selected one',()=>{
    const store=memory();
    saveAbilities('engineer',['veil','echo'],store);
    saveAbilities('medic',['bramble','spring'],store);
    expect(savedAbilities('engineer',store)).toEqual(['veil','echo']);
    expect(saveAbilities('engineer',null,store)).toBe(true);
    expect(savedAbilities('engineer',store)).toEqual(defaultAbilities('engineer'));
    expect(savedAbilities('medic',store)).toEqual(['bramble','spring']);
  });
  it('backs up powers and rejects malformed pairs before writing',()=>{
    const store=memory(),other=memory();
    saveAbilities('medic',['roots','veil'],store);
    expect(listSaves(store)[0].label).toMatch(/Medic/);
    expect(importSaves(exportSaves(store),other).ok).toBe(true);
    expect(savedAbilities('medic',other)).toEqual(['roots','veil']);
    for(const invalid of [[],null,{},['echo'],['echo','echo'],['veil','bramble','echo'],['__proto__','echo'],['KeyB','KeyK'],['Slash','echo']]){
      const raw=JSON.stringify({app:'frontline',data:{'frontline.other':'1',[ABILITY_PREFIX+'medic']:JSON.stringify(invalid)}});
      expect(importSaves(raw,other).ok).toBe(false);
      expect(other.length).toBe(1);
      expect(savedAbilities('medic',other)).toEqual(['roots','veil']);
    }
  });
  it('falls back safely for unreadable data or blocked storage',()=>{
    const store=memory();
    store.setItem(ABILITY_PREFIX+'leader','{');
    const first=savedAbilities('leader',store),copy=[...first];
    first.reverse();
    expect(savedAbilities('leader',store)).toEqual(copy);
    expect(saveAbilities('leader',['spring','veil'],{...store,setItem(){throw Error();}})).toBe(false);
    expect(store.getItem(ABILITY_PREFIX+'leader')).toBe('{');
  });
});
