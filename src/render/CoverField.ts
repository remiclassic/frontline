import { queueCampInstances } from './CampSubmission';
import type { VegetationView } from './VegetationView';
import * as THREE from 'three/webgpu';
import { clamp, hash2 } from '../core/math';
import { VegetationMesh, type VegRanges } from './VegLod';

const CELL=24, STRIDE=9;
const cellKey=(x:number,z:number)=>x*65536+z;
export type CellSampler=(x:number,z:number,size:number,records:number[])=>void;

function pack(records:number[]) {
  for(let i=0;i<records.length;i+=STRIDE) {
    const scale=records[i+3], yaw=records[i+5];
    records[i+3]=Math.cos(yaw)*scale;
    records[i+4]*=scale;
    records[i+5]=Math.sin(yaw)*scale;
  }
  return new Float32Array(records);
}

/** Sparse ground plants share a pair of active instance buffers. Cells of dense
 * meadow grass are generated only around the viewer, then dropped on departure.
 * Records are x,y,z, horizontal scale, aspect, yaw and linear RGB. */
export class CoverField {
  private radii:number[]=[];
  meshes:THREE.InstancedMesh[]=[];
  /** Fine detail can end before the surrounding meadow's thinning distance. */
  detailScale=1;
  private meadowRanges?:THREE.InstancedBufferAttribute[];

  /** Supply stable world-space fade distances to the meadow vertex shader. */
  blendMeadow(){
    this.meadowRanges=this.meshes.map(m=>{
      const ranges=new THREE.InstancedBufferAttribute(new Float32Array(m.instanceMatrix.count*2),2);
      m.geometry.setAttribute('meadowRanges',ranges);
      return ranges;
    });
  }
  private slopes?:Map<Float32Array,Float32Array>;

  /** Bake the terrain basis once per static record. Streaming fields stay upright. */
  conform(height:(x:number,z:number)=>number){
    this.slopes=new Map();
    for(const cell of this.cells.values()){
      const slope=new Float32Array(cell.length/STRIDE*2);
      for(let i=0,j=0;i<cell.length;i+=STRIDE){
        const x=cell[i], z=cell[i+2], cos=cell[i+3], sin=cell[i+5];
        const dx=height(x+.5,z)-height(x-.5,z), dz=height(x,z+.5)-height(x,z-.5);
        slope[j++]=dx*cos-dz*sin;
        slope[j++]=dx*sin+dz*cos;
      }
      this.slopes.set(cell,slope);
    }
    this.invalidate();
  }
  private cells=new Map<number,Float32Array>();
  private live=new Map<number,Float32Array>();
  private stale=true;

  constructor(name:string, geos:THREE.BufferGeometry[], mat:THREE.Material,
              data:number[], half:number, private sample?:CellSampler, private persistent=false) {
    const bins=new Map<number,number[]>();
    for(let i=0;i<data.length;i+=STRIDE) {
      const k=cellKey(Math.floor(data[i]/CELL),Math.floor(data[i+2]/CELL));
      let bin=bins.get(k);
      if(!bin) bins.set(k,bin=[]);
      for(let j=0;j<STRIDE;j++) bin.push(data[i+j]);
    }
    for(const [k,bin] of bins) this.cells.set(k,pack(bin));
    // Flower patches are sown on a coarser grid than grass and only in
    // openings. Keep both levels bounded even in a continuous meadow.
    const capacity=sample ? (name==='flower'?2048:8192) : Math.min(4096, data.length/STRIDE);
    for(const geometry of geos) {
      const m=new VegetationMesh(geometry,mat,capacity);
      m.instanceColor=new THREE.InstancedBufferAttribute(new Float32Array(capacity*3),3);
      // Three's WebGPU backend uploads dynamic attributes on every frame.
      // Keep the default usage, marking just the live prefix dirty on movement.
      // Culler caches this sphere for the lifetime of the mesh. Each cell is
      // distance culled below and the buffers can move anywhere in the world.
      m.boundingSphere=new THREE.Sphere(new THREE.Vector3(),half*1.5+60);
      m.matrixAutoUpdate=false;
      m.receiveShadow=true;
      m.castShadow=persistent && !this.meshes.length;
      m.count=0;
      m.userData.veg=name;
      m.userData.vegLevel=this.meshes.length;
      if(!geometry.boundingSphere) geometry.computeBoundingSphere();
      const sphere=geometry.boundingSphere!;
      this.radii.push(sphere.center.length()+sphere.radius);
      this.meshes.push(m);
    }
  }

  // Only streamed fields have a staging ring. Keep nearby recently used
  // cells for reversals and prepare at most one incoming cell per frame.
  private fringe:number[]=[];
  private reach=0;
  invalidate(){ this.stale=true; this.fringe.length=0; }

  prepare(eye:THREE.Vector3, origin:THREE.Vector3){
    if(!this.sample || !this.fringe.length || !this.meshes[0].visible)return;
    const dx=eye.x-origin.x,dz=eye.z-origin.z;
    const dist=Math.hypot(dx,dz);
    if(dist<.25)return;
    const x=origin.x+dx*5/dist,z=origin.z+dz*5/dist;
    let best=this.reach*this.reach, slot=-1;
    for(let i=0;i<this.fringe.length;i+=2){
      const u=Math.max(0,Math.abs(this.fringe[i]+CELL/2-x)-CELL/2);
      const v=Math.max(0,Math.abs(this.fringe[i+1]+CELL/2-z)-CELL/2);
      if(u*u+v*v<best){best=u*u+v*v;slot=i}
    }
    if(slot<0)return;
    const u=this.fringe[slot],v=this.fringe[slot+1],records:number[]=[];
    this.sample(u,v,CELL,records);
    this.live.set(cellKey(u/CELL,v/CELL),pack(records));
    this.fringe.splice(slot,2);
  }

  update(cam:THREE.Vector3,r:VegRanges,moved:boolean,view?:VegetationView,stage=false,camp=false) {
    if (!this.meshes[0].visible) { this.stale=true; return 0; }
    if (!moved && !this.stale) return 0;
    this.stale=false;
    // Beyond sqrt(1710) the generated meadow's instance budget would thin even nearby grass.
    const sparse=r.sparse && !this.persistent;
    const near=clamp(r.grassNear,1,sparse?15:this.sample?41:60);
    const far=this.persistent ? clamp(r.mid*1.28,72,220) : near*(sparse?(this.sample?1.72:2):2.75);
    const k=this.persistent ? 1 : Math.min(1,r.grassKeep*2.4,this.sample?1710/(near*near):1);
    this.fringe.length=0;
    this.reach=far;
    const ring=stage && this.sample ? 1 : 0;
    const ix0=Math.floor((cam.x-far)/CELL), iz0=Math.floor((cam.z-far)/CELL);
    const ix1=Math.floor((cam.x+far)/CELL), iz1=Math.floor((cam.z+far)/CELL);
    for(const mesh of this.meshes) mesh.count=0;
    const admitted=[0,0];
    const load=(a:Float32Array)=>{
      const slopes=this.slopes?.get(a);
      for(let i=0;i<a.length;i+=STRIDE) {
        const x=a[i], y=a[i+1], z=a[i+2];
        const d2=(x-cam.x)**2+(z-cam.z)**2+(y-cam.y)**2;
        if (d2>=far*far) continue;
        const keep=hash2(Math.floor(x*41),Math.floor(z*41),53);
        const limit=near*(this.meadowRanges ? .8+hash2(Math.floor(x*41),Math.floor(z*41),97)*.4 : .86+keep*.28);
        const close=d2<limit*limit;
        // Taper the outer ring with projected size. Without this, a dense
        // valley on Ultra could fill a buffer before we reached the final cells.
        if (keep>k || !close && !this.persistent && (keep>=r.grassKeep || this.sample && keep*d2>900)) continue;
        // Low retains the planted beds and a narrow band of meadow with
        // a single thin batch per species, even directly under the camera.
        const detail=Number.isFinite(r.near)?limit*this.detailScale:limit;
        const m=this.meshes[d2<detail*detail&&!sparse?0:1]??this.meshes[0];
        // Apply the original density cap before filtering the visible subset.
        const level=m.userData.vegLevel;
        if(admitted[level]++>=m.instanceMatrix.count) continue;
        if(!m.castShadow && view?.outside(x-cam.x,y-cam.y,z-cam.z,
            this.radii[level]*Math.max(Math.abs(a[i+3])+Math.abs(a[i+5]),Math.abs(a[i+4])))) continue;
        const j=m.count++, t=j*16, c=j*3;
        if(this.meadowRanges){
          // VegLod repacks after four metres. Finish fading before that boundary,
          // including the projected-size cutoff for outer-ring tufts.
          const end=keep>=r.grassKeep ? limit : Math.min(far,Math.max(limit,30/Math.sqrt(keep)));
          this.meadowRanges[level].setXY(j,Math.max(2,detail-4),Math.max(3,end-4));
        }
        const cos=a[i+3], sin=a[i+5];
        // Beyond the near ring, gently sink distant tufts into the soil.
        const fade=Math.min(1,(1-d2/(far*far))*2.7);
        const p=m.instanceMatrix.array, col=m.instanceColor!.array;
        p[t]=cos; p[t+2]=-sin; p[t+5]=a[i+4]*fade;
        p[t+8]=sin; p[t+10]=cos; p[t+12]=x; p[t+13]=y; p[t+14]=z;
        if(slopes){
          const offset=i/STRIDE*2;
          p[t+1]=slopes[offset];
          p[t+9]=slopes[offset+1];
        }
        col[c]=a[i+6]; col[c+1]=a[i+7]; col[c+2]=a[i+8];
      }
    };
    const next=this.sample ? new Map<number,Float32Array>() : undefined;
    for(let ix=ix0-ring;ix<=ix1+ring;ix++) for(let iz=iz0-ring;iz<=iz1+ring;iz++) {
      const dx=Math.max(0,Math.abs((ix+0.5)*CELL-cam.x)-CELL/2);
      const dz=Math.max(0,Math.abs((iz+0.5)*CELL-cam.z)-CELL/2);
      if(dx*dx+dz*dz>far*far){
        // Never submit the staging ring. The original iteration order and
        // capacity limits apply only to cells inside the current radius.
        if(ring && next && dx*dx+dz*dz<=(far+12)**2){
          const key=cellKey(ix,iz),records=this.live.get(key);
          if(records)next.set(key,records);
          else if(dx*dx+dz*dz<=(far+5)**2)this.fringe.push(ix*CELL,iz*CELL);
        }
        continue;
      }
      const key=cellKey(ix,iz), placed=this.cells.get(key);
      if(placed) load(placed);
      if(this.sample && next) {
        let records=this.live.get(key);
        if(!records) {
          const generated:number[]=[];
          this.sample(ix*CELL,iz*CELL,CELL,generated);
          records=pack(generated);
        }
        next.set(key,records);
        load(records);
      }
    }
    if(next) this.live=next;
    let written=0;
    for(const m of this.meshes) if(m.count) {
      const ranges=this.meadowRanges?.[m.userData.vegLevel];
      if(ranges){
        ranges.clearUpdateRanges();
        ranges.addUpdateRange(0,m.count*2);
        ranges.needsUpdate=true;
      }
      (m as VegetationMesh).campCover=camp;
      for(const a of [m.instanceMatrix,m.instanceColor!]) {
        if(camp){queueCampInstances(a,m.count);continue;}
        a.clearUpdateRanges();
        a.addUpdateRange(0,m.count*a.itemSize);
        a.needsUpdate=true;
      }
      written+=m.count;
    }
    return written;
  }
}
