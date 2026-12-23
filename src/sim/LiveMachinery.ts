import type {Match} from './Match';
import type {Blaze} from './Destruction';

const q=(n:number)=>Math.round(n*1000)/1000;
const projectileIds=new WeakMap<object,number>();
let nextProjectile=0;
function projectileId(shot:object){
  if(!projectileIds.has(shot))projectileIds.set(shot,++nextProjectile);
  return projectileIds.get(shot)!;
}
function fuelGroups(m:Match){
  return [m.dyn.shells,m.dyn.sections,m.dyn.breakables,m.built] as Blaze['target'][][];
}

// Additional state stays separate from seat arrays to preserve old decoders.
// Send absolute snapshots so joining after ignition or towing needs no event replay.
export function machineryFrame(m:Match){
  const groups=fuelGroups(m);
  return {
    missiles:m.missiles.map(s=>[projectileId(s),m.soldiers.indexOf(s.owner),m.vehicles.indexOf(s.aircraft),
      q(s.range),q(s.speed??125),...s.pos.toArray().map(q),...s.dir.toArray().map(q)]),
    vehicles:m.vehicles.map(v=>[
      v.tow?m.vehicles.indexOf(v.tow):-1,q(v.steer),q(v.lift),q(v.alt),q(v.rotor),
      v.lights===null?-1:+v.lights,q(v.doorT),q(v.hornT),+v.braking,+v.parked,
      q(v.railDistance),+v.delivered,+v.afloat,+v.requested,
      ...v.mounts.flatMap(a=>[q(a.yaw),q(a.pitch),a.ammo,q(a.cooldown),q(a.refill),a.side])
    ]),
    bridges:m.dyn.bridges.flatMap((d,i)=>d.down?[i]:[]),
    broken:m.dyn.doors.flatMap((d,i)=>d.broken?[i]:[]),
    fires:[...m.destruction.fires.values()].flatMap(f=>{
      const k=groups.findIndex(list=>list.includes(f.target));
      if(k<0)return [];
      const i=k===3?f.target.id:groups[k].indexOf(f.target);
      return [[k,i,q(f.x),q(f.y),q(f.z),q(f.life)]];
    })
  };
}

export function syncMachinery(m:Match,w:ReturnType<typeof machineryFrame>){
  // Effects tracks smoke trails by object identity between snapshots.
  const prior=new Map(m.missiles.map(s=>[projectileIds.get(s),s]));
  m.missiles=(w.missiles??[]).map(([id,who,craft,range,speed,x,y,z,dx,dy,dz])=>{
    const aircraft=m.vehicles[craft];
    const s=prior.get(id)??{pos:aircraft.pos.clone(),dir:aircraft.pos.clone(),range,speed,owner:m.soldiers[who],aircraft};
    s.pos.set(x,y,z);s.dir.set(dx,dy,dz).normalize();s.range=range;s.speed=speed;
    projectileIds.set(s,id);
    return s;
  });
  w.vehicles.forEach(([tow,steer,lift,alt,rotor,lights,doorT,hornT,braking,parked,railDistance,delivered,afloat,requested,...mounts],i)=>{
    const v=m.vehicles[i];
    Object.assign(v,{tow:m.vehicles[tow]??null,steer,lift,alt,rotor,lights:lights===-1?null:!!lights,
      doorT,hornT,braking:!!braking,parked:!!parked,railDistance,delivered:!!delivered,afloat:!!afloat,requested:!!requested});
    v.mounts.forEach((a,j)=>{
      const start=j*6;
      if(mounts.length>=start+6)[a.yaw,a.pitch,a.ammo,a.cooldown,a.refill,a.side]=mounts.slice(start,start+6);
    });
  });
  m.dyn.bridges.forEach((d,i)=>{
    const down=w.bridges.includes(i);
    if(d.down!==down)m.dyn.setDeck(m.col,d,down);
  });
  for(const i of w.broken)m.dyn.doors[i].broken=true;
  const groups=fuelGroups(m),fires=m.destruction.fires;
  fires.clear();
  for(const [k,i,x,y,z,life] of w.fires){
    const target=k===3?m.built.find(b=>b.id===i):groups[k][i];
    if(target)fires.set(target,{x,y,z,life,target,owner:null});
  }
}
