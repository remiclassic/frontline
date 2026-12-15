import { WEAPONS, type WeaponDef } from '../config';
import { arsenalItem } from '../core/Arsenal';
import { clamp } from '../core/math';
import type { PowerId } from '../sim/Powers';
import { canRoll, compatible, EQUIPMENT, MAKERS, MODS, SETS, SPECS, STAT_CAPS, STATS, TALENTS,
  type Bonuses, type Stat } from './Catalog';
import { SLOTS, type Item, type Loadout, type Slot, type WeaponSlot } from './Types';

type Stats = Record<Stat,number>;
type Build = Loadout & {items:readonly Item[]};
export interface BuildOptions {
  /** No held gear when null. Only a selected module modifies an ability. */
  weapon?:WeaponSlot|null;
  power?:PowerId;
  competitive?:boolean;
}

const blank=()=>Object.fromEntries(STATS.map(s=>[s,0])) as Stats;
function add(target:Stats,bonuses:Bonuses) {
  for(const [key,amount] of Object.entries(bonuses))target[key as Stat]+=amount;
}

/** Upgrades improve a single trait on the item. The independent affix limits
 * are unaffected, so an upgrade never creates an over-cap library roll. */
export function itemStats(item:Item):Stats {
  const stats=blank();
  const quality=1+Math.floor((item.level-1)/10)+item.upgrade;
  if(item.kind==='mod'){
    const mod=MODS[item.baseId];
    add(stats,mod.bonuses);
    const primary=Object.keys(mod.bonuses)[0] as Stat;
    stats[primary]+=quality-1;
  } else if(item.kind==='weapon'){
    stats.dmg+=quality;
  } else if(item.kind==='skill'){
    stats.duration+=quality;
  } else {
    const main=EQUIPMENT[item.slot as Slot]!.main;
    stats[main]+=quality;
    // Flight time exists for aircraft projectiles. Keep this an intrinsic
    // bonus on the system part so a ground build never loses an affix.
    if(item.slot==='vehicleSystem')stats.vehicleVelocity=quality+item.rarity;
  }
  // A maker's favoured attribute is a small, fixed bonus even at common tier.
  const focus=MAKERS[item.maker].focus.find(stat=>canRoll(item,stat));
  if(focus)stats[focus]+=2;
  for(const affix of item.affixes)stats[affix.stat]+=affix.value;
  if(item.talent)add(stats,TALENTS[item.talent].bonuses);
  if(item.named==='blackwake')add(stats,{beast:8,cooldown:5});
  if(item.named==='bellkeeper')add(stats,{shield:7});
  if(item.named==='keelwalker')add(stats,{health:8,speed:5});
  if(item.named==='crownless')add(stats,{healing:12,skillPower:10});
  return stats;
}

/** Resolve a snapshot once on deployment or when comparing two loadouts.
 * Bonuses are additive and capped after sets and perks. A duplicate item,
 * mod socket or skill can never contribute a second time. */
export function buildStats(profile:Build, options:BuildOptions={}):Stats {
  const stats=blank();
  if(options.competitive)return stats;
  const {weapon='primary',power}=options;
  const byId=new Map(profile.items.map(item=>[item.id,item]));
  const sets=new Map<string,number>();
  const seen=new Set<string>();
  let hasPower=false;
  for(const slot of SLOTS){
    const id=profile.equipped[slot];
    const item=id&&byId.get(id);
    if(!item||item.stash||item.junk||seen.has(item.id))continue;
    if(item.kind==='weapon'&&slot!==weapon)continue;
    if(item.kind==='skill'){
      if(hasPower||power!==item.baseId)continue;
      hasPower=true;
    }
    seen.add(item.id);
    add(stats,itemStats(item));
    if(item.set)sets.set(item.set,1+(sets.get(item.set)??0));
    if(item.kind!=='weapon')continue;
    const sockets=new Set<string>();
    for(const modId of profile.mods[item.id]??[]){
      const mod=byId.get(modId);
      if(!mod||mod.stash||mod.junk||seen.has(mod.id)||!compatible(item,mod))continue;
      const socket=MODS[mod.baseId].socket;
      if(sockets.has(socket))continue;
      sockets.add(socket);
      seen.add(mod.id);
      add(stats,itemStats(mod));
    }
  }
  for(const [id,count] of sets)
    for(const bonus of SETS[id].bonuses.slice(0,count-1))add(stats,bonus);
  for(const [id,rank] of Object.entries(profile.specs))
    for(const bonus of SPECS[id].bonuses.slice(0,rank))add(stats,bonus);
  for(const stat of STATS)stats[stat]=clamp(stats[stat],-STAT_CAPS[stat],STAT_CAPS[stat]);
  return stats;
}

/** Never mutate shared weapon definitions. Melee and field-only designs
 * retain their one-use and no-resupply semantics. */
export function weaponStats(item:Item|WeaponDef, stats?:Stats):WeaponDef {
  const gear='baseId' in item;
  if(gear&&item.kind!=='weapon')throw new Error('Choose a weapon to inspect.');
  const base=gear?WEAPONS[item.baseId]:item;
  const out={...base,modes:[...base.modes]};
  if(gear)out.name=item.name;
  const s=stats??(gear?itemStats(item):blank());
  const factor=(stat:Stat)=>clamp(s[stat],-STAT_CAPS[stat],STAT_CAPS[stat])/100;
  out.dmg*=1+factor('dmg');
  out.rpm*=1+factor('rpm');
  out.range*=1+factor('range');
  if(arsenalItem(base.id)?.family!=='melee'){
    out.reload/=1+factor('reload');
    out.hip*=1-factor('accuracy');
    out.ads*=1-factor('accuracy');
    out.recoil*=1-factor('recoil');
    if(base.reserve>0){
      out.mag=Math.max(1,Math.round(base.mag*(1+factor('mag'))));
      out.reserve=Math.round(base.reserve*(1+factor('reserve')));
    }
  }
  return out;
}
