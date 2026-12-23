import { arsenal, arsenalItem, families, type ArsenalSlot, type Family } from '../core/Arsenal';
import { clamp, mulberry32 } from '../core/math';
import { POWERS, type PowerId } from '../sim/Powers';
import {
  EQUIPMENT, LEVEL_CAP, MAKERS, MAX_UPGRADE, MODS, NAMED, RARITIES, RARITY_WEIGHTS,
  SETS, STATS, TALENTS, type Stat,
} from './Definitions';
import { isWeaponSlot, KINDS, SLOTS, type Item, type Kind, type RollOptions, type Slot } from './Types';
export * from './Definitions';

export const SKILL_VARIANTS:Record<PowerId,string>={
  bramble:'Ward shares 3 health per second with wounded squadmates within 6 m.',
  echo:'Pulse disrupts revealed infantry, briefly slowing them for 2s.',
  spring:'Refreshes stamina and clears exhaustion on each ground jump.',
  mending:'Emergency mist restores 12 shield on cast.',
  roots:'Also exposes snared targets to your squad for the duration.',
  veil:'Purge slows and suppression on cast.',
  grapple:'Restore stamina on landing.',
  sentry:'Pulse marks its target for your squad.',
  bulwark:'Barrier capacity increases by 50%.',
  rally:'Clear slows as well as suppression.',
  recall:'Restore 20 health on arrival.',
  tracker:'Also expose nearby foot soldiers.',
  jammer:'Slow disrupted infantry.',
  cache:'Restock one bandage per ally.'
};

const member=(o:object,k:unknown):k is string=>typeof k==='string'&&Object.hasOwn(o,k);
const integer=(value:unknown,min:number,max:number)=>typeof value==='number'&&Number.isInteger(value)&&value>=min&&value<=max;
const pick=<T>(items:readonly T[],rand:()=>number)=>items[Math.floor(rand()*items.length)];
const weaponsByFamily=new Map(Object.keys(families).map(k=>[k,arsenal.filter(a=>a.family===k)]));
const makers=Object.keys(MAKERS), sets=Object.keys(SETS), mods=Object.keys(MODS);
const powers=Object.keys(POWERS) as PowerId[];
const lockerSlot=(slot:ArsenalSlot)=>slot==='hunt'?'primary':slot;
const slotKind=(slot:Slot):Kind=>isWeaponSlot(slot)?'weapon':slot.startsWith('skill')?'skill':
  slot.startsWith('vehicle')?'vehicle':slot.startsWith('mech')?'mech':'armor';
const slotPools=new Map(KINDS.map(k=>[k,SLOTS.filter(s=>slotKind(s)===k)]));
const perks=new Map(KINDS.map(k=>[k,Object.keys(TALENTS).filter(t=>TALENTS[t].kinds.includes(k))]));
const suffixes=['Dusk','the Vale','First Light','Thorns','Frost','the March','High Tide','Ash','the Watch','Stone'];
const dropKinds:Kind[]=['weapon','armor','skill','mod','vehicle','mech'];
export const KIND_WEIGHTS = [30,34,11,13,6,6];

/** A zeroed-out row means "use the first tier" for drop-table previews. */
function weighted(weights:readonly number[],rand:()=>number) {
  const total=weights.reduce((sum,n)=>sum+Math.max(n,0),0);
  let roll=rand()*total;
  for(let i=0;i<weights.length;i++) if ((roll-=Math.max(weights[i],0))<0) return i;
  return 0;
}

/** Affixes are scoped to their consumer. A blade can't have a magazine and
 * a ward cannot roll area. A limited pool is exhausted instead of repeated. */
const weaponPool:Stat[]=['dmg','rpm','mag','reserve','reload','accuracy','recoil','range','handling','crit','weakpoint','beast'];
const pools:Record<Kind,Stat[]>={
  weapon:weaponPool,
  mod:['dmg','rpm','mag','reload','accuracy','recoil','range','handling','crit','weakpoint','beast'],
  armor:['armor','speed','shield','stamina','healing','repair','handling','reserve','crit','cooldown','skillPower','duration','radius','beast'],
  skill:['cooldown','duration'],
  vehicle:['vehicleSpeed','vehiclePower','vehicleArmor'],
  mech:['mechSpeed','mechPower','mechArmor']
};
const meleePool:Stat[]=['dmg','rpm','range','crit','weakpoint','beast','handling'];
// Each maker has one elemental affinity. A second element requires a
// compatible Storm cell from a different maker. Lower tiers keep their pools.
const extraOffense:Stat[]=['critPower','armorDamage','shieldDamage','penetration'];
const weaponPools=new Map(makers.map(id=>[id,{
  ranged:weaponPool.concat(extraOffense,MAKERS[id].element),
  melee:meleePool.concat(extraOffense,MAKERS[id].element)
}]));
const armorPools=new Map(slotPools.get('armor')!.map(slot=>[slot,pools.armor.concat(
  slot==='belt'||slot==='pack'?'carry':slot==='head'||slot==='legs'||slot==='chest'?'health':'environment'
)]));
const modPools=new Map(mods.map(id=>[id,id==='module'?meleePool:
  pools.mod.filter(stat=>(MODS[id].bonuses[stat]??0)>=0)]));
const skillPools=new Map(powers.map(id=>{
  const pool=[...pools.skill];
  if (['mending','bramble','spring','sentry','bulwark','rally','cache'].includes(id)) pool.push('skillPower');
  if (['mending','echo','roots','sentry','bulwark','rally','tracker','jammer','cache'].includes(id)) pool.push('radius');
  if (id==='mending') pool.push('healing');
  return [id,pool];
}));
function pool(item:Item):Stat[] {
  if(item.kind==='weapon'){
    const melee=arsenalItem(item.baseId)?.family==='melee';
    if(item.rarity>=2)return weaponPools.get(item.maker)![melee?'melee':'ranged'];
    return melee?meleePool:weaponPool;
  }
  if(item.rarity>=2&&item.kind==='mod'&&item.baseId==='module')return weaponPools.get(item.maker)!.melee;
  if(item.rarity>=2&&item.kind==='armor')return armorPools.get(item.slot as Slot)??[];
  if(item.kind==='mod')return modPools.get(item.baseId)??[];
  if(item.kind==='skill')return skillPools.get(item.baseId as PowerId)??[];
  return pools[item.kind];
}
export const canRoll=(item:Item,stat:Stat)=>pool(item).includes(stat);
const maxRoll:Record<Stat,number>={
  dmg:8,rpm:10,mag:16,reload:13,accuracy:16,recoil:16,range:15,reserve:18,handling:10,
  critPower:24,armorDamage:20,shieldDamage:25,penetration:12,ember:12,frost:18,shock:22,
  crit:5,weakpoint:14,beast:16,armor:4,speed:3,shield:5,stamina:7,healing:10,repair:10,
  health:7,environment:10,carry:10,
  cooldown:5,duration:8,skillPower:11,radius:11,
  vehicleSpeed:5,vehicleArmor:5,vehiclePower:7,vehicleVelocity:16,mechSpeed:5,mechArmor:5,mechPower:7
};
export function statCap(item:Item,stat:Stat):number {
  if(!canRoll(item,stat))return 0;
  const rarityFactor=[0,.68,.83,.90,.94,.98,1][item.rarity];
  return Math.round(maxRoll[stat]*rarityFactor*(item.kind==='mod'?.6:1));
}
export function scoreOf(item:Item) {
  const quality=item.affixes.reduce((sum,a)=>sum+a.value/statCap(item,a.stat),0);
  return 12*item.level+8*item.rarity+3*item.upgrade+Math.round(3*quality);
}
// Sale proceeds stay below even the least costly recipe for that tier at level 50.
const valueOf=(level:number,rarity:number)=>[7,12,20,38,65,110,190][rarity]+Math.floor((level-1)/4);

function label(item:Item) {
  if(item.named)return NAMED[item.named];
  const {kind,slot,baseId,maker,rarity,seed}=item;
  const brand=MAKERS[maker];
  const weapon=kind==='weapon'?arsenalItem(baseId):undefined;
  const power=kind==='skill'?POWERS[baseId as PowerId]:undefined;
  const mod=kind==='mod'?MODS[baseId]:undefined;
  const base=weapon?.name??mod?.name??(power?power.name+' matrix':EQUIPMENT[slot as Slot]!.name);
  const suffix=rarity>=2?' of '+suffixes[seed%suffixes.length]:'';
  const description=power?power.description+(rarity>=3?' Two charges. Restores one charge per cooldown.':''):
    mod?.description??brand.description;
  return {name:brand.prefix+' '+base+suffix,description};
}

/** Explicit options are constraints, never hints. Reject contradictory
 * requests before a vendor can charge for the wrong item. */
function archetype(o:RollOptions, rand:()=>number):Pick<Item,'baseId'|'kind'|'slot'> {
  const {baseId,slot,family}=o;
  const kind=o.kind??(family?'weapon':slot?slotKind(slot):o.set?'armor':
    baseId?arsenalItem(baseId)?'weapon':member(MODS,baseId)?'mod':member(POWERS,baseId)?'skill':
      slotKind(baseId as Slot):dropKinds[weighted(KIND_WEIGHTS,rand)]);
  if (!KINDS.includes(kind)||slot&&slotKind(slot)!==kind||family&&kind!=='weapon'||o.set&&kind!=='armor')
    throw new Error('Conflicting loot targets');
  if(kind==='weapon'){
    const list=family?weaponsByFamily.get(family):arsenal;
    const candidates=slot?list?.filter(a=>lockerSlot(a.slot)===slot):list;
    const a=baseId?arsenalItem(baseId):candidates?.length?pick(candidates,rand):undefined;
    if(!a||!candidates?.includes(a))throw new Error('Unknown weapon target');
    return {kind,baseId:a.id,slot:lockerSlot(a.slot)};
  }
  if(kind==='mod'){
    if(baseId&&!member(MODS,baseId))throw new Error('Unknown mod target');
    return {kind,baseId:baseId||pick(mods,rand),slot:'mod'};
  }
  if(kind==='skill'){
    if(baseId&&!member(POWERS,baseId))throw new Error('Unknown power target');
    return {kind,baseId:baseId||pick(powers,rand),slot:slot??pick(slotPools.get(kind)!,rand)};
  }
  const part=slot??(baseId as Slot|undefined)??pick(slotPools.get(kind)!,rand);
  if(!slotPools.get(kind)?.includes(part)||baseId&&part!==baseId)throw new Error('Unknown equipment target');
  return {kind,slot:part,baseId:part};
}

/** All randomness comes from the supplied seed. Instance IDs and acquisition
 * provenance are assigned by the caller, never by a wall clock or the UI. */
export function generateItem(o:RollOptions):Item {
  if(o.named!==undefined&&!member(NAMED,o.named)||o.set!==undefined&&!member(SETS,o.set))throw new Error('Unknown loot collection');
  const seed=o.seed>>>0, rand=mulberry32(seed);
  const named=o.named?NAMED[o.named]:undefined;
  const {kind,baseId,slot}=named??archetype(o,rand);
  const risk=clamp(Math.trunc(o.risk??0),0,3), level=clamp(Math.trunc(o.level),1,LEVEL_CAP);
  const rarity=named?.rarity??clamp(Math.max(o.minRarity??0,o.rarity??weighted(RARITY_WEIGHTS[risk],rand)),0,6);
  const maker=named?.maker??pick(makers,rand);
  const set=named?.set??o.set??(kind==='armor'&&rand()<[0,.26,.52,.72,.85,.9,1][rarity]?pick(sets,rand):undefined);
  const talent=!named&&rarity>=3?pick(perks.get(kind)!,rand):undefined;
  const item:Item={
    id:o.id,seed,kind,slot,baseId,maker,rarity,level,source:o.source,upgrade:0,fresh:true,
    name:'',description:'',affixes:[],score:0,value:valueOf(level,rarity),
    ...(set?{set}:{}),...(o.named?{named:o.named}:{}),...(talent?{talent}:{})
  };
  const {name,description}=label(item);
  item.name=name; item.description=description;
  const available=[...pool(item)];
  const weights=available.map(stat=>MAKERS[maker].focus.includes(stat)?4:MAKERS[maker].element===stat?2:1);
  for(let n=0;n<RARITIES[rarity].rolls&&available.length;n++){
    const i=weighted(weights,rand), stat=available.splice(i,1)[0];
    weights.splice(i,1);
    const cap=statCap(item,stat), min=Math.ceil(cap*(.38+.04*rarity));
    item.affixes.push({stat,value:min+Math.floor(rand()*(1+cap-min))});
  }
  item.score=scoreOf(item);
  return item;
}

function validBase(i:Item) {
  if(i.kind==='mod')return i.slot==='mod'&&member(MODS,i.baseId);
  if(i.slot==='mod'||!SLOTS.includes(i.slot)||slotKind(i.slot)!==i.kind)return false;
  if(i.kind==='skill')return member(POWERS,i.baseId);
  if(i.kind!=='weapon')return i.slot===i.baseId;
  const a=arsenalItem(i.baseId);
  return !!a&&lockerSlot(a.slot)===i.slot;
}

/** The roll and ownership fields are durable. Replaying today's drop odds
 * would change existing gear, upgrades and recalibrated affixes. */
function validRoll(value:unknown):value is Item {
  if(!value||typeof value!=='object'||Array.isArray(value))return false;
  const i=value as Item;
  if (typeof i.id!=='string'||!/^[a-zA-Z0-9_.:-]{1,128}$/.test(i.id)||i.id in Object.prototype||
      typeof i.source!=='string'||!i.source.length||i.source.length>200||/[<>]/.test(i.source)||
      !member(MAKERS,i.maker)||!KINDS.includes(i.kind)||!validBase(i)||
      !integer(i.seed,0,0xffffffff)||!integer(i.level,1,LEVEL_CAP)||!integer(i.rarity,0,6)||
      !integer(i.upgrade,0,MAX_UPGRADE))return false;
  if(i.set!==undefined&&(i.kind!=='armor'||!member(SETS,i.set)))return false;
  if(i.named!==undefined){
    if(!member(NAMED,i.named))return false;
    const n=NAMED[i.named];
    if(i.slot!==n.slot||i.baseId!==n.baseId||i.maker!==n.maker||i.set!==n.set||i.rarity!==n.rarity)return false;
  }
  if(i.rarity>=3&&!i.named?!perks.get(i.kind)?.includes(i.talent??''):i.talent!==undefined)return false;
  if(!Array.isArray(i.affixes)||i.affixes.length!==Math.min(RARITIES[i.rarity].rolls,pool(i).length)||
    i.calibrated!==undefined&&!integer(i.calibrated,0,i.affixes.length-1))return false;
  const seen=new Set<Stat>();
  for(const a of i.affixes){
    if(!a||!STATS.includes(a.stat)||seen.has(a.stat)||!integer(a.value,1,statCap(i,a.stat)))return false;
    seen.add(a.stat);
  }
  return [i.favorite,i.locked,i.junk,i.fresh,i.stash].every(v=>v===undefined||typeof v==='boolean');
}

export function validItem(value:unknown):value is Item {
  if(!validRoll(value))return false;
  const {name,description}=label(value);
  return value.name===name&&value.description===description&&
    value.value===valueOf(value.level,value.rarity)&&value.score===scoreOf(value);
}

/** Decode-time migration, only on an isolated JSON draft. Older V1 saves
 * cache copy, price and score. Never trust these values for display or sale.
 * Unsupported roll schemas still require an explicit version migration. */
export function restoreItemFields(value:unknown):boolean {
  // An older V1 weapon may still be tagged for the shared sidearm slot.
  const item=value as Item;
  if(item?.kind==='weapon'&&item.slot==='secondary'&&arsenalItem(item.baseId)?.slot==='melee')item.slot='melee';
  if(!validRoll(value))return false;
  if(typeof value.name!=='string'||!value.name.length||typeof value.description!=='string'||!value.description.length||
    !integer(value.value,1,Number.MAX_SAFE_INTEGER)||!integer(value.score,1,Number.MAX_SAFE_INTEGER))return false;
  const {name,description}=label(value);
  value.name=name;
  value.description=description;
  value.value=valueOf(value.level,value.rarity);
  value.score=scoreOf(value);
  return true;
}
