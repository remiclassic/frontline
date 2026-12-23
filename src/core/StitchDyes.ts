import type { Hunter } from './Hunts';
import type { StitchWardrobe } from './Stitches';
import type { StitchProgress } from './StitchWardrobe';

export interface Dye {
  id:string; name:string; color:number;
  route:'Starter'|'Craft'|'Earn';
  goal:string; cost:Record<string,number>;
}

// Dye keys are permanent. Earned pigments share a saved achievement with
// an armour piece, so a returning player can use their existing record.
const milestones=new Map<string,string>();
function starter(id:string,name:string,color:number):Dye {
  return {id,name,color,route:'Starter',goal:'Available from the start.',cost:{}};
}
function craft(id:string,name:string,color:number,cost:Dye['cost'],goal:string):Dye {
  return {id,name,color,route:'Craft',cost,goal};
}
function earn(id:string,name:string,color:number,stitch:string,goal:string):Dye {
  milestones.set(id,stitch);
  return {id,name,color,route:'Earn',cost:{},goal};
}

export const dyes:Dye[]=[
  starter('linen','Raw Linen',0xe5d4b3),
  starter('slate','Storm Slate',0x526278),
  starter('crimson','Banner Crimson',0xb02c41),
  starter('cobalt','Guild Cobalt',0x3054bb),
  starter('pine','Deep Pine',0x1c624a),

  craft('rose','Briar Rose',0xf27f9e,{Berries:2,Wildflowers:1},'Pick berries and flowers in Sorrel’s Garden.'),
  craft('clay','Kiln Clay',0xb25936,{Stone:3,Copper:2},'Gather stone and copper at Copper Cut.'),
  craft('kelp','Kelp Green',0x7b9631,{Seaweed:2,Salt:2},'Check the fish traps at East Bridge.'),
  craft('umber','Burnt Umber',0x643b2b,{Hardwood:3,Roots:4},'Visit Mill Grove and Sorrel’s Garden.'),
  craft('pewter','Brushed Pewter',0xa8b4bf,{'Scrap metal':6,'Iron ore':3},'Salvage at Breaker’s Yard and mine at Copper Cut.'),
  craft('ochre','Flaxen Ochre',0xe29c27,{Wildflowers:5,Flax:4,Salt:2},'Gather in Sorrel’s Garden and at East Bridge.'),
  craft('sage','Mist Sage',0x98c3a0,{'Medicinal herbs':6,Mushrooms:4,Ironwood:2},'Find ironwood at Mill Grove and herbs in Sorrel’s Garden.'),
  craft('teal','Verdigris',0x0e9494,{Copper:6,Seaweed:6,'Coral fragments':2},'Mine copper and gather coral at East Bridge.'),
  craft('berry','Mulberry Ink',0x7c266d,{Berries:8,Coal:4,'Enchanted plants':2},'Gather in Sorrel’s Garden and mine coal at Copper Cut.'),
  craft('saffron','Saffron Flame',0xff6619,{Roots:8,Copper:6,Gold:2},'Find gold at Copper Cut and roots in Sorrel’s Garden.'),
  craft('indigo','Midnight Indigo',0x292359,{Coal:8,'Vehicle parts':3,Silver:2},'Salvage at Breaker’s Yard and find silver at Copper Cut.'),
  craft('lilac','Pearl Lilac',0xc9abe9,{Pearls:3,Wildflowers:8,'Enchanted plants':3},'Gather pearls at East Bridge and flowers in Sorrel’s Garden.'),
  craft('jade','Imperial Jade',0x14c675,{'Rare crystals':2,Ironwood:4,'Enchanted plants':3},'Mine crystals at Copper Cut and gather at the grove and garden.'),
  craft('reef','Reef Blue',0x159ee9,{'Rare ocean crystals':2,'Coral fragments':4,Silver:3},'Find ocean crystals at East Bridge and silver at Copper Cut.'),
  craft('orchid','Crystal Orchid',0x9542eb,{'Rare crystals':3,'Rare ocean crystals':3,'Enchanted plants':6},'Find crystals at Copper Cut and East Bridge, then visit Sorrel’s Garden.'),

  earn('bronze','Drill Bronze',0xa37346,'04','Earn Bronze or better in Basics training.'),
  earn('wine','Sealing Wax',0x68162c,'03','Finish the Crown Courier errand in Warcamp.'),
  earn('lantern','Lamplight',0xffc788,'09','Finish chapter 4 of The Ninth Bell.'),
  earn('mint','River Mint',0x65edc0,'13','Land 5 catches in the East Bridge fishing game.'),
  earn('plum','Velvet Plum',0x4c1a53,'14','Finish all 3 piano requests at the Copper Acorn.'),
  earn('poppy','Field Poppy',0xf13827,'10','Revive 25 teammates in credited matches.'),
  earn('frost','Winter Glass',0xb9eaff,'21','Deliver all 9 Winter Post letters in Frostfall.'),
  earn('fuchsia','Hearth Fuchsia',0xef33a4,'37','Win a personal mission for each of the 7 companions.'),
  earn('lime','Thornback Lime',0xb2e23b,'11','Reach 100% research on all 3 Lodge beasts.'),
  earn('gold','Crown Gold',0xffdc35,'34','Earn Gold in all 7 training sections.'),
  earn('aurora','Aurora Cyan',0x16f2fb,'38','Reach 100% research on all 12 Frontier species.'),
  earn('onyx','Dawnless Onyx',0x15151d,'12','Escape Hollow Night on Story, Normal and Nightmare.'),
];
const byId=new Map(dyes.map(d=>[d.id,d]));
export const dyeById=(id:string):Dye|undefined=>byId.get(id);

export function hasDye(w:StitchWardrobe,id:string):boolean {
  const d=byId.get(id);
  return !!d&&(d.route==='Starter'||!!w.dyes?.includes(id));
}

function grant(h:Hunter,ids:string[]):Hunter {
  if(!ids.length)return h;
  const w:StitchWardrobe=h.stitches??{owned:[],fits:{},clues:[],evidence:[]};
  return {...h,stitches:{...w,dyes:[...(w.dyes??[]),...ids]}};
}

export function dyeRequirements(h:Hunter,id:string):string {
  const d=byId.get(id);
  if(!d)return 'Unknown dye';
  if(d.route==='Starter'||h.stitches?.dyes?.includes(id))return 'Already unlocked';
  if(d.route==='Earn')return d.goal;
  const missing:string[]=[];
  for(const [key,n] of Object.entries(d.cost)){
    const stock=h.inventory[key]??0;
    if(!Number.isSafeInteger(stock)||stock<0)return 'Check Guild inventory';
    if(stock<n)missing.push((n-stock)+' '+key);
  }
  return missing.length?'Need '+missing.join(' · '):'';
}

/** One permanent unlock, paid from Guild inventory in the same hunter save. */
export function craftDye(h:Hunter,id:string):Hunter|null {
  const d=byId.get(id);
  if(!d||dyeRequirements(h,id))return null;
  const inventory={...h.inventory};
  for(const [key,n] of Object.entries(d.cost))inventory[key]-=n;
  return grant({...h,inventory},[id]);
}

function milestone(h:Hunter,progress:StitchProgress,id:string,key:string):StitchProgress[string] {
  const p=progress[key];
  const need=Number.isSafeInteger(p?.need)&&p.need>0?p.need:1;
  if(h.stitches?.owned.includes(key)||h.stitches?.dyes?.includes(id))return {have:need,need};
  if(!p||need!==p.need||!Number.isSafeInteger(p.have)||p.have<0)return {have:0,need};
  return p.have>=need?{have:need,need}:p;
}

export function dyeProgress(h:Hunter,progress:StitchProgress):StitchProgress {
  const result:StitchProgress={};
  for(const d of dyes){
    const key=milestones.get(d.id);
    if(key)result[d.id]=milestone(h,progress,d.id,key);
    else if(d.route==='Starter')result[d.id]={have:1,need:1};
    else {
      let have=0,need=0;
      for(const [key,n] of Object.entries(d.cost)){
        need+=n;
        have+=Math.min(h.inventory[key]??0,n);
      }
      result[d.id]={have:h.stitches?.dyes?.includes(d.id)?need:have,need};
    }
  }
  return result;
}

export function unlockDyes(h:Hunter,progress:StitchProgress):Hunter {
  const earned:string[]=[];
  for(const [id,key] of milestones){
    if(h.stitches?.dyes?.includes(id))continue;
    const {have,need}=milestone(h,progress,id,key);
    if(have===need)earned.push(id);
  }
  return grant(h,earned);
}
