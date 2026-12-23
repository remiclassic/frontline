import { tri, type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';
import { FINISH } from './Finishes';

// A rosette of folded leaves. Alternate the growth angle and height so
// overlapping tiers leave gaps. Two visible sides on each leaf let a single
// opaque batch handle a view up a bank as well as one looking down on it.
export function rosette(a:GeoAcc,x:number,y:number,z:number,size:number,turn:number,
  foliage:readonly number[]=FINISH.fern, broad=false) {
  const base:V3=[x,y,z];
  for(let i=0;i<11;i++) {
    const u=turn+i*2.4,s=Math.sin(u)*size,c=Math.cos(u)*size;
    const h=.37+.047*i,r=.84-.049*i,w=(broad?.215:.105)*(1-i*.036);
    const point=(d:number,b:number,lift:number):V3=>[x+s*d+c*b,y+size*lift,z+c*d-s*b];
    const l=point(.52*r,-w,.78*h),right=point(.52*r,w,.78*h);
    const fold=point(.5*r,0,h),tip=point(r,0,h*(.65+.051*i));
    const pigment=foliage[1+(i%3===0?1:0)];
    for(const [p,q,v,t] of [[base,l,fold,.68],[fold,l,tip,.92],[base,fold,right,.8],[fold,tip,right,1.08]] as const) {
      tri(a,p,q,v,pigment,t);
      tri(a,q,p,v,foliage[0],1.13);
    }
  }
}

/** Tapered flower spikes in small groups. The stem and bells are visible
 * above the leaves, so the bed still reads when grass is disabled. */
export function spires(a:GeoAcc,x:number,y:number,z:number,size:number,pigment:number) {
  for(let i=0;i<5;i++) {
    const c=Math.cos(i*2.4)*size,s=Math.sin(i*2.4)*size,h=size*(.45+i*.093);
    const at=(t:number,w:number):V3=>[x+c*(.14+.13*t)+s*w,y+h*t,z+s*(.14+.13*t)-c*w];
    for(let side=-1;side<=1;side+=2) {
      tri(a,at(0,0),at(.71,.012*side),at(.71,-.012*side),FINISH.fern[0]);
      for(let j=0;j<4;j++) {
        const t=.55+.115*j,w=(.093-.014*j)*side;
        const p=at(t,0),l=at(t+.091,w),r=at(t+.091,-w),top=at(t+.19,0);
        tri(a,p,l,r,pigment,.62+.12*j);
        tri(a,top,r,l,pigment,1+.15*j);
      }
    }
  }
}
