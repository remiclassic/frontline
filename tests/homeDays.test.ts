import {expect,test} from 'vitest';
import {Hearth,hearthKey} from '../src/core/Hearth';
import {settleCompany} from '../src/core/Companions';
import {HomeStore} from '../src/warcamp/housing/HomeStore';
import {ROOMS} from '../src/warcamp/housing/InnPlan';
import {validHome} from '../src/warcamp/housing/HomePlan';
import {bookGifts,rested} from '../src/warcamp/housing/HomeDays';
import {books} from '../src/warcamp/housing/HomeBooks';
import type {CareerData} from '../src/core/Career';
import {match,world} from './harness';
function profile(){
  const data=new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)};
  const open=()=>new HomeStore(new Hearth(store),{} as CareerData,store);
  return {store,open};
}
test('a night at home pays out once, survives reload and clears with a credited return',()=>{
  const {store,open}=profile(),a=open();
  expect(a.home.life).toBeUndefined();
  expect(a.activity({kind:'garden'}).first).toBe(true);
  const blank=a.stock().flowers;
  expect(a.activity({kind:'sleep'})).toEqual({gift:'flowers',crowns:1,first:true});
  expect(open().stock().flowers).toBe(blank+1);
  expect(open().activity({kind:'sleep'})).toEqual({});
  expect(open().activity({kind:'garden'}).error).toBeTruthy();
  expect(open().hearth.data.crowns).toBe(7);
  const m=match(world('valley'),{teamSize:12,roleLimits:true},{team:1,cls:'leader'});
  m.winner=1;expect(settleCompany(m,store)).toBe(true);
  expect(settleCompany(m,store)).toBe(false);
  expect(open().hearth.data.crowns).toBe(13);
  expect(open().hearth.data.journal[0].crowns).toBe(6);
  expect(rested(open().hearth.data)).toBe(false);
  expect(open().day.done).toEqual([]);
  const next=match(world('valley'),{teamSize:12,roleLimits:true},{team:1,cls:'leader'});
  next.winner=0;settleCompany(next,store);
  expect(open().hearth.data.crowns).toBe(16);
  open().activity({kind:'garden'});
  expect(open().activity({kind:'sleep'}).gift).toBe('plant');
});
test('the reading list, progress and one-time keepsakes persist across all four volumes',()=>{
  const {open}=profile();
  for(const {id:title,pages} of books){
    const gift=bookGifts[title as keyof typeof bookGifts],before=open().stock()[gift]??0;
    const last=pages.length-1;
    expect(last).toBe(3);
    expect(open().activity({kind:'read',title,page:last,last}).error).toBeTruthy();
    expect(open().activity({kind:'bookmark',title,page:2,last}).error).toBeTruthy();
    for(let pass=0;pass<2;pass++){
      for(let page=1;page<=last;page++){
        expect(open().activity({kind:'bookmark',title,page,last})).toEqual({});
        expect(open().day.marks[title]).toBe(page);
      }
      expect(open().activity({kind:'read',title,page:last,last}).gift).toBe(pass?undefined:gift);
      expect(open().day.marks[title]).toBe(0);
      expect(open().stock()[gift]).toBe(before+1);
    }
  }
  expect(open().day.finished).toHaveLength(4);
  expect(open().day.done).toEqual(['read']);
  expect(open().hearth.data.crowns).toBe(6);
});
test('no extra stamps from another room, repeated pairs, stale tabs or duplicate letters',()=>{
  const {open}=profile(),a=open(),stale=open();
  a.hearth.recruit(0);
  a.hearth.change(d=>{d.members[0].bond=99;return true;});
  expect(a.activity({kind:'letter',member:1}).error).toBeTruthy();
  expect(a.activity({kind:'letter',member:0}).bond).toBe(1);
  expect(stale.activity({kind:'sleep'}).error).toMatch(/tab/);
  expect(a.buy(ROOMS[1])).toBe('');
  expect(a.activity({kind:'letter',member:0}).error).toBeTruthy();
  expect(a.activity({kind:'pairs',moves:3}).error).toBeTruthy();
  expect(a.activity({kind:'pairs',moves:9}).crowns).toBe(1);
  expect(a.activity({kind:'pairs',moves:5})).toEqual({});
  a.activity({kind:'pairs',moves:7});
  expect(open().day.best).toBe(5);
  expect(open().day.letter).toBe(0);
  expect(open().hearth.data.members[0].bond).toBe(100);
  expect(open().hearth.data.crowns).toBe(2);
});
test('unfinished growth survives the next trip and damaged progress is preserved',()=>{
  const {open,store}=profile(),a=open();
  a.activity({kind:'garden'});
  a.hearth.change(d=>{d.battles++;return true;});
  expect(a.day.sprout).toBe(true);
  expect(a.activity({kind:'sleep'}).gift).toBe('flowers');
  const broken=structuredClone(a.hearth.data);
  broken.housing!.life!.marks.moth=8;
  expect(validHome(broken.housing)).toBe(false);
  const raw=JSON.stringify(broken);
  store.setItem(hearthKey,raw);
  expect(open().activity({kind:'sleep'}).error).toMatch(/repair/);
  expect(store.getItem(hearthKey)).toBe(raw);
});
