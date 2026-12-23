import type {FrostState} from './FrostfallSave';

/** Story routes are permanent. The locker records only which actions were
 * taken, in order. Locations, outcomes and prose come from this directory. */
export type StoryStep={
  id:string;action:string;text:string;next?:string[];risk?:boolean;
  reward?:{credits:number;supplies:number;perk:string};
}&({person:string}|{lot:string;floor:number;prop:'divider'|'records'});
export type Story={id:string;name:string;district:string;lead:string;steps:StoryStep[]};

export const stories:Story[]=[
  {id:'roll',name:'The empty seats',district:'Outer Barricades',
    lead:'After the evacuation, somebody kept taking attendance in the abandoned school.',
    steps:[
      {id:'roll-nell',person:'nell',action:'Ask Nell about the empty desks',next:['roll-list'],
        text:'Nell whispers behind a desk. “I called twenty names. Nineteen hands went up. I was sure I’d left one here. Look in the upstairs bunks at Birch Hostel. And please shut that door.”'},
      {id:'roll-list',lot:'refuge',floor:2,prop:'records',action:'Unfold the paper bus',next:['roll-bo'],
        text:'The little paper bus unfolds into a passenger list. Seat twenty is crossed out. A child wrote underneath, “Bo says I can steer if I sit very still.”'},
      {id:'roll-bo',person:'bo',action:'Show Bo the passenger list',next:['roll-stamp'],
        text:'Bo grips the workbench. “She rode on my knee. All twenty made the boat. They took our papers at East Dispatch. Don’t let them know where you found me.”'},
      {id:'roll-stamp',lot:'dispatch',floor:1,prop:'divider',action:'Pry open the jammed dispatch file',risk:true,
        next:['roll-air','roll-home'],
        text:'A New Lands arrival stamp covers twenty thumbprints. Families still tune in for names. So do the men looking for Bo. Broadcast the page or give it to Nell in confidence.'},
      {id:'roll-air',lot:'signal',floor:1,prop:'divider',action:'Read the names on air',risk:true,
        text:'At the twentieth name a father breaks into the broadcast, sobbing. The Yard pays for verified news now. A second voice cuts in. “Find that driver.”',
        reward:{credits:35,supplies:2,perk:'+20 credits per completed contract'}},
      {id:'roll-home',person:'nell',action:'Leave the only copy with Nell',
        text:'Nell puts a tick by the last name. “I’ll find their parents myself. Nobody needs to know who drove.” She slips your name into the front of her register.',
        reward:{credits:35,supplies:2,perk:'+1 reputation per completed contract'}},
    ]},
  {id:'line',name:'A room still ringing',district:'Hollow Streets',
    lead:'A porter sleeps under the front desk at the Hartswell. The phones upstairs keep him awake.',
    steps:[
      {id:'line-len',person:'len',action:'Listen to Len’s receiver',next:['line-guest'],
        text:'Len covers the receiver with both hands. “Room 801 keeps asking for breakfast. I watched that family sail for the New Lands. Something outside answers every time the phone rings.”'},
      {id:'line-guest',lot:'hs-hotel',floor:7,prop:'records',action:'Read the breakfast orders',next:['line-fay'],
        text:'Every order has the same coffee stain. A loop of recording tape runs under the door. Someone has been counting footsteps on the stairs. The tally fills both margins.'},
      {id:'line-fay',person:'fay',action:'Ask Fay who wired room 801',next:['line-lure','line-fuse'],
        text:'Fay flinches at the dial tone. “I play those voices to pull prowlers off the clinic road. Len went back in? Move the loop to the Belfry or cut the feed at the baths.”'},
      {id:'line-lure',lot:'hs-belfry',floor:6,prop:'divider',action:'Route the calls to the Belfry',risk:true,next:['line-trap'],
        text:'The loudspeakers ask for toast and two soft eggs. Somewhere below, a door slams. Get away from the ringing and tell Fay.'},
      {id:'line-fuse',lot:'hs-bath',floor:1,prop:'divider',action:'Pull the district phone fuse',next:['line-quiet'],
        text:'For the first time in years the hotel is quiet. The clinic road loses its decoy. There is enough copper in the exchange to run a freight winch. Take the fuse to Len.'},
      {id:'line-trap',person:'fay',action:'Give Fay the new extension',
        text:'Fay marks the Belfry in red. “Keep clear when the bells ask for breakfast.” The clinic runners can carry an extra parcel on each radio call.',
        reward:{credits:50,supplies:3,perk:'+1 supply per answered radio call'}},
      {id:'line-quiet',person:'len',action:'Let Len keep the fuse',
        text:'Len takes the receiver off the hook anyway. By morning he and the porters have the winch moving. They unload an extra bundle whenever you return with cargo.',
        reward:{credits:50,supplies:3,perk:'+1 supply per extraction with cargo'}},
    ]},
  {id:'paper',name:'One way, paid in full',district:'The Frozen Mile',
    lead:'A seamstress is cutting the linings out of coats nobody came back to collect.',
    steps:[
      {id:'paper-ada',person:'ada',action:'Ask Ada what she is hiding',next:['paper-lot'],
        text:'Ada hides her shears. “They paid me to sew ferry slips into every coat. Then they locked up the shop and left us in the Old World. Check Lot 19 at Argent. Mind the windows.”'},
      {id:'paper-lot',lot:'fm-mall',floor:2,prop:'records',action:'Unpick the lining of coat 19',next:['paper-esme'],
        text:'Three tickets for the New Lands. One berth number. Each slip has a different name and the same rust-red freight stamp.'},
      {id:'paper-esme',person:'esme',action:'Compare the stamps with Esme',next:['paper-audit'],
        text:'Esme glances at the loading doors. “They sold every place six times. I signed for the money. The originals are in the counting room at Crown. The alarm still works.”'},
      {id:'paper-audit',lot:'fm-exchange',floor:6,prop:'divider',action:'Trip the seal on the accounts',risk:true,
        next:['paper-settle','paper-print'],
        text:'The books show a full refund for every family. Every payment went to Gilt Trust. File a claim under Esme’s signature or get the evidence back to Ada for the families.'},
      {id:'paper-settle',lot:'fm-trust',floor:8,prop:'divider',action:'File the claim naming Esme',risk:true,
        text:'The claims machine stamps your insurance card. It prints Esme’s name on the public summons. A second copy slides under the door for the collectors.',
        reward:{credits:80,supplies:3,perk:'Insurance costs 6 fewer credits'}},
      {id:'paper-print',person:'ada',action:'Return the books to Ada',
        text:'Ada snips out Esme’s name and teaches the families to spot a false seal. “They can keep the refunds. No one sells us the same crossing twice.”',
        reward:{credits:80,supplies:3,perk:'+25 XP per extraction with cargo'}},
    ]},
];

export function storyProgress(story:Story,state:Pick<FrostState,'stories'>){
  const history:StoryStep[]=[];
  for(const id of state.stories??[]){
    const step=story.steps.find(s=>s.id===id);
    if(step)history.push(step);
  }
  const last=history.at(-1);
  const next=last?story.steps.filter(s=>last.next?.includes(s.id)):[story.steps[0]];
  return {history,last,next};
}

/** Validate each prefix so mutually exclusive decisions cannot be combined
 * by importing a save, nor can a conclusion appear without its clues. */
export function validStories(ids:unknown):ids is string[]{
  if(!Array.isArray(ids)||ids.length>stories.reduce((n,q)=>n+q.steps.length,0))return false;
  const available=new Set(stories.map(q=>q.steps[0].id));
  for(const id of ids){
    if(!available.has(id))return false;
    const story=stories.find(q=>q.steps.some(s=>s.id===id))!;
    for(const step of story.steps)available.delete(step.id);
    for(const next of story.steps.find(s=>s.id===id)!.next??[])available.add(next);
  }
  return true;
}
