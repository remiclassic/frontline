import { Group, LOD, Mesh, type Camera } from 'three/webgpu';
import { GeoAcc } from './Geo';
import { worldMat } from '../render/Look';
import type { FrostWorks } from './FrostfallWorks';

export type RailZone='south'|'exchange'|'north'|'garage';
export const railZone=(z:number):RailZone=>z< -119?'north':z< -52?'exchange':'south';

/** The deck at y=8 is opaque. Keep the underground furnishings out of
 * street and roof draws, except for sightlines into a ramp mouth. Only
 * the render group changes. Walls, stairs and floors stay in the world. */
export class RailLayer extends LOD {
  readonly content=new Group();
  constructor(readonly zone:RailZone){
    super();
    this.name='Frostfall · subsurface '+zone;
    this.add(this.content);
  }
  override update(camera:Camera){
    if(camera.type==='OrthographicCamera')return;
    const {x,y,z}=camera.position;
    if(this.zone==='garage'){
      this.content.visible=x> -291&&x< -239&&z>2&&z<118&&
        (y<8.4||Math.abs(x+265)<16&&z>58&&y<29);
      return;
    }
    const near=x> -41&&x<23&&z> -257&&z<110;
    const ramp=Math.abs(x)<16&&y<29&&(z< -205||z> -136&&z< -49||z>49);
    const inRange=this.zone==='south'?z> -135:this.zone==='north'?z< -42:z> -212&&z<57;
    this.content.visible=near&&inRange&&(y<8.42||ramp);
  }
}

export function railLayer(city:FrostWorks,zone:RailZone){
  const layer=new RailLayer(zone);
  city.world.scenery.add(layer);
  return layer.content;
}

/** Reuse the world material and batch each service area once. This also
 * avoids duplicating long utility runs in street-level shadow geometry. */
export function railBatches(city:FrostWorks){
  const sections=new Map<RailZone,GeoAcc>();
  const acc=(_:number,z:number)=>{
    const zone=railZone(z);
    let g=sections.get(zone);
    if(!g)sections.set(zone,g=new GeoAcc());
    return g;
  };
  const finish=()=>{
    for(const [zone,g] of sections){
      const mesh=new Mesh(g.build(),worldMat);
      mesh.name='Rail fittings · '+zone;
      railLayer(city,zone).add(mesh);
    }
  };
  return {under:{...city,acc},finish};
}
