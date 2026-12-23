import {Vector3} from 'three/webgpu';
import type {Match} from './Match';
import {WildBeast} from './WildBeast';
import type {BeastEncounter} from './BeastEncounter';

const q=(n:number)=>Math.round(n*100)/100;
export function pose(b:WildBeast|BeastEncounter){
  return {pos:b.pos.toArray().map(q),target:b.target.toArray().map(q),
    state:b.state,attack:b.attack,hp:q(b.hp),yaw:q(b.yaw),progress:q(b.progress),phase:b.phase,armor:b.armor};
}
export function place(b:WildBeast|BeastEncounter,s:ReturnType<typeof pose>){
  const {pos,target,...data}=s;
  b.pos.fromArray(pos);b.target.fromArray(target);Object.assign(b,data);
}
export function wildFrame(m:Match){
  const h=m.hunt,f=m.frontier;
  if(h?.mountain){
    const a=h.mountain;
    return {boss:pose(h),engaged:h.engaged,mountain:{
      plate:a.plate,weak:a.weakPoint.toArray().map(q),completed:a.completed,
      sites:a.sites.map(s=>[q(s.pos.x),q(s.pos.y),q(s.pos.z),q(s.hp),s.active,Number.isFinite(s.changedAt)?q(s.changedAt):null] as const),
      pack:a.pack.members.map(b=>[q(b.pos.x),q(b.pos.y),q(b.pos.z),q(b.yaw),q(b.hp),b.maxHp,b.leader,b.phase,
        q(b.speed),q(b.progress),b.alert,b.routed,Number.isFinite(b.hurtAt)?q(b.hurtAt):null,
        Number.isFinite(b.diedAt)?q(b.diedAt):null,b.site?.id??-1] as const)
    }};
  }
  if(h?.valley)return {boss:pose(h),engaged:h.engaged,herd:h.valley.herd.map(a=>[
    q(a.pos.x),q(a.pos.y),q(a.pos.z),q(a.yaw),q(a.hp),q(a.progress),a.phase,q(a.speed),a.inside
  ] as const)};
  if(f)return {evac:f.evac,boarding:q(f.boarding),personal:f.personal,
    sites:f.sites.map(s=>[s.id,s.kind,s.good,s.count,s.color,...s.pos.toArray().map(q)] as const),
    pads:f.exits.map(e=>[e.active,q(e.progress),e.contested] as const),
    cargo:m.soldiers.filter(s=>s.isPlayer).map(s=>f.cargo(s)),
    beasts:f.wild.beasts.map(b=>({id:b.id,uid:b.uid,...pose(b)}))};
}
export function applyWild(m:Match,w:ReturnType<typeof wildFrame>,seat:number){
  const h=m.hunt,f=m.frontier;
  if(h?.mountain&&w?.mountain){
    const a=h.mountain,snap=w.mountain;
    place(h,w.boss);h.engaged=w.engaged;
    a.plate=snap.plate;a.weakPoint.fromArray(snap.weak);a.completed=snap.completed;
    snap.sites.forEach(([x,y,z,hp,active,changedAt],i)=>{
      const site=a.sites[i];
      site.pos.set(x,y,z);site.hp=hp;site.active=active;site.changedAt=changedAt??-Infinity;
    });
    // A late join can skip the call for reinforcements. Reconstruct every visible
    // creature by its stable simulation index, without running local pack AI.
    const pack=a.pack.members;
    pack.length=snap.pack.length;
    snap.pack.forEach(([x,y,z,yaw,hp,maxHp,leader,phase,speed,progress,alert,routed,hurtAt,diedAt,site],id)=>{
      const pos=pack[id]?.pos??new Vector3();
      pos.set(x,y,z);
      const data={id,pos,yaw,hp,maxHp,leader,phase,speed,progress,alert,routed,hurtAt:hurtAt??-Infinity,
        diedAt:diedAt??-Infinity,site:a.sites[site]};
      if(pack[id])Object.assign(pack[id],data);
      else pack[id]={...data,home:pos.clone(),goal:pos.clone(),nextGoal:0,route:0,path:[],side:id%2?-1:1};
    });
  }
  if(h?.valley&&w?.herd){
    place(h,w.boss);h.engaged=w.engaged;
    w.herd.forEach(([x,y,z,yaw,hp,progress,phase,speed,inside],i)=>{
      const herd=h.valley!.herd;
      const a=herd[i]??={...herd[0],id:i,pos:new Vector3(),leader:false,cave:false,maxHp:84};
      if(!a)return;
      a.pos.set(x,y,z);Object.assign(a,{yaw,hp,progress,phase,speed,inside});
    });
  }
  if(f&&w?.sites){
    f.personal=w.personal;f.evac=w.evac;f.boarding=w.boarding;
    f.carried.set(m.player,w.cargo[seat]??{});
    f.sites.length=w.sites.length;
    w.sites.forEach(([id,kind,good,count,color,x,y,z],i)=>{
      const s=f.sites[i]??={id,kind,good,count,color,pos:new Vector3(),yield:0,refresh:0,until:0};
      s.pos.set(x,y,z);Object.assign(s,{id,kind,good,count,color});
    });
    w.pads.forEach(([active,progress,contested],i)=>Object.assign(f.exits[i],{active,progress,contested}));
    f.wild.beasts.length=w.beasts.length;
    w.beasts.forEach((s,i)=>{
      if(f.wild.beasts[i]?.uid!==s.uid)f.wild.beasts[i]=new WildBeast(s.id);
      const b=f.wild.beasts[i];b.uid=s.uid;place(b,s);
    });
  }
}
