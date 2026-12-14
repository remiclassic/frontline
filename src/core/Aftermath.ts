import type { Match } from '../sim/Match';
import type { DynamicWorld } from '../world/Dynamic';
import type { ColliderWorld } from '../world/Colliders';
import type { NavGrid } from '../world/NavGrid';
import type { Terrain } from '../world/Terrain';

/** A location, not a build-order index. A changed map must never turn a broken
 * fence into a different house or a freshly opened gate into a ruined keep. */
type Site = {x:number;z:number;yaw:number};
function key(kind:string,b:Site) {
  return [kind,Math.round(b.x*100),Math.round(b.z*100),Math.round(b.yaw*100)].join('/');
}
export type Damage = {
  parts: [string,number][];
  wrecks: [number,number,number][];
};
export const intact=():Damage=>({parts:[],wrecks:[]});
const address=/^(wall|house|gate|rampart|span|parapet|prop|door|pane|crate|pine)(\/-?\d{1,6}){3}$/;
export function validDamage(d:Damage) {
  return Array.isArray(d?.parts) && d.parts.length<=4096 &&
    d.parts.every(p=>Array.isArray(p)&&p.length===2&&typeof p[0]==='string'&&address.test(p[0])&&[1,2,3].includes(p[1])) &&
    new Set(d.parts.map(p=>p[0])).size===d.parts.length &&
    Array.isArray(d.wrecks)&&d.wrecks.length<=6 &&
    d.wrecks.every(w=>Array.isArray(w)&&w.length===3&&w.every(n=>Number.isFinite(n)&&Math.abs(n)<=600));
}
export function damageSummary(d:Damage) {
  const spans=d.parts.filter(([k,s])=>k.startsWith('span/')&&s===3).length;
  return [spans?'Bridge out':'',d.parts.length?d.parts.length+' damaged':'',
    d.wrecks.length?d.wrecks.length+' wreck'+(d.wrecks.length===1?'':'s'):''].filter(Boolean).join(' · ');
}
export function captureDamage(m:Match,previous:Damage):Damage {
  // Keep marks absent from this seasonal variant. Reconstruction clears them all.
  const parts=new Map(previous.parts), wrecks=previous.wrecks.slice();
  const record=(kind:string,item:Site,stage:number)=>{
    const k=key(kind,item);
    if(stage>0)parts.set(k,stage);
    else parts.delete(k);
  };
  for(const b of m.dyn.sections) {
    const stage=b.raised ? b.savedStage??0 : b.stage;
    record(b.kind,b,stage>(b.initial??0)?stage:0);
  }
  for(const d of m.dyn.doors)record('door',d,d.broken?3:0);
  for(const p of m.dyn.panes)record('pane',p,p.broken?3:0);
  for(const b of m.dyn.breakables)record('prop',b.motion?.origin??b,b.alive?0:3);
  // Only abandoned ground vehicles still present at the whistle. Keep base
  // exits, spawn bays, water and the capture markers free on the next visit.
  for(const v of m.vehicles) {
    if(wrecks.length>=6||!m.dyn.wrecks.has(v.id))continue;
    const {x,z}=v.pos;
    if(m.terrain.heightAt(x,z)<.6||Math.abs(x)>580||Math.abs(z)>580||
      m.vehicles.some(other=>Math.hypot(x-other.home.x,z-other.home.z)<12)||
      m.objectives.some(o=>Math.hypot(x-o.def.x,z-o.def.z)<8)||
      wrecks.some(([u,w])=>Math.hypot(x-u,z-w)<6))continue;
    wrecks.push([x,z,v.yaw%(Math.PI*2)]);
  }
  return {parts:[...parts].slice(0,4096),wrecks};
}

/** Set collision, deck position and navigation before the first simulation
 * step. No fake explosions, events, objective credit or changes to map defaults. */
export function applyDamage(d:Damage,dyn:DynamicWorld,col:ColliderWorld,nav:NavGrid,terrain:Terrain) {
  if(!d.parts.length)return;
  const parts=new Map(d.parts);
  for(const b of dyn.sections) {
    const stage=parts.get(key(b.kind,b));
    if(!stage||stage<=b.stage)continue;
    dyn.setStage(col,b,stage);
    if(stage===3) {
      nav.removeDynamic(b.nav);
      b.nav=b.kind==='span'?nav.addDynamic(b.x,b.z,b.w/2,b.d/2+1,0):undefined;
    }
  }
  for(const door of dyn.doors)if(parts.has(key('door',door))) {
    dyn.setDoor(col,door,true);door.broken=true;door.swing=1;
  }
  for(const p of dyn.panes)if(parts.has(key('pane',p)))p.broken=true;
  for(const b of dyn.breakables)if(parts.has(key('prop',b.motion?.origin??b)))dyn.destroy(col,b);
  col.stabilizeContacts();
  nav.bakeVehicleGrid(col.all,(x,z)=>terrain.heightAt(x,z));
  dyn.navDirty=false;
}
