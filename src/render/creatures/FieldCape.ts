import * as T from 'three/webgpu';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp, smoothstep } from '../../core/math';
import { sharedMat } from '../../world/Geo';
import { ClothFollow } from '../ClothFollow';
import type { TailClearance } from './TailClearance';

interface Pattern {
  geometry:T.BufferGeometry;
  rest:T.BufferAttribute;
  source:Uint32Array;
  links:number[];
}
const patterns=new WeakMap<T.BufferGeometry,Pattern>();
const normal=new T.Vector3(),inverse=new T.Quaternion();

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
  // Walk the edges in both directions to carry tension away from contact.
  // Use the original length so the narrow piping follows the same fold.
  const links:number[]=[],a=new T.Vector3(),b=new T.Vector3();
  for(let i=0;i<rest.count;i++){
    const j=source[i],k=source[i%3===2?i-2:i+1];
    a.fromBufferAttribute(rest,j);
    b.fromBufferAttribute(rest,k);
    links.push(j,k,.82*a.distanceTo(b));
  }
  return {geometry,rest,source,links};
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
  private lift?:Float32Array;
  private release=0;
  private readonly knots=Array.from({length:4},()=>new T.Vector3());
  private support=Infinity;
  private sling=Infinity;
  private fold=0;
  private readonly back=new T.Vector3();
  private readonly across=new T.Vector3();
  private offset=0;

  /** Receiver clearance in spine space, evaluated in the moving train.
   * Compress the outer pleats smoothly instead of flattening the trim. */
  underSling(yoke:T.Mesh,train:T.Group,depth:number,fold=0){
    this.fold=fold;
    const axis=(v:T.Vector3)=>{
      v.applyQuaternion(inverse.copy(yoke.quaternion).invert()).multiply(yoke.scale);
      const origin=v.dot(train.position);
      v.applyQuaternion(inverse.copy(train.quaternion).invert()).multiply(train.scale);
      return origin;
    };
    this.offset=yoke.position.x+axis(this.across.set(1,0,0));
    this.sling=depth-yoke.position.z-axis(this.back.set(0,0,1));
  }
  private readonly up=new T.Vector3();

  /** Express the local support plane in the moving cloth's coordinates.
   * The train rolls with the pack and can lie flat at any orientation. */
  floor(hips:T.Group,spine:T.Group,yoke:T.Mesh,train:T.Group){
    normal.set(0,1,0).applyQuaternion(inverse.copy(hips.quaternion).invert());
    let height=hips.position.y+normal.dot(spine.position);
    normal.applyQuaternion(inverse.copy(spine.quaternion).invert());
    height+=normal.dot(yoke.position);
    normal.applyQuaternion(inverse.copy(yoke.quaternion).invert()).multiply(yoke.scale);
    height+=normal.dot(train.position);
    normal.applyQuaternion(inverse.copy(train.quaternion).invert()).multiply(train.scale);
    const length=Math.max(.001,normal.length());
    this.up.copy(normal).multiplyScalar(1/length);
    this.support=(height-.012)/length;
  }

  constructor(private panels:T.BufferGeometry[],private drop:number){
    this.mesh.userData.dynamicCloth=true;
    this.mesh.castShadow=true;
    this.mesh.name='Flowing train';
  }

  step(dt:number,weight:number){
    this.release=dt>0&&dt<.25?Math.exp(-dt*16):0;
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

  pose(phase:number,air:number,free:number,tail?:TailClearance){
    tail?.update(this.mesh);
    const {rest,source,links}=this.pattern??this.prepare(), g=this.mesh.geometry;
    const lift=tail?(this.lift??=new Float32Array(rest.count)):undefined;
    if(!tail)this.lift?.fill(0);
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
      if(j!==i)continue;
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
      if(tail&&lift){
        if(!v){lift[i]=0;continue;}
        // Contact is immediate. Once the brush leaves, let the cloth settle.
        const push=tail.lift(pos.getX(i),pos.getY(i),pos.getZ(i));
        lift[i]=Math.max(push,lift[i]*this.release);
      }
    }
    if(lift){
      for(let pass=0;pass<2;pass++){
        const step=pass?-3:3;
        for(let k=step>0?0:links.length-3;k>=0&&k<links.length;k+=step){
          const a=links[k], b=links[k+1], slack=links[k+2];
          lift[a]=Math.max(lift[a],lift[b]-slack);
          lift[b]=Math.max(lift[b],lift[a]-slack);
        }
      }
    }
    for(let i=0;i<rest.count;i++){
      const j=source[i];
      if(j!==i){
        pos.setXYZ(i,pos.getX(j),pos.getY(j),pos.getZ(j));
        continue;
      }
      if(tail&&lift&&lift[i]>0){
        const push=lift[i]*smoothstep(0,.28,-rest.getY(i)/drop);
        pos.setY(i,pos.getY(i)+push*tail.up);
        pos.setZ(i,pos.getZ(i)+push*tail.back);
      }
      if(this.sling<Infinity){
        normal.fromBufferAttribute(pos,i);
        const over=normal.dot(this.back)-this.sling+.05+.04*this.fold;
        if(over>0){
          const side=smoothstep(.06,.18,this.offset+normal.dot(this.across));
          const correction=over*over/(over+.05);
          normal.addScaledVector(this.back,-side*correction/Math.max(.001,this.back.lengthSq()));
          pos.setXYZ(i,normal.x,normal.y,normal.z);
        }
        // Gather the loose edge toward the pack while the hand passes
        // underneath. Leave the pinned seam and the opposite side alone.
        if(this.fold>0){
          const outer=Math.max(0,this.offset+normal.dot(this.across)-.07);
          const pull=outer*.62*this.fold*smoothstep(.03,.45,-rest.getY(i)/drop);
          normal.addScaledVector(this.across,-pull/Math.max(.001,this.across.lengthSq()));
          pos.setXYZ(i,normal.x,normal.y,normal.z);
        }
      }
      if(this.support<Infinity){
        normal.fromBufferAttribute(pos,i);
        const gap=this.support+normal.dot(this.up);
        if(gap<0){
          normal.addScaledVector(this.up,-gap);
          pos.setXYZ(i,normal.x,normal.y,normal.z);
        }
      }
    }
    this.sling=Infinity;
    this.support=Infinity;
    pos.needsUpdate=true;
    updateNormals(g);
  }
}
