import { progressStore } from './CaptainStorage';
import { CLASS_IDS, type ClassId } from '../config';
import { POWERS, type PowerId } from '../sim/Powers';

// The two choices are independent of field equipment and physical key bindings.
const defaults:Record<ClassId,[PowerId,PowerId]> = {
  leader: ['bramble','echo'],
  rifleman: ['bramble','roots'],
  medic: ['mending','veil'],
  engineer: ['bramble','spring'],
  support: ['mending','roots'],
  marksman: ['echo','veil'],
  scout: ['spring','veil'],
  crewman: ['echo','mending'],
};
export const defaultAbilities = (cls:ClassId):PowerId[] => [...defaults[cls]];
export const ABILITY_PREFIX='frontline.abilities.v2.';
type Store=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
const isPower=(id:unknown)=>typeof id==='string'&&Object.hasOwn(POWERS,id);

export function validAbilities(cls:ClassId,value:unknown):value is PowerId[] {
  return CLASS_IDS.includes(cls)&&Array.isArray(value)&&value.length===2&&value[0]!==value[1]&&
    isPower(value[0])&&isPower(value[1]);
}

export function savedAbilities(cls:ClassId,store?:Store):PowerId[] {
  try {
    const ids=JSON.parse((store??progressStore()).getItem(ABILITY_PREFIX+cls)??'null');
    if(validAbilities(cls,ids))return ids;
  }catch{ /* Private browsing or a damaged record. */ }
  return defaultAbilities(cls);
}

export function saveAbilities(cls:ClassId,ids:PowerId[]|null,store?:Store):boolean {
  if(!CLASS_IDS.includes(cls)||(ids!==null&&!validAbilities(cls,ids)))return false;
  try {
    const s=store??progressStore(), key=ABILITY_PREFIX+cls, raw=ids===null?null:JSON.stringify(ids);
    if(raw===null)s.removeItem(key);
    else s.setItem(key,raw);
    return s.getItem(key)===raw;
  }catch{return false;}
}
