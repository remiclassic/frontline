import type {HearthData} from '../../core/Hearth';
import type {Housing} from './HomePlan';

export const bookGifts={moth:'study',ferry:'teapot',orchard:'tree',stars:'globe'} as const;
export const nursery=['flowers','plant','bonsai'] as const;
export const activities=['sleep','read','pairs','garden','letter'] as const;
export type Activity=typeof activities[number];
export type HomeDays={
  turn:number; done:Activity[]; marks:Record<string,number>; finished:string[];
  best:number; sprout:boolean; harvests:number; letter:number;
};
export type VisitAction=
 | {kind:'read'|'bookmark';title:string;page:number;last:number}
 | {kind:'sleep'|'garden'}
 | {kind:'pairs';moves:number}
 | {kind:'letter';member:number};

export const blankDay=(turn:number):HomeDays=>({turn,done:[],marks:{},finished:[],best:0,sprout:false,harvests:0,letter:-1});
const integer=(x:unknown,min=0,max=1e9)=>Number.isSafeInteger(x)&&Number(x)>=min&&Number(x)<=max;
const volume=(id:string)=>Object.hasOwn(bookGifts,id);
export function validDays(v:unknown):v is HomeDays{
  const a=v as HomeDays;
  return !!a&&integer(a.turn)&&Array.isArray(a.done)&&new Set(a.done).size===a.done.length
    &&a.done.every(n=>activities.includes(n))&&Array.isArray(a.finished)&&new Set(a.finished).size===a.finished.length
    &&a.finished.every(k=>typeof k==='string'&&volume(k))&&!!a.marks&&typeof a.marks==='object'&&!Array.isArray(a.marks)
    &&Object.entries(a.marks).every(([k,p])=>volume(k)&&integer(p,0,3))
    &&(a.best===0||integer(a.best,4))&&typeof a.sprout==='boolean'&&integer(a.harvests)&&integer(a.letter,-1,6);
}
// One clock for every apartment. Sleeping or replaying the same activity
// can never renew the purse, the letter, or the nursery.
export function dayFor(h:Housing,turn:number):HomeDays{
  const a=h.life;
  return !a?blankDay(turn):turn===a.turn?a:{...a,turn,done:[],letter:-1};
}
export function rested(d:HearthData){
  const a=d.housing?.life;
  return validDays(a)&&a.turn===d.battles&&a.done.includes('sleep');
}
export type Outcome={gift?:string;crowns?:number;bond?:number;first?:boolean;error?:string};
/** Mutates only the Hearth draft. Apply its rewards and progress in the same write. */
export function recordHomeAction(h:Housing,d:HearthData,action:VisitAction):Outcome{
  const a=dayFor(h,d.battles),result:Outcome={};
  const seen=(k:Activity)=>a.done.includes(k);
  const gift=(id:string)=>{
    if((h.owned[id]??0)>=9999)return;
    h.owned[id]=(h.owned[id]??0)+1;
    h.recent=[id,...h.recent.filter(k=>k!==id)].slice(0,12);
    result.gift=id;
  };
  switch(action.kind){
    case 'bookmark':case 'read':{
      const {title,page,last}=action;
      if(!volume(title)||last!==3||!integer(page,0,last))return {error:'Book unavailable.'};
      const current=a.marks[title]??0;
      if(action.kind==='bookmark'){
        if(Math.abs(page-current)>1)return {error:'Open the next page first.'};
        a.marks[title]=page;h.life=a;return result;
      }
      if(page!==last||current!==last)return {error:'Finish the last page first.'};
      a.marks[title]=0;
      if(!a.finished.includes(title)){
        a.finished.push(title);
        gift(bookGifts[title as keyof typeof bookGifts]);
      }
      break;
    }
    case 'pairs':
      if(!integer(action.moves,4))return {error:'Finish the board first.'};
      if(!a.best||action.moves<a.best)a.best=action.moves;
      break;
    case 'sleep':
      if(a.sprout){
        a.sprout=false;
        gift(nursery[a.harvests%nursery.length]);
        a.harvests++;
      }
      break;
    case 'garden':
      if(a.sprout||seen('garden'))return {error:'The plants have enough water.'};
      a.sprout=true;
      break;
    case 'letter':{
      const member=d.members[action.member];
      if(!member?.recruited||seen('letter'))return {error:'No letter available.'};
      result.bond=Math.min(2,100-member.bond);
      member.bond+=result.bond;
      a.letter=action.member;
      break;
    }
  }
  if(!seen(action.kind)){
    result.first=true;
    a.done.push(action.kind);
    if(a.done.length===2){d.crowns++;result.crowns=1;}
  }
  h.life=a;
  return result;
}
