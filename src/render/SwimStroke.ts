import { Matrix4, Quaternion, Vector3, type Group, type Mesh } from 'three/webgpu';
import { lerp, smoothstep, TAU } from '../core/math';
import type { Paw } from './creatures/Paw';

// Twelve samples per cycle. Offsets from the shoulder in arm lengths,
// height relative to the surface, then an outward/up/forward elbow pole.
// The hand leads the pull and trails the elbow on the return.
const crawl=[
  [.055, .025, .968, .78, .48, -.30], // fingertips enter
  [.104,-.213, .933, .89, .44, -.29],
  [.126,-.537, .626, .98, .32, -.32],
  [-.07,-.793, .163, .99, .22, -.24],
  [-.14,-.758,-.277, .93, .31, -.24],
  [-.01,-.512,-.688, .81, .62, -.05],
  [.184,-.123,-.866, .61, .89,  .16], // finish past the hip
  [.463, .117,-.654, .41, .97,  .31],
  [.647, .207,-.313, .23,1.00,  .32],
  [.648, .267, .065, .19,1.00,  .15],
  [.511, .264, .453, .34, .96, -.10],
  [.231, .186, .815, .65, .77, -.32],
] as const;
const values=new Float64Array(6);
function sample(phase:number) {
  const count=crawl.length, beat=phase/TAU;
  const frame=(beat-Math.floor(beat))*count;
  const i=Math.floor(frame), t=frame-i;
  const a=crawl[(i+count-1)%count], b=crawl[i%count], c=crawl[(i+1)%count], d=crawl[(i+2)%count];
  for(let j=0;j<6;j++) {
    const v=(c[j]-a[j])*.5, w=(d[j]-b[j])*.5;
    values[j]=b[j]+(c[j]-b[j])*t*t*(3-2*t)+t*(1-t)*(v*(1-t)-w*t);
  }
  return frame/count;
}

const inverse=new Quaternion(),wrist=new Quaternion();
const axis=new Vector3(),edge=new Vector3(),back=new Vector3(),basis=new Matrix4();
const shoulder=new Vector3(),delta=new Vector3();

/** The water stays horizontal while the chest rolls. Solve the targets
 * and elbow planes in actor space, then return both to the rib cage. */
export class SwimStroke {
  readonly pole=[new Vector3(),new Vector3()];
  private readonly frame=new Quaternion();
  private readonly recovery=[0,0];
  private readonly catch=[0,0];
  private readonly scull=[0,0];
  weight=0;

  reach(hips:Group,spine:Group,arms:Mesh[],hands:Vector3[],span:number,stroke:number,drive:number) {
    const frame=this.frame.multiplyQuaternions(hips.quaternion,spine.quaternion);
    inverse.copy(frame).invert();
    for(let i=0;i<2;i++){
      const side=i?1:-1, phase=stroke+i*Math.PI;
      const u=sample(phase);
      shoulder.copy(arms[i].position).applyQuaternion(frame).add(hips.position);
      // A stationary swimmer sweeps short opposing arcs below the surface.
      const sweep=Math.sin(phase), push=Math.cos(phase);
      const outward=lerp(.292+.256*sweep,values[0],drive);
      const height=lerp(-.223+.058*push,values[1],drive);
      const forward=lerp(.53-.104*sweep+.082*push,values[2],drive);
      delta.set(side*outward*span,1.14+height*span-shoulder.y,-forward*span)
        .clampLength(.37*span,span).applyQuaternion(inverse);
      hands[i].lerp(delta.add(arms[i].position),this.weight);
      this.pole[i].set(side*lerp(.91,values[3],drive),lerp(-.35,values[4],drive),
        -lerp(-.37,values[5],drive)).applyQuaternion(inverse);
      this.recovery[i]=drive*smoothstep(.43,.61,u)*(1-smoothstep(.77,.98,u));
      this.catch[i]=drive*smoothstep(0,.17,u)*(1-smoothstep(.34,.5,u));
      this.scull[i]=(1-drive)*push;
    }
  }

  orient(i:number,upper:Mesh,lower:Mesh,paw:Paw) {
    // Use the actual solved forearm as the long axis. The thumb edge
    // faces inwards at entry. It rotates with the pull as the wrist dives.
    const side=i?1:-1, recovery=this.recovery[i], pull=this.catch[i];
    wrist.multiplyQuaternions(upper.quaternion,lower.quaternion).premultiply(this.frame);
    back.set(0,1,0).applyQuaternion(wrist);
    edge.set(-side,0,0);
    axis.crossVectors(edge,back).normalize();
    edge.crossVectors(back,axis);
    wrist.setFromRotationMatrix(basis.makeBasis(axis,edge,back));
    wrist.multiply(inverse.setFromAxisAngle(axis.set(1,0,0),-.064-.17*pull-.218*recovery));
    wrist.multiply(inverse.setFromAxisAngle(axis.set(0,0,1),side*(-.88*recovery+.27*this.scull[i])));
    wrist.premultiply(inverse.copy(this.frame).invert());
    paw.place(wrist,this.weight,.048+.108*pull+.255*recovery,.068+.087*pull+.24*recovery,
      .26+.17*pull+.105*recovery,.055+.39*recovery);
  }
}
