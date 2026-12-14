import { clamp } from '../core/math';

/** Shared normalized keys from toe-off to touchdown. Values are paired
 * with velocity in cycles, not per-frame increments. The trailing heel
 * gathers well before the knee drives through; a fast return leads into
 * a short heel presentation and the ankle is quiet at contact. */
type Key=readonly [phase:number, height:number, rise:number, pitch:number, rotationRate:number];
const run:readonly Key[]=[
  [0,    0,    2.3,   0,    -2.2],
  [.15,  .56,  3.8,  -.43,  -2.6],
  [.33,  1,    0,    -.67,   0],
  [.49,  .87, -1.3,  -.42,   2.6],
  [.68,  .59, -1.8,   .035,  1.65],
  [.79,  .37, -2.1,   .166,  0],
  [.92,  .075,-1.55,  .071, -1.23],
  [1,    0,    0,     0,     0],
];

export class FootArc {
  height=0;
  pitch=0;
  sample(phase:number){
    const p=clamp(phase,0,1);
    let i=1;
    while(run[i][0]<p)i++;
    const a=run[i-1],b=run[i],duration=b[0]-a[0];
    const u=(p-a[0])/duration,weight=u*u*(3-2*u);
    const start=duration*u*(1-u)*(1-u),end=duration*u*u*(u-1);
    this.height=a[1]+(b[1]-a[1])*weight+a[2]*start+b[2]*end;
    this.pitch=a[3]+(b[3]-a[3])*weight+a[4]*start+b[4]*end;
  }
}
