import { Vector3, type Mesh } from 'three/webgpu';
import { clamp } from '../../core/math';
import { ClothFollow } from '../ClothFollow';
import type { CharacterId } from './Fox';
import { MOTION_STYLES, type MotionStyle } from './MotionStyle';

const target=new Vector3(), halfway=new Vector3();

/** A muscular base pulls the softer sections behind it. The spring values
 * describe lateral sweep, pitch and extension into the running pose. */
export class TailMotion {
  private readonly base=new ClothFollow();
  private readonly middle?:ClothFollow;
  private readonly tip?:ClothFollow;
  private last=-Infinity;
  readonly drive=new Vector3();

  constructor(private readonly parts:Mesh[],private readonly id:CharacterId,private readonly seed:number){
    if(parts.length>1)this.middle=new ClothFollow();
    if(parts.length>2)this.tip=new ClothFollow();
  }

  step(t:number,dt:number,style:MotionStyle,rest:number,swish:number) {
    const {response,sweep}=MOTION_STYLES[style];
    target.copy(this.drive);
    if(rest){
      // Pause between sweeps. A brief flick breaks the rhythm independently
      // of the stride and the slower head/ear gesture.
      const phase=t*sweep+this.seed;
      const slow=Math.sin(phase*.41+this.seed*1.73);
      const wave=Math.sin(phase+.65*slow)*(.67+.33*slow);
      const perk=Math.max(0,Math.sin(phase*.73+this.seed))**6;
      const flick=perk*Math.sin(phase*3.2+this.seed);
      const curl=this.id==='squirrel', paddle=this.id==='beaver';
      const amplitude=paddle?.19:this.id==='otter'?.39:curl?.29:this.id==='owl'?.16:.34;
      const lift=this.id==='rabbit'||this.id==='stag'?.22:curl?.14:.09;
      target.x+=rest*amplitude*(wave+flick*(curl?1:.55))+swish;
      target.y+=rest*((curl?.106:.053)*Math.cos(phase*.84+slow)-lift*perk)-Math.abs(swish)*.24;
    }
    // Never replay the previous turn on a seek or when returning from culling.
    if(t<this.last||t-this.last>.25||dt>.25){
      this.base.reset(target);
      this.middle?.reset(target);
      this.tip?.reset(target);
    }else{
      // Pass the midpoint of each parent's travel downstream. Using the
      // end pose directly would shorten the lag at lower update rates.
      this.advance(this.base,target,dt,response*1.22,.79);
      if(this.middle)this.advance(this.middle,halfway,dt,response*.79,.66);
      if(this.tip)this.tip.step(halfway,dt,response*.56,.56);
    }
    this.last=t;
    return this.base.value;
  }

  private advance(joint:ClothFollow,goal:Vector3,dt:number,frequency:number,drag:number) {
    const {x,y,z}=joint.value;
    joint.step(goal,dt,frequency,drag);
    halfway.set(x,y,z).lerp(joint.value,.5);
  }

  /** Differences between neighbouring headings make an S bend on reversal.
   * The squirrel's middle rises almost vertically, so it bends about Z.
   * Limit local bends to keep the overlapping rings closed. */
  bend(free:number,fan:number) {
    if(!this.middle)return;
    const base=this.base.value, mid=this.middle.value;
    const curl=this.id==='squirrel', paddle=this.id==='beaver';
    const sweep=clamp(mid.x-.61*base.x+fan*(base.z-mid.z)*.66,-.31,.31)*free;
    const pitch=clamp(1.25*mid.y-.8*base.y+(curl?.2:-.28)*(mid.z-base.z),-.18,.18)*free;
    this.parts[1].rotation.set(pitch,sweep*(curl?.28:paddle?.68:.85),sweep*(curl?-.9:paddle?.09:.42));
    if(!this.tip)return;
    const tip=this.tip.value;
    const trail=clamp(1.18*tip.x-.67*mid.x+fan*(mid.z-tip.z)*.64,-.32,.32)*free;
    const lift=clamp(1.95*tip.y-.94*mid.y+(curl?.25:-.39)*(tip.z-mid.z),-.21,.17)*free;
    this.parts[2].rotation.set(lift,trail,trail*(curl?-.28:.19));
  }
}
