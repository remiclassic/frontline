import { frostBuildings, frostExits, frostHaven, frostMetro, frostHollowMetro, frostSites, frostWalks,
  frostPower, frostRailStops, frostUndercroft, frostGarage, frostGarageRamp } from '../world/Frostfall';
import { belowRoute } from '../world/FrostPassage';
import {rescueFor,type FrostRescue} from './FrostRescue';
import type { FrostPos, FrostState } from '../core/FrostfallSave';

export const frostCourier={...frostHaven,z:frostHaven.z-5,name:'Yard courier'};
export const frostRoutes=frostExits.map(exit=>exit.route);
export const hollowSide=(p:{z:number})=>p.z< -100;
export const districtName=(p:FrostPos)=>p.x< -184?'The Frozen Mile':hollowSide(p)?'Hollow Streets':'Outer Barricades';
export const flatDistance=(p:FrostPos,q:FrostPos)=>Math.hypot(q.x-p.x,q.z-p.z);
export function levelName(p:FrostPos) {
  if(p.y<6)return 'Underground';
  const b=frostBuildings.find(b=>Math.abs(p.x-b.x)<=b.w/2&&Math.abs(p.z-b.z)<=b.d/2);
  const level=Math.round((p.y-8)/4);
  return !b||level<=0?'Street':level>=b.levels?'Roof':'Floor '+(level+1);
}
export function underCover(p:FrostPos){
  return p.y<6||frostWalks.some(b=>Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2&&Math.abs(p.y-b.y)<1.6)||
    frostBuildings.some(b=>Math.abs(p.x-b.x)<b.w/2&&Math.abs(p.z-b.z)<b.d/2&&p.y<8+4*b.levels-.4);
}
export type FrostPoint=FrostPos&{id:string;name:string};
export const rescuePoint=(r:FrostRescue):FrostPoint=>({id:r.id,name:r.person+' · '+r.building,x:r.x,y:r.y,z:r.z});
export function points(state:FrostState):FrostPoint[]{
  const death=state.death;
  const rescue=state.active?.stage===0?rescueFor(state.active.mission):undefined;
  return [...frostSites,...(rescue?[rescuePoint(rescue)]:[]),...frostExits.map((e,i)=>({...e,id:'exit'+i})),
    ...[...frostMetro,...frostHollowMetro].map((e,i)=>({...e,id:'ramp'+i})),
    ...frostRailStops,frostPower,frostUndercroft,frostGarage,frostGarageRamp,
    {...frostCourier,id:'yard'},...(death?[{...death,id:'death',name:'Lost pack'}]:[])];
}

// The road spans the service line. An exit directly below the player can
// require a longer trip than the convoy, even if the map pins overlap.
export function viaRamp(p:FrostPos,target:FrostPoint){
  if(target.id.startsWith('ramp'))return;
  const below=p.y<6,goingDown=target.y<6;
  if(!below&&!goingDown)return;
  if(below&&p.x< -184)return goingDown&&target.x< -184?undefined:frostGarageRamp;
  if(!below&&goingDown&&target.x< -184){
    if(Math.abs(p.x+265)<4.5&&p.z<=90&&p.z>65)return;
    return frostGarageRamp;
  }
  if(below&&goingDown&&target.x>=-184){
    const q=belowRoute(p,target).find(q=>flatDistance(p,{...q,y:3})>1);
    return q?{...q,y:3,name:'Underground passage'}:undefined;
  }
  const ramps=hollowSide(below?p:target)?frostHollowMetro:frostMetro;
  if(!below&&Math.abs(p.x)<=4.5&&ramps.some((r,i)=>(r.z-p.z)*(i?-1:1)>=0&&Math.abs(r.z-p.z)<=25))return;
  const travel=(r:FrostPos)=>flatDistance(p,r)+flatDistance(r,target);
  const ramp=travel(ramps[0])<travel(ramps[1])?ramps[0]:ramps[1];
  if(below&&Math.abs(p.x)>4.5){
    const foot={x:0,z:ramp.z+(ramp===ramps[0]?-26:26)};
    const q=belowRoute(p,foot).find(q=>flatDistance(p,{...q,y:3})>1);
    if(q)return {...q,y:3,name:'Underground passage'};
  }
  return ramp;
}
export function frostTarget(options:FrostPoint[],p:FrostPos,waypoint:string|undefined,goal:string|undefined,grounded:boolean){
  const selected=options.find(o=>o.id===waypoint)??options.find(o=>o.id===goal);
  if(selected)return selected;
  const travel=(q:FrostPoint)=>{
    const ramp=viaRamp(p,q);
    return ramp?flatDistance(p,ramp)+flatDistance(ramp,q):flatDistance(p,q);
  };
  return options.filter(o=>o.id.startsWith('exit')&&(!grounded||o.id!=='exit1'))
    .sort((a,b)=>travel(a)-travel(b))[0];
}

/** Use elapsed field time for both warnings and availability so that a
 * suspended expedition returns to the same storm. A call already accepted
 * remains valid if a whiteout rolls in. */
export function frostWeather(time:number,run:number){
  const cycle=225+run%4*15;
  const t=time%cycle;
  if(t<55)return {name:'Light snow',sky:'rain',cold:.24} as const;
  if(t<105)return {name:'Overcast',sky:'overcast',cold:.12} as const;
  if(t<125)return {name:'Storm warning',sky:'rain',cold:.6} as const;
  if(t<158)return {name:'Whiteout',sky:'fog',cold:1.8} as const;
  if(t<190)return {name:'Heavy snow',sky:'rain',cold:.65} as const;
  return {name:'Clear',sky:'clear',cold:-.2} as const;
}

export class FrostEscape {
  index=-1;
  elapsed=0;
  get route(){return frostRoutes[this.index];}
  get remaining(){return this.route?Math.max(0,this.route.delay-this.elapsed):0;}
  nearby(p:FrostPos){
    return frostExits.findIndex(e=>Math.abs(p.y-e.y)<1.8&&flatDistance(p,e)<=e.route.radius);
  }
  call(p:FrostPos,whiteout:boolean){
    const i=this.nearby(p);
    if(this.index>=0||i<0||i===1&&whiteout)return false;
    this.index=i;
    this.elapsed=0;
    return true;
  }
  step(p:FrostPos,dt:number,alive:boolean){
    if(this.index<0)return;
    if(!alive||this.nearby(p)!==this.index){
      this.index=-1;
      this.elapsed=0;
      return 'cancelled';
    }
    this.elapsed+=dt;
    if(this.remaining<=0){
      this.index=-1;
      return 'extracted';
    }
  }
}
