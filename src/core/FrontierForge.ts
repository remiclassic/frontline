import { shipments } from './Deliveries';
import type { ClassId } from '../config';
import { capacity, draft, equip, worksOf } from './Economy';
import type { Hunter } from './Hunts';
import { GOODS, GOODS_IDS, type Cargo } from './FrontierGoods';
import { grantStitch, stitchById } from './Stitches';
import type { Upgrades } from './FrontierLedger';
import { recipes, type Cost, type Recipe } from './Recipes';

export const benches={
  field:'Field kit',forge:'Armor',skins:'Armour skins',tailor:'Tailor',coach:'Vehicles',
  medicine:'Provisions',refine:'Workshop',convoy:'Kingdom',
};
export type Bench=keyof typeof benches;
export type FrontierRecipe={
  id:string; bench:Bench; name:string; desc:string; cost:Cargo;
  mastery?:number; artisan?:Recipe; output?:Cost;
  stitchId?:string;
  upgrade?:keyof Upgrades; tier?:number;
};

function field(id:string,name:string,cost:Cargo,upgrade:keyof Upgrades,tier:number,desc:string):FrontierRecipe{
  return {id,name,cost,bench:'field',upgrade,tier,desc};
}
// Alternative guild commissions grant the same items as the Artisans’ Guild.
// Ownership, outfit layering, coach paint and provision packing stay shared.
function guild(bench:Bench,id:string,cost:Cargo,mastery=0):FrontierRecipe{
  const artisan=recipes.find(r=>r.id===id)!;
  return {bench,id,cost,mastery,artisan,name:artisan.name,desc:artisan.desc};
}
/** Convert the collection's display names to Frontier cargo keys, never Guild materials. */
function pattern(id:string,mastery:number):FrontierRecipe{
  const s=stitchById(id)!,cost:Cargo={};
  for(const [name,n] of Object.entries(s.cost)){
    const good=GOODS_IDS.find(key=>GOODS[key].name===name);
    if(!good)throw Error('Unknown Frontier material '+name);
    cost[good]=n;
  }
  return {id:'stitch-'+id,stitchId:id,bench:'skins',name:s.name,cost,mastery,
    desc:s.goal+' Unlock all four cosmetic pieces for the squad.'};
}
function stock(id:string,name:string,cost:Cargo,output:Cost,bench:Bench='refine'):FrontierRecipe{
  const desc=bench==='convoy'?'Enough to send one unit of '+id+' to a kingdom. Choose a campaign slot in Deliveries.':
    'Transfer this batch to your Warcamp warehouse for guild projects.';
  return {bench,id,name,cost,output,desc};
}
export const frontierRecipes:FrontierRecipe[]=[
  field('sling','Trail sling',{supplies:2},'pack',1,'Carry 4 kg more on foot.'),
  field('harness','Tusk harness',{tusk:1,silk:2,hide:2},'pack',2,'Carry 8 kg more on foot in total.'),
  field('rails','Cargo rails',{iron:2,parts:1},'vehicle',1,'Add 25 kg of vehicle cargo space.'),
  field('slings','Ironclaw braces',{shell:2,claw:1,parts:3},'vehicle',2,'Add 50 kg of vehicle cargo space in total.'),
  field('comb','Chitin comb',{chitin:2},'harvest',1,'Cut harvest time by 10%.'),
  field('rake','Amber rake',{amber:2,claw:2,resin:2},'harvest',2,'Cut harvest time by 20% in total.'),
  field('lining','Hive lining',{chitin:3,resin:1},'resist',1,'Take 6% less damage from creatures.'),
  field('scales','Elder scales',{fragment:2,shell:2,bark:2},'resist',2,'Take 12% less damage from creatures in total.'),
  guild('forge','thornback',{hide:4,bark:3,tusk:2,iron:4},100),
  guild('forge','frostfang',{crystal:5,hide:5,silk:3,pearl:2},250),
  guild('forge','stonemaw',{heart:1,fragment:4,amber:5,shell:3},450),
  pattern('20',100),pattern('29',450),
  guild('tailor','hood',{silk:2,herbs:1}),
  guild('tailor','pauldrons',{tusk:2,hide:1},100),
  guild('tailor','charm',{pearl:2,ore:2,silk:1},100),
  guild('tailor','cape',{silk:6,crystal:3,relic:1,claw:3},450),
  guild('coach','rack',{timber:4,parts:2}),
  guild('coach','banner',{tusk:2,bark:2,silk:2},100),
  guild('coach','recovery',{amber:3,parts:4,ore:2},100),
  guild('coach','panels',{fragment:3,iron:5,shell:3},250),
  guild('medicine','medicine',{herbs:1}),
  guild('medicine','supply',{supplies:2,silk:1}),
  guild('medicine','elixir',{herbs:2,resin:2,crystal:1}),
  stock('stone','Quarry stone',{iron:1},{Stone:4}),
  stock('fiber','Silk bolts',{silk:1},{Cloth:3}),
  stock('fittings','Coach fittings',{parts:2},{Gearbox:1,'Vehicle parts':2}),
  stock('treasure','Ruins treasure',{relic:1},{Gold:3,Silver:3,'Rare crystals':1}),
  stock('timber','Sawmill order',{timber:3},shipments.timber,'convoy'),
  stock('iron','Foundry order',{iron:3},shipments.iron,'convoy'),
  stock('herbs','Herbalist’s order',{herbs:3},shipments.herbs,'convoy'),
  stock('food','Rations order',{supplies:3},shipments.food,'convoy'),
];

export function frontierRequirement(h:Hunter,r:FrontierRecipe) {
  const f=h.frontier,w=worksOf(h);
  if(r.stitchId&&h.stitches?.owned.includes(r.stitchId))return 'Owned';
  if(r.upgrade){
    const current=f?.upgrades[r.upgrade]??0;
    if(current>=r.tier!)return 'Installed';
    if(current+1!==r.tier!)return 'Install '+frontierRecipes.find(q=>q.upgrade===r.upgrade&&q.tier===current+1)!.name+' first';
  }
  if(r.artisan&&w.owned.includes(r.id))return 'Owned';
  if(r.mastery&&r.mastery>h.xp)return r.mastery+' mastery XP needed';
  if(Object.entries(r.cost).some(([k,n])=>(f?.stock[k as keyof Cargo]??0)<n))return 'Extract missing materials';
  if(r.output&&Object.entries(r.output).some(([k,n])=>(h.inventory[k]??0)+n>capacity(w)))return 'Warcamp warehouse full';
  return '';
}

export function craftFrontier(h:Hunter,id:string,cls?:ClassId):Hunter|null {
  const r=frontierRecipes.find(x=>x.id===id);
  if(!r||!h.frontier||frontierRequirement(h,r))return null;
  const next=draft(h),f=next.frontier!,w=next.works;
  for(const [key,n] of Object.entries(r.cost)){
    const k=key as keyof Cargo;
    f.stock[k]=f.stock[k]!-n;
  }
  if(r.upgrade)f.upgrades[r.upgrade]++;
  if(r.stitchId)return grantStitch(next,r.stitchId);
  if(r.output)for(const [k,n] of Object.entries(r.output))next.inventory[k]=(next.inventory[k]??0)+n;
  if(r.artisan){
    if(r.artisan.kind==='meal')w.meals[id]=(w.meals[id]??0)+1;
    else {
      w.owned.push(id);
      return equip(next,id,cls);
    }
  }
  return next;
}
