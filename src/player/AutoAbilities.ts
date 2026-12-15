import { MEDICAL } from '../config';
import { moves, type BeastEncounter } from '../sim/BeastEncounter';
import type { Match } from '../sim/Match';
import { activatePower, powerActive, POWER_RADIUS, type PowerId } from '../sim/Powers';
import { activateSignature, activeSignature, inRallyRange, type SignatureUse } from '../sim/Signatures';
import type { Soldier } from '../sim/Soldier';
import type { WildBeast } from '../sim/WildBeast';

const triggers:Record<PowerId|SignatureUse['id'],string>={
  bramble:'After taking damage',
  echo:'Foes within 36 m',
  spring:'On a ground jump',
  mending:'At rest, you or an ally at 70 HP or less',
  roots:'Foes within 14 m',
  veil:'Under distant fire while not attacking',
  grapple:'Never · tap to grapple',
  sentry:'Foot soldiers within 18 m',
  bulwark:'When you or a close squadmate take damage',
  rally:'Squad pinned or exhausted',
  recall:'Never · tap to recall',
  tracker:'A nearby beast trail or upgraded contact',
  jammer:'Opposing foot soldiers within 12 m',
  cache:'At rest with a nearby squadmate low on reserves',
  leader:'Squad pinned or exhausted',
  rifleman:'After a hit at 60 HP or less',
  medic:'Nearby bleeding or 60 HP or less',
  engineer:'Facing repairs or short a sandbag',
  support:'Low ammo or supplies nearby',
  marksman:'Aiming toward visible foes',
  scout:'Sprinting below 40% stamina',
  crewman:'Near a damaged vehicle or casualty',
  thornback:'Incoming beast attack',
  frostfang:'Slowed or facing a frost attack',
  stonemaw:'Incoming charge or slam'
};

export function autoTrigger(id:string):string {
  return Object.hasOwn(triggers,id)?triggers[id as keyof typeof triggers]:'';
}

function distantThreat(m:Match) {
  const p=m.player, range=POWER_RADIUS.veil**2;
  if (m.hunt?.engaged && m.hunt.hp>0 && p.dist2(m.hunt)>range) return true;
  if ((m.frontier??m.frostfall)?.wild.beasts.some(b=>b.hp>0 && b.prey===p && p.dist2(b)>range)) return true;
  return m.teams[1-p.team].some(s=>s.state==='alive' && !s.vehicle && p.dist2(s)>range &&
    (s.ai?.target===p || s===p.lastAttacker && m.time-p.lastHurtT<3));
}

function lowSupplies(s:Soldier) {
  return s.bandages===0 && s.maxBandages>0 || s.cls==='medic' && s.medSupply<MEDICAL.supply*.35 ||
    s.slots.some(sl=>sl.def.kind==='gun' && sl.def.reserve>0 && sl.reserve<=sl.def.reserve*.5);
}

/** Only spend a hunt defense inside the warning shape. A beast winding
 * up against another squadmate can be nearby but facing away. */
function threatened(p:Soldier,b:BeastEncounter|WildBeast) {
  if (b.hp<=0 || b.state!=='windup') return false;
  const move='move' in b?b.move:moves[b.attack];
  const center=b.attack==='pounce'?b.target:b.pos;
  const x=p.pos.x-center.x, z=p.pos.z-center.z;
  const forward=-x*Math.sin(b.yaw)-z*Math.cos(b.yaw);
  if (b.attack==='charge' && 'length' in move) {
    const along=Math.min(move.length,Math.max(0,forward));
    return Math.hypot(x+along*Math.sin(b.yaw),z+along*Math.cos(b.yaw))<=move.radius;
  }
  const d=Math.hypot(x,z);
  return d<=move.radius && (!('half' in move) || forward>=d*Math.cos(move.half));
}

function needsSignature(m:Match, id:SignatureUse['id'], protectedNow:boolean) {
  const p=m.player;
  switch (id) {
    case 'leader':
      return m.squad.some(s=>(s.suppress>=.4 || s.stamina<=.2) && inRallyRange(p,s));
    case 'rifleman':
      return !protectedNow && p.hp<=60 && m.time-p.lastHurtT<1;
    case 'scout':
      return p.sprinting && p.stamina<.4;
    case 'support':
      return m.teams[p.team].some(s=>s.state==='alive' && !s.vehicle && p.dist2(s)<=4.5**2 &&
        lowSupplies(s) && m.canReachPatient(p,s));
    case 'marksman':
      return p.aimWeight>.8 && !powerActive(m,'echo');
    case 'medic':
    case 'crewman':
    case 'engineer':
      // Cast checks already handle proximity, obstructions and supplies.
      return true;
    case 'thornback':
    case 'frostfang':
    case 'stonemaw': {
      if (id==='frostfang' && p.taggedFor>0) return true;
      if (id==='thornback' && protectedNow) return false;
      const beasts=m.hunt?[m.hunt]:(m.frontier??m.frostfall)?.wild.beasts??[];
      return beasts.some(b=>threatened(p,b) &&
        (id==='thornback' || (id==='frostfang' ? b.attack==='frost' : b.attack==='charge' || b.attack==='slam')));
    }
  }
}

/** At most one cast per check. Protect the player before spending a
 * support cooldown. Resolve target eligibility in the normal cast path. */
export function tryAutoAbility(m:Match, picks:PowerId[], attacking:boolean):boolean {
  const p=m.player, active=activeSignature(m,p);
  const protectedNow=powerActive(m,'bramble') || powerActive(m,'veil') || active==='rifleman' || active==='thornback';
  const ready=(id:PowerId)=>picks.includes(id) && (m.powers[id]?.readyAt??0)<=m.time;
  const signature=m.signatureGear[p.cls]??p.cls;
  const canSign=(m.signature?.readyAt??0)<=m.time;
  if (!protectedNow) {
    if (ready('bramble') && m.time-p.lastHurtT<1) return activatePower(m,'bramble',true);
    if (ready('veil') && !attacking && !p.burstLeft && m.time-Math.max(p.lastShotT,p.throwAt)>.65 &&
        (m.time-p.lastHurtT<3 || p.suppress>=.4) && distantThreat(m)) return activatePower(m,'veil',true);
  }
  if (ready('roots') && activatePower(m,'roots',true)) return true;
  if (ready('bulwark') && m.squad.some(s=>s.state==='alive'&&!s.vehicle&&m.time-s.lastHurtT<1&&s.dist2(p)<=25)
      && activatePower(m,'bulwark',true)) return true;
  if (ready('jammer') && activatePower(m,'jammer',true)) return true;
  if (ready('sentry') && activatePower(m,'sentry',true)) return true;
  if (ready('rally') && m.squad.some(s=>s.state==='alive'&&!s.vehicle&&s.dist2(p)<=100&&(s.suppress>=.4||s.stamina<.25))
      && activatePower(m,'rally',true)) return true;
  if (ready('cache') && p.speed<1 && m.squad.some(s=>s.state==='alive'&&!s.vehicle&&s.dist2(p)<=25&&lowSupplies(s))
      && activatePower(m,'cache',true)) return true;
  if (ready('tracker') && activatePower(m,'tracker',true)) return true;
  if (canSign && needsSignature(m,signature,protectedNow) && activateSignature(m,true)) return true;
  if (ready('mending') && p.speed<1 && activatePower(m,'mending',true)) return true;
  return ready('echo') && active!=='marksman' && activatePower(m,'echo',true);
}
