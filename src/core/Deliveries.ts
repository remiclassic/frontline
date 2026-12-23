import { type Hunter, saveHunter } from './Hunts';
import { draft, debit, saveError } from './Economy';
import { type Good, kingdom } from './Kingdom';
import { type Realm, fate, saveRealm, readRealm } from './Realm';
import type { Cost } from './Recipes';

export const shipments:Record<Good,Cost>={
  timber:{Planks:3},iron:{'Iron ingot':3},herbs:{'Medicinal herbs':5},food:{Fish:3,Berries:2},
};
/** Commit against both displayed snapshots. Refund only our own debit if the realm changed. */
export function deliver(h:Hunter,slot:number,r:Realm,good:Good,store?:Pick<Storage,'getItem'|'setItem'>){
  const k=kingdom(r),next=draft(h);
  if(!Object.hasOwn(shipments,good)||fate(r)||k.stock[good]>=12||!debit(next,shipments[good]))
    return 'Check your supplies and kingdom capacity.';
  const updated={...r,kingdom:{...k,stock:{...k.stock,[good]:k.stock[good]+1}}};
  try{
    if(JSON.stringify(readRealm(slot,store))!==JSON.stringify(r))return 'The campaign changed. Check the latest turn.';
    if(!saveHunter(next,h,store))return saveError;
    if(saveRealm(slot,updated,r,store))return 'Delivered 1 '+good+' to kingdom '+(slot+1)+'.';
    return saveHunter(h,next,store)?'Delivery cancelled. Materials returned.':'Check both saves before sending more supplies.';
  }catch{return saveError;}
}
