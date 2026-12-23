import type { CareerData } from '../../core/Career';
import type { QuayData } from '../../core/Quay';
import type { Hunter } from '../../core/Hunts';
import type { Cost, Rarity } from '../../core/Recipes';
export const DYES = [
  { name:'Rosehip', color:0xb9323d }, { name:'Pine', color:0x327759 },
  { name:'Kingfisher', color:0x326691 }, { name:'Honey', color:0xe39b32 },
  { name:'Heather', color:0x815497 }, { name:'Oat', color:0xeee1b9 },
];
export type Furniture = {
  id:string; name:string;
  category:'Furniture'|'Lighting'|'Decorations'|'Plants'|'Military'|'Trophies'|'Outdoor'|'Storage';
  rarity:Rarity; price:number; cost:Cost;
  /** Dimensions in metres. The origin is the centre of the base. +Z faces the user. */
  w:number; d:number; h:number;
  surface:'floor'|'rug'|'wall'|'table';
  action:'sit'|'rest'|'storage'|'wardrobe'|'read'|'map'|'light'|'curtains'|'desk'|'craft'|'inspect';
  /** Height of a clear support surface for table items. */
  top?:number; story:string;
  award?:{goal:string; earned:(h:Hunter,c:CareerData,q?:QuayData)=>boolean};
};
function piece(id:string,name:string,category:Furniture['category'],surface:Furniture['surface'],
  w:number,d:number,h:number,action:Furniture['action'],rarity:Rarity,price:number,cost:Cost,
  story:string,top?:number):Furniture{
  return {id,name,category,surface,w,d,h,action,rarity,price,cost,story,top};
}
function award(id:string,name:string,category:'Military'|'Trophies',surface:Furniture['surface'],
  w:number,d:number,h:number,rarity:Rarity,story:string,goal:string,earned:(h:Hunter,c:CareerData)=>boolean):Furniture{
  return {...piece(id,name,category,surface,w,d,h,'inspect',rarity,0,{},story),award:{goal,earned}};
}

/** Prices in Warcamp crowns. Costs debit the same stacks as the Artisans’ Guild.
 * Awards are single keepsakes, independent of the materials spent at the guild. */
export const FURNITURE:Furniture[]=[
  piece('bed','Hearthside bed','Furniture','floor',1.3,2.25,1.13,'rest','Common',3,{Timber:3,Cloth:1},
    'The innkeeper puts a sprig of mountain thyme under every pillow.'),
  piece('chair','Ladderback chair','Furniture','floor',.65,.68,1.07,'sit','Common',1,{Timber:2},
    'A little space below the backrest lets a bushy tail through.'),
  piece('table','Orchard table','Furniture','floor',1.65,.94,.8,'inspect','Common',2,{Timber:3},
    'A hundred cider mugs have left their rings in the grain.',.8),
  piece('rug','Foxglove rug','Decorations','rug',2.4,1.65,.024,'inspect','Common',2,{Cotton:3},
    'Each diamond marks a harvest festival. The last one is still half sewn.'),
  piece('chest','Brassbound trunk','Storage','floor',1.1,.65,.67,'storage','Common',2,{Timber:2,'Scrap metal':1},
    'Inside the lid someone carved the first outline of the Warcamp.'),
  {...piece('pilotlamp','Brass pilot lamp','Lighting','table',.34,.34,.60,'light','Legendary',0,{},
    'The lamp from the first night crossing. Two names are scratched into its brass foot. Mara and Penn.'),
    award:{goal:'Finish The Unlit Bank at Gull Quay.',earned:(_h,_c,q)=>q?.bank?.stage==='complete'}},
  piece('lamp','Wayside lantern','Lighting','floor',.46,.46,1.62,'light','Common',2,{Copper:1,Timber:1},
    'A watchman’s lamp with shutters of hammered copper.'),
  piece('banner','Golden Fox standard','Military','wall',.9,.12,1.42,'inspect','Common',2,{Cloth:1,Cotton:1},
    'This pennant flies over the inn on the night before the first snowfall.'),
  piece('study','Moon moth study','Trophies','wall',1.04,.12,.98,'inspect','Common',1,{Timber:1,Wildflowers:1},
    'Clover made these paper wings after a moon moth landed on her lantern at the ford.'),
  piece('plant','Sorrel’s fern','Plants','floor',.58,.58,.93,'inspect','Common',1,{Roots:2},
    'The newest frond unfurls just before rain.'),
  piece('shelf','Lending library','Storage','floor',1.4,.46,1.8,'read','Uncommon',4,{Planks:3,Hardwood:1},
    'A note from Oak reads, “At the pass add a pinch of salt to your tea. Save the honey for the climb.”',1.8),
  piece('desk','Courier’s desk','Furniture','floor',1.55,.8,.8,'desk','Uncommon',4,{Hardwood:2,'Iron ingot':1},
    'From here the courier once wrote to every family in the valley.',.8),
  piece('candle','Beeswax taper','Lighting','table',.22,.22,.34,'light','Common',1,{Roots:1,Timber:1},
    'The scent of the orchard hives lingers in the wax.'),
  piece('flowers','Marsh stars','Plants','table',.36,.35,.5,'inspect','Common',1,{Wildflowers:1},
    'These flowers turn towards the moon.'),
  piece('books','Shelter journals','Decorations','table',.38,.29,.22,'read','Common',1,{Cotton:2},
    'From the ridge diary, midwinter. “The pawprints were huge. But all our visitor wanted was to sit by the stove.”'),
  piece('wardrobe','Tailor’s armoire','Storage','floor',1.48,.68,2.06,'wardrobe','Uncommon',4,{Planks:3,Leather:1},
    'Needle lined the cedar doors with cloth from an old parade cloak.'),
  piece('dresser','Chest of drawers','Storage','floor',1.31,.66,1.07,'storage','Common',3,{Timber:3,'Scrap metal':2},
    'The smallest drawer holds exactly one winter scarf.',1.07),
  piece('nightstand','Bedside cupboard','Storage','floor',.67,.58,.64,'storage','Common',1,{Timber:2,Stone:1},
    'The key turns twice and clicks like a beetle.',.64),
  piece('mirror','Looking glass','Decorations','wall',.82,.12,1.15,'wardrobe','Rare',5,{Silver:1,Hardwood:1},
    'Polished silver in a frame of mountain ash.'),
  piece('curtains','Meadow drapes','Decorations','wall',1.9,.19,1.63,'curtains','Common',2,{Cloth:2},
    'The soft folds keep out the morning chill.'),
  piece('double','Harvest double bed','Furniture','floor',1.9,2.35,1.33,'rest','Uncommon',5,{Hardwood:2,Timber:3,Cloth:2},
    'Two down pillows and a patchwork quilt, sewn in the valley.'),
  piece('canopy','Solstice canopy','Furniture','floor',2.04,2.4,2.46,'rest','Epic',9,{Ironwood:2,Cloth:3,Gold:1},
    'At the longest night the four posts point to the four guardian stars.'),
  piece('armchair','Hearth reader','Furniture','floor',.93,.91,1.14,'sit','Uncommon',3,{Hardwood:1,Cloth:2},
    'Every page of the shelter journals has been turned here.'),
  piece('sofa','Honeycomb settee','Furniture','floor',1.98,.9,1.02,'sit','Uncommon',4,{Timber:3,Cloth:2},
    'This seat is wide enough to share a story and a blanket.'),
  piece('bench','Tavern bench','Furniture','floor',1.65,.62,.46,'sit','Common',2,{Timber:3},
    'The last board came from the old ferry.'),
  piece('stool','Spinning stool','Furniture','floor',.52,.52,.46,'sit','Common',1,{Timber:1},
    'A joiner made it from the last slice of an apple tree.'),
  piece('lowtable','Tea table','Furniture','floor',1.14,.74,.48,'inspect','Common',2,{Planks:2},
    'Bramble recommends a pot of cider and a plate of honey cakes.',.48),
  piece('forge','Joiner’s bench','Furniture','floor',1.84,.88,1.4,'craft','Uncommon',4,{Planks:2,'Scrap metal':3},
    'The guild lends its patterns to any resident with a steady paw.'),
  piece('counter','Baker’s counter','Storage','floor',1.65,.73,.94,'craft','Common',3,{Timber:3,Stone:1},
    'A stone worktop keeps the pastry cool in summer.',.94),
  piece('cupboard','Blue china hutch','Storage','floor',1.34,.59,1.96,'storage','Uncommon',4,{Planks:3,Stone:2},
    'Each plate carries a different view of the valley.'),
  piece('fireplace','Riverstone hearth','Lighting','floor',1.61,.72,1.44,'light','Uncommon',4,{Stone:5,Coal:2},
    'The ferryman picked these stones from the shallows.',1.44),
  piece('sconce','Coach light','Lighting','wall',.36,.31,.69,'light','Uncommon',2,{Copper:1,'Fish oil':1},
    'A warm pool of light for the last arrival of the night.'),
  piece('clock','Belltower clock','Decorations','wall',.71,.21,1.07,'inspect','Uncommon',3,{Gears:1,Hardwood:1},
    'Rivet keeps the clock a minute fast so nobody misses the ferry.'),
  piece('painting','Last light at Alder Pass','Decorations','wall',1.48,.13,.9,'inspect','Uncommon',3,{Timber:1,Cloth:1,Berries:2},
    'The painter used berry juice for the last pink strip above the peaks.'),
  piece('globe','Wayfinder’s globe','Decorations','table',.42,.41,.57,'inspect','Rare',5,{Copper:1,Pearls:1},
    'A winding trail of brass marks the journey of the first sky crew.'),
  piece('lute','Orchard lute','Decorations','wall',.69,.25,1.24,'inspect','Uncommon',3,{Hardwood:1,Flax:1},
    'A faded tag names the tune, “When the Apple Trees Come In.”'),
  piece('vase','Valley stoneware','Decorations','table',.31,.31,.4,'inspect','Common',1,{Stone:2},
    'A glaze made with ash from the inn’s hearth.'),
  piece('teapot','Supper service','Decorations','table',.51,.38,.31,'inspect','Uncommon',2,{Copper:1,Stone:2},
    'One cup for the host, one for a visitor.'),
  piece('bonsai','Cliff pine','Plants','table',.43,.38,.58,'inspect','Rare',4,{Roots:2,'Enchanted plants':1},
    'A pocket of the high country, growing on the windowsill.'),
  piece('tree','Potted apple tree','Plants','floor',1.04,1.04,1.91,'inspect','Uncommon',3,{Roots:2,Berries:2,Timber:1},
    'Bramble’s graft yields both sweet and tart apples.'),
  piece('planter','Window trough','Outdoor','floor',1.27,.52,.66,'inspect','Common',2,{Timber:2,Wildflowers:1},
    'The bees visit every afternoon.'),
  piece('garden','Bower seat','Outdoor','floor',1.75,.71,1.07,'sit','Uncommon',3,{Planks:2,'Iron ore':1},
    'More than one promise has been made on this bench.'),
  piece('fountain','Wishing pool','Outdoor','floor',1.18,1.18,1.21,'inspect','Rare',6,{Stone:4,'Coral fragments':1},
    'A stack of river pebbles sits beneath the ripples. One wish per pebble.'),
  piece('beacon','Garden beacon','Outdoor','floor',.62,.62,1.86,'light','Uncommon',3,{Copper:2,Stone:2},
    'Even the smallest owl can spot this light above the hedgerow.'),
  piece('map','Survey of the passes','Military','wall',1.56,.12,1.01,'map','Common',2,{Timber:2,Cotton:2},
    'The pins show which crossings stayed open through the winter.'),
  piece('stand','Parade armour stand','Military','floor',.96,.65,1.72,'wardrobe','Rare',5,{'Iron ingot':2,Leather:1,Timber:2},
    'The guard lends each new resident a breastplate for the first parade.'),
  piece('rack','Field weapon rack','Military','wall',1.66,.18,.84,'inspect','Uncommon',3,{Timber:2,'Scrap metal':1,Copper:1},
    'Displays your equipped primary from the field locker, or your sidearm if the primary slot is empty.'),
  piece('shield','Acorn escutcheon','Military','wall',.82,.19,1.05,'inspect','Uncommon',2,{'Iron ore':1,Planks:1},
    'The oldest mark of the Golden Crown is a seed about to sprout.'),
  piece('thornseat','Briar throne','Furniture','floor',1.01,.93,1.44,'sit','Rare',6,{Thornhide:1,Ironwood:1},
    'The tusks are carved from the same timber as the chair.'),
  piece('frostlamp','Frostfang prism','Lighting','table',.36,.36,.55,'light','Rare',6,{'Frost crystals':1,Hardwood:1},
    'On a quiet evening you can hear the ice sing.'),
  piece('winterrug','Rime runner','Decorations','rug',1.26,2.58,.024,'inspect','Rare',6,{'Winter hide':1,Cloth:1},
    'Snowflakes picked out in the blue of a mountain lake.'),
  piece('amber','Stonemaw brazier','Lighting','floor',.94,.94,1.24,'light','Epic',8,{'Living stone':1,'Iron crystals':1},
    'The glow of the mountain’s heart lasts all winter.'),
  piece('stormsilk','Stormwing silk','Decorations','wall',2.05,.21,1.83,'curtains','Epic',8,{'Storm feathers':1,Cloth:2},
    'The weaver stitched a feather into every pleat.'),
  piece('pearl','Leviathan lantern','Lighting','floor',.62,.62,1.35,'light','Legendary',10,{'Leviathan pearls':1,'Ocean scales':1},
    'A pearl the colour of the moon, cradled in sea glass.'),
  award('thornback','Thornback tusks','Trophies','wall',1.2,.38,1,'Rare',
    'These twin ivory casts curve like the trail through Mill Grove.','Defeat Thornback in Beast Hunts or Wild Frontiers',
    h=>h.records.thornback.wins>0||!!h.frontier?.studies.thornback?.kills),
  award('frostfang','Frostfang crown','Trophies','floor',.77,.77,1.25,'Epic',
    'A crystal from the glacier, set under the northern star.','Defeat Frostfang in Beast Hunts or Wild Frontiers',
    h=>h.records.frostfang.wins>0||!!h.frontier?.studies.frostfang?.kills),
  award('stonemaw','Stonemaw idol','Trophies','floor',.94,.83,1.42,'Epic',
    'The mountain elder, carved by the masons of Alpine Divide.','Defeat Stonemaw in Beast Hunts or Wild Frontiers',
    h=>h.records.stonemaw.wins>0||!!h.frontier?.studies.stonemaw?.kills),
  award('stormwing','Stormwing plume','Trophies','wall',.81,.18,1.16,'Epic',
    'The tip catches a violet gleam just before a storm.','Defeat Stormwing in Wild Frontiers',h=>!!h.frontier?.studies.stormwing?.kills),
  award('tidebreaker','Tidebreaker scales','Trophies','wall',1.05,.21,1.05,'Legendary',
    'Each scale carries a different shade of the deep.','Defeat Tidebreaker in Wild Frontiers',h=>!!h.frontier?.studies.tidebreaker?.kills),
  award('worldbreaker','Worldbreaker reliquary','Trophies','floor',1.1,1.1,1.72,'Mythic',
    'The miners call this the last ember of a fallen star.','Defeat Worldbreaker in Wild Frontiers',h=>!!h.frontier?.studies.worldbreaker?.kills),
  award('medals','Service medals','Military','wall',.93,.16,.69,'Rare',
    'The quartermaster keeps a record of every honour in the hall.','Earn a battle medal',(_,c)=>Object.values(c.medals).some(n=>n>0)),
  award('castle','Little Crown Keep','Military','table',.53,.41,.47,'Epic',
    'A model of the keep, right down to the smallest turret.','Win a campaign battle',(_,c)=>c.totals.campaignWins>0),
  award('cup','Veteran’s cup','Military','table',.4,.28,.47,'Epic',
    'The bowl carries the seal of the company.','Complete ten battles',(_,c)=>c.totals.matches>=10),
  award('pennant','Hearthkeeper colours','Military','wall',1.02,.14,1.66,'Legendary',
    'Only a handful of these double-tailed colours fly over the citadel.','Earn the Hearthkeeper achievement',(_,c)=>!!c.achievements.standard),
];
const catalog=new Map(FURNITURE.map(item=>[item.id,item]));
export function furniture(id:string):Furniture{
  const item=catalog.get(id);
  if(!item)throw new RangeError('Unknown furniture '+id);
  return item;
}
export function furnitureLock(item:Furniture,h:Hunter,c:CareerData,q?:QuayData):string{
  return item.award&&!item.award.earned(h,c,q)?item.award.goal:'';
}
