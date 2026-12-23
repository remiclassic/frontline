import * as T from 'three/webgpu';
import { clamp, mulberry32, smoothstep, TAU } from '../core/math';
import { dropAltitude, MECH_BRAKE, MECH_DESCENT, type MechDrop } from '../sim/MechBay';
import { GeoAcc, UNIT } from '../world/Geo';
import { MAP } from '../world/Layout';
import type { Terrain } from '../world/Terrain';
import type { MechView } from './MechView';
import { LOOK } from './Look';

const up=new T.Vector3(0,1,0);
const gold=0xffad35, cream=0xffefb5, fire=0xff631d;
const random=mulberry32(5817);
const motes=Array.from({length:128},(_,i)=>{
  const a=i*2.399963+random()*.27;
  return {x:Math.cos(a),z:Math.sin(a),speed:random(),size:random(),delay:random(),lift:random()};
});

/** Soft additive spill even when bloom is off. */
function halo() {
  const pixels=new Uint8Array(64*64*4);
  for(let y=0;y<64;y++)for(let x=0;x<64;x++){
    const i=4*(x+y*64), r=Math.hypot(x-31.5,y-31.5)/32;
    pixels[i]=pixels[i+1]=pixels[i+2]=255;
    pixels[i+3]=255*Math.max(0,1-r)**3;
  }
  const map=new T.DataTexture(pixels,64,64);
  map.magFilter=map.minFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

function batch(name:string,shape:T.BufferGeometry,count:number,options:T.MeshBasicMaterialParameters={}) {
  const mesh=new T.InstancedMesh(shape,new T.MeshBasicMaterial(options),count);
  mesh.name='Mech drop · '+name;
  mesh.frustumCulled=false;
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.setColorAt(0,new T.Color());
  mesh.instanceColor!.setUsage(T.DynamicDrawUsage);
  return mesh;
}

/** One call per battle. Sample every effect from the same impact time as the
 * suspension, including on a paused frame or a backward seek in a film. */
export class MechDropView {
  readonly root=new T.Group();
  private ring=batch('Landing zone',new T.BoxGeometry(),192,{transparent:true,depthWrite:false});
  private sparks=batch('Embers',new T.OctahedronGeometry(.5),224);
  private dust=batch('Dust',new GeoAcc().prim(UNIT.ico,0,0,0,1,1,1,0xffffff,0,0,0,.52).build(),
    128,{vertexColors:true,transparent:true,depthWrite:false});
  private glow=batch('Heat',new T.PlaneGeometry(),24,{
    transparent:true,map:halo(),blending:T.AdditiveBlending,depthWrite:false,
  });
  private groups=[this.ring,this.sparks,this.dust,this.glow];
  private matrix=new T.Matrix4();
  private q=new T.Quaternion();
  private color=new T.Color();
  private scale=new T.Vector3();
  private pos=new T.Vector3();
  private dir=new T.Vector3();
  private anchor=new T.Vector3();
  private soil=MAP.weather.precip==='snow'?0xd9e2ee:MAP.weather.precip==='dust'?0xe3c18b:0xbe9c72;

  constructor(private terrain:Terrain) {
    this.root.name='Mech airdrop';
    this.glow.renderOrder=2;
    this.root.add(...this.groups);
  }

  dispose() {
    this.root.removeFromParent();
    this.glow.material.map?.dispose();
    for(const mesh of this.groups){
      mesh.dispose();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
  }

  private add(mesh:typeof this.sparks,x:number,y:number,z:number,w:number,h:number,depth:number,
              color:number,light=1,rotation?:T.Quaternion) {
    if(w<=0 || h<=0 || light<=0)return;
    this.matrix.compose(this.pos.set(x,y,z),rotation??this.q.identity(),this.scale.set(w,h,depth));
    mesh.setMatrixAt(mesh.count,this.matrix);
    mesh.setColorAt(mesh.count++,this.color.setHex(color).multiplyScalar(light));
  }

  /** Fit short spans of the signal and the wave to the actual hillside. */
  private band(site:MechDrop,r:number,width:number,turn:number,segmented:boolean) {
    let x=site.x+Math.cos(turn)*r,z=site.z+Math.sin(turn)*r,y=this.terrain.heightAt(x,z);
    for(let i=1;i<=80;i++){
      const a=turn+i*TAU/80, nx=site.x+Math.cos(a)*r,nz=site.z+Math.sin(a)*r;
      const ny=this.terrain.heightAt(nx,nz);
      if(!segmented || i%10<8){
        this.dir.set(nx-x,ny-y,nz-z);
        const length=this.dir.length();
        this.add(this.ring,(x+nx)/2,(y+ny)/2+.095,(z+nz)/2,width,length+.01,width*.52,
          segmented?gold:cream,segmented?1.4:1.85,this.q.setFromUnitVectors(up,this.dir.normalize()));
      }
      x=nx;y=ny;z=nz;
    }
  }

  update(site:MechDrop,t:number,rig:MechView|undefined,cam:T.Camera,quality:number,reduced:boolean) {
    this.root.visible=true;
    for(const mesh of this.groups)mesh.count=0;
    const {x,y,z}=site,age=t+MECH_DESCENT,alt=dropAltitude(t);
    const density=reduced?.28:clamp(quality,.5,1);
    const pulse=reduced?1:.88+.12*Math.cos(11*age);
    const signal=smoothstep(0,.22,age)*(1-smoothstep(-.48,-.06,t));
    const scale=rig?.widthScale??1;
    const heat=(px:number,py:number,pz:number,w:number,h:number,k:number)=>
      this.add(this.glow,px,py,pz,w,h,1,fire,k*(reduced?.32:1),cam.quaternion);

    if(signal){
      const r=2.5*scale*(.7+.3*signal);
      this.ring.material.opacity=signal*pulse;
      this.band(site,r,.112,site.yaw,true);
      this.band(site,r*.83,.044,site.yaw,false);
      for(let i=0;i<8;i++){
        const a=site.yaw+i*TAU/8,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
        const py=this.terrain.heightAt(px,pz);
        const h=signal*(i%2?.43:1.07)*pulse;
        this.add(this.sparks,px,py+h*.5,pz,.135,h,.135,cream,2);
        heat(px,py+.2,pz,1.6,2,signal);
      }
      // A flare leads the eye up to the frame. Extinguish it before the jets.
      const h=signal*Math.min(alt,34)*(1-smoothstep(-1.14,-MECH_BRAKE,t));
      this.add(this.sparks,x,y+h*.5,z,.082,h,.082,cream,2.2);
      heat(x,y+1,z,5,4,2*signal);
      heat(x,y+h*.33,z,1.8,h*2,signal*pulse);
      for(let i=0;i<32*density;i++){
        const p=motes[i], f=(age*.9+p.delay)%1,drift=r*(1-.66*f);
        const size=.07*signal*(1-f);
        this.add(this.sparks,x+drift*p.x,y+.1+f*3,z+drift*p.z,size,size*3,size,gold,2);
      }
    }

    if(rig && t<.17){
      const ignition=smoothstep(-MECH_BRAKE,-.57,t);
      const cutoff=1-smoothstep(-.04,.17,t);
      const brake=ignition*cutoff;
      const wake=1-smoothstep(-.81,-.42,t);
      for(const side of [-1,1] as const){
        if(wake){
          const p=rig.shoulderAnchor(side,this.anchor);
          const h=scale*wake*(8+side*Math.sin(t*19));
          this.add(this.sparks,p.x,p.y+h*.41,p.z,.37*wake,h,.37*wake,fire,2);
          this.add(this.sparks,p.x,p.y+h*.21,p.z,.42*wake,h*.57,.42*wake,cream,2);
          heat(p.x,p.y+1,p.z,4,11,2.4*wake);
        }
        const a=rig.jetAnchor(side,this.anchor);
        const length=Math.min(a.y-y+.18,(5.7+.36*Math.sin(t*60+side))*brake);
        const width=.78*scale*brake;
        const dx=side*.29*Math.cos(rig.root.rotation.y),dz=-side*.29*Math.sin(rig.root.rotation.y);
        this.q.setFromUnitVectors(up,this.dir.set(dx,-1,dz).normalize());
        this.add(this.sparks,a.x+dx*length*.42,a.y-length*.42,a.z+dz*length*.42,
          width,length,width,fire,2.1,this.q);
        this.add(this.sparks,a.x+dx*length*.27,a.y-length*.27,a.z+dz*length*.27,
          width*1.1,length*.64,width*1.1,cream,3,this.q);
        heat(a.x,a.y-.46*length,a.z,5*width,2.3*length,2.6);
        // Streaks slip up past the shoulders, reversing as the brakes fire.
        for(let i=0;i<34*density;i++){
          const p=motes[i],f=(p.delay+age*1.7)%1;
          const offset=(.36+f*1.35)*scale,sz=(1-f)*(.04+p.size*.11)*cutoff;
          const py=a.y+(1-ignition)*(2+f*13)-ignition*f*length;
          this.add(this.sparks,a.x+p.x*offset+dx*f,py,a.z+p.z*offset+dz*f,
            sz,sz*(5+11*p.lift),sz,p.size>.48?cream:gold,1.9);
        }
      }
    }

    if(t>=-.35){
      const wave=clamp(t/.55,0,1);
      if(t>=0 && wave<1){
        this.ring.material.opacity=(1-wave)*(reduced?.32:.93);
        const r=1+9*(1-(1-wave)**2);
        this.band(site,r,.24*(1-wave),0,false);
        this.band(site,r*.86,.12*(1-wave),.13,true);
        heat(x,y+.44,z,13,5,(1-smoothstep(.02,.32,t))*4);
      }
      // The fast ejecta lead a heavy, slower rolling skirt of dust.
      this.dust.material.opacity=.61*(1-smoothstep(.45,2.1,t));
      const daylight=1-.7*LOOK.night.value;
      for(let i=0;i<112*density;i++){
        const p=motes[i],wash=i%4===0;
        const u=t+(wash?.32:-.09*p.delay);
        if(u<0)continue;
        const r=(wash?1.38:.64)+(wash?3.9:7.4)*(.54+.57*p.speed)*(1-Math.exp(-u*(wash?2:3.7)));
        const px=x+r*p.x,pz=z+r*p.z,ground=this.terrain.heightAt(px,pz);
        const size=(wash?.93:2.36)*(.45+p.size*.68)*smoothstep(0,.24,u)*(1-smoothstep(.72,2.05,u));
        const h=size*(.42+.57*p.lift),warm=Math.max(0,1-Math.abs(t)*3);
        this.add(this.dust,px,ground+h*.21+u*p.lift*.51,pz,size*1.35,h,size,
          wash?0xe9dfcf:this.soil,(.69+p.size*.52)*daylight+warm*.5);
      }
      for(let i=0;i<118*density;i++){
        const p=motes[i],chip=i%3===0, u=t-.065*p.delay;
        if(u<0)continue;
        const speed=(chip?7:13)*(.41+.73*p.speed), rise=2+p.lift*(chip?7:9);
        const r=.4+speed*u,px=x+p.x*r,pz=z+p.z*r,py=y+.19+u*(rise-11*u);
        if(py<this.terrain.heightAt(px,pz))continue;
        const size=(chip?.17:.066)*(.4+p.size)*(1-smoothstep(.18,chip?1.1:.79,u));
        this.q.setFromUnitVectors(up,this.dir.set(p.x*speed,rise-22*u,p.z*speed).normalize());
        this.add(this.sparks,px,py,pz,size,size*(chip?1.45:6.8),size,
          chip?0x654a36:p.lift>.55?cream:gold,chip?daylight:2.6,this.q);
      }
    }
    for(const mesh of this.groups){
      mesh.visible=mesh.count>0;
      if(!mesh.visible)continue;
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor!.needsUpdate=true;
    }
  }
}
