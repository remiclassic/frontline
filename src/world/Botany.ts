import { TAU, hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';

export const polar = (a:number, r:number, y:number, x=0, z=0):V3 =>
  [x+r*Math.cos(a), y, z+r*Math.sin(a)];

/** A tapering length of timber. Orient each section across the axis so even
 * horizontal roots and twigs have a round cross-section. Ends meet inside forks. */
export function limb(g:GeoAcc, p:V3, q:V3, width:number, end:number, color:number, n=4, cap?:number) {
  const dx=q[0]-p[0], dy=q[1]-p[1], dz=q[2]-p[2];
  const s=Math.hypot(dx,dz), len=Math.hypot(dx,dy,dz);
  if (len < 1e-5) return;
  const ux=s ? dz/s : 1, uz=s ? -dx/s : 0;
  const vx=dy*uz/len, vy=s/len, vz=-dy*ux/len;
  // Bury adjoining ends at the forks. A sharp change in the branch axis
  // otherwise opens a sliver of sky through the outside of the bend.
  const join=cap===undefined ? Math.min(0.12,0.54*end/len) : 0;
  const point=(v:V3,r:number,i:number):V3=>{
    const a=TAU*i/n, u=Math.cos(a)*r, w=Math.sin(a)*r;
    const inset=v===p?-join:join;
    return [v[0]+ux*u+vx*w+inset*dx,v[1]+vy*w+inset*dy,v[2]+uz*u+vz*w+inset*dz];
  };
  for(let i=0;i<n;i++) {
    const a=point(p,width,i), b=point(p,width,i+1);
    const c=point(q,end,i+1), d=point(q,end,i);
    const tone=0.77+hash2(i,n,54)*0.31;
    tri(g,a,b,c,color,tone);
    tri(g,a,c,d,color,tone*1.09);
    if(cap!==undefined) tri(g,q,d,c,cap);
    if(n>=7 && len>1.5 && width>0.15) {
      // Broken strips of raised bark follow the taper of the trunk. Keep
      // them on the near model only to avoid fine edges at a distance.
      const pointOnFace=(t:number,u:number):V3=>{
        const component=(k:number)=>{
          const lo=a[k]*(1-u)+b[k]*u, hi=d[k]*(1-u)+c[k]*u;
          const face=lo*(1-t)+hi*t, centre=p[k]*(1-t)+q[k]*t;
          return face+(face-centre)*0.031;
        };
        return [component(0),component(1),component(2)];
      };
      const t=0.23+hash2(i,n,5)*0.31, k=0.24+hash2(i,n,7)*0.43;
      const lo=pointOnFace(0.02,k-0.12), mid=pointOnFace(t,k+0.049), hi=pointOnFace(t+0.31,k-0.11);
      tri(g,lo,mid,hi,color,tone*0.71);
      tri(g,lo,pointOnFace(t-0.07,k+0.15),mid,color,tone*1.32);
    }
  }
}

export function roots(g:GeoAcc, wood:number, radius:number, seed:number, height=1) {
  for(let i=0; i<6; i++) {
    const ang=seed+i*2.4, length=radius*(2.3+hash2(i,seed,11)*2.4);
    const foot=polar(ang,length,0.04);
    const knee=polar(ang+0.23,length*0.57,0.31);
    const left=polar(ang-0.35,length*0.42,0.03), right=polar(ang+0.53,length*0.42,0.04);
    const shoulder=polar(ang,radius*0.8,height*(0.6+hash2(i,seed,2)*0.58));
    tri(g,shoulder,knee,left,wood,1.12);
    tri(g,shoulder,right,knee,wood,0.8);
    tri(g,left,knee,foot,wood,0.82);
    tri(g,foot,knee,right,wood,0.65);
    tri(g,shoulder,left,[0,-0.08,0],wood,0.69);
    tri(g,right,shoulder,[0,-0.08,0],wood,0.62);
  }
}
