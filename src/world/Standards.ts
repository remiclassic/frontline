import { lab } from '../render/LivingWorld';
import { windBanner } from '../render/Wind';
import * as THREE from 'three/webgpu';
import { positionGeometry, sin, time, uniform, vec3 } from 'three/tsl';
import { LOOK } from '../render/Look';

/** The hoist stays on its pole as the objective flag turns and short gusts curl the fly. */
export function flowingFlag(color:number,phase:number,pennant=false) {
  const g=new THREE.PlaneGeometry(2.32,1.29,14,6);
  const pos=g.attributes.position, uv=g.attributes.uv;
  for(let i=0;i<pos.count;i++) {
    const u=uv.getX(i), v=uv.getY(i);
    const fly=u**6;
    const notch=pennant?(.44-Math.abs(v-.5))*.86*fly:.051*fly*Math.sin(v*11);
    const width=pennant?.7-.43*u:.94+.06*Math.cos(4*u);
    pos.setXYZ(i,2.32*u-notch,(v-.5)*1.29*width-.138*u,.116*Math.sin(7*u)*u);
  }
  g.computeVertexNormals();
  g.computeBoundingSphere();
  g.boundingSphere!.radius+=.58;
  const mat=new THREE.MeshLambertNodeMaterial({color,side:THREE.DoubleSide,flatShading:true});
  // A phase literal creates a distinct shader program for each flag.
  // Keep all lab flags on the same pipeline, including the V6 side.
  const offset=lab?uniform(phase):phase;
  const x=positionGeometry.x;
  const wave=sin(x.mul(3.72).sub(time.mul(3.37)).add(offset).add(positionGeometry.y.mul(.39)));
  const slip=sin(x.mul(6.87).sub(time.mul(4.31)).add(offset));
  const sway=wave.mul(.14).add(slip.mul(.041)).mul(x).mul(LOOK.wind.clamp(.6,1.43)).mul(LOOK.windOn);
  const still=positionGeometry.add(vec3(0,sway.mul(.292),sway));
  mat.positionNode=lab?windBanner(still, x.mul(.16), offset):still;
  const mesh=new THREE.Mesh(g,mat);
  mesh.receiveShadow=true;
  return mesh;
}
