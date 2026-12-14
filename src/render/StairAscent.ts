import { Vector3 } from 'three/webgpu';
import { angleDiff, clamp, lerp, smoothstep, TAU } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import type { RigInput } from './SoldierRig';
import type { Support } from './FootPlacement';

type Ground = RigInput['ground'];

// Search only the next level. The collision query deliberately excludes
// surfaces more than one controller step above the supplied reference.
function edge(ground:Ground,x:number,z:number,y:number,dx:number,dz:number,span:number) {
  let lo=0,hi=span;
  for(let n=0;n<10;n++){
    const mid=(lo+hi)*.5;
    if(ground(x+mid*dx,z+mid*dz,y)>y+.065)hi=mid;
    else lo=mid;
  }
  // A ramp or a convex piece of paving has no sharp change at the boundary.
  const rise=ground(x+(hi+.02)*dx,z+(hi+.02)*dz,y)-ground(x+lo*dx,z+lo*dz,y);
  return rise>.068 && rise<.455 ? hi : NaN;
}

/** Plan one contact per tread. The supporting ankle stays fixed in the
 * world while the other boot clears the two edges between its contacts.
 * The floor under the controller can advance independently of either leg. */
export class StairAscent {
  active=false;
  floor=0;
  phase=0;
  phaseOffset=0;
  private dx=0;
  private dz=0;
  private run=0;
  private lead=0;
  private contact=0;
  private approach=0;
  private transfer=0;
  private step=0;
  private free=0;
  private below=0;
  private leaving=false;
  private start=0;
  private readonly target=new Vector3();

  private enter(s:Soldier,ground:Ground,feet:Support[],fx:number,fz:number,reset:boolean) {
    const {x,y,z}=s.pos;
    // A long stride can reach across a whole step. If the far probe has
    // passed the highest visible surface, try nearer the leading foot.
    let span=1.35;
    let h=ground(x+fx*span,z+fz*span,y);
    if(h<y+.07 || h>y+.45) {
      span=.91;
      h=ground(x+fx*span,z+fz*span,y);
    }
    if(h<y+.07 || h>y+.45) {
      if(!reset && !s.gait.stairs && Math.abs(h-y)<.06)return false;
      span=.37;
      h=ground(x+fx*span,z+fz*span,y);
      if(h<y+.07 || h>y+.45)return false;
    }
    const first=edge(ground,x,z,y,fx,fz,span);
    if(!Number.isFinite(first))return false;
    const ex=x+first*fx,ez=z+first*fz;
    const level=ground(ex+.12*fx,ez+.12*fz,y);
    if(level-y<.07||level-y>.45)return false;
    // Recover the normal in world space even for rotated galleries.
    const lateral=edge(ground,x-fz*.24,z+fx*.24,y,fx,fz,first+.16);
    if(!Number.isFinite(lateral))return false;
    const tangent=(lateral-first)/.24;
    if(Math.abs(tangent)>.38)return false;
    const k=1/Math.sqrt(1+tangent*tangent);
    const dx=(fx+fz*tangent)*k,dz=(fz-fx*tangent)*k;
    const run=edge(ground,ex,ez,level,dx,dz,.645);
    if(!(run>=.367 && run<.625))return false;
    const next=ground(ex+dx*(run+.12),ez+dz*(run+.12),level);
    if(next-level<.07 || Math.abs(next-level-(level-y))>.09)return false;

    this.dx=dx;this.dz=dz;this.run=run;
    // Place the ball of the foot inside the tread, leaving room for both
    // the longest heel and the toe to rotate clear on the following lift.
    const inset=.13+.27*(run-.375);
    this.lead=.66*run+.032;
    this.contact=ex*dx+ez*dz+inset-this.lead;
    const along=x*dx+z*dz;
    const clock=(along-this.contact)/run;
    // Wait until there is a full preparatory step on the approach. A
    // partial extra step here would have to land in only one or two frames.
    if(clock < -2)return false;
    this.step=Math.floor(clock);
    this.start=reset?0:clock-this.step;
    this.approach=this.contact-2*run;
    this.transfer=this.contact-run;
    const a=feet[0], b=feet[1];
    const front=(b.world.x-a.world.x)*dx+(b.world.z-a.world.z)*dz;
    this.free=reset ? (Math.cos(s.walkPhase)>0?0:1) :
      a.planted!==b.planted ? (a.planted?1:0) : front>=0?0:1;
    if(!reset && this.step===-2) {
      const stance=feet[1-this.free];
      const ahead=(stance.world.x-x)*dx+(stance.world.z-z)*dz;
      const remain=run*(1-this.start);
      if(!stance.planted)return false;
      // The level stride can be out of phase with the first riser. Finish
      // a short transfer before the approach if the rear leg is loaded.
      if(remain-ahead>.32 && remain>.26){
        this.approach=along+clamp(ahead+.275,.09,remain-.17);
        this.step=-3;
        this.start=1-(this.approach-along)/run;
      } else {
        // Arriving in the flight interval of a run can leave a fraction
        // of a tread for the preparation. Share the available time.
        this.approach=along;
        this.transfer=Math.max(this.transfer,along+.5*(this.contact-along));
        this.start=0;
      }
    }
    this.below=y;
    this.leaving=false;
    return true;
  }

  update(s:Soldier,input:RigInput,feet:Support[],width:number,fx:number,fz:number,reset:boolean) {
    const {x,y,z}=s.pos,ground=input.ground;
    const starting=!this.active || reset;
    if(starting && !this.enter(s,ground,feet,fx,fz,reset))return false;
    const {dx,dz,run,lead}=this;
    const along=x*dx+z*dz;
    const clock=along<this.approach ? -2+(along-this.approach)/run :
      along<this.transfer ? -2+(along-this.approach)/(this.transfer-this.approach) :
      along<this.contact ? (along-this.contact)/(this.contact-this.transfer) : (along-this.contact)/run;
    const step=Math.floor(clock);
    if(fx*dx+fz*dz<.93 || step<this.step || step>this.step+1)return false;
    if(step!==this.step){
      const landed=feet[this.free];
      landed.world.copy(this.target);
      landed.floorY=landed.nextHeight=this.target.y;
      landed.normal.set(0,1,0);
      landed.lift=0;
      landed.planted=true;
      this.free=1-this.free;
      this.step=step;
      this.start=0;
      if(this.leaving) {
        // Give the level walk the foot which actually landed. Blend out
        // the phase difference over the next strides, leaving simulation
        // timing and speed unchanged.
        this.phaseOffset=angleDiff(s.walkPhase,(this.free+clock-step)*Math.PI)/TAU;
        return false;
      }
    }
    const u=clamp((clock-step-this.start)/(1-this.start),0,1);
    const swing=feet[this.free],stance=feet[1-this.free];
    const lane=this.free?width:-width;
    const heading=Math.atan2(-dx,-dz);
    if(starting || swing.planted) {
      const offset=lead-run*(clock-step);
      if(starting && (reset || !stance.planted)) {
        stance.world.set(x+offset*dx+lane*dz,y,z+offset*dz-lane*dx);
        stance.floorY=stance.world.y=ground(stance.world.x,stance.world.z,y);
        stance.normal.set(0,1,0);
        stance.yaw=heading;
        stance.planted=true;
      }
      if(starting && reset) {
        swing.world.set(x+(offset-run)*dx-lane*dz,y,z+(offset-run)*dz+lane*dx);
        swing.world.y=ground(swing.world.x,swing.world.z,stance.world.y);
        swing.normal.set(0,1,0);
        swing.yaw=heading;
      }
      swing.release();
      this.below=Math.min(swing.from.y,stance.world.y);
      const target=this.target;
      const distance=step===-3 ? this.approach-along+.215 : this.contact+(step+1)*run-along+lead;
      target.set(x+distance*dx-lane*dz,y,z+distance*dz+lane*dx);
      target.y=ground(target.x,target.z,stance.world.y);
      const change=target.y-stance.world.y;
      if(change<-.06 || change>.455)return false;
      this.leaving=step>=0 && change<.07;
    }
    const a=stance.world.y-this.below,b=this.target.y-stance.world.y;
    // Begin extending the planted leg before the passing knee arrives.
    // At transfer the hip is already over the outgoing tread.
    const arc=Math.sin(Math.PI*u);
    this.floor=this.below+a*(u+.271*arc)+.015*arc*arc;
    this.phase=(u+this.free)*Math.PI;
    stance.lift=0;
    stance.nextHeight=stance.world.y;
    swing.progress=u;
    swing.nextHeight=this.target.y;
    // Gather the heel behind the first riser. As the knee passes the
    // loaded ankle, unfold the foot and ease the sole down onto the tread.
    const travel=a<.065 && b<.065?smoothstep(0,1,u):
      .45*smoothstep(.305,.66,u)+.55*smoothstep(.57,1,u);
    swing.world.lerpVectors(swing.from,this.target,travel);
    // The very first swing can start anywhere in the level stride. Bring
    // it onto the same approach to the edge as the following swings.
    if(a<.065 && b>=.065) {
      const span=(this.target.x-swing.from.x)*dx+(this.target.z-swing.from.z)*dz;
      const shift=(span-2*run)*smoothstep(0,.59,u)*(1-travel);
      swing.world.x+=dx*shift;
      swing.world.z+=dz*shift;
    }
    const heel=Math.min(1,u/.374);
    const lift=heel*(1+heel*(1-heel)),place=smoothstep(.22,.788,u);
    const roll=smoothstep(0,.265,u)*(1-smoothstep(.524,.759,u));
    swing.lift=-Math.min(.97,.21+2*Math.max(a,b))*roll;
    swing.world.y=lerp(swing.from.y,stance.world.y,a>.065?lift:travel)+b*place+.054*arc*arc;
    // At the top there is no second rise to lift the toe away from the
    // landing. Leave space below the rolling boot until it flattens.
    if(this.leaving)swing.world.y-=.186*swing.lift;
    else if(a<.065)swing.world.y-=.186*swing.lift*(1-place);
    swing.yaw=swing.fromYaw+angleDiff(swing.fromYaw,heading)*smoothstep(0,.72,u);
    swing.normal.copy(swing.fromNormal).lerp(up,lift).normalize();
    for(let i=0;i<2;i++){
      const foot=feet[i];
      foot.previousPhase=(s.walkPhase/TAU+(i?0:.5))%1;
      foot.toeOff=foot.previousPhase;
      foot.riserTime=.28;
      foot.treadShift=0;
    }
    return true;
  }
}

const up = new Vector3(0,1,0);
