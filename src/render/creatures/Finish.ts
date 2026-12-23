import * as THREE from 'three/webgpu';
import type { GeoAcc } from '../../world/Geo';

/** Bake the paint swatches to one roughness and an occlusion term per vertex.
 * Negative roughness denotes hammered metal. A zero pair is reserved for other
 * actors sharing the same batch. Dyes leave both channels intact. */
const samples = new Map<number,number>();
const key = (r:number,g:number,b:number) =>
  (Math.round(r*1023)<<20) | (Math.round(g*1023)<<10) | Math.round(b*1023);
function swatch(rough:number, ...colors:number[]) {
  for (const hex of colors) {
    const {r,g,b}=new THREE.Color(hex);
    samples.set(key(r,g,b),rough);
  }
}
swatch(-.406, 0xd9a531,0xa87a22,0xb8892d,0xefa845,0xffda83,0xf4b44c,0xb07536,
  0xffcb66,0x986126,0xffe18e,0xb87120,0xc89036,0x915326);
swatch(-.546, 0x49414a,0x31333b,0x3a4038,0x262a25,0x5f6366,0x67635a);
swatch(.329,0x446675,0x2c5887,0x75afca);
// Gilt, polished silver and the three cut stones used by the royal outfits.
swatch(-.406,0xffc24e,0xffeb9b,0xb55b1c,0xe4ad57,0xffe8a3,0x925028,0xcbd9fa,0x6673a7,0xf6f4ff);
swatch(.329,0xf33732,0x42ffd0,0xc378ff);
swatch(.614,0x512e22,0x36211c,0x96603a,0x6b4226,0x8a5a36,0x46291a,0x523020,0x40231b);
swatch(.757,0x7d5634,0xa97a4a);
swatch(.91,0x8f7f57,0x5e5338,0xb7a47a,0xe4c092,0xffe8c2);

export function finish(a:GeoAcc,part:string) {
  const options=new Float32Array(2*a.vertexCount);
  const body=part.startsWith('fox:torso:'), shin=part.startsWith('fox:shin:');
  const glove=part.startsWith('fox:farm:')||part.startsWith('fp:');
  const fur=/^(fox:)?(head|tail|ear|lid)/.test(part);
  const base=shin||glove?.624:fur?.858:.936;
  // Contact shading follows the local landmarks and stays fixed during IK.
  for(let i=0;i<a.vertexCount;i++){
    const j=i*3, x=Math.abs(a.pos[j]), y=a.pos[j+1], z=a.pos[j+2];
    const finish=samples.get(key(a.col[j],a.col[j+1],a.col[j+2])) ?? base;
    let ao=1;
    if(body && finish>0){
      const belt=Math.max(0,1-Math.abs(y-.073)*7);
      const collar=Math.max(0,1-Math.abs(y-.455)*5);
      ao-=.27*belt+.27*collar*Math.max(0,1-x*3.3)+.09*Math.max(0,a.nor[j+2]);
    } else if (glove) ao-=.19*Math.max(0,1-Math.abs(y+.207)*13);
    else if (part.startsWith('fox:thigh:')) ao-=.25*Math.max(0,1-Math.abs(y)*6);
    else if (part.startsWith('fox:cape')) ao-=.25*Math.max(0,-a.nor[j+2]);
    options[2*i]=finish;
    options[2*i+1]=ao;
  }
  return new THREE.BufferAttribute(options,2);
}
