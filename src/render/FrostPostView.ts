import { Color, InstancedMesh, MeshBasicMaterial, Object3D, type Camera } from 'three/webgpu';
import { GeoAcc,UNIT } from '../world/Geo';
import { frostContacts } from '../sim/FrostCrowd';
import { frostFlight } from '../sim/FrostFlight';
import type { Match } from '../sim/Match';
import { letters, type FrostPost } from '../core/FrostPost';

function envelope(){
  const g=new GeoAcc();
  g.box(0,0,0,.36,.25,.018,0x4c2723);
  g.box(0,0,.011,.327,.211,.021,new Color(1.38,1.09,.61));
  for(const side of [-1,1])g.box(.08*side,.049,.027,.205,.019,.012,0x923a2a,0,0,.62*side);
  g.prim(UNIT.cyl,0,-.013,.035,.073,.02,.073,0xa82e1e,Math.PI/2);
  return g.build();
}

/** Depth-tested seals appear only over nearby senders, or over the
 * intended recipient while carrying mail. No projection through walls. */
export class FrostPostView extends InstancedMesh<ReturnType<typeof envelope>,MeshBasicMaterial> {
  private readonly pose=new Object3D();
  constructor(){
    const material=new MeshBasicMaterial({vertexColors:true});
    super(envelope(),material,frostContacts.length);
    this.name='Frostfall · Winter Post';
    this.count=0;
    this.frustumCulled=false;
  }
  draw(camera:Camera,post:FrostPost|undefined,t:number,m?:Match){
    const eye=camera.position,recipient=post?.carrying&&letters[post.carrying].to;
    let count=0;
    const flight=m&&frostFlight(m);
    for(const original of frostContacts){
      const c=flight?.at(original)??original;
      if(recipient?recipient!==c.id:post?.delivered.includes(c.id))continue;
      const d=Math.hypot(eye.x-c.x,eye.z-c.z);
      if(d>17||Math.abs(eye.y-c.y)>3.7)continue;
      const p=this.pose;
      p.position.set(c.x,c.y+(flight?.state(c.id)==='hiding'?1.78:2.31)+.037*Math.sin(t*2.5+c.x),c.z);
      p.quaternion.copy(camera.quaternion);
      p.scale.setScalar(Math.min(1,(17-d)/4)*(.71+d*.027));
      p.updateMatrix();this.setMatrixAt(count++,p.matrix);
    }
    this.visible=count>0;
    this.count=count;
    if(count)this.instanceMatrix.needsUpdate=true;
  }
  override dispose(){
    this.material.dispose();
    return super.dispose();
  }
}
