import {CLASS_IDS,type ClassId} from '../config';
import {loadHunter,saveHunter,type Hunter} from './Hunts';
import {Career} from './Career';
import {stitchProgress} from './StitchRewards';
import {emptyFit,stitchById,stitches,stitchesOf,stitchSetCount,supportsGroup,
  tryStitch,type StitchFit,type StitchWardrobe} from './Stitches';

type Store=Pick<Storage,'getItem'|'setItem'>;
export type StitchProgress=Record<string,{have:number;need:number;detail?:string}>;
export const rumours:Record<string,{page:string;name:string;start:string;finish:string}>={
  S09:{page:'lodge',name:'Warden Lark',start:'The ice above the den rang like a bell. Can you bring me a drawing of the crest and a harvest record?',finish:'Hear that? Even in the forge the ice keeps its note. I saved two bells for your helm.'},
  S10:{page:'smith',name:'Burr',start:'My forge has gone cold. I need a repair hammer and proof you kept all three fires lit on the pass.',finish:'The bellows are breathing again. These little flues are yours.'},
  S11:{page:'fire',name:'The empty chair',start:'A place at the fire waits for a kindred friend. Bring back a keepsake from their personal mission.',finish:'A name is carved into the empty chair. Someone has left a folded supper coat on it.'},
  S12:{page:'command',name:'The blank map',start:'Six reports and a journey in the second carriage will reveal the roads between the rivers.',finish:'Two lines of ink unwind from the paper and run down the back of your mantle.'},
};
export function validStitchFit(fit:StitchFit,w:StitchWardrobe) {
  return Array.isArray(fit)&&fit.length===4&&Array.from(fit).every((id,i)=>id===null||supportsGroup(id,i)&&w.owned.includes(id));
}
export function fitStitches(h:Hunter,cls:ClassId,fit:StitchFit,all=false):Hunter|null {
  const w=stitchesOf(h);
  if(!CLASS_IDS.includes(cls)||!validStitchFit(fit,w))return null;
  const fits={...w.fits};
  for(const c of all?CLASS_IDS:[cls]){
    if(fit.some(Boolean))fits[c]=[...fit];
    else delete fits[c];
  }
  return {...h,stitches:{...w,fits}};
}
export function toggleStitch(h:Hunter,cls:ClassId,id:string,slot?:number) {
  const w=stitchesOf(h),s=stitchById(id);
  if(!s||!w.owned.includes(id)||slot!==undefined&&!supportsGroup(id,slot))return null;
  const fit=w.fits[cls]??emptyFit(),next=tryStitch(s,fit,slot);
  if(slot!==undefined&&fit[slot]===id)next[slot]=null;
  return fitStitches(h,cls,next);
}
export function pinStitch(h:Hunter,id:string) {
  const w=stitchesOf(h);
  if(!stitchById(id)||w.owned.includes(id))return null;
  const next={...w};
  if(next.pin===id)delete next.pin;else next.pin=id;
  return {...h,stitches:next};
}

// An interaction at the relevant station is required both to learn the clue
// and to turn it in. Checkpoints can predate the conversation.
export function visitRumour(h:Hunter,id:string,page:string):Hunter|null {
  const w=stitchesOf(h),r=rumours[id];
  if(!r||r.page!==page||w.owned.includes(id))return null;
  if(!w.clues.includes(id))return {...h,stitches:{...w,clues:[...w.clues,id]}};
  if(!w.evidence.includes(id))return null;
  const next={...w,owned:[...w.owned,id]};
  if(next.pin===id)delete next.pin;
  return {...h,stitches:next};
}

export function reconcileStitches(h:Hunter,progress:StitchProgress,purchases:readonly string[]) {
  const prev=stitchesOf(h);
  // Purchases are mirrored for offline model resolution. Only the saved
  // Career ledger can add one, even when the two records are restored apart.
  const owned=prev.owned.filter(id=>stitchById(id)?.route!=='Laurels'||purchases.includes(id));
  const evidence=prev.evidence.slice();
  for(const s of stitches){
    if(owned.includes(s.id)||s.route==='Craft'||s.id==='40')continue;
    if(s.route==='Laurels'){
      if(purchases.includes(s.id))owned.push(s.id);
      continue;
    }
    const p=progress[s.id];
    if(!p||p.need<=0||p.have<p.need)continue;
    if(s.route==='Rumour'){
      if(!evidence.includes(s.id))evidence.push(s.id);
    }else owned.push(s.id);
  }
  const total=stitchSetCount(owned);
  if(total>=30&&!owned.includes('40'))owned.push('40');
  // Resetting Career removes paid fittings, but cannot undo an earned award.
  const next:StitchWardrobe={...prev,owned,evidence,fits:{...prev.fits}};
  for(const cls of CLASS_IDS){
    const fit=prev.fits[cls];
    if(fit&&!validStitchFit(fit,next)){
      const kept=fit.map(id=>id&&owned.includes(id)?id:null) as StitchFit;
      if(kept.some(Boolean))next.fits[cls]=kept;
      else delete next.fits[cls];
    }
  }
  if(next.pin&&owned.includes(next.pin))delete next.pin;
  return JSON.stringify(next)===JSON.stringify(prev)?h:{...h,stitches:next};
}

export function syncStitches(store?:Store){
  // Use the persisted ledger. An old tab must not reverse another tab's
  // purchase, and a failed match save must not pay out a permanent reward.
  const career=new Career(store).data;
  const before=loadHunter(store),progress:StitchProgress=stitchProgress(before,career,store);
  const after=reconcileStitches(before,progress,career.stitchPurchases??[]);
  const saved=before===after||saveHunter(after,before,store);
  const h=saved?after:before,w=stitchesOf(h),old=stitchesOf(before);
  const granted=w.owned.filter(id=>!old.owned.includes(id));
  progress['40']={have:Math.min(30,stitchSetCount(w.owned)),need:30};
  return {h,w,progress,saved,granted};
}
