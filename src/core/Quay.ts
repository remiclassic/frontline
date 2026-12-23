import { CLASS_IDS, type ClassId } from '../config';
import type { ArtisanOutfit } from './ArtisanLook';

/** All clocks stop at the third gate. Time spent on the rescue is never ranked. */
export const QUAY_PAR = 20;
export const QUAY_CROWNS = 2;
export type QuayRoute = 'alongside' | 'beacon';
export const quayRole = (route?:QuayRoute) => route==='alongside'?'Pilot':route==='beacon'?'Signal leader':'';
const stages = ['intro','race','decision','rescue','ending','notice','complete'] as const;
export type QuayStage = typeof stages[number];
export type QuayData = {
  version:1;
  /** The next playable step. Complete is the permanent receipt for the post and its rewards. */
  stage:QuayStage;
  cls?:ClassId;
  look?:ArtisanOutfit;
  time?:number;
  won?:boolean;
  assisted?:boolean;
  route?:QuayRoute;
  best?:number;
  gold:boolean;
  /** The original rescue above is the sole source of the second chapter's role. */
  bank?:BankData;
};
export type QuayEvent = {practice?:boolean} & (
  | {type:'intro'; cls:ClassId; look:ArtisanOutfit}
  | {type:'race'|'trial'; time:number; assisted?:boolean; won?:boolean}
  | {type:'choose'; route:QuayRoute}
  | {type:'rescued'|'ending'|'sign'}
);
export const freshQuay = ():QuayData => ({version:1,stage:'intro',gold:false});
export const wakeScarf = (q:QuayData) => q.gold?'wakegold':'wake';
export const isWakeScarf = (id:string) => id==='wake'||id==='wakegold';

const validTime = (n:unknown):n is number => typeof n==='number'&&Number.isFinite(n)&&n>0;
const validRoute = (route?:QuayRoute) => route==='alongside'||route==='beacon';
// Resolved looks include dyes that are never part of the base career wardrobe.
const slots=['uniform','helmet','pack','camo','charm','vehicle','cape','scarf','shoulders','gloves','boots','badge','celebration'];
export function validCaptain(cls?:ClassId,look?:ArtisanOutfit) {
  return !!cls&&CLASS_IDS.includes(cls)&&!!look&&typeof look==='object'&&!Array.isArray(look)
    &&slots.every(key=>Object.hasOwn(look,key))
    &&Object.entries(look).every(([key,id])=>(slots.includes(key)||key==='leggings')
      &&typeof id==='string'&&/^[a-zA-Z0-9_-]{1,64}$/.test(id));
}

export type BankWorker='baker'|'porter';
const stops=['crossing','midway','passage','meet','letters','notice','home','complete'] as const;
export type BankData={
  version:1;
  stage:typeof stops[number];
  cls:ClassId;
  look:ArtisanOutfit;
  first?:BankWorker;
};
export type BankEvent=
  | {type:'depart';cls:ClassId;look:ArtisanOutfit}
  | {type:'speak';worker:BankWorker}
  | {type:'midway'|'land'|'passage'|'letters'|'post'|'sign'};

function validBank(b:BankData){
  if(!b||b.version!==1||!stops.includes(b.stage)||!validCaptain(b.cls,b.look))return false;
  if(Object.keys(b).some(k=>!['version','stage','cls','look','first'].includes(k)))return false;
  if(b.first!==undefined&&b.first!=='baker'&&b.first!=='porter')return false;
  switch(b.stage){
    case 'crossing':case 'midway':case 'passage':return b.first===undefined;
    case 'meet':return true;
    default:return !!b.first;
  }
}

/** A finished rescue unlocks the night crossing. Rehearsals advance a
 * session-local copy. They never reach Hearth or transfer rewards. */
export function nextBank(q:QuayData,e:BankEvent):BankData|undefined{
  if(q.stage!=='complete'||!validRoute(q.route))return;
  const b=q.bank;
  if(!b){
    if(e.type==='depart'&&validCaptain(e.cls,e.look))
      return {version:1,stage:'crossing',cls:e.cls,look:{...e.look}};
    return;
  }
  switch(e.type){
    case 'midway':if(b.stage==='crossing')return {...b,stage:'midway'};break;
    case 'land':if(b.stage==='midway')return {...b,stage:'passage'};break;
    case 'passage':if(b.stage==='passage')return {...b,stage:'meet'};break;
    case 'speak':
      if(b.stage==='meet'&&e.worker!==b.first&&(e.worker==='baker'||e.worker==='porter'))
        return b.first?{...b,stage:'letters'}:{...b,first:e.worker};
      break;
    case 'letters':if(b.stage==='letters')return {...b,stage:'notice'};break;
    case 'post':if(b.stage==='notice')return {...b,stage:'home'};break;
    case 'sign':if(b.stage==='home')return {...b,stage:'complete'};break;
  }
}

export function validQuay(value:unknown):value is QuayData {
  const q=value as QuayData;
  if(!q||q.version!==1||!stages.includes(q.stage))return false;
  if(q.bank!==undefined&&(q.stage!=='complete'||!validBank(q.bank)))return false;
  if(q.stage==='intro' ? q.cls!==undefined||q.look!==undefined : !validCaptain(q.cls,q.look))return false;
  if(q.stage==='intro'||q.stage==='race'){
    return q.time===undefined&&q.won===undefined&&q.assisted===undefined&&q.route===undefined&&q.best===undefined&&q.gold===false;
  }
  if(!validTime(q.time)||q.won!==(q.time<QUAY_PAR)||typeof q.assisted!=='boolean')return false;
  if(q.stage==='decision'?q.route!==undefined:!validRoute(q.route))return false;
  if(q.best!==undefined&&!validTime(q.best))return false;
  if(q.stage!=='complete')return q.best===(q.assisted?undefined:q.time)&&q.gold===false;
  if(!q.assisted&&(q.best===undefined||q.best>q.time))return false;
  return q.gold===(q.best!==undefined&&q.best<QUAY_PAR);
}

/** Replay has no writes. A timed return can improve the record but never
 * replace the Captain, first finish, rescue decision or signed notice. */
export function nextQuay(q:QuayData,event:QuayEvent):QuayData|undefined {
  if(event.practice)return;
  switch(event.type){
    case 'intro':
      if(q.stage==='intro'&&validCaptain(event.cls,event.look))
        return {...q,stage:'race',cls:event.cls,look:{...event.look}};
      return;
    case 'race':
    case 'trial': {
      const {time,assisted=false}=event;
      if(!validTime(time)||typeof assisted!=='boolean')return;
      if(event.type==='race'){
        if(q.stage!=='race')return;
        return {...q,stage:'decision',time,won:time<QUAY_PAR,assisted,best:assisted?undefined:time};
      }
      if(q.stage!=='complete')return;
      if(assisted||q.best!==undefined&&time>=q.best)return q;
      return {...q,best:time,gold:time<QUAY_PAR};
    }
    case 'choose':
      if(q.stage==='decision'&&validRoute(event.route))return {...q,stage:'rescue',route:event.route};
      return;
    case 'rescued':
      if(q.stage==='rescue')return {...q,stage:'ending'};
      return;
    case 'ending':
      if(q.stage==='ending')return {...q,stage:'notice'};
      return;
    case 'sign':
      if(q.stage==='notice')return {...q,stage:'complete',gold:q.best!==undefined&&q.best<QUAY_PAR};
  }
}
