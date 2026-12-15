import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smoothstep } from '../../core/math';
import { sharedMat } from '../../world/Geo';
import { ClothFollow } from '../ClothFollow';

interface Pattern {
  geometry:T.BufferGeometry;
  rest:T.BufferAttribute;
  source:Uint32Array;
}
const patterns=new WeakMap<T.BufferGeometry,Pattern>();

function cutPattern(panels:T.BufferGeometry[]):Pattern {
  const geometry=mergeGeometries(panels.slice(1));
  const rest=geometry.getAttribute('position') as T.BufferAttribute;
  // The non-indexed triangles repeat each seam point on several faces.
  // Share only the deformation, keeping the original vertex order and trim.
  const first=new Map<string,number>(), source=new Uint32Array(rest.count);
  for(let i=0;i<rest.count;i++){
    const key=`${rest.getX(i)},${rest.getY(i)},${rest.getZ(i)}`;
    const j=first.get(key);
    if(j===undefined)first.set(key,i);
    source[i]=j??i;
  }
  return {geometry,rest,source};
}

/** Flat cloth triangles each have one normal. Normalize once for all three
 * corners, matching Three's intermediate Float32 write before normalization. */
function updateNormals(g:T.BufferGeometry) {
  const p=g.attributes.position.array, normal=g.attributes.normal, n=normal.array;
  if(g.index || !(p instanceof Float32Array) || !(n instanceof Float32Array)){
    g.computeVertexNormals();
    return;
  }
  for(let i=0;i<p.length;i+=9){
    const cx=p[i+6]-p[i+3], cy=p[i+7]-p[i+4], cz=p[i+8]-p[i+5];
    const ax=p[i]-p[i+3], ay=p[i+1]-p[i+4], az=p[i+2]-p[i+5];
    const x=Math.fround(cy*az-cz*ay), y=Math.fround(cz*ax-cx*az), z=Math.fround(cx*ay-cy*ax);
    const scale=1/(Math.sqrt(x*x+y*y+z*z)||1);
    n[i]=n[i+3]=n[i+6]=x*scale;
    n[i+1]=n[i+4]=n[i+7]=y*scale;
    n[i+2]=n[i+5]=n[i+8]=z*scale;
  }
  normal.needsUpdate=true;
}

/** Keep the authored pleats, inner lining and braid in one moving surface.
 * All copies of a seam vertex sample exactly the same deformation. */
export class FieldCape {
  readonly upper=new ClothFollow();
  readonly middle=new ClothFollow();
  readonly hem=new ClothFollow();
  readonly target=new T.Vector3();
  readonly mesh=new T.Mesh(new T.BufferGeometry(),sharedMat);
  private pattern?:Pattern;
  private readonly knots=Array.from({length:4},()=>new T.Vector3());

  constructor(private panels:T.BufferGeometry[],private drop:number){
    this.mesh.userData.dynamicCloth=true;
    this.mesh.castShadow=true;
    this.mesh.name='Flowing train';
  }

  step(dt:number,weight:number){
    this.upper.step(this.target,dt,13*weight,.78);
    this.middle.step(this.target,dt,8.4*weight,.65);
    this.hem.step(this.target,dt,5.5*weight,.56);
  }

  private prepare(){
    let pattern=patterns.get(this.panels[1]);
    if(!pattern){
      pattern=cutPattern(this.panels);
      patterns.set(this.panels[1],pattern);
    }
    const g=this.mesh.geometry;
    g.copy(pattern.geometry);
    for(const key of ['position','normal']){
      (g.getAttribute(key) as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    }
    g.boundingSphere=new T.Sphere(new T.Vector3(),this.drop+.8);
    return this.pattern=pattern;
  }

  pose(phase:number,air:number,free:number){
    const {rest,source}=this.pattern??this.prepare(), g=this.mesh.geometry;
    const pos=g.getAttribute('position'), drop=this.drop;
    const upper=this.upper.value, middle=this.middle.value, hem=this.hem.value;
    // Integrate fixed-length sections. The last section can still be rising
    // after the shoulders brake, without stretching the gold edge.
    for(let i=1;i<=3;i++){
      const v=i/3, follow=i===1?upper:i===2?middle:hem;
      const wave=Math.sin(phase-7.4*v);
      const pitch=free*v*(.42*follow.z+.23*follow.y+.21*air*wave);
      const swing=free*v*(.65*follow.x+.18*air*Math.sin(phase-6*v+1.2));
      this.knots[i].set(Math.sin(swing)*Math.cos(pitch),-Math.cos(swing)*Math.cos(pitch),Math.sin(pitch))
        .multiplyScalar(drop/3).add(this.knots[i-1]);
    }
    const size=Math.min(1,drop/.55);
    for(let i=0;i<rest.count;i++){
      const j=source[i];
      if(j!==i){
        pos.setXYZ(i,pos.getX(j),pos.getY(j),pos.getZ(j));
        continue;
      }
      const x=rest.getX(i),y=rest.getY(i),z=rest.getZ(i);
      const v=clamp(-y/drop,0,1), index=Math.min(2,Math.floor(v*3));
      const a=this.knots[index], b=this.knots[index+1], t=v*3-index;
      const loose=free*smoothstep(0,1,v), side=clamp(x/.29,-1,1);
      const ripple=loose*air*size*(Math.sin(phase-8.4*v+side*2.9)
        +.44*Math.sin(phase*2-12.1*v-side*2.3));
      const twist=loose*size*(.56*middle.x-.32*hem.x+.175*air*Math.sin(phase-5*v));
      const cross=x*Math.sin(twist);
      pos.setXYZ(i,a.x+(b.x-a.x)*t+x*Math.cos(twist)+.019*ripple,
        a.y+(b.y-a.y)*t+y+v*drop-.52*cross+.035*ripple,
        a.z+(b.z-a.z)*t+z+cross+.035*ripple);
    }
    pos.needsUpdate=true;
    updateNormals(g);
  }
}
