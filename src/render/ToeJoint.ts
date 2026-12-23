import { BufferAttribute, BufferGeometry, Mesh } from 'three/webgpu';
import { sharedMat } from '../world/Geo';

/** Articulated boots keep the original paint, armour, claws and material
 * attributes. Clip each triangle at the ball of the foot, once per pattern.
 * The hinge is on the outsole so the leather compresses as the heel rises.
 * Both halves are ordinary shared rigid parts for ActorBatch. */
type Pattern = { heel:BufferGeometry; toe:BufferGeometry; hinge:number };
const patterns = new WeakMap<BufferGeometry,Pattern>();

function split(source:BufferGeometry) {
  const cached=patterns.get(source);
  if(cached)return cached;
  if(!source.boundingBox)source.computeBoundingBox();
  const hinge=Math.max(-.134,source.boundingBox!.min.z*.61);
  const pattern=cutBoot(source,hinge);
  patterns.set(source,pattern);
  source.addEventListener('dispose',()=>{
    patterns.delete(source);
    pattern.heel.dispose();
    pattern.toe.dispose();
  });
  return pattern;
}

export function cutBoot(source:BufferGeometry,hinge:number){
  const pos=source.getAttribute('position');
  const channels=Object.entries(source.attributes).map(([name,attr])=>({
    name, attr, values:[] as number[],
  }));
  function cut(front:boolean) {
    const geometry=new BufferGeometry();
    // Sutherland-Hodgman against a single plane, retaining barycentric
    // weights until the polygon is triangulated. Actor geometry is unindexed.
    const vertices:{a:number;b:number;weight:number}[]=[];
    const emit=(i:number)=>{
      const {a,b,weight}=vertices[i];
      for(const {name,attr,values} of channels) {
        for(let j=0;j<attr.itemSize;j++){
          const v=attr.getComponent(a,j);
          const t=v+(attr.getComponent(b,j)-v)*weight;
          values.push(name==='position' && front && j===2 ? t-hinge : t);
        }
      }
    };
    for(let i=0;i<pos.count;i+=3){
      vertices.length=0;
      for(let j=0;j<3;j++) {
        const a=i+j,b=i+(j+1)%3,za=pos.getZ(a),zb=pos.getZ(b);
        if((za<hinge)===front) vertices.push({a,b:a,weight:0});
        if((za<hinge)!==(zb<hinge)) vertices.push({a,b,weight:(hinge-za)/(zb-za)});
      }
      for(let j=1;j+1<vertices.length;j++){
        emit(0);emit(j);emit(j+1);
      }
    }
    for(const {name,attr,values} of channels) {
      geometry.setAttribute(name,new BufferAttribute(new Float32Array(values),attr.itemSize));
      values.length=0;
    }
    return geometry;
  }
  return {hinge,heel:cut(false),toe:cut(true)};
}

export class ToeJoint extends Mesh {
  constructor(boot:Mesh) {
    const pattern=split(boot.geometry);
    super(pattern.toe,sharedMat);
    this.name='Toe';
    this.castShadow=true;
    this.position.z=pattern.hinge;
    boot.geometry=pattern.heel;
    boot.add(this);
  }

  /** The near LOD retains a single rigid sole and skips the extra draw. */
  setBoot(boot:Mesh,geometry:BufferGeometry,level:0|1) {
    this.visible=!level;
    if(level){boot.geometry=geometry;return;}
    const pattern=split(geometry);
    boot.geometry=pattern.heel;
    this.geometry=pattern.toe;
    this.position.z=pattern.hinge;
  }
}
