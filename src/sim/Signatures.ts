import { CLASS_IDS, MEDICAL, type ClassId } from '../config';
import { armorFor } from '../core/Economy';
import type { BeastId, Hunter } from '../core/Hunts';
import type { Match } from './Match';
import { castBlock } from './Powers';
import type { Soldier } from './Soldier';
import type { RayHit } from '../world/Colliders';

type SignatureId = ClassId | BeastId;
interface Signature {
  name: string;
  description: string;
  cooldown: number;
  duration: number;
}

const skills: Record<SignatureId, Signature> = {
  leader: { name:'Rally cry', cooldown:28, duration:6, description:'Restore stamina, clear suppression and halve new suppression for 6s for squadmates within 18 m.' },
  rifleman: { name:'Adrenaline', cooldown:32, duration:6, description:'Refill stamina and take 15% less damage on foot for 6s.' },
  medic: { name:'Triage', cooldown:25, duration:0, description:'Spend kit supplies to dress wounds and heal up to 24 health per ally within 4.5 m, including you.' },
  engineer: { name:'Fortify', cooldown:24, duration:0, description:'Build or mend a structure in front of you, or replenish one sandbag.' },
  support: { name:'Resupply', cooldown:35, duration:0, description:'Restock supplies for you and nearby teammates within 4.5 m.' },
  marksman: { name:'Survey', cooldown:22, duration:8, description:'Mark up to four visible enemies or beasts ahead within 110 m for 8s.' },
  scout: { name:'Trail rush', cooldown:25, duration:5, description:'Refill stamina and sprint 20% faster for 5s.' },
  crewman: { name:'Recovery', cooldown:28, duration:0, description:'Patch a nearby vehicle or use a bandage to stabilise a downed ally.' },
  thornback: { name:'Thornhide', cooldown:32, duration:7, description:'Take 35% less damage from beasts for 7s.' },
  frostfang: { name:'Frost shield', cooldown:28, duration:8, description:'Shake off slows and block 75% of frost damage and all frost slows for 8s.' },
  stonemaw: { name:'Titan might', cooldown:36, duration:12, description:'Refill stamina, resist beast knockdowns and carry 10 kg extra in Wild Frontiers for 12s.' }
};

export function signatureFor(cls:ClassId, beast?:BeastId|null) {
  const id=beast??cls;
  return { id, ...skills[id] };
}

/** Snapshot the same gear as the deployed outfit. Guild armor covers a hunt set. */
export function equipSignatures(m:Match, hunter:Hunter) {
  const id=hunter.equipped;
  m.signatureGear={};
  if (!id || !hunter.records[id].crafted || !(m.hunt || m.frontier || m.frostfall)) return;
  for (const cls of CLASS_IDS) if (!armorFor(hunter,cls)) m.signatureGear[cls]=id;
}

/** One cooldown follows the local player through transfers and respawns.
 * Temporary bonuses belong only to the soldier and life that activated them. */
export interface SignatureUse {
  id: SignatureId;
  owner: Soldier;
  spawn: number;
  /** Captured once so instant actions can finish animating at the work site. */
  start: number;
  pos: Soldier['pos'];
  yaw: number;
  targets: Soldier['pos'][];
  until: number;
  readyAt: number;
}
export function activeSignature(m:Match, s:Soldier) {
  const use=m.liveSkills?m.liveSkills.get(s)?.signature:m.signature;
  if (use && use.until>m.time && use.owner===s && (s===m.player||m.liveSkills) && s.spawnCount===use.spawn &&
      s.state==='alive' && !s.vehicle) return use.id;
}

export function signatureState(m:Match) {
  const p=m.player;
  const skill=signatureFor(p.cls,(m.liveSkills?.get(p)?.gear??m.signatureGear)[p.cls]);
  const readyIn=Math.max(0,(m.signature?.readyAt??0)-m.time);
  const activeFor=activeSignature(m,p)===skill.id ? m.signature!.until-m.time : 0;
  const blocked=castBlock(m) ?? (skill.id==='medic' && p.medSupply<=0 ? 'Restock the medical kit' : undefined);
  return { ...skill, cooldown:skill.cooldown*(1-(m.loot?.base.cooldown??0)/100),
    duration:skill.duration*(1+(m.loot?.base.duration??0)/100), readyIn, activeFor, blocked };
}

function refresh(s:Soldier) {
  s.stamina=1;
  s.winded=false;
}

export function inRallyRange(leader:Soldier, mate:Soldier) {
  return mate.team===leader.team && mate.squad===leader.squad && mate.state==='alive' &&
    !mate.vehicle && leader.pos.distanceToSquared(mate.pos)<=18**2;
}

/** Check sight only on activation. A survey records the last visible position
 * of a creature, never a live track through a wall or a cloud of smoke. */
function survey(m:Match, duration:number) {
  const p=m.player, ox=p.pos.x, oy=p.pos.y+p.eye, oz=p.pos.z;
  const fx=-Math.sin(p.yaw), fz=-Math.cos(p.yaw);
  const hit:RayHit={ t:0,nx:0,ny:0,nz:0,mat:0 };
  let n=0;
  function mark(pos:Soldier['pos'], height:number, contact?:Soldier) {
    const {x,z}=pos, y=pos.y+height;
    const dx=x-ox, dy=y-oy, dz=z-oz, d=Math.hypot(dx,dy,dz);
    if (d>110 || d<.5 || dx*fx+dz*fz<.8*d || m.smoked(ox,oy,oz,x,y,z) ||
        m.col.raycast(ox,oy,oz,dx/d,dy/d,dz/d,d-.4,hit) ||
        m.terrain.raycast(ox,oy,oz,dx/d,dy/d,dz/d,d-.4)<d-.4) return;
    if (contact) contact.spottedT=m.time;
    m.addMark(p.team,contact?'infantry':'ping',x,y+1,z,p.name,contact?'Contact':'Beast',duration,contact);
    n++;
  }
  if (m.hunt?.hp) mark(m.hunt.pos,3);
  for (const s of m.teams[1-p.team]) {
    if (s.state==='alive' && !s.vehicle && !s.zombieRise) mark(s.pos,s.eye,s);
    if (n===4) return n;
  }
  for (const b of (m.frontier??m.frostfall)?.wild.beasts??[]) {
    if (b.hp>0) mark(b.pos,b.spec.height);
    if (n===4) break;
  }
  return n;
}

export function activateSignature(m:Match, automatic=false):boolean {
  const p=m.player, skill=signatureState(m);
  function deny(reason:string) { if (!automatic) m.notice(reason); return false; }
  if (skill.blocked) return deny(skill.blocked);
  if (skill.readyIn>0) return deny(skill.name+' · Ready in '+Math.ceil(skill.readyIn)+'s');
  const targets:SignatureUse['targets']=[];
  let result=Number(skill.duration.toFixed(1))+'s';
  switch (skill.id) {
    case 'leader': {
      let count=0;
      for (const mate of m.squad) {
        if (!inRallyRange(p,mate)) continue;
        refresh(mate);
        mate.suppress=0;
        count++;
      }
      result=count+' rallied';
      break;
    }
    case 'medic':
    case 'support': {
      const healing=skill.id==='medic';
      let count=0;
      for (const mate of m.teams[p.team]) {
        // Skip healthy allies before a line-of-sight test on each auto check.
        if (healing && !mate.bleed && (mate.hp>=100 || automatic && mate.hp>60)) continue;
        if (mate.state!=='alive' || mate.vehicle || !m.canReachPatient(p,mate)) continue;
        if (healing) {
          if (p.medSupply<=0) break;
          // Automatic care leaves one revive in the kit.
          if (automatic && p.medSupply<MEDICAL.reviveCost + Math.min(24,100-mate.hp)*MEDICAL.healCost) continue;
          m.kitHeal(p,mate,24);
        } else if (!m.resupply(mate)) continue;
        if (mate!==p) targets.push(mate.pos.clone());
        count++;
      }
      if (!count) return deny(healing?'No wounds within 4.5 m':'Nearby packs are full');
      result=count+(healing?' treated':' restocked');
      break;
    }
    case 'engineer': {
      const st=m.structureAt(p,3.4);
      if (st && (!st.done || st.hp<st.maxHp)) {
        m.repairStructure(st,140,p);
        targets.push(p.pos.clone().set(st.x,st.y,st.z));
        m.ev.emit('repairSpark',{x:st.x,y:st.y+1,z:st.z});
        result=st.label;
      } else {
        const bag=p.slots.find(sl=>sl.def.kind==='sandbag' && sl.ammo<sl.def.mag);
        if (!bag) return deny('Face an unfinished or damaged structure, or spend a sandbag');
        bag.ammo++;
        result='+1 sandbag';
      }
      break;
    }
    case 'crewman': {
      let nearest, distance=Infinity;
      for (const v of m.vehicles) {
        if (!v.alive || v.team!==p.team || (v.hp>=v.spec.hp && v.mob>=1 && v.eqp>=1)) continue;
        const d=m.reachableSupply(p,v.pos.x,v.pos.y,v.pos.z,v.spec.hz+2.6);
        if (d<distance) { nearest=v; distance=d; }
      }
      if (nearest) {
        result=nearest.spec.name+' · '+m.repairVehicle(nearest,120,true,p);
        targets.push(nearest.pos.clone().setY(nearest.pos.y+nearest.spec.height*.7));
        m.ev.emit('repairSpark',{x:nearest.pos.x,y:nearest.pos.y+1,z:nearest.pos.z});
      } else {
        if (automatic && p.bandages<=1) return false;
        const mate=m.teams[p.team].find(s=>s.state==='down' && !s.vehicle && s.stabT<=0 && m.canReachPatient(p,s));
        if (!mate || !m.stabilise(p,mate)) return deny('Stand by a damaged vehicle or bring a bandage to a downed ally');
        targets.push(mate.pos.clone());
        result=mate.name+' stabilised';
      }
      break;
    }
    case 'marksman': {
      const n=survey(m,skill.duration);
      if (!n) return deny('No visible contacts ahead within 110 m');
      result=n+' marked';
      break;
    }
    case 'scout':
    case 'rifleman':
    case 'stonemaw':
      refresh(p);
      break;
    case 'frostfang':
      p.taggedFor=0;
      break;
  }
  m.signature={ id:skill.id,owner:p,spawn:p.spawnCount,start:m.time,pos:p.pos.clone(),yaw:p.yaw,targets,
    until:m.time+skill.duration,readyAt:m.time+skill.cooldown };
  m.notice(skill.name+' · '+result,true);
  return true;
}
