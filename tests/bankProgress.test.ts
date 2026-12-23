import { expect, test } from 'vitest';
import { DEFAULT_LOOK } from '../src/core/Career';
import { Hearth, hearthKey, validHearth } from '../src/core/Hearth';
import { nextBank, validQuay, type BankEvent, type QuayRoute } from '../src/core/Quay';

const captain={cls:'leader',look:DEFAULT_LOOK} as const;
function memory(){
  const entries=new Map<string,string>();
  return {getItem:(k:string)=>entries.get(k)??null,setItem:(k:string,v:string)=>{entries.set(k,v)}};
}
function sign(h:Hearth,route:QuayRoute){
  h.advanceQuay({type:'intro',...captain});
  h.advanceQuay({type:'race',time:19});
  h.advanceQuay({type:'choose',route});
  for(const type of ['rescued','ending','sign'] as const)h.advanceQuay({type});
  return h.quay;
}
const start={type:'depart',cls:'engineer',look:{...DEFAULT_LOOK,scarf:'wakegold'}} as const;
test('a new captain must earn a duty before boarding and cannot skip the night crossing',()=>{
  const h=new Hearth(memory());
  expect(h.advanceBank(start)).toBe(false);
  const q=sign(h,'beacon');
  expect(validQuay({...q,stage:'rescue',bank:nextBank(q,start)})).toBe(false);
  expect(h.advanceBank(start)).toBe(true);
  expect(h.advanceBank({type:'land'})).toBe(false);
  expect(h.advanceBank({type:'sign'})).toBe(false);
  expect(h.advanceBank({type:'speak',worker:'baker'})).toBe(false);
  expect(validQuay({...h.quay,bank:{...h.quay.bank,route:'alongside'}})).toBe(false);
  expect(validQuay({...h.quay,bank:{...h.quay.bank,first:'porter'}})).toBe(false);
  expect(validQuay({...h.quay,bank:{...h.quay.bank,stage:'complete'}})).toBe(false);
});
test.each(['alongside','beacon'] as const)('every stage resumes the signed %s duty, even after a time trial',route=>{
  const db=memory(),h=new Hearth(db),before=sign(h,route);
  const first=route==='alongside'?'baker':'porter';
  const events:BankEvent[]=[start,{type:'midway'},{type:'land'},{type:'passage'},{type:'speak',worker:first},
    {type:'speak',worker:first==='baker'?'porter':'baker'},{type:'letters'},{type:'post'},{type:'sign'}];
  for(const event of events){
    expect(h.advanceBank(event)).toBe(true);
    const copy=new Hearth(db);
    expect(copy.quay).toEqual(h.quay);
    expect(copy.quay).toMatchObject({...before,bank:{cls:'engineer',look:start.look}});
    expect(copy.advanceBank(event)).toBe(false);
  }
  const completed=h.quay.bank;
  expect(completed).toMatchObject({stage:'complete',first});
  expect(h.advanceQuay({type:'trial',time:17})).toBe(true);
  expect(h.quay.bank).toEqual(completed);
  expect(h.quay.route).toBe(route);
  expect(validHearth(h.data)).toBe(true);
});
test('importing an old signed notice brings just Chapter I into a fresh camp once',()=>{
  const h=new Hearth(memory()),other=new Hearth(memory());
  const crowns=h.data.crowns;
  expect(h.importQuay(other.quay)).toBe(false);
  sign(other,'beacon');
  other.advanceBank(start);
  other.change(d=>{d.crowns+=99;return true});
  expect(h.importQuay(other.quay)).toBe(true);
  expect(h.data.crowns).toBe(crowns+2);
  expect(h.quay.route).toBe('beacon');
  expect(h.quay.bank).toBeUndefined();
  expect(h.importQuay(sign(new Hearth(memory()),'alongside'))).toBe(false);
  expect(h.quay.route).toBe('beacon');
  expect(h.data.crowns).toBe(crowns+2);
  expect(h.advanceBank(start)).toBe(true);
});
test('a stale tab cannot overwrite the first worker or take the keepsakes twice',()=>{
  const db=memory(),h=new Hearth(db);
  sign(h,'alongside');
  for(const event of [start,{type:'midway'},{type:'land'},{type:'passage'}] as const)h.advanceBank(event);
  const other=new Hearth(db);
  expect(h.advanceBank({type:'speak',worker:'baker'})).toBe(true);
  expect(other.advanceBank({type:'speak',worker:'porter'})).toBe(false);
  expect(new Hearth(db).quay.bank?.first).toBe('baker');
  expect(db.getItem(hearthKey)).toBeTruthy();
});
