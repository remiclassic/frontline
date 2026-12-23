import {expect,it} from 'vitest';
import {Frostfall,validFrostState} from '../src/core/Frostfall';
import {stories,storyProgress,validStories} from '../src/core/FrostStories';
import {LOCKER_KEY,newProfile} from '../src/loot/Store';
import {FROSTFALL,frostBuildings,frostHaven} from '../src/world/Frostfall';
import {frostSurvivors} from '../src/sim/FrostSurvivors';
import {nearQuest,questPoint,questPoints,questDialogue} from '../src/sim/FrostQuests';
import {storyBook} from '../src/ui/FrostStoryBook';
import type {Game} from '../src/Game';
import {frostEvents,frostPolitics} from '../src/sim/FrostCity';
import {Match} from '../src/sim/Match';
import type {Soldier} from '../src/sim/Soldier';
import {world} from './harness';

function deploy(){
  const values=new Map([[LOCKER_KEY,JSON.stringify(newProfile('story'))]]);
  const store={
    fail:false,
    getItem:(k:string)=>values.get(k)??null,
    setItem(k:string,v:string){
      if(this.fail&&k===LOCKER_KEY)throw new DOMException('full','QuotaExceededError');
      values.set(k,v);
    },
  };
  const ledger=new Frostfall(store);
  expect(ledger.start('watch',false,frostHaven.name).ok).toBe(true);
  return {ledger,store};
}
const stats={time:172,distance:205,kills:0};
function complete(ledger:Frostfall,quest:string,branch:number){
  for(let i=0;i<7;i++){
    const choices=questPoints(ledger.state).filter(q=>q.quest===quest);
    if(!choices.length)return;
    const p=choices[branch]??choices[0];
    expect(nearQuest(ledger.state,p)).toBe(p);
    expect(ledger.quest(p.id,p).ok,p.id).toBe(true);
    expect(ledger.quest(p.id,p).ok,p.id+' replay').toBe(false);
    for(const other of choices)expect(ledger.quest(other.id,other).ok).toBe(false);
  }
  throw Error('Story route did not terminate');
}

it('places every clue and speaker inside the named building with a clear interaction from the aisle',()=>{
  const {col,terrain}=world('frostfall',FROSTFALL);
  for(const q of stories)for(const step of q.steps){
    const p=questPoint(step),b=frostBuildings.find(a=>a.id===p.lot)!;
    expect(p.floor,step.id).toBeLessThan(b.levels);
    expect(p.y).toBe(8+4*p.floor);
    if(p.person)expect(frostSurvivors.find(a=>a.id===p.person)).toMatchObject({x:p.x,y:p.y,z:p.z});
    const pos={x:b.x+(p.prop==='records'?-1:p.prop==='divider'?1:0),y:p.y,z:p.z};
    expect(Math.max(terrain.heightAt(pos.x,pos.z),col.groundTop(pos.x,pos.z,pos.y)),step.id).toBeCloseTo(pos.y);
    expect(col.resolveCircle({...pos},.4,pos.y,1.75),step.id).toBeFalsy();
    const d=Match.prototype.reachableSupply.call({col} as Match,{pos} as Soldier,p.x,p.y,p.z,2.35);
    expect(d,step.id).toBeLessThan(2.35);
  }
});

it('rejects wrong floors, distant actions and forged, reordered or incompatible story paths',()=>{
  const {ledger}=deploy(),s=ledger.state;
  const p=questPoints(s)[0];
  expect(validFrostState(s)).toBe(true);
  expect(ledger.quest(p.id,{...p,y:p.y+4}).ok).toBe(false);
  expect(ledger.quest(p.id,{...p,x:p.x+3}).ok).toBe(false);
  expect(ledger.quest('qs-roll-home',p).ok).toBe(false);
  expect(ledger.state.stories).toBeUndefined();
  expect(validStories(['roll-nell','line-len','roll-list'])).toBe(true);
  for(const bad of [null,{},['other'],['roll-home'],['roll-nell','roll-nell'],['line-len','line-fay'],
    stories[0].steps.map(step=>step.id)]){
    expect(validFrostState({...s,stories:bad as string[]})).toBe(false);
  }
});

it('persists progress across death, abandonment and a failed write without advancing twice',()=>{
  const {ledger,store}=deploy(),first=questPoints(ledger.state)[0];
  store.fail=true;
  expect(ledger.quest(first.id,first).ok).toBe(false);
  expect(ledger.state.stories).toBeUndefined();
  store.fail=false;
  expect(ledger.quest(first.id,first).ok).toBe(true);
  expect(ledger.finish('dead',first,stats).ok).toBe(true);
  expect(ledger.quest(first.id,first).ok).toBe(false);
  const next=new Frostfall(store);
  expect(next.start('watch',false,frostHaven.name).ok).toBe(true);
  const second=questPoints(next.state)[0];
  expect(next.quest(second.id,second).ok).toBe(true);
  expect(next.finish('abandoned',second,stats).ok).toBe(true);
  expect(new Frostfall(store).state.stories).toEqual(['roll-nell','roll-list']);
});

it('shows two trackable addresses and their costs before a decision, then records only the chosen ending',()=>{
  const {ledger}=deploy();
  const g={frost:{position:frostHaven,waypoint:''}} as unknown as Game;
  for(let i=0;i<4;i++){
    const p=questPoints(ledger.state)[0];
    expect(ledger.quest(p.id,p).ok).toBe(true);
  }
  const choice=storyBook(g,ledger,true);
  expect(choice).toContain('qs-roll-air');
  expect(choice).toContain('qs-roll-home');
  expect(choice).toContain('35 credits · 2 supplies');
  expect(choice).toContain('Draws patrols');
  complete(ledger,'roll',1);
  const after=storyBook(g,ledger,true);
  expect(after).not.toContain('qs-roll-air');
  expect(after).toContain('Earlier entries');
  expect(after).toContain('+1 reputation per completed contract');
  expect(storyBook(g,ledger,false)).not.toContain('frost-track');
});

it.each([0,1])('accounts for all three permanent outcomes on route %i exactly once',branch=>{
  const {ledger,store}=deploy();
  const original=ledger.credits,premium=ledger.premium;
  for(const q of stories)complete(ledger,q.id,branch);
  const saved=new Frostfall(store);
  expect(questPoints(saved.state)).toHaveLength(0);
  for(const id of ['nell','bo','len','fay','ada','esme'])expect(questDialogue(saved.state,id)).toBeTruthy();
  expect(saved.credits).toBe(original+165);
  expect(saved.state.city?.supplies).toBe(11);
  expect(saved.premium).toBe(premium-(branch===0?6:0));
  for(const q of stories)expect(storyProgress(q,saved.state).last?.reward).toBeDefined();
  const city={politics:frostPolitics(),events:[{...frostEvents[1],id:'ev-1-1',until:250}]};
  expect(saved.checkpoint(frostHaven,stats,100,0,undefined,undefined,city).ok).toBe(true);
  expect(saved.state.city?.supplies).toBe(branch===0?14:13);
  expect(saved.loot('aid').ok).toBe(true);
  expect(saved.finish('extracted',frostHaven,stats,city).ok).toBe(true);
  const report=saved.state.report!;
  expect(report.rep).toBe(branch===0?1:2);
  expect(report.credits).toBe((branch===0?65:45)+(report.secured[0].good?report.secured[0].value:0));
  expect(report.xp).toBe(branch===0?47:107);
  expect(saved.state.city?.supplies).toBe(15);
});
