import {it,expect} from 'vitest';
import {Frostfall,NIGHT_PAY,validFrostState} from '../src/core/Frostfall';
import {afterDark,frostHour,watchTime} from '../src/sim/FrostTime';
import {frostPolitics} from '../src/sim/FrostCity';
import {LOCKER_KEY,newProfile} from '../src/loot/Store';

const point={x:0,y:8,z:116},stats={time:59,kills:0,distance:149.3};
function deploy(startDark=true){
  const data=new Map([[LOCKER_KEY,JSON.stringify(newProfile('night'))]]);
  const store={getItem:(k:string)=>data.get(k)??null,setItem:(k:string,v:string)=>{data.set(k,v)}};
  const game=new Frostfall(store);
  expect(game.start('watch',false,'Lantern Yard',false,undefined,startDark).ok).toBe(true);
  return {game,store};
}

it('uses the saved sky clock when resuming even with day cycle switched off',()=>{
  const {game,store}=deploy();
  expect(frostHour(game.run!,false)).toBe(23);
  expect(game.checkpoint(point,stats,90,3,undefined,'exit0',{events:[],politics:frostPolitics(),hour:1.25}).ok).toBe(true);
  const restored=new Frostfall(store).run!;
  expect(frostHour(restored,false)).toBe(1.25);
  expect(watchTime(frostHour(restored,true))).toBe('01:15');
  expect(afterDark(1.25)).toBe(true);
  expect(afterDark(6)).toBe(false);
  expect(afterDark(19)).toBe(false);
  expect(afterDark(20)).toBe(true);
  expect(validFrostState({...game.state,active:{...restored,checkpoint:{...restored.checkpoint!,hour:24}}})).toBe(false);
});

it('keeps classic morning starts and migrates elapsed time in older saves',()=>{
  const {game}=deploy(false);
  const r=game.run!;
  delete r.startDark;
  expect(frostHour(r,true)).toBe(8);
  r.checkpoint={...point,...stats,time:90,hp:99,exposure:0};
  expect(frostHour(r,true)).toBe(9);
  expect(frostHour(r,false)).toBe(8);
  expect(validFrostState(game.state)).toBe(true);
});

it.each(['dead','abandoned','extracted'] as const)('settles one night reward per survived district on %s',result=>{
  const {game,store}=deploy(),initial=game.credits;
  const survived=['outer','outer','hollow','mile','unknown'];
  const reward=result==='extracted'?3*NIGHT_PAY:0;
  expect(game.finish(result,point,stats,{events:[],politics:frostPolitics(),survived}).ok).toBe(true);
  expect(game.state.report).toMatchObject({nightPay:reward,credits:reward});
  expect(game.credits).toBe(initial+reward);
  expect(game.finish(result,point,stats).ok).toBe(false);
  expect(new Frostfall(store).credits).toBe(initial+reward);
});
