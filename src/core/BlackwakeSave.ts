import { progressStore } from './CaptainStorage';
import type { ClassId } from '../config';
import type { ArtisanOutfit } from './ArtisanLook';
import { validCaptain, type BankWorker, type QuayRoute } from './Quay';
import { validWakeSave, validWakeTransition, type WakeOptions, type WakeSave } from '../sim/Blackwake';

export const blackwakeKey='frontline.blackwake.v1';
export type Order='evacuate'|'hold';
export type WakeScene='wake'|'gate'|'truth'|'choice'|'dawn';
export type Expedition={
  version:1;
  cls:ClassId;
  look:ArtisanOutfit;
  route?:QuayRoute;
  first?:BankWorker;
  difficulty:WakeOptions['difficulty'];
  stage:WakeScene|'fight'|'order'|'claim'|'complete';
  /** Keep the signed campaign intact. There can be at most one return run. */
  returning?:Expedition;
  cycle?:number;
  ending?:Order;
  checkpoint:WakeSave;
};
export type WakeEvent={type:'checkpoint',value:WakeSave}|{type:'film',scene:WakeScene}|{type:'sign',order:Order};
const before=['wake','gate','fight','truth','choice'] as const;
export function validBlackwake(value:unknown):value is Expedition{
  return validRecord(value,false);
}
function validRecord(value:unknown,returning:boolean):value is Expedition{
  const d=value as Expedition;
  if(!d||d.version!==1||!validWakeSave(d.checkpoint)||!validCaptain(d.cls,d.look)
    ||!['story','normal','veteran'].includes(d.difficulty)
    ||d.route!==undefined&&d.route!=='beacon'&&d.route!=='alongside'
    ||d.first!==undefined&&(!d.route||d.first!=='porter'&&d.first!=='baker')
    ||Object.keys(d).some(k=>!['version','cls','look','route','first','difficulty','stage','ending','checkpoint','cycle','returning'].includes(k)))return false;
  const c=d.checkpoint;
  if(returning){
    return !d.returning&&d.ending===undefined&&Number.isSafeInteger(d.cycle)&&d.cycle!>0&&d.cycle!<=1e7&&
      (c.room===4?(d.stage==='claim'||d.stage==='complete'):d.stage==='fight');
  }
  if(d.cycle!==undefined||d.returning!==undefined&&(d.stage!=='complete'||!validRecord(d.returning,true)))return false;
  if(d.ending!==undefined)return (d.ending==='hold'||d.ending==='evacuate')&&c.room===4&&(d.stage==='dawn'||d.stage==='complete');
  if(d.stage==='wake'&&(c.clues||c.secret||c.shortcut))return false;
  return c.room===4?d.stage==='choice'||d.stage==='order':d.stage==='fight'||before[c.room]===d.stage;
}

/** Only the expedition can advance a room. Replay films and alternate orders
 * never call the writer. The camp reads the order as soon as it is signed. */
export function advanceWake(d:Expedition,event:WakeEvent):Expedition|undefined{
  if(event.type==='sign'){
    if(d.stage==='order'&&(event.order==='hold'||event.order==='evacuate'))return {...d,stage:'dawn',ending:event.order};
  }else if(event.type==='film'){
    if(d.stage===event.scene)return {...d,stage:event.scene==='dawn'?'complete':event.scene==='choice'?'order':'fight'};
  }else if(d.stage==='fight'){
    const c=d.checkpoint,n=event.value;
    if(!validWakeTransition(c,n))return;
    const stage=d.cycle?(n.room===4?'claim':'fight'):n.room===c.room?'fight':before[n.room];
    return {...d,checkpoint:structuredClone(n),stage};
  }
}
type Store=Pick<Storage,'getItem'|'setItem'>;
export class BlackwakeBook{
  record?:Expedition;
  warning='';
  private raw:string|null=null;
  constructor(private store?:Store){this.reload()}
  reload(){
    this.record=undefined;
    this.warning='';
    try{
      this.raw=(this.store??progressStore()).getItem(blackwakeKey);
      if(this.raw===null)return;
      const d=JSON.parse(this.raw);
      if(validBlackwake(d)){this.record=d;return}
    }catch{/* Keep the original intact for the backup screen. */}
    this.warning='Cannot read the expedition. Check site storage or restore a backup in About & saves.';
  }
  begin(d:Expedition){return !this.record&&d.stage==='wake'&&this.write(d)}
  get current(){
    const next=this.record?.returning;
    return next&&next.stage!=='complete'?next:this.record;
  }
  returnToFort(captain:Expedition){
    const d=this.record;
    if(!d||d.stage!=='complete'||d!==this.current||captain.stage!=='wake'||!validBlackwake(captain))return false;
    const cycle=(d.returning?.cycle??0)+1;
    return this.write({...d,returning:{...captain,stage:'fight',cycle}});
  }
  settle(){
    const d=this.record;
    return !!d&&d.returning?.stage==='claim'&&this.write({...d,returning:{...d.returning,stage:'complete'}});
  }
  apply(event:WakeEvent){
    const current=this.current,next=current&&advanceWake(current,event);
    return !!next&&this.write(next.cycle?{...this.record!,returning:next}:next);
  }
  private write(d:Expedition){
    if(!validBlackwake(d)||!this.record&&this.raw!==null)return false;
    try{
      const raw=JSON.stringify(d),s=this.store??progressStore();
      if(s.getItem(blackwakeKey)!==this.raw){
        this.warning='Another tab changed the expedition. Reload its checkpoint before continuing.';
        return false;
      }
      s.setItem(blackwakeKey,raw);
      if(s.getItem(blackwakeKey)!==raw)throw Error();
      this.raw=raw;
      this.record=d;
      this.warning='';
      return true;
    }catch{
      this.warning='Checkpoint unconfirmed. Free some browser storage, then retry. The previous checkpoint is safe.';
      return false;
    }
  }
}
