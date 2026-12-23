import { progressStore } from '../core/CaptainStorage';
import { arsenal, arsenalItem, families, familyIds, type Family } from '../core/Arsenal';
import { arsenalArt } from '../ui/ArsenalArt';
import { button, grid } from './Guide';
import './range.css';

export type Stance = 'standing'|'wall'|'prone';
export const positions = {standing:'Standing',wall:'Wall mount',prone:'Prone'};
export const games = {free:'Free practice',range:'Target rush',relay:'Crown relay',tour:'All 98',race:'Barrel slalom'};
export type GameId=keyof typeof games;
const storageKey='frontline.range.v1';
const starter=(family:Family)=>arsenal.find(a=>a.family===family)!;

export class RangeBook {
  stamps=new Set<string>();
  relay=0;
  family:Family='assault';
  constructor(){
    try {
      const data=JSON.parse(progressStore().getItem(storageKey)??'{}');
      if(Array.isArray(data.stamps))for(const a of arsenal)if(data.stamps.includes(a.id))this.stamps.add(a.id);
      if(Number.isFinite(data.relay)&&data.relay>0)this.relay=data.relay;
    } catch { /* Private session */ }
  }
  save(){
    try{progressStore().setItem(storageKey,JSON.stringify({stamps:[...this.stamps],relay:this.relay}));}
    catch{return false;}
    return true;
  }
  stamp(id:string){
    if(!arsenalItem(id)||this.stamps.has(id))return true;
    this.stamps.add(id);
    return this.save();
  }
  next(id:string,done=this.stamps){
    const i=arsenal.findIndex(a=>a.id===id);
    for(let n=1;n<=arsenal.length;n++){
      const a=arsenal[(i+n)%arsenal.length];
      if(!done.has(a.id))return a.id;
    }
  }
  panel(best:{score:number,race:number},id:string){
    const a=arsenalItem(id)!;
    return `<div class="range-selection">${arsenalArt(a)}<div><small>Selected for practice</small><strong>${a.name}</strong></div>${button('rangebook','Change')}</div>
    <p>Borrow all 98 weapons. Only Keep in free practice changes your kit. Each one earns a stamp on its first hit.</p>
    <div class="range-track"><i style="width:${100*this.stamps.size/arsenal.length}%"></i></div>
    <div class="range-count">${this.stamps.size} / 98 stamped</div>`+
    grid(button('practice:free','Free practice','Unlimited time · Switch freely','training',true),
      button('practice:range','Target rush','30 seconds · Best '+best.score+' pts','battle'),
      button('practice:relay','Crown relay',this.relay?'Best '+this.relay.toFixed(1)+' s':'13 families · Match the pose','scenario'),
      button('practice:tour','All 98',this.stamps.size===98?'Replay the collection':'Auto-swap after each hit','catalog'),
      button('practice:race','Barrel slalom',best.race?'Best '+best.race.toFixed(2)+' s':'Run through nine gates','scenario'))+
      '<p>Red discs score 10, moving discs 20 and gold centres add 5. Mount the wall for bonus points on movers or go prone for bonus points on gold. In Crown relay, tag the gold-ringed disc in the requested pose. The clock starts on your first tag.</p>';
  }
  picker(current:string){
    return `<div class="range-tabs">${familyIds.map(f=>`<button class="${this.family===f?'sel':''}" data-camp="rangefamily:${f}">${families[f]}</button>`).join('')}</div>
      <section class="arsenal"><div class="rack-items">${arsenal.filter(a=>a.family===this.family).map(a=>
        `<button data-camp="borrow:${a.id}" aria-pressed="${a.id===current}" class="${this.stamps.has(a.id)?'worn':''}">${arsenalArt(a)}<span>${a.name}</span></button>`).join('')}</div></section>
      <p>Choose a weapon to borrow. ✓ marks your stamps · ${this.stamps.size}/98</p>`;
  }
}
export function relayLeg(index:number){
  const family=familyIds[index];
  const stance:Stance=family==='melee'?'standing':(['standing','wall','prone'] as const)[index%3];
  return {item:starter(family),stance};
}

export function bonuses(stance:Stance,moving:boolean,gold:boolean){
  return (moving?20:10)+(gold?5:0)+(stance==='wall'&&moving||stance==='prone'&&gold?10:0);
}
