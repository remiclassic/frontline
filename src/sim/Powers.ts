import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { BeastEncounter } from './BeastEncounter';
import type { WildBeast } from './WildBeast';
import type { Vehicle } from './Vehicle';
import { GADGETS, castGadget, isGadget, plantedGadget, updateGadgets } from './FieldGadgets';
export { absorbBulwark } from './FieldGadgets';

export const POWER_RADIUS={ mending:6, roots:14, echo:36, veil:12 } as const;
export const POWERS={
  bramble:{ name:'Bramble ward', duration:7, cooldown:35, description:'Grow a shield that absorbs up to 24 damage over 7s.' },
  echo:{ name:'Echo pulse', duration:6, cooldown:29, description:'Reveal nearby foot soldiers and beasts in all directions within 36 m for 6s, even through cover.' },
  spring:{ name:'Spring step', duration:8, cooldown:22, description:'Launch 25% faster into each ground jump for 8s. Vaults and air jumps stay the same.' },
  mending:{ name:'Mending mist', duration:8, cooldown:38, description:'Plant a 6 m healing field at your feet. You and allies inside recover 4 health per second for 8s.' },
  roots:{ name:'Root snare', duration:4, cooldown:26, description:'Slow nearby enemies and walking beasts within 14 m for 4s. Committed attacks still land.' },
  veil:{ name:'Moss veil', duration:6, cooldown:32, description:'Hide from soldiers and beasts beyond 12 m for 6s. Attacking breaks the veil.' },
  ...GADGETS
} as const;
export type PowerId=keyof typeof POWERS;
export type PowerTarget={entity:Soldier|BeastEncounter|WildBeast;spawn?:number};
export interface PowerUse {
  pos: Soldier['pos'];
  owner: Soldier;
  spawn: number;
  start: number;
  until: number;
  readyAt: number;
  recharge?: number[];
  shield: number;
  device?:boolean;
  nextScan?:number;
  anchor?:Soldier['pos'];
  launched?:boolean;
  pulseAt?:number;
  service?:Vehicle|Soldier;
  /** Only paint contacts acquired by this cast, never their respawns. */
  targets?: PowerTarget[];
}

/** Shared with class signatures. All casts start on foot in a live battle. */
export function castBlock(m:Match) {
  const p=m.player;
  if (m.over || m.commanding || m.control.tactical || m.shopping || m.drop?.active || m.mechs?.arena ||
      p.state!=='alive' || p.vehicle) return 'Available on foot';
  if (p.swimming || p.airborne || p.climbing || p.vaulting || p.knockdownT>0) return 'Wait for steady footing';
  if (p.dragging) return 'Release the casualty first';
}

/** Cooldowns are shared across soldier switches. Planted and area effects
 * outlive the caster, while a personal buff can only apply to its own life. */
export function powerActive(m:Match, id:PowerId) {
  const use=m.powers[id];
  if (!use || use.until<=m.time || m.over) return false;
  if (id==='echo' || id==='roots' || id==='mending' || plantedGadget(id)) return true;
  const p=m.player;
  return use.owner===p && use.spawn===p.spawnCount && p.state==='alive' && !p.vehicle &&
    (id!=='veil' || Math.max(p.lastShotT,p.throwAt)<use.start);
}

export function powerState(m:Match, id:PowerId) {
  const use=m.powers[id], active=powerActive(m,id);
  const stats=m.loot?.powers[id], module=m.loot?.modules[id];
  const maxCharges=(module?.rarity??0)>=3?2:1;
  const charges=maxCharges===1 ? Number((use?.readyAt??0)<=m.time)
    : maxCharges-(use?.recharge?.filter(t=>t>m.time).length??0);
  const {name,duration,cooldown,description}=POWERS[id];
  return { id,name,description,charges,maxCharges,
    cooldown:cooldown*(1-(stats?.cooldown??0)/100),duration:duration*(1+(stats?.duration??0)/100),
    readyIn:Math.max(0,(use?.readyAt??0)-m.time),
    activeFor:active ? use!.until-m.time : 0, shield:active ? use!.shield : 0, blocked:castBlock(m) };
}

export function powerRadius(m:Match,id:'echo'|'roots'|'mending') {
  return POWER_RADIUS[id]*(1+(m.loot?.powers[id].radius??0)/100);
}

export function veiled(m:Match, target:Soldier, distanceSquared:number) {
  if(distanceSquared<=POWER_RADIUS.veil**2||m.over)return false;
  const covered=(p:Soldier,use?:PowerUse)=>{
    if(!use||use.until<=m.time||use.owner!==p||use.spawn!==p.spawnCount||
       p.state!=='alive'||p.vehicle||Math.max(p.lastShotT,p.throwAt)>=use.start)return false;
    return target===p || !!use.device && target.team===p.team && target.squad===p.squad && !target.vehicle &&
      target.pos.distanceToSquared(p.pos)<=8**2 && Math.max(target.lastShotT,target.throwAt)<use.start;
  };
  if(!m.liveSkills)return covered(m.player,m.powers?.veil);
  for(const [p,state] of m.liveSkills)if(covered(p,state.powers.veil))return true;
  return false;
}

export function absorbBramble(m:Match, amount:number) {
  if (amount<=0 || !powerActive(m,'bramble')) return amount;
  const ward=m.powers.bramble!;
  const absorbed=Math.min(ward.shield,amount);
  ward.shield-=absorbed;
  if (!ward.shield) {
    ward.until=m.time;
    m.notice('Bramble ward broken',true);
  }
  return amount-absorbed;
}

/** Check the space from each patient back to the original cast point.
 * This keeps the field on one floor, with walls blocking its healing. */
function inMist(m:Match, s:Soldier, at:Soldier['pos']) {
  return s.state==='alive' && !s.vehicle && s.hp<100 &&
    m.reachableSupply(s,at.x,at.y,at.z,powerRadius(m,'mending'))<Infinity;
}
export function updatePowers(m:Match, dt:number) {
  updateGadgets(m,dt);
  if (m.powers.echo?.device) scan(m,'echo',m.powers.echo);
  if (m.powers.roots?.device) scan(m,'roots',m.powers.roots);
  if (m.loot?.variant('bramble') && powerActive(m,'bramble')) {
    const p=m.player, heal=3*Math.min(dt,m.powers.bramble!.until-m.time);
    if (m.powers.bramble!.device) repairDrone(m,m.powers.bramble!,heal/3);
    for (const ally of m.squad) if (ally!==p && ally.state==='alive' && ally.hp<100 && !ally.vehicle &&
      m.reachableSupply(ally,p.pos.x,p.pos.y,p.pos.z,6)<Infinity) {
      const applied=Math.min(100-ally.hp,heal);
      ally.hp+=applied;
      m.fieldSupport(p,'healing',applied);
    }
  }
  const mist=m.powers.mending;
  if (!mist || mist.until<=m.time) return;
  if (mist.device) {
    // A downed caster leaves a stationary field for surviving allies. Never
    // teleport the device to a new body or a new life.
    if (following(m,mist)) mist.pos.copy(mist.owner.pos);
    mist.service=undefined;
  }
  const stats=m.loot?.powers.mending;
  const health=4*Math.min(dt,mist.until-m.time)*(1+(stats?.skillPower??0)/100)*(1+(stats?.healing??0)/100);
  for (const ally of m.teams[mist.owner.team]) if (inMist(m,ally,mist.pos)) {
    const applied=Math.min(100-ally.hp,health);
    ally.hp+=applied;
    if (mist.device && ally!==mist.owner && !mist.service) mist.service=ally;
    if (ally!==mist.owner) m.fieldSupport(mist.owner,'healing',applied);
  }
}

function following(m:Match,use:PowerUse) {
  return use.owner===m.player && use.spawn===m.player.spawnCount && m.player.state==='alive' && !m.player.vehicle;
}

function repairDrone(m:Match,use:PowerUse,dt:number) {
  const p=m.player;
  use.service=undefined;
  let nearest=Infinity;
  for(const v of m.vehicles) {
    if (!v.alive || v.team!==p.team || v.hp>=v.spec.hp || v.convoy) continue;
    const d=m.reachableSupply(p,v.pos.x,v.pos.y,v.pos.z,10);
    if (d<nearest) { nearest=d; use.service=v; }
  }
  if(use.service) m.repairVehicle(use.service,32*dt,true,p);
}

/** Higher-level sensors can catch a new arrival, but never reapply debuffs
 * to a previous target. Their effects cannot extend past the original cast. */
function scan(m:Match,id:'echo'|'roots',use:PowerUse) {
  if (use.until<=m.time) return;
  if (id==='echo' && following(m,use)) use.pos.copy(use.owner.pos);
  if (m.time<(use.nextScan??Infinity)) return;
  use.nextScan=m.time+(id==='echo'?1:.5);
  pulse(m,id,false,use.until-m.time,use);
}
function pulse(m:Match, id:'echo'|'roots', automatic:boolean, duration:number, use?:PowerUse) {
  const p=use?.owner??m.player, origin=use?.pos??p.pos, radius2=powerRadius(m,id)**2, variant=m.loot?.variant(id);
  const targets:PowerTarget[]=use?.targets??[];
  const seen=use && new Set(targets.map(t=>t.entity));
  for (const foe of m.teams[1-p.team]) {
    if (foe.state!=='alive' || foe.vehicle || origin.distanceToSquared(foe.pos)>radius2 || seen?.has(foe)) continue;
    if (automatic && (foe.zombieRise>0 || id==='roots' && foe.taggedFor>0)) continue;
    const {x,y,z}=foe.pos;
    if (id==='roots' || variant) foe.taggedFor=Math.max(foe.taggedFor,id==='roots'?duration:Math.min(2,duration));
    if (id==='echo' || variant) m.addMark(p.team,'infantry',x,y+2,z,p.name,'Echo',duration,foe);
    targets.push({entity:foe,spawn:foe.spawnCount});
  }
  const beasts=m.hunt?[m.hunt]:(m.frontier??m.frostfall)?.wild.beasts??[];
  for (const beast of beasts) {
    if (beast.hp<=0 || origin.distanceToSquared(beast.pos)>radius2 || seen?.has(beast)) continue;
    if (automatic && (beast.state==='rest' || beast.state==='feed' || id==='roots' && beast.snaredUntil>m.time)) continue;
    const {x,y,z}=beast.pos;
    if (id==='roots') {
      if (beast.id==='stormwing' || beast.id==='tidebreaker') continue;
      beast.snaredUntil=m.time+duration;
    }
    if (id==='echo' || variant) m.addMark(p.team,'ping',x,y+2,z,p.name,'Beast',duration);
    targets.push({entity:beast});
  }
  return targets;
}

export function activatePower(m:Match, id:PowerId, automatic=false):boolean {
  const p=m.player, state=powerState(m,id);
  function deny(reason:string) { if (!automatic) m.notice(reason); return false; }
  if (state.blocked) return deny(state.blocked);
  if (state.readyIn>0) return deny(state.name+' · Ready in '+Math.ceil(state.readyIn)+'s');
  let message=Number(state.duration.toFixed(1))+'s';
  let targets:PowerTarget[]|undefined;
  if (id==='mending') {
    if (!m.teams[p.team].some(s=>(!automatic || s.hp<=70) && inMist(m,s,p.pos)))
      return deny('No wounded allies within '+Math.round(powerRadius(m,id))+' m');
    if (m.loot?.variant(id)) m.loot.shield=Math.min(m.loot.base.shield+24,m.loot.shield+12);
    message=m.loot?.device(id)?'Medic drone deployed':'Stay inside for healing';
  }
  if (id==='echo' || id==='roots') {
    targets=pulse(m,id,automatic,state.duration);
    const n=targets.length;
    if (!n && (automatic || !m.loot?.device(id))) return deny('No targets within '+Math.round(powerRadius(m,id))+' m');
    message=n?n+(id==='echo'?' revealed':' slowed'):id==='echo'?'Survey drone deployed':'Thorn beacon planted';
  }
  if (id==='veil') {
    if (Math.max(p.lastShotT,p.throwAt)>=m.time) return deny('Stop attacking to hide');
    if (m.loot?.variant(id)) p.taggedFor=p.suppress=0;
    for (const foe of m.teams[1-p.team]) {
      if (foe.ai?.target===p && foe.dist2(p)>POWER_RADIUS.veil**2) {
        foe.ai.target=null;
        foe.ai.seen=false;
      }
    }
  }
  const use:PowerUse={ pos:p.pos.clone(), owner:p, spawn:p.spawnCount, start:m.time, until:m.time+state.duration,
    readyAt:m.time+state.cooldown, shield:id==='bramble'?24*(1+(m.loot?.powers.bramble.skillPower??0)/100):0, targets };
  if (m.loot?.device(id)) {
    use.device=true;
    if (id==='echo' || id==='roots') use.nextScan=m.time+(id==='echo'?1:.5);
    if (id==='spring') for (const ally of m.squad) {
      if (ally.state!=='alive' || ally.vehicle || m.reachableSupply(p,ally.pos.x,ally.pos.y,ally.pos.z,8)===Infinity) continue;
      for (const s of ally.slots) if(s.def.kind==='gun' && s.def.reserve>0)
        s.reserve=Math.min(s.def.reserve,s.reserve+Math.ceil(s.def.reserve*.15));
    }
  }
  if(isGadget(id)){
    const blocked=castGadget(m,id,use,automatic);
    if(blocked)return deny(blocked);
  }
  if (state.maxCharges>1) {
    // A second charge never stacks an active instance. Spent charges recover
    // in order, even if the player changes bodies or respawns.
    const queue=m.powers[id]?.recharge?.filter(t=>t>m.time)??[];
    queue.push((queue.at(-1)??m.time)+state.cooldown);
    use.recharge=queue;
    use.readyAt=queue.length===state.maxCharges ? Math.max(use.until,queue[0]) : use.until;
  }
  m.powers[id]=use;
  m.ev.emit('power',{id,use});
  m.notice(state.name+' · '+message,true);
  return true;
}
