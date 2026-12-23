import type { Look, Cosmetic } from './Career';
import type { ArtisanOutfit } from './ArtisanLook';

export const LAURELS = { matches:100, wins:50, dailies:25 } as const;
export const REGALIA = {
  wildwood: {
    name:'Wildwood Sovereign', price:450, tier:'Epic',
    dyes:[0x147052,0x123632,0xe4ad57,0x42ffd0],
    pieces:{crown:'Briar Crown', shoulders:'Oakleaf Guards', plate:'Heartwood Mail', cloak:'Fern Mantle'},
  },
  dawn: {
    name:'Dawn Regent', price:800, tier:'Legendary',
    dyes:[0xf3e5c3,0x721934,0xffc24e,0xf33732],
    pieces:{crown:'Sunrise Diadem', shoulders:'Gilded Wings', plate:'Sunfire Plate', cloak:'Ivory Mantle'},
  },
  eclipse: {
    name:'Eclipse Warden', price:1200, tier:'Mythic',
    dyes:[0x493589,0x17172e,0xcbd9fa,0xc378ff],
    pieces:{crown:'Moonfall Crown', shoulders:'Raven Plumes', plate:'Starfall Plate', cloak:'Twilight Veil'},
  },
} as const;
export type RegaliaId = keyof typeof REGALIA;
export const sets = Object.keys(REGALIA) as RegaliaId[];
const pieces = {
  crown:['helmet'], shoulders:['shoulders'], plate:['uniform','gloves','boots','leggings'], cloak:['cape','scarf'],
} as const;
export type Piece = keyof typeof pieces;
export const parts = Object.keys(pieces) as Piece[];
export type Outfit = Partial<Record<Piece, RegaliaId>>;
export type Wardrobe = { owned: RegaliaId[], equipped: Outfit };
export const emptyWardrobe = ():Wardrobe => ({owned:[],equipped:{}});
export function fullSet(id:RegaliaId):Outfit {
  return {crown:id,shoulders:id,plate:id,cloak:id};
}

// Use lifetime counters so existing players receive credit for earlier seasons.
// Owned sets are permanent, so each unique unlock accounts for one purchase.
export function earnings(t:Record<string,number>) {
  const count=(n:number)=>Number.isSafeInteger(n)&&n>0?n:0;
  return count(t.matches)*LAURELS.matches + count(t.wins)*LAURELS.wins + count(t.dailies)*LAURELS.dailies;
}
export function balance(t:Record<string,number>,wardrobe:Wardrobe) {
  return earnings(t)-wardrobe.owned.reduce((sum,id)=>sum+REGALIA[id].price,0);
}
export function restoreWardrobe(raw:Wardrobe|undefined,t:Record<string,number>):Wardrobe {
  const clean=emptyWardrobe();
  if(!Array.isArray(raw?.owned))return clean;
  for(const id of raw.owned) {
    if(sets.includes(id)&&!clean.owned.includes(id)&&balance(t,clean)>=REGALIA[id].price)clean.owned.push(id);
  }
  for(const piece of parts) {
    const id=raw.equipped?.[piece];
    if(id&&clean.owned.includes(id))clean.equipped[piece]=id;
  }
  return clean;
}

// A damaged local save can be repaired on load. An invalid import should
// leave the player's existing purchases entirely untouched.
export function validWardrobe(raw:Wardrobe,t:Record<string,number>) {
  if(!Array.isArray(raw?.owned)||raw.owned.length>sets.length||
    !raw.equipped||typeof raw.equipped!=='object'||Array.isArray(raw.equipped))return false;
  const clean=restoreWardrobe(raw,t);
  return clean.owned.length===raw.owned.length&&
    Object.keys(clean.equipped).length===Object.keys(raw.equipped).length;
}

// A reversible top layer. Removing one piece reveals the crafted, hunted
// or career garment underneath, even if that garment has since changed.
export function dress(look:ArtisanOutfit,outfit?:Outfit):ArtisanOutfit {
  if(!outfit)return look;
  const styled={...look};
  for(const part of parts){
    const id=outfit[part];
    if(id)for(const slot of pieces[part])styled[slot]='royal-'+id;
  }
  return styled;
}
export function regaliaId(style?:string) {
  if(typeof style!=='string'||!style.startsWith('royal-'))return;
  const id=style.slice(6) as RegaliaId;
  if(sets.includes(id))return id;
}
export function regaliaCosmetic(slot:keyof Look|'leggings',style:string):Cosmetic|undefined {
  const id=regaliaId(style);
  if(!id)return;
  const {name,dyes:[cloth,shadow,trim,gem]}=REGALIA[id];
  const colors=slot==='scarf'?[shadow,trim]:slot==='shoulders'?[trim,shadow,gem]:
    slot==='boots'||slot==='leggings'||slot==='gloves'?[shadow,cloth,trim]:[cloth,shadow,trim,gem];
  return {id:style,name,colors};
}
