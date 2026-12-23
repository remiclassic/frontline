import * as T from 'three/webgpu';
import { cameraPosition, dot, length, max, mix, normalLocal, normalize, positionWorld,
  smoothstep, varying, vec3, vertexColor } from 'three/tsl';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ancientLands } from '../world/AncientLands';
import { GeoAcc } from '../world/Geo';
import type { MapDef } from '../world/MapDef';
import type { FloatingIsles } from './FloatingIsles';
import { LOOK } from './Look';

/** Sag the moorings between the actual shelves and their satellites.
 * Both ends are buried far enough to accommodate the islands' slow bob. */
function moorings(isles:FloatingIsles) {
  const a=new GeoAcc(), link=new T.TorusGeometry(1,.265,3,6).toNonIndexed();
  const xAxis=new T.Vector3(1,0,0), here=new T.Vector3(), along=new T.Vector3();
  const matrix=new T.Matrix4(), rotation=new T.Quaternion(), scale=new T.Vector3();
  for(const i of [1,3,5]){
    const p=isles.centers[i], q=isles.satellites[i];
    const dx=q.x-p.x, dz=q.z-p.z, dy=q.y-p.y+p.depth*.21-q.depth*.19;
    const span=Math.hypot(dx,dy,dz);
    const count=Math.ceil(span/8.8);
    for(let j=0;j<count;j++){
      const t=(j+.5)/count;
      here.set(p.x+t*dx,p.y-p.depth*.21+t*dy-span*.87*t*(1-t),p.z+t*dz);
      along.set(dx,dy-span*.87*(1-2*t),dz);
      const r=along.length()/count*.69;
      rotation.setFromUnitVectors(xAxis,along.normalize());
      matrix.compose(here,rotation,scale.set(r,r*.72,r*.72)).multiply(
        new T.Matrix4().makeRotationX(j%2?1.86:.29));
      a.add(link,matrix,j%6===0?0xd69956:0x544458);
    }
  }
  link.dispose();
  return a.build();
}

/** The rooted skyline shares the floating islands' horizontal parallax.
 * Keep the upper silhouette distinct while the foot disappears in haze. */
export class AncientHorizon {
  readonly mesh=new T.Mesh(new T.BufferGeometry(),new T.MeshBasicNodeMaterial({fog:false}));
  private solidCount=0;

  constructor(){
    const eye=positionWorld.sub(cameraPosition), ray=normalize(eye);
    const base=vertexColor().rgb;
    const day=LOOK.night.mul(-.87).add(1);
    const incidence=dot(normalLocal,LOOK.sunDir).max(0).mul(LOOK.sunVis);
    const light=vec3(.32,.45,.67).mul(normalLocal.y.mul(.32).add(.88))
      .add(LOOK.sunCol.mul(incidence).mul(1.33)).mul(day);
    const lum=smoothstep(1.18,1.6,max(max(base.r,base.g),base.b));
    const stone=mix(base.mul(light),base.mul(LOOK.bloomWave.w.add(.93)),lum);
    const low=smoothstep(.008,.235,ray.y).oneMinus();
    const foot=smoothstep(-12,45,positionWorld.y).oneMinus();
    const dist=smoothstep(255,890,length(eye));
    const haze=dist.mul(.4).add(.1).add(low.mul(.24)).add(foot.mul(.38)).min(.96);
    const sun=dot(ray,LOOK.sunDir).max(0).pow(9).mul(LOOK.sunVis).mul(day);
    const air=mix(LOOK.mid,LOOK.fogCol,low).add(LOOK.sunCol.mul(sun).mul(.62));
    this.mesh.material.colorNode=varying(mix(stone,air,mix(haze,.94,LOOK.fogHeight.oneMinus()))
      .add(LOOK.lightning.mul(.46)));
    this.mesh.name='Ancient skyline and moorings';
    this.mesh.frustumCulled=this.mesh.visible=false;
    this.mesh.renderOrder=6;
  }

  setMap(scene:T.Scene,map:MapDef,isles:FloatingIsles){
    const land=ancientLands(map), ties=moorings(isles);
    this.solidCount=land.attributes.position.count;
    this.mesh.geometry.dispose();
    this.mesh.geometry=mergeGeometries([land,ties])!;
    land.dispose();
    ties.dispose();
    if(!this.mesh.parent)scene.add(this.mesh);
    this.mesh.visible=!['cairns','oathstone','reedlight','hollow','frostfall','lanternfleet','sounding','whirlpool','farlantern','amber','understep','exchange','ebbgate','ledger','meridian','silt','glacier','longnight','cinder'].includes(map.id);
  }

  update(offset:T.Vector3,detail:boolean){
    this.mesh.position.copy(offset);
    this.mesh.geometry.setDrawRange(0,detail?Infinity:this.solidCount);
  }
}
