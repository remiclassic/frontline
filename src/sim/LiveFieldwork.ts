import type {Match} from './Match';
import type {PlayerController} from '../player/PlayerController';
import {STRUCT_IDS,STRUCTS,WEAPONS} from '../config';
import {powerState} from './Powers';
import {signatureState} from './Signatures';
import {defaultAbilities} from '../core/AbilityLoadout';

import type {PowerId,PowerUse} from './Powers';
import type {Soldier} from './Soldier';

function casts(m:Match){
  const beasts=m.hunt?[m.hunt]:(m.frontier??m.frostfall)?.wild.beasts??[];
  return Array.from(m.liveSkills??[],([owner,state])=>{
    const powers=Object.entries(state.powers).flatMap(([key,cast])=>{
      if(!cast||cast.until<=m.time)return [];
      const {pos,start,until,readyAt,spawn,shield,device,anchor,pulseAt,targets}=cast;
      return [{key:key as PowerId,pos:pos.toArray(),start,until,readyAt,spawn,shield,device,
        anchor:anchor?.toArray(),pulseAt,service:cast.service?('slots' in cast.service?
          {soldier:m.soldiers.indexOf(cast.service)}:{vehicle:m.vehicles.indexOf(cast.service)}):undefined,targets:targets?.slice(0,28).map(({entity,spawn})=>({
          index:m.soldiers.indexOf(entity as Soldier),spawn,beast:beasts.findIndex(b=>b===entity)
        }))}];
    });
    const sig=state.signature;
    const signature=sig&&Math.max(sig.until,sig.start+2)>m.time?{
      id:sig.id,spawn:sig.spawn,start:sig.start,until:sig.until,readyAt:sig.readyAt,yaw:sig.yaw,
      pos:sig.pos.toArray(),targets:sig.targets.slice(0,6).map(v=>v.toArray())
    }:undefined;
    return {index:m.soldiers.indexOf(owner),powers,signature};
  });
}

// Send absolute values only. Scene objects, navigation handles and owner references stay local.
export function fieldwork(m:Match){
  return {
    casts:casts(m),rally:m.rally, rallyCd:m.rallyCd,
    marks:m.marks.filter(q=>q.team===0).map(({soldier,vehicle,...mark})=>mark),
    camps:m.fobs.map(({cols,nav,...camp})=>camp),
    structures:m.built.map(({col,nav,builder,...st})=>st),
    trucks:m.vehicles.map(v=>[v.cargo,v.ammoCargo]),
    items:m.soldiers.flatMap((s,index)=>s.isPlayer?[{index,ids:s.slots.map(sl=>sl.def.id)}]:[]),
    caches:m.caches.map(c=>c.readyAt),
    fixtures:m.dyn.fixtures.map(f=>[+f.lit,f.stock]),
    packs:m.soldiers.flatMap((s,i)=>s.isPlayer?[[i,...s.slots.flatMap(sl=>[sl.ammo,sl.reserve,sl.mode])]]:[]),
    care:m.soldiers.map(s=>[s.grenades,s.smokes,s.bandages,s.medSupply,s.bleed,s.slot.mode,
      s.dragging?m.soldiers.indexOf(s.dragging):-1,+s.carrying,+s.holstered,
      Math.round(s.reviveProg*100),s.reviver?m.soldiers.indexOf(s.reviver):-1,Math.ceil(s.stabT)])
  };
}
export function fieldPanel(m:Match,pc:PlayerController,notice:string){
  const {open,kind,x,z,yaw,err,site,truck}=pc.build;
  const skills=[...(pc.abilities.override??defaultAbilities(m.player.cls)).map(id=>powerState(m,id)),signatureState(m)];
  return {open,kind,x,z,yaw,err,site:site?.id,truck:truck?m.vehicles.indexOf(truck):-1,
    notice,prompt:pc.prompt,progress:Math.max(pc.treatProg,pc.reviveTarget?.reviveProg??0),
    skills:skills.map((q,i)=>['−','=','/'][i]+' '+q.name+(q.readyIn>0?' '+Math.ceil(q.readyIn)+'s':'' )).join(' · ')};
}
// A pickup can append an equipment slot. Rebuild the slot list before the pose reads its index.
export function syncItems(m:Match,w:ReturnType<typeof fieldwork>){
  for(const {index,ids} of w.items??[]){
    const slots=m.soldiers[index].slots;
    for(const [i,id] of ids.entries()){
      if(slots[i]?.def.id!==id&&Object.hasOwn(WEAPONS,id))slots[i]={def:WEAPONS[id],ammo:0,reserve:0,mode:0};
    }
    slots.length=ids.length;
  }
}
export function syncFieldwork(m:Match,w:ReturnType<typeof fieldwork>){
  w.caches?.forEach((readyAt,i)=>{if(m.caches[i])m.caches[i].readyAt=readyAt;});
  w.fixtures?.forEach(([lit,stock],i)=>{if(m.dyn.fixtures[i])Object.assign(m.dyn.fixtures[i],{lit:!!lit,stock});});
  if(w.casts){
    const beasts=m.hunt?[m.hunt]:(m.frontier??m.frostfall)?.wild.beasts??[];
    m.liveSkills=new Map();
    for(const {index,powers,signature} of w.casts){
      const owner=m.soldiers[index];
      if(!owner)continue;
      const vector=(v:number[])=>owner.pos.clone().fromArray(v);
      const active:Partial<Record<PowerId,PowerUse>>={};
      for(const {key,pos,anchor,targets,service,...use} of powers){
        active[key]={...use,owner,pos:vector(pos),anchor:anchor&&vector(anchor),
          service:service?.soldier!==undefined?m.soldiers[service.soldier]:service?.vehicle!==undefined?m.vehicles[service.vehicle]:undefined,
          targets:targets?.flatMap(t=>{const entity=m.soldiers[t.index]??beasts[t.beast];return entity?[{entity,spawn:t.spawn}]:[];})};
      }
      m.liveSkills.set(owner,{powers:active,signature:signature&&{...signature,owner,
        pos:vector(signature.pos),targets:signature.targets.map(vector)}});
    }
  }
  if(m.rally?.id!==w.rally?.id){
    if(m.rally)m.ev.emit('rallyRemove',m.rally);
    m.rally=w.rally;
    if(m.rally)m.ev.emit('rallyAdd',m.rally);
  }else if(m.rally&&w.rally)m.rally.uses=w.rally.uses;
  m.rallyCd=w.rallyCd;
  m.marks=w.marks.map(q=>({...q,soldier:null,vehicle:null}));
  for(const f of m.fobs.slice())if(!w.camps.some(c=>c.id===f.id))m.removeFob(f);
  for(const c of w.camps){
    const f=m.fobs.find(f=>f.id===c.id)??m.installFob(c.team,c.x,c.z,c.yaw,c.supplies,c.ammo,c.id);
    Object.assign(f,c);
  }
  for(const st of m.built.slice())if(!w.structures.some(c=>c.id===st.id))m.removeStructure(st);
  for(const c of w.structures){
    const st=m.built.find(st=>st.id===c.id)??m.installStructure(c.team,c.kind,c.x,c.z,c.yaw,c.id);
    const finished=!st.done&&c.done;
    Object.assign(st,c);
    if(finished)m.ev.emit('structDone',st);
  }
  w.trucks.forEach(([cargo,ammoCargo],i)=>{if(m.vehicles[i])Object.assign(m.vehicles[i],{cargo,ammoCargo});});
  for(const [index,...pack] of w.packs??[]){
    m.soldiers[index].slots.forEach((sl,i)=>{
      if(i*3+2<pack.length)[sl.ammo,sl.reserve,sl.mode]=pack.slice(i*3,i*3+3);
    });
  }
  m.soldiers.forEach(s=>s.draggedBy=null);
  w.care.forEach(([grenades,smokes,bandages,medSupply,bleed,mode,index,carrying,holstered,progress=0,reviver=-1,stabT=-99],i)=>{
    const s=m.soldiers[i];
    Object.assign(s,{grenades,smokes,bandages,medSupply,bleed,carrying:!!carrying,holstered:!!holstered});
    s.reviveProg=progress/100;s.reviver=m.soldiers[reviver]??null;s.stabT=stabT;
    s.slot.mode=mode;s.dragging=m.soldiers[index]??null;
    if(s.dragging)s.dragging.draggedBy=s;
  });
}
export function syncPanel(m:Match,pc:PlayerController,q:ReturnType<typeof fieldPanel>){
  const site=m.fobs.find(f=>f.id===q.site)??null,truck=m.vehicles[q.truck]??null;
  const {open,kind,x,z,yaw,err}=q;
  Object.assign(pc.build,{open,kind,x,z,yaw,err,site,truck});
  if(!open)return;
  const menu=kind?(kind==='camp'?'Forward camp':STRUCTS[kind].name+' · R rotate'):
    STRUCT_IDS.map((id,i)=>(i+1)+' '+STRUCTS[id].name+' ('+STRUCTS[id].cost+')').join(' · ');
  return [site?'Camp '+site.supplies+' supplies':'',truck?'Truck '+truck.cargo+' · F unload':'',menu,q.prompt,'B close'].filter(Boolean).join(' · ');
}
