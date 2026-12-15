import type { Group, Mesh } from 'three/webgpu';
import { clamp, mulberry32, smoothstep } from '../core/math';
import type { VegLod } from '../render/VegLod';
import type { Phenomena } from '../render/Phenomena';
import { mapSize } from '../world/Layout';
import type { MapDef } from '../world/MapDef';

export type Position = { x:number; y:number; z:number };
export type SkyEvent = Phenomena['kind'];
export interface LandscapeFrame {
  active:boolean; migration:number; gust:number; rays?:Position; event:SkyEvent;
}

/** Do this once at world load, even if sound hasn't been unlocked yet.
 * Headwaters are batches in world coordinates, with their origin at zero. */
export function acousticMap(map:MapDef, scenery:Group, islands:readonly Position[]=[], veg?:VegLod) {
  const falls:Position[]=[];
  for (const group of scenery.children) {
    if (group.name !== 'River headwaters') continue;
    for (const child of group.children) {
      const geo=(child as Mesh).geometry, box=geo?.boundingBox;
      if (box && geo.hasAttribute('spray')) {
        falls.push({x:(box.min.x+box.max.x)*.5, y:box.max.y*.25, z:box.max.z-3});
      }
    }
  }
  // Use the original positions, independent of which LOD is visible.
  const trees=veg?.groups.filter(g=>!g.levels.grass && g.meshes[0].userData.veg!=='cactus')
    .map(({mats,sphere})=>({mats,sphere}));
  return {map, falls, trees, islands, parallax:Math.min(1,410/mapSize(map))};
}

function distance2(p:Position,x:number,y:number,z:number) {
  return (p.x-x)**2+(p.y-y)**2+(p.z-z)**2;
}
function bearing(dx:number,dz:number,yaw:number) {
  return (dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(4,Math.hypot(dx,dz));
}

type Voice = { source:AudioScheduledSourceNode; gain:AudioParam; pan?:AudioParam; ray?:boolean };
type Bed = 'wind'|'falls'|'isle';
type Loop = Voice & { pitch:AudioParam };

/** At most three sustained sources and a handful of short calls. The mixer
 * shares the existing noise buffer, indoor filtering and ambience controls. */
export class LandscapeAudio {
  private beds:Partial<Record<Bed,Loop>>={};
  private calls=new Set<Voice>();
  private random:()=>number;
  private nextMix=0;
  private nextCall=0;
  private nextRay=0;
  private nextCreak=0;
  private nextSwell=0;
  private event:SkyEvent=null;

  constructor(private ctx:AudioContext, private out:AudioNode, private noise:AudioBuffer,
              private scene:ReturnType<typeof acousticMap>) {
    this.random=mulberry32(scene.map.terrain.seed+912);
  }

  private route(source:AudioScheduledSourceNode, last:AudioNode=source):Voice {
    const gain=this.ctx.createGain(), pan=this.ctx.createStereoPanner?.();
    gain.gain.value=0;
    last.connect(gain);
    if (pan) { gain.connect(pan); pan.connect(this.out); }
    else gain.connect(this.out);
    return {source,gain:gain.gain,pan:pan?.pan};
  }

  private fade(v:Voice) {
    const t=this.ctx.currentTime;
    if (v.gain.cancelAndHoldAtTime) v.gain.cancelAndHoldAtTime(t);
    else v.gain.cancelScheduledValues(t);
    v.gain.setTargetAtTime(0,t,.026);
    v.source.stop(t+.18);
  }

  stop() {
    if (!this.nextMix && !this.calls.size) return;
    for (const v of Object.values(this.beds)) this.fade(v);
    this.beds={};
    for (const call of this.calls) this.fade(call);
    this.calls.clear();
    this.nextMix=this.nextCall=0;
  }

  private loop(kind:Bed):Loop {
    if (kind==='isle') {
      const source=this.ctx.createOscillator();
      source.frequency.value=92;
      return {...this.route(source),pitch:source.frequency};
    }
    const source=this.ctx.createBufferSource(), filter=this.ctx.createBiquadFilter();
    source.buffer=this.noise;
    source.loop=true;
    source.playbackRate.value=kind==='falls' ? .76 : .94;
    filter.type=kind==='falls'?'lowpass':'bandpass';
    filter.Q.value=kind==='falls'?0:6;
    source.connect(filter);
    return {...this.route(source,filter),pitch:filter.frequency};
  }

  private bed(kind:Bed, level:number, hz:number, pan:number) {
    const t=this.ctx.currentTime;
    let v=this.beds[kind];
    // A small dead band prevents repeated starts at the edge of earshot.
    if (level<(v ? .00018 : .0004)) {
      if (v) { this.fade(v); delete this.beds[kind]; }
      return;
    }
    if (!v) {
      v=this.beds[kind]=this.loop(kind);
      v.pitch.value=hz;
      v.source.start();
    }
    v.pitch.setTargetAtTime(hz,t,.22);
    v.gain.setTargetAtTime(level,t,.18);
    v.pan?.setTargetAtTime(pan,t,.09);
  }

  private nearby(kind:'falls'|'isle', points:readonly Position[], x:number,y:number,z:number,yaw:number) {
    let best=Infinity, nearest:Position|undefined;
    for (const p of points) {
      const d=distance2(p,x,y,z);
      if (d<best) { nearest=p; best=d; }
    }
    if (!nearest) return;
    const pan=bearing(nearest.x-x,nearest.z-z,yaw);
    if (kind==='falls') {
      const near=smoothstep(174,15,Math.sqrt(best));
      const ice=this.scene.map.weather.precip==='snow' || this.scene.map.season==='Winter';
      this.bed(kind,(ice ? .045 : .2)*near,650+near*2650,pan*.8);
    } else {
      const near=smoothstep(585,320,Math.sqrt(best)), t=this.ctx.currentTime;
      this.bed(kind,near*(.012+.004*Math.sin(t*1.3)),92+.6*Math.sin(t*.41),pan*.48);
    }
  }

  /** A rising then falling note, or the same contour applied to a noisy
   * resonator. Delay is on the audio clock so even replies can be silenced. */
  private call(pan:number, delay:number, length:number, volume:number,
               low:number, crest:number, end:number, texture:'sine'|'triangle'|'noise'='sine', ray=false) {
    if (this.calls.size>=12) return;
    const t=this.ctx.currentTime+delay;
    let v:Voice, pitch:AudioParam;
    if (texture==='noise') {
      const source=this.ctx.createBufferSource(), band=this.ctx.createBiquadFilter();
      source.buffer=this.noise;
      source.loop=true;
      band.type='bandpass';
      band.Q.value=3;
      source.connect(band);
      v=this.route(source,band);
      pitch=band.frequency;
    } else {
      const source=this.ctx.createOscillator();
      source.type=texture;
      v=this.route(source);
      pitch=source.frequency;
    }
    pitch.setValueAtTime(low,t);
    pitch.exponentialRampToValueAtTime(crest,t+length*.35);
    pitch.exponentialRampToValueAtTime(end,t+length);
    if (v.pan) v.pan.value=pan;
    v.gain.setValueAtTime(0,t);
    v.gain.linearRampToValueAtTime(volume,t+length*.22);
    v.gain.setTargetAtTime(0,t+length*.37,length*.125);
    v.ray=ray;
    this.calls.add(v);
    v.source.onended=()=>this.calls.delete(v);
    v.source.start(t);
    v.source.stop(t+length);
  }

  private creak(x:number,y:number,z:number,yaw:number,gust:number) {
    let best=30**2, pan=0;
    if (!this.scene.trees) return;
    for (const group of this.scene.trees) {
      if (distance2(group.sphere.center,x,y,z)>(group.sphere.radius+30)**2) continue;
      const m=group.mats;
      for (let i=12;i<m.length;i+=16) {
        const dx=m[i]-x, dy=m[i+1]+4-y, dz=m[i+2]-z;
        const d=dx*dx+dy*dy+dz*dz;
        if (d<best) { best=d; pan=bearing(dx,dz,yaw)*.88; }
      }
    }
    if (best===30**2) return;
    const level=gust*smoothstep(30,5,Math.sqrt(best)), f=150+this.random()*120;
    this.call(pan,0,.95,.23*level,f,f*1.7,f*.8,'noise');
    this.call(pan,.12,.5,.011*level,f,f*1.24,f*.84,'triangle');
    this.call(pan,.54,.24,.15*level,f*3,f*1.5,f,'noise');
    this.nextCreak=this.ctx.currentTime+9+this.random()*9;
  }

  private wildlife(night:boolean) {
    const {map}=this.scene, biome=map.audio.ambience;
    const pan=this.random()*1.7-.85, k=.87+this.random()*.28;
    if (map.id==='dreadmarsh' || biome==='jungle') {
      if (night) { // Tree frogs, answered from the opposite bank.
        for (let i=0;i<4;i++) {
          const f=(i<2?690:850)*k;
          this.call(i<2?pan:-pan,i*.18+(i>=2 ? .7 : 0),.135,.009,f*.81,f*1.27,f,'triangle');
        }
      } else {
        this.call(pan,0,.53,.013,510*k,880*k,420*k,'triangle');
        this.call(pan,.71,.3,.008,450*k,730*k,490*k);
      }
    } else if (map.weather.precip==='dust') {
      // Sparse, dry rattles give way to a pair of softer trills at dusk.
      for (let i=0;i<6;i++) {
        const f=(night ? 3040 : 2050)*k;
        this.call(pan,i*.078+(i>=3 ? .24 : 0),.063,night ? .004 : .042,
          f*.9,f*1.1,f*.87,night?'sine':'noise');
      }
    } else if (map.weather.precip==='snow' || biome==='alpine' || biome==='wind') {
      const f=(night?310:1860)*k;
      this.call(pan,0,night?1.05:.42,.013,f*.93,f*1.1,f*.82);
      this.call(pan,night?1.23:.52,.27,.009,f*.9,f,f*.75);
    } else if (biome==='birds') {
      if (night) {
        this.call(pan,0,.35,.015,360*k,450*k,390*k);
        this.call(pan,.54,.8,.013,340*k,407*k,335*k);
      } else {
        for (let i=0;i<4;i++) {
          const f=(1410+this.random()*650)*k;
          this.call(pan,i*.16,.13,.008,f,f*1.28,f*.83);
        }
      }
    } else if (biome==='surf' || biome==='harbour') {
      // A long call across the water, with a gliding echo from the cliffs.
      const f=(night?578:1110)*k;
      this.call(pan,0,.84,.011,f*.95,f*1.25,f*.89);
      this.call(-pan*.5,.39,1.2,.004,f*.95,f*1.25,f*.89);
    }
  }

  private sky(event:SkyEvent) {
    const pan=this.random()-.5;
    if (event==='storm' || event==='fracture') {
      this.call(pan,.68,3.4,.28,115,184,58,'noise');
      this.call(-pan,1.12,2.9,.016,86,91,46);
    } else if (event==='bloom' || event==='spirits' || event==='starfall') {
      const f=event==='bloom'?146.83:event==='spirits'?220:587.33;
      this.call(pan,0,3.2,.009,f*.98,f,f*1.01);
      this.call(-pan,.74,3.4,.007,f*1.48,f*1.5,f*1.49);
    }
  }

  update(x:number,y:number,z:number,yaw:number,night:boolean,rain:boolean,calm:boolean,frame:LandscapeFrame) {
    const t=this.ctx.currentTime, {event,migration,rays}=frame;
    if (t<this.nextMix && event===this.event) return;
    this.nextMix=t+.125;
    const {map,falls,islands,parallax:s}=this.scene;
    const height=smoothstep(10,45,y-map.terrain.base), gust=clamp(frame.gust,0,1);
    this.bed('wind',height*(.062+.13*gust),390+height*340+190*gust+87*Math.sin(t*.74),.22*Math.sin(t*.53));
    this.nearby('falls',falls,x,y,z,yaw);
    this.nearby('isle',islands,x*s,y*s,z*s,yaw);
    if (event!==this.event || (event && event!=='migration' && t>=this.nextSwell)) {
      this.event=event;
      this.nextSwell=t+7+this.random()*5;
      this.sky(event);
    }
    if (migration>.12) {
      const pan=rays ? bearing(rays.x-x,rays.z-z,yaw)*.8 : .35;
      // The leader crosses the listener during the long answering note.
      for (const call of this.calls) if (call.ray) call.pan?.setTargetAtTime(pan,t,.12);
      if (t>=this.nextRay) {
        const k=.92+this.random()*.16, level=.47+.53*migration;
        this.call(pan,0,2.6,.022*level,166*k,312*k,130*k,'sine',true);
        this.call(pan,.05,2.1,.007*level,332*k,628*k,260*k,'triangle',true);
        this.call(pan,1.71,1.8,.012*level,248*k,405*k,194*k,'sine',true);
        this.nextRay=t+11.5+this.random()*2;
      }
    }
    if (gust>.52 && t>=this.nextCreak) {
      this.nextCreak=t+1.5;
      this.creak(x,y,z,yaw,gust);
    }
    if (!calm || rain || event==='storm') this.nextCall=0;
    else if (!this.nextCall) this.nextCall=t+4+this.random()*6;
    else if (t>=this.nextCall) {
      this.nextCall=t+13+this.random()*18;
      this.wildlife(night);
    }
  }
}
