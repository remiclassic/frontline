import type {FrostLot} from '../world/FrostfallAddresses';
import type {FrostPos} from '../core/FrostfallSave';

export const breachRadius=3.25;
export const warningTime=4.5;
export type Breach=FrostPos & {lot:string;remaining:number;hit:boolean};
type Signal='warning'|'clear'|'hit';

/** The ceiling gives way at a fixed spot. A player can change rooms,
 * climb out, or simply move a few metres. Shelter protection takes
 * precedence even when the player sets up camp during the countdown. */
export class FrostBreach{
  active?:Breach;
  private inLot='';
  private strain=0;
  private quietUntil=0;
  private spent=new Map<string,number>();
  private elapsed=0;
  get warning(){return this.active&&this.active.remaining>0?this.active:undefined;}
  inside(p:FrostPos){
    const a=this.active;
    return !!a&&Math.abs(p.y-a.y)<2.65&&(a.x-p.x)**2+(a.z-p.z)**2<=breachRadius**2;
  }
  step(dt:number,b:FrostLot|undefined,p:FrostPos,protectedRoom:boolean,noise:boolean):Signal|undefined{
    this.elapsed+=dt;
    const a=this.active;
    if(a){
      const before=a.remaining;
      a.remaining-=dt;
      if(before>0&&a.remaining<=0){
        a.hit=!protectedRoom&&a.lot===b?.id&&this.inside(p);
        return a.hit?'hit':'clear';
      }
      if(a.remaining< -3.2)this.active=undefined;
      return;
    }
    if(!b||protectedRoom||b.id==='hs-refuge'||this.elapsed<this.quietUntil||
       this.elapsed<(this.spent.get(b.id)??0)){
      this.strain=0;this.inLot='';
      return;
    }
    if(this.inLot!==b.id){this.inLot=b.id;this.strain=0;}
    // Higher tiers have more roof damage. Loud disturbance accelerates
    // the settling, but never shortens the actual escape warning.
    this.strain+=dt*(noise?5:1);
    const floor=Math.round((p.y-8)/4),y=8+4*floor;
    if(this.strain<26-b.tier*4||Math.abs(y-p.y)>.45||floor>=b.levels)return;
    this.active={lot:b.id,x:p.x,y,z:p.z,remaining:warningTime,hit:false};
    this.strain=0;
    this.spent.set(b.id,this.elapsed+130);
    this.quietUntil=this.elapsed+42;
    return 'warning';
  }
}
