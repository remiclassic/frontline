import * as THREE from 'three/webgpu';
import type { Collider } from '../world/Colliders';
import type { Shell } from '../world/Dynamic';

/**
 * Ground contact and lamplight, baked once per map. R stores contact shade,
 * G irradiance, B the nearest source elevation, A flicker (zero for plants).
 * Fixed storage lets the shared materials survive editor and map changes.
 */
const N = 1024;
const bytes = new Uint8Array(N*N*4);
export const lightField = new THREE.DataTexture(bytes, N, N);
lightField.magFilter = lightField.minFilter = THREE.LinearFilter;
lightField.needsUpdate = true;

export interface Lamp { x:number; y:number; z:number; fire?:boolean; drop?:number; yaw?:number; shell?:Shell; peer?:Shell }
export const lampOwners=new WeakMap<THREE.BufferGeometry,{first:number;end:number;shell:Shell;peer?:Shell}[]>();

export function bakeField(half:number, solids: Collider[], lamps:Lamp[], height:(x:number,z:number)=>number, plants:number[] = []) {
  bytes.fill(0);
  const px = 2*half/N;
  const index = (v:number) => Math.max(0, Math.min(N-1, Math.floor((v+half)/px)));
  for (const b of solids) {
    if (b.y1-b.y0 < .32 || b.y0 > height(b.x,b.z)+.62) continue;
    const radius = b.kind ? b.r : Math.hypot(b.hx,b.hz);
    const r = Math.min(2.85,.68+radius*.54);
    const extent = radius+r;
    const x1=index(b.x+extent), z1=index(b.z+extent), x0=index(b.x-extent);
    for(let j=index(b.z-extent);j<=z1;j++) for(let i=x0;i<=x1;i++) {
      const u=(i+.5)*px-half-b.x, v=(j+.5)*px-half-b.z;
      const d=b.kind ? Math.max(0,Math.hypot(u,v)-b.r) :
        Math.hypot(Math.max(0,Math.abs(u*b.c-v*b.s)-b.hx),Math.max(0,Math.abs(v*b.c+u*b.s)-b.hz));
      if (d>=r) continue;
      const k=(i+j*N)*4;
      bytes[k]=Math.max(bytes[k], (1-d/r)**2*230);
    }
  }
  // A small pool of reflected colour under lantern fungi and hanging seeds.
  // Reuse the lamp atlas. Lamps always take precedence where the pools meet.
  for(let n=0;n<plants.length;n+=3){
    const x=plants[n],z=plants[n+1],r=plants[n+2],y=height(x,z);
    const x1=index(x+r),z1=index(z+r),x0=index(x-r);
    for(let j=index(z-r);j<=z1;j++) for(let i=x0;i<=x1;i++){
      const u=(i+.5)*px-half-x,v=(j+.5)*px-half-z,d=(u*u+v*v)/(r*r);
      if(d>=1)continue;
      const k=(i+j*N)*4, e=158*(1-d)**2;
      if(e<=bytes[k+1])continue;
      bytes[k+1]=e;
      bytes[k+2]=Math.max(0,Math.min(255,(y+8.3)*2));
    }
  }
  for (const {x,y,z,fire} of lamps) {
    const r=fire?5.6:4.5;
    const x1=index(x+r), z1=index(z+r), x0=index(x-r);
    for(let j=index(z-r);j<=z1;j++) for(let i=x0;i<=x1;i++) {
      const dx=(i+.5)*px-half-x, dz=(j+.5)*px-half-z;
      const v=(dx*dx+dz*dz)/(r*r);
      if (v>=1) continue;
      const k=(i+j*N)*4;
      const e=255*(1-v)**2/(1+6*v);
      if(e<=bytes[k+1] && bytes[k+3]!==0) continue;
      bytes[k+1]=e;
      bytes[k+2]=Math.max(0,Math.min(255,(y+8)*2));
      bytes[k+3]=fire?255:32;
    }
  }
  lightField.needsUpdate = true;
}

// Batches may span a whole district. Recover the centers of the HDR lantern
// inserts while their vertex arrays are still resident on the CPU.
export function findLamps(root:THREE.Group):Lamp[] {
  const lamps:Lamp[]=[];
  for(const mesh of root.children) {
    if (!(mesh instanceof THREE.Mesh) || mesh instanceof THREE.InstancedMesh || !mesh.position.equals(origin)) continue;
    const {color,position}=mesh.geometry.attributes;
    if(!color) continue;
    for(let i=0;i<color.count;) {
      if(color.getX(i)<1.55){i++;continue}
      const start=i;
      let x=0,y=0,z=0;
      do {
        x+=position.getX(i); y+=position.getY(i); z+=position.getZ(i); i++;
      } while(i<color.count && color.getX(i)>1.55 && i-start<36);
      const n=i-start;
      if(n>=6) {
        const owner=lampOwners.get(mesh.geometry)?.find(q=>q.first<=start && start<q.end);
        lamps.push({x:x/n,y:y/n,z:z/n,shell:owner?.shell,peer:owner?.peer});
      }
    }
  }
  return lamps;
}
const origin = new THREE.Vector3();
