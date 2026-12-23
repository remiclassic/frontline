import type { ClassId } from '../config';
import { arsenalItem } from '../core/Arsenal';
import { savedKit } from '../core/Kits';
import { readProfile } from '../loot/Store';

export type CampLoadout = readonly [primary:string, secondary:string, melee:string];

/** Preview what a normal field deployment would issue. A specialist's
 * tool keeps its slot and hunting gear stays reserved for expeditions. */
export function campLoadout(cls:ClassId,profile=readProfile()):CampLoadout {
  const {slots:[primary,secondary],melee}=savedKit(cls);
  function resolve(slot:'primary'|'secondary'|'melee',base:string) {
    if(slot==='secondary'&&!arsenalItem(base))return '';
    const id=profile.equipped[slot];
    const equipped=id&&profile.items.find(item=>item.id===id);
    return equipped&&arsenalItem(equipped.baseId)?.slot===slot ? equipped.baseId : base;
  }
  return [resolve('primary',primary),resolve('secondary',secondary),resolve('melee',melee??'')];
}
