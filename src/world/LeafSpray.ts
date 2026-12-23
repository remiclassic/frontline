import { hash2 } from '../core/math';
import { tri, type V3 } from '../render/creatures/Sculpt';
import { polar } from './Botany';
import type { GeoAcc } from './Geo';

/** Three cupped leaflets sharing one petiole at an exposed crown vertex. */
export function leafSpray(g:GeoAcc, anchor:V3, yaw:number, scale:number, sun:number, shade:number, seed:number) {
  const [x,y,z]=anchor;
  for(let j=-1;j<=1;j++) {
    const angle=yaw+j*.83;
    const length=scale*(.64+.46*hash2(seed,j,71));
    const rise=length*(.51*hash2(seed,j,97)-.52);
    const tip=polar(angle,length,y+rise,x,z);
    const rib=polar(angle,length*.47,y+.19*length+.45*rise,x,z);
    const left=polar(angle-1.57,length*.24,rib[1]-.11*length,rib[0],rib[2]);
    const right=polar(angle+1.57,length*.21,rib[1]-.15*length,rib[0],rib[2]);
    tri(g,anchor,right,tip,sun,.94);
    tri(g,anchor,tip,left,sun,1.16);
    tri(g,anchor,tip,right,shade);
    tri(g,anchor,left,tip,shade,1.17);
  }
}
