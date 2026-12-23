import {Mesh} from 'three/webgpu';
import {mulberry32} from '../core/math';
import {worldMat} from '../render/Look';
import {GeoAcc} from './Geo';
import type {FrostLot} from './FrostfallAddresses';
import {RoomPaper} from './FrostRoomPrint';
import {roomWeather,type Inside} from './FrostRoomWeather';
import {tableaux} from './FrostRoomLandmarks';

/** Only one deck's close decoration lives in memory per nearby address.
 * All coordinates are relative to that deck's own standing surface. */
export function evacuationRoom(b:FrostLot,floor:number,fine:boolean){
  const seed=53414+71*b.x+39*b.z+719*floor;
  const a=new GeoAcc(),f=new RoomPaper();
  const ctx:Inside={a,f,b,floor,W:b.w/2,D:b.d/2,rnd:mulberry32(seed),variant:Math.abs(seed)%7,fine};
  roomWeather(ctx);
  tableaux(ctx);
  const mesh=new Mesh(a.build(),worldMat);
  mesh.name='Evacuation · '+b.name+' · '+(floor+1);
  mesh.receiveShadow=true;
  mesh.position.y=floor*4;
  const pages=f.mesh();
  if(pages)mesh.add(pages);
  return mesh;
}
