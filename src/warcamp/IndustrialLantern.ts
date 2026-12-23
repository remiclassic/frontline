import {Color} from 'three/webgpu';
import {UNIT,type GeoAcc} from '../world/Geo';
import {loft, type V3} from '../render/creatures/Sculpt';
import {Architecture,finish} from './IronwildArchitecture';
import {architectureKit,ironwildPalette} from './IronwildKit';

const glass=new Color(2.034,.897,.189);
const {brass}=ironwildPalette;
const iron=0x343e41;
// An eight-sided folded frame around a square glass core. One stationary
// fixture in the caller's batch, including its post socket and retaining pins.
export function industrialLantern(a:GeoAcc,x:number,h:number,z:number,s=1){
  const {b,disc}=architectureKit(()=>a);
  const base=a.vertexCount;
  function section(y:number,w:number,cut:number){
    const d=w-cut;
    return [[w,d],[d,w],[-d,w],[-w,d],[-w,-d],[-d,-w],[d,-w],[w,-d]]
      .map(([u,v]):V3=>[x+u*s,h+y*s,z+v*s]);
  }
  const cast=(color:number,profile:number[][])=>loft(a,profile.map(([y,w,c])=>section(y,w,c)),
    color,{capStart:true,capEnd:true});
  cast(iron,[[-.052,.174,.039],[.046,.227,.058],[.091,.283,.073],[.162,.283,.073],[.203,.231,.051]]);
  b(x,h+.415*s,z,.35*s,.46*s,.35*s,glass,0,UNIT.box,0,finish.plain);
  for(const t of [-1,1])for(const u of [-1,1]){
    b(x+.185*t*s,h+.406*s,z+.185*u*s,.071*s,.501*s,.071*s,iron,0,UNIT.box,0,finish.iron);
  }
  cast(iron,[[.61,.236,.06],[.665,.31,.07],[.721,.31,.07],[.814,.199,.06],[.838,.16,.051]]);
  if(a instanceof Architecture)a.tierSince(base,0);
  const trim=a.vertexCount;
  cast(brass,[[.708,.313,.071],[.742,.302,.071],[.768,.259,.063]]);
  cast(0x906135,[[.835,.137,.034],[.899,.123,.029],[.944,.056,.021]]);
  for(const t of [-1,1])disc(x+t*.145*s,h+.126*s,z+.284*s,.051*s,.039*s,brass);
  if(a instanceof Architecture)a.tierSince(trim,1);
}
