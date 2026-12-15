import { stitchById } from './Stitches';
import type { BeastId } from './Hunts';

/** Display names double as inventory keys. Keep the original eight hunt keys
 * intact so a lodge harvest and a Warcamp recipe refer to the same stack. */
export type Rarity = 'Common'|'Uncommon'|'Rare'|'Epic'|'Legendary'|'Mythic';
export type Source = 'wood'|'ore'|'herb'|'fish'|'scrap';
export const professions = [
  'Lumberjack','Miner','Herbalist','Fisherman','Hunter','Salvager',
  'Blacksmith','Engineer','Alchemist','Carpenter','Tailor','Cook','Architect',
] as const;
export type Profession = typeof professions[number];
export type Cost = Record<string,number>;
type Material = {rarity:Rarity,source:Source|'hunt'|'refine'|'journey',hint:string};
export type Recipe = {
  id:string; name:string; kind:'refine'|'tool'|'armor'|'vehicle'|'meal'|'build'|'gear'|'stitch';
  cost:Cost; profession:Profession; xp:number; rarity:Rarity; desc:string; output?:Cost;
  /** Minimum XP in this profession and required building tier (default 1). */
  requires?:number; building?:string; level?:number;
  /** The craftsperson supplies the materials for this one-time lesson. */
  supplied?:boolean;
  lessonReward?:string;
  /** Collection patterns never grant the hunt protection of Guild armour. */
  stitchId?:string;
  lodge?:BeastId;
};

export const materials:Record<string,Material> = {
  Timber:          {source:'wood',rarity:'Common',hint:'Mill Grove, through the west gate'},
  Hardwood:        {source:'wood',rarity:'Uncommon',hint:'Mill Grove, through the west gate'},
  Ironwood:        {source:'wood',rarity:'Rare',hint:'Mill Grove or a Thornback hunt'},

  Stone:           {source:'ore',rarity:'Common',hint:'Copper Cut, west of the infirmary'},
  Coal:            {source:'ore',rarity:'Common',hint:'Copper Cut, west of the infirmary'},
  'Iron ore':      {source:'ore',rarity:'Uncommon',hint:'Copper Cut, west of the infirmary'},
  Copper:          {source:'ore',rarity:'Uncommon',hint:'Copper Cut, west of the infirmary'},
  Silver:          {source:'ore',rarity:'Rare',hint:'Copper Cut, west of the infirmary'},
  Gold:            {source:'ore',rarity:'Rare',hint:'Copper Cut, west of the infirmary'},
  'Rare crystals': {source:'ore',rarity:'Epic',hint:'Copper Cut, west of the infirmary'},

  'Medicinal herbs': {source:'herb',rarity:'Common',hint:'Sorrel’s Garden, near the tailor'},
  Mushrooms:         {source:'herb',rarity:'Common',hint:'Sorrel’s Garden, near the tailor'},
  Berries:           {source:'herb',rarity:'Common',hint:'Sorrel’s Garden, near the tailor'},
  Wildflowers:       {source:'herb',rarity:'Uncommon',hint:'Sorrel’s Garden, near the tailor'},
  Roots:             {source:'herb',rarity:'Common',hint:'Sorrel’s Garden, near the tailor'},
  Cotton:            {source:'herb',rarity:'Common',hint:'Sorrel’s Garden, near the tailor'},
  Flax:              {source:'herb',rarity:'Uncommon',hint:'Sorrel’s Garden, near the tailor'},
  'Enchanted plants':{source:'herb',rarity:'Rare',hint:'Sorrel’s Garden, near the tailor'},

  Fish:                 {source:'fish',rarity:'Common',hint:'East Bridge fish traps, past the motor pool'},
  Seaweed:              {source:'fish',rarity:'Common',hint:'East Bridge fish traps, past the motor pool'},
  Salt:                 {source:'fish',rarity:'Uncommon',hint:'East Bridge fish traps, past the motor pool'},
  Pearls:               {source:'fish',rarity:'Rare',hint:'East Bridge fish traps, past the motor pool'},
  'Coral fragments':    {source:'fish',rarity:'Rare',hint:'East Bridge fish traps, past the motor pool'},
  'Rare ocean crystals':{source:'fish',rarity:'Epic',hint:'East Bridge fish traps · 40 Fisherman XP'},

  'Scrap metal':          {source:'scrap',rarity:'Common',hint:'Breaker’s Yard, beyond the east gate'},
  'Damaged equipment':    {source:'scrap',rarity:'Common',hint:'Breaker’s Yard, beyond the east gate'},
  'Abandoned supplies':   {source:'scrap',rarity:'Common',hint:'Breaker’s Yard, beyond the east gate'},
  'Mechanical components':{source:'scrap',rarity:'Uncommon',hint:'Breaker’s Yard, beyond the east gate'},
  Gears:                  {source:'scrap',rarity:'Uncommon',hint:'Breaker’s Yard, beyond the east gate'},
  'Vehicle parts':        {source:'scrap',rarity:'Rare',hint:'Breaker’s Yard, beyond the east gate'},

  Thornhide:        {source:'hunt',rarity:'Rare',hint:'Hunt Thornback in Big Valley'},
  Tusks:            {source:'hunt',rarity:'Rare',hint:'Giant tusks from Thornback in Big Valley'},
  'Living bark':    {source:'hunt',rarity:'Rare',hint:'Hunt Thornback in Big Valley'},
  'Forest resin':   {source:'hunt',rarity:'Rare',hint:'Hunt Thornback in Big Valley'},
  'Winter hide':    {source:'hunt',rarity:'Rare',hint:'Hunt Frostfang in the northern mountains'},
  Fangs:            {source:'hunt',rarity:'Epic',hint:'Ice fangs from Frostfang in the northern mountains'},
  'Frost crystals': {source:'hunt',rarity:'Epic',hint:'Hunt Frostfang in the northern mountains'},
  'Living stone':   {source:'hunt',rarity:'Epic',hint:'Hunt Stonemaw in Alpine Divide'},
  'Iron crystals':  {source:'hunt',rarity:'Epic',hint:'Hunt Stonemaw in Alpine Divide'},
  'Amber crystals': {source:'hunt',rarity:'Epic',hint:'Hunt Stonemaw in Alpine Divide'},
  'Titan fragments':{source:'hunt',rarity:'Legendary',hint:'Hunt Stonemaw in Alpine Divide'},

  'Ocean scales':       {source:'journey',rarity:'Rare',hint:'Send companions on a Tidebreaker expedition'},
  'Leviathan pearls':   {source:'journey',rarity:'Legendary',hint:'Send companions on a Tidebreaker expedition'},
  'Aquatic crystals':   {source:'journey',rarity:'Epic',hint:'Send companions on a Tidebreaker expedition'},
  'Ember scales':       {source:'journey',rarity:'Epic',hint:'Send companions on an Emberdrake expedition'},
  'Volcanic crystals':  {source:'journey',rarity:'Legendary',hint:'Send companions on an Emberdrake expedition'},
  'Fire-resistant hide':{source:'journey',rarity:'Epic',hint:'Send companions on an Emberdrake expedition'},
  'Storm feathers':     {source:'journey',rarity:'Epic',hint:'Send companions on a Stormwing expedition'},
  'Sky crystals':       {source:'journey',rarity:'Legendary',hint:'Send companions on a Stormwing expedition'},
  'Ancient talons':     {source:'journey',rarity:'Mythic',hint:'Send companions on a Stormwing expedition'},

  Planks:        {source:'refine',rarity:'Common',hint:'Saw Timber into Planks'},
  'Iron ingot':  {source:'refine',rarity:'Uncommon',hint:'Smelt Iron ore with Coal'},
  'Copper wire': {source:'refine',rarity:'Uncommon',hint:'Draw wire from Copper'},
  'Fish oil':    {source:'refine',rarity:'Common',hint:'Render oil from Fish'},
  Leather:       {source:'refine',rarity:'Uncommon',hint:'Recover Leather from Damaged equipment'},
  Cloth:         {source:'refine',rarity:'Common',hint:'Weave Cloth from Cotton'},
  Gearbox:       {source:'refine',rarity:'Uncommon',hint:'Assemble a Gearbox at the Workshop'},
  'Crystal lens':{source:'refine',rarity:'Epic',hint:'Research laboratory · 40 Architect XP to build, 40 Engineer XP to grind lenses'},
};

// Keep the inventory slot, dye palette and recipe together for bench pieces.
type Pattern = Recipe & {
  kind:'gear'; profession:'Blacksmith'|'Tailor';
  slot:'head'|'chest'|'shoulders'|'hands'|'legs'|'feet'|'back'|'accessories';
  colors:number[];
};
export const benchPatterns:Pattern[] = [
  {id:'sunbands',kind:'gear',name:'Sunwheel Guards',profession:'Blacksmith',xp:5,rarity:'Common',supplied:true,lessonReward:'S02',
    slot:'shoulders',colors:[0xc37a31,0x713728,0xffdb65],cost:{Copper:1},
    desc:'Hammer sunbursts into copper shoulder caps. The smith supplies the metal.'},
  {id:'tinhelm',kind:'gear',name:'Riveted Helm',profession:'Blacksmith',xp:10,rarity:'Common',
    slot:'head',colors:[0x64768b,0x273548,0xe3ae62],cost:{'Scrap metal':2},
    desc:'Join curved panels under a raised brass ridge.'},
  {id:'forgecuffs',kind:'gear',name:'Iron Cuffs',profession:'Blacksmith',xp:10,rarity:'Uncommon',
    slot:'hands',colors:[0x303646,0x8494a6,0xe19e51],cost:{'Iron ore':2,Coal:1},
    desc:'Band a pair of smoke-grey gloves with polished iron.'},
  {id:'copperplate',kind:'gear',name:'Copper Brigandine',profession:'Blacksmith',xp:12,rarity:'Uncommon',
    slot:'chest',colors:[0xbd6439,0x553636,0xffcf84],cost:{Copper:2,'Iron ingot':1},
    desc:'Rivet three overlapping rows of copper to a dark backing.'},
  {id:'tassets',kind:'gear',name:'Watchman’s Tassets',profession:'Blacksmith',xp:15,rarity:'Uncommon',building:'smith',
    slot:'legs',colors:[0x2e3649,0x686e81,0xd3a85e],cost:{'Iron ingot':2,Leather:1},
    desc:'Hang jointed steel thigh plates from a leather belt.'},
  {id:'sabatons',kind:'gear',name:'Brass Sabatons',profession:'Blacksmith',xp:15,rarity:'Uncommon',building:'smith',requires:15,
    slot:'feet',colors:[0x4d2923,0xefaf50,0xffda86],cost:{Copper:2,'Iron ingot':1,Leather:1},
    desc:'Fit bright, overlapping metal toes to a pair of riding boots.'},
  {id:'torc',kind:'gear',name:'River Torc',profession:'Blacksmith',xp:15,rarity:'Rare',building:'smith',requires:15,
    slot:'accessories',colors:[0x185852,0xe3f7ef,0x7df4db],cost:{Silver:1,'Copper wire':1,Pearls:1},
    desc:'Twist a silver collar around a freshwater pearl.'},
  {id:'mooncrown',kind:'gear',name:'Moonstone Crown',profession:'Blacksmith',xp:20,rarity:'Epic',building:'smith',requires:40,
    slot:'head',colors:[0xb0c8e8,0x444879,0x90ffff],cost:{Silver:2,Gold:1,'Rare crystals':1},
    desc:'Raise five silver points around an icy blue crystal.'},
  {id:'scaleguard',kind:'gear',name:'Tidal Guards',profession:'Blacksmith',xp:20,rarity:'Epic',building:'smith',requires:40,
    slot:'shoulders',colors:[0x197f96,0x16365a,0x74ead8],cost:{'Ocean scales':3,'Aquatic crystals':1,'Iron ingot':2},
    desc:'Layer sea-green scales into flared shoulder guards.'},
  {id:'chaincloak',kind:'gear',name:'Silver Mantle',profession:'Blacksmith',xp:20,rarity:'Rare',building:'smith',requires:40,
    slot:'back',colors:[0x587292,0x253955,0xd8f1ff],cost:{Silver:2,'Copper wire':2,Cloth:2},
    desc:'Weave silver edging into a slate-blue mantle.'},
  {id:'frostmail',kind:'gear',name:'Frostscale Coat',profession:'Blacksmith',xp:20,rarity:'Epic',building:'smith',level:2,requires:80,
    slot:'chest',colors:[0x84b9d7,0x2e476f,0xe8ffff],cost:{'Winter hide':2,'Frost crystals':2,'Iron ingot':3},
    desc:'Lay rows of pale scales over a winter hide.'},
  {id:'basaltbracers',kind:'gear',name:'Basalt Bracers',profession:'Blacksmith',xp:20,rarity:'Legendary',building:'smith',level:2,requires:80,
    slot:'hands',colors:[0x4d3a50,0x292536,0xffaa37],cost:{'Living stone':3,'Amber crystals':2,'Titan fragments':1},
    desc:'Set three amber studs into each carved basalt cuff.'},

  {id:'rowancape',kind:'gear',name:'Rowan Cape',profession:'Tailor',xp:5,rarity:'Common',supplied:true,lessonReward:'S01',
    slot:'back',colors:[0xc63442,0x431942,0xffce63],cost:{Cloth:1},
    desc:'Edge a scarlet cape with gold braid. The tailor supplies the cloth.'},
  {id:'berryband',kind:'gear',name:'Mulberry Kerchief',profession:'Tailor',xp:10,rarity:'Common',
    slot:'accessories',colors:[0x9b2860,0xffb4a2,0xe86886],cost:{Cotton:1,Berries:2},
    desc:'Dye cotton with berries and tie the ends in a side knot.'},
  {id:'clovercap',kind:'gear',name:'Clover Cap',profession:'Tailor',xp:10,rarity:'Common',
    slot:'head',colors:[0x477947,0x274136,0xe6d269],cost:{Cotton:2,Wildflowers:1},
    desc:'Pin a yellow clover to the brim of a soft green cap.'},
  {id:'reedwraps',kind:'gear',name:'Reed Wraps',profession:'Tailor',xp:10,rarity:'Common',
    slot:'hands',colors:[0x98703e,0x566541,0xe7d090],cost:{Flax:1,Roots:2},
    desc:'Cross linen ribbons over olive cuffs.'},
  {id:'mosscoat',kind:'gear',name:'Moss Doublet',profession:'Tailor',xp:12,rarity:'Uncommon',
    slot:'chest',colors:[0x347362,0x1f383c,0xffc164],cost:{Cloth:2,Flax:1},
    desc:'Sew a fitted green jacket with two rows of brass buttons.'},
  {id:'checktrews',kind:'gear',name:'Heather Plaid',profession:'Tailor',xp:12,rarity:'Uncommon',building:'tailor',
    slot:'legs',colors:[0x45344e,0x734975,0xd095b5],cost:{Cloth:2,Berries:2,Wildflowers:2},
    desc:'Weave rose and plum checks into a pair of wool trousers.'},
  {id:'marshhat',kind:'gear',name:'Reed Sunhat',profession:'Tailor',xp:15,rarity:'Uncommon',building:'tailor',requires:15,
    slot:'head',colors:[0xe6b15a,0x8d522c,0x195b64],cost:{Flax:3,Roots:2,Seaweed:2},
    desc:'Braid a wide straw brim around a teal hatband.'},
  {id:'epaulettes',kind:'gear',name:'Gold Epaulettes',profession:'Tailor',xp:15,rarity:'Rare',building:'tailor',requires:15,
    slot:'shoulders',colors:[0x792637,0x56203a,0xfbc660],cost:{Cloth:2,Gold:1,'Copper wire':1},
    desc:'Loop a fringe of gold cord along velvet shoulders.'},
  {id:'fleeceboots',kind:'gear',name:'Snowfield Boots',profession:'Tailor',xp:15,rarity:'Rare',building:'tailor',requires:40,
    slot:'feet',colors:[0x8b5334,0xf6ebd2,0xdfbe92],cost:{Leather:2,'Winter hide':1,Flax:1},
    desc:'Turn soft fleece out over tall chestnut boots.'},
  {id:'frostcollar',kind:'gear',name:'Ermine Ruff',profession:'Tailor',xp:15,rarity:'Rare',building:'tailor',requires:40,
    slot:'accessories',colors:[0xedebdf,0x465479,0xfffbef],cost:{'Winter hide':1,Cloth:2,Pearls:1},
    desc:'Gather winter fur into a high white collar with a blue lining.'},
  {id:'bloomcoat',kind:'gear',name:'Rose Court Coat',profession:'Tailor',xp:20,rarity:'Epic',building:'tailor',level:2,requires:80,
    slot:'chest',colors:[0x992d43,0x471d34,0xffedbb],cost:{Cloth:4,'Enchanted plants':2,Gold:1,'Coral fragments':2},
    desc:'Sew ivory braid across a rose-red dress coat.'},
  {id:'duskcape',kind:'gear',name:'Nightfall Cape',profession:'Tailor',xp:20,rarity:'Legendary',building:'tailor',level:2,requires:80,
    slot:'back',colors:[0x343573,0x271937,0xbcceff],cost:{'Storm feathers':3,'Sky crystals':2,Silver:1,Cloth:3},
    desc:'Stitch a silver border onto a midnight-blue cape.'},
];

export const gearSlots:Record<string,string> = {
  hood:'head', goggles:'head', vest:'chest', cuirass:'chest',
  pads:'shoulders', pauldrons:'shoulders', gloves:'hands', gauntlets:'hands',
  trousers:'legs', greaves:'legs', boots:'feet', crampons:'feet',
  pack:'back', cape:'back', scarf:'accessories', charm:'accessories',
  ...Object.fromEntries(benchPatterns.map(r=>[r.id,r.slot])),
};

function pattern(id:string,profession:'Blacksmith'|'Tailor',level:0|1|2=0,requires=0,lodge?:BeastId):Recipe {
  const s=stitchById(id)!;
  const rarity:Rarity=s.tier===1?'Common':s.tier===2?'Uncommon':s.tier===3?'Rare':'Epic';
  return {id:'stitch-'+id,stitchId:id,name:s.name,kind:'stitch',profession,rarity,cost:s.cost,
    xp:s.tier<=2?10:20,building:level?(profession==='Tailor'?'tailor':'smith'):undefined,
    level,requires,lodge,desc:s.goal+' Unlock all four cosmetic pieces for the squad.'};
}

export const recipes:Recipe[] = [
  pattern('01','Tailor'),pattern('02','Blacksmith'),
  pattern('06','Blacksmith',1,15,'thornback'),pattern('07','Tailor',1,40,'frostfang'),
  pattern('08','Blacksmith',2,80,'stonemaw'),pattern('15','Tailor',1,15),
  pattern('16','Blacksmith',1,40),pattern('17','Tailor',1,40),
  pattern('18','Blacksmith',1,40),pattern('19','Tailor',2,80),
  pattern('26','Blacksmith',2,150),pattern('28','Blacksmith',2,80),

  // First batches use hand tools. A mill or foundry improves later yields.
  {id:'planks',kind:'refine',name:'Planks',profession:'Carpenter',xp:10,rarity:'Common',
    cost:{Timber:4},output:{Planks:3},desc:'Saw construction boards for the Warcamp.'},
  {id:'ingot',kind:'refine',name:'Iron ingot',profession:'Blacksmith',xp:15,rarity:'Uncommon',
    cost:{'Iron ore':2,Coal:2},output:{'Iron ingot':4},desc:'Smelt a batch of iron for tools and armor.'},
  {id:'copper',kind:'refine',name:'Copper wire',profession:'Engineer',xp:10,rarity:'Uncommon',
    cost:{Copper:2},output:{'Copper wire':4},desc:'Draw soft wire for equipment and fittings.'},
  {id:'oil',kind:'refine',name:'Fish oil',profession:'Alchemist',xp:10,rarity:'Common',
    cost:{Fish:2},output:{'Fish oil':3},desc:'Render oil for tonics and workshop maintenance.'},
  {id:'leather',kind:'refine',name:'Leather',profession:'Tailor',xp:12,rarity:'Uncommon',
    cost:{'Damaged equipment':2},output:{Leather:3},desc:'Strip and restore the sound leather panels.'},
  {id:'cloth',kind:'refine',name:'Cloth',profession:'Tailor',xp:10,rarity:'Common',
    cost:{Cotton:2},output:{Cloth:3},desc:'Weave bolts of cotton for clothing and field packs.'},
  {id:'gearbox',kind:'refine',name:'Gearbox',profession:'Engineer',xp:15,rarity:'Uncommon',building:'workshop',
    cost:{Gears:2,'Mechanical components':1,'Scrap metal':3},output:{Gearbox:2},desc:'Fit salvaged gears into two sealed housings.'},
  {id:'lens',kind:'refine',name:'Crystal lens',profession:'Engineer',xp:20,rarity:'Epic',building:'lab',requires:40,
    cost:{'Rare crystals':1,Silver:1,'Fish oil':1},output:{'Crystal lens':2},desc:'Grind and silver two lenses. Build the Research laboratory at 40 Architect XP. The recipe opens at 40 Engineer XP.'},

  {id:'axe',kind:'tool',name:'Forester’s axe',profession:'Blacksmith',xp:15,rarity:'Common',
    cost:{Timber:2,Stone:3},desc:'Mill Grove yields +2 common and +1 uncommon materials.'},
  {id:'pick',kind:'tool',name:'Prospector’s pickaxe',profession:'Blacksmith',xp:15,rarity:'Common',
    cost:{Timber:2,'Scrap metal':3},desc:'Copper Cut yields +2 common and +1 uncommon materials.'},
  {id:'rod',kind:'tool',name:'Willow fishing rod',profession:'Carpenter',xp:15,rarity:'Common',
    cost:{Timber:3},desc:'East Bridge yields +2 common and +1 uncommon materials.'},
  {id:'sickle',kind:'tool',name:'Harvesting sickle',profession:'Blacksmith',xp:15,rarity:'Common',
    cost:{Timber:1,'Scrap metal':2},desc:'Sorrel’s Garden yields +2 common and +1 uncommon materials.'},
  {id:'salvage',kind:'tool',name:'Salvage tools',profession:'Engineer',xp:15,rarity:'Common',
    cost:{'Scrap metal':4},desc:'Breaker’s Yard yields +2 common and +1 uncommon materials.'},
  {id:'hammer',kind:'tool',name:'Repair hammer',profession:'Engineer',xp:15,rarity:'Uncommon',building:'workshop',requires:15,
    cost:{Hardwood:2,'Iron ingot':2,'Copper wire':1},desc:'+1 Scrap metal from each expedition.'},
  {id:'kit',kind:'tool',name:'Monster harvesting kit',profession:'Blacksmith',xp:20,rarity:'Uncommon',building:'smith',requires:15,
    cost:{Leather:2,'Iron ingot':4,Flax:1},desc:'+1 of each lodge material after a successful hunt.'},

  {id:'stew',kind:'meal',name:'Woodland stew',profession:'Cook',xp:10,rarity:'Common',
    cost:{Mushrooms:2,Roots:1},desc:'Spend less stamina sprinting on your next hunt.'},
  {id:'bread',kind:'meal',name:"Traveler's bread",profession:'Cook',xp:10,rarity:'Common',
    cost:{Roots:2,Berries:1},desc:'Double the common cargo on one expedition.'},
  {id:'medicine',kind:'meal',name:'Herbal medicine',profession:'Alchemist',xp:10,rarity:'Common',
    cost:{'Medicinal herbs':2},desc:'Automatically recover health when hurt on a hunt.'},
  {id:'tea',kind:'meal',name:'Frostberry tea',profession:'Cook',xp:12,rarity:'Uncommon',requires:15,
    cost:{Berries:2,Wildflowers:1},desc:'Resist the cold of Frostfang’s breath.'},
  {id:'tonic',kind:'meal',name:'Emberroot tonic',profession:'Alchemist',xp:15,rarity:'Uncommon',building:'alchemist',
    cost:{Roots:2,'Fish oil':1,Wildflowers:1},desc:'Halve the travel time of one Emberdrake expedition.'},
  {id:'energy',kind:'meal',name:'Energy potion',profession:'Alchemist',xp:15,rarity:'Uncommon',building:'alchemist',requires:15,
    cost:{Seaweed:2,Berries:2,'Medicinal herbs':1},desc:'Recover stamina faster on your next hunt.'},
  {id:'elixir',kind:'meal',name:'Protective elixir',profession:'Alchemist',xp:20,rarity:'Rare',building:'alchemist',level:2,requires:40,
    cost:{'Enchanted plants':1,'Fish oil':1,'Medicinal herbs':2},desc:'Take less damage from beasts on your next hunt.'},
  {id:'repair',kind:'meal',name:'Repair kit',profession:'Engineer',xp:12,rarity:'Common',
    cost:{'Scrap metal':2,'Fish oil':1},desc:'Halve travel time on one expedition.'},
  {id:'supply',kind:'meal',name:'Field supply pack',profession:'Tailor',xp:12,rarity:'Uncommon',
    cost:{'Abandoned supplies':2,Cloth:1},desc:'+1 special cargo on one expedition.'},
  {id:'feast',kind:'meal',name:'Companion feast',profession:'Cook',xp:20,rarity:'Rare',requires:40,
    cost:{Fish:3,Mushrooms:2,Roots:2,Salt:1},desc:'Your party takes less damage on the next hunt.'},

  {id:'smith',kind:'build',name:'Blacksmith',profession:'Architect',xp:15,rarity:'Common',
    cost:{Stone:4},desc:'Forge armor and advanced tools. Level 2 opens the Stormwing Armor pattern.'},
  {id:'tailor',kind:'build',name:'Tailor',profession:'Architect',xp:15,rarity:'Common',
    cost:{Timber:4,Cotton:2},desc:'Sew clothing and capes. Level 2 opens the Nightfall Cape pattern.'},
  {id:'workshop',kind:'build',name:'Workshop',profession:'Architect',xp:15,rarity:'Common',
    cost:{'Scrap metal':4,Timber:4},desc:'Fit expedition vehicles. Level 2 opens the Tidebreaker Keel and Stormwing Fins plans.'},
  {id:'alchemist',kind:'build',name:'Alchemist',profession:'Architect',xp:15,rarity:'Common',
    cost:{Stone:3,'Medicinal herbs':3},desc:'Brew potions and tonics. Level 2 opens the Protective elixir recipe.'},
  {id:'mill',kind:'build',name:'Lumber mill',profession:'Carpenter',xp:15,rarity:'Common',
    cost:{Timber:5},desc:'Cut more planks from the same timber.'},
  {id:'foundry',kind:'build',name:'Foundry',profession:'Architect',xp:15,rarity:'Uncommon',
    cost:{Stone:6,Coal:2},desc:'Produce more iron ingots and copper wire from each batch of ore.'},
  {id:'warehouse',kind:'build',name:'Warehouse',profession:'Carpenter',xp:15,rarity:'Uncommon',requires:15,
    cost:{Planks:5,Stone:4},desc:'+25 capacity for each material per level.'},
  {id:'barracks',kind:'build',name:'Barracks',profession:'Architect',xp:15,rarity:'Uncommon',requires:15,
    cost:{Planks:4,Cloth:3,Stone:4},desc:'+1 companion expedition slot per level.'},
  {id:'clinic',kind:'build',name:'Medical center',profession:'Architect',xp:15,rarity:'Uncommon',requires:15,
    cost:{Planks:3,'Medicinal herbs':4,Cloth:2},desc:'Improve the healing power of herbal medicine on Beast Hunts.'},
  {id:'training',kind:'build',name:'Training grounds',profession:'Carpenter',xp:15,rarity:'Uncommon',requires:15,
    cost:{Planks:4,Hardwood:2,'Abandoned supplies':2},desc:'Earn more profession XP from gathering, crafting and successful hunts.'},
  {id:'lab',kind:'build',name:'Research laboratory',profession:'Architect',xp:20,rarity:'Rare',requires:40,
    cost:{'Copper wire':3,Planks:4,Stone:5,Silver:1},desc:'Make crystal lenses and recover more special cargo on expeditions.'},
  {id:'hall',kind:'build',name:'Trophy hall',profession:'Carpenter',xp:20,rarity:'Rare',requires:40,
    cost:{Hardwood:4,Ironwood:1,Planks:4,Tusks:1},desc:'Bring home more of the beast’s primary material after a successful hunt.'},
  {id:'keep',kind:'build',name:'Grand Keep',profession:'Architect',xp:20,rarity:'Epic',requires:80,
    cost:{Stone:10,Planks:8,'Iron ingot':4,'Living stone':2,Gold:1},desc:'Shorten the wait before you can collect from a gathering point again.'},

  {id:'thornback',kind:'armor',name:'Thornback Armor',profession:'Blacksmith',xp:20,rarity:'Rare',building:'smith',
    cost:{Thornhide:8,'Iron ingot':12,'Forest resin':4,Leather:6},desc:'Resin-bound woodland plates. Take 10% less damage on hunts.'},
  {id:'frostfang',kind:'armor',name:'Frostfang Armor',profession:'Blacksmith',xp:20,rarity:'Epic',building:'smith',requires:40,
    cost:{'Winter hide':6,'Frost crystals':3,Fangs:2,Cloth:4},desc:'Fur under a mantle of ice. Take 10% less damage on hunts.'},
  {id:'stonemaw',kind:'armor',name:'Stonemaw Armor',profession:'Blacksmith',xp:20,rarity:'Legendary',building:'smith',level:2,requires:80,
    cost:{'Living stone':6,'Amber crystals':3,'Titan fragments':2,'Iron ingot':6},desc:'Basalt plates set with amber. Take 10% less damage on hunts.'},
  {id:'tidebreaker',kind:'armor',name:'Tidebreaker Armor',profession:'Blacksmith',xp:20,rarity:'Epic',building:'smith',requires:40,
    cost:{'Ocean scales':6,'Leviathan pearls':3,'Aquatic crystals':2,Leather:4},desc:'Overlapping sea scales. Take 10% less damage on hunts.'},
  {id:'emberdrake',kind:'armor',name:'Emberdrake Armor',profession:'Blacksmith',xp:20,rarity:'Legendary',building:'smith',level:2,requires:80,
    cost:{'Ember scales':8,'Volcanic crystals':4,'Fire-resistant hide':4,'Iron ingot':6},desc:'A lining of volcanic hide. Take 10% less damage on hunts.'},
  {id:'stormwing',kind:'armor',name:'Stormwing Armor',profession:'Blacksmith',xp:20,rarity:'Mythic',building:'smith',level:2,requires:150,
    cost:{'Storm feathers':10,'Sky crystals':6,'Ancient talons':4,Silver:2},desc:'Feathered scout armor. Take 10% less damage on hunts.'},

  {id:'rack',kind:'vehicle',name:'Oak Cargo Rack',profession:'Engineer',xp:15,rarity:'Uncommon',building:'workshop',
    cost:{Hardwood:2,Planks:3,'Scrap metal':3},desc:'20% shorter expeditions. Return with +2 Timber.'},
  {id:'ambulance',kind:'vehicle',name:'Field Infirmary',profession:'Engineer',xp:15,rarity:'Uncommon',building:'workshop',requires:15,
    cost:{'Vehicle parts':1,Cloth:3,'Abandoned supplies':3,'Copper wire':2},desc:'20% shorter expeditions. Return with +2 Medicinal herbs.'},
  {id:'banner',kind:'vehicle',name:'Tusk Standard',profession:'Engineer',xp:15,rarity:'Rare',building:'workshop',requires:15,
    cost:{Tusks:2,'Living bark':1,Cloth:2,Gold:1},desc:'20% shorter expeditions. Return with +2 Hardwood.'},
  {id:'tracks',kind:'vehicle',name:'Glacier Treads',profession:'Engineer',xp:20,rarity:'Epic',building:'workshop',requires:40,
    cost:{'Frost crystals':2,'Winter hide':2,Gearbox:1,'Vehicle parts':1},desc:'20% shorter expeditions. Return with +2 Iron ore.'},
  {id:'panels',kind:'vehicle',name:'Basalt Plating',profession:'Engineer',xp:20,rarity:'Epic',building:'workshop',requires:40,
    cost:{'Living stone':3,'Iron crystals':2,'Iron ingot':4},desc:'20% shorter expeditions. Return with +2 Stone.'},
  {id:'recovery',kind:'vehicle',name:'Amber Winch',profession:'Engineer',xp:20,rarity:'Epic',building:'workshop',requires:40,
    cost:{'Amber crystals':2,Gearbox:2,'Copper wire':3,'Mechanical components':2},desc:'20% shorter expeditions. Return with +2 Scrap metal.'},
  {id:'maritime',kind:'vehicle',name:'Tidebreaker Keel',profession:'Engineer',xp:20,rarity:'Legendary',building:'workshop',level:2,requires:80,
    cost:{'Ocean scales':3,'Rare ocean crystals':1,'Coral fragments':2,Ironwood:2},desc:'20% shorter expeditions. Return with +2 Fish.'},
  {id:'aviation',kind:'vehicle',name:'Stormwing Fins',profession:'Engineer',xp:20,rarity:'Legendary',building:'workshop',level:2,requires:80,
    cost:{'Storm feathers':3,'Sky crystals':2,'Crystal lens':1,'Vehicle parts':2},desc:'20% shorter expeditions. Return with +2 Wildflowers.'},

  // Individual wardrobe pieces change appearance only.
  {id:'hood',kind:'gear',name:'Woodcutter’s Hood',profession:'Tailor',xp:10,rarity:'Common',
    cost:{Cloth:2,Flax:1},desc:'Head · A soft hood for mornings in the grove.'},
  {id:'goggles',kind:'gear',name:'Copper Goggles',profession:'Engineer',xp:15,rarity:'Epic',building:'workshop',
    cost:{'Copper wire':2,'Crystal lens':2,Leather:1},desc:'Head · Crystal lenses in a copper frame.'},
  {id:'vest',kind:'gear',name:'Leather Vest',profession:'Tailor',xp:12,rarity:'Uncommon',building:'tailor',
    cost:{Leather:3,Cloth:1},desc:'Chest · Salvaged leather with a cotton lining.'},
  {id:'cuirass',kind:'gear',name:'Amber Cuirass',profession:'Blacksmith',xp:20,rarity:'Epic',building:'smith',requires:40,
    cost:{'Amber crystals':2,'Iron ingot':4,Leather:2},desc:'Chest · An amber breastplate on leather straps.'},
  {id:'pads',kind:'gear',name:'Bark Pads',profession:'Tailor',xp:12,rarity:'Rare',building:'tailor',
    cost:{'Living bark':2,Leather:2},desc:'Shoulders · Layered bark from Thornback’s back.'},
  {id:'pauldrons',kind:'gear',name:'Tusk Pauldrons',profession:'Blacksmith',xp:15,rarity:'Rare',building:'smith',requires:15,
    cost:{Tusks:2,'Iron ingot':3,Thornhide:2},desc:'Shoulders · Matching plates edged in ivory.'},
  {id:'gloves',kind:'gear',name:'Flax Gloves',profession:'Tailor',xp:10,rarity:'Common',
    cost:{Flax:2},desc:'Hands · Fine linen gloves woven by hand.'},
  {id:'gauntlets',kind:'gear',name:'Ember Gauntlets',profession:'Blacksmith',xp:20,rarity:'Legendary',building:'smith',level:2,requires:40,
    cost:{'Ember scales':2,'Fire-resistant hide':2,'Volcanic crystals':1},desc:'Hands · Volcanic crystal set into scales.'},
  {id:'trousers',kind:'gear',name:'Trail Trousers',profession:'Tailor',xp:10,rarity:'Common',
    cost:{Cloth:2,Cotton:1},desc:'Legs · A light cut for the woodland trails.'},
  {id:'greaves',kind:'gear',name:'Stone Greaves',profession:'Blacksmith',xp:15,rarity:'Epic',building:'smith',requires:40,
    cost:{'Living stone':2,'Iron crystals':1,Leather:2},desc:'Legs · Slabs of living stone bound in leather.'},
  {id:'boots',kind:'gear',name:'Ranger Boots',profession:'Tailor',xp:10,rarity:'Uncommon',building:'tailor',
    cost:{Leather:2,Flax:1},desc:'Feet · Trail boots laced with flax cord.'},
  {id:'crampons',kind:'gear',name:'Ice Crampons',profession:'Blacksmith',xp:15,rarity:'Epic',building:'smith',requires:40,
    cost:{Fangs:2,'Iron ingot':2,Leather:1},desc:'Feet · Frostfang’s teeth beneath iron soles.'},
  {id:'pack',kind:'gear',name:'Canvas Pack',profession:'Tailor',xp:15,rarity:'Uncommon',building:'tailor',requires:15,
    cost:{Cloth:3,Leather:1,'Abandoned supplies':2},desc:'Back · A canvas daypack with salvaged straps.'},
  {id:'cape',kind:'gear',name:'Stormwing Cape',profession:'Tailor',xp:20,rarity:'Mythic',building:'tailor',level:2,requires:80,
    cost:{'Storm feathers':5,'Ancient talons':2,Cloth:4,Gold:1},desc:'Back · A feather mantle with a talon clasp.'},
  {id:'scarf',kind:'gear',name:'Wool Scarf',profession:'Tailor',xp:15,rarity:'Rare',building:'tailor',requires:15,
    cost:{'Winter hide':2,Cloth:1},desc:'Accessories · A winter scarf trimmed in wolf fur.'},
  {id:'charm',kind:'gear',name:'Pearl Charm',profession:'Tailor',xp:15,rarity:'Rare',building:'tailor',requires:40,
    cost:{Pearls:2,Silver:1,Flax:1},desc:'Accessories · A freshwater pearl on a silver loop.'},
  ...benchPatterns,
];

/** Both tables use the ordinary crafting ledger. Keep each lesson first,
 * then show wearable patterns before supplies and building upgrades. */
export function benchRecipes(station:'smith'|'tailor'):Recipe[] {
  const smith=station==='smith';
  const profession=smith?'Blacksmith':'Tailor';
  const priority=(r:Recipe)=>r.supplied?0:r.kind==='gear'||r.kind==='stitch'?1:r.kind==='armor'?2:r.kind==='build'?4:3;
  return recipes.filter(r=>r.profession===profession || r.id===station ||
    (smith && ['goggles','copper','lens'].includes(r.id)))
    .sort((a,b)=>priority(a)-priority(b)||(a.requires??0)-(b.requires??0)||Number(!!a.building)-Number(!!b.building));
}
