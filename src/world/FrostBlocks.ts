import { Box3, Frustum, LOD, Matrix4, Mesh, Vector3, type BufferGeometry, type Camera, type Object3D } from 'three/webgpu';
import { frostMetro, frostHollowMetro, frostGarageRamp } from './Frostfall';

// The street slab spans y=7.48..8. Allow a little overlap at the edges.
// A camera below the slab can only see the street through a ramp mouth.
const ramps=[...frostMetro,...frostHollowMetro,frostGarageRamp].map(({x,z},i)=>{
  const center=z+[ -1,1,-1,1,-1 ][i]*12.5;
  return new Box3(new Vector3(x-5,7.46,center-13),new Vector3(x+5,8.1,center+13));
});

/** The extremal projections of a box onto the deck occur at its corners.
 * Test the enclosing rectangle conservatively to retain both ramp edges. */
export function aboveRamp(eye:Vector3,b:Box3,hole:Box3){
  if(b.min.y<=7.48 || eye.y>=7.35)return true;
  const far=(7.48-eye.y)/(b.min.y-eye.y),near=(7.48-eye.y)/(b.max.y-eye.y);
  const x0=b.min.x-eye.x,x1=b.max.x-eye.x,z0=b.min.z-eye.z,z1=b.max.z-eye.z;
  return eye.x+Math.min(x0*near,x0*far)<=hole.max.x && eye.x+Math.max(x1*near,x1*far)>=hole.min.x
    && eye.z+Math.min(z0*near,z0*far)<=hole.max.z && eye.z+Math.max(z1*near,z1*far)>=hole.min.z;
}

/** One update before the render list is built, including paused cameras.
 * The distance culler still owns ordinary above-ground visibility. */
export class FrostBlocks extends LOD {
  readonly detail:BufferGeometry[]=[];
  private readonly surface:{mesh:Mesh;box:Box3;hidden:boolean}[]=[];
  private readonly clip=new Matrix4();
  private readonly frustum=new Frustum();
  private readonly holes:Box3[]=[];
  private below=false;
  constructor(private readonly quality:{r:{mid:number}}){
    super();
    this.name='Frostfall · street detail';
  }
  index(group:Object3D){
    for(const mesh of group.children){
      if(!(mesh instanceof Mesh)||'isInstancedMesh' in mesh||!mesh.visible)continue;
      const geo=mesh.geometry;
      if(!geo.boundingBox)geo.computeBoundingBox();
      mesh.updateMatrixWorld();
      const box=geo.boundingBox!.clone().applyMatrix4(mesh.matrixWorld);
      if(box.min.y>7.48)this.surface.push({mesh,box,hidden:false});
    }
  }
  override update(camera:Camera){
    if(camera.type==='OrthographicCamera')return;
    const eye=camera.position,near=12+this.quality.r.mid*.24,mid=24+this.quality.r.mid*.59;
    const below=eye.y<7.35;
    if(below){
      this.clip.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
      this.frustum.setFromProjectionMatrix(this.clip,camera.coordinateSystem);
      this.holes.length=0;
      for(const hole of ramps){
        if((eye.x< -150)!==(hole.max.x< -150))continue;
        if(this.frustum.intersectsBox(hole))this.holes.push(hole);
      }
    }
    if(below||this.below){
      for(const entry of this.surface){
        let show=!below;
        for(let i=0;!show&&i<this.holes.length;i++)show=aboveRamp(eye,entry.box,this.holes[i]);
        if(!show||entry.hidden)entry.mesh.visible=show;
        entry.hidden=!show;
      }
      this.below=below;
    }
    // Using bounds instead of sphere radii stops a tall tower keeping a
    // whole block at full resolution. No geometry is reallocated on a turn.
    for(const geo of this.detail){
      const d=geo.boundingBox!.distanceToPoint(eye);
      const band=d<near?2:d<mid?1:0;
      geo.setDrawRange(0,geo.userData.ranges[band]);
    }
  }
}
