import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import type { Game } from '../src/Game';
import { notebook, notebookKey } from '../src/core/AtlasNotebook';
import { blackwakeKey } from '../src/core/BlackwakeSave';
import { fieldModes } from '../src/core/Battlefields';
import { DEFAULT_LOOK } from '../src/core/Career';
import { Hearth } from '../src/core/Hearth';
import { recordMission } from '../src/core/Operations';
import { exportSaves, importSaves } from '../src/core/SaveData';
import { StoryRun } from '../src/core/StoryRun';
import { blankStep, freshStory, storyKey, validStory } from '../src/core/StorySave';
import { finishField, visitField } from '../src/core/WorldProgress';
import { LOCKER_KEY, newProfile } from '../src/loot/Store';
import { launchWorldQuest, questTrackingKey, trackedQuest, trackQuest, worldQuests } from '../src/ui/ascendant/WorldQuests';
import { ATLAS_MAP_IDS, MAPS } from '../src/world/maps';

function storage(){
  const data=new Map<string,string>();
  return {
    get length(){return data.size;},
    key:(i:number)=>[...data.keys()][i]??null,
    getItem:(k:string)=>data.get(k)??null,
    setItem:(k:string,v:string)=>{data.set(k,v);},
    removeItem:(k:string)=>{data.delete(k);},
    clear:()=>data.clear(),
  };
}
beforeEach(()=>{vi.stubGlobal('localStorage',storage());});
afterEach(()=>vi.unstubAllGlobals());
const get=(map:string,key:string)=>worldQuests(map).find(q=>q.key===key)!;
const game=()=>({
  state:'menu',story:new StoryRun(),ui:{openModal:vi.fn(),ops:{openOp:vi.fn()}},
  startFrontier:vi.fn(),camp:{open:vi.fn()},
}) as unknown as Game;

test('all 22 fields offer supported activities and only a win in that activity completes the entry',()=>{
  const ids=[...ATLAS_MAP_IDS,'amber'];
  expect(ids).toHaveLength(22);
  for(const id of ids){
    const row=get(id,'field:'+id);
    expect(row.state,id).toBe('available');
    if(row.launch.kind!=='field')throw Error(id);
    expect(fieldModes(MAPS[id])).toContain(row.launch.mode);
    visitField(id,row.launch.mode);
    finishField(id,row.launch.mode,false,42);
    expect(get(id,row.key).state).toBe('available');
    finishField(id,row.launch.mode,true,42);
    expect(get(id,row.key).state).toBe('complete');
  }
  expect(worldQuests('__proto__')).toEqual([]);
});

test('notebook discoveries are read without side effects and compare in either order',()=>{
  const note=notebook();
  expect(get('site-lantern-fleet','notebook:arrival').state).toBe('available');
  expect(localStorage.getItem(notebookKey)).toBeNull();
  note('arrival');
  expect(get('lanternfleet','notebook:arrival').detail).toContain('Ledger Steps');
  expect(get('ledger','notebook:departure').state).toBe('available');
  note('departure');
  expect(get('ledger','notebook:departure').detail).toContain('Both');
  note('sky');
  expect(get('meridian','notebook:sky').detail).toContain('archive');
  note('chart');
  expect(get('meridian','notebook:chart').state).toBe('complete');
});

test('tracking persists a single key and clears in the UI when the objective finishes',()=>{
  expect(trackQuest('story:01')).toBe(true);
  expect(trackQuest('story:02')).toBe(false);
  expect(trackedQuest()?.mapId).toBe('oakheart');
  expect(trackQuest('field:cinder')).toBe(true);
  expect(get('oakheart','story:01').tracked).toBe(false);
  expect(JSON.parse(localStorage.getItem(questTrackingKey)!)).toBe('field:cinder');
  const backup=exportSaves();
  localStorage.clear();
  expect(trackedQuest()).toBeUndefined();
  expect(importSaves(backup).ok).toBe(true);
  expect(trackedQuest()?.mapId).toBe('cinder');
  localStorage.setItem(questTrackingKey,JSON.stringify('story:01'));
  expect(get('oakheart','story:01').tracked).toBe(true);
  expect(trackQuest('story:01')).toBe(false);
  expect(trackedQuest()).toBeUndefined();
  trackQuest('field:cinder');
  finishField('cinder','convoy',true,350);
  expect(trackedQuest()).toBeUndefined();
  expect(get('cinder','field:cinder').tracked).toBe(false);
  expect(trackQuest('field:cinder')).toBe(false);
  expect(launchWorldQuest(game(),'field:cinder')).toBe(false);
});

test('story and report locks follow the live run and only the open briefing can launch',()=>{
  const g=game(),d=freshStory();
  expect(launchWorldQuest(g,'story:02')).toBe(false);
  expect(launchWorldQuest(g,'story:01')).toBe(true);
  expect(g.ui.openModal).toHaveBeenCalledWith('story');
  expect(get('briarwood','story:D01').state).toBe('locked');
  for(const id of ['01','02','03','04'])d.progress[id]={...blankStep(),done:true,battles:1,solved:true};
  d.choices.repair='mast';
  expect(validStory(d)).toBe(true);
  localStorage.setItem(storyKey,JSON.stringify(d));
  expect(get('oakheart','story:01').state).toBe('complete');
  expect(get('briarwood','story:D01').state).toBe('available');
  expect(get('frost','story:D04').state).toBe('locked');
  expect(launchWorldQuest(g,'story:D01')).toBe(true);
  expect(g.story.id).toBe('D01');
  expect(launchWorldQuest(g,'story:01')).toBe(false);
});

test('operation outcomes open the actual recovery branch and recheck stale selections',()=>{
  const g=game();
  expect(launchWorldQuest(g,'operation:highpass:0')).toBe(true);
  expect(g.ui.ops.openOp).toHaveBeenCalledWith('highpass');
  recordMission('highpass',0,{outcome:'loss',score:0,kills:0,tickets:0,reason:'test'});
  expect(get('alpine','operation:highpass:0').detail).toContain('Defeat');
  expect(get('alpine','operation:highpass:1').state).toBe('locked');
  expect(get('frost','operation:highpass:2').state).toBe('available');
  expect(launchWorldQuest(g,'operation:highpass:0')).toBe(false);
});

test('the night crossing requires the signed quay report and routes through the camp',()=>{
  const h=new Hearth(),g=game();
  expect(launchWorldQuest(g,'camp:bank:coast')).toBe(false);
  h.advanceQuay({type:'intro',cls:'engineer',look:{...DEFAULT_LOOK}});
  h.advanceQuay({type:'race',time:32});
  h.advanceQuay({type:'choose',route:'beacon'});
  h.advanceQuay({type:'rescued'});
  h.advanceQuay({type:'ending'});
  expect(get('coast','camp:bank:coast').state).toBe('locked');
  h.advanceQuay({type:'sign'});
  expect(get('coast','camp:quay:coast').state).toBe('complete');
  expect(launchWorldQuest(g,'camp:bank:coast')).toBe(true);
  expect(g.camp!.open).toHaveBeenCalledWith('bank');
});

test('parallel trails share receipts and launch at the selected location',()=>{
  const p=newProfile(),g=game();
  p.receipts['tide-salt-0']=1;
  localStorage.setItem(LOCKER_KEY,JSON.stringify(p));
  expect(get('shattered','trail:salt:shattered').detail).toContain('1/3');
  expect(get('coast','trail:salt:coast').detail).toContain('1/3');
  expect(launchWorldQuest(g,'trail:salt:shattered')).toBe(true);
  expect(g.startFrontier).toHaveBeenCalledWith(expect.objectContaining({map:'shattered',mode:'leviathan'}));
  expect(launchWorldQuest(g,'frostfall:roll')).toBe(true);
  expect(g.ui.openModal).toHaveBeenCalledWith('frostfall');
});

test('the city journal follows the next location, its final choice and the saved outcome',()=>{
  const p=newProfile(),stories=['roll-nell'];
  p.frostfall={version:1,revision:1,runs:1,rep:0,records:[],stories};
  localStorage.setItem(LOCKER_KEY,JSON.stringify(p));
  expect(get('site-frostfall','frostfall:roll').detail).toContain('Unfold the paper bus');
  stories.push('roll-list','roll-bo','roll-stamp');
  localStorage.setItem(LOCKER_KEY,JSON.stringify(p));
  expect(get('frostfall','frostfall:roll').detail).toContain('Leave the only copy with Nell');
  stories.push('roll-home');
  localStorage.setItem(LOCKER_KEY,JSON.stringify(p));
  expect(get('frostfall','frostfall:roll').state).toBe('complete');
});

test('Blackwake reflects the signed expedition and damaged story saves stay intact',()=>{
  const g=game();
  expect(launchWorldQuest(g,'camp:blackwake:shattered')).toBe(true);
  expect(g.camp!.open).toHaveBeenCalledWith('blackwake');
  localStorage.setItem(blackwakeKey,JSON.stringify({
    version:1,cls:'leader',look:{...DEFAULT_LOOK},difficulty:'normal',stage:'complete',
    ending:'evacuate',checkpoint:{room:4,clues:3,secret:true,shortcut:true},
  }));
  expect(get('shattered','camp:blackwake:shattered').state).toBe('complete');
  localStorage.setItem(storyKey,'{');
  expect(launchWorldQuest(g,'story:01')).toBe(false);
  expect(localStorage.getItem(storyKey)).toBe('{');
});

test('damaged pointers do not dispatch and a blocked store allows tracking during this visit',()=>{
  localStorage.setItem(questTrackingKey,'{"bad":true}');
  expect(trackedQuest()).toBeUndefined();
  expect(launchWorldQuest(game(),'constructor')).toBe(false);
  vi.stubGlobal('localStorage',undefined);
  expect(trackQuest('field:reedlight')).toBe(true);
  expect(trackedQuest()?.mapId).toBe('reedlight');
});
