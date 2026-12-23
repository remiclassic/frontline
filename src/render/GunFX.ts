import * as T from 'three/webgpu';
import { gunProfile, surfaces, type Surface } from '../world/GunSurfaces';

const textures=new Map<string,T.Texture>();
const geometry=new Map<string,T.BufferGeometry>();
const path=import.meta.env.BASE_URL+'gunfx/';
let loading=false;
function texture(name:string){
  let map=textures.get(name);
  if(!map){
    map=new T.TextureLoader().load(path+name+'.webp');
    if(name.includes('basecolor'))map.colorSpace=T.SRGBColorSpace;
    textures.set(name,map);
  }
  return map;
}
// Shared across world, studio and view layers. No filesystem or DOM dependency in simulations.
function preload(){
  if(loading||typeof document==='undefined'||typeof document.createElementNS!=='function')return;
  loading=true;
  for(const group of ['ar','pistol','smg','sniper','shotgun'])
    for(let i=1;i<=(group==='shotgun'?2:3);i++)texture('muzzle_'+group+'_0'+i+'_3x3');
  for(const name of ['smokepuff_06','flare_01','watersplash_1','sg_shell_basecolor','basic_shells_basecolor'])texture(name);
  fetch(path+'meshes.json').then(r=>r.json()).then((meshes:Record<string,{p:number[],uv:number[]}>)=>{
    for(const [name,{p,uv}] of Object.entries(meshes)){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      if(uv.length)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
      g.computeVertexNormals();
      geometry.set(name,g);
    }
  }).catch(()=>console.warn('GunFX geometry unavailable'));
}

class Pool<O extends T.Object3D>{
  private entries:{o:O,age:number,life:number,tick:(o:O,t:number)=>void}[]=[];
  private next=0;
  constructor(private root:T.Object3D,private max:number,private create:()=>O){}
  play(life:number,tick:(o:O,t:number)=>void){
    let entry=this.entries.find(e=>!e.o.visible);
    if(!entry&&this.entries.length<this.max){
      const o=this.create();
      this.root.add(o);
      entry={o,age:0,life,tick};
      this.entries.push(entry);
    }
    if(!entry)entry=this.entries[this.next++%this.max];
    entry.age=0;entry.life=life;entry.tick=tick;
    entry.o.visible=true;tick(entry.o,0);
  }
  update(dt:number){
    for(const e of this.entries)if(e.o.visible){
      e.age+=dt;
      if(e.age>=e.life)e.o.visible=false;
      else e.tick(e.o,e.age);
    }
  }
  dispose(){
    for(const {o} of this.entries){
      o.removeFromParent();
      if(o instanceof T.Sprite||o instanceof T.Mesh){
        if(o instanceof T.Sprite)o.material.map?.dispose();
        o.material.dispose();
      }
    }
    this.entries.length=0;
  }
}
const plane:T.BufferGeometry=new T.PlaneGeometry();
const up=new T.Vector3(0,1,0),front=new T.Vector3(0,0,1);
const jitter=()=>Math.random()*2-1;
function tile(o:T.Sprite,source:T.Texture,n:number,i:number){
  if(o.material.map?.source!==source.source){
    o.material.map?.dispose();
    o.material.map=source.clone();
    o.material.needsUpdate=true;
  }
  const a=o.material.map!;
  a.repeat.set(1/n,1/n);
  a.offset.set(i%n/n,1-(Math.floor(i/n)+1)/n);
}

// The view layer composites as scene * (1 - overlay.a) + overlay.rgb.
// Add light without adding coverage, even for RGB-only flare textures.
function additiveSprite(){
  return new T.Sprite(new T.SpriteMaterial({
    transparent:true,depthWrite:false,blending:T.CustomBlending,
    blendEquation:T.AddEquation,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,
    blendEquationAlpha:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
  }));
}

export class GunFX {
  readonly root=new T.Group();
  private light?:T.PointLight;
  private heat=0;
  private last='';
  private flashes=new Pool(this.root,12,additiveSprite);
  private smoke=new Pool(this.root,18,additiveSprite);
  private solids=new Pool(this.root,36,()=>new T.Mesh(plane,new T.MeshStandardMaterial({side:T.DoubleSide})));
  private marks=new Pool(this.root,32,()=>new T.Mesh(plane,new T.MeshBasicMaterial({transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3})));
  private pools=[this.flashes,this.smoke,this.solids,this.marks];
  constructor(parent:T.Object3D,private view=false){
    this.root.name='GunFX';parent.add(this.root);preload();
    if(view){this.light=new T.PointLight(0xffa050,0,1.3);this.root.add(this.light);}
  }
  update(dt:number){
    for(const pool of this.pools)pool.update(dt);
    if(this.light)this.light.intensity=Math.max(0,this.light.intensity-dt*10);
    this.heat=Math.max(0,this.heat-dt*2);
  }
  clear(){this.update(100);this.last='';}
  dispose(){for(const pool of this.pools)pool.dispose();this.root.removeFromParent();}
  private puff(p:T.Vector3,scale:number,life:number,color:number,opacity:number){
    const map=textures.get('smokepuff_06');
    if(!map?.image)return;
    const drift=jitter(),spin=jitter()*3;
    this.smoke.play(life,(o,t)=>{
      const age=t/life;
      tile(o,map,8,Math.floor(age*64));
      o.position.copy(p);o.position.x+=drift*t*scale*.38;o.position.y+=t*scale*.6;
      o.scale.setScalar(scale*(.42+age*1.55));
      o.material.rotation=spin+t*.65;o.material.opacity=opacity*(1-age);
      o.material.color.setHex(color);
    });
  }
  fire(id:string,p:T.Vector3,yaw:number,quiet:boolean,ads=0,detail=true){
    const profile=gunProfile(id);
    if(!profile)return false;
    const {atlas,variant,shell,size,tint}=profile;
    const map=textures.get('muzzle_'+atlas+'_0'+variant+'_3x3');
    if(!map?.image)return false;
    const width=size*(this.view?1:1.36)*(1-.48*ads)*(quiet?.52:1);
    const start=Math.floor(Math.random()*3)*3;
    this.flashes.play(quiet?.028:.05,(o,t)=>{
      tile(o,map,3,start+Math.min(2,Math.floor(t*60)));
      o.position.copy(p);o.scale.setScalar(width*(1-6*t));
      o.material.color.setHex(tint).multiplyScalar(quiet?.72:1.9);
      o.material.opacity=1-t*10;
    });
    if(quiet)return true;
    if(this.light){
      this.light.position.copy(p);this.light.position.y+=.08;this.light.position.z+=.09;
      this.light.color.setHex(tint);this.light.intensity=.39;
    }
    if(!detail)return true;
    if(this.view){
      if(this.last!==id)this.heat=0;
      this.last=id;this.heat=Math.min(7,this.heat+1);
    }
    const hot=this.heat>4;
    this.puff(p,size*(hot?1.3:.86),hot?1.52:.86,0xe5e2dc,(hot?.62:.43)*(1-.65*ads));
    const flare=textures.get('flare_01');
    if(flare?.image)this.flashes.play(.047,(o,t)=>{
      tile(o,flare,1,0);o.position.copy(p);o.scale.setScalar(width*1.54);
      o.material.color.setHex(tint);o.material.opacity=.35*(1-t/.047);
    });
    const geo=geometry.get('GunShells_'+shell);
    if(!geo)return true;
    const brass=texture((shell==='SG'?'sg':'basic')+'_shells_basecolor');
    const a=Math.cos(yaw),b=Math.sin(yaw),speed=.73+.12*jitter(),spin=21+6*jitter();
    const origin=this.view?p.clone().multiplyScalar(.51):p.clone().add(new T.Vector3(.38*b,0,.38*a));
    this.solids.play(this.view?.43:.7,(o,t)=>{
      if(!t){
        o.geometry=geo;o.material.map=brass;o.material.color.setHex(0xffe2ad);
        o.material.metalness=.24;o.material.roughness=.36;o.material.needsUpdate=true;
        o.scale.setScalar(shell==='HandGun'||shell==='SMG'?.034:shell==='SG'?.07:.052);
      }
      const side=.075+t*speed*(this.view?1:2);
      o.position.set(origin.x+a*side,origin.y-.045+t*(1.18-t*3.9),origin.z-b*side+.03+t*.08);
      o.rotation.set(t*spin,yaw+t*17,t*24);
    });
    return true;
  }
  impact(surface:Surface,p:T.Vector3,normal:T.Vector3,quality:number,stationary:boolean){
    const [color,kind]=surfaces[surface];
    const n=normal.lengthSq()>.01?normal.clone().normalize():up;
    const count=quality<.55?1:quality<.9?3:5;
    const stone=kind==='RockShard'||kind==='CementShard_Shard_';
    const powder=stone||kind==='dust';
    const splash=textures.get('watersplash_1');
    if(surface==='water'&&splash?.image){
      this.smoke.play(.56,(o,t)=>{
        tile(o,splash,8,Math.floor(t/.56*64));
        o.position.copy(p);o.position.y+=.21;
        o.scale.setScalar(quality>.55?1.35:.76);
        o.material.rotation=0;o.material.opacity=.78*(1-t/.56);
        o.material.color.setHex(0xacdeff);
      });
    }else if(kind!=='soft')this.puff(p,powder?.95:.56,powder?.85:.46,color,kind==='spark'?.42:.82);
    const variants=kind==='Glass_shard'?4:kind==='CementShard_Shard_'?6:5;
    if(quality>.35)for(let i=0;i<count;i++){
      const geo=geometry.get(kind+'0'+(1+Math.floor(Math.random()*variants)));
      if(!geo)break;
      const v=new T.Vector3(jitter()*1.4,1.6+jitter(),jitter()*1.4).addScaledVector(n,1.7);
      const size=.045+Math.random()*.069;
      this.solids.play(.55,(o,t)=>{
        if(!t){
          o.geometry=geo;o.material.map=null;o.material.color.setHex(color);
          o.material.metalness=0;o.material.roughness=.82;o.material.needsUpdate=true;
        }
        o.position.copy(p).addScaledVector(v,t);o.position.y-=5*t*t;
        o.rotation.set(t*19,v.y+t*12,t*16);o.scale.setScalar(size*(1-t*t*3.3));
      });
    }
    if(!stationary||!loading||kind==='soft'||kind==='drop'||surface==='glass')return;
    const group=kind==='spark'?'metal':stone?'concrete':'ground';
    const variant=group==='ground'?2+Math.floor(Math.random()*2):1+Math.floor(Math.random()*3);
    const decal=texture(group+'_decal_basecolor_'+variant);
    const roll=Math.random()*6.28;
    this.marks.play(16,(o,t)=>{
      if(!t){
        o.position.copy(p).addScaledVector(n,.008);
        o.quaternion.setFromUnitVectors(front,n);o.rotateZ(roll);
        o.material.map=decal;o.material.needsUpdate=true;
        o.material.color.setHex(color).lerp(new T.Color(0xffffff),.5);
        o.scale.setScalar(powder?.34:.23);
      }
      o.material.visible=!!decal.image;
      o.material.opacity=Math.min(1,16-t);
    });
  }
}

