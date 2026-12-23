import type {FrostRun} from '../core/FrostfallSave';
import {dayMinutes,solarArc,startHour} from '../render/Daylight';

/** Old profiles only saved elapsed time. A new checkpoint also records
 * the sun's position so pausing the day cycle doesn't reset a pursuit. */
export function frostHour(r:FrostRun,cycle:boolean) {
  if(r.checkpoint?.hour!==undefined)return r.checkpoint.hour;
  const h=r.startDark?startHour.night:startHour.morning;
  return (h+(cycle?(r.checkpoint?.time??0)*24/(dayMinutes*60):0))%24;
}
export function afterDark(h:number){
  const {a,b,t}=solarArc(h);
  return a.night+(b.night-a.night)*t>.55;
}
export function watchTime(h:number){
  const min=Math.floor(h*60)%1440;
  return String(Math.floor(min/60)).padStart(2,'0')+':'+String(min%60).padStart(2,'0');
}
