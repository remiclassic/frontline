import type { HuntReport } from './Hunts';
import type { Lists } from '../sim/Lists';

/** Only feats absent from the original saves and completed milestones from
 * resettable modes go here. These are evidence, never purchases or fittings. */
export const stitchFeatsKey='frontline.stitch-feats.v1';
export const STITCH_FEAT_EVENT='frontline:stitch-feat';
export const requestIds=['sausage','waltz','chandelier'] as const;
export const resettableIds=['04','09','30','34','35','36','S03','S06','S12'] as const;
const flags=[
  ...requestIds,...resettableIds,'azure','braziers','thornback','frostfang','stonemaw'
] as const;
type Flag=typeof flags[number];
type Feats={version:1; flags:Flag[]};
type Store=Pick<Storage,'getItem'|'setItem'>;

/** Call only after the mode reads back its write. In-memory stores, imports
 * under validation and previews cannot trigger a grant on the live profile. */
export function notifyStitchFeat(store:Pick<Storage,'getItem'>){
  if(typeof window!=='undefined'&&typeof window.dispatchEvent==='function'&&store===globalThis.localStorage)
    window.dispatchEvent(new Event(STITCH_FEAT_EVENT));
}

export function validStitchFeats(value:unknown):value is Feats {
  const f=value as Feats;
  return !!f&&f.version===1&&Object.keys(f).length===2&&Array.isArray(f.flags)&&
    f.flags.length<=flags.length&&new Set(f.flags).size===f.flags.length&&
    f.flags.every(flag=>flags.includes(flag))&&
    (!f.flags.includes('frostfang')||f.flags.includes('braziers'));
}

export function readStitchFeats(store?:Pick<Storage,'getItem'>):ReadonlySet<Flag> {
  try {
    const f=JSON.parse((store??localStorage).getItem(stitchFeatsKey)??'null');
    if(validStitchFeats(f))return new Set(f.flags);
  } catch { /* Leave an unreadable feat ledger intact. */ }
  return new Set();
}

/** Re-read at the transition so another tab's earlier discoveries survive.
 * Retry once in the same activity after an interrupted or conflicting write.
 * Never retain an unverified challenge across a reset or profile import. */
function record(add:readonly Flag[],store?:Store) {
  if(!add.length)return true;
  for(let attempt=0;attempt<2;attempt++){
    try {
      const s=store??localStorage;
      const raw=s.getItem(stitchFeatsKey);
      const f=raw===null?{version:1,flags:[]}:JSON.parse(raw);
      if(!validStitchFeats(f))return false;
      if(add.every(k=>f.flags.includes(k)))return true;
      f.flags=[...new Set([...f.flags,...add])];
      if(!validStitchFeats(f))return false;
      if(s.getItem(stitchFeatsKey)!==raw)continue;
      const next=JSON.stringify(f);
      s.setItem(stitchFeatsKey,next);
      if(s.getItem(stitchFeatsKey)!==next)continue;
      notifyStitchFeat(s);
      return true;
    } catch { /* The activity warns the player if both attempts fail. */ }
  }
  return false;
}

export function recordStitchRequest(id:typeof requestIds[number],store?:Store) {
  return requestIds.includes(id)&&record([id],store);
}

export function recordStitchArena(m:Pick<Lists,'practice'|'player'|'phase'|'winner'|'score'>,store?:Store) {
  if(m.phase!=='over'||m.practice||!m.player||m.winner!==0||m.score[0]!==2||m.score[1]!==0)return true;
  return record(['azure'],store);
}

/** Pass only the just-settled, non-story hunt report. The lifetime union of
 * broken plates can never stand in for the three breaks on this outing. */
export function recordStitchHunt(r:Pick<HuntReport,'id'|'saved'|'won'|'breaks'|'valley'|'mountain'>,store?:Store) {
  if(!r.saved||!r.won)return true;
  if(r.id==='thornback'?r.valley?.caves!==5:r.mountain?.sites!==3)return true;
  const add:Flag[]=r.id==='frostfang'?['braziers']:[];
  if(r.breaks===3)add.push(r.id);
  return record(add,store);
}

/** Never carry partial progress into a new campaign or training record. */
export function bankStitchMilestones(progress:Record<string,{have:number;need:number}>,store?:Store) {
  return record(resettableIds.filter(id=>progress[id]&&progress[id].have>=progress[id].need),store);
}
