import * as THREE from 'three/webgpu';
import { GeoAcc } from '../world/Geo';

/** A contiguous draw prefix per level. Retain complete elements, never
 * decimate individual faces or discard light sources and silhouette beams.
 * The three levels share the same GPU allocation and the same draw call. */
export class SceneryBatch extends GeoAcc {
  private cuts:number[]=[];
  override prim(...args:Parameters<GeoAcc['prim']>) {
    const begin=this.vertexCount;
    super.prim(...args);
    const [, , , ,w,h,d,c]=args;
    const size=Math.max(Math.abs(w),Math.abs(h),Math.abs(d));
    if(size<.89 && !(typeof c!=='number'&&c.r>1.55)) this.cuts.push(begin,this.vertexCount,size<.38?2:1);
    return this;
  }

  override build() {
    if(this.cuts.length<48)return super.build();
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
    return geometry;
  }
}

export function adjustDetail(geo:THREE.BufferGeometry,eye:THREE.Vector3,reach:number) {
  const {center,radius}=geo.boundingSphere!;
  const d=center.distanceTo(eye)-radius;
  const level=d<reach?2:d<reach*2.2?1:0;
  geo.setDrawRange(0,geo.userData.ranges[level]);
}
