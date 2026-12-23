import { streetTags } from './StreetDetail';
import * as THREE from 'three/webgpu';
import { GeoAcc, UNIT } from '../world/Geo';
import type { Shell } from '../world/Dynamic';
import { lampOwners } from './LightField';

// A unit block with six inset faces, twelve chamfers and eight corner cuts.
// The proportions are shared by all stone, wood and metal scenery batches.
function dressedBlock(){
  const positions:number[]=[];
  const face=(...points:THREE.Vector3[])=>{
    const [a,b,c]=points;
    const n=b.clone().sub(a).cross(c.clone().sub(a));
    if(n.dot(a)<0)points.reverse();
    for(let i=2;i<points.length;i++)for(const p of [points[0],points[i-1],points[i]])positions.push(p.x,p.y,p.z);
  };
  const signs=[-1,1];
  const corner=(x:number,y:number,z:number,k:number)=>{
    const p=new THREE.Vector3(x,y,z).multiplyScalar(.469);
    return p.setComponent(k,Math.sign(p.getComponent(k))*.5);
  };
  for(let i=0;i<3;i++){
    const j=(i+1)%3,k=(i+2)%3;
    for(const s of signs){
      const at=(t:number,u:number,q:number)=>{
        const v=[0,0,0];v[i]=s;v[j]=t;v[k]=u;
        return corner(v[0],v[1],v[2],q);
      };
      face(at(-1,-1,i),at(-1,1,i),at(1,1,i),at(1,-1,i));
      for(const t of signs)face(at(t,-1,i),at(t,1,i),at(t,1,j),at(t,-1,j));
    }
  }
  for(const x of signs)for(const y of signs)for(const z of signs)
    face(corner(x,y,z,0),corner(x,y,z,1),corner(x,y,z,2));
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.computeVertexNormals();
  return g;
}
const dressed=dressedBlock();
export { dressed as dressedBlockGeometry };

interface Span { first:number; end:number; shell:Shell; peer?:Shell; }
interface Part extends Span { geometry:THREE.BufferGeometry; }
export const shellParts=new WeakMap<Shell,Part[]>();
export const suspendedParts=new WeakMap<Shell,Part[]>();

/** A contiguous draw prefix per level. Retain complete elements, never
 * decimate individual faces or discard light sources and silhouette beams.
 * The three levels share the same GPU allocation and the same draw call. */
export class SceneryBatch extends GeoAcc {
  constructor(private readonly city=false,private readonly atlas=false){super();}
  private cuts:number[]=[];
  private hasCladding=false;
  private spans:Span[]=[];
  /** A contiguous run of hand-built triangles over a permanent base.
   * Primitives already classify themselves and must stay outside this range. */
  markCladding(first:number) {
    if (this.vertexCount<=first) return;
    if (this.cuts.length && first<this.cuts[this.cuts.length-2]) throw new Error('Overlapping scenery detail ranges');
    this.cuts.push(first,this.vertexCount,1);
    this.hasCladding=true;
  }
  markShell(first:number,shell:Shell) {
    this.spans.push({first,end:this.vertexCount,shell});
  }

  /** Skyline ornaments are supplied after the street layout is finished.
   * Keep these strong silhouettes in the coarsest tier of the same batch. */
  ornament(a:GeoAcc,shell:Shell,peer?:Shell) {
    const first=this.vertexCount;
    for(const key of ['pos','nor','col'] as const) for(const v of a[key]) this[key].push(v);
    this.spans.push({first,end:this.vertexCount,shell,peer});
  }

  /** LOD sorting retains source order within each of its three bands. Track
   * one contiguous range per band, without retaining the staging arrays. */
  private bindShells(geometry:THREE.BufferGeometry, levels?:number[]) {
    if (!this.spans.length) return geometry;
    const parts:Part[]=[];
    lampOwners.set(geometry,parts);
    let i=0,medium=0,fine=0;
    const offsets=(n:number)=>{
      if(!levels) return [n];
      while(i<this.cuts.length && this.cuts[i]<n) {
        const count=this.cuts[i+1]-this.cuts[i];
        if(this.cuts[i+2]===1) medium+=count;
        else fine+=count;
        i+=3;
      }
      return [n-medium-fine,levels[0]+medium,levels[1]+fine];
    };
    for(const span of this.spans) {
      const starts=offsets(span.first), ends=offsets(span.end);
      starts.forEach((first,j)=>{
        if(ends[j]<=first) return;
        const part={geometry,shell:span.shell,peer:span.peer,first,end:ends[j]};
        parts.push(part);
        const registry=span.peer?suspendedParts:shellParts;
        for(const owner of [span.shell,span.peer]) if(owner){
          const slices=registry.get(owner);
          if(slices) slices.push(part);
          else registry.set(owner,[part]);
        }
      });
    }
    return geometry;
  }
  override prim(...args:Parameters<GeoAcc['prim']>) {
    const begin=this.vertexCount;
    const [, , , ,w,h,d,c]=args;
    const size=Math.max(Math.abs(w),Math.abs(h),Math.abs(d));
    const thin=Math.min(w,h,d);
    if(this.atlas && args[0]===UNIT.box && size>=1.2 && thin>.39 && size/thin<=7 && size<30)args[0]=dressed;
    super.prim(...args);
    if(this.city){
      // A 6 m cable and a 6 m wall don't have the same silhouette. Keep
      // lights and load-bearing shapes, drop slim rails and fittings first.
      const breadth=Math.abs(w)+Math.abs(h)+Math.abs(d)-size-Math.min(Math.abs(w),Math.abs(h),Math.abs(d));
      const lit=typeof c!=='number'&&Math.max(c.r,c.g,c.b)>1.55;
      const band=lit?0:size<1.05||breadth<.14?2:size<3.6||breadth<.68?1:0;
      if(band)this.cuts.push(begin,this.vertexCount,band);
    }else if(!(typeof c!=='number'&&c.r>1.55)) {
      // Thin flashing and hinge straps are longer than the old size cut
      // but subtend a fraction of a pixel before a whole window disappears.
      const breadth=Math.abs(w)+Math.abs(h)+Math.abs(d)-size-Math.min(Math.abs(w),Math.abs(h),Math.abs(d));
      if(size<.38 || (size<1.55&&breadth<.076)) this.cuts.push(begin,this.vertexCount,2);
      else if(size<.89 || (size<3.4&&breadth<.16)) this.cuts.push(begin,this.vertexCount,1);
    }
    return this;
  }

  override build() {
    const tags = streetTags.get(this);
    if(!this.hasCladding && this.cuts.length<48){
      const geo=super.build();
      if(tags){
        const detail=new Float32Array(this.vertexCount);
        for(let i=0;i<tags.length;i++)detail[i]=tags[i]??0;
        geo.setAttribute('streetDetail',new THREE.BufferAttribute(detail,1));
      }
      return this.bindShells(geo);
    }
    const n=this.vertexCount;
    const geometry = new THREE.BufferGeometry();
    const data=[this.pos,this.nor,this.col];
    const detail = tags && new Float32Array(n);
    const out=data.map(()=>new Float32Array(n*3));
    let cursor=0;
    function copy(begin:number,end:number){
      for(let a=0;a<3;a++) {
        const src=data[a],dst=out[a];
        for(let i=begin*3,j=cursor*3;i<end*3;i++,j++)dst[j]=src[i];
      }
      if(tags && detail) for(let i=begin;i<end;i++)detail[cursor+i-begin]=tags[i]??0;
      cursor+=end-begin;
    }
    const levels:number[]=[];
    let previous=0;
    for(let i=0;i<this.cuts.length;i+=3){
      copy(previous,this.cuts[i]);previous=this.cuts[i+1];
    }
    copy(previous,n);
    levels.push(cursor);
    for(const level of [1,2]){
      for(let i=0;i<this.cuts.length;i+=3) if(this.cuts[i+2]===level)copy(this.cuts[i],this.cuts[i+1]);
      levels.push(cursor);
    }
    ['position','normal','color'].forEach((key,i)=>geometry.setAttribute(key,new THREE.BufferAttribute(out[i],3)));
    if(detail)geometry.setAttribute('streetDetail',new THREE.BufferAttribute(detail,1));
    geometry.userData.ranges=levels;
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return this.bindShells(geometry,levels);
  }
}

/** The valley's long, low rows of shops have mostly empty bounding spheres.
 * Test their actual extents for each pass, including the sun's own frustum.
 * This keeps off-camera buildings that cast shadows onto the visible street. */
export class DistrictMesh extends THREE.Mesh {
  private readonly bounds = new THREE.Box3();
  override intersectsFrustum(frustum: Parameters<THREE.Mesh['intersectsFrustum']>[0]) {
    if (!this.geometry.boundingBox) this.geometry.computeBoundingBox();
    this.bounds.copy(this.geometry.boundingBox!).applyMatrix4(this.matrixWorld);
    if (this.geometry.hasAttribute('streetDetail')) this.bounds.expandByScalar(.6); // banners and branches
    return frustum.intersectsBox(this.bounds);
  }
}

export function adjustDetail(geo:THREE.BufferGeometry,eye:THREE.Vector3,reach:number,sparse=false) {
  // Use the nearest face of elongated districts instead of treating their
  // empty corners as near detail. A short dead band prevents LOD chatter.
  const d=geo.boundingBox!.distanceToPoint(eye);
  const prev=geo.userData.detailLevel;
  reach*=(sparse?geo.userData.lowDetailScale:undefined)??geo.userData.detailScale??1;
  const near=reach*(prev===2?1.05:1);
  const mid=reach*(prev>=1?2.28:2.2);
  const skyline=geo.userData.skyline;
  const level=d<near?2:d<mid?1:skyline&&d>reach*(prev===-1?3.9:4.1)?-1:0;
  if(prev!==level){
    geo.setDrawRange(0,level===-1?skyline:geo.userData.ranges[level]);
    geo.userData.detailLevel=level;
  }
}
