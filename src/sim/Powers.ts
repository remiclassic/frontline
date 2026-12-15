import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { BeastEncounter } from './BeastEncounter';
import type { WildBeast } from './WildBeast';

export const POWER_RADIUS={ mending:6, roots:14, echo:36, veil:12 } as const;
export const POWERS={
  bramble:{ name:'Bramble ward', duration:7, cooldown:35, description:'Grow a shield that absorbs up to 24 damage over 7s.' },
  echo:{ name:'Echo pulse', duration:6, cooldown:29, description:'Reveal nearby foot soldiers and beasts in all directions within 36 m for 6s, even through cover.' },
  spring:{ name:'Spring step', duration:8, cooldown:22, description:'Launch 25% faster into each ground jump for 8s. Vaults and air jumps stay the same.' },
  mending:{ name:'Mending mist', duration:8, cooldown:38, description:'Plant a 6 m healing field at your feet. You and allies inside recover 4 health per second for 8s.' },
  roots:{ name:'Root snare', duration:4, cooldown:26, description:'Slow nearby enemies and walking beasts within 14 m for 4s. Committed attacks still land.' },
  veil:{ name:'Moss veil', duration:6, cooldown:32, description:'Hide from soldiers and beasts beyond 12 m for 6s. Attacking breaks the veil.' }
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
  shield: number;
  /** Only paint the creatures caught by this cast, never new arrivals. */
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
  if (id==='echo' || id==='roots' || id==='mending') return true;
  const p=m.player;
  return use.owner===p && use.spawn===p.spawnCount && p.state==='alive' && !p.vehicle &&
    (id!=='veil' || Math.max(p.lastShotT,p.throwAt)<use.start);
}

export function powerState(m:Match, id:PowerId) {
  const use=m.powers[id], active=powerActive(m,id);
  return { id, ...POWERS[id], readyIn:Math.max(0,(use?.readyAt??0)-m.time),
    activeFor:active ? use!.until-m.time : 0, shield:active ? use!.shield : 0, blocked:castBlock(m) };
}

export function veiled(m:Match, target:Soldier, distanceSquared:number) {
  return target===m.player && distanceSquared>POWER_RADIUS.veil**2 && powerActive(m,'veil');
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
    m.reachableSupply(s,at.x,at.y,at.z,POWER_RADIUS.mending)<Infinity;
}
export function updatePowers(m:Match, dt:number) {
  const mist=m.powers.mending;
  if (!mist || mist.until<=m.time) return;
  const health=4*Math.min(dt,mist.until-m.time);
  for (const ally of m.teams[mist.owner.team]) if (inMist(m,ally,mist.pos)) ally.hp=Math.min(100,ally.hp+health);
}

/** A single wave on cast. New arrivals must never inherit a slow or a mark. */
function pulse(m:Match, id:'echo'|'roots', automatic:boolean) {
  const p=m.player, radius2=POWER_RADIUS[id]**2, duration=POWERS[id].duration;
  const targets:PowerTarget[]=[];
  for (const foe of m.teams[1-p.team]) {
    if (foe.state!=='alive' || foe.vehicle || p.pos.distanceToSquared(foe.pos)>radius2) continue;
    if (automatic && (foe.zombieRise>0 || id==='roots' && foe.taggedFor>0)) continue;
    const {x,y,z}=foe.pos;
    if (id==='roots') foe.taggedFor=Math.max(foe.taggedFor,duration);
    else m.addMark(p.team,'infantry',x,y+2,z,p.name,'Echo',duration,foe);
    targets.push({entity:foe,spawn:foe.spawnCount});
  }
  const beasts=m.hunt?[m.hunt]:(m.frontier??m.frostfall)?.wild.beasts??[];
  for (const beast of beasts) {
    if (beast.hp<=0 || p.pos.distanceToSquared(beast.pos)>radius2) continue;
    if (automatic && (beast.state==='rest' || beast.state==='feed' || id==='roots' && beast.snaredUntil>m.time)) continue;
    const {x,y,z}=beast.pos;
    if (id==='roots') {
      if (beast.id==='stormwing' || beast.id==='tidebreaker') continue;
      beast.snaredUntil=m.time+duration;
    } else m.addMark(p.team,'ping',x,y+2,z,p.name,'Beast',duration);
    targets.push({entity:beast});
  }
  return targets;
}

export function activatePower(m:Match, id:PowerId, automatic=false):boolean {
  const p=m.player, state=powerState(m,id);
  function deny(reason:string) { if (!automatic) m.notice(reason); return false; }
  if (state.blocked) return deny(state.blocked);
  if (state.readyIn>0) return deny(state.name+' · Ready in '+Math.ceil(state.readyIn)+'s');
  let message=state.duration+'s';
  let targets:PowerTarget[]|undefined;
  if (id==='mending') {
    if (!m.teams[p.team].some(s=>(!automatic || s.hp<=70) && inMist(m,s,p.pos))) return deny('No wounded allies within 6 m');
    message='Stay inside for healing';
  }
  if (id==='echo' || id==='roots') {
    targets=pulse(m,id,automatic);
    const n=targets.length;
    if (!n) return deny('No targets within '+POWER_RADIUS[id]+' m');
    message=n+(id==='echo'?' revealed':' slowed');
  }
  if (id==='veil') {
    if (Math.max(p.lastShotT,p.throwAt)>=m.time) return deny('Stop attacking to hide');
    for (const foe of m.teams[1-p.team]) {
      if (foe.ai?.target===p && foe.dist2(p)>POWER_RADIUS.veil**2) {
        foe.ai.target=null;
        foe.ai.seen=false;
      }
    }
  }
  const use={ pos:p.pos.clone(), owner:p, spawn:p.spawnCount, start:m.time, until:m.time+state.duration,
    readyAt:m.time+state.cooldown, shield:id==='bramble'?24:0, targets };
  m.powers[id]=use;
  m.ev.emit('power',{id,use});
  m.notice(state.name+' · '+message,true);
  return true;
}
