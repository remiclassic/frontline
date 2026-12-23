import { WEAPONS } from '../config';
import { MAP, MAP_HALF, OBJ_DEFS, WATER_Y } from '../world/Layout';
import type { Match } from './Match';
import type { Soldier } from './Soldier';

export type FieldWeapon = 'emberwake' | 'shatterbell';
export interface FieldCache {
  id:FieldWeapon; x:number; y:number; z:number; yaw:number; readyAt:number;
}
export const isFieldWeapon = (id:string): id is FieldWeapon => id==='emberwake' || id==='shatterbell';
export const fieldColor = {emberwake:'#ffad51', shatterbell:'#87ebff'};
export const fieldRole = {emberwake:'Flamethrower', shatterbell:'Siege pulse'};

// Each anchor is an actual landmark, even on layers that don't score its flag.
// Leave the main road clear. Side trips to the workshops and signal posts pay
// off when fighting over the next village or gate.
const sites: Record<string, [FieldWeapon,string,number,number][]> = {
  'titans-reach': [['emberwake','A',-4,12], ['shatterbell','C',10,14]],
  valley:      [['emberwake','E',-14,-6], ['shatterbell','B',-10,9]],
  frost:       [['emberwake','A',5,-10], ['shatterbell','E',-14,6]],
  dust:        [['emberwake','E',-14,-6], ['shatterbell','A',-7,5]],
  iron:        [['emberwake','D',-12,7], ['shatterbell','A',14,-7]],
  reactor:     [['emberwake','C',-15,-8], ['shatterbell','E',-13,6]],
  jungle:      [['emberwake','E',-14,6], ['shatterbell','D',-7,5]],
  oakheart:    [['emberwake','B',-10,10], ['shatterbell','A',12,-11]],
  frostwatch:  [['emberwake','B',-10,10], ['shatterbell','A',12,11]],
  kingsfall:   [['shatterbell','A',10,-12]],
  ashwick:     [['emberwake','D',-14,-6], ['shatterbell','B',7,-5]],
  blackhammer: [['emberwake','A',10,9], ['shatterbell','C',-7,5]],
  briarwood:   [['emberwake','D',5,-10], ['shatterbell','B',-8,10]],
  frostbite:   [['emberwake','B',5,-10], ['shatterbell','C',-14,6]],
  emberfall:   [['emberwake','D',-11,7], ['shatterbell','A',5,-10]],
  ravenspike:  [['emberwake','D',-7,5], ['shatterbell','B',-14,6]],
};

export function placeFieldCaches(m:Match):FieldCache[] {
  if (m.opts.training || m.hunt || m.frontier || m.scenario || m.zombies || m.colossus?.symmetric || m.mechs?.arena || m.drop) return [];
  const caches:FieldCache[]=[];
  for(const [id,letter,dx,dz] of sites[MAP.id]??[]){
    const o=OBJ_DEFS.find(o=>o.id===letter);
    if(!o)continue;
    // Search deterministically so decoration and team swaps never reroll loot.
    for(let i=0;i<96;i++){
      const r=Math.sqrt(i)*.97, a=i*2.4;
      const x=o.x+dx+r*Math.sin(a), z=o.z+dz+r*Math.cos(a);
      if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-3 || m.nav.isBlocked(x,z))continue;
      const y=m.terrain.heightAt(x,z);
      if(y<WATER_Y+.35 || m.col.resolveCircle({x,z},1.45,y,2.15,.03))continue;
      if(m.dyn.ladders.some(l=>Math.hypot(x-l.x,z-l.z)<3) ||
         m.dyn.doors.some(d=>Math.hypot(x-d.x,z-d.z)<3) ||
         m.vehicles.some(v=>Math.hypot(x-v.pos.x,z-v.pos.z)<5))continue;
      if([[-.65,0],[.65,0],[0,.65],[0,-.65]].some(([u,v])=>Math.abs(m.terrain.heightAt(x+u,z+v)-y)>.18))continue;
      caches.push({id,x,y,z,yaw:Math.atan2(o.x-x,o.z-z),readyAt:0});
      break;
    }
  }
  return caches;
}

export function cacheNear(m:Match) {
  const p=m.player;
  if(m.over || m.shopping || p.state!=='alive' || p.vehicle || p.climbing || p.dragging || p.swimming || p.knockdownT>0 || m.colossus?.riding(p))return;
  return m.caches.find(c=>m.reachableSupply(p,c.x,c.y,c.z,2.65)<Infinity);
}

/** One extra slot follows the kit. Never replace a class tool or a shop purchase. */
export function takeCache(m:Match,c:FieldCache) {
  if(c.readyAt>m.time || cacheNear(m)!==c)return false;
  const p=m.player, last=p.slots.at(-1)!, def=WEAPONS[c.id];
  const have=isFieldWeapon(last.def.id);
  if(have && last.def===def && last.ammo===def.mag)return false;
  p.cur=p.slots.length-Number(have);
  p.holstered=false;
  p.slots[p.cur]={def,ammo:def.mag,reserve:0,mode:0};
  if(have && last.def.id===def.id)p.slot.refillAt=m.time+.33;
  p.reloadT=p.burstLeft=0;
  p.cooldown=Math.max(p.cooldown,.33);
  c.readyAt=m.time+90;
  m.ev.emit('switch');
  m.notice(def.name+' · '+(c.id==='emberwake'?'Hold fire to ignite cover · 14 m':'Four pulses · cracks walls and towers'));
  return true;
}

export function clearFieldSlot(p:Soldier) {
  if(!isFieldWeapon(p.slots.at(-1)!.def.id))return;
  p.slots.pop();
  if(p.cur>=p.slots.length){
    p.cur=0;
    p.burstLeft=p.reloadT=0;
  }
}
