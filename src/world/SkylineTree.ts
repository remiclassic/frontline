import { hash2, TAU } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import type { GeoAcc } from './Geo';

/** Tiny trees embedded in a landscape batch. The skirt is buried in the
 * hillside or the tier beneath it. Only the upper surfaces are needed. */
export function skylineTree(g:GeoAcc,x:number,y:number,z:number,h:number,r:number,yaw:number,base:number,top:number,tiers=2) {
  const n=tiers===1?4:7; // Single-tier relief must fit the 3,200 triangle sector budget.
  for(let j=0;j<tiers;j++) {
    const t=j/tiers, radius=r*(1-.61*t);
    const tip:V3=[x+.31*r*Math.sin(yaw),y+h*(t+1/tiers),z+.27*r*Math.cos(yaw)];
    const rim=(k:number):V3=>{
      const i=k%n, theta=yaw+i*TAU/n+j*2.4;
      const u=hash2(i,j,yaw*871);
      const d=radius*(.79+.32*u);
      return [x+d*Math.cos(theta),y+h*(t*.62-.09)+radius*(.6-u)*.36,z+d*Math.sin(theta)];
    };
    let prev=rim(0);
    for(let i=1;i<=n;i++) {
      const next=rim(i);
      tri(g,prev,tip,next,j?top:base,.83+i%3*.12);
      prev=next;
    }
  }
}

