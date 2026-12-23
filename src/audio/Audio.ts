import { WoodlandScore, type Cue } from './WoodlandScore';
import { movement } from './Arrangements';
import { zombieVoice, type ZombieCall } from './ZombieCalls';
import { buildBattleEffects } from './BattleEffects';
import { buildFoley } from './Foley';
import { Footsteps } from './Footsteps';
import { CelebrationSounds } from './CelebrationSounds';
import { CampAmbience } from './CampAmbience';
import { SoundCues } from './SoundCues';
import { acousticMap, LandscapeAudio, type LandscapeFrame, type Position, type SkyEvent } from './LandscapeAudio';
import type { Group } from 'three/webgpu';
import type { VegLod } from '../render/VegLod';
import type { MapDef } from '../world/MapDef';
import { VehicleAudio } from './VehicleAudio';
import { buildVehicleFoley } from './VehicleFoley';
import type { VehicleScene } from './VehicleMotion';
import type { Vehicle } from '../sim/Vehicle';
import { TEAMS } from '../config';
import { Settings } from '../core/Settings';
import { clamp } from '../core/math';
import type { ImpactKind } from '../sim/PropPhysics';
import type { Section } from '../world/Dynamic';

type Bus = 'sfx' | 'steps' | 'amb' | 'ui' | 'radio' | 'music';

/** Background sound of a battlefield. The first four are from before 0.6. */
export type Ambience = 'birds' | 'wind' | 'surf' | 'industrial' | 'alpine' | 'reactor' | 'harbour' | 'jungle' | 'city';
export const AMBIENCES: Ambience[] = ['birds', 'wind', 'surf', 'industrial', 'alpine', 'reactor', 'harbour', 'jungle', 'city'];

export class AudioManager {
  ctx: AudioContext | null = null;
  readonly cues = new SoundCues(() => this.ctx?.currentTime ?? 0);
  private buses = {} as Record<Bus, GainNode>;
  private master!: GainNode;
  private buf: Record<string, AudioBuffer> = {};
  private lx = 0; private ly = 0; private lz = 0; private lyaw = 0;
  private voices = 0;
  private vehicles?: VehicleAudio;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainOn = false;
  private ambT = 3;
  private rumbleT = 12;
  private lastShot = 0;
  private hoverAt = 0;
  private hitAt = 0;
  private buildAt = 0;
  // reverb: one send into two procedural impulse responses, crossfaded by where the listener stands
  private revOut: GainNode | null = null;
  private revIn: GainNode | null = null;
  private ambFilter: BiquadFilterNode | null = null;
  private indoorK = 0;
  private indoorWant = 0;
  private score?:WoodlandScore;
  private musicLevel=-1;
  private pianoUntil=0;
  private readonly footsteps = new Footsteps(this);
  private readonly celebrations = new CelebrationSounds(this);
  private campAmbience?: CampAmbience;
  private landscapeMap?: ReturnType<typeof acousticMap>;
  private landscapeAudio?: LandscapeAudio;
  private readonly landscapeFrame: LandscapeFrame = {active:false, migration:0, gust:0, event:null};
  private bellAt=0;
  private duckUntil=0;
  private farT = 6;
  private hollowT = 1.6;
  private readonly snarlAt: Partial<Record<ZombieCall, number>> = {};
  private readonly coldCalls: ZombieCall[] = ['colossus','blight','skitter','scream', 'brute', 'howler', 'runner', 'husk'];
  private windBase = 0.16;
  night = false;

  constructor(private settings: Settings) {
    settings.onChange(() => this.applyVolumes());
    const unlock = () => { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  stopVehicles() { this.vehicles?.stop(); }

  /** Share the procedural vehicle bank and its normal effects mix with the
   * pilot's aircraft. The caller owns both the gain envelope and retirement. */
  flightLayer(name:'rotor'|'air') {
    const ctx=this.ctx;
    if(!ctx || ctx.state!=='running' || !this.buf[name])return;
    const source=ctx.createBufferSource(),level=ctx.createGain();
    source.buffer=this.buf[name];
    source.loop=true;
    level.gain.value=0;
    source.connect(level).connect(this.buses.sfx);
    source.start();
    return {source,level};
  }

  init(prepareOnly = false) {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { return; }
    const ctx = this.ctx;
    // Build the procedural sound bank under the loading screen. Playback
    // still waits for the existing pointer or keyboard unlock handler.
    if (prepareOnly && ctx.state === 'running') void ctx.suspend();
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
    // A cluster of close impacts can get through the compressor's attack.
    // Keep normal levels linear and round only the last few dB of peaks.
    const ceiling = ctx.createWaveShaper();
    ceiling.curve = Float32Array.from({length: 4097}, (_, i) => {
      const x = i / 2048 - 1;
      return Math.abs(x) <= .7 ? x : Math.sign(x) * (.7 + .24 * Math.tanh((Math.abs(x) - .7) / .24));
    });
    this.master.connect(comp); comp.connect(ceiling); ceiling.connect(ctx.destination);
    for (const b of ['sfx', 'steps', 'amb', 'ui', 'radio', 'music'] as Bus[]) this.buses[b] = ctx.createGain();
    for (const b of ['music', 'ui', 'radio'] as const) this.buses[b].connect(this.master);
    // Keep steps under the existing effects control. Trim subsonic rumble
    // and soften the top of the dry sound and both room returns together.
    this.buses.steps.connect(this.buses.sfx);
    const rumble = ctx.createBiquadFilter(), edge = ctx.createBiquadFilter();
    rumble.type = 'highpass'; rumble.frequency.value = 30; rumble.Q.value = -1;
    edge.type = 'highshelf'; edge.frequency.value = 3000; edge.gain.value = -2.5;
    this.buses.sfx.connect(rumble); rumble.connect(edge); edge.connect(this.master);
    // ambience passes through a filter that muffles it indoors
    this.ambFilter = ctx.createBiquadFilter(); this.ambFilter.type = 'lowpass';
    this.ambFilter.frequency.value = Math.min(20000,ctx.sampleRate/2);
    this.buses.amb.connect(this.ambFilter); this.ambFilter.connect(this.master);
    const impulse = (len: number, decay: number, dark: number, pre: number) => {
      const sr = ctx.sampleRate, N = Math.floor(len * sr), b = ctx.createBuffer(2, N, sr);
      for (let c = 0; c < 2; c++) {
        const d = b.getChannelData(c); let lp = 0;
        for (let i = 0; i < N; i++) {
          const t = i / sr, n = Math.random() * 2 - 1;
          lp += (n - lp) * Math.max(0.03, 1 - dark * Math.min(1, t * 3));
          // a few early slaps, then a diffuse tail
          const early = t < pre ? 0 : 1;
          d[i] = lp * early * Math.exp(-(t - pre) * decay) * (t < pre + 0.012 ? 2 : 1);
        }
      }
      return b;
    };
    const mkRev = (buf: AudioBuffer) => { const c = ctx.createConvolver(); c.buffer = buf; const g = ctx.createGain(); g.gain.value = 0; edge.connect(c); c.connect(g); g.connect(this.master); return g; };
    try {
      this.revOut = mkRev(impulse(2.4, 2.6, 0.93, 0.09)); // open ground: a late, dark, long echo
      this.revIn = mkRev(impulse(0.7, 7.5, 0.6, 0.006)); // room: immediate, bright, short
      this.revOut.gain.value = .14;
    } catch { /* convolution unavailable: dry mix only */ }
    this.campAmbience = new CampAmbience(ctx, this.buses.amb);
    this.applyVolumes();
    this.buildBuffers();
    // wind bed
    const wind = ctx.createBufferSource();
    wind.buffer = this.buf.noise; wind.loop = true;
    const wf = ctx.createBiquadFilter(); wf.type = 'lowpass'; wf.frequency.value = 420; wf.Q.value = 0.4;
    this.windGain = ctx.createGain(); this.windGain.gain.value = 0.16;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.09;
    const lg = ctx.createGain(); lg.gain.value = 170;
    lfo.connect(lg); lg.connect(wf.frequency);
    const lfo2 = ctx.createOscillator(); lfo2.frequency.value = 0.053;
    const lg2 = ctx.createGain(); lg2.gain.value = 0.07;
    lfo2.connect(lg2); lg2.connect(this.windGain.gain);
    wind.connect(wf); wf.connect(this.windGain); this.windGain.connect(this.buses.amb);
    wind.start(); lfo.start(); lfo2.start();
    // rain bed (silent until the weather calls for it)
    const rain = ctx.createBufferSource();
    rain.buffer = this.buf.noise; rain.loop = true; rain.playbackRate.value = 1.3;
    const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 1550; rf.Q.value = .7;
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0;
    rain.connect(rf); rf.connect(this.rainGain); this.rainGain.connect(this.buses.amb);
    rain.start();
    this.vehicles = new VehicleAudio(ctx, this.buses.sfx, this.buf);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.cues.clear();
        this.stopVehicles();
        this.landscapeAudio?.stop();
      }
    });
  }

  /** Where the listener is: 0 outdoors … 1 inside a building. Changes the echo and muffles the world outside. */
  setIndoor(k: number) { this.indoorWant = k; }
  /** Wind strength for the current weather (0 calm … 1 storm). */
  setWind(k: number) { this.windBase = 0.1 + k * 0.22; }

  /** Soft, wordless voices behind a door. Bake the syllables once, then
   * use the same spatial mix, mute controls and voice limit as other ambience. */
  murmurs(x:number,y:number,z:number){
    const ctx=this.ctx;
    if(!ctx||ctx.state!=='running')return;
    if(!this.buf.murmur){
      const hz=16000,b=ctx.createBuffer(1,hz*3,hz),out=b.getChannelData(0);
      for(const [start,len,pitch] of [[0,1.3,135],[1.16,1.12,198],[2.36,.6,129]]){
        let phase=0;
        for(let i=0;i<len*hz;i++){
          const t=i/hz,s=t/len,beat=t*5.2+.08*Math.sin(t*14);
          const env=Math.sin(Math.PI*s)*(.16+.84*Math.sin(Math.PI*beat)**2);
          phase+=Math.PI*2*pitch*(1.08-.14*s+.052*Math.sin(t*23))/hz;
          const vowel=.52*Math.sin(phase)+.22*Math.sin(phase*2)+.32*Math.sin(phase*3+Math.sin(t*17))
            +.16*Math.sin(phase*5+Math.cos(t*23))+.06*Math.sin(phase*7);
          out[Math.round(start*hz)+i]+=env*vowel*.48;
        }
      }
      this.buf.murmur=b;
    }
    this.play('murmur','amb',.43,1,x,y,z,5,26);
  }

  setLandscape(map:MapDef, scenery:Group, islands:readonly Position[]=[], veg?:VegLod) {
    this.cues.clear();
    this.landscapeAudio?.stop();
    this.landscapeAudio=undefined;
    this.landscapeFrame.active=false;
    this.landscapeMap=acousticMap(map,scenery,islands,veg);
  }

  /** Supply the visible sky state just before update. Pauses and frames
   * without a landscape (e.g. a film) retire all positional ambience. */
  landscape(dt:number, migration=0, gust=(this.windBase-.1)/.22, rays?:Position, event:SkyEvent=null) {
    const f=this.landscapeFrame;
    f.active=dt>0;
    f.migration=migration;
    f.gust=gust;
    f.rays=rays;
    f.event=event;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const d = this.settings.data;
    const t = this.ctx.currentTime;
    const set = (node: GainNode, level: number) => {
      const param = node.gain;
      if (this.musicLevel < 0) { param.value = level; return; }
      // An idle bus can sleep until the next contact. Give the ramp a
      // definite end so that first contact already uses the new volume.
      param.cancelScheduledValues(t);
      param.setValueAtTime(param.value, t);
      param.linearRampToValueAtTime(level, t + .018);
    };
    set(this.master, d.master);
    set(this.buses.sfx, d.sfx);
    set(this.buses.steps, d.footsteps);
    set(this.buses.amb, d.ambient);
    if (!d.master || !d.ambient) this.landscapeAudio?.stop();
    set(this.buses.ui, d.ui);
    set(this.buses.radio, d.radio);
    if (d.music > 0) this.score ??= new WoodlandScore(this.ctx, this.buses.music);
    this.mixMusic(this.ctx.currentTime);
  }

  private mixMusic(t: number) {
    const d = this.settings.data;
    const level = d.music * (t < this.pianoUntil ? .14 : d.radio > 0 && t < this.duckUntil ? .54 : 1);
    if (level === this.musicLevel) return;
    if (this.musicLevel < 0) this.buses.music.gain.value = level;
    else this.buses.music.gain.setTargetAtTime(level,t,this.musicLevel < level ? .29 : .045);
    this.musicLevel = level;
  }

  private make(len: number, fn: (t: number, i: number, n: number) => number) {
    const ctx = this.ctx!, sr = ctx.sampleRate, N = Math.floor(len * sr);
    const b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0);
    for (let i = 0; i < N; i++) d[i] = Math.tanh(fn(i / sr, i, N));
    return b;
  }

  frontierCall(kind:'signal'|'final'|'tick'){
    if (kind === 'tick') this.play('token','ui',.27,1.33);
    else this.signal(kind === 'final' ? [.75, .75, 1] : [1, 1.5], .22);
  }

  private voiceKey(kind: ZombieCall) {
    const key = 'zombie-' + kind;
    this.buf[key] ??= zombieVoice(this.ctx!, kind);
    return key;
  }

  zombieCall(kind: ZombieCall | null, p: {x:number, y:number, z:number}) {
    const ctx = this.ctx;
    if (!kind || ctx?.state !== 'running' || !this.settings.data.sfx) return;
    const scream = kind === 'scream', brute = kind === 'brute'||kind==='colossus';
    const range = scream ? 112 : brute ? 54 : 31;
    if (Math.hypot(p.x-this.lx,p.z-this.lz) > range) return;
    // Pack attacks share a cooldown per voice. Preserve the rally warning
    // even when the same howler was just heard at close range.
    if (ctx.currentTime < (this.snarlAt[kind] ?? 0)) return;
    this.snarlAt[kind] = ctx.currentTime + (scream ? .65 : brute ? .28 : .13);
    this.play(this.voiceKey(kind), 'sfx', scream ? .86 : brute ? .71 : .51,
      .91 + Math.random()*.18, p.x, p.y+1.4, p.z, scream ? 28 : 8, range);
  }

  survivalSignal(cue: 'wave' | 'final' | 'clear' | 'extract') {
    if (this.ctx?.state !== 'running') return;
    if (cue === 'clear' || cue === 'extract') {
      this.signal(cue === 'clear' ? [1,1.19,1.5] : [.75,1,1.5,2], .27);
      return;
    }
    // A deep bell, answered by a distant rasp. A second toll marks the finale.
    this.play('bronze','ui',.43,.5);
    this.play(this.voiceKey('husk'),'amb',.29,.38,undefined,undefined,undefined,18,320,.18);
    if (cue === 'final') {
      this.play('bronze','ui',.44,.375,undefined,undefined,undefined,18,320,.4);
      this.play(this.voiceKey('brute'),'amb',.36,.57,undefined,undefined,undefined,18,320,.48);
    }
  }

  archiveBell(index:number){
    if(this.ctx?.state==='running')this.play('bronze','ui',.38,[.52,.67,.79][index]);
  }

  chitter(p:{x:number,y:number,z:number},swarm:boolean,heavy:boolean,fall:boolean){
    if(!this.ctx)return;
    const key=swarm?'wild-pack':'wild-chirp';
    if(!this.buf[key]){
      const sr=this.ctx.sampleRate;
      let phase=0,noise=0;
      this.buf[key]=this.make(swarm?1.65:.44,(t,i,n)=>{
        const u=i/n;
        noise+=((Math.random()*2-1)-noise)*.6;
        phase+=(swarm?230:410)*(1+.68*Math.sin(17*t)-.35*u)*6.283/sr;
        const pulse=.5+.5*Math.sin(t*89+Math.sin(57*t));
        return Math.sin(Math.PI*u)*pulse*(.31*Math.sin(phase)+.18*Math.sin(2.1*phase)+noise*.66);
      });
    }
    this.play(key,'sfx',swarm?.57:.38,fall?.45:heavy?.58:1,p.x,p.y+1,p.z,swarm?24:8,swarm?135:58);
  }

  /** Short, breathy double snort before a lunge and a descending call on a fall. */
  boar(p:{x:number;y:number;z:number},leader:boolean,action:'attack'|'hurt'|'fall'){
    if(!this.ctx)return;
    const key='boar-'+action,attack=action==='attack',fall=action==='fall';
    if(!this.buf[key]){
      const sr=this.ctx.sampleRate;
      let phase=0,noise=0;
      this.buf[key]=this.make(attack?.47:fall?.52:.16,(t,i,n)=>{
        const u=i/n;
        const envelope=attack?Math.abs(Math.sin(2*Math.PI*u))**1.5:Math.sin(Math.PI*u**.67);
        const hz=attack?134+55*envelope:fall?240-165*u:235+85*envelope;
        noise+=.29*(Math.random()*2-1-noise);
        phase+=2*Math.PI*(hz+24*noise+5*Math.sin(47*t))/sr;
        const snort=.39*Math.sin(phase)+.28*Math.sin(2*phase)+.18*Math.sin(4*phase);
        return envelope*(snort+.84*noise)*(.76+.24*Math.sin(116*t));
      });
    }
    this.play(key,'sfx',leader?.61:attack?.45:.31,leader?.72:1.15,p.x,p.y+1,p.z,10,54);
  }

  /** Synthesize a spatial warning call once per species on first encounter. */
  beast(id:import('../core/Hunts').BeastId,p:{x:number;y:number;z:number},fallen:boolean) {
    if(!this.ctx)return;
    const key='beast-'+id;
    if(!this.buf[key]){
      const sr=this.ctx.sampleRate, wolf=id==='frostfang', rock=id==='stonemaw';
      let phase=0, breath=0;
      this.buf[key]=this.make(wolf?1.15:rock?1.3:.86,(t,i,n)=>{
        const u=i/n, rise=Math.sin(Math.PI*u**.66);
        breath+=((Math.random()*2-1)-breath)*(rock?.048:.11);
        const base=wolf?168+114*rise:rock?47+22*rise:77+44*rise;
        phase+=Math.PI*2*(base+Math.sin(t*38)*4+breath*11)/sr;
        const tone=Math.sin(phase)+.38*Math.sin(phase*2.02)+.18*Math.sin(phase*3);
        const rasp=wolf?.14:rock?.95:1.5;
        return rise*(.42*tone+rasp*(breath+.22*Math.sin(phase*.51)))*(.84+.16*Math.sin(t*(rock?24:73)));
      });
    }
    this.play(key,'sfx',.63,fallen?.62:1,p.x,p.y+2,p.z,16,180);
  }

  /** Short yips and grinding stones are distinct from the distant boss call. */
  packCall(p:{x:number;y:number;z:number},wolf:boolean,leader:boolean,down:boolean) {
    if(!this.ctx)return;
    const key=wolf?'ice-pup':'rolling-rock';
    if(!this.buf[key]){
      const sr=this.ctx.sampleRate;
      let phase=0,rattle=0;
      this.buf[key]=this.make(wolf?.46:.65,(t,i,n)=>{
        const f=i/n;
        rattle+=((Math.random()*2-1)-rattle)*.34;
        phase+=Math.PI*2*(wolf?330+154*Math.sin(4*f):78+55*f)/sr;
        const yip=.32*Math.sin(phase)+.21*Math.sin(phase*2.04)+.12*rattle;
        const rumble=(.15*Math.sin(phase)+.74*rattle)*(.72+.28*Math.cos(64*t+72*t*t));
        return (wolf?yip:rumble)*Math.sin(f*Math.PI)**.6;
      });
    }
    this.play(key,'sfx',down?.37:.63,(leader?.77:1.06)*(down?.73:1),p.x,p.y+1,p.z,11,58);
  }

  private buildBuffers() {
    this.buf.noise = this.make(2.5, () => Math.random() * 2 - 1);
    Object.assign(this.buf, buildBattleEffects(this.ctx!));
    this.footsteps.build(this.ctx!, this.buf);
    this.celebrations.build(this.ctx!, this.buf);
    Object.assign(this.buf, buildFoley(this.ctx!));
    buildVehicleFoley(this.ctx!,this.buf);
  }

  colossusStep(x:number,y:number,z:number){
    if(!this.ctx)return;
    this.play('thud','sfx',.95,.42,x,y,z,40,225);
    this.play('clack','sfx',.45,.34+Math.random()*.06,x,y+4,z,30,160);
    this.play('hinge','sfx',.21,.58,x,y+10,z,28,155);
  }
  /** Two detuned resonators share a low motor drone. Each state bends
   * the same call into a rising acknowledgement or a descending alert. */
  colossusVoice(x:number,y:number,z:number,action:string){
    if(!this.ctx||action==='Dormant')return;
    const alarm=/repair|extraction|Defending/i.test(action);
    const long=/Activating|Breaching|bridge/i.test(action);
    const key=alarm?'iron-alarm':long?'iron-wake':'iron-reply';
    if(!this.buf[key]){
      let phase=0,breath=0;
      const sr=this.ctx.sampleRate;
      this.buf[key]=this.make(long?2.6:alarm?1.45:.78,(t,i,n)=>{
        const u=i/n;
        breath+=(Math.random()*2-1-breath)*.075;
        const bend=alarm?1-u:Math.sin(Math.PI*u*.69);
        phase+=Math.PI*2*(51+36*bend+1.8*Math.sin(16*t)+breath*5)/sr;
        return Math.sin(Math.PI*u**.72)*(.38*Math.sin(phase)+.22*Math.sin(phase*1.505)
          +.12*Math.sin(phase*3.03)+.42*breath)*(alarm?.62+.38*Math.sin(19*t):1);
      });
    }
    this.play(key,'sfx',long?.82:alarm?.65:.4,long?.86:1,x,y+14,z,55,370);
  }

  setListener(x: number, y: number, z: number, yaw: number) { this.lx = x; this.ly = y; this.lz = z; this.lyaw = yaw; }

  /** Numeric coordinates spatialize playback. An origin object identifies a
   * local sound to nearby characters while keeping it centred for the player. */
  celebration(id:string, age:number, dt:number, origin?:Position, level=1, voice=0) {
    if (!this.ctx || !this.settings.data.master || !this.settings.data.sfx) return;
    this.celebrations.tick(id, age, dt, origin, level, voice);
  }

  play(name: string, bus: Bus, vol = 1, rate = 1, origin?: number | Position, y?: number, z?: number, ref = 18, maxD = 320, delay = 0) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.buf[name]) return;
    if (bus === 'steps' && this.settings.data.footsteps === 0) return;
    const x = typeof origin === 'number' ? origin : undefined, sourceLevel = vol;
    let pan = 0, cutoff = 20000;
    if (x !== undefined) {
      const dx = x - this.lx, dy = (y ?? this.ly) - this.ly, dz = (z ?? this.lz) - this.lz;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > maxD) return;
      vol *= ref / (ref + d) * (1 - (d / maxD) * (d / maxD));
      if (vol < 0.004 || (this.voices > 26 && vol < 0.08)) return;
      const hd = Math.hypot(dx, dz) || 1;
      pan = clamp(((dx * Math.cos(this.lyaw) - dz * Math.sin(this.lyaw)) / hd) * Math.min(1, d / 4) * 0.85, -1, 1);
      cutoff = 18000 / (1 + d / 26);
    }
    if (this.voices > (x === undefined ? 44 : 36)) return;
    const src = ctx.createBufferSource();
    src.buffer = this.buf[name];
    src.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = vol;
    let node: AudioNode = src;
    if (cutoff < 16000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = -3; f.frequency.value = Math.max(260, cutoff); node.connect(f); node = f; }
    node.connect(g);
    if (pan !== 0 && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.buses[bus]); }
    else g.connect(this.buses[bus]);
    this.voices++;
    src.onended = () => { this.voices--; };
    src.start(ctx.currentTime + delay);

    // Use the same voice budget and distance gates as the actual sound.
    // Each character hears the original level attenuated at its own ears.
    if (origin === undefined || vol < .01 || name.startsWith('celebration-') ||
        (bus !== 'sfx' && bus !== 'steps' && bus !== 'amb')) return;
    const settings = this.settings.data;
    if (!settings.master || !(bus === 'amb' ? settings.ambient : settings.sfx)) return;
    const strength = Math.min(1, sourceLevel * (bus === 'steps' ? 2.6 : 1.25));
    const range = Math.min(maxD, bus === 'steps' ? 4 + 11 * strength : 7 + 29 * strength);
    if (typeof origin === 'object') this.cues.emit(origin.x, origin.y, origin.z, strength, range, delay);
    else if (y !== undefined && z !== undefined) this.cues.emit(origin, y, z, strength, range, delay);
  }

  private signal(rates: number[], gain: number) {
    rates.forEach((rate,i) => this.play('bronze','ui',gain,rate,undefined,undefined,undefined,18,320,i*.19));
  }

  private tone(bus: Bus, type: OscillatorType, f0: number, f1: number, dur: number, vol: number, delay = 0, pan = 0) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime + delay;
    const o = ctx.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f1), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    o.connect(g);
    if (pan && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.buses[bus]); } else g.connect(this.buses[bus]);
    g.gain.linearRampToValueAtTime(0, t + dur + .015);
    o.start(t); o.stop(t + dur + 0.02);
  }

  // ---------------------------------------------------------------- game sounds
  /** Overlapping puffs make a sustained rush with a short tail on release. */
  emberwake(x:number,y:number,z:number) {
    if(!this.ctx)return;
    if(!this.buf.emberwake){
      let rumble=0,hiss=0;
      this.buf.emberwake=this.make(.27,(t,i,n)=>{
        const noise=Math.random()*2-1;
        rumble+=.029*(noise-rumble);
        hiss+=.28*(noise-hiss);
        return Math.min(1,i/(n*.09))*(1-i/n)*(rumble*2.2+hiss*.29+.06*Math.sin(412*t+18*t*t));
      });
    }
    this.play('emberwake','sfx',.64,.88+.15*Math.random(),x,y,z,9,68);
  }
  shot(snd: number, x: number, y: number, z: number, own: boolean, cannon = false) {
    const take = Math.random() < 0.5 ? 'b' : '';
    if (own) {
      this.play((cannon ? 'cannon' : 'gun' + snd) + take, 'sfx', cannon ? .79 : .52, 0.96 + Math.random() * 0.08, {x,y,z});
      if (!cannon && Math.random() < 0.6) setTimeout(() => this.play('brass', 'sfx', 0.12, 0.85 + Math.random() * 0.4), 380 + Math.random() * 160);
      return;
    }
    const now = performance.now();
    if (now - this.lastShot < 12) return;
    this.lastShot = now;
    const d = Math.hypot(x - this.lx, z - this.lz);
    if (!cannon && d > 170) { this.play('gunFar' + take, 'sfx', 1.3, 0.8 + Math.random() * 0.35, x, y, z, 60, 520); return; }
    this.play((cannon ? 'cannon' : 'gun' + snd) + take, 'sfx', cannon ? 1.08 : .71, 0.92 + Math.random() * 0.16, x, y, z, cannon ? 40 : 20, 430);
  }
  explosion(x: number, y: number, z: number, big: boolean) { this.play(Math.random() < .5 ? 'boom' : 'boomb', 'sfx', big ? 1.3 : 1.06, big ? 0.8 : 0.95 + Math.random() * 0.15, x, y, z, 55, 650); }
  whiz(x: number, y: number, z: number) { this.play('whiz', 'sfx', .39, 0.8 + Math.random() * 0.6, x, y, z, 4, 30); }
  /** Both camp and battle use the same alternating boot recordings. */
  step(sprint: boolean, wet: boolean, surface = 'grass', quiet = false, origin?: Position) {
    this.footsteps.step(sprint, wet, surface, quiet, origin);
  }
  glass(x: number, y: number, z: number) { this.play('glass', 'sfx', .58, .9 + Math.random() * .17, x, y, z, 6, 70); }
  smash(x: number, y: number, z: number, metal: boolean) {
    this.play(metal ? 'barrel' : 'wood', 'sfx', .72, .86 + Math.random() * .22, x, y, z, 8, 90);
    this.play('thud', 'sfx', .45, .8, x, y, z, 8, 90, .045);
  }
  propImpact(kind: ImpactKind, x: number, y: number, z: number, speed: number, broken: boolean) {
    const gain = clamp(Math.abs(speed) / 12, .22, 1) * (broken ? 1 : .68);
    const pitch = .93 + Math.random() * .14;
    if (kind === 'hay') {
      this.play('hay', 'sfx', .76 * gain, (broken ? .81 : 1) * pitch, x, y + .5, z, 8, 42);
    } else if (kind === 'barrel') {
      this.play('barrel', 'sfx', .84 * gain, pitch, x, y + .5, z, 8, 78);
      this.play('clack', 'sfx', .53 * gain, .67 * pitch, x, y, z, 8, 64, broken ? .06 : .3);
    } else {
      this.play('thud', 'sfx', .86 * gain, kind === 'pine' ? .6 : .86, x, y + .4, z, 8, 86);
      this.play('clack', 'sfx', .74 * gain, .86 * pitch, x, y + .7, z, 8, 75);
      if (broken) this.play('wood', 'sfx', .55 * gain, .83 * pitch, x, y, z, 8, 65, .09);
    }
  }
  door(x: number, y: number, z: number) { this.play('hinge','sfx',.22,1.4+Math.random()*.2,x,y,z,4,31);this.play('clack', 'sfx', 0.5, 0.55 + Math.random() * 0.1, x, y, z, 4, 40); }
  stepAt(x: number, y: number, z: number, surface='grass', quiet=false) {
    this.footsteps.stepAt(x, y, z, surface, quiet);
  }
  land(heavy=false, origin?: Position) { this.footsteps.land(heavy, origin); }
  mechInbound(p: {x:number,y:number,z:number}) {
    this.play('mechInbound','sfx',.81,1,p.x,p.y+1,p.z,24,115);
  }
  mechBrake(p: {x:number,y:number,z:number}) {
    this.play('mechBrake','sfx',1.02,1,p.x,p.y+7,p.z,36,160);
  }
  mechLand(p: {x:number,y:number,z:number}) {
    this.play('mechLand','sfx',1.27,1,p.x,p.y+.6,p.z,45,220);
  }
  mechStep() {
    this.play('thud','sfx',.48,.58);
    this.play('clack','sfx',.23,.67);
    this.tone('sfx','sine',83,42,.19,.126);
    this.tone('sfx','triangle',132,225,.12,.023,.09);
  }
  hitch(attached:boolean){
    this.play('clack','sfx',.48,attached?.61:.87);
    this.play('token','ui',.24,attached ? .77 : 1.12);
  }
  pack() { this.play('cloth','ui',.28,.8+Math.random()*.14);this.play('token','ui',.18,.72); }
  /** Magazine out, magazine in, bolt: timed to the weapon's own reload time. */
  reload(seconds = 2.2) {
    const ms = seconds * 1000;
    this.play('cloth', 'sfx', 0.2, 1.1);
    setTimeout(() => this.play('magOut', 'sfx', 0.55, 0.95 + Math.random() * 0.1), ms * 0.2);
    setTimeout(() => {
      this.play('magIn', 'sfx', .76, .91 + Math.random() * .07);
      this.play('thud', 'sfx', .26, .82);
    }, ms * .72);
    setTimeout(() => this.play('bolt', 'sfx', 0.55, 0.95 + Math.random() * 0.1), ms * 0.88);
  }
  inspect(active = () => true) {
    this.play('cloth', 'sfx', .25, .9);
    setTimeout(() => active() && this.play('click', 'sfx', .2, .7), 900);
    setTimeout(() => active() && this.play('cloth', 'sfx', .2, 1.2), 1900);
  }
  vault() { this.play('cloth', 'sfx', 0.4, 0.8); this.play('thud', 'sfx', 0.25, 1.3); }
  dry() { this.play('click', 'sfx', 0.5, 0.8); }
  switchWeapon() { this.play('cloth', 'sfx', 0.25, 1.3); this.play('clack', 'sfx', 0.3, 1.4); }
  hit(kill: boolean, head: boolean) {
    // Multiple contacts in one frame should sound like one hit.
    if (!this.ctx) return;
    if (this.ctx.currentTime >= this.hitAt) {
      this.hitAt = this.ctx.currentTime + .055;
      this.play('click','ui',.36,head ? 1.4 : 1.12);
    }
    if (kill) this.play('token','ui',.4,head ? 1.22 : .94);
  }
  hurt() { this.play('thud', 'sfx', 0.7, 0.75); }
  capture(gain: boolean) {
    this.signal(gain ? [1,1.5] : [1,.75],.21);
  }
  gate(x:number,y:number,z:number) {
    this.play('hinge','sfx',.41,.51+Math.random()*.07,x,y+1,z,7,68);
    this.play('thud','sfx',0.72,0.56,x,y,z,6,70);
    if (this.ctx && this.ctx.state==='running') {
      // Keep distant gate sounds spatial, like the door and impact cues.
      this.play('clack','sfx',0.55,0.38,x,y+1,z,6,55);
    }
  }
  fortressOpening({ x, y, z, kind, raised }: Section) {
    if (kind==='gate') {
      if (!raised) this.play('wood','sfx',.92,.65,x,y+2,z,18,110);
      // The bell carries back to the captured banner. Time the landing to the deck animation.
      this.play('bronze','sfx',.74,.5,x,y+8,z,62,190,.12);
      this.play('thud','sfx',.89,.54,x,y,z,22,108,.75);
    } else {
      // A sharp crack, then heavier stones landing in succession.
      this.play('clack','sfx',.83,.48,x,y+3,z,19,105);
      this.play('thud','sfx',.91,.5,x,y,z,24,117,.34);
      this.play('clack','sfx',.55,.61,x,y,z,14,80,.58);
    }
  }
  whistle() {
    this.tone('sfx','sine',721,936,0.18,0.05);
    this.tone('sfx','sine',1024,936,0.17,0.05,0.16);
  }
  horn(v: Vehicle | null) {
    const pitch = !v ? 1 : v.spec.move === 'water' || v.variant === 'train' ? .47 :
      v.spec.hx > 1.2 ? .69 : v.type === 'atv' || v.variant === 'sidecar' ? 1.27 : .96;
    this.play('carHorn','sfx',.61,pitch);
  }
  vehicleDoor(v: Vehicle, entering: boolean) {
    const open = v.type === 'atv' || v.variant === 'sidecar' || v.spec.move === 'water';
    this.play('cloth','sfx',.15,entering ? 1.13 : .91);
    if (!open) this.play('hatch','sfx',.38,(v.spec.hx > 1.2 ? .76 : 1) * (entering ? 1 : 1.12));
  }
  realmTurn(result:number,final:boolean){
    this.signal(result > 0 ? [1,1.5] : [1,.75],final ? .22 : .14);
  }
  kingdom(){ this.signal([.75,1],.16); }
  uiHover() {
    if (!this.ctx || this.ctx.currentTime < this.hoverAt) return;
    this.hoverAt = this.ctx.currentTime + .09;
    this.play('token','ui',.064,1.08+Math.random()*.12);
  }
  uiClick() { this.play('token','ui',.25,.84+Math.random()*.12); }
  /** Short hammer attack and slightly detuned strings on the saloon upright.
   * User-played notes follow the effects slider like the other instruments. */
  piano(key:number, backing=false) {
    if(!this.ctx || this.ctx.state!=='running')return;
    const f=[261.63,293.66,329.63,349.23,392,440,493.88,523.25][key];
    if(!f)return;
    this.pianoUntil=this.ctx.currentTime+1.5;
    const pan=(key-3.5)*.09, k=backing?.45:1;
    for(const [harmonic,decay,level] of [[1,1.75,.087],[1.004,1.38,.044],[2.002,.82,.053],[3.008,.51,.023],[4.018,.32,.015],[6.05,.085,.023]]){
      this.tone('sfx','sine',f*harmonic*1.002,f*harmonic,decay,k*level,0,pan);
    }
  }
  hiccup() {
    this.tone('sfx','triangle',157,492,.108,.074);
    this.tone('sfx','sine',315,119,.145,.069,.088);
  }
  /** A single strike. The director times the replies so a skip cancels the rest of the roll. */
  storyNote(cue:'call'|'roll'|'ninth'|'knock'|'chord',index=0) {
    if(cue==='knock'){this.play('clack','sfx',.3,.74);return}
    if(cue==='chord'){
      for(const f of [220,329.63,440,587.33])this.tone('music','triangle',f,f,2.6,.04);
      return;
    }
    const short=cue==='roll';
    const note=short?[440,392,329.63,293.66,329.63,392,440,293.66][index]:cue==='call'?220:587.33;
    for(const [multiple,gain,decay] of [[1,.14,1],[2.01,.054,.68],[3.06,.03,.34],[4.21,.017,.23]]){
      this.tone('sfx','sine',note*multiple,note*multiple*.997,(short?.8:3.6)*decay,gain*(short?.62:1),0,short?index*.1-.35:.08);
    }
  }
  deploy() { this.play('cloth','ui',.33,.59); this.play('thud','ui',.5,.65); }
  resupply() { this.play('clack','sfx',.43,.91); this.play('cloth','sfx',.22,.9); }
  revive() { this.signal([.75,1],.15); }
  matchEnd(win: boolean) {
    // The full cadence belongs to the music bus. Keep a distinct result
    // signal for players with the score turned down.
    this.signal(win ? [1,1.5] : [.75,.5],.16);
  }
  /**
   * Radio voice: no words, but it sounds spoken. A buzzy carrier is shaped by two moving formant filters,
   * one syllable at a time, inside a narrow radio band with squelch at both ends. The words are in the subtitle.
   */
  /** A burst of radio chatter. Each faction has its own channel and voice (band, sharpness, pitch, carrier): the Coalition bright and clean, the Pact lower and rougher, and so on. */
  radio(len: number, voice = 0, team = 0) {
    const R = (TEAMS[team] ?? TEAMS[0]).radio;
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t0 = ctx.currentTime + 0.05;
    if (t0 < this.duckUntil - .12) return;
    const syll = clamp(Math.round(len / 4.5), 3, 14), sd = 0.115;
    const dur = syll * sd + 0.1;
    this.duckUntil = Math.max(this.duckUntil, t0 + dur + .12);
    const out = ctx.createGain(); out.gain.value = .42;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = R.band; band.Q.value = R.q;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 310; hp.Q.value = -3;
    band.connect(hp); hp.connect(out); out.connect(this.buses.radio);
    const car = ctx.createOscillator(); car.type = 'sawtooth';
    const pitch = [108, 132, 96, 150][voice % 4] * R.pitch * (0.96 + Math.random() * 0.08);
    car.type = R.wave;
    const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 5;
    const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 7;
    const env = ctx.createGain(); env.gain.value = 0;
    car.connect(f1); car.connect(f2); f1.connect(env); f2.connect(env); env.connect(band);
    const V = [[730, 1090], [270, 2290], [570, 840], [440, 1020], [300, 870], [660, 1720], [530, 1840]];
    for (let i = 0; i < syll; i++) {
      const t = t0 + i * sd, v = V[(Math.random() * V.length) | 0], stress = i % 3 === 0 ? 1 : 0.7;
      // sentences fall in pitch towards the end
      car.frequency.setValueAtTime(pitch * (1.12 - (i / syll) * 0.22) * (0.97 + Math.random() * 0.06), t);
      f1.frequency.setTargetAtTime(v[0], t, 0.015); f2.frequency.setTargetAtTime(v[1], t, 0.015);
      const gap = Math.random() < 0.2 ? 0.03 : 0;
      env.gain.setValueAtTime(0.0001, t + gap);
      env.gain.linearRampToValueAtTime(0.9 * stress, t + gap + 0.02);
      env.gain.setTargetAtTime(0.0001, t + sd * 0.62, 0.02);
    }
    car.start(t0); car.stop(t0 + dur);
    // carrier hiss for the length of the transmission, squelch click at each end
    const hiss = ctx.createBufferSource(); hiss.buffer = this.buf.noise; hiss.loop = true;
    const hg = ctx.createGain(); hg.gain.setValueAtTime(0, t0); hg.gain.linearRampToValueAtTime(.032, t0 + .015); hg.gain.setValueAtTime(.032, t0 + dur); hg.gain.linearRampToValueAtTime(0, t0 + dur + 0.05);
    hiss.connect(hg); hg.connect(band);
    hiss.start(t0); hiss.stop(t0 + dur + 0.06);
    this.play('click', 'radio', .31, .72);
    setTimeout(() => this.play('whiz', 'radio', .19, .46), (dur + 0.05) * 1000);
  }

  setRain(on: boolean) { this.rainOn = on; }
  /** background layer of the current map */
  ambience: Ambience = 'birds';
  smoke(x: number, y: number, z: number) { this.play('whiz', 'sfx', 0.7, 0.35, x, y, z, 10, 120); }
  build() {
    if (!this.ctx || this.ctx.currentTime < this.buildAt) return;
    this.buildAt = this.ctx.currentTime + .1;
    this.play('clack','ui',.32,.68);
    this.play('token','ui',.35,.59);
  }
  deny() { this.play('token','ui',.38,.49); }
  award() { this.signal([1.5],.135); }

  /** Continuous vehicle, environment and music layers. */
  update(dt:number, scene:VehicleScene | undefined, inMatch:boolean, cue:Cue='quiet', castle=false, snowy=false) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    this.score?.update(this.settings.data.music > 0 ? cue : 'quiet');
    this.mixMusic(t);
    const camp = cue === 'camp' || cue === 'night';
    const hollow = movement(cue) === 'hollow';
    const calm = !hollow && cue !== 'quiet' && cue !== 'active' && cue !== 'crisis';
    const frame=this.landscapeFrame;
    if (frame.active && this.landscapeMap && !document.hidden && this.settings.data.master && this.settings.data.ambient) {
      this.landscapeAudio ??= new LandscapeAudio(ctx,this.buses.amb,this.buf.noise,this.landscapeMap);
      this.landscapeAudio.update(this.lx,this.ly,this.lz,this.lyaw,this.night,this.rainOn,calm,frame);
    } else this.landscapeAudio?.stop();
    frame.active=false;
    const birds = this.ambience === 'birds';
    const call=this.campAmbience?.update(camp, this.lx, this.lz, this.lyaw, this.night, this.rainOn, camp || (birds && calm));
    if(call!==undefined && this.settings.data.master && this.settings.data.ambient){
      // Bird calls only have stereo pan. Place one source on that bearing
      // at onset so all nearby listeners orient to the same spot.
      const bearing=this.lyaw-Math.asin(call/.85);
      this.cues.emit(this.lx-9*Math.sin(bearing),this.ly+3,this.lz-9*Math.cos(bearing),this.night?.42:.72,24);
    }
    if(castle&&inMatch&&t>this.bellAt){
      this.bellAt=t+26+Math.random()*19;
      for(const f of [293.66,590,883,1252])this.tone('amb','sine',f,f*.996,2.8,.013,0,.47);
    }
    if (!document.hidden) this.vehicles?.update(dt,scene,{x:this.lx,y:this.ly,z:this.lz,yaw:this.lyaw,indoor:this.indoorK});
    // reverb and outside-world muffling follow the listener in and out of buildings
    this.indoorK += (this.indoorWant - this.indoorK) * Math.min(1, dt * 5);
    if (this.revOut && this.revIn) {
      this.revOut.gain.setTargetAtTime(.14 * (1 - this.indoorK), t, 0.1);
      this.revIn.gain.setTargetAtTime(.23 * this.indoorK, t, 0.1);
    }
    if (this.ambFilter) this.ambFilter.frequency.setTargetAtTime(Math.min(ctx.sampleRate/2,20000 - this.indoorK * 18800), t, 0.15);
    if (this.windGain) this.windGain.gain.setTargetAtTime(this.windBase * (camp ? .67 : this.ambience === 'wind' ? 1.5 : this.ambience === 'alpine' ? 1.25 : this.ambience === 'jungle' || this.ambience === 'city' ? 0.6 : 1), t, 1.5);
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(this.rainOn && (inMatch || camp) ? .114 : snowy && inMatch ? .024 : 0, t, 0.6);
    this.ambT -= dt;
    if (this.ambT <= 0 && this.rainOn) this.ambT = 6;
    if (!camp && !birds && calm && this.ambT <= 0) {
      this.ambT = 3 + Math.random() * 8;
      const pan = Math.random() * 1.6 - 0.8;
      const a = this.ambience;
      if (this.night && (a === 'surf' || a === 'harbour' || a === 'alpine')) {
        // night: crickets in pulses and the odd owl
        this.ambT = 1.5 + Math.random() * 3;
        for (let i = 0; i < 6; i++) this.tone('amb', 'sine', 4300 + Math.random() * 200, 4300, 0.048, .006, i * .083, pan);
        if (Math.random() < 0.12) { this.tone('amb', 'sine', 420, 380, 0.35, 0.03, 0.5, pan); this.tone('amb', 'sine', 400, 340, 0.5, 0.03, 1.0, pan); }
      } else if (a === 'wind') {
        this.ambT = 2 + Math.random() * 4;
        this.play('whiz', 'amb', 0.16 + Math.random() * 0.1, 0.22 + Math.random() * 0.12);
        if (Math.random() < 0.3) this.tone('amb', 'sine', 300 + Math.random() * 120, 220, 1.4, 0.02, 0, pan); // gust moaning through gaps
        if (Math.random() < 0.15) this.tone('amb', 'sine', 2100, 1500, 0.5, 0.014, 0.3, pan); // hawk
      } else if (a === 'surf') {
        this.ambT = 4 + Math.random() * 3;
        this.play('whiz', 'amb', 0.12 + Math.random() * 0.06, 0.26);
        setTimeout(() => this.play('whiz', 'amb', 0.07, 0.18), 900);
        if (Math.random() < 0.4) { this.tone('amb', 'sine', 1500, 1100, 0.3, 0.018, 0.2, pan); this.tone('amb', 'sine', 1600, 1150, 0.3, 0.016, 0.6, pan); } // gulls
      } else if (a === 'alpine') {
        // high pasture: cowbells drifting up the valley, a marmot's whistle, an eagle, the wind off the peaks
        this.ambT = 2.5 + Math.random() * 5;
        const r = Math.random();
        if (r < 0.45) { const f = 820 + Math.random() * 260; for (let i = 0; i < 2 + ((Math.random() * 3) | 0); i++) { this.tone('amb', 'triangle', f, f * 0.98, 0.5, 0.016, i * (0.35 + Math.random() * 0.3), pan); this.tone('amb', 'sine', f * 2.7, f * 2.6, 0.25, 0.006, i * 0.4, pan); } }
        else if (r < 0.65) this.tone('amb', 'sine', 2600, 2900, 0.22, 0.02, 0, pan);
        else if (r < 0.8) this.tone('amb', 'sine', 2300, 1500, 0.7, 0.013, 0, pan);
        else this.play('whiz', 'amb', 0.2, 0.2);
      } else if (a === 'reactor') {
        // a dead power plant that still hums: transformer buzz, steam venting, a fault alarm far off, metal ticking as it cools
        this.ambT = 2 + Math.random() * 4;
        this.tone('amb', 'sawtooth', 100, 100, 1.6, 0.008, 0, pan); this.tone('amb', 'sine', 50, 50, 1.8, 0.02, 0, pan);
        if (Math.random() < 0.35) this.play('whiz', 'amb', 0.1, 0.12);
        if (Math.random() < 0.1) for (let i = 0; i < 3; i++) this.tone('amb', 'square', 740, 740, 0.35, 0.006, i * 0.7, pan);
        if (Math.random() < 0.3) for (let i = 0; i < 4; i++) this.play('click', 'amb', .045, .78 + Math.random() * .32, undefined, undefined, undefined, 18, 320, i * .14);
      } else if (a === 'harbour') {
        // a warm coast: lapping water, gulls over the harbour, rigging clinking on masts, cicadas in the olive groves, a far horn
        this.ambT = 3 + Math.random() * 4;
        this.play('whiz', 'amb', 0.09 + Math.random() * 0.05, 0.24);
        const r = Math.random();
        if (r < 0.35) { this.tone('amb', 'sine', 1500, 1100, 0.3, 0.018, 0.2, pan); this.tone('amb', 'sine', 1650, 1200, 0.28, 0.016, 0.55, pan); }
        else if (r < 0.6) for (let i = 0; i < 14; i++) this.tone('amb', 'sine', 3750 + Math.random() * 90, 3700, .048, .003, i * .065, pan);
        else if (r < 0.8) for (let i = 0; i < 3; i++) this.tone('amb', 'triangle', 2400 + Math.random() * 300, 2400, 0.08, 0.01, i * 0.5, pan);
        else if (r < 0.86) this.tone('amb', 'sawtooth', 110, 108, 2.2, 0.012, 0, pan);
      } else if (a === 'jungle') {
        // dense rainforest: a constant insect drone, whooping birds, tree frogs, drips from the canopy, a distant howl
        this.ambT = 1.5 + Math.random() * 3;
        for (let i = 0; i < 8; i++) this.tone('amb', 'sine', 3480 + Math.random() * 250, 3410, 0.06, .005, i * 0.07, pan);
        const r = Math.random();
        if (r < 0.3) { const f = 700 + Math.random() * 400; this.tone('amb', 'sine', f, f * 1.9, 0.25, 0.02, 0.2, pan); this.tone('amb', 'sine', f * 1.9, f, 0.3, 0.018, 0.5, pan); }
        else if (r < 0.55) for (let i = 0; i < 5; i++) this.tone('amb', 'triangle', 1800, 1300, 0.05, 0.012, i * 0.11, pan);
        else if (r < 0.75) for (let i = 0; i < 3; i++) this.tone('amb', 'sine', 3000 + Math.random() * 1200, 900, 0.04, 0.012, Math.random() * 1.5, pan);
        else if (r < 0.82) this.tone('amb', 'sawtooth', 240, 180, 1.4, 0.01, 0, pan);
      } else if (a === 'city') {
        // an emptied capital: traffic noise from far districts, car horns, a bell tower, pigeons, a public-address siren
        this.ambT = 2.5 + Math.random() * 5;
        this.tone('amb', 'sawtooth', 70 + Math.random() * 20, 60, 2, 0.006, 0, pan);
        const r = Math.random();
        if (r < 0.25) { const f = 380 + Math.random() * 90; this.tone('amb', 'square', f, f, 0.25, 0.008, 0, pan); this.tone('amb', 'square', f * 1.26, f * 1.26, 0.25, 0.006, 0, pan); }
        else if (r < 0.4) for (let i = 0; i < 4; i++) { this.tone('amb', 'triangle', 392, 390, 1.4, 0.014, i * 1.4, pan); this.tone('amb', 'sine', 784 * 1.19, 784, 0.8, 0.004, i * 1.4, pan); }
        else if (r < 0.6) for (let i = 0; i < 2; i++) this.tone('amb', 'sine', 330, 270, 0.35, 0.014, i * 0.45, pan);
        else if (r < 0.68) { this.tone('amb', 'sine', 560, 840, 2.0, 0.01, 0, pan); this.tone('amb', 'sine', 840, 560, 2.0, 0.01, 2.0, pan); }
      } else {
        this.ambT = 2.5 + Math.random() * 5;
        this.tone('amb', 'square', 58 + Math.random() * 30, 52, 0.5, 0.02, 0, pan);
        if (Math.random() < 0.4) this.tone('amb', 'triangle', 900 + Math.random() * 500, 700, 0.05, 0.02, 0.3, pan);
        if (Math.random() < 0.12) { this.tone('amb', 'sine', 620, 880, 1.2, 0.012, 0, pan); this.tone('amb', 'sine', 880, 620, 1.2, 0.012, 1.2, pan); } // far siren
        if (Math.random() < 0.15) this.play('clack', 'amb', 0.12, 0.4); // loose sheet metal
      }
    }
    if (hollow && inMatch) {
      // Prepare one take per frame during the opening countdown. Keep the
      // wind and rain, replacing the regular battle sounds on the horizon.
      if (this.coldCalls.length) this.voiceKey(this.coldCalls.pop()!);
      this.hollowT -= dt;
      if (this.hollowT <= 0) {
        this.hollowT = 6 + Math.random()*7;
        const angle = Math.random()*Math.PI*2;
        this.play(this.voiceKey(Math.random() < .5 ? 'howler' : 'brute'), 'amb', .27, .38 + Math.random()*.17,
          this.lx + Math.cos(angle)*45, this.ly, this.lz + Math.sin(angle)*45, 37, 130);
      }
      return;
    }
    // the rest of the front: bursts of small-arms fire somewhere over the horizon
    if (inMatch) {
      this.farT -= dt;
      if (this.farT <= 0) {
        this.farT = 4 + Math.random() * 11;
        const ang = Math.random() * 6.28, d = 330 + Math.random() * 160, shots = 2 + ((Math.random() * 6) | 0), gap = 70 + Math.random() * 70;
        const fx = this.lx + Math.cos(ang) * d, fz = this.lz + Math.sin(ang) * d, fy = this.ly;
        for (let i = 0; i < shots; i++) setTimeout(() => this.play(i % 2 ? 'gunFar' : 'gunFarb', 'amb', .78, 0.75 + Math.random() * 0.3, fx, fy, fz, 60, 560), i * gap);
      }
    }
    if (inMatch) {
      this.rumbleT -= dt;
      if (this.rumbleT <= 0) {
        this.rumbleT = 9 + Math.random() * 18;
        const a = Math.random() * 6.28;
        this.play('boom', 'amb', 0.9, 0.55 + Math.random() * 0.2, this.lx + Math.cos(a) * 420, this.ly, this.lz + Math.sin(a) * 420, 80, 700);
      }
    }
  }
}
