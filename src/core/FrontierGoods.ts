import type { Rarity } from './Recipes';

function good(name:string, kg:number, value:number, color:number, rarity:Rarity, source:string) {
  return {name,kg,value,color,rarity,source};
}

/** Unit mass is used for both backpacks and transport. Value only counts on delivery. */
export const GOODS = {
  timber:  good('Timber',           3,   5,0xcf9358,'Common',   'Woodland deposits'),
  iron:    good('Iron ore',         4,  10,0x9ab3c1,'Common',   'Ore seams'),
  supplies:good('Lost supplies',    3,  15,0xaaca74,'Common',   'Salvage near HQ'),
  parts:   good('Mechanical parts', 4,  25,0xe58245,'Uncommon', 'Salvage and wrecks'),
  herbs:   good('Medicinal herbs',  1,  10,0x77cf78,'Common',   'Deposits and Spitters'),
  amber:   good('Fire amber',       2,  55,0xffae39,'Rare',     'Deposits, Stormwing, Stonemaw'),
  pearl:   good('Moon pearl',       1,  60,0xf4deff,'Rare',     'Ancient ruins and Tidebreaker'),
  crystal: good('Frost crystal',    3,  75,0x6ddfff,'Rare',     'Deposits and Frostfang'),
  ore:     good('Silver ore',       4,  35,0xd4e4f8,'Uncommon', 'Ore seams and Burrowers'),
  silk:    good('Ghost silk',       1,  30,0xe9c9f5,'Uncommon', 'Nests and Stormwing'),
  chitin:  good('Chitin',           2,  20,0xff7d2b,'Uncommon', 'Razorbugs and Burrowers'),
  resin:   good('Hive resin',       2,  30,0xf2ba48,'Uncommon', 'Nests, Razorbugs, Spitters, Broodmother'),
  shell:   good('Iron shell',       5,  65,0x79b7c9,'Rare',     'Ironclaw and Broodmother'),
  claw:    good('Sickle claw',      3,  85,0xe4ebc5,'Rare',     'Ironclaw'),
  hide:    good('Monster hide',     4,  50,0xc57e4c,'Rare',     'Thornback, Frostfang, Night Stalker'),
  tusk:    good('Crown tusk',       4, 100,0xffe0aa,'Epic',     'Thornback'),
  bark:    good('Living bark',      3,  45,0xa5ce64,'Rare',     'Thornback and Night Stalker'),
  fragment:good('Titan fragment',   6, 150,0xff924e,'Epic',     'Stonemaw, Tidebreaker, Worldbreaker'),
  relic:   good('Ancient relic',    8, 500,0xffd458,'Legendary','Ancient ruins and Worldbreaker'),
  heart:   good('Titan heart',     10,1000,0xff5850,'Mythic',   'Titans and Broodmother'),
};
export type Good = keyof typeof GOODS;
export type Cargo = Partial<Record<Good,number>>;
export const GOODS_IDS = Object.keys(GOODS) as Good[];

export function cargoMass(c:Cargo) {
  let kg=0;
  for(const key in c)kg+=(c[key as Good]??0)*GOODS[key as Good].kg;
  return kg;
}
export function cargoValue(c:Cargo) {
  let score=0;
  for(const key in c)score+=(c[key as Good]??0)*GOODS[key as Good].value;
  return score;
}
