import * as T from 'three/webgpu';
import { hash2 } from '../core/math';
import {loft,ring} from '../render/creatures/Sculpt';
import type {GeoAcc} from '../world/Geo';

export const heroic = {
  massMultiplier:1.57, bevelWidth:.192, crossSectionVariation:.083,
  taperAmount:.105, cornerChipSize:.154, structuralDepth:1.44, bow:.057
} as const;

type Point=[number,number,number];
const cache=new Map<string,T.BufferGeometry>();
// Axis permutations preserve winding. Split hard faces for GeoAcc, which
// indexes the finished district after baking colors, normals and UV seams.
export function hewn(axis:number,seed:number,forged=false,compact=false){
  const id=forged?0:seed&7,key=axis+':'+id+':'+forged+':'+compact;
  const old=cache.get(key);
  if(old)return old;
  const rand=(i:number)=>hash2(id,i,761);
  const data:number[]=[],p=heroic;
  const stations=compact?[-.5,.5]:forged?[-.5,-.31,.31,.5]:[-.5,-.425,-.206+rand(1)*.355,.338+rand(9)*.078,.5];
  const rings=stations.map((u,j)=>{
    const end=Math.abs(u)===.5;
    const radius=.5-(compact?0:forged?(end?.066:0):(end?p.taperAmount*.47:rand(j)*.027));
    const bow=forged?0:p.bow*(1-4*u*u)*(id%2?1:-1);
    const loop:Point[]=[];
    for(let i=0;i<4;i++){
      const sign=i<2?1:-1,side=(i===1||i===2)?1:-1;
      const shoulder=!forged&&j===1?.042:0;
      const a=radius+shoulder-(forged?0:rand(8*i+j)*p.crossSectionVariation*.52);
      const b=radius-(forged?0:j===2?.052:.012)-(forged?0:rand(40+8*i+j)*p.crossSectionVariation*.5);
      const chip=!forged&&j===1&&i===id%4?p.cornerChipSize:0;
      const bevel=forged?.128:p.bevelWidth*(.68+.4*rand(i+22))+chip;
      const point=(v:number,w:number):Point=>{
        const y=bow+sign*v,z=side*w;
        return axis===0?[u,y,z]:axis===1?[z,u,y]:[y,z,u];
      };
      const pair=[point(a,b-bevel),point(a-bevel*.89,b)];
      loop.push(...(i%2?pair:pair.reverse()));
    }
    return loop;
  });
  for(let j=1;j<rings.length;j++){
    const a=rings[j-1],b=rings[j];
    for(let i=0;i<8;i++){
      const n=(i+1)%8;
      data.push(...a[i],...a[n],...b[i],...b[i],...a[n],...b[n]);
    }
  }
  const start=rings[0],end=rings[rings.length-1];
  for(let i=1;i<7;i++)data.push(...start[0],...start[i+1],...start[i],...end[0],...end[i],...end[i+1]);
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(data,3));
  g.computeVertexNormals();
  cache.set(key,g);
  return g;
}

// Lathed silhouettes use a small number of authored radius stations.
// The winding is handled by loft, including X-axis horns and Z-axis hubs.
export function turned(a:GeoAcc,axis:'x'|'y'|'z',x:number,y:number,z:number,
  sections:number[][],sides:number,color:number,rotation=0){
  loft(a,sections.map(([offset,w,h=w])=>ring(axis,
    [x+(axis==='x'?offset:0),y+(axis==='y'?offset:0),z+(axis==='z'?offset:0)],
    w,h,sides,{rot:rotation})),color,{capStart:true,capEnd:true});
}

// Convex plans, ordered clockwise when seen from above. Preserve a level
// tread while letting the quarry face move independently of the crown.
const plans=[
 [[-.49,-.21],[-.27,-.49],[.32,-.46],[.49,-.27],[.5,.21],[.22,.5],[-.33,.46],[-.5,.28]],
 [[-.5,-.35],[-.16,-.5],[.24,-.49],[.5,-.14],[.44,.36],[.33,.47],[-.22,.5],[-.46,.18]],
 [[-.5,-.18],[-.4,-.49],[.34,-.45],[.49,-.4],[.5,.34],[.42,.48],[-.13,.5],[-.42,.38]]
];
export function quarryPlan(seed:number){
  return plans[Math.abs(seed)%plans.length].map(([x,z])=>[x,z]);
}
