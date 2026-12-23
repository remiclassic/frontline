import type { Soldier } from '../sim/Soldier';

// Cache refills grant their charge instantly. They have a presentation clock,
// but never acquire a gameplay reload timer, reserve ammo or an input lock.
export const refillDuration = (id:string) => id==='emberwake'?1.72:id==='shatterbell'?1.46:0;

export function reloadPhase(s:Soldier,time:number){
  const slot=s.slot;
  if(s.reloadT>0 && slot.def.reload>0)return Math.max(0,1-s.reloadT/slot.def.reload);
  if(slot.refillAt===undefined || time<slot.refillAt)return -1;
  const duration=refillDuration(slot.def.id), elapsed=time-slot.refillAt;
  return elapsed<duration ? elapsed/duration : -1;
}
