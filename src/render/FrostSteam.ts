import * as T from 'three/webgpu';
import { LOOK } from './Look';
import { frostFlues as stacks } from '../world/FrostFlues';

// Shared soft-edged density field. All the wisps use the same quad and
// source texture, rotated in the camera plane as they rise and disperse.
function vapour(){
  const n=96,texels=new Uint8Array(n*n*4);
  for(let i=0;i<n*n;i++){
    const x=(i%n+.5)*2/n-1,y=(Math.floor(i/n)+.5)*2/n-1;
    const a=Math.atan2(y,x),d=Math.hypot(x,y);
    const edge=.83+.065*Math.sin(5*a)+.062*Math.sin(7*a+1.6)+.031*Math.sin(17*a);
    const curl=.78+.16*Math.sin(16*x+3*Math.cos(10*y))+.06*Math.cos(38*y+4*Math.sin(20*x));
    const v=Math.max(0,1-d/edge);
    texels[i*4]=texels[i*4+1]=texels[i*4+2]=255;
    texels[i*4+3]=Math.round(255*curl*v*v*(3-2*v));
  }
  const tex=new T.DataTexture(texels,n,n);
  tex.magFilter=T.LinearFilter;
  tex.minFilter=T.LinearMipMapLinearFilter;
  tex.generateMipmaps=true;
  tex.needsUpdate=true;
  return tex;
}

// x, source height, z, rise in metres, width, colour
const vents=[
  [-4.86,9.74,108,5.6,2.1,0xc4b5a4],[4.86,9.74,108,5.4,2.2,0xd3c8c2],
  [-8.18,13.2,111.95,8.6,3.3,0x929398],[8.18,13.2,111.95,8.6,3.3,0x99989a],
  [55,9.9,-116,1.61,.98,0xffead1],[45,9.9,-128,1.66,1.2,0xffead1],
  [-240,8.04,43,2.91,1.75,0xd2dce6],[-249,8.04,-17,4,2.8,0xeedfcc],
  [5.5,8.04,-90,3.6,2.34,0xd0def0],[43,8.04,-145,4.5,2.99,0xdfdfe2],
  [-5.5,8.04,53,3.4,2.3,0xcdcfe0],[13,3.26,-17,3.2,3,0x99b5c8],
  [-11,3.26,-183,2.8,2.2,0x96abb5],[-263,3.18,24,2.7,2.1,0xbecedd],
];
const count=8;
const gusts=[
  [0,92],[49,59],[-54,20],[36,0],[0,-35],[86,-49],[0,-105],[51,-161],
  [102,-190],[-97,-175],[-49,-107],[-90,-225],[101,-234],[-200,24],
  [-244,18],[-245,-76],[-202,-53],[-188,100],[-135,48],[-147,-51],
];

/** One transparent draw for the visible heat sources. The clock stops
 * with the expedition and a static pose respects reduced motion. */
export class FrostSteam extends T.LOD{
  private readonly material=new T.MeshBasicMaterial({map:vapour(),transparent:true,opacity:.245,depthWrite:false});
  private readonly mist=new T.InstancedMesh(new T.PlaneGeometry(),this.material,(vents.length+stacks.length)*count+gusts.length*2);
  private readonly pose=new T.Object3D();
  private readonly tone=new T.Color();
  clock=0;
  storm=false;
  constructor(){
    super();
    this.mist.frustumCulled=false;
    this.mist.instanceMatrix.setUsage(T.DynamicDrawUsage);
    this.add(this.mist);
  }
  override update(camera:T.Camera){
    if(camera.type==='OrthographicCamera')return;
    const m=this.mist,p=this.pose,eye=camera.position;
    let n=0;
    if(LOOK.detail.value>.5)for(const [x,y,z,rise,width,tint] of vents){
      if((y<7)!==(eye.y<7.35))continue;
      const d=(x-eye.x)**2+(z-eye.z)**2;
      if(d>85**2)continue;
      const weight=Math.min(1,(85**2-d)/3000,d/6);
      this.tone.setHex(tint).multiplyScalar(1-LOOK.night.value*.77);
      for(let j=0;j<count;j++){
        const t=(this.clock*(rise>4?.17:.29)+j/count+Math.abs(z)*.0467)%1;
        const sway=3*t+x*.6+this.clock*.43;
        p.position.set(x+(t*t*.59+Math.sin(sway)*t*.22)*width,y+t*rise,z+Math.cos(sway)*t*.18*width);
        p.quaternion.copy(camera.quaternion);
        p.rotateZ(j*2.4+t*1.7);
        const s=width*(.39+t*1.72)*Math.min(1,9*t,3.4*(1-t))*weight;
        p.scale.set(s,s*1.2,1);
        p.updateMatrix();
        m.setMatrixAt(n,p.matrix);
        m.setColorAt(n++,this.tone);
      }
    }
    if(LOOK.detail.value>.5&&eye.y>7.35){
      // Wind drives the chimney plumes and snow streamers in the same direction.
      const wind=this.storm?2:1;
      this.tone.setHex(0x484451).multiplyScalar(1-LOOK.night.value*.8);
      for(const b of stacks){
        const d=(b.x-eye.x)**2+(b.z-eye.z)**2;
        if(d>210**2)continue;
        const w=Math.min(1,(210**2-d)/12000);
        for(let j=0;j<count;j++){
          const t=(this.clock*.083+j/count+Math.abs(b.z)*.081)%1;
          const drift=t*t*15*wind;
          p.position.set(b.x+drift,b.y+12*t,b.z-t*2+Math.sin(t*8+b.x)*.43);
          p.quaternion.copy(camera.quaternion);
          p.rotateZ(j*2.4+t*1.7);
          const s=(2.35+9.3*t)*Math.min(1,7*t,4.5*(1-t))*w;
          p.scale.set(s,s*1.25,1);
          p.updateMatrix();m.setMatrixAt(n,p.matrix);m.setColorAt(n++,this.tone);
        }
      }
      this.tone.setHex(0xd0def3).multiplyScalar(1-LOOK.night.value*.85);
      for(const [x,z] of gusts){
        const d=(x-eye.x)**2+(z-eye.z)**2;
        if(d>122**2)continue;
        for(let j=0;j<2;j++){
          const t=(this.clock*.123*wind+Math.abs(z)*.417+j*.49)%1;
          const swell=Math.sin(t*Math.PI)*Math.min(1,d/160,(122**2-d)/5000);
          p.position.set(x+(t-.5)*17,8.4+.67*t,z+j*1.2-t*1.5);
          p.quaternion.copy(camera.quaternion);
          p.scale.set(19*swell,wind*(1.87+1.3*j)*swell,1);
          p.updateMatrix();m.setMatrixAt(n,p.matrix);m.setColorAt(n++,this.tone);
        }
      }
    }
    m.count=n;m.visible=n>0;
    if(n){m.instanceMatrix.needsUpdate=true;m.instanceColor!.needsUpdate=true;}
  }
  dispose(){
    this.material.map?.dispose();
    this.material.dispose();
    this.mist.dispose();
  }
}
