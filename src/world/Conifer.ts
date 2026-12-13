import { TAU, hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';
import { limb, polar, roots } from './Botany';

export type Evergreen = 'pine'|'fir'|'snowpine'|'cedar';
type Profile = { height:number; radius:number; start:number; drop:number; needles:number[] };
const species: Record<Evergreen,Profile> = {
  pine:     { height:8.9, radius:2.19, start:0.24, drop:0.38, needles:[0x314637,0x415c38,0x5b7336,0x889241] },
  fir:      { height:10.7,radius:1.93, start:0.16, drop:0.41, needles:[0x243e39,0x315441,0x416a47,0x718641] },
  snowpine: { height:9.4, radius:2.01, start:0.18, drop:0.49, needles:[0x203747,0x224243,0x346058,0x638981] },
  cedar:    { height:8.4, radius:2.59, start:0.29, drop:0.22, needles:[0x293f37,0x345542,0x4d7050,0x778b4a] },
};

/** Each arm fans out like folded paper, then parts into a pair of dropping
 * tips. A narrow bent leader between the boughs keeps the sky peeking through.
 * The same seed gives the trunk, branch angles and width at every distance. */
function boughs(g:GeoAcc, name:Evergreen, lod:number, seed:number, h:number, rad:number, origin:number, start:number) {
  const {needles:c,drop}=species[name], snow=name==='snowpine', cedar=name==='cedar';
  const dir=hash2(37,seed)*TAU;
  const leader=polar(dir,h*(cedar?0.055:0.023),origin+h);
  const axis=(t:number,y:number):V3=>[leader[0]*t,y,leader[2]*t];
  const base=origin+h*start, span=h*(1-start);
  const n=lod===0?9:lod===1?7:5;
  const core=(i:number):V3=>{
    i%=n;
    const r=rad*(lod===2?0.78:0.68)*(0.83+0.29*hash2(i,seed,19));
    return polar(i*TAU/n+dir,r,base+span*(0.12*hash2(i,seed,34)-0.06));
  };
  for(let i=0;i<n;i++) {
    const p=core(i), q=core(i+1);
    tri(g,leader,q,p,snow && lod===2 ? 0xadc3d5 : c[1]);
    tri(g,[0,base-0.066*span,0],p,q,c[1],1.17);
  }
  const count=lod===2?9:lod===1?19:cedar?22:27;
  for(let i=0;i<count;i++) {
    const t=i/(count-1), a=dir+i*2.4+hash2(i,seed,7)*0.35;
    const y=base+span*(t*0.8-0.03+0.065*hash2(i,seed,183));
    const r=rad*(1.08-t*(cedar?0.58:0.73))*(0.84+0.28*hash2(i,seed,5));
    const angle=cedar?0.93:0.78;
    const apex=axis(t, Math.min(origin+h,y+span*(cedar?0.25:0.36)-0.12*t*span));
    const point=(da:number,d:number,lift:number)=>polar(a+da,r*d,y+lift*r,leader[0]*t,leader[2]*t);
    const tip=point(0,1,-drop);
    const left=point(-angle,0.74,0.16), right=point(angle,0.71,0.1);
    const tint=0.76+0.26*hash2(i,seed,83)+t*0.24;
    if (lod===2) {
      tri(g,apex,right,tip,snow?0xd6e4ea:c[2],tint*1.12);
      tri(g,apex,tip,left,snow?0xacc4d8:c[1],tint*1.12);
      continue;
    }
    const elbow=point(0.03,0.57,0.38), fork=point(-0.43,0.91,-drop*0.73);
    const notch=point(-0.29,0.7,-drop*0.34);
    tri(g,apex,right,elbow,snow?0xf3f6fb:c[2],tint);
    tri(g,apex,elbow,left,snow?0xb4cbe1:c[1],tint);
    tri(g,elbow,right,tip,snow?0xdae8ee:c[2],tint*1.11);
    const under=axis(t,y-drop*r*0.39);
    // Close each bough back to the leader. Avoid disconnected black triangles
    // when looking up through the canopy or down into a distant forest.
    tri(g,under,right,apex,c[1],1.11);
    tri(g,under,apex,left,c[1],1.06);
    tri(g,under,tip,right,c[1]);
    if(lod===1) {
      tri(g,elbow,tip,left,snow?0xadcadb:c[2],tint);
      tri(g,under,left,tip,c[1],1.22);
      continue;
    }
    tri(g,elbow,tip,notch,snow?0x91aeca:c[1],tint);
    tri(g,elbow,notch,fork,snow?0xe9f0f2:c[2],tint);
    tri(g,elbow,fork,left,snow?0xccdeeb:c[2],tint*0.88);
    tri(g,under,left,fork,c[1],1.16);
    tri(g,under,fork,notch,c[1]);
    tri(g,under,notch,tip,c[1],1.11);
    if (snow) {
      // Dark trailing needles just below the lip of the snow pack.
      const fringe=point(0.14,1.03,-drop-0.16);
      tri(g,fringe,tip,right,c[1]);
      tri(g,fringe,right,tip,c[2]);
    }
    if (i<6) limb(g,axis(0, y),point(0,0.6,-drop*0.83),h*0.009,h*0.004,0x674537,3);
  }
}

export function evergreen(g:GeoAcc, name:Evergreen, lod:number, seed=0) {
  const {height,radius,start}=species[name];
  const h=height*(seed%2 ? 1.08 : 0.97);
  const r=radius*(seed%2 ? 0.92 : 1.04);
  const wood=name==='cedar'?0x614437:0x704834;
  if(!lod) roots(g,wood,0.24,seed);
  limb(g,[0,-0.26,0],[0,h*(start+0.24),0],0.261,0.121,wood,[7,4,3][lod]);
  boughs(g,name,lod,seed,h,r,0,start);
}

/** The destructible trees use a unit crown pivoted about the section origin. */
export function crown(g:GeoAcc, snowy:boolean, lod=0, height=1, radius=0.5, origin=0) {
  boughs(g,snowy?'snowpine':'pine',lod,7,height,radius,origin-height*0.5,0.22);
}
