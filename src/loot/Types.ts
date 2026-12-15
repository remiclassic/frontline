import type { Family } from '../core/Arsenal';
import type { Stat } from './Catalog';

export const WEAPON_SLOTS = ['primary','secondary','melee'] as const;
export const ARMOR_SLOTS = ['head','chest','gloves','legs','boots','pack','belt','mask','tech1','tech2'] as const;
export const SKILL_SLOTS = ['skill1','skill2'] as const;
export const VEHICLE_SLOTS = ['vehicleEngine','vehicleArmor','vehicleSystem'] as const;
export const MECH_SLOTS = ['mechEngine','mechArmor','mechSystem'] as const;
export const SLOTS = [...WEAPON_SLOTS,...ARMOR_SLOTS,...SKILL_SLOTS,...VEHICLE_SLOTS,...MECH_SLOTS] as const;
export type WeaponSlot = typeof WEAPON_SLOTS[number];
export const isWeaponSlot=(slot:string):slot is WeaponSlot=>WEAPON_SLOTS.some(key=>key===slot);
export type Slot = typeof SLOTS[number];
export const KINDS = ['weapon','armor','skill','mod','vehicle','mech'] as const;
export type Kind = typeof KINDS[number];
export type Affix = {stat:Stat; value:number};
export interface Item {
  id:string; seed:number; name:string; description:string; kind:Kind; slot:Slot|'mod'; baseId:string;
  maker:string; rarity:number; level:number; score:number; source:string; value:number;
  affixes:Affix[]; upgrade:number; set?:string; named?:string; talent?:string;
  favorite?:boolean; locked?:boolean; junk?:boolean; fresh?:boolean; stash?:boolean;
  calibrated?:number;
}
export interface RollOptions {
  seed:number; id:string; level:number; source:string;
  rarity?:number; minRarity?:number; kind?:Kind; slot?:Slot; family?:Family; baseId?:string; set?:string; named?:string;
  risk?:number;
}
export type Equipment = Partial<Record<Slot,string>>;
export interface Loadout {
  equipped:Equipment; mods:Record<string,string[]>; specs:Record<string,number>;
}
export const PARTS = {scale:'Scales',claw:'Claws',horn:'Horns',bone:'Bones',venom:'Venom',crystal:'Storm crystals'} as const;
export const MATERIALS = {scrap:'Salvage', tech:'Research', hide:'Beast hide', core:'Ancient core', alloy:'Star alloy',...PARTS} as const;
export type Material = keyof typeof MATERIALS;
const counted:Partial<Record<Material,[string,string]>>={
  scale:['Scale','Scales'],claw:['Claw','Claws'],horn:['Horn','Horns'],bone:['Bone','Bones'],
  crystal:['Storm crystal','Storm crystals'],core:['Ancient core','Ancient cores']
};
export const countedMaterial=(key:Material,n:number)=>counted[key]?.[n===1?0:1]??MATERIALS[key];
export type Supply = 'ammo'|'medical'|'repair';
export interface Profile extends Loadout {
  version:1; revision:number; owner:string; next:number;
  expeditions?:import('./ExpeditionRanks').ExpeditionTable;
  frostfall?:import('../core/FrostfallSave').FrostState;
  xp:number; credits:number; materials:Record<Material,number>; supplies:Record<Supply,number>;
  items:Item[]; pending:Item[]; loadouts:Record<string,Loadout>; library:Partial<Record<Stat,number>>;
  fleet:Record<string,Equipment>;
  garage?:import('./Fleet').Garage;
  blueprints:string[]; collection:string[]; rep:Record<string,number>; hunts:Record<string,number>;
  receipts:Record<string,number>; pity:number; bosses:number;
  weekly:{week:number; missions:number; support:number; bosses:number};
  history:string[]; autoCollect:boolean; target:string; display:string;
}
export type Cost = Partial<Record<Material|'credits',number>>;
export interface Offer {
  id:string; name:string; description:string; cost:Cost; locked?:string; item?:Item; supply?:Supply;
}
export type Action =
  | {type:'equip'; id:string; slot?:Slot}
  | {type:'assign'|'unassign'; id:string}
  | {type:'refit';id:string;part:string}
  | {type:'unequip'; slot:Slot}
  | {type:'install'; id:string; weapon:string}
  | {type:'remove'|'upgrade'|'sell'|'salvage'|'stash'|'favorite'|'lock'|'junk'|'seen'; id:string}
  | {type:'extract'; id:string; index:number}
  | {type:'optimize'; id:string; index:number}
  | {type:'calibrate'; id:string; index:number; stat:Stat}
  | {type:'save'|'load'|'delete'; name:string}
  | {type:'bulkSell'|'bulkSalvage'|'reset'|'autoCollect'|'claim'}
  | {type:'buy'|'craft'|'spec'|'target'|'display'; id:string}
  | {type:'use'; supply:Supply};
