import {it,expect} from 'vitest';
import {found,readRealm,saveRealm,plan,battlefield,applyReinforcements,resolveTurn,recruit,rivalGroup,rivalBonus,validRealm} from '../src/core/Realm';

it('migrates legacy v1 on settlement and spends rival supplies independently',()=>{
  const legacy=found('nwc');
  let raw=JSON.stringify(legacy);
  const store={getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v;}};
  const r=readRealm(0,store)!;
  expect(r.rivalStores).toBeUndefined();
  expect(rivalGroup(r)).not.toBe('combined');
  const e=plan(0,r,1,'combined'),b=battlefield(e),m={tickets:[b.tickets,b.tickets]};
  applyReinforcements(m,e);
  expect(m.tickets).toEqual([220,180+rivalBonus(r)]);
  const lost=resolveTurn(e,-1);
  expect(lost.threat).toBeGreaterThanOrEqual(0);
  expect(lost.rivalArmy!).toBeGreaterThan(lost.army);
  expect(lost.rivalStores).toBe(2);
  expect(rivalGroup(lost)).toBe('combined');
  expect(saveRealm(0,lost,r,store)).toBe(true);
  expect(saveRealm(0,resolveTurn(e,1),r,store)).toBe(false);
  expect(readRealm(0,store)).toEqual(lost);
});

it('limits reinforcement spending to once per turn, rejects invalid settlements and forged group picks',()=>{
  const r=found('aurora'),boost=recruit(r)!;
  expect(boost.army).toBe(100);expect(boost.stores).toBe(1);
  expect(recruit({...boost,stores:4,army:60})).toBeNull();
  expect(recruit({...r,stores:1})).toBeNull();
  const e=plan(0,boost,1,'light');
  expect(e.group).toBe('combined');
  expect(()=>resolveTurn({...e,team:1},1)).toThrow();
  expect(()=>resolveTurn({...e,group:'light'},1)).toThrow();
  expect(()=>resolveTurn({...e,target:8},1)).toThrow();
  expect(resolveTurn(e,1).recruited).toBe(false);
  expect(validRealm({...r,rivalArmy:999})).toBe(false);
  expect(validRealm({...r,rivalStores:-1})).toBe(false);
});

it('refuses nonpersistent writes and invalid slots without replacing loaded data',()=>{
  const r=found('nwc'),next=resolveTurn(plan(0,r,1,'combined'),1);
  const store={getItem:()=>JSON.stringify(r),setItem:()=>{}};
  expect(saveRealm(0,next,r,store)).toBe(false);
  expect(saveRealm(3,next,r,store)).toBe(false);
  expect(saveRealm(0,next,r,{...store,setItem:()=>{throw Error('quota');}})).toBe(false);
  expect(readRealm(0,store)).toEqual(r);
});
