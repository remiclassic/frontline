import * as T from 'three/webgpu';
import {release} from '../world/Geo';

type Kind='halo'|'beam'|'window'|'shade';

/** Premade falloffs for photographed shafts, window frames and cutwork
 * shadows. UV zero at the narrow end gives the lights a physical source. */
function mask(kind:Kind){
  const n=128,rgba=new Uint8Array(n*n*4);
  const smooth=(v:number)=>{const t=Math.min(1,Math.max(0,v));return t*t*(3-2*t);};
  for(let i=0;i<n*n;i++){
    const u=2*(i%n+.5)/n-1,v=(Math.floor(i/n)+.5)/n,y=2*v-1;
    const r=Math.hypot(u,y),edge=Math.max(0,1-r);
    let power=0;
    if(kind==='halo'){
      // Soft aureole and a very short diffraction star on point sources.
      const streak=Math.exp(-Math.abs(y)*102)*.21+Math.exp(-Math.abs(u)*83)*.053;
      power=Math.min(1,edge**3.1*.74+edge**14*.33+streak*edge**1.42);
    }else if(kind==='beam'){
      const a=u/(.074+v*.926);
      const streak=.84+.09*Math.cos(a*48)+.037*Math.sin(a*113)+.067*Math.cos(a*11);
      power=streak*smooth((1-Math.abs(a))*2.1)*smooth((1-v)*2.4)*
        smooth(v*72)*(.74+.26*Math.exp(-a*a*44))*(1-.38*v);
    }else if(kind==='window'){
      const border=smooth((1-Math.abs(y))*12)*smooth((1-Math.abs(u))*14);
      const mullion=smooth((Math.abs(u)-.022)*35)*smooth((Math.abs(y-.26)-.034)*41);
      const slats=.89+.063*Math.cos(49*y)+.041*Math.cos(36*u);
      power=border*mullion*(.51+.39*v+.057*Math.cos(13*u))*slats;
    }else{
      const stripe=.36+.64*smooth((Math.abs(Math.cos((u-.1*y)*16))-.63)*8);
      power=smooth(2.7*edge)*stripe;
    }
    rgba.fill(255,i*4,i*4+3);
    rgba[i*4+3]=Math.round(255*power);
  }
  const map=new T.DataTexture(rgba,n,n);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipMapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function layer(kind:Kind,n:number){
  const dark=kind==='shade';
  const mat=new T.MeshBasicMaterial({map:mask(kind),depthWrite:false,transparent:true,fog:false,
    side:T.DoubleSide,forceSinglePass:true,blending:dark?T.NormalBlending:T.AdditiveBlending});
  const mesh=new T.InstancedMesh(new T.PlaneGeometry(),mat,n);
  mesh.name='Frostfall · '+kind;
  mesh.frustumCulled=false;
  mesh.renderOrder=dark?4:kind==='halo'?8:7;
  mesh.count=0;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  return mesh;
}
type Batch=ReturnType<typeof layer>;

/** Four bounded instanced draws for all the outdoor lights. Depth
 * testing lets window frames, corners and the crowd break the shafts. */
export class NightLight {
  private readonly halo=layer('halo',520);
  private readonly shaft=layer('beam',92);
  private readonly glass=layer('window',184);
  private readonly shadow=layer('shade',48);
  private readonly meshes=[this.halo,this.shaft,this.glass,this.shadow];
  private readonly tint=new T.Color();
  private readonly m=new T.Matrix4();
  private readonly u=new T.Vector3();
  private readonly v=new T.Vector3();
  private readonly w=new T.Vector3();
  private readonly p=new T.Vector3();
  private readonly forward=new T.Vector3();
  private readonly right=new T.Vector3();
  private readonly up=new T.Vector3();
  private horizontal=1;
  private vertical=1;
  private readonly eye=new T.Vector3();
  private readonly billboard=new T.Matrix4();
  private readonly root=new T.Group();
  constructor(parent:T.Group){
    this.root.name='Frostfall · nightfall';
    this.root.add(...this.meshes);parent.add(this.root);
  }
  begin(camera:T.Camera,strength:number){
    this.root.visible=strength>.004;
    this.eye.copy(camera.position);
    this.billboard.makeRotationFromQuaternion(camera.quaternion);
    this.forward.set(0,0,-1).applyQuaternion(camera.quaternion);
    this.right.set(1,0,0).applyQuaternion(camera.quaternion);
    this.up.set(0,1,0).applyQuaternion(camera.quaternion);
    this.horizontal=1/Math.abs(camera.projectionMatrix.elements[0]);
    this.vertical=1/Math.abs(camera.projectionMatrix.elements[5]);
    for(const mesh of this.meshes){
      mesh.count=0;
      mesh.material.opacity=strength*(mesh===this.shadow?.44:1);
    }
  }
  /** A padded frustum rejects whole groups behind and beside the viewer.
   * Return a squared-distance fade so there is no pop at the last span. */
  fade(x:number,y:number,z:number,range:number,radius=5){
    const p=this.p.set(x,y,z).sub(this.eye),d=p.lengthSq(),depth=p.dot(this.forward);
    if(d>=range*range||depth<-radius)return 0;
    if(Math.abs(p.dot(this.right))>(depth+radius)*this.horizontal+radius||
      Math.abs(p.dot(this.up))>(depth+radius)*this.vertical+radius)return 0;
    return Math.min(1,(1-d/(range*range))*2.13);
  }
  private paint(batch:Batch,x:number,y:number,z:number,color:number,k:number){
    if(k<.002||batch.count>=batch.instanceMatrix.count)return;
    const i=batch.count++;
    batch.setMatrixAt(i,this.m.setPosition(x,y,z));
    batch.setColorAt(i,this.tint.setHex(color).multiplyScalar(k));
  }
  glow(x:number,y:number,z:number,w:number,h:number,color:number,k:number){
    // So passing close to a lamp never covers the field of view.
    const q=this.p.set(x,y,z).distanceToSquared(this.eye);
    if(q<.15)return;
    this.m.copy(this.billboard).scale(this.v.set(w,h,1));
    this.paint(this.halo,x,y,z,color,k*Math.min(1,q/(w*h*.24)));
  }
  plane(x:number,y:number,z:number,w:number,h:number,axis:'x'|'z'|'y',color:number,k:number,
    type:'lit'|'pane'|'shadow'='lit',angle=0){
    if(axis==='y'){
      const c=Math.cos(angle),s=Math.sin(angle);
      this.m.makeBasis(this.u.set(c*w,0,-s*w),this.v.set(-s*h,0,-c*h),this.w.set(0,1,0));
    }else{
      this.m.makeBasis(this.u.set(axis==='x'?0:w,0,axis==='x'?-w:0),
        this.v.set(0,h,0),this.w.set(axis==='x'?1:0,0,axis==='x'?0:1));
    }
    this.paint(type==='lit'?this.halo:type==='shadow'?this.shadow:this.glass,x,y,z,color,k);
  }
  beam(x:number,y:number,z:number,dx:number,dy:number,dz:number,width:number,color:number,k:number){
    const mid=this.p.set(x+dx*.5,y+dy*.5,z+dz*.5);
    this.v.set(dx,dy,dz);
    this.w.subVectors(this.eye,mid);
    this.u.crossVectors(this.w,this.v);
    const cross=this.u.lengthSq();
    if(cross<.001)return;
    // Along the shaft, fade instead of presenting a bright full-screen card.
    const fall=Math.min(1,Math.sqrt(cross/this.v.lengthSq())/(width*.43));
    this.u.multiplyScalar(width/Math.sqrt(cross));
    this.w.crossVectors(this.u,this.v).normalize();
    this.m.makeBasis(this.u,this.v,this.w);
    this.paint(this.shaft,mid.x,mid.y,mid.z,color,k*fall);
  }
  end(){
    for(const mesh of this.meshes){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      // Only the compacted prefix changed. Skip unused buffers on low tier.
      for(const attr of [mesh.instanceMatrix,mesh.instanceColor!]){
        attr.clearUpdateRanges();
        attr.addUpdateRange(0,attr.itemSize*mesh.count);
        attr.needsUpdate=true;
      }
    }
  }
  dispose(){
    release(this.root);this.root.removeFromParent();
    for(const mesh of this.meshes){
      mesh.geometry.dispose();mesh.material.map?.dispose();mesh.material.dispose();mesh.dispose();
    }
  }
}
