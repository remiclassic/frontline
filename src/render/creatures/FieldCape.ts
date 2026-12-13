import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smoothstep } from '../../core/math';
import { sharedMat } from '../../world/Geo';
import { ClothFollow } from '../ClothFollow';

const patterns=new WeakMap<T.BufferGeometry,T.BufferGeometry>();

/** Keep the authored pleats, inner lining and braid in one moving surface.
 * All copies of a seam vertex sample exactly the same deformation. */
export class FieldCape {
  readonly upper=new ClothFollow();
  readonly middle=new ClothFollow();
  readonly hem=new ClothFollow();
  readonly target=new T.Vector3();
  readonly mesh=new T.Mesh(new T.BufferGeometry(),sharedMat);
  private rest?:T.BufferAttribute;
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
      pattern=mergeGeometries(this.panels.slice(1));
      patterns.set(this.panels[1],pattern);
    }
    const g=this.mesh.geometry;
    g.copy(pattern);
    this.rest=pattern.getAttribute('position') as T.BufferAttribute;
    for(const key of ['position','normal']){
      (g.getAttribute(key) as T.BufferAttribute).setUsage(T.DynamicDrawUsage);
    }
    g.boundingSphere=new T.Sphere(new T.Vector3(),this.drop+.8);
    return this.rest;
  }

  pose(phase:number,air:number,free:number){
    const rest=this.rest??this.prepare(), g=this.mesh.geometry;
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
    g.computeVertexNormals();
  }
}
