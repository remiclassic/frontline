import { distToSegment, smoothstep } from '../core/math';
import type { MapDef } from './MapDef';

export const trenchFields = ['ravenspike','briarwood','greywatch','mourning'];
/** A map can use surveyed trenches without joining the trench-only rotation. */
export const surveyedTrenches = (id:string) => id==='titans-reach' || trenchFields.includes(id);

/** Spatial index for the many switchbacks. Only distances within 8 metres affect the ground. */
export class TrenchSurvey {
  private cells=new Map<number,number[]>();
  readonly pits:{x:number;z:number;r:number}[];
  constructor(public readonly map: MapDef) {
    this.pits=map.id==='ravenspike' ? map.paint?.filter(p=>p.key==='wet')??[] : [];
    for(const line of map.trenches) for(let k=1;k<line.length;k++){
      const [ax,az]=line[k-1], [bx,bz]=line[k];
      for(let i=Math.floor((Math.min(ax,bx)-8)/16);i<=Math.floor((Math.max(ax,bx)+8)/16);i++)
        for(let j=Math.floor((Math.min(az,bz)-8)/16);j<=Math.floor((Math.max(az,bz)+8)/16);j++){
          const key=i*1024+j;
          let bucket=this.cells.get(key);
          if(!bucket)this.cells.set(key,bucket=[]);
          bucket.push(ax,az,bx,bz);
        }
    }
  }
  distance(x:number,z:number){
    const bucket=this.cells.get(Math.floor(x/16)*1024+Math.floor(z/16));
    let best=8;
    if(bucket) for(let i=0;i<bucket.length;i+=4)
      best=Math.min(best,distToSegment(x,z,bucket[i],bucket[i+1],bucket[i+2],bucket[i+3]));
    return best;
  }
  ground(x:number,z:number,height:number) {
    const d=this.distance(x,z);
    const cut=1.7*smoothstep(4.1,1.9,d);
    // The lip fades at a passage so it cannot form a step across the boards.
    let change=-cut;
    for(const p of this.pits) {
      const dx=x-p.x,dz=z-p.z;
      if(Math.abs(dx)>p.r*1.2||Math.abs(dz)>p.r*1.2)continue;
      const t=Math.sqrt(dx*dx+dz*dz)/p.r;
      const rim=.52*smoothstep(.55,.89,t)*smoothstep(1.18,.92,t)*smoothstep(2,5,d);
      const bowl=Math.min(2.15,p.r*.26)*smoothstep(.87,.17,t);
      change=Math.min(change,-bowl)+rim;
    }
    return height+change;
  }
  footing(x:number,z:number) {
    if(this.distance(x,z)<.86)return 1.065;
    for (const p of this.pits) if((p.x-x)**2+(p.z-z)**2<p.r*p.r*.67)return .89;
    return 1;
  }
}
