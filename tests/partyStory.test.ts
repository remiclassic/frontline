import {expect,it} from 'vitest';
import {begin,decisions,play} from '../src/sim/PartyStory';
import {storyPuzzles,puzzleSolved} from '../src/core/StoryPuzzles';
import {chapterScenario,quests} from '../src/sim/LiveCampaign';
const party=['leader','guest'];
for(const [id,steps] of Object.entries(storyPuzzles))it('shared investigation '+id,()=>{
  const d=begin(id)!;
  let turn=0;
  const act=(a:string)=>expect(play(d,a,party[turn++%2],party,{}),a).toBe(true);
  act('brief');act('talk');
  for(const [phase,p] of steps.entries()){
    if(p.board.kind==='basin')break;
    expect(d.phase).toBe(phase);
    const goal=p.goal;
    switch(p.board.kind){
      case 'pick':act('pick'+goal[0]);break;
      case 'path':goal.slice(p.start.length).forEach(i=>act('path'+i));break;
      case 'counter':case 'pipes':case 'overlay':
        goal.forEach((v,i)=>{
          for(let j=0;d.state[i]!==v&&j<40;j++)act(p.board.kind==='pipes'?'pipe'+i:p.board.kind==='overlay'?'rotate':(d.state[i]>v?'minus':'plus')+i);
        });break;
      case 'swap':
        goal.forEach((v,i)=>{
          const j=d.state.indexOf(v);
          if(j!==i){act('swap'+i);act('swap'+j);}
        });break;
      case 'lamps':case 'bridge':case 'cargo':
        goal.forEach(i=>act(({lamps:'lamp',bridge:'cell',cargo:'sack'} as Record<string,string>)[p.board.kind]+i));break;
      case 'road':act('road2');act('well');act('road3');break;
      case 'water':{
        const moves=d.state.flatMap((_,i)=>['fill'+i,'drain'+i,...d.state.map((_,j)=>'pour'+i+j)]);
        const seen=new Set<string>(),queue=[d.state];
        while(queue.length&&!puzzleSolved(p,d.state)){
          const state=queue.shift()!;
          for(const a of moves){
            d.state=state;
            if(play(d,a,party[0],party,{})&&!seen.has(String(d.state))){
              seen.add(String(d.state));queue.push(d.state);
              if(puzzleSolved(p,d.state))break;
            }
          }
        }
      }
    }
    expect(puzzleSolved(p,d.state),p.title).toBe(true);
    act('check');
  }
  if(d.stage==='vote'){
    expect(play(d,'vote1','guest',party,{})).toBe(true);
    expect(d.stage).toBe('vote');
    expect(play(d,'vote0','leader',party,{})).toBe(true);
    expect(d.answer).toBeTruthy();
  }
  expect(d.stage).toBe('saving');
});
it('guards participation and applies the majority decision to marsh weather',()=>{
  const d=begin('04')!,group=[...party,'third'];
  expect(play(d,'talk','outsider',group,{})).toBe(false);
  expect(play(d,'brief','leader',['leader'],{})).toBe(false);
  for(const a of ['brief','talk','pick3','check','vote1'])play(d,a,'leader',group,{});
  for(const who of group.slice(1))play(d,'vote0',who,group,{});
  expect(d.answer).toBe('mast');
  const sc=chapterScenario({id:'bell-fields',index:quests.indexOf('06'),reserves:0,supplies:0,choices:decisions({'04':d.answer})});
  expect(sc?.weather).toBe('clear');
});
