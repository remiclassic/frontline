import * as T from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import { standard } from '../world/CampDetails';
import { markStreet } from '../render/StreetDetail';
import { type V3, tri, quad, shade } from '../render/creatures/Sculpt';
import { Architecture } from './IronwildArchitecture';
import { architectureKit, ironwildPalette } from './IronwildKit';

const {oak,red,gold,brass,heart}=ironwildPalette;
const pi=Math.PI;
type Kit=ReturnType<typeof architectureKit>;

// Cut the actual camp insignia along the ridges of the fabric. The border,
// field and embroidery all follow the same piecewise linear surface.
export function pennon(a:GeoAcc,{b}:Kit,x:number,y:number,z:number,size:number){
  const flat=new GeoAcc();
  standard(flat,0,0,0,0,1,red);
  b(x,y,z,.09,1.26*size,.09,heart,pi/2,UNIT.cyl,0);
  for(const s of [-1,1])for(const t of [.22,.49,.61])
    b(x+s*t*size,y,z,.088,.147,.151,gold);
  const start=a.vertexCount, color=new T.Color();
  function clip(poly:V3[],edge:number,side:number){
    const result:V3[]=[];
    poly.forEach((p,i)=>{
      const q=poly[(i+1)%poly.length];
      const inside=(v:V3)=>side*(v[0]-edge)>=0;
      if(inside(p))result.push(p);
      if(inside(p)!==inside(q)){
        const k=(edge-p[0])/(q[0]-p[0]);
        result.push([edge,p[1]+k*(q[1]-p[1]),p[2]+k*(q[2]-p[2])]);
      }
    });
    return result;
  }
  for(let j=UNIT.box.getAttribute('position').count*3;j<flat.pos.length;j+=9){
    const points=[j,j+3,j+6].map(i=>flat.pos.slice(i,i+3) as V3);
    const tone=color.fromArray(flat.col,j).getHex();
    for(let i=-5;i<5;i++){
      const poly=clip(clip(points,i*.107,1),(i+1)*.107,-1).map(([u,v,w]):V3=>
        [x+size*u,y+size*v,z+size*(w*1.45+.043*Math.sin(16*u)+.018*Math.cos(29*u))]);
      for(let t=2;t<poly.length;t++)tri(a,poly[0],poly[t-1],poly[t],tone,.93+.19*Math.sin(i*1.61));
    }
  }
  markStreet(a,start,'cloth',y,.062/size);
  if(a instanceof Architecture)a.banner(start,x,y,size);
}

export function canopy(a:GeoAcc,{b,disc,rod}:Kit,stripes=11,dye=0xb22038){
  const span=5.368/stripes;
  for(const s of [-1,1]){
    const x=s*2.61;
    b(x,3.07,.06,.156,.18,2.07,oak);
    b(x,2.76,-.04,.139,.156,1.96,heart,0,UNIT.box,-.353);
    b(x,3.05,1.04,.274,.295,.28,brass);
    disc(x,3.06,1.191,.108,.087,gold);
    rod(x,3.04,x+s*.33,3.43,-.66,.138,oak);
  }
  b(0,3.04,.91,5.43,.143,.139,heart);
  const start=a.vertexCount;
  for(let i=0;i<stripes;i++){
    const c=i%2?0xffdfab:dye;
    const p=(u:number,v:number,offset=0):V3=>{
      const ripple=Math.sin(pi*u),k=Math.min(v,1),drop=Math.max(0,v-1);
      return [(i+u-stripes*.5)*span,3.63-.55*k-.121*Math.sin(pi*k)-.037*ripple*k-drop*(.232+.129*ripple),
        -.56+1.61*k+.052*ripple*k+.034*Math.sin(drop*pi)+offset];
    };
    for(let j=0;j<6;j++){
      const l=j/6,r=(j+1)/6;
      for(const [v,w] of [[0,.23],[.23,.58],[.58,.89],[.89,1],[1,1.12],[1.12,1.88],[1.88,2]]){
        quad(a,p(l,v),p(l,w),p(r,w),p(r,v),shade(w===2?gold:c,
          (.91+.135*Math.sin(j*.95))*(v>=1?.81:v<.2?.72:1)));
      }
      quad(a,p(l,1.797,.005),p(l,1.823,.005),p(r-.048,1.823,.005),p(r-.048,1.797,.005),gold);
    }
  }
  markStreet(a,start,'cloth',3.63,.071);
  if(a instanceof Architecture)a.banner(start,0,3.63,5);
}
