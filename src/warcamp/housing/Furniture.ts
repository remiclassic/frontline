import * as T from 'three/webgpu';
import { GeoAcc } from '../../world/Geo';
import { drawFurniture } from './FurnitureArt';
import { thumbnail } from './FurnitureIcon';
export { furnitureCategoryIcon } from './FurnitureIcon';
import { DYES, furniture, type Furniture } from './FurnitureCatalog';
export * from './FurnitureCatalog';

export function stampFurniture(a:GeoAcc,id:string,x:number,y:number,z:number,yaw=0,dye=0,on=true){
  drawFurniture(a,furniture(id),(DYES[dye]??DYES[0]).color,on,x,y,z,yaw);
}
export function furnitureMesh(id:string,dye=0,on=true){
  const a=new GeoAcc();
  stampFurniture(a,id,0,0,0,0,dye,on);
  const mesh=new T.Mesh(a.build(),new T.MeshStandardMaterial({vertexColors:true,roughness:.82}));
  mesh.name='Golden Fox · '+id;
  mesh.receiveShadow=true;
  return mesh;
}
export function furnitureIcon(item:Furniture,dye=0){
  return thumbnail(item,(DYES[dye]??DYES[0]).color);
}

