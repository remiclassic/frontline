import {it,expect} from 'vitest';
import {freshBell,bellAction,bellLobby,afterField,bellMission,type BellRun} from '../src/sim/BellRun';
import {storyPuzzles} from '../src/core/StoryPuzzles';
import {storyChapters} from '../src/core/StoryChapters';

it('walks all 16 chapters through durable transitions and both express stages',()=>{
  const people=['one','two'];
  let r:BellRun=freshBell(),battles=0;
  for(let chapter=1;chapter<=16;chapter++){
    expect(Number(r.id)).toBe(chapter);
    let talk=bellLobby(r);
    bellAction(talk,'brief','one',people);
    r=bellAction(talk,'talk','two',people)!;
    expect(r.stage).toBe(storyChapters[chapter-1].puzzleFirst?'board':'battle');
    for(let turn=0;turn<9&&r.stage!=='done';turn++){
      const d=bellLobby(JSON.parse(JSON.stringify(r)));
      switch(r.stage){
        case 'board':
          for(const step of storyPuzzles[r.id]){
            if(step.board.kind==='basin')break;
            d.state=step.goal.slice();
            const result=bellAction(d,'check','one',people);
            if(result){r=result;break;}
          }
          break;
        case 'battle':
          expect(bellMission(r).chapter.index).toBe(battles++);
          expect(afterField(r,true,false).stage).toBe('battle');
          r=afterField(r,!['03','10'].includes(r.id),true);
          break;
        case 'vote':
          expect(bellAction(d,'vote1','two',people)).toBeUndefined();
          r=bellAction(d,'vote0','one',people)!;break;
        case 'bell':
          expect(bellAction(d,'ring','one',people)).toBeUndefined();
          r=bellAction(d,'ring','two',people)!;break;
        default:throw Error('unexpected stage');
      }
    }
    expect(r.stage).toBe('done');
    expect(Object.keys(r.book)).toHaveLength(chapter);
    if(chapter<16)r=bellAction(bellLobby(r),'next','one',people)!;
  }
  expect(battles).toBe(17);
  expect(r.book).toMatchObject({'04':'mast','08':'millwrights','12':'public','16':'orchard'});
});
