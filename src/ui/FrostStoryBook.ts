import type {Game} from '../Game';
import type {Frostfall} from '../core/Frostfall';
import {stories,storyProgress,type StoryStep} from '../core/FrostStories';
import {nearQuest,questPoint} from '../sim/FrostQuests';

const label=(p:StoryStep)=>questPoint(p).name;
const page=(s:StoryStep)=>'<div class="ffEnvelope"><small>'+label(s)+'</small><p>'+s.text+'</p></div>';

/** A waypoint can be changed freely. The permanent decision is the
 * interaction at the chosen address, never a click in the journal. */
export function storyBook(g:Game,l:Frostfall,chart:boolean){
  const f=chart?g.frost:undefined,state=l.state;
  const here=f?.city?f.city.nearbyQuest:f&&nearQuest(state,f.position);
  const routes=stories.map(q=>({q,...storyProgress(q,state)}));
  const score=(r:typeof routes[number])=>r.q.id===here?.quest?4:
    r.next.some(s=>questPoint(s).id===f?.waypoint)?3:r.last?.reward?0:r.last?2:1;
  routes.sort((a,b)=>score(b)-score(a));
  const total=routes.filter(r=>r.last?.reward).length;
  let html='<div class="ffRow"><strong>Left in the Old World</strong><span>'+total+' / '+stories.length+' resolved</span></div>'+
    '<p>Investigate inside the marked buildings. Your journal survives death and extraction. Floor 1 is street level.</p>';
  for(const {q,history,last,next} of routes){
    html+='<div class="ffRow"><strong>'+q.name+'</strong><span>'+q.district+'</span></div>';
    if(!last)html+='<p>'+q.lead+'</p>';
    else{
      html+=page(last);
      if(last.reward)html+='<div class="ffStory"><b>'+last.reward.perk+'</b><p>Permanent · Received '+
        last.reward.credits+' credits and '+last.reward.supplies+' supplies.</p></div>';
      if(history.length>1)html+='<details><summary>Earlier entries · '+(history.length-1)+'</summary>'+
        history.slice(0,-1).map(page).join('')+'</details>';
    }
    const choice=next.length>1;
    if(choice)html+='<p><strong>Choose one ending.</strong> Tracking is reversible. Acting at either address closes the other route.</p>';
    for(const step of next){
      const p=questPoint(step),selected=p.id===f?.waypoint;
      const ending=step.reward??q.steps.find(s=>s.id===step.next?.[0])?.reward;
      const detail=p.person?'Speak in person':p.prop==='records'?'Papers on the floor':'By the room divider';
      const track=here?.id===p.id?'<em>Here</em>':selected?'<em>Tracking</em>':f?
        '<button data-act="frost-track" data-v="'+p.id+'">Track ↗</button>':'';
      html+='<div class="ffLine"><div><b>'+p.action+'</b><small>'+p.name+' · '+detail+
        (p.risk?' · Draws patrols':'')+'</small>'+(ending?'<small>On completion · '+ending.credits+
          ' credits · '+ending.supplies+' supplies · '+ending.perk+'</small>':'')+
        '</div>'+track+'</div>';
    }
  }
  return html;
}
