import type { V3 } from '../creatures/Sculpt';
import { arsenal, arsenalItem } from '../../core/Arsenal';

// Model units are metres. Contacts sit on the outside face of a handle or
// the lower outside edge of a load. Both hands use the same mirrored convention.
export type Grip = 'wrap' | 'small' | 'cup' | 'barrel' | 'carry' | 'pinch' | 'brace';
export interface Socket { at: V3; angles: V3; grip: Grip }
export interface Presentation {
  at: V3; angles: V3; scale: number; weight: number;
  right: Socket; left?: Socket;
}
const hand = (grip: Grip,x:number,y:number,z:number,rx=0,ry=0,rz=0):Socket =>
  ({ grip,at:[x,y,z],angles:[rx,ry,rz] });
export const POSES = {
  // At rest the projected barrel leads toward the reticle from below right.
  rifle: {at:[.142,-.12,-.706],angles:[.087,.114,-.035],scale:.98,weight:1,
    right:hand('wrap',.018,-.086,.02,-.16),left:hand('barrel',-.028,-.036,-.392)},
  carbine: {at:[.14,-.119,-.671],angles:[.105,.137,-.054],scale:.98,weight:.88,
    right:hand('wrap',.018,-.086,.02,-.16),left:hand('barrel',-.027,-.035,-.355)},
  smr: {at:[.119,-.118,-.635],angles:[.129,.144,-.065],scale:.96,weight:.78,
    right:hand('wrap',.018,-.086,.02,-.16),left:hand('barrel',-.026,-.031,-.284)},
  lmg: {at:[.147,-.133,-.755],angles:[.079,.096,-.06],scale:1.02,weight:1.35,
    right:hand('wrap',.018,-.092,.044,-.16),left:hand('barrel',-.03,-.038,-.443)},
  pdw: {at:[.121,-.108,-.596],angles:[.15,.187,-.05],scale:.92,weight:.7,
    right:hand('wrap',.018,-.086,.03,-.16),left:hand('barrel',-.024,-.029,-.223)},
  dmr: {at:[.144,-.132,-.74],angles:[.076,.091,-.03],scale:1,weight:1.14,
    right:hand('wrap',.018,-.086,.02,-.16),left:hand('barrel',-.027,-.035,-.436)},
  pistol: {at:[.09,-.101,-.523],angles:[.205,.255,-.04],scale:.97,weight:.62,
    right:hand('small',.016,-.063,.005,-.19),left:hand('brace',-.037,-.126,-.027,-.08,0,-.15)},
  optic: {at:[.048,-.129,-.421],angles:[.17,.19,-.096],scale:1.05,weight:.72,
    right:hand('carry',.071,-.033,-.113),left:hand('carry',-.071,-.033,-.113)},
  medkit: {at:[.044,-.104,-.477],angles:[-.08,.32,-.09],scale:1.05,weight:.83,
    right:hand('carry',.096,-.082,-.116),left:hand('carry',-.096,-.082,-.116)},
  repair: {at:[.116,-.102,-.491],angles:[.135,.41,-.1],scale:1,weight:.85,
    right:hand('wrap',.018,-.079,0,-.16)},
  grenade: {at:[.124,-.099,-.397],angles:[.123,.31,-.18],scale:.97,weight:.68,
    right:hand('cup',.036,-.008,-.099)},
  ammo: {at:[.035,-.12,-.519],angles:[-.09,.273,-.083],scale:1.06,weight:1.22,
    right:hand('carry',.112,-.096,-.121),left:hand('carry',-.112,-.096,-.134)},
  sandbag: {at:[.038,-.115,-.5],angles:[-.12,.218,-.144],scale:1.06,weight:1.27,
    right:hand('carry',.117,-.083,-.132),left:hand('carry',-.117,-.083,-.142)},
  bandage: {at:[.021,-.112,-.363],angles:[-.21,.26,-.176],scale:.95,weight:.55,
    right:hand('pinch',.056,-.04,-.119),left:hand('pinch',-.056,-.04,-.119)}
} satisfies Record<string,Presentation>;
export type Item = keyof typeof POSES;
export const items = Object.keys(POSES) as Item[];
export const equipmentIds=[...items,...arsenal.filter(a=>a.id!==a.base).map(a=>a.id)];
const melee:Presentation={at:[.172,-.12,-.455],angles:[-.74,-.68,.46],scale:.95,weight:.83,
  right:hand('wrap',.017,-.072,0)};
export function presentation(id:string):Presentation {
  if(Object.hasOwn(POSES,id))return POSES[id as Item];
  const item=arsenalItem(id);
  return item?.family==='melee'?melee:POSES[item?.base??'rifle'];
}
export const OPEN_HAND = hand('wrap',0,0,0);
export const DEFAULT_FOV = 54;
export const TUNING_KEY = 'frontline.viewmodel.1';
export interface Adjustment { offset: V3; turn: V3; scale:number }
export function readTuning(): Partial<Record<string,Adjustment>> {
  const out: Partial<Record<string,Adjustment>> = {};
  try {
    const data = JSON.parse(localStorage.getItem(TUNING_KEY) || '{}');
    const vector = (v:unknown,limit:number) => Array.isArray(v) && v.length===3 && v.every(n=>Number.isFinite(n)&&Math.abs(n)<=limit);
    for(const id of equipmentIds){
      const a = data?.[id];
      if(vector(a?.offset,.1)&&vector(a?.turn,.4)&&Number.isFinite(a?.scale)&&a.scale>=.85&&a.scale<=1.15)out[id]=a;
    }
  } catch { /* Private browsing or a malformed development preset. */ }
  return out;
}
