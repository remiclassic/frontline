import { describe, expect, it } from 'vitest';
import { exportSaves, importSaves, listSaves } from '../src/core/SaveData';
import { commitment, ending, StoryRun } from '../src/core/StoryRun';
import { blankStep, chapterIds, current, finished, freshStory, isOpen, progressLabel, reportIds,
  storyKey, StorySave, validStory } from '../src/core/StorySave';
import type { StoryChoices } from '../src/core/StoryChapters';

class MemoryStore {
  entries=new Map<string,string>();
  fail:'none'|'quota'|'denied'|'silent'='none';
  get length(){return this.entries.size}
  key(i:number){return [...this.entries.keys()][i]??null}
  getItem(k:string){
    if(this.fail==='denied')throw Error('Storage unavailable');
    return this.entries.get(k)??null;
  }
  setItem(k:string,v:string){
    if(this.fail==='quota'||this.fail==='denied')throw Error('Storage full');
    if(this.fail!=='silent')this.entries.set(k,v);
  }
  removeItem(k:string){this.entries.delete(k)}
}
const load=(store:MemoryStore)=>new StoryRun(new StorySave(store));
const first:Required<StoryChoices>={repair:'mast',train:'millwrights',seal:'public',basin:'orchard'};
const other:Required<StoryChoices>={repair:'span',train:'printers',seal:'council',basin:'rail'};
// Only the four pieces of data used by the settlement boundary. These tests
// exercise real phase and save logic without simulating a full battlefield.
function result(win=true,spawnCount=1,frontier?:{extracted:boolean;personal:number}){
  return {
    winner:win?0:1,playerSummary:()=>({team:0,spawnCount}),frontier,endReason:'Test verdict'
  } as unknown as Parameters<StoryRun['settle']>[0];
}
function battle(run:StoryRun){
  const phase=run.beginBattle();
  expect(phase).toBeDefined();
  run.settle(result(true,1,phase?.frontier?{extracted:true,personal:150}:undefined));
}
function complete(run:StoryRun,id:string,choices=first){
  expect(run.start(id),id).toBe(true);
  for(let i=0;i<6&&!run.data.progress[id]?.done;i++){
    expect(run.id).toBe(id);
    switch(run.stage){
      case 'battle':battle(run);break;
      case 'puzzle':expect(run.solve(false,id==='16'?choices.basin:undefined)).toBe(true);break;
      case 'choice':expect(run.choose(choices[commitment(id)!.key])).toBe(true);break;
      case 'bell':expect(run.ring()).toBe(true);break;
      default:throw Error('Missing step for '+id);
    }
  }
  expect(run.data.progress[id],id).toMatchObject({done:true,solved:true,battles:['08','D02'].includes(id)?2:1});
}
function through(n:number,store=new MemoryStore()){
  const run=load(store);
  for(const id of chapterIds.slice(0,n))complete(run,id);
  return run;
}

describe('The Ninth Bell campaign',()=>{
  it('reaches homecoming through all sixteen combinations with each commitment reflected in the ending',()=>{
    const endings=new Set<string>();
    for(let mask=0;mask<16;mask++){
      const route={repair:mask&1?'span':'mast',train:mask&2?'printers':'millwrights',
        seal:mask&4?'council':'public',basin:mask&8?'rail':'orchard'} as const;
      const store=new MemoryStore();
      let run=load(store);
      expect(progressLabel(run.data)).toMatch(/Start/);
      expect(run.start('02')).toBe(false);
      expect(run.start('bogus')).toBe(false);
      for(const [index,id] of chapterIds.entries()){
        expect(current(run.live)).toBe(id);
        complete(run,id,route);
        const saved=run.live;
        run=load(store);
        expect(run.live).toEqual(saved);
        expect(finished(run.live)).toBe(index+1);
      }
      expect(run.id).toBe('16');
      expect(run.stage).toBe('done');
      expect(run.live.choices).toEqual(route);
      expect(progressLabel(run.live)).toContain('16/16');
      endings.add(ending(run.live.choices).join(' '));
      expect(store.length).toBe(1);
    }
    expect(endings.size).toBe(16);
  });

  it('opens the 12 detours in groups of three at 4, 8, 12 and 14 without advancing the main route',()=>{
    const store=new MemoryStore(),run=load(store);
    expect(run.start('D01')).toBe(false);
    for(const id of chapterIds){
      complete(run,id);
      const n=Number(id);
      const unlocked=[4,8,12,14].filter(t=>t<=n).length*3;
      expect(reportIds.filter(k=>isOpen(run.live,k))).toEqual(reportIds.slice(0,unlocked));
      const next=current(run.data);
      for(const k of reportIds.slice(0,unlocked)){
        if(run.data.progress[k]?.done||k==='D12')continue;
        complete(run,k);
        expect(finished(run.live)).toBe(n);
        expect(run.id).toBe(next);
      }
    }
    complete(run,'D12');
    expect(run.id).toBe('16');
    expect(load(store).data).toEqual(run.live);
    expect(Object.keys(run.live.progress)).toHaveLength(28);
    expect(run.live.choices).toEqual(first);
  });

  it('resumes between train and convoy, retains a solved puzzle across retries and awaits the decision',()=>{
    const store=new MemoryStore();
    let run=through(7,store);
    run.start('08');
    expect(run.beginBattle()).toBeUndefined();
    expect(run.choose('printers')).toBe(false);
    expect(run.solve(true)).toBe(true);
    expect(run.solve(false)).toBe(false);
    battle(run);
    run=load(store);
    expect(run.phase.battle.mode).toBe('convoy');
    run.beginBattle();
    run.settle(result(false));
    expect(run.progress).toMatchObject({battles:1,solved:true,assisted:true,losses:1,done:false});
    expect(run.result).toMatch(/retry/i);
    run=load(store);
    battle(run);
    run=load(store);
    expect(run.stage).toBe('choice');
    expect(run.choose('mast')).toBe(false);
    expect(run.choose('printers')).toBe(true);
    expect(run.id).toBe('09');
    expect(load(store).data.choices.train).toBe('printers');
  });

  it('rejects duplicate, cancelled, undeployed and superseded battle outcomes',()=>{
    const run=load(new MemoryStore());
    run.start('01');
    expect(run.ring()).toBe(false);
    expect(run.solve(false)).toBe(false);
    run.beginBattle();
    expect(run.playing).toBe(true);
    expect(run.beginBattle()).toBeUndefined();
    expect(run.start('01')).toBe(false);
    run.cancel();
    run.settle(result());
    expect(run.progress).toEqual(blankStep());
    run.beginBattle();
    run.save.update(d=>{d.difficulty='veteran'});
    run.settle(result());
    expect(run.progress).toEqual(blankStep());
    run.beginBattle();
    run.settle(result(true,0));
    expect(run.stage).toBe('battle');
    expect(run.result).toMatch(/deploy/i);
    expect(run.progress.losses).toBe(1);
    battle(run);
    const revision=run.live.revision;
    run.settle(result());
    expect(run.live.revision).toBe(revision);
    expect(run.progress.battles).toBe(1);
    expect(run.stage).toBe('puzzle');
  });

  it.each([3,10])('continues after a played loss on chapter %s but requires deployment',n=>{
    const run=through(n-1);
    run.start(chapterIds[n-1]);
    run.beginBattle();
    run.settle(result(false,0));
    expect(run.stage).toBe('battle');
    run.beginBattle();
    run.settle(result(false));
    expect(run.stage).toBe('puzzle');
    expect(run.result).toMatch(/bell book|pattern/i);
  });

  it.each([7,14])('requires personal cargo and extraction on chapter %s even if the army wins',n=>{
    const run=through(n-1);
    run.start(chapterIds[n-1]);
    if(run.stage==='puzzle')run.solve(false);
    for(const f of [{personal:150,extracted:false},{personal:0,extracted:true}]){
      run.beginBattle();
      run.settle(result(true,1,f));
      expect(run.stage).toBe('battle');
      expect(run.progress.battles).toBe(0);
    }
    run.beginBattle();
    run.settle(result(false,1,{personal:150,extracted:true}));
    expect(run.data.progress[chapterIds[n-1]]).toMatchObject({battles:1,losses:2});
  });

  it('retains the final selection until the player rings, then isolates replay decisions and report results',()=>{
    const store=new MemoryStore();
    let run=through(15,store);
    run.start('16');
    battle(run);
    expect(run.solve(false)).toBe(false);
    expect(run.ring()).toBe(false);
    expect(run.solve(false,'orchard')).toBe(true);
    run=load(store);
    expect(run.stage).toBe('bell');
    expect(run.solve(false,'rail')).toBe(false);
    expect(finished(run.data)).toBe(15);
    expect(run.ring()).toBe(true);
    expect(run.ring()).toBe(false);
    complete(run,'D02');
    const before=store.getItem(storyKey);
    for(const id of ['04','08','12','16','D02']){
      complete(run,id,other);
      expect(run.replay).toBe(true);
      expect(run.stage).toBe('done');
      if(id==='16')expect(run.data.choices.basin).toBe('rail');
      expect(run.live.choices).toEqual(first);
      expect(store.getItem(storyKey)).toBe(before);
      run.exitPractice();
      expect(run.replay).toBe(false);
      expect(run.id).toBe('16');
    }
  });
});

describe('Ninth Bell storage',()=>{
  it('refuses stale results without overwriting a newer run',()=>{
    const store=new MemoryStore(),old=load(store);
    old.start('01');old.beginBattle();
    const replacement=load(store);
    replacement.save.write(freshStory(),true);
    replacement.start('01');
    const raw=store.getItem(storyKey);
    old.settle(result());
    expect(old.live).toEqual(replacement.live);
    expect(old.result).toMatch(/checkpoint changed/i);
    expect(old.save.warning).toMatch(/another tab/i);
    expect(store.getItem(storyKey)).toBe(raw);
  });

  it('round-trips midway through a detour and rejects an invalid story before writing any backup key',()=>{
    const source=new MemoryStore(),dest=new MemoryStore();
    const run=through(4,source);
    run.start('D02');run.solve(true);battle(run);
    expect(progressLabel(run.live)).toContain('detour');
    expect(listSaves(source)[0].label).toContain('Ninth Bell');
    expect(importSaves(exportSaves(source),dest)).toEqual({ok:true,count:1});
    const restored=load(dest);
    expect(restored.data).toEqual(run.data);
    expect(restored.phase.battle.mode).toBe('frontlines');
    const raw=dest.getItem(storyKey);
    for(const bad of [
      {...run.live,choices:{repair:'not-an-option'}},
      {...run.live,choices:{}},
      {...run.live,selected:'D10'},
      {...run.live,version:9},
      {...run.live,difficulty:'overflow'},
      {...run.live,progress:{...run.live.progress,'D01':{...blankStep(),assisted:true}}},
      {...run.live,progress:{...run.live.progress,'D02':{...run.progress,losses:-1}}}
    ]){
      const doc={app:'frontline',data:{'frontline.test':'42',[storyKey]:JSON.stringify(bad)}};
      expect(importSaves(JSON.stringify(doc),dest).ok).toBe(false);
      expect(dest.getItem('frontline.test')).toBeNull();
      expect(dest.getItem(storyKey)).toBe(raw);
    }
  });

  it('rejects skipped chapters, impossible phase counts, and a stranded completed puzzle',()=>{
    const base=freshStory(),done={...blankStep(),solved:true,battles:1,done:true};
    expect(validStory({...base,progress:{'02':done}})).toBe(false);
    expect(validStory({...base,progress:{'01':{...done,battles:12}}})).toBe(false);
    expect(validStory({...base,progress:{'01':{...done,done:false}}})).toBe(false);
  });

  it('blocks a damaged record until an explicit replacement, archiving its original text',()=>{
    const store=new MemoryStore();
    store.setItem(storyKey,'{broken');
    const save=new StorySave(store);
    expect(save.blocked).toBe(true);
    expect(save.warning).toMatch(/unreadable/i);
    expect(save.update(d=>{d.difficulty='casual'})).toBe(false);
    expect(store.getItem(storyKey)).toBe('{broken');
    expect(save.write(freshStory(),true)).toBe(true);
    const archive=[...store.entries.keys()].find(k=>k.startsWith('frontline.recovery.story.'))!;
    expect(JSON.parse(store.getItem(archive)!).raw).toBe('{broken');
    expect(save.warning).toBe('');
    expect(save.blocked).toBe(false);
  });

  it.each(['quota','denied','silent'] as const)('keeps session progress through a %s write failure, then persists when storage recovers',fail=>{
    const store=new MemoryStore();
    store.fail=fail;
    const run=load(store);
    if(fail==='denied')expect(run.save.warning).toMatch(/unavailable/i);
    expect(run.start('01')).toBe(true);
    expect(run.save.warning).toMatch(/visit/i);
    const savedRun=run.data.run;
    run.save.refresh();
    expect(run.data.run).toBe(savedRun);
    store.fail='none';
    battle(run);
    expect(run.save.warning).toBe('');
    expect(load(store).progress.battles).toBe(1);
    expect(load(store).data.run).toBe(savedRun);
  });
});
