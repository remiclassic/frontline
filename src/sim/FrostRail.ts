import type { FrostPos } from '../core/FrostfallSave';
import { frostRailStops } from '../world/Frostfall';
import type { Match } from './Match';

const offsets=[[0,0],[0,1.65],[0,-1.65],[-1.5,0],[1.5,0],[-1.5,-1.65],[1.5,-1.65],
  [-1.5,1.65],[1.5,1.65],[0,2.9],[0,-2.9]];

export function passengerDelay(m:Match){
  const e=m.frostfall?.escort;
  if(e?.following&&!e.inside(m.player.pos,4))return 'Wait for '+e.rescue.person+' to board · Stay together';
}

/** Reserve a standing spot for every passenger before moving anyone.
 * A landing temporarily blocked by a patrol stays unavailable. */
export function moveFrostParty(m:Match,to:FrostPos):boolean{
  const p=m.player;
  if(!m.frostfall || m.over || p.state!=='alive' || p.climbing || p.vaulting || p.vehicle || p.dragging)return false;
  if(passengerDelay(m))return false;
  const escort=m.frostfall.escort;
  const party=[p,...m.squad.filter(s=>s!==p && s.state==='alive' && !s.dragging && !s.climbing &&
    !s.vehicle && !s.vaulting && Math.abs(s.pos.y-p.pos.y)<1.8 && s.dist2(p)<9**2)];
  const slots:FrostPos[]=[];
  const required=party.length+Number(!!escort?.following);
  for(const [dx,dz] of offsets){
    const x=to.x+dx,y=to.y,z=to.z+dz;
    if(!Number.isFinite(x+y+z)||Math.abs(m.groundAt(x,z,y)-y)>.16||
      m.col.resolveCircle({x,z},.48,y,1.9)||
      m.soldiers.some(s=>s.state!=='dead'&&!party.includes(s)&&Math.abs(s.pos.y-y)<1.8&&
        (s.pos.x-x)**2+(s.pos.z-z)**2<1.28**2))continue;
    slots.push({x,y,z});
    if(slots.length===required)break;
  }
  if(slots.length!==required)return false;
  // Reserve a landing for everyone before moving the first passenger.
  if(escort?.following)escort.travelTo(slots.splice(1,1)[0]);
  party.forEach((s,i)=>{
    const q=slots[i];
    s.pos.set(q.x,q.y,q.z);
    s.clearLean();
    s.speed=0;
    s.airborne=s.swimming=s.sprinting=false;
    s.ai?.onSpawn(m.time);
  });
  return true;
}

/** Service power and its persistent repair are checked by the expedition.
 * Recheck the station here so a street-level overlap cannot board. */
export function rideRail(m:Match,from:number):boolean {
  const at=frostRailStops[from],p=m.player;
  if(!at||Math.abs(p.pos.y-at.y)>1.45||!Number.isFinite(m.reachableSupply(p,at.x,at.y,at.z,3.4)))return false;
  return moveFrostParty(m,frostRailStops[1-from]);
}
