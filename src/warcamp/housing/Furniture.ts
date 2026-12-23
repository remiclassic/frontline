import * as T from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';
import { drawFurniture } from './FurnitureArt';
import { thumbnail } from './FurnitureIcon';
import type { RackDisplay } from './WeaponRack';
export { furnitureCategoryIcon } from './FurnitureIcon';
import { DYES, FURNITURE, furniture, type Furniture } from './FurnitureCatalog';
export * from './FurnitureCatalog';

export function stampFurniture(a:GeoAcc,id:string,x:number,y:number,z:number,yaw=0,dye=0,on=true,rack?:RackDisplay){
  drawFurniture(a,furniture(id),(DYES[dye]??DYES[0]).color,on,x,y,z,yaw,rack);
}
export function furnitureMesh(id:string,dye=0,on=true,rack?:RackDisplay){
  const a=new GeoAcc();
  stampFurniture(a,id,0,0,0,0,dye,on,rack);
  const mesh=new T.Mesh(a.build(),new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));
  mesh.name='Golden Fox · '+id;
  mesh.receiveShadow=true;
  return mesh;
}
export function furnitureIcon(item:Furniture,dye=0){
  return thumbnail(item,(DYES[dye]??DYES[0]).color);
}

let warming=false;
/** Give the browser a chance to paint a few thumbnails while the player
 * approaches the inn. Opening the menu never depends on this finishing. */
export function warmFurniture(){
  if(warming||typeof requestIdleCallback!=='function')return;
  warming=true;
  let next=0;
  function paint(deadline:IdleDeadline){
    const start=performance.now();
    while(next<FURNITURE.length&&deadline.timeRemaining()>2&&performance.now()-start<4){
      furnitureIcon(FURNITURE[next++]);
    }
    if(next<FURNITURE.length)requestIdleCallback(paint);
  }
  requestIdleCallback(paint);
}
