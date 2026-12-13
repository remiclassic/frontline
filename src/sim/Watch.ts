import type { Match, Structure } from './Match';
import { BUILD } from '../config';
import { MAP_HALF } from '../world/Layout';

export const stations={
  balloon:{name:'Balloon',cost:15,seconds:50,height:54,orbit:0},
  plane:{name:'Scout flight',cost:25,seconds:32,height:80,orbit:82},
  airship:{name:'Airship',cost:35,seconds:70,height:100,orbit:48},
  tower:{name:'Lookout',cost:0,seconds:0,height:7,orbit:0}
};
export type Station=keyof typeof stations;
export function linked(m:Match,s:Structure){
  return s.done && s.hp>s.maxHp/2 && m.fobs.some(f=>f.team===s.team&&f.hp>0&&Math.hypot(f.x-s.x,f.z-s.z)<=BUILD.radius+5);
}
export function network(m:Match,team:number){
  const nodes=m.built.filter(s=>s.team===team&&(s.kind==='tower'||s.kind==='shelter'));
  const online=nodes.filter(s=>linked(m,s));
  return {nodes,online,towers:online.filter(s=>s.kind==='tower')};
}

export class Watch {
  readonly start:number;
  readonly team:number;
  readonly tower?:Structure;
  lastNote=-Infinity;
  yaw:number;
  tilt:number;
  zoom=1;
  constructor(readonly m:Match,readonly kind:Station,readonly anchor:{x:number;z:number},tower?:Structure){
    this.start=m.time;this.team=m.player.team;this.tower=tower;
    this.yaw=this.team?-Math.PI/2:Math.PI/2;
    this.tilt=tower?0.18:0.75;
  }
  static open(m:Match,kind:Station,focus:{x:number;z:number}):Watch|string{
    if(!(m.commanding||m.control.tactical)||m.over)return 'Command unavailable';
    const team=m.player.team,c=m.commanders[team],d=stations[kind],net=network(m,team);
    const near=net.towers.sort((a,b)=>Math.hypot(a.x-focus.x,a.z-focus.z)-Math.hypot(b.x-focus.x,b.z-focus.z))[0];
    if(kind==='tower')return near?new Watch(m,kind,near,near):'Build or repair a connected lookout';
    if(kind==='airship'&&!net.online.length)return 'Connect a shelter or lookout';
    if(m.time<c.readyAt)return 'Dispatch recharging';
    if(c.favour<d.cost)return 'Earn more favour';
    c.favour-=d.cost;c.readyAt=m.time+30;
    return new Watch(m,kind,{...focus});
  }
  get remaining(){return stations[this.kind].seconds-(this.m.time-this.start);}
  get available(){
    if(!(this.m.commanding||this.m.control.tactical)||this.m.over||this.m.player.team!==this.team)return false;
    if(this.tower)return this.m.built.includes(this.tower)&&linked(this.m,this.tower);
    return this.remaining>0&&(this.kind!=='airship'||network(this.m,this.team).online.length>0);
  }
  pose(){
    const d=stations[this.kind],age=this.m.time-this.start;
    const angle=age*(this.kind==='plane'?0.19:0.045);
    const clip=(n:number)=>Math.max(6-MAP_HALF,Math.min(MAP_HALF-6,n));
    const x=clip(this.anchor.x+Math.sin(angle)*d.orbit),z=clip(this.anchor.z+Math.cos(angle)*d.orbit);
    return {x,z,y:(this.tower?.y??this.m.terrain.heightAt(x,z))+d.height};
  }
  note(x:number,z:number){
    if(!this.available||this.m.time-this.lastNote<2||!Number.isFinite(x+z)||Math.max(Math.abs(x),Math.abs(z))>MAP_HALF)return false;
    this.m.addMark(this.team,'note',x,this.m.terrain.heightAt(x,z)+1,z,'Command',stations[this.kind].name,18);
    this.lastNote=this.m.time;
    return true;
  }
}
