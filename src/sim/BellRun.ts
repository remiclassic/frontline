import {storyChapters,storyPhases} from '../core/StoryChapters';
import {begin,decisions,play,question,type Journal,type Session} from './PartyStory';
import {storyPuzzles} from '../core/StoryPuzzles';
import {bellBattleIndex} from './BellRewards';
export {visitOnly} from './BellCheckpoint';

export type BellRun={id:string;field:number;solved:boolean;book:Journal;returnTo?:string;
 stage:'talk'|'board'|'battle'|'vote'|'bell'|'done';result?:string};
export function freshBell():BellRun{return {id:'01',field:0,solved:false,stage:'talk',book:{}};}
// Match StorySave.reportUnlocks without importing local Captain storage on the server.
const unlocks=[4,8,12,14];
export function openDispatches(run:BellRun){
  const main=Number(run.returnTo??run.id);
  return storyChapters.filter(({id})=>id.startsWith('D')
    &&main>=unlocks[Math.floor((Number(id.slice(1))-1)/3)]&&!Object.hasOwn(run.book,id));
}
export function bellPhase(run:BellRun){
  return storyPhases(run.id,decisions(run.book),'normal')[run.field];
}
export function bellLobby(run:BellRun):Session{
  const d=begin(run.id)!;
  d.run=run;d.stage=run.stage;d.answer=run.book[run.id]??'';
  if(d.stage==='board'){
    const p=storyPuzzles[d.id][0];
    d.state=p.start.slice();
    if(p.board.kind==='pipes'&&run.book['08']==='printers')d.state[2]=p.goal[2];
  }
  return d;
}
function advance(run:BellRun){
  const chapter=storyChapters.find(c=>c.id===run.id)!;
  if(!run.solved&&chapter.puzzleFirst)run.stage='board';
  else if(bellPhase(run))run.stage='battle';
  else if(!run.solved)run.stage='board';
  else if(question(run.id)&&!run.book[run.id])run.stage='vote';
  else if(run.id==='16')run.stage='bell';
  else {run.stage='done';run.book[run.id]??='';}
  return run;
}
export function afterField(run:BellRun,win:boolean,deployed:boolean){
  const n=structuredClone(run);
  if(n.stage!=='battle')throw Error('Unexpected story battle');
  if(!deployed||!win&&!['03','10'].includes(n.id)){
    n.result='Your company regrouped. Retry this battle.';return n;
  }
  n.result=win?'Field objective complete.':n.id==='03'?'A patrol brings the bell book through the trenches.':'The press crew escaped with the pattern.';
  n.field++;
  return advance(n);
}
// A changed stage is a durable boundary. Intermediate board moves remain in memory.
export function bellAction(d:Session,a:string,who:string,party:string[]){
  const run=d.run!;
  if(!party.includes(who)||party.length<2)return;
  const n=structuredClone(run);delete n.result;
  if(d.stage==='done'&&who===party[0]){
    const main=n.returnTo??n.id;
    const dispatch=openDispatches(n).find(c=>a==='dispatch'+c.id);
    if(dispatch)return {...freshBell(),id:dispatch.id,returnTo:main,book:n.book};
    if(a==='returnMain'&&n.returnTo){
      const back:BellRun={...freshBell(),id:main,stage:'done',solved:true,book:n.book};
      back.field=storyPhases(main,decisions(n.book),'normal').length;
      return back;
    }
    if(a==='next'&&main!=='16')
      return {...freshBell(),id:String(Number(main)+1).padStart(2,'0'),book:n.book};
    return;
  }
  if(d.stage==='bell'&&a==='ring'){
    d.votes[who]=1;d.last=who;
    if(party.every(k=>d.votes[k])){n.stage='done';return n;}
    return;
  }
  const prev=d.stage;
  if(!play(d,a,who,party,run.book)||prev===d.stage)return;
  if(prev==='board')n.solved=true;
  if(prev==='vote')n.book[n.id]=d.answer;
  return advance(n);
}
export function bellMission(run:BellRun){
  const phase=bellPhase(run),c=storyChapters.find(q=>q.id===run.id)!;
  const index=bellBattleIndex(run.id,run.field);
  return {map:phase.battle.map,mode:phase.battle.mode,side:phase.scenario?.playerTeam??0,
    title:c.title,brief:phase.objective,chapter:{id:'ninth-bell',index,
    reserves:0,supplies:0,choices:decisions(run.book),story:run.id,field:run.field}};
}
