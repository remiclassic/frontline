import { DEFAULT_BATTLE, type BattleConfig } from '../config';
import { GOODS, cargoValue, type Good, type Cargo } from '../core/FrontierGoods';
import { MAPS } from '../world/maps';
import type { ModeRules } from './Modes';
import type { FrontierCommission } from '../core/FrontierCommission';

export const THREATS=['Recruit','Scout','Veteran','Elite','Nightmare','Cataclysm','Extinction'];
export const PHASES=['First light','Rising danger','Great migration','Titan encounter','Final extraction'];
export const EXITS={hq:'HQ depot',airship:'Airship dock',convoy:'Supply convoy',lift:'Sky lift'};
export const OPERATIONS={
  resource:{name:'Resource Wars',brief:'Raid nests and bring down the titan. The army that extracts the most value wins.'},
  titan:{name:'Titan Hunt',brief:'Stonemaw is already awake. Bring back hearts and fragments for triple value before Worldbreaker rises.'},
  crystal:{name:'Crystal Rush',brief:'Frost crystals and fire amber count triple. Working a vein alerts the whole pack.'},
  relic:{name:'Ancient Relic Hunt',brief:'Search scattered ruins for relics and moon pearls. Both count triple at extraction.'},
  infestation:{name:'Monster Infestation',brief:'Empty the nests to stop new broods. Chitin, resin and ghost silk count triple.'},
  lost:{name:'Lost Expedition',brief:'Find the missing caravan. Lost supplies, medicinal herbs and silk count fivefold.'},
  salvage:{name:'Kingdom Salvage',brief:'Recover wreckage and raid workshops. Parts, iron and silver ore count fivefold.'},
  hold:{name:'Hold the Kingdom',brief:'Guard the airship dock. Deliver timber or iron to repair it. A fallen keep forfeits victory.'},
  siege:{name:'Siege of the Beasts',brief:'Breach the collapsing courtyards. Relics and living bark from the keep count triple.'},
  leviathan:{name:'Leviathan Expedition',brief:'Comb the southern shore for moon pearls and face Tidebreaker. Pearls and titan hearts count triple.'},
  night:{name:'The Long Night',brief:'Extract early or face the night packs. At dusk, relics surface and hides and tusks count triple.'},
  royal:{name:'Royal Expedition',brief:'Deliver a crown tribute of crystal, relic and titan spoils for a 1,500 point bonus.'},
};
export type FrontierMode=keyof typeof OPERATIONS;

/** The first choice is the suggested pairing in the expedition book.
 * Keep the original options available for veterans and campaign orders. */
const recommended:Record<FrontierMode,string[]>={
  resource:['hollowlands','ironwood','twinfang','dreadmarsh','emberfall'],
  titan:['hollowlands','twinfang','frostbite'],
  crystal:['emberfall','frostbite'],
  relic:['ashwick','emberfall','hollowlands','dreadmarsh','greywatch'],
  infestation:['hollowlands','dreadmarsh','blackhammer'],
  lost:['ironwood','frostbite','hollowlands','briarwood'],
  salvage:['blackhammer','ashwick','shattered','ravenspike'],
  hold:['twinfang','kingsfall'],
  siege:['kingsfall'],
  leviathan:['shattered','dreadmarsh'],
  night:['dreadmarsh','ashwick','hollowlands','mourning'],
  royal:['kingsfall','ironwood','emberfall','hollowlands'],
};
export function regionsFor(mode:FrontierMode){
  const legacy=mode==='leviathan'?['coast']:mode==='siege'||mode==='hold'?['oakheart','frostwatch','sunstone']:
    ['valley','frost','oakheart','coast','jungle','alpine','iron','dust'];
  return [...recommended[mode],...legacy];
}
export const orders:Record<FrontierMode,Good[]>={
  resource:[],titan:['heart','fragment'],crystal:['crystal','amber'],relic:['relic','pearl'],
  infestation:['chitin','resin','silk'],lost:['supplies','herbs','silk'],salvage:['parts','iron','ore'],
  hold:['timber','iron'],siege:['relic','bark'],leviathan:['pearl','heart'],night:['hide','tusk'],
  royal:['crystal','relic','fragment','heart']
};
export function unitValue(mode:FrontierMode,id:Good,nightfall:boolean){
  const boost=!orders[mode].includes(id)||mode==='hold'||mode==='royal'||mode==='night'&&!nightfall?1:
    mode==='salvage'||mode==='lost'?5:3;
  return GOODS[id].value*boost;
}
export const tribute=(c:Cargo)=>Number(!!c.crystal)+Number(!!c.relic)+Number(!!(c.fragment||c.heart));
export interface FrontierOrder {
  commission?:FrontierCommission;
  mode:FrontierMode;
  map:string;
  minutes:number;
  teamSize:number;
  difficulty:number;
  team:number;
  population?:50|100|200|300|500;
}
export const defaultFrontier:FrontierOrder={mode:'resource',map:'valley',minutes:30,teamSize:12,difficulty:2,team:0};
export function frontierBattle(o:FrontierOrder):BattleConfig {
  // Like solo hunts, use the base free-roaming battlefield layout. The
  // expedition supplies all objectives, reinforcements and the verdict.
  const climate=recommended[o.mode].includes(o.map)?MAPS[o.map]?.weather:undefined;
  return {...DEFAULT_BATTLE,map:o.map,mode:'tdm',teamSize:o.teamSize,minutes:o.minutes,events:false,
    factions:o.commission?[o.commission.realm.faction,o.commission.realm.rival]:DEFAULT_BATTLE.factions,
    time:o.mode==='night'?'sunset':climate?.time??'afternoon',weather:climate?.default??'clear',
    hazards:o.map==='emberfall',
    difficulty:o.difficulty<2?'casual':o.difficulty>4?'veteran':'normal',
    tickets:Math.ceil(o.minutes*(7.5-o.difficulty*.78)*Math.min(1.7,o.teamSize/12)),
    switching:'off',layer:'standard',pace:'arcade',transport:'recovery'};
}

export const frontierRules:ModeRules={
  objectives:()=>[], canCapture:()=>false, spawnCost:()=>1,
  tick:(m,dt)=>m.frontier!.update(dt),
  focus:(m,t,s)=>s?m.frontier!.destination(s):m.frontier!.exitFor(t,m.player.pos).pos,
  status:m=>PHASES[m.frontier!.phase],
  verdict:m=>m.frontier!.verdict(),
};

export interface Contract {
  title:string; target:number; xp:number; amount:(cargo:Cargo)=>number;
}

export function contracts(o:FrontierOrder,rand:()=>number):Contract[] {
  const level=Math.floor(o.difficulty/2);
  const count=(title:string,target:number,xp:number,...ids:Good[]):Contract=>({
    title,target,xp,amount:c=>ids.reduce((n,k)=>n+(c[k]??0),0)
  });
  const primary:Contract=o.mode==='resource'?{title:'Extract value',target:450+level*250,xp:15+level*5,amount:cargoValue}:
    o.mode==='royal'?{title:'Crown tribute',target:3,xp:65,amount:tribute}:
    count(OPERATIONS[o.mode].name,['titan','siege','relic'].includes(o.mode)?1:3+level,30+level*5,...orders[o.mode]);
  const options=[
    count('Relics from ruins',1,30,'relic'),
    count('Crystal haul',2+level,20,'crystal','amber'),
    count('Hive samples',3+level,16,'chitin','resin','silk'),
    count('Supply run',2+level,14,'supplies','herbs'),
    count('Salvage crew',2+level,18,'iron','parts'),
    count('Trophy hunt',1+level,30,'tusk','hide','bark'),
    count('Ironclaw plates',1+level,24,'shell','claw'),
    count('Silver & pearls',2+level,20,'ore','pearl'),
    count('Titan spoils',1,45,'fragment','heart'),
    count('Timber & bark',3+level,15,'timber','bark'),
    {title:'Different materials',target:5+level,xp:16,amount:(c:Cargo)=>Object.values(c).filter(Boolean).length},
    {title:'Rare cargo value',target:250+level*150,xp:24,amount:(c:Cargo)=>Object.entries(c).reduce((n,[k,q])=>{
      const v=GOODS[k as Good].value;return n+(v>=50?v*q:0);
    },0)},
  ];
  const roll=()=>options.splice(Math.floor(rand()*options.length),1)[0];
  return [primary,roll(),roll(),roll()];
}
