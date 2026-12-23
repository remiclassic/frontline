import {expect,test} from 'vitest';
import {DEFAULT_LOOK} from '../src/core/Career';
import {EventBus} from '../src/core/Events';
import {dawnwokenLook,HollowNight,hollowKey,undeadLook,validHollow} from '../src/core/HollowNight';
import {exportSaves,importSaves,listSaves} from '../src/core/SaveData';
import type {Match} from '../src/sim/Match';
import type {NightDifficulty} from '../src/sim/ZombieSurvival';

function memory(){
  const data=new Map<string,string>();
  return {
    get length(){return data.size;},
    key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>{data.set(k,v);},
    removeItem:(k:string)=>{data.delete(k);},
  };
}

// Snapshot a finished run to exercise repeat wins and invalid end events.
// zombies.test.ts also plays a full match through both gate verdicts.
function finish(campaign:HollowNight,difficulty:NightDifficulty='story'){
  const ev=new EventBus();
  const n={difficulty,phase:'escape',waves:5,cleared:5,progress:1,completed:0,
    skinEarned:false,legendaryEarned:false,bossDefeated:difficulty==='nightmare',powers:0,startPowers:0};
  const m={ev,zombies:n,over:true,winner:0,player:{team:0,state:'alive'}};
  campaign.bind(m as unknown as Match);
  for(let i=1;i<=3;i++){
    n.completed=i;
    ev.emit('nightTrial');
  }
  return {n,m,end:()=>ev.emit('matchEnd')};
}

test('only a living extraction counts and powers carry into the next attempt',()=>{
  const store=memory(),campaign=new HollowNight(store);
  expect(campaign.toggle()).toBe(false);
  expect(store.length).toBe(0);
  const {m,n,end}=finish(campaign);
  expect(n.startPowers).toBe(0);
  m.over=false;end();m.over=true;
  m.player.state='down';end();m.player.state='alive';
  n.cleared=4;end();n.cleared=5;
  n.completed=2;end();n.completed=3;
  n.progress=.99;end();n.progress=1;
  m.winner=1;end();
  expect(campaign.unlocked).toBe(false);
  expect(n.skinEarned).toBe(false);
  const retry=new HollowNight(store);
  expect(retry.unlocked).toBe(false);
  const next=finish(retry);
  expect(next.n.startPowers).toBe(3);
  next.end();
  expect(next.n.skinEarned).toBe(true);
  expect(retry.equipped).toBe(false);
  expect(retry.toggle()).toBe(true);
  expect(new HollowNight(store).equipped).toBe(true);
});

test('the original reward covers all difficulties and repeat wins preserve the outfit through backup and restore',()=>{
  const store=memory(),campaign=new HollowNight(store);
  for(const difficulty of ['nightmare','story','story','normal'] as const){
    const {n,end}=finish(campaign,difficulty);
    end();
    expect(n.skinEarned).toBe(difficulty==='nightmare');
    if(n.skinEarned)campaign.toggle();
    expect(campaign.equipped).toBe(true);
  }
  expect(listSaves(store)[0].label).toContain('Dawnwoken');
  const copy=memory();
  expect(importSaves(exportSaves(store),copy).ok).toBe(true);
  const loaded=new HollowNight(copy);
  expect(loaded.equipped).toBe(true);
  for(const d of ['nightmare','story','normal'] as const)expect(loaded.escaped(d)).toBe(true);
  expect(loaded.toggle()).toBe(true);
  expect(new HollowNight(copy).equipped).toBe(false);
  expect(new HollowNight(copy).unlocked).toBe(true);
});

test('Nightmare alone awards Grave Sovereign, only on a full living escape',()=>{
  const store=memory(),h=new HollowNight(store);
  for(const d of ['story','normal'] as const){
    finish(h,d).end();
    expect(h.owns('graveking')).toBe(false);
    expect(h.toggle('graveking')).toBe(false);
  }
  h.toggle();
  const run=finish(h,'nightmare');
  run.n.bossDefeated=false;run.end();
  expect(h.owns('graveking')).toBe(false);
  run.n.bossDefeated=true;
  run.m.player.state='down';run.end();
  run.m.player.state='alive';run.n.progress=.999;run.end();
  run.n.progress=1;run.n.completed=2;run.end();
  expect(h.owns('graveking')).toBe(false);
  run.n.completed=3;run.end();
  expect(run.n.legendaryEarned).toBe(true);
  expect(run.n.skinEarned).toBe(false);
  expect(h.skin).toBe('dawnwoken');
  expect(h.toggle('graveking')).toBe(true);
  const repeat=finish(h,'nightmare');
  repeat.end();
  expect(repeat.n.legendaryEarned).toBe(false);
  const backup=memory();
  expect(importSaves(exportSaves(store),backup).ok).toBe(true);
  const loaded=new HollowNight(backup);
  expect(loaded.skin).toBe('graveking');
  loaded.toggle('dawnwoken');
  expect(loaded.skin).toBe('dawnwoken');
  loaded.toggle('graveking');
  loaded.toggle('graveking');
  expect(new HollowNight(backup).skin).toBeNull();
});

test('Nightmare as the first victory awards both skins and an older tab preserves the choice',()=>{
  const store=memory(),a=new HollowNight(store),b=new HollowNight(store);
  const run=finish(a,'nightmare');
  run.end();
  expect([run.n.skinEarned,run.n.legendaryEarned,a.skin]).toEqual([true,true,null]);
  a.toggle('graveking');
  finish(b,'story').end();
  expect(new HollowNight(store).skin).toBe('graveking');
});

test('previous Nightmare winners inherit ownership and keep their original outfit',()=>{
  const store=memory();
  for(const equipped of [true,false]){
    store.setItem(hollowKey,JSON.stringify({powers:3,escapes:['nightmare'],equipped}));
    const h=new HollowNight(store);
    expect(h.skin).toBe(equipped?'dawnwoken':null);
    expect(h.owns('graveking')).toBe(true);
    expect(h.toggle('graveking')).toBe(true);
    expect(new HollowNight(store).skin).toBe('graveking');
  }
});

test('an older run in a second tab cannot erase a newer unlock or outfit',()=>{
  const store=memory(),a=new HollowNight(store),b=new HollowNight(store);
  finish(a,'normal').end();
  a.toggle();
  finish(b,'story').end();
  const saved=new HollowNight(store);
  expect(saved.escaped('normal')).toBe(true);
  expect(saved.escaped('story')).toBe(true);
  expect(saved.equipped).toBe(true);
});

test('malformed saves and impossible unlocks fail closed before import writes any key',()=>{
  const store=memory();
  const base={powers:3,escapes:['story'],equipped:true};
  for(const invalid of [null,{},'story',{...base,powers:4},{...base,powers:-1},
    {...base,powers:1.5,escapes:[],equipped:false},{...base,powers:2},{...base,equipped:1},
    {...base,legendary:1},{...base,legendary:true},{...base,escapes:['nightmare'],legendary:true,equipped:false},
    {...base,escapes:[]},{...base,escapes:['story','story']},{...base,escapes:['other']}]){
    expect(validHollow(invalid)).toBe(false);
    const raw=JSON.stringify(invalid);
    const doc=JSON.stringify({app:'frontline',data:{'frontline.extra':'1',[hollowKey]:raw}});
    expect(importSaves(doc,store).ok).toBe(false);
    expect(store.length).toBe(0);
    const loaded=new HollowNight({getItem:()=>raw,setItem:()=>{}});
    expect([loaded.saved,loaded.unlocked,loaded.equipped,loaded.powers]).toEqual([false,false,false,0]);
  }
});

test('blocked storage keeps earned rewards usable for the current session and can recover on a later save',()=>{
  const store=memory();
  let blocked=true;
  const campaign=new HollowNight({...store,setItem:(k,v)=>{
    if(blocked)throw Error('Storage full');
    store.setItem(k,v);
  }});
  finish(campaign).end();
  expect(campaign.unlocked).toBe(true);
  expect(campaign.saved).toBe(false);
  expect(new HollowNight(store).unlocked).toBe(false);
  blocked=false;
  campaign.toggle();
  expect(campaign.saved).toBe(true);
  expect(new HollowNight(store).equipped).toBe(true);
});

test('the skin covers worn armour without mutating it or changing unrelated choices',()=>{
  const look=Object.freeze({...DEFAULT_LOOK,helmet:'made-hood',cape:'royal-dawn',badge:'star',pack:'ruck'});
  const changed=dawnwokenLook(look);
  expect(undeadLook(look,'graveking')).toMatchObject({helmet:'graveking',cape:'graveking',gloves:'graveking',
    badge:look.badge,vehicle:look.vehicle,celebration:look.celebration});
  expect(changed).toMatchObject({helmet:'dawnwoken',cape:'dawnwoken',gloves:'dawnwoken',
    badge:look.badge,vehicle:look.vehicle,celebration:look.celebration});
  expect(look).toMatchObject({helmet:'made-hood',cape:'royal-dawn',pack:'ruck'});
});
