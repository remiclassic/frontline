import { kingdom, specialty } from './Kingdom';
import { fate, regions, saveRealm, type Realm } from './Realm';
import type { FrontierMode, FrontierOrder } from '../sim/FrontierRules';

export const reliefTarget=150;
export type FrontierCommission={slot:number; realm:Realm; town:number};
const routes:FrontierMode[]=['siege','crystal','siege','resource','salvage','titan','leviathan','relic','siege'];

/** A migrating brood threatens one peaceful settlement each turn. Prioritize
 * shortages. The offer costs no turn and never displaces the solo hunt. */
export function reliefOrder(slot:number,realm:Realm):FrontierOrder|null {
  const k=kingdom(realm);
  if(fate(realm)||k.frontierTurn===realm.turn)return null;
  const towns=realm.held.filter(i=>i!==realm.threat&&
    (k.towns[i].shortage||k.stock[specialty[i]]<12||realm.stores<12));
  const urgent=towns.filter(i=>k.towns[i].shortage);
  const choices=urgent.length?urgent:towns;
  if(!choices.length)return null;
  const town=choices[(k.seed+realm.turn+1)%choices.length];
  return {map:regions[town],mode:routes[town],team:0,teamSize:12,minutes:15,
    difficulty:k.difficulty==='casual'?0:k.difficulty==='normal'?2:4,
    commission:{slot,realm,town}};
}

/** Only a completed evacuation can pay relief. Recompute the offer against its
 * original snapshot, then use the campaign's compare-and-save to reject stale
 * slots and repeats. Extracted materials remain independent of this reward. */
export function settleRelief(order:FrontierOrder,personal:number,extracted:boolean,store?:Pick<Storage,'getItem'|'setItem'>){
  if(!order.commission)return;
  const {slot,realm,town}=order.commission;
  if(!extracted||!Number.isFinite(personal)||personal<reliefTarget)
    return 'Relief incomplete. Deliver '+reliefTarget+' value yourself and extract to help the settlement.';
  const offer=reliefOrder(slot,realm);
  if(!offer||offer.commission?.town!==town||offer.map!==order.map||offer.mode!==order.mode||
    offer.team!==order.team||offer.difficulty!==order.difficulty||offer.teamSize!==order.teamSize||
    offer.minutes!==order.minutes||offer.population!==order.population)
    return 'Relief unavailable. Check the latest campaign turn.';
  const k=kingdom(realm),good=specialty[town];
  const units=Math.min(2,12-k.stock[good]),stores=Math.min(1,12-realm.stores);
  const next:Realm={...realm,stores:realm.stores+stores,kingdom:{...k,frontierTurn:realm.turn,
    stock:{...k.stock,[good]:k.stock[good]+units},
    towns:k.towns.map((t,i)=>i===town?{...t,shortage:0}:t)}};
  if(!saveRealm(slot,next,realm,store))return 'Relief unsaved. Check campaign changes and local storage.';
  return ['Relief delivered',k.towns[town].shortage?'Production restored':'',
    units?'+'+units+' '+good:'',stores?'+1 store':''].filter(Boolean).join(' · ');
}
