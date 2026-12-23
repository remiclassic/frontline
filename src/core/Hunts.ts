import { progressStore } from './CaptainStorage';
import type { Cosmetic, Look } from './Career';
import { CLASS_IDS, type ClassId } from '../config';
import { emptyFit, stitchLook, stitchStyle, tryStitch, validStitches, type StitchWardrobe } from './Stitches';
import { artisanLook, type PaintedLook } from './ArtisanLook';
import { paintsOf, validLacquer, type Lacquer } from './Lacquer';
import { dress, type Outfit } from './Regalia';
import { isWakeScarf } from './Quay';
import { validWorks, type Works } from './Economy';
import { gearSlots, materials as supplies, recipes } from './Recipes';
import { validFrontier, type FrontierRecord } from './FrontierLedger';

export const BEAST_IDS = ['thornback','frostfang','stonemaw'] as const;
export type BeastId = typeof BEAST_IDS[number];
export const BEASTS = {
  thornback: {
    name:'Thornback', kind:'Ironwood boar', map:'valley', habitat:'Woodland', tier:'II', minutes:12, mastery:0, award:100,
    parts:['Ironbark crown','Left plate','Right plate'],
    materials:['Thornhide','Tusks','Ironwood'], set:'Briar guard', colors:[0x668442,0x452c28,0xffbf5c],
    ground:'Big Valley',
    story:'Follow the fallen pines. Drop pack leaders to scatter their packs and shoot cave mouths to stop reinforcements.',
    steps:['Stand on the blue ring by a crystal boulder.','When the orange lane appears, dodge sideways.','Fire at the plates while Thornback is stunned.'],
    note:'Old stories say a thorn grows for every winter the boar survives. Moss takes root between the plates, hiding the herd while it rests.',
    hint:'Gold hide blocks shots. Stand between Thornback and a blue crystal boulder. Step out of the orange lane, then fire when he crashes.',
    trophy:'Twin tusks',
  },
  frostfang: {
    name:'Frostfang', kind:'Glacier wolf', map:'frost', habitat:'Northern mountains', tier:'III', minutes:10, mastery:100, award:150,
    parts:['Ice crest','Left mantle','Right mantle'],
    materials:['Winter hide','Fangs','Frost crystals'], set:'Rime walker', colors:[0x75d8ed,0x243a64,0xe8feff],
    ground:'Ember Pass',
    story:'The last caravan found all three braziers frozen solid. Relight them to scatter the wolves and shelter your squad from frost breath.',
    steps:['Shoot the ice to light a brazier.','Stand in the gold ring until Frostfang aims a leap.','Dodge out, then fire at the marked plate.'],
    note:'The rangers used to keep a fire burning on every ridge. A single leap into the flames melts the ice around Frostfang’s neck.',
    hint:'Draw a leap into a lit ring and dodge clear. The heat stuns Frostfang and leaves its plates exposed.',
    trophy:'Glacial fang',
  },
  stonemaw: {
    name:'Stonemaw', kind:'Living mountain', map:'alpine', habitat:'Mountain caves', tier:'IV', minutes:8, mastery:250, award:200,
    parts:['Basalt crown','Left crag','Right crag'],
    materials:['Living stone','Iron crystals'], set:'Amber warden', colors:[0xe59932,0x393842,0xffe399],
    ground:'The Shatterpeaks',
    story:'Each footfall wakes a brood of rocklings. Stonemaw draws strength from three amber pillars. Break them to weaken its armor.',
    steps:['Shatter a pillar near Stonemaw to stun it.','Back away from slams. Jump the ripple as it reaches you.','Fire at the marked plate during the stun.'],
    note:'The miners hear a hum in the amber before the ground shakes. A pillar that shatters near Stonemaw can knock the giant to its knees.',
    hint:'Dodge outside the slam circle. As the quake ring reaches your feet, jump to stagger Stonemaw and expose its plates.',
    trophy:'Heart of the mountain',
  },
} as const;
const materials = BEAST_IDS.flatMap(id => [...BEASTS[id].materials]);
export const HUNTER_KEY = 'frontline.hunter.v1';
type Survey = {
  attempts:number; wins:number; best:number; broken:number; crafted:boolean;
};
import {validBook,type FieldBook} from '../living/FieldBook';
export type Hunter = {
  fieldBook?:FieldBook;
  lacquer?:Lacquer;
  /** Wardrobe ownership and ingredient payments share this checked write. */
  stitches?:StitchWardrobe;
  /** Lifetime furniture outputs. A recipe debit and its product share a checked write. */
  furnishings?:Record<string,number>;
  version:1; xp:number; inventory:Record<string,number>; equipped:BeastId|null;
  tonic?:boolean;
  /** Optional on existing saves. The lodge and workshop share one inventory and save write. */
  works?:Works;
  frontier?:FrontierRecord;
  records:Record<BeastId,Survey>;
};
type Store = Pick<Storage,'getItem'|'setItem'>;
export function newHunter():Hunter {
  return {
    version:1, xp:0, equipped:null,
    inventory:Object.fromEntries(materials.map(name=>[name,0])),
    records:Object.fromEntries(BEAST_IDS.map(id=>[id,{attempts:0,wins:0,best:0,broken:0,crafted:false}])) as Hunter['records'],
  };
}
const count = (n:number)=>Number.isSafeInteger(n)&&n>=0;
export function validHunter(h:Hunter) {
  return h?.version===1 && (h.fieldBook===undefined||validBook(h.fieldBook)) && count(h.xp) && (h.tonic===undefined||typeof h.tonic==='boolean') &&
    (h.stitches===undefined||validStitches(h.stitches,CLASS_IDS)) && validLacquer(h) &&
    materials.every(name=>count(h.inventory?.[name])) && !Array.isArray(h.inventory) &&
    Object.entries(h.inventory).every(([k,n])=>Object.hasOwn(supplies,k)&&count(n)) &&
    (h.works===undefined||validWorks(h.works)&&!(h.works.armor&&h.equipped)) &&
    (h.frontier===undefined||validFrontier(h.frontier)) &&
    BEAST_IDS.every(id=>{
      const r=h.records?.[id];
      return r && count(r.attempts) && count(r.wins) && r.wins<=r.attempts &&
        count(r.broken) && r.broken<=7 && count(r.best) && !!r.best===!!r.wins &&
        typeof r.crafted==='boolean' && (!r.crafted||r.wins>0);
    }) && (h.equipped===null || BEAST_IDS.includes(h.equipped)&&h.records[h.equipped].crafted);
}
function readHunter(store:Store) {
  const raw=store.getItem(HUNTER_KEY);
  if(raw===null)return newHunter();
  const h=JSON.parse(raw);
  if(!validHunter(h))throw Error('Invalid hunter record');
  return h as Hunter;
}
export function loadHunter(store?:Store) {
  try{return readHunter(store??progressStore());}catch{return newHunter();}
}
/** Never overwrite a damaged record, another tab's harvest or a newer outfit. */
export function saveHunter(next:Hunter,previous:Hunter,store?:Store) {
  try {
    const s=store??progressStore();
    if(!validHunter(next)||JSON.stringify(readHunter(s))!==JSON.stringify(previous))return false;
    const raw=JSON.stringify(next);
    s.setItem(HUNTER_KEY,raw);
    return s.getItem(HUNTER_KEY)===raw;
  }catch{return false;}
}

export const masteryRanks = [
  [0,'Tracker'],[100,'Ranger'],[250,'Warden'],[450,'Huntsmaster'],
] as const;
export function mastery(xp:number) {
  const i=masteryRanks.filter(([min])=>xp>=min).length-1;
  const [min,name]=masteryRanks[i];
  return {name,min,next:masteryRanks[i+1]?.[0]??null};
}
export const available = (h:Hunter,id:BeastId)=>h.xp>=BEASTS[id].mastery;
export function research(r:Survey) {
  return (r.attempts?20:0)+(r.wins?35:0)+[1,2,4].filter(bit=>r.broken&bit).length*15;
}
/** A failed expedition keeps observations. Only a returned harvest earns goods and mastery. */
export function concludeHunt(h:Hunter,id:BeastId,won:boolean,seconds:number,armor:readonly number[]) {
  const b=BEASTS[id], prior=h.records[id], elapsed=Math.max(1,Math.ceil(seconds));
  const record={...prior,attempts:prior.attempts+1};
  let breaks=0;
  for(let i=0;i<3;i++)if(armor[i]<=0){record.broken|=1<<i;breaks++;}
  const loot:Record<string,number>={};
  const xp=won?b.award+breaks*15:0;
  const inventory={...h.inventory};
  if(won){
    record.wins++;
    record.best=Math.min(prior.best||elapsed,elapsed);
    b.materials.forEach((mat,i)=>{
      // Crown yields a rare part. Shoulder plates supply hides, wood or stone.
      const bonus=i===1?Number(armor[0]<=0):i===0?Number(armor[1]<=0)+Number(b.materials.length===2&&armor[2]<=0):Number(armor[2]<=0);
      loot[mat]=(i===0?2:1)+bonus;
      inventory[mat]+=loot[mat];
    });
  }
  const next:Hunter={...h,xp:h.xp+xp,records:{...h.records,[id]:record},inventory};
  return {next,loot,xp,elapsed,breaks,id,won};
}
export type HuntReport = ReturnType<typeof concludeHunt> & {
  saved:boolean; campaign?:string;
  valley?:{boars:number;leaders:number;caves:number;stuns:number;allyHits:number};
  mountain?:{sites:number;foes:number;openings:number;allyHits:number};
};
export const recipe = (id:BeastId)=>BEASTS[id].materials.map((name,i)=>({name,cost:i===0?2:1}));
export function forge(h:Hunter,id:BeastId,cls?:ClassId):Hunter|null {
  const r=h.records[id],cost=recipe(id);
  if(r.crafted||!r.wins||cost.some(c=>h.inventory[c.name]<c.cost))return null;
  const inventory={...h.inventory};
  for(const c of cost)inventory[c.name]-=c.cost;
  return {...wearBase(h,id,cls),inventory,records:{...h.records,[id]:{...r,crafted:true}}};
}
function wearBase(h:Hunter,id:BeastId|null,cls?:ClassId):Hunter {
  if(!h.works)return {...h,equipped:id};
  const works={...h.works,armor:null}, outfit=cls&&works.outfits?.[cls];
  if(cls&&outfit?.armor)works.outfits={...works.outfits,[cls]:{...outfit,armor:null}};
  return {...h,equipped:id,works};
}
export function wear(h:Hunter,id:BeastId|null,cls?:ClassId):Hunter|null {
  if(id&&!h.records[id].crafted)return null;
  return wearBase(h,id,cls);
}
/** The infirmary trades one surplus material for a single packed dose.
 * Always leave enough for the first set from that creature. */
export function surplus(h:Hunter,id:BeastId) {
  return recipe(id).filter(({name,cost})=>h.inventory[name]>(h.records[id].crafted?0:cost));
}
export function brew(h:Hunter,id:BeastId,name:string):Hunter|null {
  if(h.tonic||!surplus(h,id).some(m=>m.name===name))return null;
  return {...h,tonic:true,inventory:{...h.inventory,[name]:h.inventory[name]-1}};
}
export function useTonic(store?:Store) {
  const h=loadHunter(store);
  return !!h.tonic&&saveHunter({...h,tonic:false},h,store);
}
/** Existing guild outfits remain beneath royal finery. An individual fitting
 * covers just the chosen slots, without changing career unlocks or another
 * character. Previewing a recipe never grants or equips the item. */
export function hunterLook(look:Look,h=loadHunter(),outfit?:Outfit,cls?:ClassId,previewId?:string):PaintedLook {
  const id='hunt-'+h.equipped,w=h.works;
  const preview=previewId?recipes.find(r=>r.id===previewId&&(r.kind==='gear'||r.kind==='armor')):undefined;
  const personal=cls?w?.outfits?.[cls]:undefined, worn=personal??w;
  const armor=preview?.kind==='armor'?preview.id:worn?.armor??null;
  const base=h.equipped&&!armor?{...look,cape:id,shoulders:id,gloves:id,scarf:id}:look;
  const gear=preview?.kind==='gear'?{...worn?.gear,[gearSlots[preview.id]]:preview.id}:worn?.gear??{};
  const dressed=personal||preview ? artisanLook(dress(base,outfit),armor,gear,w?.vehicle)
    : dress(w?artisanLook(base,w.armor,w.gear,w.vehicle):base,outfit);
  // Quay keepsakes can be worn over a set. Respect individually fitted
  // pieces, gallery and recipe previews. Full skins are applied afterwards.
  const scarf=isWakeScarf(look.scarf)&&(!gear.accessories||gear.accessories==='charm');
  const cape=(look.cape==='tidekeeper'||look.cape==='dawnfire')&&!gear.back;
  const resolved=cls&&!preview&&(scarf||cape)
    ? {...dressed,scarf:scarf?look.scarf:dressed.scarf,cape:cape?look.cape:dressed.cape} : dressed;
  const design=stitchStyle(previewId);
  const fit=cls?h.stitches?.fits[cls]:undefined;
  const tints=cls?h.stitches?.tints?.[cls]:undefined;
  const fitted=design?stitchLook(resolved,tryStitch(design,fit??emptyFit()),h.stitches?.owned??[],tints)
    :fit&&!preview?stitchLook(resolved,fit,h.stitches!.owned,tints):resolved;
  return h.lacquer&&Object.keys(h.lacquer.equipped).length?{...fitted,paints:paintsOf(h)}:fitted;
}
export function hunterCosmetic(slot:keyof Look,id:string):Cosmetic|undefined {
  if(typeof id!=='string'||!id.startsWith('hunt-'))return;
  const beast=id.slice(5) as BeastId;
  if(!BEAST_IDS.includes(beast))return;
  const b=BEASTS[beast], [cloth,shade,trim]=b.colors;
  const colors=slot==='cape'?[cloth,shade,trim]:slot==='shoulders'?[trim]:slot==='scarf'?[shade,trim]:slot==='gloves'?[cloth,shade]:null;
  if(colors)return {id,name:b.set,colors};
}
