import * as T from 'three/webgpu';
import { TAU } from '../core/math';

// Soft light also reads when post-processing and bloom are turned off.
function falloff() {
  const data=new Uint8Array(64*64*4).fill(255);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++) {
    const r=Math.hypot(x-31.5,y-31.5)/32;
    data[4*(y*64+x)+3]=Math.round(255*Math.max(0,1-r*r)**3);
  }
  const map=new T.DataTexture(data,64,64);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

/** All geometry is transient. Reuse the same buffers and upload only the
 * occupied prefix, with one draw for solid colour and one for soft light. */
class Layer {
  readonly mesh:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>;
  private position:T.BufferAttribute;
  private color:T.BufferAttribute;
  count=0;
  private origin?:T.Vector3;
  private radius=1;
  private height=1;
  private opacity=1;

  place(origin?:T.Vector3,radius=1,height=1,opacity=1){
    this.origin=origin;
    this.radius=radius;
    this.height=height;
    this.opacity=opacity;
  }

  constructor(scene:T.Scene,name:string,capacity:number,glow=false) {
    const geometry=new T.BufferGeometry(),indices:number[]=[];
    this.position=new T.BufferAttribute(new Float32Array(capacity*12),3).setUsage(T.DynamicDrawUsage);
    this.color=new T.BufferAttribute(new Float32Array(capacity*16),4).setUsage(T.DynamicDrawUsage);
    for(let i=0;i<capacity*4;i+=4)indices.push(i,i+1,i+2,i+2,i+1,i+3);
    geometry.setAttribute('position',this.position).setAttribute('color',this.color).setIndex(indices);
    if(glow) {
      const uv=new Float32Array(capacity*8);
      for(let i=0;i<uv.length;i+=8)uv.set([0,0,1,0,0,1,1,1],i);
      geometry.setAttribute('uv',new T.BufferAttribute(uv,2));
    }
    const material=new T.MeshBasicMaterial({
      vertexColors:true, transparent:true, depthWrite:false, side:T.DoubleSide, forceSinglePass:true,
      map:glow?falloff():null, blending:glow?T.AdditiveBlending:T.NormalBlending
    });
    this.mesh=new T.Mesh(geometry,material);
    this.mesh.renderOrder=glow?5:4;
    this.mesh.visible=this.mesh.frustumCulled=false;
    this.mesh.name=name;
    scene.add(this.mesh);
  }

  put(x:number,y:number,z:number,c:T.Color,alpha:number) {
    if(this.count>=this.position.count)return;
    if(this.origin){
      x=this.origin.x+x*this.radius;
      y=this.origin.y+y*this.height;
      z=this.origin.z+z*this.radius;
      alpha*=this.opacity;
    }
    this.position.setXYZ(this.count,x,y,z);
    this.color.setXYZW(this.count++,c.r,c.g,c.b,alpha);
  }

  finish() {
    this.mesh.visible=this.count>0;
    this.mesh.geometry.setDrawRange(0,this.count/4*6);
    if(!this.count)return;
    for(const buffer of [this.position,this.color]){
      buffer.clearUpdateRanges();
      buffer.addUpdateRange(0,this.count*buffer.itemSize);
      buffer.needsUpdate=true;
    }
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    this.mesh.material.map?.dispose();
    this.mesh.material.dispose();
  }
}

export class PowerArt {
  private ink:Layer;
  private light:Layer;
  private tint=new T.Color();
  private axis=new T.Vector3();
  private offset=new T.Vector3();
  readonly right=new T.Vector3();
  readonly up=new T.Vector3();
  readonly forward=new T.Vector3();

  constructor(scene:T.Scene,name='Field powers',quads=2400,glows=192) {
    this.ink=new Layer(scene,name,quads);
    this.light=new Layer(scene,name+' · light',glows,true);
  }
  place(origin?:T.Vector3,radius=1,height=1,opacity=1){
    this.ink.place(origin,radius,height,opacity);
    this.light.place(origin,radius,height,opacity);
  }
  begin(cam:T.Camera) {
    this.ink.count=this.light.count=0;
    this.right.set(1,0,0).applyQuaternion(cam.quaternion);
    this.up.set(0,1,0).applyQuaternion(cam.quaternion);
    this.forward.set(0,0,-1).applyQuaternion(cam.quaternion);
  }
  finish() { this.ink.finish(); this.light.finish(); }
  clear() { this.ink.count=this.light.count=0; this.finish(); }
  dispose() { this.ink.dispose(); this.light.dispose(); }
  tone(hex:number,light=1) { this.tint.setHex(hex).multiplyScalar(light); }
  vertex(x:number,y:number,z:number,alpha:number) { this.ink.put(x,y,z,this.tint,alpha); }
  point(p:T.Vector3,alpha:number) { this.vertex(p.x,p.y,p.z,alpha); }

  triangle(a:T.Vector3,b:T.Vector3,c:T.Vector3,alpha:number) {
    this.point(a,alpha); this.point(b,alpha); this.point(c,alpha); this.point(c,alpha);
  }
  /** Billboard strip. Widths are measured from the centre to each edge. */
  beam(a:T.Vector3,b:T.Vector3,w1:number,w2:number,opacity:number) {
    const n=this.axis.subVectors(b,a).cross(this.forward).normalize();
    this.vertex(a.x-n.x*w1,a.y-n.y*w1,a.z-n.z*w1,opacity);
    this.vertex(a.x+n.x*w1,a.y+n.y*w1,a.z+n.z*w1,opacity);
    this.vertex(b.x-n.x*w2,b.y-n.y*w2,b.z-n.z*w2,opacity);
    this.vertex(b.x+n.x*w2,b.y+n.y*w2,b.z+n.z*w2,opacity);
  }
  halo(p:T.Vector3,w:number,h:number,opacity:number) {
    const x=this.axis.copy(this.right).multiplyScalar(w*.5),y=this.offset.copy(this.up).multiplyScalar(h*.5);
    this.light.put(p.x-x.x-y.x,p.y-x.y-y.y,p.z-x.z-y.z,this.tint,opacity);
    this.light.put(p.x+x.x-y.x,p.y+x.y-y.y,p.z+x.z-y.z,this.tint,opacity);
    this.light.put(p.x-x.x+y.x,p.y-x.y+y.y,p.z-x.z+y.z,this.tint,opacity);
    this.light.put(p.x+x.x+y.x,p.y+x.y+y.y,p.z+x.z+y.z,this.tint,opacity);
  }
  glint(p:T.Vector3,size:number,alpha:number) {
    this.halo(p,size*3,size*3,alpha*.34);
    for(let i=0;i<2;i++){
      const a=this.axis.copy(i?this.right:this.up).multiplyScalar(i?size*.72:size);
      const b=this.offset.copy(i?this.up:this.right).multiplyScalar(size*.14);
      this.vertex(p.x-a.x,p.y-a.y,p.z-a.z,0);
      this.vertex(p.x-b.x,p.y-b.y,p.z-b.z,alpha);
      this.vertex(p.x+b.x,p.y+b.y,p.z+b.z,alpha);
      this.vertex(p.x+a.x,p.y+a.y,p.z+a.z,0);
    }
  }
  ring(p:T.Vector3,r:number,width:number,alpha:number,tilt=0,steps=40) {
    const c=Math.cos(tilt),s=Math.sin(tilt),inner=Math.max(0,r-width);
    let x=1,y=0,z=0;
    for(let i=1;i<=steps;i++){
      const a=TAU*i/steps,nx=Math.cos(a),ny=Math.sin(a)*s,nz=Math.sin(a)*c;
      this.vertex(p.x+x*r,p.y+y*r,p.z+z*r,alpha);
      this.vertex(p.x+x*inner,p.y+y*inner,p.z+z*inner,.06*alpha);
      this.vertex(p.x+nx*r,p.y+ny*r,p.z+nz*r,alpha);
      this.vertex(p.x+nx*inner,p.y+ny*inner,p.z+nz*inner,.06*alpha);
      x=nx;y=ny;z=nz;
    }
  }
}
