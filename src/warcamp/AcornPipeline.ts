import { StandardDrawingPipeline, Vector3, type Camera, type Object3D, type PerspectiveCamera } from 'three/webgpu';
import { site } from './Places';

/** The Acorn has solid window panels, two continuous side walls, a roof
 * and a closed back. The only view of the street is through the west end.
 * Restrict CPU visibility only when every corner ray points into the hall.
 * Shadow maps, the depth buffer and the actual camera projection stay intact. */
export class AcornPipeline extends StandardDrawingPipeline {
  private readonly ray=new Vector3();
  private readonly hall=site('tavern');
  constructor(private readonly eye:PerspectiveCamera,private readonly floor:number,private readonly sunCamera?:Camera,
    private readonly restrictHall=true){
    super();
  }
  override isCulled(object:Object3D,camera:Camera){
    // PCF only draws casters. Skip the bounds test and render-list sort for
    // receivers, still traversing their children for independently cast shadows.
    if(camera===this.sunCamera && !object.castShadow)return true;
    return super.isCulled(object,camera);
  }
  override begin(camera:Camera,context:unknown){
    super.begin(camera,context);
    if(!this.restrictHall||camera!==this.eye)return;
    const {position:p,matrixWorld,projectionMatrixInverse}=this.eye;
    const depth=p.x-this.hall.x;
    if(depth<.55||depth>8.95||Math.abs(p.z-this.hall.z)>4.7||
      p.y<this.floor+.1||p.y>this.floor+3.9)return;
    for(let i=0;i<4;i++){
      this.ray.set(i&1?1:-1,i&2?1:-1,.5).applyMatrix4(projectionMatrixInverse);
      if(this.ray.transformDirection(matrixWorld).x<=.01)return;
    }
    // Three's plane 4 is the inward-facing far plane. The entire interior
    // fits inside 16 m from any eye above. Leave the near and side planes alone.
    const far=this._frustum.planes[4];
    far.constant=Math.min(far.constant,16-far.normal.dot(p));
  }
}
