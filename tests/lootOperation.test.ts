import { afterEach, expect, test, vi } from 'vitest';
import { fitsMode } from '../src/core/Battlefields';
import { BATTLEGROUPS, bgFor } from '../src/sim/Battlegroups';
import type { FactionId } from '../src/sim/Factions';
import { MAPS } from '../src/world/maps';
import { currentWeek } from '../src/loot/Economy';
import { settleOperation, weeklyOperation } from '../src/loot/Operations';
import { commit, newProfile, readProfile, validProfile } from '../src/loot/Store';
import { lockerOperation } from '../src/ui/LockerOperation';
import { FieldDrops } from '../src/loot/FieldDrops';
import { cleanup, match, run, sane, world } from './harness';

afterEach(()=>vi.useRealTimers());
const monday=(week:number)=>(week*7-3)*86400000;

test('operation schedules support all maps, approved weather, faction rosters and mobile variants',()=>{
  const p=newProfile('route');
  for(let season=700;season<704;season++){
    const maps=[new Set(),new Set(),new Set()];
    for(let i=0;i<4;i++){
      const week=season*4+i;
      const op=weeklyOperation(p,false,week), low=weeklyOperation(p,true,week);
      expect(weeklyOperation(p,false,week)).toEqual(op);
      expect(op.stages.map(b=>b.difficulty)).toEqual(['casual','normal','veteran']);
      for(const [stage,b] of op.stages.entries()){
        const m=MAPS[b.map], enemy=b.battlegroups![1];
        maps[stage].add(b.map);
        expect(fitsMode(m,b.mode),b.map+' '+b.mode).toBe(true);
        expect(m.weather.allowed).toContain(b.weather);
        expect(low.stages[stage].seed).toEqual(b.seed);
        expect(low.stages[stage].teamSize).toBeLessThan(b.teamSize);
        expect(bgFor(enemy,b.factions![1] as FactionId).id).toBe(enemy);
        if(stage===2){
          expect(enemy).toBe(op.theme.elite);
          expect(BATTLEGROUPS[op.theme.elite].faction).toBe(b.factions![1]);
          expect(b.mode).toBe('siege');
        }
      }
    }
    expect(maps.map(m=>m.size)).toEqual([4,4,4]);
  }
});

test('only current, matching stage victories pay once, with persistent progress and a named finale',()=>{
  const data=new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  for(let i=0;i<3;i++){
    const p=readProfile(store),op=weeklyOperation(p,i%2===1),b=op.battle!;
    expect(op.stage).toBe(i);
    const before=structuredClone(p);
    settleOperation(p,op,b,false);
    settleOperation(p,{...op,stage:i+1},b,true);
    settleOperation(p,{...op,week:op.week-1},b,true);
    settleOperation(p,op,{...b,seed:0},true);
    settleOperation(p,op,{...b,mode:'sandbox'},true);
    expect(p).toEqual(before);
    const result=commit(draft=>settleOperation(draft,op,b,true),p.revision,store);
    expect(result.ok,result.message).toBe(true);
    const saved=readProfile(store),item=saved.items.at(-1)!;
    expect(saved.items.length).toBe(p.items.length+1);
    if(i===2)expect(item.named).toBe(op.rewardId);
    else expect(item).toMatchObject({set:op.theme.set,rarity:i+2});
    expect(weeklyOperation(saved).stage).toBe(i+1);
    settleOperation(saved,op,b,true);
    expect(saved).toEqual(readProfile(store));
  }
  const p=readProfile(store);
  expect(weeklyOperation(p).battle).toBeUndefined();
  expect(lockerOperation(p)).toContain('Cleared');
  expect(lockerOperation(p)).toContain(p.items.at(-1)!.name);
});

test('four Monday resets grant four unique seals and the season award exactly once',()=>{
  vi.useFakeTimers();
  const start=2800,p=newProfile('season');
  const rewards=new Set<string>();
  for(let w=start;w<start+4;w++){
    vi.setSystemTime(monday(w)-1);
    expect(currentWeek()).toBe(w-1);
    vi.setSystemTime(monday(w));
    expect(currentWeek()).toBe(w);
    for(let i=0;i<3;i++){
      const op=weeklyOperation(p,i!==1);
      expect(op.stage).toBe(i);
      settleOperation(p,op,op.battle!,true);
      if(i===2)rewards.add(p.items.at(-1)!.named!);
    }
    expect(weeklyOperation(p).collection.filter(c=>c.earned)).toHaveLength(w-start+1);
    expect(validProfile(p)).toBe(true);
  }
  expect(rewards.size).toBe(4);
  expect(rewards.has('worldbreaker')).toBe(false);
  expect(p.materials.alloy).toBe(4);
  vi.setSystemTime(monday(start+4));
  expect(weeklyOperation(p).stage).toBe(0);
  expect(weeklyOperation(p).collection.every(c=>!c.earned)).toBe(true);
  expect(p.collection.filter(k=>k.startsWith('season-'))).toHaveLength(4);
});

test('live match-end settlements deliver one mission item and one stage bonus per win',()=>{
  vi.useFakeTimers({toFake:['Date']});
  vi.setSystemTime(monday(2900)+10000);
  const data=new Map<string,string>();
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v);}};
  for(let stage=0;stage<3;stage++){
    const p=readProfile(store);
    const op=weeklyOperation(p,stage===1),battle=op.battle!;
    const w=world(battle.map),m=match(w,battle);
    try{
      const drops=new FieldDrops(m,p,()=>{},true,store);
      drops.operation={week:op.week,stage};
      expect(m.deployPlayer('hq')).toBe(true);
      run(m,.1);
      expect(sane(m)).toBe('');
      m.winner=0;m.over=true;
      m.ev.emit('matchEnd');m.ev.emit('matchEnd');
      expect(drops.summary).toContain(op.name);
      const saved=readProfile(store);
      expect(saved.items.length).toBe(p.items.length+2);
      expect(weeklyOperation(saved).stage).toBe(stage+1);
      if(stage===2)expect(saved.items.at(-1)?.named).toBeTruthy();
    }finally{cleanup(w,m);}
  }
});
