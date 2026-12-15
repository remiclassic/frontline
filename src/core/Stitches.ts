import type { ClassId } from '../config';
import type { Hunter } from './Hunts';
import type { ArtisanOutfit } from './ArtisanLook';
import { designs } from './StitchDesigns';
import { dyeById, dyes, hasDye } from './StitchDyes';
export { stitchMarks } from './StitchDesigns';

export interface Stitch {
  id:string; name:string; tier:number; slot?:number;
  route:'Earn'|'Mastery'|'Craft'|'Laurels'|'Rumour';
  source:string; goal:string; cost:Record<string,number>; notes:string; description:string;
  colors:number[]; parts:string[]; style:string[];
}
export const stitches=designs;
const byId=new Map(stitches.map(s=>[s.id,s]));
export const stitchById=(id:string)=>byId.get(id);
export const stitchGroups=['Head','Shoulders','Plate','Cloak'] as const;
const channels=[
  ['helmet'],['shoulders'],['uniform','gloves','leggings','boots'],['cape','scarf'],
] as const;
export type StitchFit = [string|null,string|null,string|null,string|null];
/** Main fabric, trim and small accents. Null preserves the artist's colour. */
export type PieceDye=[string|null,string|null,string|null];
export type DyeBook=Record<string,PieceDye>;
export const dyeKey=(id:string,slot:number)=>id+'.'+slot;
export const originalDye=():PieceDye=>[null,null,null];
export const emptyFit=():StitchFit=>[null,null,null,null];
export interface StitchWardrobe {
  owned:string[];
  fits:Partial<Record<ClassId,StitchFit>>;
  clues:string[];
  evidence:string[];
  pin?:string;
  dyes?:string[];
  tints?:Partial<Record<ClassId,DyeBook>>;
}
export function stitchesOf(h:Pick<Hunter,'stitches'>):StitchWardrobe {
  return h.stitches??{owned:[],fits:{},clues:[],evidence:[]};
}

export function supportsGroup(id:string,i:number) {
  const s=byId.get(id);
  return !!s&&Number.isInteger(i)&&i>=0&&i<4&&(s.slot===undefined||s.slot===i);
}
export const stitchSetCount=(owned:readonly string[])=>owned.filter(id=>!id.startsWith('S')).length;
export function canWearDyes(w:StitchWardrobe,colours:PieceDye){
  return Array.isArray(colours)&&colours.length===3&&Array.from(colours).every(id=>id===null||
    typeof id==='string'&&!!dyeById(id)&&hasDye(w,id));
}
function validDyeData(w:StitchWardrobe,classes:readonly string[]){
  if(w.dyes!==undefined){
    if(!Array.isArray(w.dyes)||w.dyes.length>dyes.length||new Set(w.dyes).size!==w.dyes.length)return false;
    if(!Array.from(w.dyes).every(id=>typeof id==='string'&&!!dyeById(id)&&dyeById(id)!.route!=='Starter'))return false;
  }
  if(w.tints===undefined)return true;
  return !!w.tints&&typeof w.tints==='object'&&!Array.isArray(w.tints)&&
    Object.entries(w.tints).every(([cls,book])=>classes.includes(cls)&&!!book&&typeof book==='object'&&!Array.isArray(book)&&
      Object.entries(book).every(([key,channels])=>{
        const [id,raw]=key.split('.'),slot=Number(raw);
        return key===dyeKey(id,slot)&&supportsGroup(id,slot)&&w.owned.includes(id)&&canWearDyes(w,channels);
      }));
}
/** Include the collector reward in the same save as the thirtieth complete set. */
export function grantStitch(h:Hunter,id:string):Hunter {
  const w=stitchesOf(h);
  if(!byId.has(id)||id==='40'||w.owned.includes(id))return h;
  const owned=[...w.owned,id];
  if(stitchSetCount(owned)>=30&&!owned.includes('40'))owned.push('40');
  const next={...w,owned};
  if(next.pin&&owned.includes(next.pin))delete next.pin;
  return {...h,stitches:next};
}
export function validStitches(w:StitchWardrobe,classes:readonly string[]) {
  const ids=(v:string[],onlyRumours=false)=>Array.isArray(v)&&v.length<=stitches.length&&
    v.every(id=>byId.has(id)&&(!onlyRumours||byId.get(id)?.route==='Rumour'))&&new Set(v).size===v.length;
  return !!w&&ids(w.owned)&&ids(w.clues,true)&&ids(w.evidence,true)&&validDyeData(w,classes)&&
    w.owned.every(id=>byId.get(id)?.route!=='Rumour'||w.clues.includes(id)&&w.evidence.includes(id))&&
    // Only the two Laurel purchases can be lost after a Career reset.
    (!w.owned.includes('40')||stitchSetCount(w.owned.filter(id=>byId.get(id)?.route!=='Laurels'))>=29)&&
    (w.pin===undefined||byId.has(w.pin))&&!!w.fits&&typeof w.fits==='object'&&!Array.isArray(w.fits)&&
    Object.entries(w.fits).every(([cls,fit])=>classes.includes(cls)&&Array.isArray(fit)&&fit.length===4&&
      Array.from(fit).every((id,i)=>id===null||supportsGroup(id,i)&&w.owned.includes(id)));
}

// Encode progress in the style key so caches invalidate only the collector's
// garment. Ten hex digits remember which of the forty stitches to close.
const prefix='stitch-';
export function stitchId(id:string,count=40) {return prefix+id+(id==='40'?'-'+count:'');}
// The compact suffix also fits the 64-character saved race appearance format.
export function dyeStyle(base:string,colours?:PieceDye) {
  return colours?.some(Boolean)?base+'_'+colours.join('_'):base;
}
const coloured=new Map<string,Stitch>();
export function dyePalette(s:Stitch,channels:PieceDye){
  const [main,edge,accent]=channels.map(id=>id?dyeById(id)?.color:undefined);
  const [cloth,shade,trim,gem]=s.colors;
  // Follow the new cloth hue through its folds without tinting the metalwork.
  const dark=main===undefined?shade:
    (Math.round((main>>16)*.46)<<16)|(Math.round(((main>>8)&255)*.51)<<8)|Math.round((main&255)*.57);
  return [main??cloth,dark,edge??trim,accent??gem];
}
export function stitchStyle(style?:string) {
  if(typeof style!=='string'||!style.startsWith(prefix))return;
  const [value,...suffix]=style.slice(prefix.length).split('_');
  const design=byId.get(value.startsWith('40-')?'40':value);
  if(!design||suffix.length!==3)return design;
  const key=design.id+'_'+suffix.join('_'),cached=coloured.get(key);
  if(cached)return cached;
  if(suffix.some(x=>x&&!dyeById(x)))return design;
  const colors=dyePalette(design,suffix.map(x=>x||null) as PieceDye);
  if(coloured.size>=256)coloured.delete(coloured.keys().next().value!);
  const tinted={...design,colors};
  coloured.set(key,tinted);
  return tinted;
}
export function stitchCount(style?:string) {
  return style?.startsWith('stitch-40-')?Math.min(40,Math.max(0,Number(style.split('_')[0].split('-')[2])||0)):40;
}
export function stitchFilled(style:string,index:number) {
  const mask=style.split('_')[0].split('-')[3];
  return mask?!!(parseInt(mask[Math.floor((index-1)/4)],16)&(1<<((index-1)%4))):index<=stitchCount(style);
}
function collectorId(owned:readonly string[]) {
  const mask=new Array<number>(10).fill(0);
  for(const id of owned)if(!id.startsWith('S')){
    const bit=Number(id)-1;
    mask[bit>>2]|=1<<(bit%4);
  }
  return stitchId('40',stitchSetCount(owned))+'-'+mask.map(n=>n.toString(16)).join('');
}

export function tryStitch(s:Stitch,fit:StitchFit,slot=s.slot):StitchFit {
  const next:StitchFit=[...fit];
  for(let i=0;i<4;i++)if((slot===undefined||i===slot)&&supportsGroup(s.id,i))next[i]=s.id;
  return next;
}
export function stitchLook(base:ArtisanOutfit,fit:StitchFit,owned:readonly string[],book?:DyeBook):ArtisanOutfit {
  if(!fit.some(Boolean))return base;
  const look={...base};
  fit.forEach((id,i)=>{
    if(!id||!supportsGroup(id,i))return;
    const key=id==='40'&&owned.includes(id)?collectorId(owned):stitchId(id);
    const style=dyeStyle(key,book?.[dyeKey(id,i)]);
    for(const slot of channels[i])look[slot]=style;
  });
  return look;
}
