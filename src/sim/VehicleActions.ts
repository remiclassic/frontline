import type { Match } from './Match';
import type { Soldier } from './Soldier';
import type { Vehicle } from './Vehicle';
import { WATER_Y, MAP_HALF } from '../world/Layout';

/** A driver may switch off only at rest. Passenger stops use the AI driver's
 * existing wait timer and must not interrupt assigned jobs or moving trains. */
export function parkOrRequest(m:Match,s:Soldier) {
  const v=s.vehicle;
  if(!v?.alive||s.state!=='alive'||v.seats[s.seat]!==s)return 'No active seat';
  if(v.driver!==s){
    if(!v.driver?.ai||!v.ai)return 'No driver available';
    if(v.spec.move!=='ground'||v.railLength||v.afloat)return 'Stops available on land only';
    if(v.ai.job||v.tow||m.tasks.jobs.has(v.driver))return 'Driver on assignment';
    if(v.stopUntil>m.time)return 'Stop already requested';
    v.stopUntil=m.time+6;
    v.ai.wait=Math.max(v.ai.wait,v.stopUntil);
    return 'Stopping for 6 seconds';
  }
  if(v.spec.move==='air' && v.alt>0.3)return 'Land before parking';
  if(Math.abs(v.speed)>0.75)return 'Slow down before parking';
  v.parked=!v.parked;
  v.braking=v.parked;
  v.speed=v.throttle=v.lift=v.steerIn=0;
  return v.parked?'Parked · engine off':'Engine started';
}

export function lightGroundVehicle(v:Vehicle){
  return v.spec.move==='ground'&&!v.afloat&&(v.type==='atv'||(v.type==='rover'&&(v.variant==='sidecar'||v.variant==='standard')));
}

/** An impulse travels through the regular uncrewed driving and collision model.
 * Only the nose and tail afford a grip. Never displace an occupied or held rig. */
export function pushVehicle(m:Match,s:Soldier,v:Vehicle){
  if(!lightGroundVehicle(v)||s.team!==v.team||v.occupied||v.tow||v.requested||
    m.tasks.owner(v)||m.vehicles.some(r=>r.tow===v))return 'Choose an empty, unassigned light vehicle';
  if(s.swimming||s.climbing||s.airborne||s.prone||s.winded||s.dragging||s.vehicle||
    s.state!=='alive'||!m.canBoard(s,v))return 'Stand next to the vehicle';
  if(Math.abs(v.speed)>0.25)return 'Wait for it to stop';
  const fx=-Math.sin(v.yaw),fz=-Math.cos(v.yaw);
  const dx=v.pos.x-s.pos.x,dz=v.pos.z-s.pos.z;
  const along=fx*dx+fz*dz;
  if(Math.abs(along)<v.spec.hz*0.65||Math.abs(dx*fz-dz*fx)>v.spec.hx+0.45)return 'Push from the front or back';
  const sign=Math.sign(along),reach=sign*(v.spec.hz+0.85);
  const x=v.pos.x+fx*reach,z=v.pos.z+fz*reach;
  const y=m.groundAt(x,z,v.pos.y+0.6);
  if(Math.max(Math.abs(x),Math.abs(z))>MAP_HALF-4||y<WATER_Y-0.4||Math.abs(v.pos.y-y)>1.1)return 'Need level ground';
  if(m.vehicles.some(q=>q!==v&&q.alive&&Math.abs(q.pos.y-y)<2&&Math.hypot(q.pos.x-x,q.pos.z-z)<q.spec.hz+0.6)||
    m.soldiers.some(q=>q!==s&&!q.vehicle&&q.state!=='dead'&&Math.abs(q.pos.y-y)<2&&Math.hypot(q.pos.x-x,q.pos.z-z)<v.spec.hx+0.65))
    return 'Path occupied';
  v.steer=0;
  v.speed=sign*2.65;
  v.noBoardT=Math.max(v.noBoardT,m.time+1.2);
  return 'Pushing '+v.spec.name;
}
