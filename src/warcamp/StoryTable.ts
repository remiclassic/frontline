import {bellPhase,openDispatches,type BellRun} from '../sim/BellRun';
import {compareCheckpoint,describeCheckpoint,visitOnly} from '../sim/BellCheckpoint';
import {BEAST_PATTERNS,harvestPart,harvestText} from '../loot/BeastPatterns';
import {storyChapters} from '../core/StoryChapters';
import {ending} from '../core/StoryRun';
import {storyPuzzles} from '../core/StoryPuzzles';
import {question,decisions,type Study,type Journal} from '../sim/PartyStory';
import {mountStoryPuzzle} from '../ui/StoryPuzzle';

export type StudyMessage={practice?:boolean;stored?:boolean;t:'study';room:string;saved?:BellRun;study:Study|null;book:Journal;crew?:string;host?:string;visitor?:boolean};
const contacts=['Clover','The clerk','Wisp','Fern','Bramble','Rivet','Nell','Fen','The surveyor','The foreman','Wisp','Clover','Nell','Rivet','Timber','Clover',
  'The night porter','The dyers','The clerk','The ranger','The surveyor','The boatwrights','The growers','The saltwrights','The mountain choir','The potters','The caravan driver','The laundry crew'];
export function storyTable(host:HTMLElement,m:StudyMessage,leader:boolean,me:string,players:{id:string;captain:{name:string}}[],send:(action:string,id?:string)=>void){
  const d=m.study;
  const chosen=host.querySelector('select')?.value??host.dataset.chapter;
  host.replaceChildren();
  function line(tag:string,text:string){
    const el=document.createElement(tag);el.textContent=text;host.append(el);return el;
  }
  function button(text:string,action:string){
    const el=line('button',text);
    el.onclick=()=>send(action);
    return el;
  }
  const run=d?.run;
  if(m.practice)line('small',m.stored?'Unranked story | Host practice checkpoint | No XP or loot':'Unranked story | Room only | No XP or loot');
  if(run)line('small','THE NINTH BELL   /   '+(run.returnTo?'Dispatch '+run.id+' · After chapter '+Number(run.returnTo):'Chapter '+Number(run.id)+' of 16'));
  else line('small','THE NINTH BELL   /   '+Object.keys(m.book).length+' of 28 investigations');
  if(!d){
    line('h3','The Ninth Bell · Campaign');
    line('p','Follow the story together through 16 chapters. Optional dispatches open after chapters 4, 8, 12 and 14. Checkpoints save between conversations, investigations, battles and decisions.');
    const saved=m.saved;
    if(saved){
      const complete=saved.returnTo?'Dispatch complete':saved.id==='16'?'Campaign complete':'Chapter complete';
      line('p','Your checkpoint · '+saved.id+' · '+storyChapters.find(c=>c.id===saved.id)?.title+' · '+(saved.stage==='done'?complete:saved.stage));
    }
    if(leader&&players.length>=2){
      if(saved)button('Resume The Ninth Bell','resumeRun');
      button('Start The Ninth Bell','newRun');
    }
    line('h3','Party story table · Standalone');
    line('p','Study any chapter together. Includes story spoilers. Battles launch separately under Co-op adventures.');
    const select=document.createElement('select');select.setAttribute('aria-label','Story investigation');
    for(const c of storyChapters){
      const done=Object.hasOwn(m.book,c.id);
      const decision=question(c.id)?.options.find(o=>o[0]===m.book[c.id]);
      select.add(new Option((done?'✓ ':'')+c.id+' · '+c.title+(decision?' · '+decision[1]:''),c.id));
    }
    if(chosen)select.value=chosen;
    host.append(select);
    if(!leader||players.length<2){line('p',leader?'Invite another Captain to open the table.':'The party leader selects the investigation.');return;}
    const start=button('Open investigation','begin');
    start.onclick=()=>send('begin',select.value);
    line('small','A replay replaces the party’s co-op choice. Solo stories stay separate.');
    return;
  }
  host.dataset.chapter=d.id;
  const i=storyChapters.findIndex(c=>c.id===d.id),c=storyChapters[i],npc=contacts[i];
  const q=question(c.id);
  line('h3',c.id+' · '+c.title);
  const last=players.find(p=>p.id===d.last);
  if(last)line('small','Last action · '+last.captain.name);
  if(players.length<2)line('p','Waiting for another Captain. Share the party code to continue.');
  if(run?.result)line('p',run.result);
  if(run&&m.visitor&&d.stage!=='ready')line('small','Visiting · Battle rewards count. Your own checkpoint stays unchanged.');
  if(d.stage==='ready'&&run){
    line('h4','Join this campaign?');
    const diff=compareCheckpoint(m.saved,run);
    const visitor=!!m.host&&m.host!==me&&visitOnly(m.saved,run);
    line('p','Party checkpoint · '+describeCheckpoint(run));
    if(visitor)line('p','Play as a visitor. Vote, solve puzzles and earn battle rewards together. Resume with the same host to continue their story.');
    if(diff&&m.saved){
      line('p',(visitor?'Keeping your checkpoint · ':'Joining will replace your co-op checkpoint · ')+describeCheckpoint(m.saved));
      if(diff.missing.length)line('p','Completed chapters or dispatches missing from the party journal · '+diff.missing.join(', '));
      for(const id of diff.changed){
        const label=(key:string)=>question(id)?.options.find(o=>o[0]===key)?.[1]??key;
        line('p','Chapter '+id+' · Your choice “'+label(m.saved.book[id])+'” · Party choice “'+label(run.book[id])+'”.');
      }
    }
    line('small','The party saves when everyone is ready. Solo saves, standalone investigations and earned loot stay separate.');
    line('p','Ready · '+players.filter(p=>d.votes[p.id]).length+' / '+players.length);
    if(!d.votes[me])button(visitor?'Join as visitor · Keep my progress':diff?'Replace my checkpoint and join':'Ready · Join campaign','ready');
  }else if(d.stage==='battle'&&run){
    const phase=bellPhase(run);
    line('h4',['08','D02'].includes(run.id)?'Battle '+(run.field+1)+' of 2':'Battle briefing');
    line('p',phase.objective);
    if(phase.hunt&&!m.practice){
      const id=phase.hunt.id;
      line('p','First co-op victory · '+BEAST_PATTERNS[id].name+' workshop patterns · 1 hide'+harvestText(harvestPart(id,0,0)));
    }
    if(phase.frontier)line('p','A Captain must bank cargo and the company must extract. One shared evacuation counts for everyone.');
    if(!m.practice)line('small',m.visitor?'Your personal checkpoint is protected.':'Checkpoint saved · An unfinished battle restarts here.');
    if(leader)button('Deploy party','deploy');
    else line('p','Waiting for the leader to deploy.');
  }else if(d.stage==='bell'){
    line('h4','Ring the ninth bell');
    line('p','Every Captain has a place in the roll call. '+players.filter(p=>d.votes[p.id]).length+' / '+players.length+' answered.');
    if(!d.votes[me])button('Ring the bell','ring');
  }else if(d.stage==='talk'){
    line('h4',npc);
    line('p',d.topic==='task'?c.objective:d.topic==='clue'?storyPuzzles[c.id][0].hints[0]:d.topic==='brief'?c.intro:'What would you like to know, Captain?');
    button('Talk to '+npc,'brief');
    button('What do you need from us?','task');
    button('Ask for a clue','clue');
    if(d.topic)button(run&&!c.puzzleFirst?'Continue to battle briefing':'Investigate together','talk');
  }else if(d.stage==='board'){
    const board=line('div','');board.dataset.crew=run?run.book['08']??'':m.crew??'';
    mountStoryPuzzle(board,d.id,()=>{},{board:d,send});
  }else if(d.stage==='vote'&&q){
    line('p',q.question);
    line('small','Everyone votes. The majority decides. The leader breaks ties.');
    q.options.forEach((o,j)=>{
      const voters=players.filter(p=>d.votes[p.id]===j).map(p=>p.captain.name);
      const b=button(o[1]+(voters.length?' · '+voters.join(', '):''),'vote'+j);
      b.setAttribute('aria-pressed',String(d.votes[me]===j));
      line('p',o[2]);
    });
  }else if(d.stage==='saving')line('p','Saving each Captain’s journal…');
  else if(d.stage==='retry')button('Save interrupted · Retry','retry');
  else{
    line('h4',run?(run.returnTo?'Dispatch complete':d.id==='16'?'The Ninth Bell · Campaign complete':'Chapter complete'):'Investigation complete');
    const answer=q?.options.find(o=>o[0]===d.answer);
    if(answer)line('p','Party decision · '+answer[1]+' — '+answer[2]);
    line('p',c.outro);
    const book=run?.book??m.book;
    if(c.id==='16'&&['04','08','12','16'].every(key=>book[key]))
      for(const text of ending(decisions(book)))line('p',text);
    if(run){
      if(!m.visitor&&!m.practice)line('small','Campaign checkpoint saved.');
      const main=run.returnTo??d.id;
      if(leader&&main!=='16')button('Next chapter · '+storyChapters[Number(main)].title,'next');
      if(leader&&run.returnTo)button('Return to chapter '+Number(main)+' summary','returnMain');
      const open=openDispatches(run);
      if(open.length){
        line('h4','Optional dispatches');
        line('p','Follow a lead together before moving on. Your chapter stays bookmarked.');
        for(const c of open){
          if(leader)button(c.id+' · '+c.title,'dispatch'+c.id);
          else line('small',c.id+' · '+c.title);
        }
      }
    }else line('small','Saved in the co-op journal. The leader’s choices apply to supported private story battles.');
  }
  if(leader&&!m.practice&&d.stage!=='saving')button(run?(d.stage==='ready'?'Cancel invitation':d.stage==='retry'?'Leave without saving':'Return to Warcamp · Keep checkpoint'):d.stage==='done'?'Return to story table':'Close investigation · Discard board','end');
}
