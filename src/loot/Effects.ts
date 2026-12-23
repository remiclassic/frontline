import { CLASSES, type Handling, type WeaponDef } from '../config';
import { moduleElement } from './Finish';
import { SCORCH_DURATION } from './Definitions';
import { arsenalItem } from '../core/Arsenal';
import type { BeastEncounter } from '../sim/BeastEncounter';
import type { Match } from '../sim/Match';
import { POWERS, type PowerId } from '../sim/Powers';
import type { Soldier, Slot as Hand } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';
import type { WildBeast } from '../sim/WildBeast';
import { buildStats, weaponStats } from './Build';
import type { Stat } from './Catalog';
import { platformBuild } from './Economy';
import { WEAPON_SLOTS, type Item, type Profile, type Slot, type Supply } from './Types';

type Stats = Record<Stat, number>;
const factor = (percent:number) => 1 + percent / 100;
export type ElementTarget = Soldier | BeastEncounter | WildBeast;
// Both soldiers and wild beasts are recycled in place between lives.
export const elementLife = (t:ElementTarget) => 'spawnCount' in t ? t.spawnCount : 'uid' in t ? t.uid : 0;
const chance = (percent:number) => percent>0 && Math.random()*100<percent;

/** Freeze the selected build at the mission boundary. Inventory changes never
 * refill a live slot, change an active cooldown or mutate the shared catalogue. */
export class LootEffects {
  readonly gear:Partial<Record<Slot, Item>> = {};
  readonly mods:Record<string,string[]> = {};
  readonly inlays:Record<string,ReturnType<typeof moduleElement>>={};
  readonly base:Stats;
  readonly powers = {} as Record<PowerId,Stats>;
  readonly modules:Partial<Record<PowerId, Item>>={};
  private readonly stats:Stats[];
  private readonly signatures = new Set<string>();
  private readonly platforms=new Map<string,{stats:Stats;worldbreaker:boolean}>();
  private readonly issued:Hand[] = [];
  private addedMelee?:number;
  private readonly original:Hand[] = [];
  private readonly stock:WeaponDef[]=[];
  private readonly handling:Handling[] = [];
  private surgeUntil = 0;
  private stormHits = 0;
  private mendReady = 0;
  private scorch?:WeakMap<ElementTarget,{until:number;life:number;power:number}>;
  shield = 0;

  constructor(private readonly m:Match, profile:Profile, readonly competitive:boolean) {
    const items = new Map(profile.items.map(i=>[i.id,i]));
    for (const [key,id] of Object.entries(profile.equipped)) {
      const item=items.get(id);
      if (!item) continue;
      if (item.kind==='weapon' && arsenalItem(item.baseId)?.slot==='hunt' && !m.hunt && !m.frontier && !m.frostfall) continue;
      this.gear[key as Slot]={...item};
      if (!competitive && item.kind==='skill') this.modules[item.baseId as PowerId]=item;
      if (item.kind==='weapon') {
        this.mods[item.id]=(profile.mods[item.id]??[]).map(id=>items.get(id)!.baseId);
        this.inlays[item.id]=moduleElement(profile,item);
      }
      if (!competitive && item.named) this.signatures.add(item.named);
    }
    this.base=buildStats(profile,{competitive,weapon:null});
    // A frame replaces its three default parts. Snapshot each saved fitting
    // once, including empty sockets, so entering a vehicle never stacks
    // effects or performs inventory lookups in the movement loop.
    if (!competitive) for (const id of Object.keys(profile.fleet)) {
      const fitted=platformBuild(profile,id);
      const system=fitted.equipped.mechSystem;
      this.platforms.set(id,{stats:buildStats(fitted,{weapon:null}),
        worldbreaker:!!system && items.get(system)?.named==='worldbreaker'});
    }
    this.stats=WEAPON_SLOTS.map(weapon=>this.gear[weapon]?buildStats(profile,{competitive,weapon}):this.base);
    for (const power of Object.keys(POWERS) as PowerId[])
      this.powers[power]=buildStats(profile,{competitive,weapon:null,power});
    if (Object.keys(this.gear).length || Object.keys(profile.specs).length || this.platforms.size) m.player.loot=this;
    const elemental=this.stats.some(s=>s.ember||s.frost||s.shock);
    if (!competitive && (this.signatures.size || this.platforms.size || elemental)) {
      m.ev.on('hit', e=>{
        const p=m.player;
        if (e.attacker!==p || p.state!=='alive' || e.damaging===false || (e.target??e.vehicle)?.team===p.team) return;
        // Direct hits report actual damage. Blasts, assists and hits on a
        // boss's entourage must not apply the currently held item's element.
        if (elemental && !p.vehicle && !e.killed) {
          if (e.target && e.damaging && e.target.state==='alive' && !e.target.vehicle) this.infuse(e.target);
          else if (e.beast && e.direct && e.beast.hp>0) this.infuse(e.beast);
        }
        if (p.vehicle?.mech && (this.platforms.get(p.vehicle.mech.frame)?.worldbreaker??this.signatures.has('worldbreaker'))) {
          const v=p.vehicle;
          if (m.time>=this.mendReady && v.alive && v.hp<v.spec.hp) {
            this.mendReady=m.time+12;
            v.hp=Math.min(v.spec.hp,v.hp+.05*v.spec.hp);
            m.ev.emit('repairSpark',{x:v.pos.x,y:v.pos.y+1,z:v.pos.z});
          }
        } else if (this.wielding('stormcaller') && ++this.stormHits>=5) {
          this.stormHits=0;
          this.shield=Math.min(this.base.shield+24,this.shield+8);
          m.notice('Stormcaller · '+Math.ceil(this.shield)+' shield',true);
        } else if (e.killed && e.beast && (e.beast===m.hunt || e.beast.heavy) && this.wielding('ironfang')) {
          const sl=p.slot;
          sl.ammo=Math.min(sl.def.mag,sl.ammo+Math.ceil(.3*sl.def.mag));
          this.surgeUntil=m.time+10;
          m.notice('Beast Slayer · +15% damage for 10s',true);
        }
      });
      if (this.signatures.has('mercy')) m.ev.on('revive',({target,by})=>{
        if (by!==m.player || target===by) return;
        target.hp=Math.min(100,target.hp+20);
        for (const s of m.squad) if (s!==target && s.state==='alive' && s.pos.distanceToSquared(target.pos)<=8**2)
          s.hp=Math.min(100,s.hp+10);
      });
    }
  }

  /** Resolve the field shop and role slots together. An engineer's tool or a
   * medic's extra optic always takes priority over an optional secondary. */
  spawn(p:Soldier) {
    this.shield=this.base.shield;
    this.scorch=undefined;
    this.stormHits=this.surgeUntil=0;
    this.issued.length=0;
    this.attach(p,true);
  }
  private attach(p:Soldier, fresh:boolean) {
    p.loot=this;
    const h=CLASSES[p.cls].handling;
    this.handling.length=0;
    for (const stats of [...this.stats,this.base]) this.handling.push({
      ads:h.ads/factor(stats.handling),swap:h.swap/factor(stats.handling),
      sway:h.sway/factor(stats.handling),stamina:h.stamina/factor(stats.stamina)
    });
    this.original.length=0;
    this.addedMelee=undefined;
    // The locker uses stable hand indices across classes. In the field a
    // blade follows the last class tool and precedes any temporary pickup.
    for (const [i,key] of WEAPON_SLOTS.entries()) {
      const index=key==='melee'?CLASSES[p.cls].slots.length:i;
      const old=p.slots[index];
      const insert=key==='melee'&&(!old||arsenalItem(old.def.id)?.slot!=='melee');
      if(!insert){
        if(old?.def.kind!=='gun')continue;
        this.original[index]=old;
        this.stock[index]=old.def;
      }
      const item=this.gear[key];
      if (item) {
        if (!this.issued[i]) {
          const def=weaponStats(item,this.stats[i]);
          this.issued[i]={def,ammo:def.mag,reserve:def.reserve,mode:0};
        }
        if(insert){
          this.addedMelee=index;
          p.slots.splice(index,0,this.issued[i]);
          if(p.cur>=index)p.cur++;
        }else p.slots[index]=this.issued[i];
      } else if (!insert && !this.competitive) {
        old.def=this.fieldDef(old.def);
        if (fresh) { old.ammo=old.def.mag; old.reserve=old.def.reserve; }
      }
    }
  }
  /** FieldShop strips its own purchases before this handoff. The issued slots
   * follow the operator with their current ammo. Neither AI nor swaps can
   * duplicate a loadout, create a refill or reset the shared shield. */
  transfer(from:Soldier,to:Soldier) {
    from.loot=undefined;
    if(this.addedMelee!==undefined){
      const index=this.addedMelee;
      from.slots.splice(index,1);
      if(from.cur===index)from.cur=0;
      else if(from.cur>index)from.cur--;
    }
    for (const [i,slot] of this.original.entries()) {
      if (!slot) continue;
      if (slot===from.slots[i]) {
        slot.def=this.stock[i];
        slot.ammo=Math.min(slot.ammo,slot.def.mag);
        slot.reserve=Math.min(slot.reserve,slot.def.reserve);
      } else from.slots[i]=slot;
    }
    from.reloadT=to.reloadT=0;
    this.attach(to,false);
  }
  fieldDef(def:WeaponDef) { return this.competitive?def:weaponStats(def,this.base); }

  picks(defaults:PowerId[]) {
    const result=defaults.slice();
    for (const [i,key] of (['skill1','skill2'] as const).entries()) {
      const id=this.gear[key]?.baseId as PowerId | undefined;
      if (!id || !Object.hasOwn(POWERS,id)) continue;
      if (result[1-i]===id) result[1-i]=result[i];
      result[i]=id;
    }
    return result;
  }
  variant(id:PowerId) { return (this.modules[id]?.upgrade??0)>=3; }
  device(id:PowerId) { return (this.modules[id]?.upgrade??0)>=5; }
  private get hand() {
    const p=this.m.player;
    const hand=p.vehicle?-1:this.issued.indexOf(p.slot);
    return hand<0?WEAPON_SLOTS.length:hand;
  }
  /** Reuse the one hit subscription installed for the range. Called before respawn. */
  setTrialRifle(rifle?:Item){
    if(this.gear.primary&&!this.gear.primary.id.startsWith('trial-'))throw Error('Not a loaner');
    this.stats[0]={...this.base};
    if(rifle){
      this.gear.primary=rifle;
      for(const affix of rifle.affixes)this.stats[0][affix.stat]=affix.value;
    }else delete this.gear.primary;
  }
  get held() { return this.stats[this.hand]??this.base; }
  get grip() { return this.handling[this.hand]; }
  private wielding(name:string) {
    if (!this.signatures.has(name)) return false;
    const hand=this.hand;
    return hand<WEAPON_SLOTS.length && this.gear[WEAPON_SLOTS[hand]]?.named===name;
  }
  get healing() { return factor(this.base.healing); }
  get repair() { return factor(this.base.repair); }
  get speed() { return factor(this.held.speed); }
  get exertion() { return 1/factor(this.held.stamina); }
  private platform(v:Vehicle) { return this.platforms.get(v.mech?.frame??v.type)?.stats??this.base; }
  vehicleSpeed(v:Vehicle) { return factor(this.platform(v)[v.mech?'mechSpeed':'vehicleSpeed']); }
  vehiclePower(v:Vehicle) { return factor(this.platform(v)[v.mech?'mechPower':'vehiclePower']); }
  flightSpeed(v:Vehicle) { return factor(this.platform(v).vehicleVelocity); }
  vehicleArmor(v:Vehicle) { return 1-this.platform(v)[v.mech?'mechArmor':'vehicleArmor']/100; }
  private infuse(t:ElementTarget) {
    const {ember,frost,shock}=this.held, m=this.m;
    if (ember) {
      this.scorch??=new WeakMap();
      const burn=this.scorch.get(t);
      const active=!!burn&&burn.until>m.time&&burn.life===elementLife(t);
      this.scorch.set(t,{until:m.time+SCORCH_DURATION,life:elementLife(t),power:ember});
      m.ev.emit('elementImpact',{pos:t.pos,target:t,element:active?'scorch':'ember'});
    }
    if (chance(frost)) {
      if ('taggedFor' in t) {
        t.taggedFor=Math.max(2,t.taggedFor);
        m.ev.emit('elementImpact',{pos:t.pos,target:t,element:'frost'});
      }else if (t.id!=='stormwing' && t.id!=='tidebreaker') {
        t.snaredUntil=Math.max(m.time+2,t.snaredUntil);
        m.ev.emit('elementImpact',{pos:t.pos,target:t,element:'frost'});
      }
    }
    if (chance(shock)) {
      const target='spawnCount' in t?t:null;
      if (target) {
        m.suppressSoldier(target,1);
        target.spottedT=m.time;
      }
      const {x,y,z}=t.pos;
      // The map shares a single infantry marker across Shock, Echo and manual spots.
      const covered=target&&m.marks.some(mark=>mark.team===m.player.team&&mark.kind==='infantry'&&
        mark.soldier===target&&mark.t0+mark.life>=m.time+4);
      if(!covered)m.addMark(m.player.team,target?'infantry':'ping',x,y+2,z,m.player.name,'Shock',4,target);
      m.ev.emit('elementImpact',{pos:t.pos,target:t,element:'shock'});
    }
  }
  /** Armor and shield bonuses are mutually exclusive on a single impact. */
  plating(shield=false) {
    const s=this.held;
    return factor(s.penetration+(shield?s.shieldDamage:s.armorDamage));
  }
  /** Each resolved soldier or beast hit uses one crit roll. */
  strike(weak:boolean,beast=false,target?:ElementTarget,plated=false) {
    const stats=this.held;
    const crit=chance(stats.crit);
    const surge=this.m.time<this.surgeUntil && this.wielding('ironfang');
    const burn=target && this.scorch?.get(target);
    const ember=target && burn && burn.until>this.m.time && burn.life===elementLife(target)?burn.power:0;
    const shielded=target && 'spawnCount' in target && (this.m.colossus?.protect(target)??1)<1;
    return factor((weak?stats.weakpoint:0)+(beast?stats.beast:0)+(surge?15:0)+ember)*
      (crit?1.5+stats.critPower/100:1)*(plated||shielded?this.plating(!!shielded):1);
  }
  absorb(t:Soldier,amount:number,hazard=false) {
    const p=this.m.player;
    if (t!==p) {
      if (p.state==='alive' && t.team===p.team && t.squad===p.squad && this.wielding('laststand')
        && p.pos.distanceToSquared(t.pos)<=8**2) return amount*.9;
      return amount;
    }
    amount*=1-this.base.armor/100;
    if (hazard) amount*=1-this.base.environment/100;
    if (this.signatures.has('mountain') && !p.vehicle && p.speed<.1 && !p.airborne) amount*=.9;
    const blocked=Math.min(this.shield,Math.max(0,amount));
    this.shield-=blocked;
    return (amount-blocked)/factor(this.base.health);
  }
}

export function equipLoot(m:Match,profile:Profile,competitive:boolean) {
  if (m.opts.training || m.loot) return;
  m.loot=new LootEffects(m,profile,competitive);
}

/** UI checks eligibility first and commits inventory consumption before
 * applying the benefit. No persistent writes originate in the simulation. */
export function checkSupply(m:Match,kind:Supply) {
  const p=m.player, v=p.vehicle;
  if (!m.loot || m.loot.competitive || m.over || m.commanding || p.state!=='alive' || m.drop?.active)
    return 'Field supplies unavailable';
  switch (kind) {
    case 'ammo': return p.slots.some(s=>s.def.kind==='gun' && s.reserve<s.def.reserve)?'':'Reserves full';
    case 'medical': return p.hp<100 || p.bleed?'':'Already healthy';
    case 'repair': return !v?.alive || v.convoy?'Board a vehicle or mech':v.hp>=v.spec.hp && v.mob>=1 && v.eqp>=1?'Fully repaired':'';
    default: return 'Unknown supply';
  }
}
export function applySupply(m:Match,kind:Supply) {
  if (checkSupply(m,kind)) return false;
  const p=m.player;
  if (kind==='ammo') {
    for (const s of p.slots) if (s.def.kind==='gun') s.reserve=Math.min(s.def.reserve,s.reserve+Math.ceil(s.def.reserve/2));
  } else if (kind==='medical') {
    p.hp=Math.min(100,p.hp+40);
    if (p.bleed) {
      p.bleed=p.treatT=0;
      m.ev.emit('bandaged',{target:p,by:p});
    }
  } else {
    const v=p.vehicle!;
    m.repairVehicle(v,.25*v.spec.hp,true);
    m.ev.emit('repairSpark',{x:v.pos.x,y:v.pos.y+1,z:v.pos.z});
  }
  return true;
}
