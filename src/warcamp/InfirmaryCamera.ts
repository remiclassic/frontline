import {Box3,Ray,Vector3} from 'three/webgpu';
import {BUILDING_OFFSET,site} from './Places';

// The tent's original contact boxes stop at the canvas walls. These extra
// volumes affect the chase lens only, including the sweep of the moving hems.
const ward=site('infirmary'),z=ward.z-BUILDING_OFFSET.tent;
const box=(x:number,y:number,d:number,w:number,h:number,l:number)=>
  new Box3(new Vector3(x-w,y-h,d-l),new Vector3(x+w,y+h,d+l));
const guards=[
  box(0,2.49,4,2.96,.36,.39),
  box(0,3.39,-3.88,2.99,1.12,.33),
  box(0,3.59,3.98,2.99,.98,.38),
  box(-3.74,2.05,4.47,.72,1.16,.31),
  box(-1.79,1.04,-1.85,.44,1.06,1.31),
  ...[-1,1].flatMap(s=>[
    box(s*2.65,2.63,0,.4,.36,3.98),
    box(s*2.1,.59,3.98,.64,.69,.54),
    box(s*1.78,1.25,3.53,.76,1.23,.52),
    box(s*1.58,1.96,4.24,.32,.45,.32),
    box(s*2.35,2.58,4.39,.61,.64,.23),
  ]),
];
const ray=new Ray(),hit=new Vector3();
export function infirmaryCamera(origin:Vector3,dir:Vector3,reach:number,terrain:{heightAt(x:number,z:number):number}){
  if(Math.abs(origin.x-ward.x)>10 || Math.abs(origin.z-z)>11)return reach;
  ray.origin.set(origin.x-ward.x,origin.y-terrain.heightAt(ward.x,z),origin.z-z);
  ray.direction.copy(dir);
  for(const volume of guards){
    if(volume.containsPoint(ray.origin))return 0;
    if(ray.intersectBox(volume,hit))reach=Math.min(reach,Math.max(0,ray.origin.distanceTo(hit)-.23));
  }
  return reach;
}
