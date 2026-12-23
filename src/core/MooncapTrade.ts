import {standing,type Lantern} from './HollowLantern';

export const markets=[
  {name:'Broken Coast',buyer:'Harbour pilots',cargo:'mooncap lamp oil',port:'Tide stairs'},
  {name:'Green Valley',buyer:'Orchard guild',cargo:'mooncap dye',port:'Orchard ferry'},
  {name:'Iron District',buyer:'Foundry crews',cargo:'sealed Moonmuck',port:'Iron wharf'}
] as const;
export type CavernStop='watch'|'bed'|'market'|'dock'|'west'|'east'|'stairs';
type Route='inlet'|'beacon';
type Raid='sealed'|'watch'|'lantern';
export type Freight={
  stamped?:boolean;arrived?:boolean;cleared?: "west"|"east";
  loads:[number,number,number];scrip:number;basket:boolean;order:number|null;
  route:Route|null;west:Raid;east:Raid;home:boolean;
};
export const emptyFreight=():Freight=>({loads:[0,0,0],scrip:0,basket:false,order:null,route:null,
  west:'sealed',east:'sealed',home:false});
export const voyages=(f:Freight)=>f.loads.reduce((a,b)=>a+b,0);
export function validFreight(f:Freight){
  const count=(n:number)=>Number.isSafeInteger(n)&&n>=0&&n<=1e9;
  if(!f||!Array.isArray(f.loads)||f.loads.length!==3||!f.loads.every(count)||
    typeof f.basket!=='boolean'||typeof f.home!=='boolean'||!count(f.scrip)||
    ![null,0,1,2].includes(f.order)||![null,'inlet','beacon'].includes(f.route)||
    ![f.west,f.east].every(v=>['sealed','lantern','watch'].includes(v)))return false;
  const n=voyages(f);
  if(f.stamped!==undefined&&(f.stamped!==true||f.order===null))return false;
  if(f.arrived!==undefined&&(typeof f.arrived!=='boolean'||!f.route))return false;
  if(f.cleared!==undefined&&(!['west','east'].includes(f.cleared)||f[f.cleared]!=='sealed'||
    (f.cleared==='west'?!n:f.west==='sealed'||!f.loads.every(Boolean))))return false;
  return !(f.basket&&f.order!==null)&&!(f.route&&f.order===null)&&
    (f.west==='sealed'||n>0)&&(f.east==='sealed'||(f.west!=='sealed'&&f.loads.every(Boolean)))&&
    (!f.home||f.east!=='sealed')&&f.scrip+(f.home?9:0)<=n*9&&f.scrip+(f.home?9:0)>=n*2;
}
export const quote=(f:Freight,i:number)=>4+(voyages(f)+3-i)%3;
export function crossing(f:Freight,l:Lantern,route:Route){
  const fog=(voyages(f)+f.order!)%2===0;
  const clear=route==='beacon'?fog:!fog;
  const help=route==='beacon'?f.west==='watch'||f.east==='watch'||l.reports[2]==='route':
    f.west==='lantern'||f.east==='lantern'||standing(l)>=5;
  return {fog,clear,help,pay:quote(f,f.order!)+(clear?2:-2)+(help?1:0)};
}
export function freightStep(f:Freight,l:Lantern,stop:CavernStop,id:string){
  if(l.reports.length!==3)return false;
  if(stop==='watch'&&id==='stamp'&&f.order!==null&&!f.route&&!f.stamped)f.stamped=true;
  else if(stop==='bed'&&id==='pick'&&!f.basket&&f.order===null)f.basket=true;
  else if(stop==='market'&&f.basket&&['0','1','2'].includes(id)){
    f.order=Number(id);f.basket=false;
  }else if(stop==='dock'&&f.order!==null){
    if(!f.route&&(id==='inlet'||id==='beacon'))f.route=id;
    else if(f.route&&f.arrived&&id==='land'){
      delete f.stamped;delete f.arrived;
      f.scrip+=crossing(f,l,f.route).pay;
      f.loads[f.order]++;
      f.route=null;f.order=null;
    }else return false;
  }else if((stop==='west'||stop==='east')&&f[stop]==='sealed'&&(id==='watch'||id==='lantern')){
    if(f.route||f.cleared!==stop)return false;
    if(stop==='west'?!voyages(f):f.west==='sealed'||!f.loads.every(Boolean))return false;
    f[stop]=id;
    delete f.cleared;
  }else if(stop==='market'&&id==='home'&&!f.home&&f.east!=='sealed'&&f.scrip>=9){
    f.scrip-=9;f.home=true;
  }else return false;
  return validFreight(f);
}
