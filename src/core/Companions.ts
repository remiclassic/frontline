import { progressStore } from './CaptainStorage';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import { COMPANY, Hearth, marketBonus, unlocked, type Member } from './Hearth';
import { loyalty } from './Loyalty';
import { rested } from '../warcamp/housing/HomeDays';

type Store=Pick<Storage,'getItem'|'setItem'>;
const parties=new WeakMap<Match,Map<number,Soldier>>();
const settled=new WeakSet<Match>();
const reports=new WeakMap<Match,string>();

function profile(i:number,s:Member){
  return {slot:i,bio:COMPANY[i].bio,bond:s.bond,history:s.history.slice(),rescues:s.rescues,banners:s.banners,missions:s.missions,badge:s.badge??'standard'};
}

/** Assign only the squad's existing seats. Authored scenario forces keep
 * their exact classes. Smaller squads take the first eligible names. */
export function assignCompany(m:Match,store?:Store){
  if(parties.has(m))return true;
  if(m.opts.training)return false;
  const d=new Hearth(store).data;
  if(!d.members.some(s=>s.recruited))return false;
  const roster=new Map<number,Soldier>();
  parties.set(m,roster);
  const available=m.squad.filter(s=>s.ai);
  const fixed=!!m.scenario?.sc.squads[m.player.team].length;
  const hero=m.scenario?loyalty.indexOf(m.scenario.sc):-1;
  const order=d.active.includes(hero)?[hero,...d.active.filter(i=>i!==hero)]:d.active;
  for(const i of order){
    const member=d.members[i],def=COMPANY[i];
    const same=available.find(s=>s.cls===def.cls);
    const s=same??(!fixed?[...available].reverse().find(s=>s.cls!=='leader'&&!m.roleTaken(s,def.cls)):undefined);
    if(!s)continue;
    available.splice(available.indexOf(s),1);
    s.name=def.name;s.cls=def.cls;s.kit=member.kit;
    s.equip();s.ai!.trait=def.trait;
    s.companion=profile(i,member);
    roster.set(i,s);
  }
  return true;
}

/** Called only for a completed, credited battle. A switched soldier still
 * belongs to their original companion even when the player is driving. */
export function settleCompany(m:Match,store?:Store){
  if(settled.has(m)||m.opts.training)return false;
  settled.add(m);
  const camp=new Hearth(store);
  const roster=parties.get(m)??new Map<number,Soldier>();
  const win=m.winner===m.player.team;
  const hero=m.scenario?loyalty.indexOf(m.scenario.sc):-1;
  const gained:string[]=[];
  const saved=camp.change(d=>{
    const party=Array.from(roster.keys()).filter(i=>d.members[i].recruited&&roster.get(i)!.spawnCount>0);
    let crowns=3+(win?2:0)+marketBonus(d);
    if(rested(d)){crowns++;gained.push('Well rested +1 included');}
    d.battles++;
    if(win)d.wins++;
    for(const i of party){
      const s=roster.get(i)!,mem=d.members[i],def=COMPANY[i];
      const linked='friend' in def?party.includes(def.friend):party.includes(def.rival)&&win;
      const ready=unlocked(mem);
      const reward=win&&hero===i&&!mem.completed&&ready;
      if(reward){mem.completed=true;crowns+=5;gained.push(def.keepsake);}
      mem.missions++;if(win)mem.wins++;
      mem.rescues+=s.revives;mem.banners+=s.captures;
      mem.bond=Math.min(100,mem.bond+8+2*Number(win)+Math.min(5,s.revives*2+s.captures)
        +(linked?2:0)+(reward?20:0));
      mem.history=[...mem.history.slice(-19),d.battles];
      s.companion=profile(i,mem);
      if(!ready&&unlocked(mem))gained.push(def.name+'’s mission unlocked');
    }
    d.crowns+=crowns;
    const map=/^[a-zA-Z0-9_-]{1,64}$/.test(m.battle.map)?m.battle.map:'custom';
    d.journal.unshift({turn:d.battles,map,win,party,crowns,story:hero});
    d.journal.length=Math.min(20,d.journal.length);
    return true;
  });
  if(saved)reports.set(m,['Warcamp +'+camp.data.journal[0].crowns+' crowns',...gained,camp.warning].filter(Boolean).join(' · '));
  else if(camp.warning)reports.set(m,camp.warning);
  return saved;
}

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
  // Keep previous campaign-local rosters intact until the first recruitment.
  if(finish?parties.has(m):assignCompany(m,storage))return;
  let index=0;
  for (const s of m.teams[m.player.team]) {
    if (finish ? !s.companion : !s.ai || s.squad!==m.player.squad) continue;
    const slot=finish ? s.companion!.slot : index++;
    if (slot>=roster.length) continue;
    const [name,trait,bio]=roster[slot];
    const key='frontline.bonds.1.'+op+'.'+slot;
    let history:number[]=[], bond=0, rescues=0, banners=0, missions=0;
    try {
      const raw=JSON.parse((storage??progressStore()).getItem(key) || '{}');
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
      try { (storage??progressStore()).setItem(key,JSON.stringify({history,bond,rescues,banners,missions})); } catch { /* private mode */ }
    }
    s.name=name; if(s.ai)s.ai.trait=trait;
    s.companion={slot,bio,bond,history,rescues,banners,missions};
  }
}

/** Keep debrief lines tied to the squad that actually took part. */
export function campfire(m:Match){
  const report=reports.get(m)??'';
  const squad=m.teams[m.player.team].filter(s=>s.companion&&s.spawnCount>0);
  if(!squad.length)return report;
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
  return speaker.name+' · “'+line+'” · Bond '+c.bond+'/100'+(report?' · '+report:'');
}
