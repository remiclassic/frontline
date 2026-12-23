import {Vector3} from 'three/webgpu';
import type {Match} from './Match';
import {ReachBolt,ReachFlier} from './ReachRaid';
import {smoothstep} from '../core/math';

const q=(n:number)=>Number.isFinite(n)?Math.round(n*1000)/1000:-1e5;
const vec=(v:Vector3)=>v.toArray().map(q);
const read=(v:number[])=>new Vector3().fromArray(v);

export function reachFrame(m:Match){
  const system=m.colossus;
  if(!system)return;
  const works=(['bridge','city','gate'] as const).map(key=>{
    const opened=!!m.dyn.reach?.isOpen(key);
    const unit=system.units.find(u=>u.operation?.work===key);
    return {key,opened,progress:unit?q(smoothstep(key==='bridge'?.41:.62,1,unit.progress)):0};
  });
  const riders=Array.from(system.platforms.riders,([s,{unit,transfer,approach,...r}])=>({
    soldier:m.soldiers.indexOf(s),unit:system.units.indexOf(unit),transfer:transfer&&vec(transfer),
    approach:approach&&vec(approach),...r
  }));
  const engineering={works,riders};
  const a=system.assault;
  if(!a)return {engineering};
  const {chains:c,turrets:t}=a,{raid:r,flight:f}=t;
  return {
    engineering,
    holding:a.holding,hold:a.holdProgress,celebration:q(a.celebration),post:a.post,
    rival:{active:t.rival.active,collapse:t.rival.collapseTime,ankles:t.rival.ankles.map(vec)},
    chains:{stage:c.stage,phase:c.phase,remaining:q(c.remaining),slip:q(c.slip),shieldLost:c.shieldLost,
      liftLost:c.liftLost,banner:c.banner,bannerProgress:q(c.bannerProgress)},
    arms:c.sides.map(s=>({active:s.active,winding:s.winding,windProgress:q(s.windProgress),windTime:q(s.windTime),
      points:[s.anchor,s.wrist,s.lock,s.lever].map(vec)})),
    seat:t.station?t.stations.indexOf(t.station):-1,owner:t.occupant?m.soldiers.indexOf(t.occupant):-1,
    eye:vec(t.eye),stations:t.stations.map(s=>[...vec(s.pos),q(s.yaw),q(s.pitch)]),
    turret:{heat:q(t.heat),overheated:t.overheated,lastShot:q(t.lastShot),progress:q(t.progress),
      trips:t.trips,airTrips:t.airTrips,orbit:q(t.orbit),tripLeft:q(t.tripLeft)},
    targets:t.targets.map(s=>({...s,pos:vec(s.pos)})),
    lines:t.lines.map(s=>({...s,from:vec(s.from),to:vec(s.to)})),
    shots:t.shots.map(s=>({...s,from:vec(s.from),to:vec(s.to)})),
    flight:{phase:f.phase,progress:q(f.progress),yaw:q(f.yaw),pitch:q(f.pitch),roll:q(f.roll),aimYaw:q(f.aimYaw),
      aimPitch:q(f.aimPitch),speed:q(f.speed),boosting:f.boosting,limited:f.limited,circle:f.circle,altitude:q(f.altitude)},
    pilot:vec(f.pos),velocity:vec(f.velocity),impact:vec(r.impact),
    raid:{wave:r.wave,kills:r.kills,impacts:r.impacts,impactAt:q(r.impactAt),scatteredAt:q(r.scatteredAt)},
    craft:r.craft.map(b=>({id:b.id,kind:b.kind,slot:b.slot,side:b.side,pattern:b.pattern,center:vec(b.center),
      pos:vec(b.pos),velocity:vec(b.velocity),hp:q(b.hp),age:q(b.age),yaw:q(b.yaw),pitch:q(b.pitch),roll:q(b.roll),
      charge:q(b.charge),firedAt:q(b.firedAt),hitAt:q(b.hitAt),downAt:q(b.downAt),falling:b.falling,fallTime:q(b.fallTime)})),
    bolts:r.bolts.map(b=>({source:b.source.id,kind:b.source.kind,age:q(b.age),start:vec(b.start),pos:vec(b.pos),
      velocity:vec(b.velocity),target:vec(b.target)}))
  };
}

export function applyReach(m:Match,state:ReturnType<typeof reachFrame>){
  const system=m.colossus;
  if(!system||!state?.engineering)return;
  const works=m.dyn.reach;
  if(works){
    for(const {key,opened,progress} of state.engineering.works){
      if(opened&&!works.isOpen(key)){works.open(key);m.dyn.navDirty=true;}
      else if(!opened)works.progress(key,progress);
    }
    const previous=lastFrame.get(m)??m.time;
    works.update(Math.max(0,m.time-previous));lastFrame.set(m,m.time);
  }
  // The camera and jump controller need the actual support surface, including
  // while joining a moving deck, climbing a ladder or crossing on a palm.
  const riders=system.platforms.riders;
  riders.clear();
  for(const {soldier,unit,transfer,approach,...r} of state.engineering.riders){
    if(!m.soldiers[soldier]||!system.units[unit])continue;
    riders.set(m.soldiers[soldier],{...r,unit:system.units[unit],transfer:transfer&&read(transfer),approach:approach&&read(approach)});
  }
  const a=system.assault;
  if(!a||!state.chains)return;
  const {chains:c,turrets:t}=a,{raid:r,flight:f}=t;
  a.holding=state.holding;a.syncHold(state.hold);a.celebration=state.celebration;a.post=state.post;
  t.rival.active=state.rival.active;t.rival.syncCollapse(state.rival.collapse);
  state.rival.ankles.forEach((v,i)=>t.rival.ankles[i].fromArray(v));
  Object.assign(c,state.chains);
  state.arms.forEach(({points,...data},i)=>{
    const s=c.sides[i];Object.assign(s,data);
    [s.anchor,s.wrist,s.lock,s.lever].forEach((point,j)=>point.fromArray(points[j]));
  });
  const samePilot=t.occupant===m.player&&t.station===t.stations[state.seat]&&state.owner===m.soldiers.indexOf(m.player);
  t.syncSeat(state.seat,m.soldiers[state.owner]);
  t.eye.fromArray(state.eye);
  state.stations.forEach((p,i)=>{
    const s=t.stations[i];s.pos.fromArray(p);
    if(samePilot&&i===state.seat)return;
    s.yaw=p[3];s.pitch=p[4];
  });
  Object.assign(t,state.turret);
  t.targets.length=t.lines.length=t.shots.length=0;
  for(const s of state.targets)t.targets.push({...s,pos:read(s.pos)});
  for(const s of state.lines)t.lines.push({...s,from:read(s.from),to:read(s.to)});
  for(const s of state.shots)t.shots.push({...s,from:read(s.from),to:read(s.to)});
  Object.assign(f,state.flight);f.pos.fromArray(state.pilot);f.velocity.fromArray(state.velocity);
  Object.assign(r,state.raid);r.impact.fromArray(state.impact);
  const previous=new Map(r.craft.map(b=>[b.id,b]));
  r.craft.length=r.bolts.length=0;
  for(const {id,kind,slot,side,pattern,center,pos,velocity,...data} of state.craft){
    const b=previous.get(id)??new ReachFlier(id,kind,slot,side,pattern,read(center));
    b.pos.fromArray(pos);b.velocity.fromArray(velocity);Object.assign(b,data);
    if(data.firedAt===-1e5)b.firedAt=-Infinity;
    r.craft.push(b);
  }
  for(const s of state.bolts){
    // A shot can outlive its source, including when the viewer reconnects.
    const source=r.craft.find(b=>b.id===s.source)??previous.get(s.source)??new ReachFlier(s.source,s.kind,0,0,0,new Vector3());
    const bolt=new ReachBolt(source);
    bolt.start.fromArray(s.start);bolt.pos.fromArray(s.pos);bolt.velocity.fromArray(s.velocity);
    bolt.target.fromArray(s.target);bolt.age=s.age;r.bolts.push(bolt);
  }
}
const lastFrame=new WeakMap<Match,number>();
