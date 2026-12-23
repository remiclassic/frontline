import { quad,tri,type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';
import type { FrostLot } from './FrostfallAddresses';

const brass=0xaf7951,soot=0x202c38,pewter=0x76828b,stone=0x998578;
const chalk=0xc5b7a5,drift=0xe3eef6,ice=0x96adbf,steel=0x485361;
const both=[-1,1];

/** Bevelled castings folded down the jambs, with a rust streak on the
 * sheltered face. Mesh points are local to the streamed interior. */
function casing(a:GeoAcc,p:(u:number,y:number,d:number)=>V3,trim:number){
  for(const s of both){
    const jamb=(u:number,y:number,z:number)=>p(s*(2.46+u),y,z);
    const face=(u:number,v:number,d:number,f:number,c:number)=>{
      const l=jamb(u,.86,d),r=jamb(v,.86,f),t=jamb(v,3.085,f),k=jamb(u,3.085,d);
      if(s<0)quad(a,r,l,k,t,c);else quad(a,l,r,t,k,c);
    };
    face(-.152,-.056,-.183,.101,soot);
    face(-.056,.052,.101,.131,trim);
    face(.052,.111,.131,.053,pewter);
  }
  quad(a,p(-2.53,2.991,.14),p(2.53,2.991,.14),p(2.53,3.11,.173),p(-2.53,3.11,.173),trim);
  quad(a,p(-2.53,2.991,-.268),p(2.53,2.991,-.268),p(2.53,2.991,.14),p(-2.53,2.991,.14),soot);
  quad(a,p(-2.49,3.103,.178),p(2.49,3.103,.178),p(2.49,3.14,.131),p(-2.49,3.14,.131),chalk);
}

/** The sill has a scalloped snow profile, a darker underside and a
 * handful of projecting flakes built as fins, with no closed boxes. */
function corniceSnow(a:GeoAcc,p:(u:number,y:number,d:number)=>V3,r:()=>number){
  let old=p(-2.52,.926,.292);
  for(let i=0;i<8;i++){
    const u=(i-4)*.63,v=u+.63,h=.918+r()**2*.12;
    const edge=p(v,h,.294+r()*.127);
    quad(a,p(u,.826,.311),p(v,.826,.311),edge,old,ice);
    quad(a,old,edge,p(v,.978,-.087),p(u,.978,-.087),drift);
    if(r()<.42){
      const t=u+r()*.49;
      tri(a,p(t,.88,.325),p(t+.05,.76-r()*.39,.34),p(t+.095,.88,.328),ice);
      tri(a,p(t,.88,.331),p(t+.05,.76-r()*.22,.345),p(t+.032,.88,.344),drift);
    }
    old=edge;
  }
}

/** Project a mostly detached chunk beyond the facing. Its stepped
 * bottom reveals the broken rectangular bond and aggregate beneath. */
function brokenLintel(a:GeoAcc,p:(u:number,y:number,d:number)=>V3,r:()=>number){
  let previous=3.13;
  for(let i=0;i<7;i++){
    const x=-2.42+i*.685,y=3.14+r()**2*.216;
    const z=.19+r()*.091;
    const left=p(x,previous,z),right=p(x+.685,y,z);
    quad(a,left,right,p(x+.685,3.481,z),p(x,3.481,z),i%2?stone:0x92816e);
    quad(a,p(x,previous,.032),p(x+.685,y,.032),right,left,steel);
    if(y>3.241){
      tri(a,p(x,previous,.167),p(x+.292,3.084,.241),p(x+.53,y,.176),soot);
      tri(a,p(x,previous,.17),p(x+.261,3.102,.25),p(x+.481,y,.181),brass);
    }
    previous=y;
  }
}

/** Each apartment gets paired French doors or a stone transom.
 * All openings retain their original walkable area. */
export function streetRelief(a:GeoAcc,b:FrostLot,floor:number,r:()=>number,detail:boolean){
  const y=floor*4,D=b.d/2,W=b.w/2;
  for(const s of both)for(const j of both){
    const p=(u:number,v:number,d:number):V3=>[j*5+s*u,y+v,s*(D+d)];
    const colour=b.kind==='clinic'?chalk:b.kind==='depot'?steel:b.kind==='home'?stone:brass;
    casing(a,p,colour);
    if(!detail&&floor>0)continue;
    corniceSnow(a,p,r);
    if(detail&&r()<.32)brokenLintel(a,p,r);
    // A wedge of warm brick and a hollow cheek under the stone key.
    if(b.kind==='home'||b.kind==='clinic'){
      quad(a,p(-.131,2.92,.195),p(.131,2.92,.195),p(.212,3.425,.268),p(-.212,3.425,.268),chalk);
      quad(a,p(-.131,2.92,.195),p(-.212,3.425,.268),p(-.212,3.425,.091),p(-.131,2.92,.061),steel);
    }
    if(!detail||W<11)continue;
    const u=j*(W+7.45)/2,v=(W-9.74)/2;
    const point=(k:number,h:number,d:number):V3=>[u+s*k,y+h,s*(D+d)];
    if(floor){
      quad(a,point(-v,.741,.1),point(v,.741,.1),point(v,.911,.371),point(-v,.911,.371),stone);
      quad(a,point(-v,.911,.371),point(v,.911,.371),point(v,.941,.063),point(-v,.941,.063),drift);
      quad(a,point(-v,2.939,.087),point(v,2.939,.087),point(v,3.133,.284),point(-v,3.133,.284),soot);
      quad(a,point(-v,3.133,.284),point(v,3.133,.284),point(v,3.195,.136),point(-v,3.195,.136),colour);
    }
  }
}

/** Narrow metal shoes and a cut stone face run below the stair treads.
 * Light catches their top edges, leaving the void under the stair dark. */
export function stairRelief(a:GeoAcc,y:number,trim:number){
  for(const s of both){
    const p=(v:number,h:number,d:number):V3=>[-5+(1.605+d)*s,y+h,v*(-s)];
    const edge=(z:number)=>2+z*s*.5;
    quad(a,p(-4,edge(-4)-.35,0),p(4,edge(4)-.35,0),p(4,edge(4)+.06,0),p(-4,edge(-4)+.06,0),steel);
    quad(a,p(-4,edge(-4)+.06,0),p(4,edge(4)+.06,0),p(4,edge(4)+.091,.051),p(-4,edge(-4)+.091,.051),trim);
    for(let j=-3;j<=3;j++){
      const h=edge(j)+.55;
      for(const d of both){
        const z=j+d*.275;
        for(const k of both){
          const first=p(j,h+.388*k,.021),last=p(j,h+.316*k,.021);
          const tip=p(z,h,.021),end=p(z-d*.052,h,.021);
          if(d*k>0)quad(a,last,end,tip,first,brass);else quad(a,first,tip,end,last,brass);
        }
      }
    }
  }
}
