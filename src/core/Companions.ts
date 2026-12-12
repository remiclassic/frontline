import type { Match } from '../sim/Match';

const roster = [
  ['Clover','cautious','Keeps a journal of every forest crossing.'],
  ['Bramble','steady','Grew up tending the orchard near the old bridge.'],
  ['Rowan','bold','Raced river ferries before joining the patrol.'],
  ['Sorrel','steady','Collects pressed leaves from each new valley.'],
  ['Pip','bold','Knows every trail above the snow line.'],
  ['Juniper','cautious','Restores the lanterns along the northern road.'],
  ['Alder','steady','Sings old mill songs on the walk home.'],
] as const;

export function companions(m: Match, op: string, mission: number, finish=false, storage?: Pick<Storage,'getItem'|'setItem'>) {
  let index=0;
  for (const s of m.teams[m.player.team]) {
    if (!s.ai || (finish ? !s.companion : s.squad!==m.player.squad)) continue;
    const slot=finish ? s.companion!.slot : index++;
    if (slot>=roster.length) continue;
    const [name,trait,bio]=roster[slot];
    const key='frontline.bonds.1.'+op+'.'+slot;
    let history:number[]=[], bond=0, rescues=0, banners=0, missions=0;
    try {
      const raw=JSON.parse((storage??localStorage).getItem(key) || '{}');
      if (Array.isArray(raw.history)) history=raw.history.filter((x:unknown)=>Number.isInteger(x)).slice(finish?-19:-20);
      const count=(v:unknown)=>typeof v==='number' && Number.isSafeInteger(v) ? Math.max(0,Math.min(1e7,v)) : 0;
      rescues=count(raw.rescues); banners=count(raw.banners);
      missions=Math.max(history.length,count(raw.missions));
      if (Number.isSafeInteger(raw.bond)) bond=Math.max(0,Math.min(100,raw.bond));
    } catch { /* unavailable or old local storage */ }
    if (finish) {
      history.push(mission);
      missions++; rescues+=s.revives; banners+=s.captures;
      bond=Math.min(100,bond+1+s.revives*2+s.captures);
      try { (storage??localStorage).setItem(key,JSON.stringify({history,bond,rescues,banners,missions})); } catch { /* private mode */ }
    }
    s.name=name; s.ai.trait=trait;
    s.companion={slot,bio,bond,history,rescues,banners,missions};
  }
}

/** Keep debrief lines tied to the squad that actually took part. */
export function campfire(m:Match){
  const squad=m.teams[m.player.team].filter(s=>s.companion);
  if(!squad.length)return '';
  const speaker=squad.reduce((a,b)=>a.revives+a.captures>=b.revives+b.captures?a:b);
  const c=speaker.companion!,win=m.winner===speaker.team;
  let line:string;
  if(speaker.revives)line='I counted everyone back in. Save me a seat by the fire.';
  else if(m.player.revives)line='Thanks for looking after us. I’ll take the first watch.';
  else if(speaker.captures)line=win?'That banner looked good up there.':'We raised our colors once. We can do it again.';
  else if(m.battle.weather==='rain')line='First one to dry their boots makes the tea.';
  else if(speaker.ai?.trait==='bold')line=win?'Race you back to camp!':'Next time, we cross together.';
  else if(speaker.ai?.trait==='cautious')line=win?'I’ve marked our path in my journal.':'We know the way home. Stay close.';
  else line=win?'I promised the orchard a song tonight.':'Rest a while. I’ll mind the lantern.';
  return speaker.name+' · “'+line+'” · Bond '+c.bond+'/100';
}
