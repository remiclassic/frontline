import type {FrostPos,FrostState} from '../core/FrostfallSave';
import {stories,storyProgress,type StoryStep} from '../core/FrostStories';
import {frostBuildings} from '../world/Frostfall';
import {frostSurvivors} from './FrostSurvivors';

export type QuestPoint=FrostPos&{
  id:string;name:string;lot:string;floor:number;action:string;prompt:string;
  person?:string;risk?:boolean;quest:string;prop?:'divider'|'records';
};

function point(quest:string,step:StoryStep):QuestPoint{
  const person='person' in step?frostSurvivors.find(q=>q.id===step.person):undefined;
  const lot='lot' in step?step.lot:person!.lot,floor='floor' in step?step.floor:person!.floor;
  const b=frostBuildings.find(q=>q.id===lot)!;
  const prop='prop' in step?step.prop:undefined;
  const x=person?.x??(b.x+(prop==='divider'?2.58:-2.61));
  const z=person?.z??(b.z+(prop==='divider'?-4.5:-.72));
  const name=(person?person.name+' · ':'')+b.name+' · Floor '+(floor+1);
  const prompt='[E] '+step.action+(step.risk?' · Draws patrols':'');
  return {id:'qs-'+step.id,name,x,y:8+floor*4,z,lot,floor,person:person?.id,prop,
    quest,risk:step.risk,action:step.action,prompt};
}
const points=new Map(stories.flatMap(q=>q.steps.map(s=>[s.id,point(q.id,s)] as const)));
export const questPoint=(step:StoryStep)=>points.get(step.id)!;

// The active list is read by the interaction loop and map every frame.
// A successful ledger transaction replaces the state, including on import.
const cache=new WeakMap<FrostState,{count:number;active:QuestPoint[]}>();
export function questPoints(state:FrostState):QuestPoint[]{
  const count=state.stories?.length??0,prior=cache.get(state);
  if(prior&&prior.count===count)return prior.active;
  const active=stories.flatMap(q=>{
    const progress=storyProgress(q,state);
    return progress.next.map(step=>{
      const p=questPoint(step);
      return progress.next.length>1?{...p,prompt:p.prompt+' · Final choice'}:p;
    });
  });
  cache.set(state,{count,active});
  return active;
}

export function nearQuest(state:FrostState,p:FrostPos):QuestPoint|undefined{
  return questPoints(state).find(q=>Math.abs(q.y-p.y)<=.9&&Math.hypot(q.x-p.x,q.z-p.z)<=2.35);
}

export function takeQuest(state:FrostState,id:string,p:FrostPos){
  const target=nearQuest(state,p);
  if(!target||target.id!==id)throw Error('Stand beside the current story marker on the correct floor.');
  const story=stories.find(q=>q.id===target.quest)!;
  const step=story.steps.find(s=>questPoint(s).id===target.id)!;
  (state.stories??=[]).push(step.id);
  const {next}=storyProgress(story,state);
  const hint=next.length>1?' · Choose one route in Stories.':next.length?' · Next stop marked.':'';
  return {step,message:step.text+hint};
}

// Read back the latest relevant exchange even when stories are interleaved.
const replies:Record<string,Record<string,string>>={
  'roll-nell':{nell:'I keep counting those desks. The last one should be by the window.'},
  'roll-bo':{bo:'The papers went upstairs at East Dispatch. I hear boots up there even on Sundays.'},
  'roll-air':{
    nell:'When you read the last name, I answered for her. Present. Just so somebody would.',
    bo:'I heard the broadcast. Now every time a truck slows down outside, I crawl under the bench.',
  },
  'roll-home':{
    nell:'I wrote twenty letters. There’s a little square of blotting paper in each one, with a thumbprint.',
    bo:'A woman left bread on the step. Said her daughter asked her to thank the man who let her steer.',
  },
  'line-len':{len:'If they ask you for breakfast, let it ring. Never give them your room number.'},
  'line-fay':{fay:'Every minute that loop runs, more of them are coming up the hotel stairs.'},
  'line-trap':{
    fay:'The clinic runners got through with medicine. I still hear that family asking for toast in my sleep.',
    len:'I sleep with the receiver by my ear now. I can hear the wind through the wires. Just wind.',
  },
  'line-quiet':{
    fay:'I have to walk the clinic road myself now. I’d forgotten how far it is in the dark.',
    len:'I wear that fuse on a string. When a guest asks if the rooms are quiet, I show them.',
  },
  'paper-ada':{ada:'The coats with the two crooked stitches on the left cuff. Those are mine.'},
  'paper-esme':{esme:'Check the seventh floor. If my signature is in there, please remember I was paid in food.'},
  'paper-settle':{
    ada:'They sent a letter with a gold seal. My refund was denied. I thought you were going to help us.',
    esme:'My name is on every wall now. If anyone asks, tell them this desk has been empty for years.',
  },
  'paper-print':{
    ada:'We found a new slip yesterday. The ink ran before the kettle had even boiled.',
    esme:'I saw the copies. That little gap where my name should be. Thank you.',
  },
};
export function questDialogue(state:FrostState,person:string):string|undefined{
  const ids=state.stories;
  if(ids)for(let i=ids.length-1;i>=0;i--){
    const line=replies[ids[i]]?.[person];
    if(typeof line==='string')return line;
  }
}
