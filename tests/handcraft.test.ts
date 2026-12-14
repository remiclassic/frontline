import { afterEach, expect, it, vi } from 'vitest';
import { Crafting } from '../src/warcamp/Crafting';
import { Conversations, vendor } from '../src/warcamp/Conversations';
import { Handcraft } from '../src/warcamp/Handcraft';
import { book, filtered } from '../src/warcamp/BenchBook';
import { benchRecipes } from '../src/core/Recipes';
import { loadHunter, newHunter, saveHunter } from '../src/core/Hunts';
import type { Game } from '../src/Game';
import type { CraftTables } from '../src/warcamp/CraftTables';

afterEach(()=>vi.unstubAllGlobals());

it.each([['armory','smith'],['tailor','tailor']])('links the %s host to the work table and keeps the original service', (place,station)=>{
  const script=new Conversations();
  script.begin(vendor(place));
  expect(script.panel()).toContain(`data-camp="bench:${station}"`);
  expect(script.panel()).toContain(`data-camp="${place}"`);
});

it('lets the forge pointer travel both ways and scores a four-strike run only once',()=>{
  const job=new Handcraft('smith','sunbands',false);
  for(let i=0;i<job.count;i++){
    for(let tick=0;tick<300&&Math.abs(job.needle-job.target)>.02;tick++)job.tick(1/60);
    expect(job.bonus).toBe(0);
    expect(job.work()).toBe(true);
  }
  expect(job.bonus).toBe(5);
  expect(job.work()).toBe(false);
  expect(job.step).toBe(4);
});

it('allows the same rewards with reduced motion and finishes after imperfect strikes',()=>{
  const perfect=new Handcraft('smith','sunbands',true);
  const learning=new Handcraft('smith','sunbands',true);
  perfect.tick(1);
  expect(perfect.needle).toBe(0);
  for(let i=0;i<4;i++){
    perfect.work(perfect.zone);
    learning.work(0);
  }
  expect(perfect.bonus).toBe(5);
  expect(learning.bonus).toBe(0);
  expect(learning.done).toBe(true);
});

it('gives each pattern six distinct eyelets and lets the player recover from a snag',()=>{
  const patterns=new Set<string>();
  for(const r of benchRecipes('tailor')){
    const job=new Handcraft('tailor',r.id,false);
    expect(new Set(job.pattern).size).toBe(6);
    patterns.add(job.pattern.join());
    expect(job.work((job.next+1)%6)).toBe(false);
    expect(job.step).toBe(0);
    for(const i of job.pattern)job.work(i);
    expect(job.done).toBe(true);
    expect(job.marks).toBe(5);
    expect(job.bonus).toBe(0);
  }
  expect(patterns.size).toBeGreaterThan(1);
});

function setup(){
  const data=new Map<string,string>();
  vi.stubGlobal('localStorage',{getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>data.set(k,v)});
  const h=newHunter();
  h.inventory['Scrap metal']=4;
  h.inventory.Cotton=4;
  expect(saveHunter(h,newHunter())).toBe(true);
  const g={choice:{cls:'leader'},audio:{play:vi.fn(),kingdom:vi.fn(),deny:vi.fn()},
    input:{padActive:false},settings:{data:{reducedMotion:true}}} as unknown as Game;
  const tables={strike:vi.fn(),display:vi.fn()} as unknown as CraftTables;
  const session=new Crafting(g,tables);
  const panel={scrollTop:0,querySelector:()=>null} as unknown as HTMLElement;
  const act=(op:string,v?:string)=>session.act(op,v,panel);
  return {session,act,h};
}

it('charges for a helm only on completion, with no auto-equip or repeat charge',()=>{
  const {session,act,h}=setup();
  session.visit('smith');
  act('pick','tinhelm');act('start');
  for(const i of [1,2,0])act('hit',String(i));
  expect(loadHunter()).toEqual(h);
  expect(session.cancel()).toBe(true);
  expect(loadHunter()).toEqual(h);
  act('start');
  for(const i of [1,2,0,1,1])act('hit',String(i));
  expect(loadHunter().inventory['Scrap metal']).toBe(2);
  expect(loadHunter().works).toMatchObject({gear:{},owned:['tinhelm'],xp:{Blacksmith:15}});
});

it('makes a repeatable cloth batch by keyboard and never overwrites a newer save',()=>{
  const {session,act}=setup();
  session.visit('tailor');
  act('pick','cloth');act('start');
  const stitch=()=>{for(let i=1;i<=6;i++)expect(session.key('Digit'+i)).toBe(true);};
  stitch();
  const previous=loadHunter();
  expect(previous.inventory).toMatchObject({Cotton:2,Cloth:3});
  expect(previous.works?.xp.Tailor).toBe(15);
  act('cancel');act('start');
  const other=structuredClone(previous);
  other.inventory.Timber=4;
  expect(saveHunter(other,previous)).toBe(true);
  stitch();
  expect(loadHunter()).toEqual(other);
  expect(session.render()).toContain('Not saved');
});

it('filters the ledger and links every ingredient to its source or refining recipe',()=>{
  const h=newHunter();
  for(const station of ['smith','tailor'] as const){
    const list=benchRecipes(station);
    expect(filtered(list,h,'Ready')).toEqual([list[0]]);
    expect(filtered(list,h,'Wearables').length+filtered(list,h,'Supplies').length).toBe(list.length);
    for(const r of list){
      const page=book(station,h,list,'All',r,false);
      expect(page).not.toMatch(/undefined|NaN/);
      if(!r.supplied)for(const name of Object.keys(r.cost))expect(page).toContain('artisan:find:'+name);
    }
  }
});
