export const runs=[
  {title:'The Blue Supper',cargo:'six stoppered bottles in a soup hamper',pickup:'soup',drop:'tally',lead:'wick',
    pitch:'“Pip wants his bowls back. The night porters want what’s in them. Try to keep those two orders straight.”',
    question:'“The porters found Ratwater in a sealed bowl. Who opened the hamper?”',
    clue:'A wax rubbing shows a boot heel stamped over a crescent. The bottles were switched after delivery.',
    verdict:'Flint impounds the false seals and clears the porters.',report:'Flint closes the soup run and searches the porters’ carts.'},
  {title:'A Coat for Winter',cargo:'a bottle sewn into a patched greatcoat',pickup:'tally',drop:'wick',lead:'soup',
    pitch:'“Our tailor hid a bottle in a coat. A new recruit is wearing the matching trousers. Pray he sits carefully.”',
    question:'“A quartermaster’s coat vanished. I have a recruit in borrowed trousers and a very worried tailor.”',
    clue:'Pip kept the pawn ticket in his tip jar. The coat was sold last winter, before the recruit enlisted.',
    verdict:'Flint returns the trousers and strikes the theft from the roll.',report:'Flint seizes the coat. The tailor loses the barracks run.'},
  {title:'Last Post',cargo:'a hollow mail flask with a blue glass lining',pickup:'wick',drop:'soup',lead:'tally',
    pitch:'“Three replies from Mill Grove. Blue glass keeps the rain out. The watch would prefer we used a sack.”',
    question:'“Three letters on the register, none in the bag. Tell me where the post went.”',
    clue:'Fern’s blotter holds three thumbprints beside the receipt. The families collected the letters in person.',
    verdict:'Flint marks all three letters delivered. The night post keeps running.',report:'Flint puts the night post under escort. The families still get their replies.'}
] as const;
export type RunStage='idle'|'collect'|'carry'|'summons'|'search'|'proof';
export type Lantern={stage:RunStage;reports:('route'|'evidence')[]};
export const freshLantern=():Lantern=>({stage:'idle',reports:[]});
export const standing=(s:Lantern)=>s.reports.reduce((n,v)=>n+(v==='route'?1:2),0);
export function rank(points:number){
  return points>=5?'Keeper of the Wick':points>=3?'Lamplighter':points>=1?'Runner':'Stranger';
}
export function validLantern(s:Lantern){
  return !!s&&Array.isArray(s.reports)&&s.reports.length<=runs.length&&
    s.reports.every(v=>v==='route'||v==='evidence')&&
    ['idle','collect','carry','summons','search','proof'].includes(s.stage)&&
    (s.reports.length<runs.length||s.stage==='idle');
}
export type Stop='nell'|'watch'|'soup'|'wick'|'tally';
export function nextStop(s:Lantern):Stop|undefined{
  const run=runs[s.reports.length];
  if(!run)return;
  switch(s.stage){
    case 'idle':return 'nell';
    case 'collect':return run.pickup;
    case 'carry':return run.drop;
    case 'search':return run.lead;
    default:return 'watch';
  }
}
// A single parcel and its inquiry share one save. Derive trust from the
// permanent outcomes so revisiting a crate cannot pay the same job twice.
export function proceed(s:Lantern,stop:Stop,action:string){
  if(nextStop(s)!==stop)return false;
  if(s.stage==='idle'&&action==='direct'&&standing(s)>=3)s.stage='carry';
  else if(s.stage==='idle'&&action==='accept')s.stage='collect';
  else if(s.stage==='collect'&&action==='take')s.stage='carry';
  else if(s.stage==='carry'&&action==='deliver')s.stage='summons';
  else if(s.stage==='summons'&&action==='look')s.stage='search';
  else if(s.stage==='search'&&action==='trace')s.stage='proof';
  else if((s.stage==='summons'&&action==='route')||(s.stage==='proof'&&action==='evidence')){
    s.reports.push(action);
    s.stage='idle';
  }else return false;
  return true;
}
