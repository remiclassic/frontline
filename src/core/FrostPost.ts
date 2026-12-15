/** A route can start at any doorstep. Completing a delivery puts the
 * runner next to another sender. A letter lives in the locker across trips. */
export const letters:Record<string,{to:string;subject:string;note:string;answer:string}>={
  pippa:{to:'moss',subject:'Two blue bowls',
    note:'The night shift forgot its bowls again. They’re on the warm shelf. Tell your new orderly the small one holds just as much.',
    answer:'Blue enamel? Those were my mother’s. I’ll fetch them after rounds.'},
  moss:{to:'nia',subject:'The window bed',
    note:'Your little mint cutting survived. A boy in the window bed can smell it again. He wants to know if we can grow a whole garden in here.',
    answer:'Give him this packet. Cress takes four days. He can have a salad by Sunday.'},
  nia:{to:'sylvie',subject:'The tin greenhouse',
    note:'Do you still have the curved glass from the old shop clock? My seedlings need a roof. I can pay in thyme.',
    answer:'I kept the glass, right down to the brass rim. I’ll wrap it in my good scarf.'},
  sylvie:{to:'ivo',subject:'Watch number 84',
    note:'A pocket watch came in with a photograph inside. Three railway porters, all wearing the same ridiculous hat. Can you put names to them?',
    answer:'Two of them are my uncles. The third still works at Mile Freight.'},
  ivo:{to:'abe',subject:'The company photograph',
    note:'We’re putting the old staff pictures in the west reading room. May I hang the one where you’re balancing on the luggage trolley?',
    answer:'Only if he hangs it level. We were going downhill fast enough as it was.'},
  abe:{to:'orin',subject:'Left luggage',
    note:'I found a case with your old station badge on it. Still full of sheet music. The corner of every page is folded down.',
    answer:'My sister folded the pages she wanted us to play. That was every single one.'},
  orin:{to:'lotte',subject:'The easy parts',
    note:'I’ve got our music back. Are the little ones still learning to sing? I marked the easy parts with a pencil.',
    answer:'The little ones are taller than I am now. They’ll still sing if I ask.'},
  lotte:{to:'vale',subject:'A choir of twelve',
    note:'We’re ready. Give us three slow bells when the windows light up. The youngest wants to start the song herself.',
    answer:'Three slow ones. Tell her I’ll keep the whole city quiet for that first note.'},
  vale:{to:'pippa',subject:'After the last bell',
    note:'Leave the stove on a little longer tonight. Twelve singers and an old bell ringer are coming down the hill for supper.',
    answer:'Thirteen guests! Good thing I always cook for fifteen.'},
};
export type FrostPost={carrying?:string;delivered:string[]};
const sender=(id:unknown):id is string=>typeof id==='string'&&Object.hasOwn(letters,id);
export function validPost(p:FrostPost){
  return !!p&&Array.isArray(p.delivered)&&p.delivered.length<=Object.keys(letters).length&&
    p.delivered.every(sender)&&new Set(p.delivered).size===p.delivered.length&&
    (p.carrying===undefined||sender(p.carrying)&&!p.delivered.includes(p.carrying));
}

export function postExchange(p:FrostPost,person:string,action:'collect'|'deliver'){
  if(!sender(person))throw Error('Unknown address.');
  if(action==='collect'){
    if(p.carrying)throw Error('Finish your current delivery first.');
    if(p.delivered.includes(person))throw Error('That letter has already arrived.');
    p.carrying=person;
    return {supplies:0,rep:0,message:'Letter collected · Follow the gold marker.'};
  }
  if(action!=='deliver'||!p.carrying||letters[p.carrying].to!==person)throw Error('Check the name on the envelope.');
  p.delivered.push(p.carrying);
  delete p.carrying;
  const complete=p.delivered.length===Object.keys(letters).length;
  return {supplies:complete?4:1,rep:complete?3:0,message:complete?
    'Winter Post complete · +4 supplies · +3 reputation':'Letter delivered · +1 supply'};
}
