import type {journey} from './LiveExpedition';
import type {Weather} from '../config';
import type {SpawnPoint} from './Match';
import type {IronColossus} from './Colossus';
import type {Skydrop} from './Skydrop';
import type {Input} from '../core/Input';
import {BATTLE_MAP_IDS,MECH_MAP_IDS,MAPS} from '../world/maps';
import {fieldBattle,fieldModes,fitsMode} from '../core/Battlefields';
import {expeditions} from '../world/atlas/Activities';
import {MODE_IDS,MECH_MODE_IDS,CLASS_IDS,DEFAULT_BATTLE,type ClassId} from '../config';
import {kitFor} from '../core/Kits';

// The order of these bits is part of the wire protocol. Preserve existing positions.
export const fieldKeys=['KeyW','KeyA','KeyS','KeyD','ShiftLeft','Space','ControlLeft','KeyC',
  'KeyZ','KeyX','KeyF','KeyE','KeyR','KeyJ','KeyG','KeyT','KeyY','KeyK','KeyH','Backslash',
  'Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','KeyN','KeyI','KeyV','KeyB','AltLeft'];
// Upper button bits are one-shot actions except bit 25 (held dismantle).
export const extraKeys=['Digit7','Digit8','Digit9','Period','BracketRight','Quote','Minus','Equal','Slash','Enter'];
export const infantryBattle=(size:number,map='valley')=>({...DEFAULT_BATTLE,map,mode:'tdm' as const,teamSize:size,
  vehicles:false,events:false,wildlife:false,destruction:false,respawn:true,difficulty:'casual' as const});
export const liveMaps=[...new Set([...BATTLE_MAP_IDS,...MECH_MAP_IDS])];
export const liveModes=[...MODE_IDS,...MECH_MODE_IDS];
export function modesFor(id:string){
  if(!liveMaps.includes(id))return [];
  const field=MAPS[id];
  return [...new Set([...fieldModes(field),...liveModes.filter(k=>fitsMode(field,k))])];
}
export const versusModes=['conquest','aas','territory','frontlines','invasion','koth','tdm','skirmish','crowns','siege','breakthrough','convoy','duel','skyfall','mechclash','mechcontrol','raas','caches'];
export const arenaMaps=liveMaps.filter(id=>modesFor(id).includes('tdm'));
export function capacity(id:string,mode:string){return mode==='survival'?expeditions[id]?.crew??8:8;}
import {chapterBattle,type Chapter} from './LiveCampaign';
export type Operation={versus?:boolean,title?:string,chapter?:Chapter,map:string,mode:typeof liveModes[number],seed:number};
// A full battlefield keeps the native team arrays intact. Put human seats first
// in the network roster, in the same order on both replicas and the server.
export function versusSeats(m:import('./Match').Match,size:number){
  const half=Math.ceil(size/2);
  const seats=[...m.teams[0].slice(0,half),...m.teams[1].slice(0,size-half)];
  if(seats.length!==size)throw Error('Insufficient battlefield seats');
  const rest=m.soldiers.filter(s=>!seats.includes(s));
  m.soldiers.splice(0,m.soldiers.length,...seats,...rest);
}
export function operationBattle(size:number,op:Operation){
  if(op.versus&&(op.chapter||!versusModes.includes(op.mode)||size<2))throw Error('Unsupported versus battle');
  if(op.chapter)return chapterBattle(op.chapter,op.seed);
  if(!modesFor(op.map).includes(op.mode)||size>capacity(op.map,op.mode))throw Error('Invalid operation');
  const preset=fieldModes(MAPS[op.map]).includes(op.mode)?fieldBattle(op.map,op.mode,true):{...DEFAULT_BATTLE,teamSize:8};
  return {...preset,map:op.map,mode:op.mode,seed:op.seed,teamSize:Math.max(preset.teamSize,size)};
}
export const squadCalls=['Follow','Objective','Defend here','Hold','Regroup','Medic','Ammo'];
export type BattleState={
  reach?:ReturnType<typeof import('./LiveReach').reachFrame>,
  machinery?:ReturnType<typeof import('./LiveMachinery').machineryFrame>,
  wild?:ReturnType<typeof import('./BellWild').wildFrame>,
  goal?:string,
  field?:ReturnType<typeof import('./LiveFieldwork').fieldwork>,
  panels?:ReturnType<typeof import('./LiveFieldwork').fieldPanel>[],
  orders?:import('./Match').Match['order'][],
  expedition?:ReturnType<typeof journey>,briefs?:string[],weather:Weather,
  workEffects?:number[][], calls:string[], blasts:number[][], shots:(number|string)[][],
  grenades:number[][], boxes:number[][], bags:number[][], smoke:number[][],
  spawnKeys:string[],spawns:SpawnPoint[],size:number,clock:number,markers:ReturnType<import('./Match').Match['points']>,control?:number[],links?:number[],
  flight?:{phase:Skydrop['phase'],time:number,ships:number[][],riders:number[][]},
  giants?:{state:IronColossus['state'],hp:IronColossus['hp'],pose:number[],vectors:number[][]}[],
  op:Operation, names:string[], status:string, remaining:number, tickets:number[], cells?:number[],flags:number[][], vehicles:number[][],
  sections:number[][], shells:number[][], panes:number[], props:number[], doors:number[]
};
export type Deployment={cls:ClassId,kit:string,squad:number};
export function deployment(d?:Partial<Deployment>):Deployment{
  const cls=d?.cls&&CLASS_IDS.includes(d.cls)?d.cls:'rifleman';
  const kit=kitFor(cls,d?.kit);
  return {cls,kit:kit.id,squad:d?.squad===1?1:0};
}
export class InfantryInput {
  active=true;touchMode=false;padActive=false;
  buttons=[false,false,false];btnPressed=[false,false,false];
  moveX=0;moveY=0;mouseDX=0;mouseDY=0;wheel=0;
  held=0;edges=0;vehicleEdges=0;
  down(k:string){if(k==='KeyU')return !!(this.vehicleEdges&33554432);const i=fieldKeys.indexOf(k);return i>=0&&!!(this.held&(1<<i));}
  hit(k:string){const extra=extraKeys.indexOf(k);if(extra>=0)return !!(this.vehicleEdges&(8192<<extra));if(k==='KeyL'||k==='Digit0')return !!(this.vehicleEdges&(k==='KeyL'?8:16));const i=fieldKeys.indexOf(k);return i>=0&&!!(this.edges&(1<<i));}
  endFrame(){this.vehicleEdges=this.edges=this.mouseDX=this.mouseDY=this.wheel=0;this.btnPressed.fill(false);}
  asInput(){return this as unknown as Input;}
}
