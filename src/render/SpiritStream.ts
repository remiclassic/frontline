import * as T from 'three/webgpu';
import { attribute, cameraPosition, dot, length, smoothstep, uv, varying, vec2, vec3 } from 'three/tsl';
import { hash2, lerp, smoothstep as ease, TAU } from '../core/math';
import type { Terrain } from '../world/Terrain';
import type { VegLod } from './VegLod';
import { LOOK } from './Look';

const STREAMS=4, LIGHTS=60, STEPS=48;

/** The spirits follow terrain contours into the crown of a real tree.
 * Paths stay put when the observer moves. Only sample terrain on arrival. */
export class SpiritStream {
  private readonly paths=new Float32Array(STREAMS*(STEPS+1)*3);
  private readonly seeds=new Float32Array(STREAMS*LIGHTS*4);
  private readonly lights=new T.InstancedBufferAttribute(new Float32Array(STREAMS*LIGHTS*4),4);
  readonly mesh:T.Mesh<T.InstancedBufferGeometry,T.SpriteNodeMaterial>;

  constructor(){
    const g=new T.InstancedBufferGeometry(), quad=new T.PlaneGeometry();
    g.setIndex(quad.index);
    g.setAttribute('position',quad.attributes.position);
    g.setAttribute('uv',quad.attributes.uv);
    g.setAttribute('pilgrim',this.lights.setUsage(T.DynamicDrawUsage));
    g.instanceCount=STREAMS*LIGHTS;
    const m=new T.SpriteNodeMaterial({transparent:true,depthWrite:false,fog:false,
      blending:T.AdditiveBlending,side:T.FrontSide});
    const seed=attribute('pilgrim','vec4');
    const q=uv().mul(2).sub(1), disc=dot(q,q).oneMinus().max(0);
    const fade=smoothstep(2,6,length(seed.xyz.sub(cameraPosition))).mul(seed.w);
    m.positionNode=seed.xyz;
    m.scaleNode=vec2(1.18,1.18);
    m.colorNode=LOOK.bloomTint.mul(1.47).add(vec3(.65,.71,.83).mul(disc.pow(21)));
    m.opacityNode=varying(fade).mul(disc.pow(3).mul(.19).add(disc.pow(48).mul(2.1)));
    this.mesh=new T.Mesh(g,m);
    this.mesh.visible=this.mesh.frustumCulled=false;
    this.mesh.name='Spirit procession';
  }

  begin(eye:T.Vector3,forward:T.Vector3,terrain:Terrain,veg?:VegLod){
    let tx=eye.x+forward.x*36,tz=eye.z+forward.z*36,top=11,best=Infinity;
    for(const group of veg?.groups??[]){
      const type=group.meshes[0].userData.veg;
      if(group.levels.grass || !type || group.sphere.center.distanceTo(eye)>105+group.sphere.radius)continue;
      const elder=type==='elderFig'||type==='wisteria';
      for(let i=0;i<group.n;i++){
        const m=group.mats, x=m[i*16+12],z=m[i*16+14],dx=x-eye.x,dz=z-eye.z;
        const ahead=dx*forward.x+dz*forward.z, side=Math.abs(dx*forward.z-dz*forward.x);
        if(ahead<16||ahead>83||side>ahead*.82)continue;
        const score=Math.abs(38-ahead)+side*1.4-(elder?32:0);
        if(score<best){
          best=score;
          tx=x;tz=z;
          top=(type==='elderFig'?19:type==='wisteria'?10:7)*m[i*16+5];
        }
      }
    }
    for(let s=0;s<STREAMS;s++){
      for(let i=0;i<=STEPS;i++){
        const t=i/STEPS, twist=ease(.48,1,t), a=s*TAU/STREAMS+twist*TAU*1.18;
        const r=(1-t)*(16+Math.sin(10*t+s)*4);
        const side=Math.cos(a)*r+Math.sin(t*8+s*1.3)*7*(1-t);
        const ahead=12*(1-t)+Math.sin(a)*r;
        const x=lerp(eye.x,tx,t)-forward.z*side+forward.x*ahead;
        const z=lerp(eye.z,tz,t)+forward.x*side+forward.z*ahead;
        const y=Math.max(0,terrain.heightAt(x,z))+1.43+twist*top+Math.sin(9*t+s)*.6;
        this.paths.set([x,y,z],(s*(STEPS+1)+i)*3);
      }
    }
  }

  /** The advancing bloom uses the same lights and buffers as the spirits.
   * Concentrate pollen where the wave will meet the observer. */
  seedBloom(origin:T.Vector3,f:T.Vector3,terrain:Terrain){
    for(let i=0;i<STREAMS*LIGHTS;i++){
      const angle=(hash2(i,3,7)-.5)*(i%4?1.61:TAU);
      const radius=9+hash2(i,5,19)*(i%4?52:83);
      const side=Math.sin(angle)*radius,back=Math.cos(angle)*radius;
      const x=origin.x-f.x*back-f.z*side,z=origin.z-f.z*back+f.x*side;
      this.seeds.set([x,Math.max(0,terrain.heightAt(x,z)),z,radius],4*i);
    }
  }

  update(kind:string|null,t:number,strength:number){
    this.mesh.visible=kind==='spirits'||kind==='bloom';
    if(!this.mesh.visible)return;
    if(kind==='bloom'){
      const p=this.seeds;
      for(let i=0;i<STREAMS*LIGHTS;i++){
        const j=i*4, u=(LOOK.bloomWave.value.z-p[j+3]+10)/23;
        const alpha=ease(0,.33,u)*(1-ease(.44,1,u))*strength;
        this.lights.setXYZW(i,p[j]+u*2,p[j+1]+u*(2.5+Math.sin(i*19)),p[j+2]+Math.sin(i+u*6)*.45,alpha);
      }
      this.lights.needsUpdate=true;
      return;
    }
    const p=this.paths;
    for(let i=0;i<STREAMS*LIGHTS;i++){
      const s=Math.floor(i/LIGHTS);
      const f=(i*.618034+t*(1.11+.115*s))%1;
      const step=f*STEPS, k=Math.floor(step), a=(s*(STEPS+1)+k)*3;
      const ph=i*37+t*56, spread=.45+Math.sin(7*i)*.37;
      const alpha=ease(0,.1,f)*(1-ease(.87,1,f))*strength*(.8+.4*Math.cos(ph));
      this.lights.setXYZW(i,lerp(p[a],p[a+3],step-k)+Math.sin(ph)*spread,
        lerp(p[a+1],p[a+4],step-k)+Math.cos(ph*.76)*spread,
        lerp(p[a+2],p[a+5],step-k)+Math.sin(ph*.59)*spread,alpha);
    }
    this.lights.needsUpdate=true;
  }
}
