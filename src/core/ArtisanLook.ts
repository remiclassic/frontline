import type { Cosmetic, Look } from './Career';
import type { Paint } from './Lacquer';
import { regaliaCosmetic } from './Regalia';
import { benchPatterns } from './Recipes';
import { stitchStyle } from './Stitches';

// Cloth, shadow, trim, enamel. The first three dyes also feed the animated
// fox mantle and both detail levels of the other woodland characters.
export const armorDyes = {
  thornback: [0x648442,0x472f25,0xffd987,0xa05d39],
  frostfang: [0x83d7ef,0x273659,0xe7f7ff,0x369ce9],
  stonemaw: [0x706575,0x383346,0xffbc44,0x99542a],
  tidebreaker: [0x128387,0x10304f,0xfbdfb4,0x4cd5df],
  emberdrake: [0xb82526,0x241c29,0xff863b,0xf44419],
  stormwing: [0x665192,0x272e51,0xffdb75,0xc8e5ff],
} as const;
export type ArmorTheme=keyof typeof armorDyes;
export const coachPaint = {
  panels:[0x54495b,0x3b3948,0x877972],
  tracks:[0xc2e6ef,0x6587b3,0x9fb5d3],
  rack:[0x57764a,0x444c36,0x6d8752],
  ambulance:[0xeee4cf,0xb8bdac,0xfaf8eb],
  aviation:[0x58438d,0x292f54,0x6c6795],
  maritime:[0x177784,0x10304f,0x70bbb9],
  banner:[0x822934,0x571f30,0xa63b26],
  recovery:[0xdc9229,0x8e471e,0xffbc41],
} as const;
export type CoachFinish=keyof typeof coachPaint;
export type ArtisanOutfit=Look & {leggings?:string};
/** Runtime surface colours stay separate from the string-only clothing slots. */
export type PaintedLook=ArtisanOutfit & {paints?:Record<string,Paint>};

const pieces:Record<string,[slot:string,label:string,colors:number[]]>={
  hood:['head','Woodcutter’s Hood',[0x345c42,0x203529,0xeab766]],
  goggles:['head','Copper Goggles',[0xac6134,0x493039,0x66dadf]],
  vest:['chest','Leather Vest',[0x956134,0x4b3127,0xdeaa53]],
  cuirass:['chest','Amber Cuirass',[0x693c29,0x3b3543,0xffb535]],
  pads:['shoulders','Bark Pads',[0x815130,0x543524,0x9bb05a]],
  pauldrons:['shoulders','Tusk Pauldrons',[0xfae7b7,0x8a4d30,0xc88a43]],
  gloves:['hands','Flax Gloves',[0xe3c799,0xa56f42]],
  gauntlets:['hands','Ember Gauntlets',[0xcc3d1a,0x39202b]],
  trousers:['legs','Trail Trousers',[0x506a46,0x7e964a]],
  greaves:['legs','Stone Greaves',[0x3f4351,0x867982]],
  boots:['feet','Ranger Boots',[0x67382b,0xb97437]],
  crampons:['feet','Ice Crampons',[0x243b52,0x91d7f5]],
  cape:['back','Stormwing Cape',[...armorDyes.stormwing]],
  scarf:['accessories','Wool Scarf',[0xd5eaf1,0x548bad]],
  charm:['accessories','Pearl Charm',[0xfbedd8,0x62e4e5]],
};
for(const {id,slot,name,colors} of benchPatterns)pieces[id]=[slot,name,colors];
export function pieceDyes(id:string):readonly number[] {
  return pieces[id]?.[2]??[0x956639,0x503727,0xd4a661];
}
const slots:Record<string,keyof ArtisanOutfit>={
  head:'helmet',chest:'uniform',shoulders:'shoulders',hands:'gloves',
  legs:'leggings',feet:'boots',back:'cape',accessories:'scarf',
};
const prefix='made-';
// Transient dyes for the Hollow Night skins, kept outside the craftable set list.
const dawnwoken:Partial<Record<keyof ArtisanOutfit,number[]>>={
  helmet:[0x24343e,0x111827,0xe3dab8], shoulders:[0x284654,0x142131,0xd8d4bb],
  scarf:[0x22636a,0x8efadd], cape:[0x123f50,0x111827,0x75dfc9],
  uniform:[0x254453,0x16212f,0xd8d4bb], leggings:[0x172837,0x30535d],
  boots:[0x142131,0x507780], gloves:[0x28404b,0x172837,0x80ffde],
};
const graveking:Partial<Record<keyof ArtisanOutfit,number[]>>={
  helmet:[0x191724,0x100d18,0xe4ad57], shoulders:[0x312d42,0x191724,0xe4ad57],
  scarf:[0x9e2035,0xe4ad57], cape:[0x9e2035,0x241526,0xff561b],
  uniform:[0x302939,0x191724,0xe4ad57], leggings:[0x191724,0x74182e],
  boots:[0x191724,0xe4ad57], gloves:[0x312632,0x191724,0xff561b,0xe4ad57],
};
export function craftTheme(style?:string):ArmorTheme|undefined {
  const key=style?.startsWith(prefix) ? style.slice(prefix.length) : '';
  if(Object.hasOwn(armorDyes,key))return key as ArmorTheme;
}
export function coachFinish(style?:string):CoachFinish|undefined {
  const key=style?.startsWith(prefix) ? style.slice(prefix.length) : '';
  if(Object.hasOwn(coachPaint,key))return key as CoachFinish;
}

/** Resolve transient armour styles. Career cosmetics and unlocks remain untouched. */
export function artisanCosmetic(slot:keyof ArtisanOutfit,id:string):Cosmetic|undefined {
  const design=stitchStyle(id);
  if(design){
    const group=slot==='helmet'?0:slot==='shoulders'?1:slot==='uniform'||slot==='gloves'||slot==='leggings'||slot==='boots'?2:
      slot==='cape'||slot==='scarf'?3:-1;
    if(group<0||!design.style[group])return;
    const [cloth,shadow,trim,gem]=design.colors;
    const colors=slot==='scarf'?[design.id==='21'?gem:design.id==='07'?0xb14c33:shadow,trim,gem]:
      slot==='leggings'||slot==='gloves'||slot==='boots'?[shadow,cloth,trim,gem]:[...design.colors];
    return {id,name:design.parts[group]||design.name,colors};
  }
  if(id==='dawnwoken'&&dawnwoken[slot])return {id,name:'Dawnwoken',colors:dawnwoken[slot]};
  if(id==='graveking'&&graveking[slot])return {id,name:'Grave Sovereign',colors:graveking[slot]};
  if(typeof id!=='string'||!id.startsWith(prefix))return regaliaCosmetic(slot,id);
  if(slot==='vehicle'){
    const paint=coachFinish(id);
    if(paint)return {id,name:paint,colors:[...coachPaint[paint]]};
    return;
  }
  const theme=craftTheme(id);
  if(theme){
    const [cloth,shadow,trim,gem]=armorDyes[theme];
    const colors=slot==='scarf' ? [shadow,trim] : slot==='shoulders' ? [gem,shadow,trim]
      :slot==='boots'||slot==='leggings' ? [shadow,cloth] : [cloth,shadow,trim,gem];
    return {id,name:theme.charAt(0).toUpperCase()+theme.slice(1)+' Armor',colors};
  }
  const key=id.slice(prefix.length);
  if(!Object.hasOwn(pieces,key))return;
  const [category,name,colors]=pieces[key];
  if(slots[category]===slot || (slot==='badge'&&key==='charm'))return {id,name,colors};
}

/** Each individual item takes priority over the corresponding set piece.
 * The transient leggings field never enters the career wardrobe or its saves. */
export function artisanLook(look:Look,armor:string|null,gear:Record<string,string>,vehicle:string|null=null):ArtisanOutfit {
  if(!armor&&!vehicle&&!Object.keys(gear).length)return look;
  const styled:ArtisanOutfit={...look};
  if(armor&&Object.hasOwn(armorDyes,armor)){
    for(const slot of Object.values(slots))styled[slot]=prefix+armor;
  }
  for(const [slot,id] of Object.entries(gear)){
    if(id==='pack'&&slot==='back')styled.pack='ruck';
    else if(id==='charm'&&slot==='accessories')styled.badge=prefix+id;
    else if(Object.hasOwn(pieces,id)&&pieces[id][0]===slot)styled[slots[slot]]=prefix+id;
  }
  if(vehicle&&Object.hasOwn(coachPaint,vehicle))styled.vehicle=prefix+vehicle;
  return styled;
}
