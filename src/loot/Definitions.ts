import { arsenalItem, type Family } from '../core/Arsenal';
import type { Item, Kind, Slot } from './Types';
import type { PowerId } from '../sim/Powers';

export const SCORCH_DURATION = 3;

export const UPGRADED_DEVICES:Record<PowerId,string>={
  mending:'Medic drone · Your healing field follows you on foot.',
  echo:'Survey drone · Scans for new contacts around you every second.',
  roots:'Thorn beacon · Catches new arrivals in the original field every half second.',
  bramble:'Repair drone · Restores 32 hull per second to a nearby allied vehicle within 10 m.',
  spring:'Courier drone · Restores 15% reserve ammo to you and squadmates within 8 m on cast.',
  veil:'Cloak drone · Extends concealment to quiet squadmates on foot within 8 m.',
  grapple:'Wind harness · Cushion the landing with 12 shield.',
  sentry:'Twin lens · Pulse a second nearby foe.',
  bulwark:'Ward relay · Mend 3 health per second in cover.',
  rally:'Banner drone · The rally follows you on foot.',
  recall:'Lifeline · Rescue one nearby downed squadmate too.',
  tracker:'Scout drone · The tracker follows you on foot.',
  jammer:'Static beacon · Interfere with new arrivals too.',
  cache:'Supply drone · Follow you on foot.'
};

/** Shield and cargo use points and kg. All other values are percentages. */
export const STAT_LABELS = {
  dmg:'Damage', rpm:'Fire rate', mag:'Capacity', reload:'Reload speed', accuracy:'Accuracy',
  recoil:'Stability', range:'Reach', reserve:'Reserves', handling:'Handling', crit:'Critical chance',
  critPower:'Critical damage', armorDamage:'Armor damage', shieldDamage:'Shield damage', penetration:'Penetration',
  ember:'Ember damage', frost:'Frost chance', shock:'Shock chance',
  weakpoint:'Weak points', beast:'Beast damage', armor:'Damage resistance', shield:'Shield',
  health:'Effective health', environment:'Hazard resistance', carry:'Carry capacity',
  speed:'Movement', stamina:'Endurance', healing:'Healing', repair:'Repairs',
  duration:'Ability duration', cooldown:'Cooldown reduction', skillPower:'Ability strength', radius:'Ability radius',
  vehiclePower:'Vehicle power', vehicleSpeed:'Vehicle speed', vehicleArmor:'Vehicle resistance',
  vehicleVelocity:'Aircraft projectile speed',
  mechPower:'Mech power', mechSpeed:'Mech mobility', mechArmor:'Mech resistance'
};
export type Stat = keyof typeof STAT_LABELS;
export type Bonuses = Partial<Record<Stat,number>>;
export type Element = 'ember'|'frost'|'shock';
export const STAT_DETAILS:Partial<Record<Stat,string>> = {
  critPower:'Adds to the 150% damage of a critical hit. Pair with critical chance.',
  armorDamage:'Bonus against plated beast parts, vehicle hulls and unshielded Colossus parts.',
  shieldDamage:'Bonus against the Colossus shield and targets under its protection.',
  penetration:'Adds damage against both armor and shields.',
  ember:'Scorch for 3s. Your next hits on that target deal more damage and refresh the effect.',
  frost:'Chance to slow infantry or walking beasts by 45% for 2s.',
  shock:'Chance to suppress infantry and reveal the target to your team for 4s.',
  health:'Increases the damage your health bar can take after shields break.',
  environment:'Reduces incoming damage from wildlife and environmental hazards.',
  carry:'Extra cargo space in your Frontier pack.'
};
export const STATS = Object.keys(STAT_LABELS) as Stat[];
export const MAX_UPGRADE = 5;
export const SPEC_CAP = 5;
export const LEVEL_CAP = 50;

/** Hard limits after summing an entire build. Also bound negative trade-offs. */
export const STAT_CAPS:Record<Stat,number> = {
  dmg:30, rpm:20, mag:40, reload:32, accuracy:40, recoil:40, range:30, reserve:65, handling:30,
  critPower:40, armorDamage:35, shieldDamage:40, penetration:20, ember:20, frost:30, shock:35,
  crit:18, weakpoint:40, beast:55, armor:22, shield:28, speed:13, stamina:36, healing:55, repair:55,
  health:20, environment:30, carry:20,
  duration:38, cooldown:30, skillPower:50, radius:40,
  vehiclePower:25, vehicleSpeed:16, vehicleArmor:20, vehicleVelocity:16, mechPower:25, mechSpeed:16, mechArmor:20
};

export const RARITIES = [
  {name:'Common',    color:'#c3c7c8', icon:'◇', rolls:0},
  {name:'Uncommon',  color:'#76dc93', icon:'△', rolls:1},
  {name:'Rare',      color:'#6abaff', icon:'◆', rolls:2},
  {name:'Epic',      color:'#cb93ff', icon:'✦', rolls:3},
  {name:'Legendary', color:'#ff9b4d', icon:'★', rolls:3},
  {name:'Exotic',    color:'#ff6366', icon:'✹', rolls:4},
  {name:'Mythic',    color:'#ffdc5a', icon:'♛', rolls:4}
];
/** Weights out of 10,000. Mythics only enter the random pool on high-risk runs. */
export const RARITY_WEIGHTS = [
  [5100, 3000, 1450, 370, 65, 15, 0],
  [3400, 3300, 2320, 800, 150, 30, 0],
  [1200, 3000, 3400, 1800, 500, 90, 10],
  [500, 2200, 3650, 2450, 990, 180, 30]
];

interface Maker {
  name:string; icon:string; color:string; prefix:string; description:string; focus:Stat[]; chime:number;
  element:Element;
}
export const MAKERS:Record<string,Maker> = {
  ironroot:{name:'Ironroot Industries',icon:'⬢',color:'#ed8542',prefix:'Cinder',chime:196,
    description:'Forged bronze with blackened edges. Favours power and protection.',
    element:'ember',focus:['dmg','armor','weakpoint','mechPower','vehiclePower','penetration']},
  foxfire:{name:'Foxfire Arms',icon:'⌁',color:'#63dccc',prefix:'Swift',chime:440,
    description:'A light, swept profile for mobile scouts.',
    element:'frost',focus:['speed','handling','accuracy','mechSpeed','vehicleSpeed']},
  stonepaw:{name:'Stonepaw Engineering',icon:'▥',color:'#a9b3cd',prefix:'Cairn',chime:174.61,
    description:'Slate ceramic plates and reinforced seams for the front line.',
    element:'frost',focus:['armor','shield','mag','mechArmor','vehicleArmor','armorDamage']},
  thunderforge:{name:'Thunderforge',icon:'ϟ',color:'#ffcb50',prefix:'Tempest',chime:293.66,
    description:'High-output field equipment marked with yellow chevrons.',
    element:'shock',focus:['crit','rpm','dmg','mechPower','vehiclePower','critPower']},
  hollowtech:{name:'Hollowtech',icon:'◎',color:'#cf99fa',prefix:'Wisp',chime:493.88,
    description:'Violet filaments amplify the wearer’s field abilities.',
    element:'shock',focus:['shield','skillPower','radius','duration','crit','shieldDamage']},
  wildfang:{name:'Wildfang Arsenal',icon:'⋀',color:'#b0d973',prefix:'Briar',chime:246.94,
    description:'Ridged horn and woven hide from the frontier.',
    element:'ember',focus:['beast','weakpoint','stamina','healing']},
  northwind:{name:'Northwind Defense',icon:'✳',color:'#8fd4f7',prefix:'Glacier',chime:349.23,
    description:'Frosted steel and a steady feel on long patrols.',
    element:'frost',focus:['recoil','reload','range','reserve','stamina','duration']},
  meridian:{name:'Meridian Dynamics',icon:'⊕',color:'#ff9595',prefix:'Dawn',chime:392,
    description:'Rose enamel over intricate circuitry for field support.',
    element:'ember',focus:['cooldown','repair','healing','radius','accuracy']}
};

interface Track { name:string; bonuses:Bonuses[] }
/** Cumulative bonuses, starting at two distinct equipped pieces. */
export const SETS:Record<string,Track> = {
  ghost:{name:'Ghost Recon',bonuses:[{speed:3},{radius:15},{accuracy:9,weakpoint:12}]},
  fortress:{name:'Iron Fortress',bonuses:[{armor:4},{recoil:8},{shield:9,mag:8}]},
  surgeon:{name:'Field Surgeon',bonuses:[{healing:9},{cooldown:6},{radius:12,healing:12}]},
  hunter:{name:'Beast Hunter',bonuses:[{beast:8},{weakpoint:8},{beast:12,stamina:7}]},
  demo:{name:'Demolition Crew',bonuses:[{reserve:10},{dmg:5},{vehiclePower:9,crit:4}]},
  engineer:{name:'War Engineer',bonuses:[{repair:10},{skillPower:9},{mechPower:9,vehicleArmor:6}]},
  storm:{name:'Stormwalker',bonuses:[{stamina:6},{speed:4},{handling:8,rpm:7}]}
};
/** Branches can be mixed freely. A point buys the next node in a branch. */
export const SPECS:Record<string,Track> = {
  assault:{name:'Assault',bonuses:[{handling:3},{rpm:2},{accuracy:3},{reload:4},{dmg:5,crit:2}]},
  medic:{name:'Medic',bonuses:[{healing:5},{speed:1},{duration:5},{radius:5},{healing:8,cooldown:4}]},
  engineer:{name:'Engineer',bonuses:[{repair:6},{cooldown:2},{mechArmor:3},{skillPower:5},{repair:10,mechPower:5}]},
  recon:{name:'Recon',bonuses:[{range:5},{radius:6},{speed:2},{accuracy:5},{weakpoint:8,crit:2}]},
  heavy:{name:'Heavy Gunner',bonuses:[{reserve:6},{recoil:5},{armor:2},{mag:5},{reload:6,rpm:3}]},
  commander:{name:'Commander',bonuses:[{radius:5},{healing:4},{duration:5},{cooldown:3},{shield:4,skillPower:6}]},
  driver:{name:'Vehicle Specialist',bonuses:[{vehicleSpeed:3},{vehicleArmor:4},{mechSpeed:3},{repair:6},{vehiclePower:7,mechPower:5}]},
  hunter:{name:'Beast Hunter',bonuses:[{beast:5},{stamina:4},{range:4},{weakpoint:6},{crit:2,beast:8}]},
  survivor:{name:'Survivalist',bonuses:[{stamina:5},{speed:2},{healing:5},{armor:2},{shield:5,stamina:5}]},
  support:{name:'Support',bonuses:[{reserve:8},{radius:4},{healing:4},{repair:7},{cooldown:5,duration:5}]}
};

interface Signature {
  name:string; description:string; source:string; kind:Kind; slot:Slot; rarity:number;
  maker:string; baseId:string; set?:string; tidewater?:number;
}
/** Acquisition is explicit. The generator never puts a boss-exclusive item in a regular crate. */
export const NAMED:Record<string,Signature> = {
  blackwake:{name:'Dead Reckoning',maker:'meridian',kind:'armor',slot:'chest',baseId:'chest',set:'hunter',rarity:5,
    description:'Night Watch · +8% beast damage and +5% cooldown reduction while worn.',
    source:'Blackwake · Defeat the Undertow'},
  bellkeeper:{name:'Bellkeeper',maker:'stonepaw',kind:'armor',slot:'head',baseId:'head',set:'hunter',rarity:4,tidewater:5,
    description:'Last Breath · +7 shield. Beast Hunter set.',
    source:'Blackwake · Recover the vault treasure'},
  keelwalker:{name:'Keelwalker',maker:'foxfire',kind:'armor',slot:'boots',baseId:'boots',set:'hunter',rarity:4,tidewater:8,
    description:'Sure Footing · +8 health and +5% movement. Beast Hunter set.',
    source:'Blackwake · Complete the optional trial'},
  riptide:{name:'Riptide',maker:'hollowtech',kind:'weapon',slot:'primary',baseId:'rifle',rarity:4,tidewater:9,
    description:'Echo · In Blackwake, precision hits recover 0.7s of Pulse cooldown, up to twice a second.',
    source:'Blackwake · Rare Bell Diver drop, guaranteed by the fourth victory'},
  crownless:{name:'Crownless',maker:'wildfang',kind:'armor',slot:'pack',baseId:'pack',set:'hunter',rarity:6,tidewater:14,
    description:'Deep Chorus · +12% healing and +10% ability strength. Beast Hunter set.',
    source:'Blackwake · Defeat both the Bell Diver and Undertow and finish the trial on Veteran in one run'},
  ironfang:{name:'The Ironfang',maker:'ironroot',kind:'weapon',slot:'primary',baseId:'rifle',rarity:4,
    description:'Beast Slayer · A large beast kill restores 30% of the magazine and grants 15% damage for 10s.',
    source:'Beast Hunts'},
  laststand:{name:'The Last Stand',maker:'stonepaw',kind:'weapon',slot:'primary',baseId:'oxcart',rarity:4,
    description:'Hold Fast · While held, squadmates within 8 m take 10% less damage.',
    source:'Squad operations'},
  mercy:{name:'Mercy’s Wings',maker:'meridian',kind:'armor',slot:'pack',baseId:'pack',set:'surgeon',rarity:4,
    description:'Second Wind · Revives restore 20 extra health and heal nearby squadmates for 10.',
    source:'Rescue operations'},
  stormcaller:{name:'The Stormcaller',maker:'hollowtech',kind:'weapon',slot:'primary',baseId:'starfall',rarity:5,
    description:'Static Charge · Every fifth damaging strike grants 8 shield, up to 24.',
    source:'High-risk missions'},
  mountain:{name:'The Mountain',maker:'stonepaw',kind:'armor',slot:'chest',baseId:'chest',set:'fortress',rarity:5,
    description:'Stoneheart · Take 10% less damage while stationary on foot.',
    source:'High-risk missions'},
  worldbreaker:{name:'Worldbreaker',maker:'wildfang',kind:'mech',slot:'mechSystem',baseId:'mechSystem',rarity:6,
    description:'Titan Heart · Damaging an enemy in a mech repairs 5% hull, once every 12s.',
    source:'World bosses'}
};

interface Mod { name:string; socket:string; description:string; bonuses:Bonuses; families?:Family[] }
const longArms:Family[] = ['assault','battle','carbine','smg','marksman','sniper','light','heavy','shotgun','hunt'];
export const MODS:Record<string,Mod> = {
  optic:{name:'Kestrel sight',socket:'optic',description:'A clear view at the cost of handling.',bonuses:{accuracy:9,handling:-4}},
  barrel:{name:'Farwatch barrel',socket:'barrel',description:'Farther reach with a little extra weight.',bonuses:{range:10,handling:-5},families:longArms},
  suppressor:{name:'Fogbell suppressor',socket:'muzzle',description:'Steadier, with shorter reach.',bonuses:{recoil:9,range:-5},families:[...longArms,'pistol']},
  brake:{name:'Stone muzzle brake',socket:'muzzle',description:'Steady fire with a slower swap.',bonuses:{recoil:12,handling:-5},families:longArms},
  stock:{name:'Rush stock',socket:'stock',description:'Quick handling at a cost to stability.',bonuses:{handling:9,recoil:-5},families:longArms},
  grip:{name:'Burl grip',socket:'support',description:'A short grip for quick changes.',bonuses:{handling:6,accuracy:3}},
  bipod:{name:'Sentry bipod',socket:'support',description:'Added precision with slower handling.',bonuses:{accuracy:13,handling:-7},families:['marksman','sniper','light','heavy','battle']},
  magazine:{name:'Ox magazine',socket:'magazine',description:'More capacity but slower reloads.',bonuses:{mag:18,reload:-7}},
  ammo:{name:'Fang rounds',socket:'ammo',description:'A beast hunter’s choice. Lower reserves.',bonuses:{beast:14,reserve:-9}},
  laser:{name:'Sunbeam laser',socket:'rail',description:'Compact precision aid.',bonuses:{accuracy:6}},
  light:{name:'Lantern light',socket:'rail',description:'Pick out weak points at a cost to handling.',bonuses:{weakpoint:11,handling:-3}},
  receiver:{name:'Flux receiver',socket:'receiver',description:'Higher cadence, less stability.',bonuses:{rpm:8,recoil:-6},families:[...longArms,'pistol']},
  module:{name:'Storm cell',socket:'module',description:'Focused energy rewards critical strikes.',bonuses:{crit:4}}
};

interface Talent { name:string; description:string; bonuses:Bonuses; kinds:Kind[] }
export const TALENTS:Record<string,Talent> = {
  bane:{name:'Quarry',description:'Deal 9% more damage to beasts.',bonuses:{beast:9},kinds:['weapon','mod']},
  focus:{name:'Keen eye',description:'Gain 3% critical chance.',bonuses:{crit:3},kinds:['weapon','mod']},
  guard:{name:'Wardkeeper',description:'Start with 5 more shield.',bonuses:{shield:5},kinds:['armor']},
  fleet:{name:'Tailwind',description:'Move 3% faster.',bonuses:{speed:3},kinds:['armor']},
  mercy:{name:'Lifeline',description:'Improve healing by 8%.',bonuses:{healing:8},kinds:['armor']},
  rhythm:{name:'Rhythm',description:'Reduce cooldown by 5%.',bonuses:{cooldown:5},kinds:['skill']},
  linger:{name:'Long echo',description:'Extend the ability by 8%.',bonuses:{duration:8},kinds:['skill']},
  bulwark:{name:'Bulwark',description:'Reduce vehicle damage taken by 4%.',bonuses:{vehicleArmor:4},kinds:['vehicle']},
  surge:{name:'Surge',description:'Gain 5% vehicle power.',bonuses:{vehiclePower:5},kinds:['vehicle']},
  aegis:{name:'Aegis',description:'Reduce mech damage taken by 4%.',bonuses:{mechArmor:4},kinds:['mech']},
  overdrive:{name:'Overdrive',description:'Gain 5% mech power.',bonuses:{mechPower:5},kinds:['mech']}
};

export const EQUIPMENT:Partial<Record<Slot,{name:string; main:Stat}>> = {
  head:{name:'Helm',main:'armor'}, chest:{name:'Cuirass',main:'armor'},
  gloves:{name:'Gauntlets',main:'handling'}, legs:{name:'Greaves',main:'stamina'},
  boots:{name:'Boots',main:'speed'}, pack:{name:'Field pack',main:'reserve'},
  belt:{name:'Utility belt',main:'healing'}, mask:{name:'Visor',main:'shield'},
  tech1:{name:'Relay',main:'cooldown'}, tech2:{name:'Beacon',main:'radius'},
  vehicleEngine:{name:'Drive unit',main:'vehicleSpeed'}, vehicleArmor:{name:'Armour panels',main:'vehicleArmor'},
  vehicleSystem:{name:'Targeting array',main:'vehiclePower'}, mechEngine:{name:'Servo pack',main:'mechSpeed'},
  mechArmor:{name:'Hull liner',main:'mechArmor'}, mechSystem:{name:'Reactor',main:'mechPower'}
};

export function compatible(weapon:Item,mod:Item):boolean {
  if (weapon.kind!=='weapon'||mod.kind!=='mod'||!Object.hasOwn(MODS,mod.baseId)) return false;
  const family=arsenalItem(weapon.baseId)?.family;
  if (!family) return false;
  if (family==='melee') return mod.baseId==='module';
  return MODS[mod.baseId].families?.includes(family)??true;
}
