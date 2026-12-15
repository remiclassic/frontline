import type { CareerData } from '../../core/Career';
import { debit } from '../../core/Economy';
import type { Hearth, HearthData } from '../../core/Hearth';
import {dayFor,recordHomeAction,type Outcome,type VisitAction} from './HomeDays';
import { loadHunter, saveHunter } from '../../core/Hunts';
import { furniture, furnitureLock, type Furniture } from './FurnitureCatalog';
import { capacity, footprint, piece, plan } from './HomePlan';
import { firstHome, grantRoom, lease, stock, checkRoom, validCounts, validHome, type Housing, type Suite } from './HomePlan';
import type { InnRoom } from './InnPlan';

type Store=Pick<Storage,'getItem'|'setItem'>;
const damaged='This home record needs repair. Your original save is untouched. Restore a backup in About & saves.';
const fresh=firstHome();
/** Debits and outputs stay in the same existing save. Stock is always
 * lifetime grants + purchases + crafts less all placements, never a second
 * writable count. Undo and redo can therefore only affect the arrangement. */
export class HomeStore {
  constructor(readonly hearth:Hearth,private career:CareerData,private store?:Store){}
  private cached?:Housing;
  private invalid=false;
  get home(){
    const h=this.hearth.data.housing;
    if(h!==this.cached){
      this.cached=h;
      this.invalid=h!==undefined&&!validHome(h);
    }
    return !h||this.invalid?fresh:h;
  }
  get warning(){void this.home;return this.invalid?damaged:this.hearth.warning;}
  get hunter(){return loadHunter(this.store);}
  stock(except?:number,h=this.hunter){
    return stock(this.home,validCounts(h.furnishings)?h.furnishings:{},except);
  }
  get day(){return dayFor(this.home,this.hearth.data.battles);}
  activity(action:VisitAction):Outcome{
    let result:Outcome={};
    const error=this.edit(0,(home,d)=>{
      result=recordHomeAction(home,d,action);
      return result.error??'';
    });
    return error?{error}:result;
  }
  private edit(cost:number,change:(next:Housing,d:HearthData)=>string){
    void this.home;
    if(this.invalid)return damaged;
    let why='';
    const ok=this.hearth.change(d=>{
      if(d.crowns<cost){why='You need '+(cost-d.crowns)+' more crowns.';return false;}
      const home=d.housing??=firstHome();
      why=change(home,d);
      if(why||!validHome(home))return false;
      d.crowns-=cost;
      return true;
    });
    return ok?'':why||this.hearth.warning||'Unable to save changes.';
  }
  buy(r:InnRoom){
    return this.edit(lease(r.id).cost,h=>grantRoom(h,r)?'':'You already own this home.');
  }
  upgrade(r:InnRoom){
    const level=this.home.rooms[r.id]?.level;
    if(level===undefined||level>=2)return 'No upgrade available.';
    return this.edit(3+level*3,h=>{h.rooms[r.id].level++;return '';});
  }
  arrange(r:InnRoom,room:Suite){
    const current=this.home.rooms[r.id];
    if(!current||current.level!==room.level)return 'Check the apartment directory.';
    const reason=checkRoom(r,room,this.stock(r.id));
    if(reason)return reason;
    return this.edit(0,h=>{h.rooms[r.id]=structuredClone(room);return '';});
  }
  acquire(f:Furniture,craft=false){
    const hunter=this.hunter,lock=furnitureLock(f,hunter,this.career,this.hearth.quay);
    if(lock)return lock;
    if(craft){
      if(f.award||!Object.keys(f.cost).length)return 'No recipe available.';
      const next=structuredClone(hunter);
      if(!debit(next,f.cost))return 'Gather the missing materials first.';
      const outputs=next.furnishings??={};
      outputs[f.id]=(outputs[f.id]??0)+1;
      if(!validCounts(outputs)||!saveHunter(next,hunter,this.store))return 'Materials changed or storage unavailable. Try again.';
      return '';
    }
    return this.edit(f.price,h=>{
      if(f.award&&h.owned[f.id])return 'Already collected.';
      h.owned[f.id]=(h.owned[f.id]??0)+1;
      h.recent=[f.id,...h.recent.filter(k=>k!==f.id)].slice(0,12);
      return '';
    });
  }
}

/** The optional reward action uses normal Decorate limits and collision
 * checks. A lamp already placed in another apartment stays exactly there. */
export function placePilotLamp(hearth:Hearth,career:CareerData,storage?:Store):string{
  if(hearth.quay.bank?.stage!=='complete')return 'Finish The Unlit Bank first.';
  const store=new HomeStore(hearth,career,storage),home=store.home;
  for(const [id,room] of Object.entries(home.rooms)){
    if(room.items.some(p=>p.id==='pilotlamp'))return 'Your lamp is already in apartment '+id+'.';
  }
  if(!home.owned.pilotlamp)return store.warning||'Claim your lamp in Decorate under Lighting.';
  const r=plan(201),room=home.rooms[201];
  if(room.items.length>=capacity(201,room.level))return 'Apartment 201 is full. Your lamp is in storage.';
  const lamp=furniture('pilotlamp'),available=store.stock(201);
  // Try the centre, edges and corners of every usable support. Prioritise
  // eye-level surfaces so the keepsake is easy to switch on when entering.
  const tops=room.items.filter(p=>furniture(p.id).top).sort((a,b)=>
    Math.abs(furniture(a.id).top!-1)-Math.abs(furniture(b.id).top!-1));
  for(const base of tops){
    const {w,d}=footprint(base);
    if(w<lamp.w||d<lamp.d)continue;
    const offsets=[0,-1,1,-.5,.5];
    for(const z of offsets)for(const x of offsets){
      const p=piece(lamp.id,base.x+x*(w-lamp.w)/2,base.z+z*(d-lamp.d)/2,base.turn,3);
      const next={...room,items:[...room.items,p]};
      if(checkRoom(r,next,available))continue;
      const error=store.arrange(r,next);
      return error||'Lamp lit in apartment 201 · '+furniture(base.id).name;
    }
  }
  return 'Your lamp is in storage. Clear a tabletop in apartment 201 to display it.';
}
