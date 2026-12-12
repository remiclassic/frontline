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
    let history:number[]=[], bond=0;
    try {
      const raw=JSON.parse((storage??localStorage).getItem(key) || '{}');
      if (Array.isArray(raw.history)) history=raw.history.filter((x:unknown)=>Number.isInteger(x)).slice(-19);
      if (Number.isSafeInteger(raw.bond)) bond=Math.max(0,Math.min(100,raw.bond));
    } catch { /* unavailable or old local storage */ }
    if (finish) {
      history.push(mission);
      bond=Math.min(100,bond+1+s.revives*2+s.captures);
      try { (storage??localStorage).setItem(key,JSON.stringify({history,bond})); } catch { /* private mode */ }
    }
    s.name=name; s.ai.trait=trait;
    s.companion={slot,bio,bond,history};
  }
}
