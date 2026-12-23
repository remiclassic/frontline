import * as THREE from 'three/webgpu';
import { mulberry32 } from '../core/math';
import { GeoAcc, sharedMat } from '../world/Geo';
import { FIGURE } from './creatures/Figure';
import type { CharacterId } from './creatures/Fox';
import { characterMid } from './creatures/Species';
import { loft, ring, transformSince } from './creatures/Sculpt';

const species: CharacterId[] = ['fox','rabbit','badger','owl','squirrel','otter','beaver','stag'];
const halfTurn = Math.PI / 2;
const galleryX = 15.2, floor = 2.05;
export const TOURNEY_SEATS = [0, 5, -5].map(z => ({ x:galleryX, y:floor, z, yaw:halfTurn }));
export const rowHeight = (row:number) => floor + row * .66;
export const rowDepth = (row:number) => galleryX + row * 1.12;
export const rows = 4;

/** A gloved arm bent at the elbow. Both paws rotate from the shoulders
 * into a clap. The same instanced geometry serves every species. */
function sleeve() {
  const a = new GeoAcc();
  loft(a, [
    ring('y',[0,.07,0],.055,.06,6), ring('y',[0,-.06,-.011],.095,.1,6),
    ring('y',[0,-.232,-.108],.077,.085,6), ring('z',[0,-.198,-.22],.072,.064,6),
    ring('z',[0,-.11,-.32],.063,.073,6), ring('z',[0,-.044,-.37],.051,.066,6),
  ], p => p.z < -.235 ? 0x985d34 : p.z < -.154 ? 0xffc660 : 0x76534a,
  {capStart:true, capEnd:[0,-.025,-.413]});
  return a.build();
}

/** Seated thighs and folded lower legs stay anchored when the crowd leans. */
function boots(a:GeoAcc, base:THREE.Matrix4) {
  const from = a.vertexCount;
  for (const s of [-1,1]) {
    const x = s*.16;
    loft(a, [
      ring('z',[s*.101,.49,.105],.113,.1,6), ring('z',[x,.49,-.315],.103,.106,6),
      ring('y',[x,.405,-.377],.095,.092,6), ring('y',[x,.339,-.368],.104,.103,6),
      ring('y',[x,.109,-.316],.07,.077,6), ring('y',[x,.054,-.386],.091,.17,6),
      ring('y',[x,.003,-.386],.09,.171,6),
    ], p => p.y>.39 ? 0x3b3741 : p.y>.33 ? 0xa0673e : 0x532f22, {capStart:true,capEnd:true});
  }
  transformSince(a, from, base);
}

type Guest = {
  body:THREE.InstancedMesh; index:number; x:number; y:number; z:number; yaw:number;
  shoulder:number; chest:number; scale:number; phase:number;
};

export class TourneyCrowd {
  private guests:Guest[] = [];
  private bodies = new Map<CharacterId,THREE.InstancedMesh>();
  private arms:THREE.InstancedMesh;
  private body = new THREE.Object3D();
  private arm = new THREE.Object3D();

  constructor(root:THREE.Group, gallery:GeoAcc) {
    const random = mulberry32(3294);
    const maxGuests = rows * 2 * 19;
    const batch = (geometry:THREE.BufferGeometry,n:number) => {
      const mesh = new THREE.InstancedMesh(geometry,sharedMat,n);
      mesh.count = 0;
      mesh.castShadow = mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      root.add(mesh);
      return mesh;
    };
    this.arms = batch(sleeve(), maxGuests*2);
    for (const side of [-1,1]) for (let row=0; row<rows; row++) for (let z=-9; z<=9; z++) {
      // Reserve the front bench on this side. The over-shoulder view
      // also needs a recess among the taller ears in the second row.
      if (side===1 && (row===0 || row===1 && TOURNEY_SEATS.some(seat=>Math.abs(seat.z-z)<=1))) continue;
      if (random()<.14) continue;
      const id = species[Math.floor(random()*species.length)];
      let body = this.bodies.get(id);
      if (!body) {
        // These torsos include the original low-detail sculpted faces, ears,
        // scarves and tails. Own the copy so shared kit survives a visit.
        body = batch(characterMid(id).torso.clone(),maxGuests);
        this.bodies.set(id,body);
      }
      const scale = .94 + random()*.11;
      const {shoulder,torso} = FIGURE[id];
      const x = rowDepth(row)*side, y = rowHeight(row), yaw = side * (halfTurn - Math.atan2(z*.46,Math.abs(x)));
      boots(gallery,new THREE.Matrix4().makeRotationY(yaw).setPosition(x,y,z));
      this.guests.push({body,index:body.count++,x,y:y+.49,z,yaw,shoulder,chest:.47*torso,scale,phase:random()*Math.PI*2});
    }
    this.arms.count = this.guests.length*2;
  }

  update(t:number, cheer:number) {
    const {body,arm} = this;
    let i=0;
    for (const g of this.guests) {
      const p = g.phase;
      const wave = Math.max(cheer,Math.max(0,Math.sin(p+t*.76)*4-3));
      const beat = .5 + .5*Math.sin(t*(13+p*.56)+p*4);
      body.position.set(g.x,g.y,g.z);
      body.rotation.set(-.14 + Math.sin(t*2+p)*.045 + wave*.18*beat, g.yaw+.106*Math.sin(t+p),.058*Math.sin(t*1.36+p),'YXZ');
      body.scale.setScalar(g.scale);
      body.updateMatrix();
      g.body.setMatrixAt(g.index,body.matrix);
      for (const s of [-1,1]) {
        arm.position.set(g.shoulder*s,g.chest,0);
        const spread = Math.asin((g.shoulder-.05)/.38);
        arm.rotation.set(-.49 + wave*(.91+beat*.22),s*(spread-.18+wave*(.18-.52*beat)),0,'XYZ');
        arm.updateMatrix();
        this.arms.setMatrixAt(i++,arm.matrix.premultiply(body.matrix));
      }
    }
    this.arms.instanceMatrix.needsUpdate = true;
    for (const mesh of this.bodies.values()) mesh.instanceMatrix.needsUpdate = true;
  }
}
