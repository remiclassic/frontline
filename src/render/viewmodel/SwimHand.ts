import type { Vector3 } from 'three/webgpu';
import { clamp, lerp, TAU } from '../../core/math';

// One pull in the independent first-person lens. Camera-space position,
// pitch, inward yaw, palm roll, finger relaxation, elbow lift.
type Stroke=readonly [number,number,number,number,number,number,number,number,number];
const keys:Stroke[]=[
  [0,   .166,-.102,-.800,-.12,.058,1.50,.03,0],
  [.12, .171,-.147,-.754,-.58,.075,1.57,0,.35],
  [.25, .202,-.218,-.530,-.97,.19,1.63,0,.74],
  [.36, .276,-.327,-.350,-.99,.20,1.65,.04,.40],
  [.44, .378,-.369,-.236,-.60,.15,1.50,.26,.04],
  [.50, .464,-.302,-.197,-.39,.16,1.27,.55,.31],
  [.63, .504,-.108,-.250,-.59,.25,.95,1,1],
  [.78, .349,-.067,-.495,-.44,.39,1.13,.84,.84],
  [.88, .245,-.070,-.651,-.26,.28,1.31,.38,.40],
  [.95, .187,-.088,-.751,-.13,.14,1.42,.11,.11],
  [1,   .166,-.102,-.800,-.12,.058,1.50,.03,0],
];

/** One instance per hand. Use the gait clock, so a change in speed never
 * restarts the stroke. Tangents are shared across the entry seam. */
export class SwimHand {
  private readonly sample=new Float32Array(9);
  weight=0;
  yaw=0;
  roll=0;
  relax=0;
  elbowLift=0;
  pose(target:Vector3,side:number,phase:number,drive:number,amount:number){
    const cycle=phase/TAU, u=cycle-Math.floor(cycle);
    let j=1;
    while(u>keys[j][0])j++;
    const a=keys[j-1],b=keys[j],prev=keys[j-2]??keys[keys.length-2],next=keys[j+1]??keys[1];
    const h=b[0]-a[0],t=(u-a[0])/h,r=1-t;
    const m=h*t*r*r/(b[0]-prev[0]+(j===1?1:0));
    const n=h*t*t*r/(next[0]-a[0]+(j===keys.length-1?1:0));
    const v=this.sample;
    for(let k=1;k<v.length;k++){
      v[k]=lerp(a[k],b[k],t*t*(3-2*t))+m*(b[k]-prev[k])-n*(next[k]-a[k]);
    }
    // At rest, scull below the sight line. Feather the palms at each
    // reversal while keeping the fingertips separated from the opposite arm.
    const x=Math.cos(phase),y=Math.sin(phase);
    const rest=1-amount,scull=amount*(1-drive),stroke=amount*drive;
    target.set(side*(.219*rest+(.23+.077*x)*scull+v[1]*stroke),
      -.181*rest+(-.19+.023*y)*scull+v[2]*stroke,-.56*rest+(-.55+.045*y)*scull+v[3]*stroke);
    this.yaw=.19*rest+(.17+.28*x)*scull+v[5]*stroke;
    this.roll=1.44*rest+(1.45+.36*y)*scull+v[6]*stroke;
    this.relax=clamp(.23*rest+(.28+.19*x)*scull+v[7]*stroke,0,1);
    this.elbowLift=clamp(v[8],0,1)*stroke;
    return -.24*rest+(-.26+.12*y)*scull+v[4]*stroke;
  }
}
