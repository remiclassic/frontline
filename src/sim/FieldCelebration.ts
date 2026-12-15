import { CLASS_IDS, type ClassId } from '../config';
import { signaturesFor, type SignatureId } from '../core/Celebrations';
import { CLASS_CHARACTER } from './CreatureMovement';
import type { Soldier } from './Soldier';

// Classic wardrobe labels and the duration of one Warcamp performance.
// Simulation and replay must not need to load the character renderer.
const classics = [
  {id:'wave', label:'Royal wave', duration:2.25},
  {id:'cheer', label:'Three cheers', duration:2.5},
  {id:'bow', label:'Court bow', duration:2.1},
  {id:'salute', label:'Salute', duration:2.25},
] as const;
const applause = {id:'clap', label:'Clap', duration:2.6} as const;

export interface FieldCelebration {
  id: SignatureId | typeof classics[number]['id'] | typeof applause.id;
  label: string;
  duration: number;
}

// Snapshot codes are one-based within the recorded class. Keep the four
// classics first, followed by that character's signatures in catalogue order.
// Applause goes last so all seven existing replay codes keep their meaning.
const byClass = new Map<ClassId,readonly FieldCelebration[]>(CLASS_IDS.map(cls =>
  [cls,[...classics,...signaturesFor(CLASS_CHARACTER[cls]),applause]]));
export function fieldCelebrations(cls:ClassId) { return byClass.get(cls)??[]; }

/** The pose never locks movement or interactions. A turn in place is fine. */
export function canCelebrate(s:Soldier,time:number):boolean {
  const g=s.gait;
  return Number.isFinite(time)&&time>=0&&s.state==='alive'&&s.hp>0&&!s.zombie&&
    !s.vehicle&&s.knockdownT<=0&&!s.crouch&&!s.prone&&Math.abs(s.lean)<.05&&
    !s.climbing&&!s.vaulting&&!s.vaultPoint&&!s.swimming&&!s.airborne&&!s.sprinting&&
    (g.mode==='idle'||g.mode==='turn')&&s.speed<.1&&g.speed<.1&&
    Math.abs(g.requestedX)<.1&&Math.abs(g.requestedZ)<.1&&
    !s.dragging&&!s.draggedBy&&!s.carrying&&!s.reviver&&s.treatT<=0&&s.bleed<=0&&
    s.gestureUntil<=time&&s.aimWeight<.12&&s.burstLeft<=0&&s.reloadT<=0&&s.cooldown<=0&&
    !(s.ai?.seen&&s.ai.target)&&time-Math.max(s.lastShotT,s.lastHurtT,s.impactAt)>=.25&&
    time-s.throwAt>=.42&&time-s.inspectAt>=2.8;
}

function begin(s:Soldier,time:number,id:string):boolean {
  const move=fieldCelebrations(s.cls).find(m=>m.id===id);
  if(!move||!canCelebrate(s,time))return false;
  s.celebration=move.id;
  s.celebrationUntil=time+move.duration;
  return true;
}

/** The caller supplies the equipped ID. Applause is a reaction only. */
export function startCelebration(s:Soldier,time:number,id:string):boolean {
  return id!==applause.id&&begin(s,time,id);
}

/** An audience response can never replace the performer's own move. */
export function startReaction(s:Soldier,time:number,id:'clap'|'cheer'):boolean {
  if(!s.ai||s.ai.passive||s.isPlayer||s.celebrationUntil>time)return false;
  return (id==='clap'||id==='cheer')&&begin(s,time,id);
}

export function stopCelebration(s:Soldier):void {
  s.celebration='';
  s.celebrationUntil=0;
}

/** Read-only so replay seeks and rendering cannot alter the live clock. */
export function activeCelebration(s:Soldier,time:number):FieldCelebration|undefined {
  if(!s.celebration||time>=s.celebrationUntil||!canCelebrate(s,time))return;
  const move=fieldCelebrations(s.cls).find(m=>m.id===s.celebration);
  // Replicated end times use float32 seconds.
  if(move&&s.celebrationUntil-time<=move.duration+.001)return move;
}
