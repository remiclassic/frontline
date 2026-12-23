import {commit,readProfile,withLockerLock} from './Store';
import {acquire,credit,roll} from './Economy';
import {BEAST_PATTERNS,harvestPart,harvestText} from './BeastPatterns';
import {bellHarvest} from '../sim/BellRewards';
import {selectedSlot} from '../core/CaptainStorage';
import type {Career} from '../core/Career';
import type {Chapter} from '../sim/LiveCampaign';

export type Entry={route:string;chapter:number;won:boolean;checkpoint:Chapter|null};
export function awards(entries:Entry[]){
  return entries.flatMap(e=>{
    const key='coop-'+e.route+'-'+e.chapter;
    const items=[{key,xp:25,scrap:2,gear:false}];
    if(e.won)items.push({key:key+'-win',xp:100,scrap:4,gear:true});
    return items;
  });
}
// Separate receipts allow either document to recover after a partial write.
export async function collect(career:Career,entries:Entry[]){
  const earned=awards(entries);
  if(!earned.length)return;
  const slot=selectedSlot;
  // Only the server's durable win qualifies. No claims based on the leader's
  // shared checkpoint, solo best times or unverified plate breaks.
  const harvests=entries.flatMap(e=>{
    const id=e.route==='ninth-bell'&&e.won?bellHarvest(e.chapter):undefined;
    return id?[{id,key:'coop-ninth-bell-'+e.chapter+'-harvest'}]:[];
  });
  await withLockerLock(()=>{
    if(slot!==selectedSlot)throw Error('Captain changed while collecting rewards.');
    const before=readProfile();
    if([...earned,...harvests].some(a=>!before.receipts[a.key])){
      const result=commit(p=>{
        for(const a of earned){
          if(p.receipts[a.key])continue;
          p.xp+=a.xp;p.materials.scrap+=a.scrap;
          if(a.gear)acquire(p,roll(p,'Co-op victory',a.key),true);
          p.receipts[a.key]=1;
        }
        // A separate receipt lets earlier winners recover their harvest
        // without repeating the victory gear roll or XP.
        for(const {id,key} of harvests){
          if(p.receipts[key])continue;
          const part=harvestPart(id,0,0);
          credit(p,{hide:1,...part});
          p.hunts[id]=(p.hunts[id]??0)+1;
          p.history.unshift('Co-op harvest · '+BEAST_PATTERNS[id].name+' · 1 hide'+harvestText(part));
          p.receipts[key]=1;
        }
        return 'Co-op rewards delivered';
      },before.revision);
      if(!result.ok)throw Error(result.message);
    }
    career.creditCoop(earned);
  });
}
