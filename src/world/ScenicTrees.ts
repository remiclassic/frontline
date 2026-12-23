import {stamp} from './BotanicalStamps';
import { treeModel } from './Forest';
import { GeoAcc } from './Geo';
import { hash2 } from '../core/math';

/** Stamp a shared tree into an authored architecture batch. Keep this local
 * to each builder so the CPU template buffers expire with the build. */
export function scenicTrees(kind:'snowpine'|'palm') {
  const cache=new Map<number,ReturnType<typeof treeModel>>();
  return (a:GeoAcc,x:number,y:number,z:number,height:number,angle:number,lod:0|1|2)=>{
    if(!GeoAcc.geometryEnabled)return;
    if(stamp(a,kind,x,y,z,height/(kind==='palm'?6.89:9.4),-angle))return;
    const seed=Math.floor(hash2(x,z,32)*5), key=seed*3+lod;
    let model=cache.get(key);
    if(!model){
      model=treeModel(kind,lod,false,seed);
      cache.set(key,model);
    }
    const {position,normal,color}=model.attributes;
    // Palm height ends at the fruit-bearing joint. Needles reach the pine tip.
    const k=height/(kind==='palm'?(seed%2?7.6:6.46):model.boundingBox!.max.y);
    const c=Math.cos(angle),s=Math.sin(angle);
    for(let i=0;i<position.count;i++){
      const u=position.getX(i),v=position.getZ(i),nx=normal.getX(i),nz=normal.getZ(i);
      a.pos.push(x+k*(u*c-v*s),y+k*position.getY(i),z+k*(u*s+v*c));
      a.nor.push(nx*c-nz*s,normal.getY(i),nx*s+nz*c);
      a.col.push(color.getX(i),color.getY(i),color.getZ(i));
    }
  };
}
