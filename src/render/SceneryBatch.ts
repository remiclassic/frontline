import * as THREE from 'three/webgpu';
import { GeoAcc } from '../world/Geo';
import type { Shell } from '../world/Dynamic';
import { lampOwners } from './LightField';

interface Span { first:number; end:number; shell:Shell; peer?:Shell; }
interface Part extends Span { geometry:THREE.BufferGeometry; }
export const shellParts=new WeakMap<Shell,Part[]>();
export const suspendedParts=new WeakMap<Shell,Part[]>();

/** A contiguous draw prefix per level. Retain complete elements, never
 * decimate individual faces or discard light sources and silhouette beams.
 * The three levels share the same GPU allocation and the same draw call. */
export class SceneryBatch extends GeoAcc {
  constructor(private readonly city=false){super();}
  private cuts:number[]=[];
  private spans:Span[]=[];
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
    super.prim(...args);
    const [, , , ,w,h,d,c]=args;
    const size=Math.max(Math.abs(w),Math.abs(h),Math.abs(d));
    if(this.city){
      // A 6 m cable and a 6 m wall don't have the same silhouette. Keep
      // lights and load-bearing shapes, drop slim rails and fittings first.
      const breadth=Math.abs(w)+Math.abs(h)+Math.abs(d)-size-Math.min(Math.abs(w),Math.abs(h),Math.abs(d));
      const lit=typeof c!=='number'&&Math.max(c.r,c.g,c.b)>1.55;
      const band=lit?0:size<1.05||breadth<.14?2:size<3.6||breadth<.68?1:0;
      if(band)this.cuts.push(begin,this.vertexCount,band);
    }else if(size<.89 && !(typeof c!=='number'&&c.r>1.55)) this.cuts.push(begin,this.vertexCount,size<.38?2:1);
    return this;
  }

  override build() {
    if(this.cuts.length<48)return this.bindShells(super.build());
    const n=this.vertexCount;
    const geometry = new THREE.BufferGeometry();
    const data=[this.pos,this.nor,this.col];
    const out=data.map(()=>new Float32Array(n*3));
    let cursor=0;
    function copy(begin:number,end:number){
      for(let a=0;a<3;a++) {
        const src=data[a],dst=out[a];
        for(let i=begin*3,j=cursor*3;i<end*3;i++,j++)dst[j]=src[i];
      }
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
    geometry.userData.ranges=levels;
    geometry.computeBoundingSphere();
    geometry.computeBoundingBox();
    return this.bindShells(geometry,levels);
  }
}

export function adjustDetail(geo:THREE.BufferGeometry,eye:THREE.Vector3,reach:number) {
  const {center,radius}=geo.boundingSphere!;
  const d=center.distanceTo(eye)-radius;
  const level=d<reach?2:d<reach*2.2?1:0;
  geo.setDrawRange(0,geo.userData.ranges[level]);
}
