import {CLASS_IDS,type ClassId} from '../config';
import {loadHunter,saveHunter,type Hunter} from './Hunts';
import {Career} from './Career';
import {stitchProgress} from './StitchRewards';
import {dyeById,unlockDyes} from './StitchDyes';
import {patternById,unlockPatterns} from './Lacquer';
import {canWearDyes,dyeKey,originalDye,type DyeBook,type PieceDye} from './Stitches';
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
/** Only write the selected design and group. Dye choices survive unequipping. */
export function tintPiece(h:Hunter,cls:ClassId,id:string,slot:number,colors:PieceDye):Hunter|null {
  const w=stitchesOf(h);
  if(!CLASS_IDS.includes(cls)||!w.owned.includes(id)||!supportsGroup(id,slot)||!canWearDyes(w,colors))return null;
  const tints={...w.tints},book={...tints[cls]},key=dyeKey(id,slot);
  if(colors.some(Boolean))book[key]=[...colors];
  else delete book[key];
  if(Object.keys(book).length)tints[cls]=book;
  else delete tints[cls];
  return {...h,stitches:{...w,tints}};
}

export type ColourPreset={fit:StitchFit;palette:PieceDye[]};
export function snapshotColours(w:StitchWardrobe,cls:ClassId):ColourPreset {
  const fit=w.fits[cls]??emptyFit();
  const palette=fit.map((id,i):PieceDye=>{
    const piece=id&&w.tints?.[cls]?.[dyeKey(id,i)];
    return piece?[...piece]:originalDye();
  });
  return {fit:[...fit],palette};
}
export function restoreColours(h:Hunter,cls:ClassId,s:ColourPreset):Hunter|null {
  const w=stitchesOf(h);
  if(!s||!CLASS_IDS.includes(cls)||!validStitchFit(s.fit,w)||!Array.isArray(s.palette)||s.palette.length!==4)return null;
  let result=fitStitches(h,cls,s.fit)!;
  for(let i=0;i<4;i++){
    const id=s.fit[i],channels=s.palette[i];
    if(!canWearDyes(w,channels)||(!id&&channels.some(Boolean)))return null;
    if(id)result=tintPiece(result,cls,id,i,channels)!;
  }
  return result;
}
export function fitStitches(h:Hunter,cls:ClassId,fit:StitchFit,all=false):Hunter|null {
  const w=stitchesOf(h);
  if(!CLASS_IDS.includes(cls)||!validStitchFit(fit,w))return null;
  const fits={...w.fits};
  for(const c of all?CLASS_IDS:[cls]){
    if(fit.some(Boolean))fits[c]=[...fit];
    else delete fits[c];
  }
  const next={...w,fits};
  if(all&&w.tints){
    next.tints={...w.tints};
    for(const c of CLASS_IDS){
      const book:DyeBook={...w.tints[c]};
      fit.forEach((id,i)=>{
        if(!id)return;
        const key=dyeKey(id,i),colors=w.tints?.[cls]?.[key];
        if(colors)book[key]=[...colors];
        else delete book[key];
      });
      if(Object.keys(book).length)next.tints[c]=book;
      else delete next.tints[c];
    }
  }
  return {...h,stitches:next};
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
  if(prev.tints){
    next.tints={};
    for(const cls of CLASS_IDS){
      const book=Object.fromEntries(Object.entries(prev.tints[cls]??{}).filter(([key])=>owned.includes(key.split('.')[0])));
      if(Object.keys(book).length)next.tints[cls]=book;
    }
  }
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
  const clothed=unlockDyes(reconcileStitches(before,progress,career.stitchPurchases??[]),progress);
  const after=unlockPatterns(clothed,progress);
  const saved=before===after||saveHunter(after,before,store);
  const h=saved?after:before,w=stitchesOf(h),old=stitchesOf(before);
  const granted=w.owned.filter(id=>!old.owned.includes(id));
  const newDyes=(w.dyes??[]).filter(id=>!old.dyes?.includes(id));
  progress['40']={have:Math.min(30,stitchSetCount(w.owned)),need:30};
  const newPatterns=(h.lacquer?.owned??[]).filter(id=>!before.lacquer?.owned.includes(id));
  return {h,w,progress,saved,granted,newDyes,newPatterns};
}
export function stitchNotice({granted,newDyes,newPatterns}:Pick<ReturnType<typeof syncStitches>,'granted'|'newDyes'|'newPatterns'>){
  const first=granted[0],dye=newDyes[0];
  const armour=first?stitchById(first)!.name+(granted.length>1?' +'+(granted.length-1):''):'';
  const colour=dye?(newDyes.length===1?dyeById(dye)!.name+' dye':newDyes.length+' dyes'):'';
  const skin=newPatterns.length===1?patternById(newPatterns[0])!.name+' skin':newPatterns.length?newPatterns.length+' skins':'';
  return armour||colour||skin?'Unlocked · '+[armour,colour,skin].filter(Boolean).join(' · '):'';
}
