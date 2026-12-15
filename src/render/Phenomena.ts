import * as T from 'three/webgpu';
import { mulberry32, smoothstep } from '../core/math';
import type { MapDef } from '../world/MapDef';
import type { Terrain } from '../world/Terrain';
import { region } from './Atmosphere';
import type { FloatingIsles } from './FloatingIsles';
import { LOOK } from './Look';
import { SkyBursts } from './SkyBursts';
import { SpiritStream } from './SpiritStream';
import type { VegLod } from './VegLod';

const seconds={migration:27,bloom:19,fracture:21,storm:16,spirits:27,starfall:23};
type EventName=keyof typeof seconds;
export const wonderNames:Record<EventName,string>={
  migration:'Sky migration',bloom:'Aether bloom',fracture:'Island fracture',
  storm:'Celestial storm',spirits:'Spirit procession',starfall:'Starfall',
};
const events=Object.keys(seconds) as EventName[];
const tints={forest:0x86ffcb,meadow:0xffbf73,frost:0x8bcaff,marsh:0x39ffed,
  sea:0x90ffef,cinder:0xff6a38,sand:0xffbf73,city:0x9fc5ff};

/** A local, cosmetic clock. No random draws from simulation or weather.
 * One event at a time, with a quiet interval between each pair. */
export class Phenomena {
  private readonly bursts=new SkyBursts();
  private readonly spirits=new SpiritStream();
  private readonly origin=new T.Vector3();
  private readonly forward=new T.Vector3();
  private terrain?:Terrain;
  private veg?:VegLod;
  private random=mulberry32(0);
  private time=0;
  private elapsed=0;
  private wait=0;
  private yaw=0;
  private previous:EventName|null=null;
  private queue:EventName[]=[];
  private preview?:{name:EventName,phase:number};
  kind:EventName|null=null;
  light=0;

  setMap(scene:T.Scene,map:MapDef,terrain:Terrain,isles:FloatingIsles,veg?:VegLod){
    this.terrain=terrain;
    this.veg=veg;
    this.random=mulberry32(map.terrain.seed^0x9af53);
    this.time=this.random()*48;
    this.wait=17+this.random()*8;
    this.previous=null;
    this.preview=undefined;
    this.queue.length=0;
    this.bursts.setMap(scene,isles,map.terrain.seed);
    if(!this.spirits.mesh.parent)scene.add(this.spirits.mesh);
    this.clear();
    LOOK.bloomTint.value.setHex(tints[region(map,map.weather.precip)]);
    LOOK.breeze.value=LOOK.gust.value=0;
  }

  /** Arm the review camera once its view and lighting have settled. */
  request(name:string,phase=0){
    if(!events.includes(name as EventName) || !Number.isFinite(phase))return false;
    this.preview={name:name as EventName,phase:T.MathUtils.clamp(phase,0,.99)};
    return true;
  }

  resume(){
    this.preview=undefined;
    this.clear();
    this.wait=25+this.random()*23;
  }

  private clear(){
    this.kind=null;
    this.elapsed=this.light=LOOK.crossing.value=0;
    LOOK.bloomWave.value.set(0,0,0,0);
    this.spirits.update(null,0,0);
    this.bursts.update(null,0,0,this.origin,0,this.origin);
  }

  private next(wildlife:boolean){
    const allowed=(name:EventName)=>{
      if(name===this.previous)return false;
      if(name==='migration')return wildlife && LOOK.fogHeight.value>.3;
      if(name==='starfall')return LOOK.night.value>.46;
      if(name==='spirits')return LOOK.night.value>.11 || this.random()<.34;
      return true;
    };
    let i=this.queue.findIndex(allowed);
    if(i<0){
      this.queue=events.slice();
      for(let n=this.queue.length-1;n>0;n--){
        const j=Math.floor(this.random()*(n+1));
        [this.queue[n],this.queue[j]]=[this.queue[j],this.queue[n]];
      }
      i=this.queue.findIndex(allowed);
    }
    return this.queue.splice(i,1)[0];
  }

  update(dt:number,camera:T.Camera,enabled:boolean,wildlife:boolean,sheltered:boolean,isles:FloatingIsles){
    if(!enabled || !this.terrain){
      if(this.kind)this.clear();
      LOOK.gust.value=0;
      return;
    }
    const time=this.time+=dt;
    const gust=LOOK.gust.value=smoothstep(.38,1,Math.sin(time*.54)+.22*Math.sin(time*1.312));
    LOOK.breeze.value+=dt*(.72+gust*1.64);
    if(this.preview || (!this.kind && !sheltered && dt>0 && (this.wait-=dt)<=0)){
      this.clear();
      this.kind=this.preview?.name??this.next(wildlife);
      this.elapsed=(this.preview?.phase??0)*seconds[this.kind];
      this.previous=this.kind;
      this.preview=undefined;
      camera.getWorldDirection(this.forward);
      this.forward.y=0;
      if(this.forward.lengthSq()<.0001)this.forward.set(0,0,-1);
      this.forward.normalize();
      this.yaw=Math.atan2(-this.forward.x,-this.forward.z);
      this.origin.copy(camera.position);
      if(this.kind==='spirits')this.spirits.begin(this.origin,this.forward,this.terrain,this.veg);
      if(this.kind==='bloom'){
        this.origin.addScaledVector(this.forward,42);
        this.spirits.seedBloom(this.origin,this.forward,this.terrain);
      }
    }
    if(!this.kind)return;
    const t=(this.elapsed+=dt)/seconds[this.kind];
    if(t>=1 || (this.kind==='migration' && !wildlife)){
      this.resume();
      return;
    }
    const k=smoothstep(0,.16,t)*(1-smoothstep(.77,1,t));
    const p=this.origin, f=this.forward;
    switch(this.kind){
      case 'migration':{
        const x=(t-.5)*858,z=147+460*(t-.5)**2;
        LOOK.flight.value.set(p.x+f.x*z-f.z*x,p.y+84+275*(t-.5)**2,p.z+f.z*z+f.x*x,
          this.yaw+Math.atan2(920*(t-.5),858));
        LOOK.crossing.value=k;
        break;
      }
      case 'bloom':
        LOOK.bloomWave.value.set(p.x,p.z,t*104,k);
        this.light=k*.027;
        break;
      case 'storm':
        this.light=k*(.072+.104*Math.pow(.5+.5*Math.sin(t*39),5));
        break;
      case 'starfall':
        this.light=k*(.023+.009*Math.cos(23*t));
        break;
    }
    this.spirits.update(this.kind,t,k);
    this.bursts.update(this.kind,t,k,camera.position,this.yaw,isles.offset);
  }
}
