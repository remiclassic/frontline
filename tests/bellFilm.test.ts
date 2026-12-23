import { describe, it, expect } from 'vitest';
import { afterStep, availableScenes, sequence, type Moment } from '../src/core/BellScript';
import { storyChapters, type StoryChoices } from '../src/core/StoryChapters';
import { blankStep, freshStory, StorySave, validStory } from '../src/core/StorySave';
import { StoryRun } from '../src/core/StoryRun';

const paths:Required<StoryChoices>[]=Array.from({length:16},(_,n)=>({
  repair:n&1?'mast':'span',train:n&2?'millwrights':'printers',
  seal:n&4?'council':'public',basin:n&8?'orchard':'rail'
}));

describe('The Ninth Bell screenplay',()=>{
  it('unlocks 90 scenes exactly once in playable order, including both convoy interludes',()=>{
    let scenes=0;
    for(const {id,puzzleFirst} of storyChapters){
      const p=blankStep(), seen:Moment[]=['open'];
      const beat=(moment:Moment)=>{
        seen.push(moment);
        expect(afterStep(id,p),id).toBe(moment);
        expect(availableScenes(id,p),id).toEqual(seen);
      };
      expect(availableScenes(id,p)).toEqual(['open']);
      p.losses++;
      expect(availableScenes(id,p)).toEqual(['open']);
      if(puzzleFirst)p.solved=true;else p.battles++;
      beat('bridge');
      if(id==='08'||id==='D02'){p.battles++;beat('crossing')}
      if(puzzleFirst)p.battles++;else p.solved=true;
      if(['04','08','12','16'].includes(id))beat('decision');
      p.done=true;beat('close');
      scenes+=seen.length;
      for(const moment of seen)for(const path of paths){
        const script=sequence(id,moment,path);
        expect(script.length,id+' '+moment).toBeGreaterThanOrEqual(2);
        for(const line of script){
          if(Array.isArray(line)){
            expect(line[0].trim()).toBeTruthy();
            expect(line[1].trim()).toBeTruthy();
            expect(line[1].length).toBeLessThan(132);
          }else{
            expect(line.replies.length).toBe(2);
            expect(line.replies.every(r=>r.every(word=>word.trim()))).toBe(true);
          }
        }
      }
    }
    expect(scenes).toBe(90);
  });
  it('pays off each of the 16 routes and keeps the first reply in the prologue',()=>{
    const scenes=paths.map(c=>JSON.stringify(sequence('16','close',c)));
    expect(new Set(scenes).size).toBe(16);
    const first=sequence('01','open',{});
    expect(first.some(b=>!Array.isArray(b))).toBe(true);
    expect(first.filter(l=>Array.isArray(l)&&l[3]).map(l=>l[3])).toEqual(['chord','call','roll','hush','ninth','knock']);
  });
  it('keeps old saves valid and remembers a watched opening without awarding the battle',()=>{
    const old=freshStory();old.progress['01']=blankStep();
    let raw=JSON.stringify(old);
    const store={getItem:()=>raw,setItem:(_:string,v:string)=>{raw=v}};
    const run=new StoryRun(new StorySave(store));
    expect(validStory(old)).toBe(true);
    expect(run.introduced('02')).toBe(false);
    expect(run.introduced('01')).toBe(true);
    expect(new StorySave(store).data.progress['01']).toEqual({...blankStep(),introduced:true});
    expect(run.stage).toBe('battle');
    expect(validStory({...old,progress:{'01':{...blankStep(),introduced:1}}})).toBe(false);
  });
});
