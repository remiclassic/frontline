import { type BeastId } from './Hunts';
import { kingdom, specialty } from './Kingdom';
import { fate, type Realm } from './Realm';

export type Commission = {slot:number; realm:Realm; town:number; id:BeastId};
/** One sighting per turn. A struggling settlement takes priority. Every province
 * opens a trail to a nearby hunting ground, even in a new campaign. */
const trails:BeastId[]=['thornback','frostfang','frostfang','thornback','stonemaw','stonemaw','thornback','stonemaw','stonemaw'];
export function migration(slot:number,realm:Realm):Commission|null {
  const k=kingdom(realm);
  if(fate(realm)||k.huntTurn===realm.turn)return null;
  const towns=realm.held.filter(i=>i!==realm.threat);
  if(!towns.length)return null;
  const urgent=towns.filter(i=>k.towns[i].shortage);
  const choices=urgent.length?urgent:towns;
  const town=choices[(k.seed+realm.turn)%choices.length];
  return {slot,realm,town,id:trails[town]};
}
export function aidTown(c:Commission):Realm|null {
  const {slot,realm,town,id}=c,offer=migration(slot,realm);
  if(!offer||town!==offer.town||id!==offer.id)return null;
  const k=kingdom(realm),good=specialty[town];
  const towns=k.towns.map((t,i)=>i===town?{...t,shortage:0}:t);
  return {...realm,stores:Math.min(12,realm.stores+1),kingdom:{
    ...k,towns,huntTurn:realm.turn,stock:{...k.stock,[good]:Math.min(12,k.stock[good]+2)}
  }};
}
