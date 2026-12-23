import type {Match} from './Match';
import type {Soldier} from './Soldier';
import {rescue} from '../world/atlas/Cairns';
import {survey} from '../world/atlas/Glacier';
import {dive} from '../world/atlas/Sounding';
import {watch} from '../world/atlas/FarLantern';
import {voyage} from '../world/atlas/Whirlpool';
import {load} from '../world/atlas/Reedlight';
import {archiveStep,departureTablet,syncArchive} from '../world/atlas/Vale';

// One objective clock per expedition. Allow the crew member at the current
// checkpoint to advance it without ticking shared timers once per Captain.
export function guide(m:Match,crew:Soldier[]){
  const alive=crew.filter(s=>s.state==='alive');
  if(!alive.length)return crew[0];
  const map=m.battle.map;
  if(map==='ledger'&&archiveStep(m)===2){
    // A teammate standing in the centre of the chamber or beside the wrong
    // tablet must not prevent a guest at the departure mark advancing the seal.
    const reader=alive.find(s=>departureTablet(s.pos));
    if(reader)return reader;
  }
  if(map==='whirlpool'||map==='farlantern'){
    const launch=map==='farlantern'?watch(m).launch:undefined;
    return alive.find(s=>launch&&s.vehicle===launch)??alive.find(s=>s.vehicle?.type==='boat'&&s.seat===0)??alive[0];
  }
  const calf=map==='cairns'?rescue(m):null;
  const target=calf?.leg===3?calf:m.mode.focus?.(m,0,alive[0]);
  if(!target)return alive[0];
  const dist=(s:Soldier)=>Math.hypot(target.x-s.pos.x,target.z-s.pos.z);
  return alive.reduce((a,b)=>dist(b)<dist(a)?b:a);
}

export function journey(m:Match){
  if(m.scenario?.journey?.built)return {pier:true};
  if(m.battle.mode!=='survival')return;
  switch(m.battle.map){
    case 'ledger':return {archive:archiveStep(m)};
    case 'cairns':return {calf:rescue(m)};
    case 'glacier':return {glacier:survey(m)};
    case 'sounding':return {dive:dive(m)};
    case 'whirlpool':return {sea:voyage(m)};
    case 'farlantern':{
      const {launch,returned,...data}=watch(m);
      return {beacon:{...data,launch:launch?m.vehicles.indexOf(launch):-1,returned:[...returned]}};
    }
    case 'reedlight':{
      const r=load(m);
      return {ferry:{...r,found:[...r.found]}};
    }
  }
}
export function syncJourney(m:Match,data:ReturnType<typeof journey>){
  if(data?.pier)m.scenario?.journey?.syncLanding();
  if(data?.archive!==undefined)syncArchive(m,data.archive);
  if(data?.calf)Object.assign(rescue(m),data.calf);
  if(data?.glacier)Object.assign(survey(m),data.glacier);
  if(data?.dive)Object.assign(dive(m),data.dive);
  if(data?.sea)Object.assign(voyage(m),data.sea);
  if(data?.beacon){
    const b=data.beacon;
    Object.assign(watch(m),b,{launch:m.vehicles[b.launch],returned:new Set(b.returned)});
  }
  if(data?.ferry)Object.assign(load(m),data.ferry,{found:new Set(data.ferry.found)});
}
