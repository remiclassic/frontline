import * as THREE from 'three/webgpu';
import { clamp, mulberry32 } from '../core/math';
import type { Fighter, MeleeEvent } from '../sim/Melee';

// One draw for the whole court. Small sand chips have a ballistic path,
// while the pale strands behind a dodging fighter curl back into the air.
const segments=12, grains=120, wakes=10, strands=3;
const stride=6*segments;
const sand=new THREE.Color(0xffdb92), air=new THREE.Color(0xd1f9ff), gold=new THREE.Color(0xffed8f);
export class ArenaSteps {
  private next=0;
  private dust=Array.from({length:grains},()=>({x:0,z:0,vx:0,vy:0,vz:0,age:1,size:0}));
  private curls=Array.from({length:wakes},()=>({x:0,z:0,dx:0,dz:0,age:1,perfect:false}));
  private count=0;
  private random=mulberry32(583);
  private xyz=new THREE.BufferAttribute(new Float32Array((grains*3+wakes*strands*stride)*3),3);
  private rgba=new THREE.BufferAttribute(new Float32Array(this.xyz.count*4),4);
  readonly mesh=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshBasicMaterial({
    vertexColors:true,side:THREE.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,toneMapped:false
  }));
  constructor(){
    this.mesh.name='Sand and footwork';
    this.mesh.frustumCulled=this.mesh.visible=false;
    const g=this.mesh.geometry;
    g.setAttribute('position',this.xyz.setUsage(THREE.DynamicDrawUsage));
    g.setAttribute('color',this.rgba.setUsage(THREE.DynamicDrawUsage));
  }
  contact(e:MeleeEvent,roster:Fighter[]){
    const f=roster[e.source];
    if(e.kind==='evade'){
      this.curls[e.target].perfect=true;
      return;
    }
    if(e.kind==='dodge'){
      const arc=this.curls[f.id];
      arc.x=f.x;arc.z=f.z;arc.dx=f.dodgeX;arc.dz=f.dodgeZ;
      arc.age=0;arc.perfect=false;
      this.kick(f.x,f.z,-f.dodgeX,-f.dodgeZ,10);
    }else if(e.kind==='break'||e.kind==='ko'){
      this.kick(e.x,e.z,-Math.sin(f.yaw),-Math.cos(f.yaw),9);
    }
  }
  kick(x:number,z:number,dx:number,dz:number,n:number){
    for(let i=0;i<n;i++){
      const p=this.dust[this.next++%grains];
      const r=this.random()*6.28, c=Math.cos(r),s=Math.sin(r);
      p.x=x+c*.082;p.z=z+s*.082;
      p.vx=c*.56+dx*.69;p.vz=s*.56+dz*.69;
      p.vy=.88+this.random()*1.16;p.age=0;p.size=.017+this.random()*.027;
    }
  }
  private vertex(x:number,y:number,z:number,c:THREE.Color,a:number){
    this.xyz.setXYZ(this.count,x,y,z);
    this.rgba.setXYZW(this.count++,c.r,c.g,c.b,a);
  }
  update(dt:number,clear:boolean,roster:Fighter[],camera:THREE.Camera,first:boolean){
    this.count=0;
    const m=camera.matrixWorld.elements;
    for(const p of this.dust){
      if(clear)p.age=1;
      if(p.age>.4)continue;
      const t=p.age+=dt;
      const y=.025+(p.vy-5.2*t)*t;
      if(y<.01){p.age=1;continue;}
      const x=p.x+p.vx*t,z=p.z+p.vz*t,s=p.size*(1-.9*t);
      const opacity=.68*clamp(y*12,0,1);
      this.vertex(x-s*m[0],y,z-s*m[2],sand,0);
      this.vertex(x+s*m[0],y,z+s*m[2],sand,opacity);
      this.vertex(x,y+s*1.64,z,sand,opacity*.32);
    }
    for(let i=0;i<wakes;i++){
      const arc=this.curls[i],f=roster[i];
      if(clear||!f||!f.hp)arc.age=1;
      if(arc.age>.5)continue;
      const t=arc.age+=dt;
      const x=f.x-arc.x,z=f.z-arc.z;
      const intensity=(arc.perfect?.91:.46)*clamp((.46-t)/.22,0,1)*clamp(Math.hypot(x,z)*3,0,1);
      if(intensity<=0||(first&&i===0))continue;
      for(let j=0;j<strands;j++){
        const a=j===1?-1:1, h=.15+j*.238;
        const color=arc.perfect&&j!==1?gold:air;
        let lastX=0,lastY=0,lastZ=0,lastW=0;
        for(let k=0;k<=segments;k++){
          const u=k/segments,curve=Math.sin(u*Math.PI);
          const v=clamp(t*2.6-.34,0,.93),along=v+(.89-v)*u;
          const offset=a*(.19+.135*curve+.045*j);
          const px=arc.x+x*along-arc.dz*offset,pz=arc.z+z*along+arc.dx*offset;
          const py=h+curve*.126+u*u*.081+t*.19;
          const w=curve*intensity;
          if(k>0){
            this.vertex(lastX,lastY+lastW*.036,lastZ,color,0);
            this.vertex(lastX,lastY,lastZ,color,lastW);
            this.vertex(px,py,pz,color,w);
            this.vertex(px,py,pz,color,w);
            this.vertex(px,py+w*.036,pz,color,0);
            this.vertex(lastX,lastY+lastW*.036,lastZ,color,0);
          }
          lastX=px;lastY=py;lastZ=pz;lastW=w;
        }
      }
    }
    this.mesh.visible=this.count>0;
    if(!this.count)return;
    this.mesh.geometry.setDrawRange(0,this.count);
    this.xyz.needsUpdate=this.rgba.needsUpdate=true;
  }
  dispose(){
    this.mesh.removeFromParent();
    this.mesh.material.dispose();
    this.mesh.geometry.dispose();
  }
}
