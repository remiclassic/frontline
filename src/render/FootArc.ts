import { clamp } from '../core/math';

/** Shared normalized keys from toe-off to touchdown. Values are paired
 * with velocity in cycles, not per-frame increments. The trailing heel
 * gathers well before the knee drives through; a fast return leads into
 * a short heel presentation and the ankle is quiet at contact. */
type Key=readonly [phase:number, height:number, rise:number, pitch:number, rotationRate:number];
// Lift before the boot travels far. Unroll the toe as the feet pass and
// keep the heel clear until the forward reach is nearly complete.
const walk:readonly Key[]=[
  [0,    0,    0,     0,     0],
  [.13,  .32,  3.5,  -.14,  -1.5],
  [.27,  .78,  2.6,  -.32,   0],
  [.40,  1,    0,    -.20,   1.6],
  [.54,  .93, -.78,   .035,  1.3],
  [.74,  .60, -2.2,   .23,   0],
  [.89,  .21, -2.6,   .12,  -1.4],
  [1,    0,    0,     0,     0],
];
const run:readonly Key[]=[
  [0,    0,    3.1,   0,    -1.9],
  [.15,  .61,  3.6,  -.40,  -2.6],
  [.33,  1,    0,    -.67,   0],
  [.49,  .91,  -.9,  -.42,   2.6],
  [.68,  .73, -1.3,   .035,  1.65],
  [.79,  .54, -2.2,   .166,  0],
  [.92,  .18, -3.0,   .071, -1.23],
  [1,    0,    0,     0,     0],
];

export class FootArc {
  height=0;
  pitch=0;
  sample(phase:number,walking:number,running:number,forward:number){
    const p=clamp(phase,0,1);
    // Corrective steps and stairs retain their shorter, symmetric arc.
    this.height=4*p*(1-p)*(1-walking-running);
    this.pitch=this.height*(p-.72);
    if(walking)this.add(walk,p,walking,forward);
    if(running)this.add(run,p,running,forward);
  }
  private add(keys:readonly Key[],p:number,blend:number,forward:number){
    let i=1;
    while(keys[i][0]<p)i++;
    const a=keys[i-1],b=keys[i],duration=b[0]-a[0];
    const u=(p-a[0])/duration,weight=u*u*(3-2*u);
    const start=duration*u*(1-u)*(1-u),end=duration*u*u*(u-1);
    this.height+=blend*(a[1]+(b[1]-a[1])*weight+a[2]*start+b[2]*end);
    this.pitch+=blend*forward*(a[3]+(b[3]-a[3])*weight+a[4]*start+b[4]*end);
  }
}
