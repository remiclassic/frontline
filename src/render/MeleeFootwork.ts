import { Vector3 } from 'three/webgpu';
import { smoothstep } from '../core/math';
import type { Soldier } from '../sim/Soldier';
import { FootPlacement } from './FootPlacement';
import type { RigInput } from './SoldierRig';

/** Flat sand allows a fighter to finish a step at the actual ankle
 * position instead of chasing a new landing point on every change of aim. */
export class MeleeFootwork extends FootPlacement {
  private readonly prior=[new Vector3(),new Vector3()];
  private last=-Infinity;

  // Stay square to the opponent when circling. Switching between forward
  // and backward diagonals should not flip the pelvis across the stance.
  protected override travelBias(g: Soldier['gait']) {
    return -.46*g.lateral*smoothstep(.12,1.7,g.speed);
  }

  override reset(){
    super.reset();
    this.last=-Infinity;
  }

  override update(s:Soldier,input:RigInput,feet:Vector3[],width:number,stagger:number,
    kneel:number,sprint:number,spring:number,warp:boolean,height:number) {
    const {dt,t}=input,g=s.gait;
    const reset=warp||t<this.last||t-this.last>.22;
    this.last=t;
    for(let i=0;i<2;i++)this.prior[i].copy(this.support[i].world);
    const strafe=smoothstep(.2,.9,Math.abs(g.lateral))*smoothstep(.3,1.7,g.speed);
    super.update(s,input,feet,width+.032*strafe,stagger,kneel,sprint,spring,warp,height);
    if(reset||dt<=0)return;

    const c=Math.cos(s.yaw),sn=Math.sin(s.yaw);
    const cs=Math.cos(this.facing),ss=Math.sin(this.facing);
    for(let i=0;i<2;i++){
      const q=this.support[i], p=this.prior[i], w=q.world;
      const dx=p.x-s.pos.x,dz=p.z-s.pos.z;
      const side=i?1:-1,lane=side*(dx*cs-dz*ss);
      if(q.planted){
        // Commit the last visible footprint when the heel is already
        // down. Keep enough room for the next knee bend on a sharp cut.
        if(p.y<.032 && lane>.068 && Math.hypot(lane-width,dx*ss+dz*cs)<height*.55){
          w.x=p.x;
          w.z=p.z;
        }
      }else{
        // Peel the boot off the sand before it sweeps through, including
        // the short recovery steps that can interrupt a longer swing.
        const speed=Math.hypot(w.x-p.x,w.z-p.z)/dt;
        const lift=.05*smoothstep(.2,1.95,speed);
        const swing=4*q.progress*(1-q.progress);
        const clear=(.105+.095*smoothstep(2.2,4.8,g.speed))*swing;
        w.y=Math.max(w.y,Math.min(p.y+dt*2.3,Math.max(lift,clear)),p.y-dt*2.1);
        // Lift before advancing. Open the leading knee and keep the
        // trailing boot in its own lane as the feet pass each other.
        const travel=smoothstep(.006,.035,Math.max(w.y,p.y));
        w.x=p.x+(w.x-p.x)*travel;
        w.z=p.z+(w.z-p.z)*travel;
        const inset=width*.84-side*((w.x-s.pos.x)*cs-(w.z-s.pos.z)*ss);
        if(inset>0){
          w.x+=side*cs*inset*strafe*travel;
          w.z-=side*ss*inset*strafe*travel;
        }
      }
      q.local(s,feet[i],c,sn);
    }
  }
}
