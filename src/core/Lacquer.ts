import { arsenalItem } from './Arsenal';
import type { Hunter } from './Hunts';
import { dyeById } from './StitchDyes';
import { canWearDyes, originalDye, stitchById, stitchesOf, type DyeBook, type PieceDye } from './Stitches';
import type { StitchProgress } from './StitchWardrobe';

export type Paint={id:string;motif:string;colors:[number,number,number]};
export type Pattern=Paint & {
  name:string;tier:number;route:'Starter'|'Craft'|'Earn';goal:string;cost:Record<string,number>;
};
/** Patterns belong to the whole squad. Each item remembers its own colour
 * choices for every pattern, including those currently on the shelf. */
export type Lacquer={owned:string[];equipped:Record<string,string>;tints:Record<string,DyeBook>};

const milestones=new Map<string,string>();
function starter(id:string,name:string,motif:string,colors:Paint['colors']):Pattern {
  return {id,name,motif,colors,tier:1,route:'Starter',goal:'Available from the start.',cost:{}};
}
function craft(id:string,name:string,motif:string,colors:Paint['colors'],tier:number,cost:Pattern['cost'],goal:string):Pattern {
  return {id,name,motif,colors,tier,cost,goal,route:'Craft'};
}
function earn(id:string,name:string,motif:string,colors:Paint['colors'],token:string):Pattern {
  const s=stitchById(token)!;
  milestones.set(id,token);
  return {id,name,motif,colors,tier:s.tier,goal:s.source+' · '+s.goal,cost:{},route:'Earn'};
}

export const patterns:Pattern[]=[
  starter('briar','Briar Picnic','petal',[0x842a48,0xffb79d,0xffe47a]),
  starter('brook','Brook Otter','wave',[0x143b62,0x4fcece,0xffe7ba]),
  starter('dusk','Stars over Bramble Hill','star',[0x35234f,0xe7ad39,0xfff4ee]),
  starter('adder','Orchard Adder','scale',[0x295345,0x9cc757,0xffb052]),

  craft('clover','Clover Luck','vine',[0x1d724e,0xd2f67e,0xffe7ba],1,
    {'Medicinal herbs':2,Flax:1},'Gather herbs and flax in Sorrel’s Garden.'),
  craft('flint','Flint and Fireflies','diamond',[0x383344,0xdf7648,0xffed78],1,
    {Stone:3,Copper:2,Coal:1},'Gather at Copper Cut.'),
  craft('finch','Hedgerow Finch','wing',[0xac4836,0xe4bd77,0x482933],1,
    {Timber:4,Hardwood:2},'Visit Mill Grove.'),
  craft('hoarfrost','Rime on the Reeds','frost',[0x496b89,0xb6f7ff,0xffffff],1,
    {Salt:2,Seaweed:2},'Check the fish traps at East Bridge.'),
  craft('marigold','Marigold Morning','sun',[0xfea323,0x922a19,0xfff4be],2,
    {Wildflowers:4,Roots:3,Copper:3},'Gather at Sorrel’s Garden and Copper Cut.'),
  craft('hare','Hare in the Moon','moon',[0x3c2a67,0xb596fc,0xffedb9],2,
    {Mushrooms:4,Coal:3,Silver:1},'Pick mushrooms and find silver at Copper Cut.'),
  craft('gingham','Badger’s Breakfast','check',[0x991d2c,0xffdfc8,0x4f2334],2,
    {Berries:5,Cotton:5,Flax:4},'Gather in Sorrel’s Garden.'),
  craft('jay','Blue Jay Boast','feather',[0x1a5ea6,0x202133,0x94edff],2,
    {'Scrap metal':6,'Iron ore':3,Silver:1},'Visit Breaker’s Yard and Copper Cut.'),
  craft('stag','Stag of Copperwood','crown',[0x4a2923,0xf1a35d,0x95f0d9],3,
    {Ironwood:3,Copper:6,Gold:2},'Seek ironwood at Mill Grove and gold at Copper Cut.'),
  craft('honey','The Honey Thief','bee',[0x352b28,0xffbf24,0xfff6c2],3,
    {Wildflowers:7,'Enchanted plants':2,Gold:2},'Find enchanted plants in the garden and gold at Copper Cut.'),
  craft('willow','Weeping Willow','leaf',[0x386479,0x9bda8b,0xe1fff7],3,
    {Seaweed:7,Ironwood:3,Pearls:2},'Gather at Mill Grove and the East Bridge traps.'),
  craft('ferryman','Ferryman’s Oath','knot',[0x302940,0xc25f54,0xffe1a6],3,
    {'Vehicle parts':3,Gears:6,'Coral fragments':2},'Visit Breaker’s Yard and gather coral at East Bridge.'),
  craft('lotus','Ghost Lotus','petal',[0x311653,0xf45cc3,0x90fff9],4,
    {'Enchanted plants':5,Pearls:3,'Rare ocean crystals':2},'Find ocean crystals at East Bridge and enchanted plants in the garden.'),
  craft('whale','Whale of the North','wave',[0x073452,0x10eac7,0xffbaca],4,
    {'Rare ocean crystals':3,Silver:4,'Coral fragments':4},'Gather at East Bridge and mine silver at Copper Cut.'),
  craft('comet','The Fallen Comet','star',[0x181a39,0xff763c,0xe3f9ff],4,
    {'Rare crystals':3,Gold:4,'Vehicle parts':5},'Mine crystals at Copper Cut and salvage at Breaker’s Yard.'),
  craft('wyrm','Glass Wyrm','scale',[0x1b1231,0x8049ff,0xb1ff4e],5,
    {'Rare crystals':5,'Rare ocean crystals':5,'Enchanted plants':7,Ironwood:6},'Combine crystals from Copper Cut and East Bridge with finds from the garden and grove.'),

  earn('yarrow','Yarrow and Thyme','vine',[0xeee6bd,0x287761,0xbb2c42],'S03'),
  earn('kite','Rooftop Kite','diamond',[0x13394a,0xf55a45,0xffcc3e],'30'),
  earn('crane','Inkwing Crane','wing',[0xeee1c6,0x222534,0xc03426],'S06'),
  earn('holly','Winterberry','frost',[0x286552,0xf3faff,0xff4754],'S04'),
  earn('harvest','The Barley King','sun',[0x82331e,0xffda59,0x91da76],'31'),
  earn('moth','Moth at the Window','moon',[0x231936,0xbc71e7,0x5bffe1],'24'),
  earn('raven','The Raven Court','check',[0x161824,0x687bbb,0xffdf9a],'32'),
  earn('phoenix','Ashwing','feather',[0x531632,0xff552b,0xffe740],'33'),
  earn('lion','Dandelion Throne','crown',[0x2d205b,0xffcc28,0xfcf6d8],'S05'),
  earn('hive','Hive of Secrets','bee',[0x533d67,0xffac51,0x9addff],'22'),
  earn('folio','The Last Autumn','leaf',[0x7f1221,0xff913f,0xffefae],'36'),
  earn('fable','Three Beasts Bound','knot',[0x121d23,0x48ebc4,0xfed067],'39'),
];
const byId=new Map(patterns.map(p=>[p.id,p]));
export const patternById=(id:string):Pattern|undefined=>byId.get(id);

export function hasPattern(h:Hunter,id:string):boolean {
  const p=byId.get(id);
  return !!p&&(p.route==='Starter'||!!h.lacquer?.owned.includes(id));
}
function book(h:Hunter):Lacquer {
  return h.lacquer??{owned:[],equipped:{},tints:{}};
}
function grant(h:Hunter,ids:string[]):Hunter {
  if(!ids.length)return h;
  const l=book(h);
  return {...h,lacquer:{...l,owned:[...l.owned,...ids]}};
}

function milestone(h:Hunter,progress:StitchProgress,id:string,key:string):StitchProgress[string] {
  const p=progress[key];
  const need=Number.isSafeInteger(p?.need)&&p.need>0?p.need:1;
  if(hasPattern(h,id)||h.stitches?.owned.includes(key))return {have:need,need};
  if(!p||need!==p.need||!Number.isSafeInteger(p.have)||p.have<0)return {have:0,need};
  return p.have>=need?{have:need,need}:p;
}
export function patternProgress(h:Hunter,progress:StitchProgress):StitchProgress {
  const result:StitchProgress={};
  for(const p of patterns){
    const token=milestones.get(p.id);
    if(token)result[p.id]=milestone(h,progress,p.id,token);
    else if(p.route==='Starter')result[p.id]={have:1,need:1};
    else {
      let have=0,need=0;
      for(const [key,n] of Object.entries(p.cost)){
        need+=n;
        have+=Math.min(h.inventory[key]??0,n);
      }
      result[p.id]={have:hasPattern(h,p.id)?need:have,need};
    }
  }
  return result;
}
export function unlockPatterns(h:Hunter,progress:StitchProgress):Hunter {
  const earned:string[]=[];
  for(const [id,key] of milestones){
    if(hasPattern(h,id))continue;
    const {have,need}=milestone(h,progress,id,key);
    if(have===need)earned.push(id);
  }
  return grant(h,earned);
}
export function patternRequirements(h:Hunter,id:string):string {
  const p=byId.get(id);
  if(!p)return 'Unknown pattern';
  if(hasPattern(h,id))return 'Already unlocked';
  if(p.route!=='Craft')return p.goal;
  const missing:string[]=[];
  for(const [key,n] of Object.entries(p.cost)){
    const stock=h.inventory[key]??0;
    if(!Number.isSafeInteger(stock)||stock<0)return 'Check Guild inventory';
    if(stock<n)missing.push((n-stock)+' '+key);
  }
  return missing.length?'Need '+missing.join(' · '):'';
}
export function craftPattern(h:Hunter,id:string):Hunter|null {
  const p=byId.get(id);
  if(!p||patternRequirements(h,id))return null;
  const inventory={...h.inventory};
  for(const [key,n] of Object.entries(p.cost))inventory[key]-=n;
  return grant({...h,inventory},[id]);
}

export function equippedPattern(h:Hunter,item:string):string|undefined {
  return arsenalItem(item)?h.lacquer?.equipped[item]:undefined;
}
export function patternDyes(h:Hunter,item:string,id:string):PieceDye {
  const tint=arsenalItem(item)&&byId.has(id)&&h.lacquer?.tints[item]?.[id];
  return tint?[...tint]:originalDye();
}
export function equipPattern(h:Hunter,item:string,id:string|null,dyes?:PieceDye):Hunter|null {
  if(!arsenalItem(item))return null;
  const l=book(h),equipped={...l.equipped},tints={...l.tints};
  if(id===null){
    if(dyes!==undefined)return null;
    if(!equipped[item])return h;
    delete equipped[item];
  }else{
    if(!hasPattern(h,id))return null;
    equipped[item]=id;
    if(dyes!==undefined){
      if(!canWearDyes(stitchesOf(h),dyes))return null;
      const choices={...tints[item]};
      if(dyes.some(Boolean))choices[id]=[...dyes];
      else delete choices[id];
      if(Object.keys(choices).length)tints[item]=choices;
      else delete tints[item];
    }
  }
  return {...h,lacquer:{...l,equipped,tints}};
}

/** Resolve a preview without mutating the catalogue or granting ownership. */
export function resolvePaint(id:string,dyes:PieceDye):Paint {
  const p=byId.get(id)??patterns[0];
  const colors:Paint['colors']=[...p.colors];
  dyes.forEach((d,i)=>{if(d)colors[i]=dyeById(d)?.color??colors[i];});
  return {id:p.id,motif:p.motif,colors};
}
export function paintsOf(h:Hunter):Record<string,Paint> {
  const paints:Record<string,Paint>={};
  for(const [item,id] of Object.entries(h.lacquer?.equipped??{})){
    if(arsenalItem(item)&&hasPattern(h,id))paints[item]=resolvePaint(id,patternDyes(h,item,id));
  }
  return paints;
}

const record=(value:unknown)=>!!value&&typeof value==='object'&&!Array.isArray(value);
export function validLacquer(h:Hunter):boolean {
  const l=h.lacquer;
  if(l===undefined)return true;
  if(!l||!Array.isArray(l.owned)||l.owned.length>patterns.length||new Set(l.owned).size!==l.owned.length||
    !Array.from(l.owned).every(id=>byId.has(id)&&byId.get(id)!.route!=='Starter'))return false;
  return record(l.equipped)&&Object.entries(l.equipped).every(([item,id])=>!!arsenalItem(item)&&hasPattern(h,id))&&
    record(l.tints)&&Object.entries(l.tints).every(([item,choices])=>!!arsenalItem(item)&&record(choices)&&
      Object.entries(choices).every(([id,dyes])=>hasPattern(h,id)&&canWearDyes(stitchesOf(h),dyes)));
}
