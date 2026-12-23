import {
  bridgeSlots, cargoWeight, isElbow, lampStates, linkedCells, openings, pourWater,
  puzzleFeedback, puzzleSolved, rotatePlan, sackWeights, spillwayOld, storyPuzzles,
  tracePipes, type StoryStep
} from '../core/StoryPuzzles';
import './storyPuzzle.css';

type Draft={
  phase:number;
  state:number[];
  history:number[][];
  hints:number;
  assisted:boolean;
};
// Menu visits may interrupt a study. Only the campaign owns durable progress.
const drafts=new Map<string,Draft>();
const letters='ABC';
const grid=(cols:number,content:string)=>'<div class="nbp-grid" style="--nbp-cols:'+cols+'">'+content+'</div>';
const note=(message:string)=>'<div class="nbp-note">'+message+'</div>';
const tile=(label:string)=>'<span class="nbp-tile">'+label+'</span>';
const plans=(label:string,plan:number[])=>'<div class="nbp-plan">'+label+grid(3,plan.map(i=>'<span class="nbp-hole" data-open="'+i+'">'+i+'</span>').join(''))+'</div>';
const consequences=[
  'The old fruit trees are lost. Rail carries winter stores. Plant the oldest tree’s cutting in the station garden.',
  'The fruit trees survive. Winter freight stops. Carry the first food basket aboard the new ferry.'
];
function startingBoard(step:StoryStep,crew?:string){
  const start=step.start.slice();
  if(step.board.kind==='pipes'&&crew?.toLowerCase().startsWith('print'))start[2]=step.goal[2];
  return start;
}

/** All puzzle input stays inside this mount. No global keys, timers, pointer lock or network calls. */
export function mountStoryPuzzle(host:HTMLElement,id:string,onSolved:(assisted:boolean,basin?:'orchard'|'rail')=>void,shared?:{board:import('../sim/PartyStory').Study;send:(a:string)=>void}):void{
  const steps=storyPuzzles[id];
  if(!Array.isArray(steps))throw new Error('Unknown story puzzle '+id);
  const root=document.createElement('section');
  root.className='nb-puzzle';
  root.setAttribute('aria-label','Field puzzle '+id);
  host.replaceChildren(root);
  const key=host.dataset.runId?host.dataset.runId+'/'+id:'';
  const crew=host.dataset.crew;
  const d:Draft=shared?{...shared.board,history:shared.board.undo?[[]]:[],assisted:false}:drafts.get(key)??{phase:0,state:startingBoard(steps[0],crew),history:[],hints:0,assisted:false};
  if(key){
    drafts.set(key,d);
    if(drafts.size>40)drafts.delete(drafts.keys().next().value!);
  }
  let selected=shared?.board.selected??-1,feedback=shared?.board.feedback??'',guiding=false,closed=false;
  let actions=new Map<string,()=>void>();
  const step=()=>steps[d.phase];
  function button(action:string,label:string,run:()=>void,opts:{on?:boolean,disabled?:boolean,aria?:string,style?:string}={}){
    actions.set(action,run);
    return '<button type="button" data-nbp="'+action+'" class="nbp-control '+(opts.style??'')+'"'+
      (opts.on===undefined?'':' aria-pressed="'+opts.on+'"')+(opts.aria?' aria-label="'+opts.aria+'"':'')+
      (opts.disabled?' disabled':'')+'>'+label+'</button>';
  }
  function edit(next:number[]){
    d.history.push(d.state);
    if(d.history.length>80)d.history.shift();
    d.state=next;
    selected=-1;
  }
  function change(i:number,n:number){
    const next=d.state.slice();
    next[i]=n;
    edit(next);
  }
  function toggle(i:number){
    const s=d.state;
    if(s.includes(i))edit(s.filter(v=>v!==i));
    else if(s.length<3)edit([...s,i]);
    else feedback='Select one of the three marked tiles to free a place.';
  }
  function check(){
    const puzzle=step();
    if(!puzzleSolved(puzzle,d.state)){
      feedback=puzzleFeedback(puzzle,d.state);
      if(puzzle.board.kind==='lamps'&&d.state.length===2){edit([]);feedback+=' Both levers reset.';}
      return;
    }
    if(d.phase+1<steps.length){
      d.phase++;
      d.state=startingBoard(step(),crew);
      selected=-1;d.history=[];d.hints=0;
      return;
    }
    closed=true;
    if(key)drafts.delete(key);
    if(puzzle.board.kind==='basin')onSolved(d.assisted,d.state[0]===0?'orchard':'rail');
    else onSolved(d.assisted);
  }
  function boardView(){
    const p=step(),b=p.board,s=d.state;
    switch(b.kind){
      case 'pick':
      case 'basin':{
        const decision=b.kind==='basin';
        return grid(b.cols??1,b.labels.map((label,i)=>button('pick'+i,label+(decision?'<small>'+consequences[i]+'</small>':''),
          ()=>edit([i]),{on:s[0]===i})).join(''))+(decision?note('Choose one site, then lock the lever below. This decision is final.'):'');
      }
      case 'path':{
        const slots=p.goal.map((_,i)=>'<span>'+((s[i]===undefined)?String(i+1):b.labels[s[i]])+'</span>');
        return note(b.repeat?'Enter each beat in order. Repeats are allowed.':'Select the stops in order. Each can be used once.')+
          '<div class="nbp-slots">'+slots.join('')+'</div>'+
          grid(b.cols,b.labels.map((label,i)=>{
            if(!label)return '<span></span>';
            const used=!b.repeat&&s.includes(i);
            return button('path'+i,(used?(s.indexOf(i)+1)+' · ':'')+label,()=>{
              if(used){
                const end=Math.max(p.start.length,s.indexOf(i));
                if(end<s.length)edit(s.slice(0,end));
              }else if(s.length<p.goal.length)edit([...s,i]);
              else feedback='The strip is full. Undo a step to change the sequence.';
            },{on:used});
          }).join(''));
      }
      case 'counter':{
        const rows=b.labels.map((label,i)=>'<div class="nbp-count"><span>'+label+'</span>'+
          button('minus'+i,'−',()=>change(i,s[i]-1),{aria:'Decrease '+label,disabled:s[i]<=0})+
          '<strong>'+s[i]+'</strong>'+button('plus'+i,'+',()=>change(i,s[i]+1),{aria:'Increase '+label,disabled:s[i]>=b.max})+'</div>');
        return rows.join('')+(id==='07'?note((s[0]+s[1])+' / 6 parcels   ·   '+(3*s[0]+s[1])+' / 14 kg'):'');
      }
      case 'swap':{
        return note(selected<0?'Select two tiles to exchange them.':'Choose a second tile, or select the first again to cancel.')+
          grid(s.length===4?2:3,s.map((v,i)=>button('swap'+i,'<small>'+(b.slots?.[i]??'Slot '+(i+1))+'</small>'+b.labels[v],()=>{
            if(selected===i){selected=-1;return;}
            if(selected<0){selected=i;return;}
            const next=s.slice();
            next[i]=next[selected];next[selected]=v;edit(next);
          },{on:selected===i})).join(''));
      }
      case 'water':{
        const diagram=s.map((level,i)=>'<div class="nbp-vessel"><span style="height:'+100*level/b.caps[i]+'%"></span><strong>'+
          letters[i]+' · '+level+' / '+b.caps[i]+'</strong></div>').join('');
        const pours=s.flatMap((n,i)=>s.map((m,j)=>i===j?'':button('pour'+i+j,letters[i]+' → '+letters[j],
          ()=>edit(pourWater(s,b.caps,i,j)),{disabled:!n||m===b.caps[j],aria:'Pour '+letters[i]+' into '+letters[j]})));
        const taps=b.taps?grid(2,s.map((n,i)=>button('fill'+i,'Fill '+letters[i],()=>change(i,b.caps[i]),{disabled:n===b.caps[i]})+
          button('drain'+i,'Empty '+letters[i],()=>change(i,0),{disabled:!n})).join('')):'';
        const history=d.history.slice(-3).map(row=>row.join(' / ')).join('   →   ');
        return grid(s.length,diagram)+note('Select a transfer. Each arrow shows the direction of flow.')+
          grid(s.length,pours.join(''))+taps+(history?note('Earlier levels   ·   '+history):'');
      }
      case 'lamps':{
        const lights=lampStates(s);
        return grid(2,lights.map((lit,i)=>button('lamp'+i,(i+1)+' · '+(lit?'Lit':'Dark')+'<small>Flips '+
          [0,1,2,3].filter(j=>Math.abs(i-j)<=1).map(j=>j+1).join(' + ')+'</small>',()=>{
          if(s.length<2)edit([...s,i]);
          else feedback='Both pulls spent. Check the signals or undo the last pull.';
        },{on:lit})).join(''))+note(s.length+' / 2 pulls'+(s.length?'   ·   '+s.map(i=>i+1).join(' → '):''));
      }
      case 'pipes':{
        const run=tracePipes(s),directions=['north','east','south','west'];
        const cells=s.map((t,i)=>{
          const shape=(isElbow(i)?['└','┌','┐','┘']:['─','│','─','│'])[t];
          return button('pipe'+i,shape,()=>change(i,(t+1)%4),{
            style:'nbp-pipe'+(run.seen.includes(i)?' nbp-filled':''),
            aria:'Row '+(Math.floor(i/3)+1)+' column '+(i%3+1)+', '+openings(i,t).map(d=>directions[d]).join(' to ')+'. Turn clockwise'
          });
        });
        return '<div class="nbp-tray">'+note('Inlet   →')+grid(3,cells.join(''))+note('→   Outlet')+'</div>'+
          note('Wax reaches '+run.seen.length+' / 9 tiles.'+(crew?.toLowerCase().startsWith('print')?' The printers marked the first bend.':''));
      }
      case 'overlay':{
        const arrow=['↓ South','← West','↑ North','→ East'][s[0]];
        const art=id==='12'?'<div class="nbp-seal">'+arrow+'</div>':
          grid(2,plans('Old · ↑ North',spillwayOld)+plans('New · '+arrow,rotatePlan(s[0])));
        return art+grid(1,button('rotate',id==='12'?'Rotate seal ↻':'Rotate second sheet ↻',()=>change(0,(s[0]+1)%4)));
      }
      case 'bridge':{
        const live=linkedCells(s);
        return grid(5,Array.from({length:15},(_,i)=>{
          const label=['N','M','S'][Math.floor(i/5)]+(i%5+1);
          if(bridgeSlots.includes(i))return button('cell'+i,(s.includes(i)?'✓ ':'')+label,()=>toggle(i),{on:s.includes(i)});
          if(i===7)return tile('Break');
          if(i<5||i>9)return tile('Cliff');
          return tile(i===5?'West':i===9?'East':live.has(i)?'Linked':'Bank');
        }).join(''))+note(s.length+' / 3 claimed   ·   '+(live.has(9)?'Route linked':'East cut off'));
      }
      case 'cargo':{
        const weight=cargoWeight(s);
        return grid(3,sackWeights.map((w,i)=>button('sack'+i,w+'<small>'+(s.includes(i)?'Port':'Starboard')+'</small>',
          ()=>toggle(i),{on:s.includes(i)})).join(''))+note('Port   '+weight+' kg   /   Starboard   '+(30-weight)+' kg');
      }
      case 'road':{
        const [stop,skins]=s;
        function travel(label:string,cost:number,to:number){
          return button('road'+to,label+' · '+cost+' skins',()=>{
            if(cost>skins)feedback='This road needs '+(cost-skins)+' more '+(cost-skins===1?'skin.':'skins.')+' Refill at the oasis or choose another route.';
            else edit([to,skins-cost]);
          });
        }
        return note(['Caravan Fort','Market','Oasis','River'][stop]+'   ·   '+skins+' / 5 skins')+
          grid(1,stop===0?travel('Ridge to the river',6,3)+travel('Market',2,1)+travel('Oasis',3,2):
            stop===3?tile('River reached'):(stop===2?button('well','Refill at the well',()=>change(1,5),{disabled:skins===5}):'')+travel('River',4,3));
      }
    }
  }
  function draw(focus?:string){
    const p=step(),final=p.board.kind==='basin';
    actions=new Map();
    const board=boardView();
    const help=guiding?
      note('Set this board to its solution? You can inspect it before continuing. This will mark the chapter as assisted.')+grid(2,button('guide','Show solution',()=>{
        edit(p.goal.slice());d.assisted=true;feedback='Solution set. Review it, then check the board to continue.';
      })+button('cancel','Keep trying',()=>{})):
      '<div class="nbp-tools">'+
      button('undo','Undo',()=>{
        if(selected>=0)selected=-1;
        else if(d.history.length)d.state=d.history.pop()!;
      },{disabled:selected<0&&!d.history.length})+
      button('reset','Reset',()=>edit(startingBoard(p,crew)))+
      (final?'':button('hint',d.hints===3?'Hide hint':'Hint '+(d.hints+1)+'/3',()=>{d.hints=(d.hints+1)%4;})+
      (shared?'':button('assist','Finish for me',()=>{guiding=true;})))+'</div>';
    const commit=final?(d.state.length?'Lock lever · '+(d.state[0]===0?'Orchard':'Rail yards'):'Select a site'):'Check answer';
    root.innerHTML='<div class="nbp-info"><div class="nbp-tag">Field puzzle   /   '+id+
      (steps.length>1?'   ·   '+(d.phase+1)+' of '+steps.length:'')+'</div><h3>'+p.title+'</h3><p>'+p.clue+'</p></div>'+
      '<div class="nbp-board">'+board+
      '<div role="status" class="nbp-status">'+(feedback?'<span>'+feedback+'</span>':'')+
      (d.hints&&!guiding?'<span>Hint '+d.hints+' · '+p.hints[d.hints-1]+'</span>':'')+'</div>'+
      (guiding?'':button('check',commit,check,{style:'nbp-submit',disabled:final&&!d.state.length}))+help+'</div>';
    if(focus)root.querySelector<HTMLElement>('[data-nbp="'+focus+'"]')?.focus({preventScroll:true});
  }
  root.addEventListener('click',event=>{
    event.stopPropagation();
    const button=(event.target as Element).closest<HTMLButtonElement>('button[data-nbp]');
    if(closed||!button||button.disabled)return;
    const action=button.dataset.nbp!,run=actions.get(action);
    if(!run)return;
    if(shared){shared.send(action);return;}
    const prev=d.phase;
    feedback='';guiding=false;
    run();
    if(!closed){
      draw(prev!==d.phase?undefined:action==='assist'?'guide':action==='guide'?'check':action);
      if(prev!==d.phase)root.scrollIntoView({block:'nearest'});
    }
  });
  for(const type of ['pointerdown','pointerup','mousedown','mouseup','keydown','keyup'] as const){
    root.addEventListener(type,event=>{
      if(!('key' in event)||event.key!=='Escape')event.stopPropagation();
    });
  }
  draw();
}
