import {it,expect} from 'vitest';
import {freshBell,bellAction,bellLobby,afterField,bellMission,openDispatches,type BellRun} from '../src/sim/BellRun';
import {storyPuzzles} from '../src/core/StoryPuzzles';
import {reportIds,reportUnlocks} from '../src/core/StorySave';
import {compareCheckpoint,describeCheckpoint} from '../src/sim/BellCheckpoint';
const party=['lead','guest'];
const completed=(id:string):BellRun=>({...freshBell(),stage:'done',solved:true,id,book:{'04':'mast'}});
it('shows mixed-party progress and choice conflicts before replacing a checkpoint',()=>{
  const run=completed('04');
  expect(compareCheckpoint(undefined,run)).toBeUndefined();
  expect(compareCheckpoint({...run,result:'Cleared'},run)).toBeUndefined();
  const saved={...completed('D02'),returnTo:'04',book:{'04':'bridge',D02:''}};
  expect(compareCheckpoint(saved,run)).toEqual({missing:['D02'],changed:['04']});
  expect(describeCheckpoint(saved)).toContain('Dispatch D02 after chapter 04');
  expect(compareCheckpoint({...run,stage:'battle',field:1},{...run,stage:'battle',field:0})).toBeDefined();
});
function action(r:BellRun,a:string,who=party[0]){
  return bellAction(bellLobby(r),a,who,party);
}
it('restricts dispatches to the leader at cleared chapter boundaries',()=>{
  for(let n=1;n<=16;n++){
    const r=completed(String(n).padStart(2,'0'));
    expect(openDispatches(r).map(c=>c.id)).toEqual(reportIds.filter((id,i)=>
      n>=reportUnlocks[Math.floor(i/3)]));
  }
  expect(action(completed('03'),'dispatchD01')).toBeUndefined();
  expect(action(completed('04'),'dispatchD01','guest')).toBeUndefined();
  expect(action(completed('04'),'dispatchD99')).toBeUndefined();
  expect(action({...completed('04'),stage:'battle'},'dispatchD01')).toBeUndefined();
});
it('chains dispatches across checkpoints and resumes the bookmarked main story',()=>{
  let run=completed('14');
  const fields=new Set<number>();
  for(const {id} of openDispatches(run)){
    run=action(run,'dispatch'+id)!;
    expect(run.returnTo).toBe('14');
    const talk=bellLobby(run);
    bellAction(talk,'brief','lead',party);
    run=bellAction(talk,'talk','guest',party)!;
    for(let i=0;i<6&&run.stage!=='done';i++){
      const d=bellLobby(JSON.parse(JSON.stringify(run)));
      if(run.stage==='battle'){
        const index=bellMission(run).chapter.index;
        expect(index).toBeGreaterThanOrEqual(17);
        fields.add(index);
        expect(afterField(run,false,true).stage).toBe('battle');
        run=afterField(run,true,true);
      }else{
        expect(run.stage).toBe('board');
        for(const step of storyPuzzles[id]){
          d.state=step.goal.slice();
          const n=bellAction(d,'check','lead',party);
          if(n){run=n;break;}
        }
      }
    }
    expect(run.stage).toBe('done');
    expect(action(run,'dispatch'+id)).toBeUndefined();
  }
  expect(fields.size).toBe(13);
  expect(action(run,'next')).toMatchObject({id:'15',book:run.book,stage:'talk'});
  const back=action(run,'returnMain')!;
  expect(back).toMatchObject({id:'14',stage:'done',book:run.book});
  expect(back.returnTo).toBeUndefined();
  expect(openDispatches(back)).toHaveLength(0);
  expect(action({...run,returnTo:'16'},'next')).toBeUndefined();
});
