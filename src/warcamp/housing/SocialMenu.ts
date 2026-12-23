import { COMPANY, storyBond, type Hearth, type HearthData } from '../../core/Hearth';

export const shiftAt=(hour:number)=>hour<5||hour>=22?'Night':hour<11?'Morning':hour<17?'Afternoon':'Evening';
type Shift=ReturnType<typeof shiftAt>;
type Kind='bowl'|'bread'|'pie'|'tea'|'cider'|'honey';
export type Dish={
  id:string; name:string; note:string; kind:Kind; price:number;
  service?:Shift; together?:boolean;
};
export const KITCHEN:readonly Dish[]=[
  {id:'stew',kind:'bowl',price:1,name:'Goldleaf stew',note:'Chestnuts, pearl onions and a swirl of cream.'},
  {id:'pie',kind:'pie',price:1,name:'Barkcap pie',note:'Wild mushrooms beneath a flaky acorn crust.'},
  {id:'roots',kind:'bowl',price:1,name:'Cinder carrots',note:'Slow-roasted roots with spruce salt and sage.'},
  {id:'bread',kind:'bread',price:1,name:'Ferry loaf',note:'Warm rye, whipped butter and a spoonful of jam.'},
  {id:'breakfast',kind:'bowl',price:2,service:'Morning',name:'The early patrol',note:'Buttered grits and soft eggs with garden herbs.'},
  {id:'buns',kind:'bread',price:2,service:'Afternoon',name:'Windmill twists',note:'Sweet braided rolls dusted with cinnamon.'},
  {id:'supper',kind:'pie',price:2,service:'Evening',name:'Orchard supper',note:'Golden apple turnover with smoked cheese.'},
  {id:'watch',kind:'bowl',price:2,service:'Night',name:'Last lantern broth',note:'Peppery leek broth for the owl watch.'},
  {id:'duet',kind:'bread',price:2,together:true,name:'Two travellers',note:'A pair of cheese scones and plum chutney.'},
  {id:'feast',kind:'bowl',price:3,together:true,name:'Foragers’ feast',note:'Split a pot of saffron rice, squash and morels.'}
];
export const TEA:readonly Dish[]=[
  {id:'tea',kind:'tea',price:1,name:'Frostberry tea',note:'A steaming cup of berries and mountain mint.'},
  {id:'cider',kind:'cider',price:1,name:'Bramble’s cider',note:'Pressed windfalls and clove, served hot.'},
  {id:'cake',kind:'honey',price:1,name:'Honeycomb cakes',note:'Toasted hazelnuts under a golden glaze.'},
  {id:'tart',kind:'pie',price:1,name:'Hedgerow tart',note:'Blackberry curd and a crisp lattice of oats.'}
];
export const FARE:readonly Dish[]=[...KITCHEN,...TEA];
export const bondFor=(dish:Dish)=>dish.price+(dish.together?1:0);

export function unavailable(d:HearthData,dish:Dish,hour:number,guest?:number) {
  if(dish.service&&shiftAt(hour)!==dish.service)return dish.service+' only';
  if(guest!==undefined&&(!Number.isInteger(guest)||!d.members[guest]?.recruited))return 'Invite a recruit first';
  if(dish.together&&guest===undefined)return 'Invite a companion';
  return d.crowns<dish.price?'Need more crowns':'';
}

/** Look up the authoritative recipe. A stale menu cannot override the price,
 * time of day, company membership or balance. Bond and payment save together. */
export function order(h:Hearth,id:string,hour:number,guest?:number) {
  const dish=FARE.find(q=>q.id===id);
  if(!dish)return;
  return h.change(d=>{
    if(unavailable(d,dish,hour,guest))return false;
    d.crowns-=dish.price;
    if(guest!==undefined){
      const member=d.members[guest];
      member.bond=Math.min(100,member.bond+bondFor(dish));
    }
    return true;
  })?dish:undefined;
}

/** Shares the company's existing one-story-per-battle budget. A visiting
 * companion sometimes brings a crown from the last successful expedition. */
export function story(h:Hearth,guest:number,home:boolean){
  let gift=false;
  const changed=h.change(d=>{
    const member=d.members[guest],last=d.journal[0];
    if(!member?.recruited||member.lastChat===d.battles)return false;
    member.lastChat=d.battles;
    member.chats++;
    member.bond=Math.min(100,member.bond+storyBond(d));
    if(home&&last?.win&&last.turn===d.battles&&last.party.includes(guest)){
      d.crowns++;
      gift=true;
    }
    return true;
  });
  return {changed,gift:changed&&gift};
}

export const atHome=[
  'This is just the right light for pressing flowers. Mind if I sit by the window?',
  'I’ve a little apple tree that would be happy in a pot here.',
  'These floorboards are old ferry oak. See the peg marks?',
  'This room would keep a whole patrol warm through winter.',
  'Draw the curtains at dusk and you can see the North Needle.',
  'From here I can drop a letter straight into the courier cart!',
  'There’s a good ring to this timber. I could tune a wheel to it.'
];

export function recollect(d:HearthData,guest:number) {
  const last=d.journal.find(entry=>entry.party.includes(guest));
  const c=COMPANY[guest],s=d.members[guest];
  if(!last)return s.completed?c.ending:c.story;
  if(s.completed&&last.story===guest)return c.ending;
  const memory=last.win?
    {bold:'I still hear them cheering when we came home.',steady:'We kept our promise and brought everyone home.',cautious:'We made it. I marked that day with a star.'}:
    {bold:'I’ll take the long way round next time.',steady:'I’m glad we had each other out there.',cautious:'I counted our footsteps all the way home.'};
  return 'Patrol '+last.turn+'… '+memory[c.trait]+' '+c.relation;
}
