import { expect,test } from 'vitest';
import { finished,resolve,start,stops,won,type Move,type State } from '../src/watch/Road';
import { seconds } from '../src/watch/Performer';
import { takes } from '../src/watch/takes';

test('every route can lead to a full rescue and food never goes negative',()=>{
  const wins=new Set<string>();
  function visit(state:State,path:string){
    if(finished(state)){
      if(won(state))for(let i=0;i<path.length;i++)wins.add(i+path[i]);
      return;
    }
    stops[state.index].routes.forEach((r,i)=>{
      if(r.food+state.food<0){
        expect(()=>resolve(state,r,true)).toThrow();
        return;
      }
      const next=resolve(state,r,true);
      expect(next.food).toBeGreaterThanOrEqual(0);
      visit(next,path+i);
    });
  }
  visit(start(),'');
  expect(wins.size).toBe(18);
});
test('a missed shortcut uses two bells and a late arrival cannot count as a rescue',()=>{
  const route=stops[0].routes[1];
  expect(resolve(start(),route,false).bells).toBe(12);
  const out=resolve({...start(),bells:1},route,false);
  expect(finished(out)).toBe(true);
  expect(out.index).toBe(0);
  expect(()=>resolve(out,route,true)).toThrow();
});
test('both takes of all 32 actions are reachable and all sequences have valid durations',()=>{
  const used=new Set<Move>(['Idle01','Death01','Hit_Head','LayToIdle']);
  for(const stop of stops)for(const r of stop.routes)for(const move of r.moves)used.add(move);
  expect(Object.keys(takes)).toHaveLength(64);
  for(const id of Object.keys(takes))expect(used.has(id.slice(2) as Move),id).toBe(true);
  for(const k of used)for(const v of ['M','F'] as const)expect(seconds(k,v),k).toBeGreaterThanOrEqual(0);
});
