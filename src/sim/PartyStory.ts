import {storyPuzzles,bridgeSlots,pourWater,puzzleFeedback,puzzleSolved,type StoryStep} from '../core/StoryPuzzles';
import {commitment} from '../core/StoryRun';
import type {StoryChoices} from '../core/StoryChapters';

export type Journal=Record<string,string>;
export type Study={
 run?:import('./BellRun').BellRun;
 id:string; rev:string; stage:'talk'|'board'|'vote'|'saving'|'retry'|'done'|'battle'|'bell'|'ready';
 topic?:'brief'|'task'|'clue';phase:number; state:number[]; selected:number; hints:number; feedback:string;
 votes:Record<string,number>; answer:string; last:string; undo:boolean;
};
export type Session=Study&{history:number[][]};
export function decisions(book:Journal):StoryChoices{
  const choices:StoryChoices={};
  for(const id of ['04','08','12','16']){
    const q=question(id);
    if(q&&q.options.some(o=>o[0]===book[id]))Object.assign(choices,{[q.key]:book[id]});
  }
  return choices;
}
export function question(id:string){
  if(id==='16')return {key:'basin',question:'Which evacuated site should take the water?',options:[
    ['orchard','Flood the orchard','Rail carries winter stores. Plant the cutting in the station garden.'],
    ['rail','Flood the rail yards','Save the fruit trees. Carry the winter food across by ferry.']
  ] as const};
  return commitment(id);
}
export function begin(id:string):Session|undefined{
  if(!Object.hasOwn(storyPuzzles,id))return;
  return {id,rev:'',stage:'talk',phase:0,state:[],selected:-1,hints:0,feedback:'',votes:{},answer:'',last:'',undo:false,history:[]};
}
function initial(p:StoryStep,book:Journal){
  const s=p.start.slice();
  if(p.board.kind==='pipes'&&book['08']==='printers')s[2]=p.goal[2];
  return s;
}
function next(p:StoryStep,s:number[],a:string,selected:number){
  const b=p.board,m=/^([a-z]+)(\d{1,2})?$/.exec(a);
  if(!m)return;
  const k=m[1],i=Number(m[2]),t=s.slice();
  switch(b.kind){
    case 'pick':if(k==='pick'&&b.labels[i])return [i];break;
    case 'path':
      if(k!=='path'||!b.labels[i])break;
      if(!b.repeat&&s.includes(i))return s.slice(0,Math.max(p.start.length,s.indexOf(i)));
      if(s.length<p.goal.length)return [...s,i];break;
    case 'swap':
      if(k==='swap'&&i<s.length&&selected>=0&&selected<s.length){
        [t[i],t[selected]]=[t[selected],t[i]];return t;
      }break;
    case 'counter':
      if((k==='minus'||k==='plus')&&i<s.length){
        t[i]+=k==='plus'?1:-1;if(t[i]>=0&&t[i]<=b.max)return t;
      }break;
    case 'water':
      if(k==='pour'&&m[2]?.length===2){
        const f=Math.floor(i/10),to=i%10;
        if(f!==to&&f<s.length&&to<s.length)return pourWater(s,b.caps,f,to);
      }
      if(b.taps&&i<s.length&&(k==='fill'||k==='drain')){t[i]=k==='fill'?b.caps[i]:0;return t;}
      break;
    case 'lamps':if(k==='lamp'&&i<4&&s.length<2)return [...s,i];break;
    case 'pipes':if(k==='pipe'&&i<s.length){t[i]=(s[i]+1)%4;return t;}break;
    case 'overlay':if(a==='rotate')return [(s[0]+1)%4];break;
    case 'bridge':case 'cargo':
      if(b.kind==='bridge'?k!=='cell'||!bridgeSlots.includes(i):k!=='sack'||!(i<6))break;
      if(s.includes(i))return s.filter(x=>x!==i);
      if(s.length<3)return [...s,i];break;
    case 'road':
      if(s[0]===0&&a==='road1')return [1,3];
      if(s[0]===0&&a==='road2')return [2,2];
      if(s[0]===2&&a==='well')return [2,5];
      if(s[0]===2&&s[1]>=4&&a==='road3')return [3,s[1]-4];
      break;
  }
}
export function play(d:Session,a:string,who:string,party:string[],book:Journal){
  if(!party.includes(who)||party.length<2)return false;
  const steps=storyPuzzles[d.id],p=steps[d.phase];
  if(d.stage==='vote'){
    if(a!=='vote0'&&a!=='vote1')return false;
    d.votes[who]=Number(a[4]);
    if(party.every(id=>id in d.votes)){
      const margin=party.reduce((n,id)=>n+2*d.votes[id]-1,0);
      d.answer=question(d.id)!.options[margin===0?d.votes[party[0]]:Number(margin>0)][0];
      d.stage='saving';
    }
  }else if(d.stage==='talk'&&(a==='brief'||a==='task'||a==='clue')){
    d.topic=a;
  }else if(d.stage==='talk'&&a==='talk'&&d.topic){
    d.stage='board';d.state=initial(p,book);
  }else if(d.stage==='retry'&&a==='retry')d.stage='saving';
  else if(d.stage==='board'){
    d.feedback='';
    if(a==='check'){
      if(!puzzleSolved(p,d.state)){
        d.feedback=puzzleFeedback(p,d.state);
        if(p.board.kind==='lamps'&&d.state.length===2)d.state=[];
      }else if(steps[d.phase+1]&&steps[d.phase+1].board.kind!=='basin'){
        d.state=initial(steps[++d.phase],book);d.history=[];d.hints=0;d.selected=-1;
      }else d.stage=question(d.id)?'vote':'saving';
    }else if(a==='hint')d.hints=(d.hints+1)%4;
    else if(a==='undo'){
      if(d.selected>=0)d.selected=-1;
      else if(d.history.length)d.state=d.history.pop()!;
    }else if(p.board.kind==='swap'&&/^swap\d$/.test(a)&&Number(a[4])<d.state.length&&
      (d.selected<0||d.selected===Number(a[4])))d.selected=d.selected<0?Number(a[4]):-1;
    else{
      const n=a==='reset'?initial(p,book):next(p,d.state,a,d.selected);
      if(!n)return false;
      d.history.push(d.state);if(d.history.length>80)d.history.shift();
      d.state=n;d.selected=-1;
    }
  }else return false;
  d.last=who;d.undo=!!d.history.length;return true;
}
