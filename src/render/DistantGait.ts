import type { Mesh } from 'three/webgpu';
import { smoothstep, TAU } from '../core/math';
import type { Gait } from '../sim/Gait';

type Stride = Pick<Gait, 'stride' | 'stance' | 'forward' | 'lateral'>;

/** The distant leg is a single mesh from the hip to the sole. Move its
 * lower end with a shear so even the toe and heel stay flat in stance.
 * Phase zero is right touchdown, as on the articulated rig. */
export function distantWalk(left:Mesh, right:Mesh, hipY:number, phase:number, gait:Stride, weight:number) {
  const {stride,stance,forward,lateral}=gait;
  const length=-left.geometry.boundingBox!.min.y;
  // Short lateral strides still need a quick lift in the flight phase.
  const run=1-smoothstep(.36,.5,stance),settle=.024*run;
  const height=weight*(.135+.05*run+.075*smoothstep(2,2.55,stride));
  for(let i=0;i<2;i++){
    const leg=i?right:left;
    const beat=phase/TAU+(i?0:.5), u=beat-Math.floor(beat);
    const air=Math.max(0,(u-stance)/(1-stance));
    // Subtract the ground covered by the root until release. Catch up
    // one full stride after lifting, finishing just before touchdown.
    const back=stride*weight*(u-.5*stance-smoothstep(settle,1-settle,air));
    const arc=4*air*(1-air),lift=height*arc*(arc+run*(1-arc));
    const stagger=(i?1:-1)*.16*lateral*weight;
    if(leg.matrixAutoUpdate){
      // When normal posing resumes, don't damp from a pre-walk crouch
      // or seat rotation that may have been stored for several seconds.
      leg.rotation.set(0,0,0);
      leg.matrixAutoUpdate=false;
    }
    leg.matrix.set(
      1,back*lateral/length,0,leg.position.x,
      0,(hipY-lift)/length,0,hipY,
      0,-(back*forward+stagger)/length,1,0,
      0,0,0,1);
    leg.matrixWorldNeedsUpdate=true;
  }
}
