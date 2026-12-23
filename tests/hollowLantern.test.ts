import {afterEach,beforeEach,expect,test,vi} from 'vitest';
import {Scene} from 'three/webgpu';
import {advanceMuck,collectMuckBook,discoveriesKey,lanternState,muckCase,runLantern,validDiscoveries} from '../src/core/CampDiscoveries';
import {freshLantern,proceed,standing,rank,runs} from '../src/core/HollowLantern';
import {Moonmuck,muckSites} from '../src/warcamp/Moonmuck';
import {bindSlot} from '../src/core/CaptainStorage';
import {exportSaves,importSaves} from '../src/core/SaveData';
import type {Walker} from '../src/warcamp/Walker';
import type {Game} from '../src/Game';

beforeEach(()=>{
  const db=new Map<string,string>();
  vi.stubGlobal('localStorage',{
    get length(){return db.size;},key:(i:number)=>[...db.keys()][i]??null,
    getItem:(k:string)=>db.get(k)??null,setItem:(k:string,v:string)=>db.set(k,v),
    clear:()=>db.clear(),removeItem:(k:string)=>db.delete(k)
  });
});
afterEach(()=>{bindSlot('');vi.unstubAllGlobals();});
function solve(ending:string){
  for(const id of ['soup','wick','tally'])collectMuckBook(id);
  for(const step of ['tap','ask','inspect',ending,'seal'])expect(advanceMuck(step)).toBe(true);
}

test('old saves, interruptions, forged reports and Captain boundaries',()=>{
  expect(runLantern('nell','accept')).toBe(false);
  bindSlot('b'.repeat(32));
  solve('signed');
  expect(lanternState()).toEqual(freshLantern());
  expect(runLantern('nell','direct')).toBe(false);
  expect(runLantern('nell','accept')).toBe(true);
  expect(runLantern('wick','take')).toBe(false);
  expect(runLantern('soup','take')).toBe(true);
  const save=exportSaves();
  localStorage.clear();
  importSaves(save);
  expect(lanternState()?.stage).toBe('carry');
  expect(muckCase().goods).toEqual(['seal']);
  bindSlot('');
  expect(lanternState()).toBeUndefined();
  solve('quiet');
  const journal=JSON.parse(localStorage.getItem(discoveriesKey)!);
  for(const lantern of [null,{stage:'lost',reports:[]},{stage:'idle',reports:['fake']},
    {stage:'carry',reports:['route','route','route']},{stage:'idle',reports:Array(4).fill('route')}]){
    expect(validDiscoveries({...journal,lantern})).toBe(false);
  }
  expect(validDiscoveries({...journal,cellar:undefined,lantern:freshLantern()})).toBe(false);
  vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw Error('quota');});
  expect(runLantern('nell','accept')).toBe(false);
  expect(lanternState()).toEqual(freshLantern());
});

test('all eight report combinations finish and no contract pays twice',()=>{
  for(let mask=0;mask<8;mask++){
    const s=freshLantern();
    let points=0;
    for(const [i,job] of runs.entries()){
      expect(proceed(s,'nell','accept')).toBe(true);
      expect(proceed(s,job.pickup,'take')).toBe(true);
      expect(proceed(s,job.drop,'deliver')).toBe(true);
      expect(proceed(s,'watch','evidence')).toBe(false);
      if(mask&(1<<i)){
        expect(proceed(s,'watch','look')).toBe(true);
        expect(proceed(s,job.lead,'trace')).toBe(true);
        expect(proceed(s,'watch','evidence')).toBe(true);
        points+=2;
      }else{
        expect(proceed(s,'watch','route')).toBe(true);
        points++;
      }
      expect(proceed(s,'watch','route')).toBe(false);
      expect(standing(s)).toBe(points);
    }
    expect(rank(points)).toBe(points>=5?'Keeper of the Wick':'Lamplighter');
    expect(proceed(s,'nell','accept')).toBe(false);
  }
});

test('world prompts, Flint, notice, rank shortcut and final letter',()=>{
  solve('quiet');
  const game={terrain:{heightAt:()=>0},gr:{scene:new Scene()},audio:{award:vi.fn(),door:vi.fn()}} as unknown as Game;
  const w={actor:{root:new Scene()},teleport(x:number,z:number,yaw:number,y=0){Object.assign(this,{x,z,yaw,y});}} as unknown as Walker;
  const m=new Moonmuck(game,w);
  const at=(id:string)=>{
    const site=muckSites.find(s=>s.id===id||id==='watch'&&!s.id&&s.x<0);
    Object.assign(w,{x:site!.x,z:site!.z,y:0});
  };
  const click=(id:string)=>{
    expect(m.journal()).toContain('data-camp="muck:run-'+id+'"');
    m.act('run-'+id);
  };
  for(const [i,job] of runs.entries()){
    m.cellar.enter();
    Object.assign(w,{x:0,z:-2});
    click(i===2?'direct':'accept');
    m.cellar.leave();
    if(i!==2){
      at(job.pickup);
      expect(m.prompt()).toContain('Collect');
      click('take');
    }
    at(job.drop);
    click('deliver');
    at('watch');
    expect(m.prompt()).toContain('summons');
    if(i===1){click('route');continue;}
    click('look');
    at(job.lead);
    click('trace');
    Object.assign(w,{x:-3,z:-18});
    click('evidence');
  }
  expect(m.journal()).toContain('Keeper of the Wick');
  expect(m.journal()).toContain('fourth house');
  expect(muckCase().stage).toBe('quiet');
  m.dispose();
});
