import { CLASSES, CLASS_IDS, MEDICAL, type ClassId } from '../config';
import { arsenalItem, type ArsenalSlot } from './Arsenal';

export interface Kit {
  id:string;
  title:string;
  description:string;
  slots:string[];
  dressings:number;
  smoke:number;
  baseId?:string;
  hunt?:string;
}

// Class identity, role limits and progression remain on Soldier.cls. Each package
// keeps the class tools in their usual positions, including the engineer's fourth slot.
const field:Record<ClassId,[string,string,string,string,string]> = {
  leader:['quartermaster','Quartermaster','carbine','ammo','Bring a supply box for the squad alongside the field optic.'],
  rifleman:['pioneer','Pioneer','carbine','sandbag','Carry a folding barrier kit to set up cover.'],
  medic:['evac','Evacuation medic','pdw','optic','Observe from a distance and retain the medical kit.'],
  engineer:['technician','Field technician','smr','ammo','Deliver supplies alongside repairs and construction.'],
  support:['builder','Depot builder','carbine','sandbag','Build temporary cover and leave supply boxes.'],
  marksman:['observer','Observer','dmr','optic','Carry a field optic for long-range observations.'],
  scout:['courier','Courier','smr','ammo','Bring supplies to separated teammates and retain the optic.'],
  crewman:['pilot','Pilot','pdw','optic','Survey landing areas with the field optic and retain the repair tool.']
};

const kits=new Map<ClassId,readonly Kit[]>();
for(const cls of CLASS_IDS){
  const slots=CLASSES[cls].slots;
  const dressings=cls==='medic'?MEDICAL.medicBandages:MEDICAL.bandages;
  const [id,title,primary,secondary,description]=field[cls];
  kits.set(cls,[
    {id:'standard',title:'Recommended',description:CLASSES[cls].role,slots,dressings,smoke:2},
    {id:'aid',title:'First responder',description:'Trade one smoke pouch for two extra dressings to share.',slots,dressings:dressings+2,smoke:1},
    {id,title,description,slots:[primary,secondary,...slots.slice(2)],dressings,smoke:2}
  ]);
}
export const classKits=(cls:ClassId)=>kits.get(cls)!;

// Keep one validated string per class, including in outfit presets and backups.
// The three original kit keys remain the canonical form with no overrides.
function customize(base:Kit, primary:string, secondary:string, hunt:string):Kit|undefined {
  if(arsenalItem(primary)?.slot!=='primary')return;
  if(secondary!==base.slots[1] && (base.slots[1]!=='pistol'||arsenalItem(secondary)?.slot!=='secondary'))return;
  if(hunt && arsenalItem(hunt)?.slot!=='hunt')return;
  const changed=primary!==base.slots[0]||secondary!==base.slots[1];
  if(!changed&&!hunt)return base;
  return {...base, baseId:base.id, id:[base.id,primary,secondary,hunt].join('.'),
    title:changed?'Custom · '+(base.id==='standard'?'Field':base.title):base.title,
    slots:[primary,secondary,...base.slots.slice(2)],hunt:hunt||undefined};
}
export function kitFor(cls:ClassId,id:unknown):Kit {
  const options=classKits(cls);
  if(typeof id!=='string'||id.length>96)return options[0];
  const parts=id.split('.');
  const base=options.find(k=>k.id===parts[0]);
  if(!base)return options[0];
  if(parts.length===1)return base;
  if(parts.length!==4)return options[0];
  return customize(base,parts[1],parts[2],parts[3])??options[0];
}

export function setKitItem(cls:ClassId, kit:Kit, slot:ArsenalSlot, id:string):Kit|undefined {
  const base=kitFor(cls,kit.baseId??kit.id);
  return customize(base,slot==='primary'?id:kit.slots[0],slot==='secondary'?id:kit.slots[1],
    slot==='hunt'?id:kit.hunt??'');
}
export function kitSlots(kit:Kit,hunting=false):string[] {
  return hunting&&kit.hunt?[kit.hunt,...kit.slots.slice(1)]:kit.slots;
}

/** Selecting a stock kit resets field choices but keeps the independent hunt slot. */
export function stockKit(cls:ClassId, id:string, active:Kit) {
  const base=classKits(cls).find(k=>k.id===id)??classKits(cls)[0];
  return active.hunt?setKitItem(cls,base,'hunt',active.hunt)!:base;
}
type Store=Pick<Storage,'getItem'|'setItem'>;
const key=(cls:ClassId)=>'frontline.kit.v1.'+cls;
export function savedKit(cls:ClassId,store?:Store):Kit{
  try{return kitFor(cls,JSON.parse((store??localStorage).getItem(key(cls))??'null'));}
  catch{return kitFor(cls,null);}
}
export function saveKit(cls:ClassId,id:string,store?:Store):boolean{
  if(!CLASS_IDS.includes(cls)||kitFor(cls,id).id!==id)return false;
  try{
    (store??localStorage).setItem(key(cls),JSON.stringify(id));
    return savedKit(cls,store).id===id;
  }catch{return false;}
}
