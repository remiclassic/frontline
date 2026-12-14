import { WoodlandScore, type Cue } from './WoodlandScore';
import { TEAMS } from '../config';
import { Settings } from '../core/Settings';
import { clamp } from '../core/math';

type Bus = 'sfx' | 'amb' | 'ui' | 'radio' | 'music';

/** Fully procedural Web Audio soundscape: synthesised buffers, distance attenuation, stereo pan, per-bus volume. */
/** Background sound of a battlefield. The first four are from before 0.6. */
export type Ambience = 'birds' | 'wind' | 'surf' | 'industrial' | 'alpine' | 'reactor' | 'harbour' | 'jungle' | 'city';
export const AMBIENCES: Ambience[] = ['birds', 'wind', 'surf', 'industrial', 'alpine', 'reactor', 'harbour', 'jungle', 'city'];

// each vehicle has its own voice: pitch range, brightness and extra layers
const ENGINE: Record<string, number[]> = {
  //        base  perSpeed  cutoff  cutPerSpeed  gain  chop  chopHz  wash
  train:[32,2.1,320,18,0.13,0.18,3,0],
  plane:[77,1.6,610,10,0.09,0.18,23,0],
  airship:[39,0.6,265,8,0.08,0.13,5,0],
  recovery:[32,4,230,26,0.12,0.045,8,0],
  sidecar:[78,7,540,46,0.086,0.05,14,0],
  amphibian:[42,3.8,280,30,0.11,0.04,8,0],
  afloat:[42,3.4,260,22,0.1,0.026,7,0.16],
  rover: [46, 5.5, 300, 42, 0.1, 0, 0, 0], atv: [70, 7.5, 460, 60, 0.085, 0, 0, 0], medic: [40, 4.6, 260, 34, 0.11, 0, 0, 0], truck: [34, 4.2, 220, 30, 0.12, 0.03, 7, 0],
  apc: [30, 4.4, 200, 26, 0.13, 0.05, 9, 0], tank: [24, 3.4, 170, 20, 0.15, 0.1, 13, 0], heli: [62, 0.6, 520, 6, 0.07, 0.3, 21, 0], boat: [38, 3.2, 240, 22, 0.09, 0, 0, 0.14],
};

export class AudioManager {
  ctx: AudioContext | null = null;
  private buses = {} as Record<Bus, GainNode>;
  private master!: GainNode;
  private buf: Record<string, AudioBuffer> = {};
  private lx = 0; private ly = 0; private lz = 0; private lyaw = 0;
  private voices = 0;
  private engGain: GainNode | null = null;
  private engOsc: OscillatorNode[] = [];
  private engFilter: BiquadFilterNode | null = null;
  private windGain: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainOn = false;
  private ambT = 3;
  private rumbleT = 12;
  private lastShot = 0;
  // reverb: one send into two procedural impulse responses, crossfaded by where the listener stands
  private revOut: GainNode | null = null;
  private revIn: GainNode | null = null;
  private ambFilter: BiquadFilterNode | null = null;
  private indoorK = 0;
  private indoorWant = 0;
  // extra engine layers: rotor chop, track clatter, water wash
  private chopGain: GainNode | null = null;
  private chopLfo: OscillatorNode | null = null;
  private washGain: GainNode | null = null;
  private engType = '';
  private score?:WoodlandScore;
  private musicLevel=-1;
  private previousSpeed=0;
  private stepSide=1;
  private railAt=0;
  private bellAt=0;
  private engineAt=0;
  private actionUntil=0;
  private duckUntil=0;
  private farT = 6;
  private windBase = 0.16;
  night = false;

  constructor(private settings: Settings) {
    settings.onChange(() => this.applyVolumes());
    const unlock = () => { this.init(); if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume(); };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  init() {
    if (this.ctx) return;
    try { this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)(); } catch { return; }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.003; comp.release.value = 0.2;
    this.master.connect(comp); comp.connect(ctx.destination);
    for (const b of ['sfx', 'amb', 'ui', 'radio', 'music'] as Bus[]) { this.buses[b] = ctx.createGain(); if (b !== 'amb') this.buses[b].connect(this.master); }
    // ambience passes through a filter that muffles it indoors
    this.ambFilter = ctx.createBiquadFilter(); this.ambFilter.type = 'lowpass'; this.ambFilter.frequency.value = 20000;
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
    const mkRev = (buf: AudioBuffer) => { const c = ctx.createConvolver(); c.buffer = buf; const g = ctx.createGain(); g.gain.value = 0; this.buses.sfx.connect(c); c.connect(g); g.connect(this.master); return g; };
    try {
      this.revOut = mkRev(impulse(2.4, 2.6, 0.93, 0.09)); // open ground: a late, dark, long echo
      this.revIn = mkRev(impulse(0.7, 7.5, 0.6, 0.006)); // room: immediate, bright, short
      this.revOut.gain.value = 0.2;
    } catch { /* convolution unavailable: dry mix only */ }
    this.score=new WoodlandScore(ctx,this.buses.music);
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
    const rf = ctx.createBiquadFilter(); rf.type = 'bandpass'; rf.frequency.value = 3200; rf.Q.value = 0.5;
    this.rainGain = ctx.createGain(); this.rainGain.gain.value = 0;
    rain.connect(rf); rf.connect(this.rainGain); this.rainGain.connect(this.buses.amb);
    rain.start();
    // engine
    this.engGain = ctx.createGain(); this.engGain.gain.value = 0;
    this.engFilter = ctx.createBiquadFilter(); this.engFilter.type = 'lowpass'; this.engFilter.frequency.value = 320;
    for (const mult of [1, 1.51, 0.5]) {
      const o = ctx.createOscillator(); o.type = mult === 0.5 ? 'square' : 'sawtooth'; o.frequency.value = 50 * mult;
      (o as any)._m = mult;
      o.connect(this.engFilter); o.start(); this.engOsc.push(o);
    }
    this.engFilter.connect(this.engGain); this.engGain.connect(this.buses.sfx);
    // rotor / track layer: noise chopped by a low oscillator
    {
      const src = ctx.createBufferSource(); src.buffer = this.buf.noise; src.loop = true;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
      const am = ctx.createGain(); am.gain.value = 0;
      this.chopLfo = ctx.createOscillator(); this.chopLfo.type = 'sawtooth'; this.chopLfo.frequency.value = 11;
      const depth = ctx.createGain(); depth.gain.value = 0.5;
      this.chopLfo.connect(depth); depth.connect(am.gain);
      this.chopGain = ctx.createGain(); this.chopGain.gain.value = 0;
      src.connect(f); f.connect(am); am.connect(this.chopGain); this.chopGain.connect(this.buses.sfx);
      src.start(); this.chopLfo.start();
    }
    // water wash for boats and wading vehicles
    {
      const src = ctx.createBufferSource(); src.buffer = this.buf.noise; src.loop = true; src.playbackRate.value = 0.8;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.4;
      this.washGain = ctx.createGain(); this.washGain.gain.value = 0;
      src.connect(f); f.connect(this.washGain); this.washGain.connect(this.buses.sfx);
      src.start();
    }
  }

  /** Where the listener is: 0 outdoors … 1 inside a building. Changes the echo and muffles the world outside. */
  setIndoor(k: number) { this.indoorWant = k; }
  /** Which engine is running under the player ('' for none). */
  setEngine(type: string) { this.engType = type; }
  /** Wind strength for the current weather (0 calm … 1 storm). */
  setWind(k: number) { this.windBase = 0.1 + k * 0.22; }

  applyVolumes() {
    if (!this.ctx) return;
    const d = this.settings.data;
    this.master.gain.value = d.master;
    this.buses.sfx.gain.value = d.sfx;
    this.buses.amb.gain.value = d.ambient;
    this.buses.ui.gain.value = d.ui;
    this.buses.radio.gain.value = d.radio;
    this.buses.music.gain.setTargetAtTime(d.music??.38,this.ctx.currentTime,.07);
  }

  private make(len: number, fn: (t: number, i: number, n: number) => number) {
    const ctx = this.ctx!, sr = ctx.sampleRate, N = Math.floor(len * sr);
    const b = ctx.createBuffer(1, N, sr), d = b.getChannelData(0);
    for (let i = 0; i < N; i++) d[i] = Math.tanh(fn(i / sr, i, N));
    return b;
  }

  frontierCall(kind:'signal'|'final'|'tick'){
    if(kind==='tick'){this.tone('ui','sine',720,530,.11,.09);return;}
    const final=kind==='final';
    (final?[196,293,392,293]:[392,494,587]).forEach((hz,i)=>
      this.tone('ui','triangle',hz*.96,hz,final?.55:.26,.13,i*(final?.27:.11)));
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
    this.play(key,'sfx',swarm?.88:.53,fall?.45:heavy?.58:1,p.x,p.y+1,p.z,swarm?24:8,swarm?135:58);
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
    this.play(key,'sfx',.9,fallen?.62:1,p.x,p.y+2,p.z,16,180);
  }

  private buildBuffers() {
    const sr = this.ctx!.sampleRate;
    this.buf.noise = this.make(2.5, () => Math.random() * 2 - 1);
    const shot = (len: number, k1: number, k2: number, lpc: number, f0: number, body: number) => {
      let lp = 0, ph = 0;
      return this.make(len, (t) => {
        const n = Math.random() * 2 - 1;
        lp += (n - lp) * lpc;
        ph += (f0 * Math.exp(-t * 22) + 38) / sr;
        return n * Math.exp(-t * k1) * 0.75 + lp * Math.exp(-t * k2) * body * 2.4 + Math.sin(ph * 6.283) * Math.exp(-t * 26) * 0.9;
      });
    };
    this.buf.gun0 = shot(0.5, 62, 13, 0.24, 150, 0.9);
    this.buf.gun1 = shot(0.4, 85, 19, 0.3, 190, 0.7);
    this.buf.gun2 = shot(0.55, 50, 10.5, 0.17, 115, 1.05);
    this.buf.gun3 = shot(0.32, 95, 24, 0.34, 210, 0.6);
    this.buf.cannon = shot(0.95, 28, 5.5, 0.07, 75, 1.3);
    // a second take of every weapon so bursts never sound stamped out
    this.buf.gun0b = shot(0.5, 58, 12, 0.22, 140, 0.95);
    this.buf.gun1b = shot(0.4, 90, 20, 0.32, 200, 0.65);
    this.buf.gun2b = shot(0.55, 47, 10, 0.16, 108, 1.1);
    this.buf.gun3b = shot(0.32, 100, 25, 0.36, 225, 0.55);
    // far-off fire: only the low thump and a soft crack survive the distance
    { let lp = 0; this.buf.gunFar = this.make(0.5, (t) => { const n = Math.random() * 2 - 1; lp += (n - lp) * 0.05; return lp * Math.exp(-t * 9) * 3 + Math.sin(6.283 * 70 * t) * Math.exp(-t * 16) * 0.5; }); }
    // metal on metal: magazine release, magazine seated, bolt
    this.buf.magOut = this.make(0.12, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 70) * 0.5 + Math.sin(t * 6.283 * 1400) * Math.exp(-t * 60) * 0.35 + Math.sin(t * 6.283 * 320) * Math.exp(-t * 40) * 0.3);
    this.buf.magIn = this.make(0.16, (t) => { const t2 = t - 0.05; return Math.sin(t * 6.283 * 240) * Math.exp(-t * 45) * 0.6 + (t2 > 0 ? (Math.random() * 2 - 1) * Math.exp(-t2 * 80) * 0.7 + Math.sin(t2 * 6.283 * 1900) * Math.exp(-t2 * 90) * 0.3 : 0); });
    this.buf.bolt = this.make(0.2, (t) => { const t2 = t - 0.09; return (Math.random() * 2 - 1) * Math.exp(-t * 60) * 0.5 + Math.sin(t * 6.283 * 700) * Math.exp(-t * 50) * 0.3 + (t2 > 0 ? (Math.random() * 2 - 1) * Math.exp(-t2 * 75) * 0.85 + Math.sin(t2 * 6.283 * 1100) * Math.exp(-t2 * 80) * 0.4 : 0); });
    { let lp = 0; this.buf.cloth = this.make(0.25, (t, i, n) => { const x = Math.random() * 2 - 1; lp += (x - lp) * 0.2; return lp * Math.sin((i / n) * Math.PI) * 0.9; }); }
    // casing on the ground
    this.buf.brass = this.make(0.18, (t) => { const k = Math.exp(-t * 30); return (Math.sin(t * 6.283 * 4200) + Math.sin(t * 6.283 * 5900) * 0.6) * k * 0.3 * (0.6 + 0.4 * Math.sin(t * 90)); });
    {
      let lp = 0, lp2 = 0, ph = 0;
      this.buf.boom = this.make(2.6, (t) => {
        const n = Math.random() * 2 - 1;
        lp += (n - lp) * (0.02 + 0.2 * Math.exp(-t * 9));
        lp2 += (n - lp2) * 0.006;
        ph += (34 + 60 * Math.exp(-t * 9)) / sr;
        return lp * Math.exp(-t * 2.4) * 3.2 + lp2 * Math.exp(-t * 1.1) * 5 + Math.sin(ph * 6.283) * Math.exp(-t * 5) * 1.2 + n * Math.exp(-t * 40) * 0.8;
      });
    }
    { let lp = 0; this.buf.step = this.make(0.11, (t) => { const n = Math.random() * 2 - 1; lp += (n - lp) * 0.12; return lp * Math.exp(-t * 55) * 3; }); }
    { let lp = 0; this.buf.splash = this.make(0.22, (t) => { const n = Math.random() * 2 - 1; lp += (n - lp) * 0.5; return lp * Math.exp(-t * 18) * Math.min(1, t * 60) * 0.9; }); }
    // A bowed hinge with a descending resonance and a final wooden stop.
    this.buf.hinge=this.make(.76,(t,i,n)=>{
      const f=6.283*(186*t-42*t*t+.07*Math.sin(28*t));
      return Math.sin(Math.PI*i/n)**2*(Math.sin(f)+.35*Math.sin(2.03*f))*(.32+.11*Math.sin(86*t));
    });
    this.buf.click = this.make(0.05, (t) => (Math.random() * 2 - 1) * Math.exp(-t * 160) * 0.8 + Math.sin(t * 6.283 * 2300) * Math.exp(-t * 120) * 0.5);
    this.buf.clack = this.make(0.14, (t) => {
      const a = (Math.random() * 2 - 1) * Math.exp(-t * 90) * 0.7 + Math.sin(t * 6.283 * 900) * Math.exp(-t * 70) * 0.5;
      const t2 = t - 0.07;
      return a + (t2 > 0 ? (Math.random() * 2 - 1) * Math.exp(-t2 * 110) * 0.8 : 0);
    });
    this.buf.thud = this.make(0.2, (t) => Math.sin(6.283 * (90 * t - 120 * t * t)) * Math.exp(-t * 22) * 1.4 + (Math.random() * 2 - 1) * Math.exp(-t * 70) * 0.3);
    { let lp = 0; this.buf.whiz = this.make(0.16, (t, i, n) => { const x = Math.random() * 2 - 1; lp += (x - lp) * 0.6; return (x - lp) * Math.sin((i / n) * Math.PI) * 0.5; }); }
  }

  colossusStep(x:number,y:number,z:number){
    if(!this.ctx)return;
    this.play('thud','sfx',1.3,.38,x,y,z,40,225);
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
    this.play(key,'sfx',long?1.25:alarm?.92:.5,long?.86:1,x,y+14,z,55,370);
  }

  setListener(x: number, y: number, z: number, yaw: number) { this.lx = x; this.ly = y; this.lz = z; this.lyaw = yaw; }

  /** Play a buffer, optionally positioned in the world. */
  play(name: string, bus: Bus, vol = 1, rate = 1, x?: number, y?: number, z?: number, ref = 18, maxD = 320) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running' || !this.buf[name]) return;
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
    if (this.voices > 40) return;
    const src = ctx.createBufferSource();
    src.buffer = this.buf[name];
    src.playbackRate.value = rate;
    const g = ctx.createGain(); g.gain.value = vol;
    let node: AudioNode = src;
    if (cutoff < 16000) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.max(260, cutoff); node.connect(f); node = f; }
    node.connect(g);
    if (pan !== 0 && ctx.createStereoPanner) { const p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.buses[bus]); }
    else g.connect(this.buses[bus]);
    this.voices++;
    src.onended = () => { this.voices--; };
    src.start();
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
    o.start(t); o.stop(t + dur + 0.02);
  }

  // ---------------------------------------------------------------- game sounds
  shot(snd: number, x: number, y: number, z: number, own: boolean, cannon = false) {
    const take = Math.random() < 0.5 ? 'b' : '';
    if (own) { this.play(cannon ? 'cannon' : 'gun' + snd + take, 'sfx', cannon ? 0.95 : 0.6, 0.96 + Math.random() * 0.08); if (!cannon && Math.random() < 0.6) setTimeout(() => this.play('brass', 'sfx', 0.12, 0.85 + Math.random() * 0.4), 380 + Math.random() * 160); return; }
    const now = performance.now();
    if (now - this.lastShot < 12) return;
    this.lastShot = now;
    const d = Math.hypot(x - this.lx, z - this.lz);
    if (!cannon && d > 170) { this.play('gunFar', 'sfx', 1.3, 0.8 + Math.random() * 0.35, x, y, z, 60, 520); return; }
    this.play(cannon ? 'cannon' : 'gun' + snd + take, 'sfx', cannon ? 1.6 : 0.95, 0.92 + Math.random() * 0.16, x, y, z, cannon ? 40 : 20, 430);
  }
  explosion(x: number, y: number, z: number, big: boolean) { this.play('boom', 'sfx', big ? 2 : 1.6, big ? 0.8 : 0.95 + Math.random() * 0.15, x, y, z, 55, 650); }
  whiz(x: number, y: number, z: number) { this.play('whiz', 'sfx', 0.5, 0.8 + Math.random() * 0.6, x, y, z, 4, 30); }
  /** Footsteps change with the ground: soft on grass and snow, sharp on concrete, hollow on wood. */
  step(sprint: boolean, wet: boolean, surface = 'grass', quiet = false) {
    this.stepSide*=-1;
    const pace=sprint?1.24:1;
    this.play('cloth','sfx',(quiet?.024:.075)*pace,pace+this.stepSide*.08+Math.random()*.08);
    if(sprint&&this.stepSide===1)this.play('clack','sfx',.038,.69+Math.random()*.09);
    if (wet || surface === 'water') { this.play('splash', 'sfx', 0.3, 0.85 + Math.random() * 0.3); return; }
    const k = (sprint ? 1.5 : 1) * (quiet ? 0.45 : 1), r = Math.random() * 0.2;
    switch (surface) {
      case 'sand': this.play('step', 'sfx', 0.2 * k, 0.62 + r); break;
      case 'snow': this.play('step', 'sfx', 0.3 * k, 0.5 + r * 0.6); this.play('click', 'sfx', 0.05 * k, 0.45 + r); break;
      case 'gravel': this.play('step', 'sfx', 0.3 * k, 1.2 + r); this.play('click', 'sfx', 0.06 * k, 0.7 + r * 2); break;
      case 'concrete': this.play('thud', 'sfx', 0.13 * k, 1.9 + r); this.play('click', 'sfx', 0.09 * k, 0.6 + r); break;
      case 'wood': this.play('thud', 'sfx', 0.22 * k, 1.35 + r); break;
      default: this.play('step', 'sfx', 0.28 * k, 0.85 + r * 1.5);
    }
  }
  glass(x: number, y: number, z: number) { for (let i = 0; i < 4; i++) setTimeout(() => this.play('click', 'sfx', 0.7, 2.2 + Math.random() * 1.6, x, y, z, 6, 70), i * 35); }
  smash(x: number, y: number, z: number, metal: boolean) { this.play('thud', 'sfx', 0.9, metal ? 1.5 : 0.8, x, y, z, 8, 90); this.play('clack', 'sfx', 0.6, metal ? 0.5 : 0.7 + Math.random() * 0.3, x, y, z, 8, 90); }
  door(x: number, y: number, z: number) { this.play('hinge','sfx',.22,1.4+Math.random()*.2,x,y,z,4,31);this.play('clack', 'sfx', 0.5, 0.55 + Math.random() * 0.1, x, y, z, 4, 40); }
  stepAt(x: number, y: number, z: number, surface='grass', quiet=false) {
    const hard=surface==='wood'||surface==='concrete';
    const pitch=hard?1.42:surface==='snow'?.54:surface==='sand'?.7:surface==='gravel'?1.19:.9;
    this.play(hard?'thud':surface==='water'?'splash':'step','sfx',quiet?.11:.28,pitch+Math.random()*.14,x,y,z,3,28);
  }
  land() { this.play('thud','sfx',.43,.78+Math.random()*.15); this.play('cloth','sfx',.16,.65); }
  hitch(attached:boolean){
    this.play('clack','sfx',.48,attached?.61:.87);
    this.tone('ui','triangle',attached?240:410,attached?410:240,.125,.064,.055);
  }
  pack() { this.play('cloth','ui',.28,.8+Math.random()*.14);this.tone('ui','sine',480,390,.067,.032,.06); }
  /** Magazine out, magazine in, bolt: timed to the weapon's own reload time. */
  reload(seconds = 2.2) {
    const ms = seconds * 1000;
    this.play('cloth', 'sfx', 0.2, 1.1);
    setTimeout(() => this.play('magOut', 'sfx', 0.55, 0.95 + Math.random() * 0.1), ms * 0.2);
    setTimeout(() => this.play('magIn', 'sfx', 0.6, 0.95 + Math.random() * 0.1), ms * 0.62);
    setTimeout(() => this.play('bolt', 'sfx', 0.55, 0.95 + Math.random() * 0.1), ms * 0.88);
  }
  inspect() { this.play('cloth', 'sfx', 0.25, 0.9); setTimeout(() => this.play('click', 'sfx', 0.2, 0.7), 900); setTimeout(() => this.play('cloth', 'sfx', 0.2, 1.2), 1900); }
  vault() { this.play('cloth', 'sfx', 0.4, 0.8); this.play('thud', 'sfx', 0.25, 1.3); }
  dry() { this.play('click', 'sfx', 0.5, 0.8); }
  switchWeapon() { this.play('cloth', 'sfx', 0.25, 1.3); this.play('clack', 'sfx', 0.3, 1.4); }
  hit(kill: boolean, head: boolean) {
    this.play('click', 'ui', 0.55, head ? 1.9 : 1.4);
    if (kill) { this.tone('ui', 'triangle', 880, 1320, 0.16, 0.16, 0.03); }
  }
  hurt() { this.play('thud', 'sfx', 0.7, 0.75); }
  capture(gain: boolean) {
    const notes = gain ? [523, 659, 784, 1047] : [659, 523, 392, 330];
    notes.forEach((f, i) => this.tone('ui', 'triangle', f, f, 0.34, 0.14, i * 0.11));
  }
  gate(x:number,y:number,z:number) {
    this.play('hinge','sfx',.41,.51+Math.random()*.07,x,y+1,z,7,68);
    this.play('thud','sfx',0.72,0.56,x,y,z,6,70);
    if (this.ctx && this.ctx.state==='running') {
      // Keep distant gate sounds spatial, like the door and impact cues.
      this.play('clack','sfx',0.55,0.38,x,y+1,z,6,55);
    }
  }
  whistle() {
    this.tone('sfx','sine',721,936,0.18,0.05);
    this.tone('sfx','sine',1024,936,0.17,0.05,0.16);
  }
  horn() {
    for (const f of [294,370]) this.tone('sfx','triangle',f,f*0.98,0.36,0.18);
  }
  realmTurn(result:number,final:boolean){
    const notes=result>0?[294,370,440,587]:[392,330,294,220];
    notes.slice(0,final?4:2).forEach((f,i)=>this.tone('ui','triangle',f,f,final?0.5:0.24,0.063,i*0.14));
  }
  kingdom(){
    [293.66,440,392,587.33].forEach((f,i)=>{
      this.tone('ui','triangle',f,f,0.48,0.067,i*0.16);
      this.tone('ui','sine',f/2,f/2,0.67,0.044,i*0.16);
    });
  }
  uiHover() { this.tone('ui', 'sine', 1500, 1500, 0.035, 0.035); }
  uiClick() { this.tone('ui', 'square', 620, 420, 0.07, 0.07); this.play('click', 'ui', 0.3, 1.2); }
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
  deploy() { this.tone('ui', 'sawtooth', 110, 220, 0.5, 0.1); this.tone('ui', 'triangle', 440, 880, 0.4, 0.1, 0.1); }
  resupply() { this.play('clack', 'sfx', 0.5, 1.3); this.tone('ui', 'sine', 900, 1200, 0.12, 0.08); }
  revive() { [660, 880, 1100].forEach((f, i) => this.tone('ui', 'sine', f, f, 0.25, 0.12, i * 0.08)); }
  matchEnd(win: boolean) {
    const notes = win ? [392, 523, 659, 784, 1047] : [392, 349, 311, 262, 196];
    notes.forEach((f, i) => this.tone('ui', 'triangle', f, f, 0.7, 0.16, i * 0.18));
    // a held chord underneath: major for a win, minor and falling for a loss
    const chord = win ? [196, 247, 294, 392] : [196, 233, 294];
    chord.forEach((f) => this.tone('ui', 'sine', f, win ? f : f * 0.94, 2.6, 0.07, 0.9));
    this.tone('ui', 'sawtooth', win ? 98 : 73, win ? 98 : 65, 2.4, 0.04, 0.9);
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
    this.duckUntil=t0+2;
    const syll = clamp(Math.round(len / 4.5), 3, 14), sd = 0.115;
    const dur = syll * sd + 0.1;
    const out = ctx.createGain(); out.gain.value = 0.5;
    const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = R.band; band.Q.value = R.q;
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420;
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
    const hg = ctx.createGain(); hg.gain.setValueAtTime(0.05, t0); hg.gain.setValueAtTime(0.05, t0 + dur); hg.gain.linearRampToValueAtTime(0, t0 + dur + 0.05);
    hiss.connect(hg); hg.connect(band);
    hiss.start(t0); hiss.stop(t0 + dur + 0.06);
    this.play('click', 'radio', 0.45, 0.6);
    setTimeout(() => this.play('whiz', 'radio', 0.3, 0.5), (dur + 0.05) * 1000);
  }

  setRain(on: boolean) { this.rainOn = on; }
  /** background layer of the current map */
  ambience: Ambience = 'birds';
  smoke(x: number, y: number, z: number) { this.play('whiz', 'sfx', 0.7, 0.35, x, y, z, 10, 120); }
  build() { this.tone('ui', 'square', 180, 260, 0.09, 0.05); this.tone('ui', 'square', 260, 390, 0.12, 0.05, 0.1); }
  deny() { this.tone('ui', 'square', 190, 140, 0.12, 0.05); }
  award() { this.tone('ui', 'sine', 660, 990, 0.12, 0.05); this.tone('ui', 'sine', 990, 1320, 0.16, 0.045, 0.1); }

  /** Continuous layers: engine pitch, ambient birds and far-off rumble. */
  update(dt:number, engineOn:boolean, speed:number, inMatch:boolean, cue:Cue='quiet', castle=false, snowy=false) {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    if(cue==='active')this.actionUntil=t+3;
    else if(cue!=='field')this.actionUntil=0;
    this.score?.update(this.settings.data.music>0?(cue==='field'&&t<this.actionUntil?'active':cue):'quiet');
    const music=this.settings.data.music*(t<this.duckUntil?.36:1);
    if(this.musicLevel!==music){this.musicLevel=music;this.buses.music.gain.setTargetAtTime(music,t,.17)}
    if(castle&&inMatch&&t>this.bellAt){
      this.bellAt=t+26+Math.random()*19;
      for(const f of [293.66,590,883,1252])this.tone('amb','sine',f,f*.996,2.8,.013,0,.47);
    }
    if(engineOn&&this.engType==='train'&&t>this.railAt&&speed>1){
      this.railAt=t+Math.max(.18,3/speed);
      this.play('clack','sfx',.17,.62+Math.random()*.05);
      this.tone('sfx','triangle',113,75,.094,.052,.075);
    }
    if (this.engGain && this.engFilter) {
      const e = ENGINE[this.engType] ?? ENGINE.rover, sp = Math.abs(speed);
      this.engGain.gain.setTargetAtTime(engineOn ? e[4] : 0, t, 0.12);
      const delta=sp-this.previousSpeed;
      this.previousSpeed=engineOn?sp:0;
      if(engineOn&&t>this.engineAt&&Math.abs(delta)>1.35){
        this.engineAt=t+.48;
        this.play('cloth','sfx',.09,delta<0?.6:1.3);
        this.play('thud','sfx',.12,delta<0?.72:.93);
      }
      const f = e[0] + sp * e[1];
      for (const o of this.engOsc) o.frequency.setTargetAtTime(f * (o as any)._m, t, 0.08);
      this.engFilter.frequency.setTargetAtTime(e[2] + sp * e[3], t, 0.1);
      if (this.chopGain && this.chopLfo) {
        this.chopGain.gain.setTargetAtTime(engineOn ? e[5] * ((this.engType === 'heli' || this.engType === 'airship' || this.engType === 'plane') ? 1 : Math.min(1, sp / 4)) : 0, t, 0.15);
        this.chopLfo.frequency.setTargetAtTime(e[6] ? e[6] + ((this.engType === 'heli' || this.engType === 'airship' || this.engType === 'plane') ? 0 : sp * 1.2) : 11, t, 0.2);
      }
      if (this.washGain) this.washGain.gain.setTargetAtTime(engineOn ? e[7] * Math.min(1, sp / 6) : 0, t, 0.25);
    }
    // reverb and outside-world muffling follow the listener in and out of buildings
    this.indoorK += (this.indoorWant - this.indoorK) * Math.min(1, dt * 5);
    if (this.revOut && this.revIn) {
      this.revOut.gain.setTargetAtTime(0.2 * (1 - this.indoorK), t, 0.1);
      this.revIn.gain.setTargetAtTime(0.34 * this.indoorK, t, 0.1);
    }
    if (this.ambFilter) this.ambFilter.frequency.setTargetAtTime(20000 - this.indoorK * 18800, t, 0.15);
    if (this.windGain) this.windGain.gain.setTargetAtTime(this.windBase * (this.ambience === 'wind' ? 1.5 : this.ambience === 'alpine' ? 1.25 : this.ambience === 'jungle' || this.ambience === 'city' ? 0.6 : 1), t, 1.5);
    if (this.rainGain) this.rainGain.gain.setTargetAtTime(this.rainOn && inMatch ? 0.2 : snowy && inMatch ? .035 : 0, t, 0.6);
    this.ambT -= dt;
    if (this.ambT <= 0 && this.rainOn) this.ambT = 6;
    if (this.ambT <= 0) {
      this.ambT = 3 + Math.random() * 8;
      const pan = Math.random() * 1.6 - 0.8, base = 2200 + Math.random() * 1800, n = 2 + ((Math.random() * 3) | 0);
      const a = this.ambience;
      const chirp = (f: number, n2: number, gap: number, up: number, vol = 0.022, d0 = 0) => { for (let i = 0; i < n2; i++) this.tone('amb', 'sine', f, f * up, 0.07, vol, d0 + i * gap, pan); };
      if (this.night && (a === 'birds' || a === 'surf' || a === 'harbour' || a === 'alpine')) {
        // night: crickets in pulses and the odd owl
        this.ambT = 1.5 + Math.random() * 3;
        for (let i = 0; i < 6; i++) this.tone('amb', 'sine', 4300 + Math.random() * 200, 4300, 0.035, 0.012, i * 0.06, pan);
        if (Math.random() < 0.12) { this.tone('amb', 'sine', 420, 380, 0.35, 0.03, 0.5, pan); this.tone('amb', 'sine', 400, 340, 0.5, 0.03, 1.0, pan); }
      } else if (a === 'birds') {
        const r = Math.random();
        if (r < 0.55) chirp(base, n, 0.12, 1.15 + Math.random() * 0.3);
        else if (r < 0.75) { chirp(base * 0.8, 3, 0.09, 0.8); chirp(base * 1.1, 2, 0.09, 1.3, 0.022, 0.4); }
        else if (r < 0.9) for (let i = 0; i < 3; i++) this.tone('amb', 'sawtooth', 620, 480, 0.16, 0.012, i * 0.28, pan); // crow
        else for (let i = 0; i < 9; i++) this.play('click', 'amb', 0.07, 1.6, undefined); // woodpecker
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
        if (Math.random() < 0.3) for (let i = 0; i < 4; i++) this.play('click', 'amb', 0.05, 0.9 + Math.random() * 0.4, undefined);
      } else if (a === 'harbour') {
        // a warm coast: lapping water, gulls over the harbour, rigging clinking on masts, cicadas in the olive groves, a far horn
        this.ambT = 3 + Math.random() * 4;
        this.play('whiz', 'amb', 0.09 + Math.random() * 0.05, 0.24);
        const r = Math.random();
        if (r < 0.35) { this.tone('amb', 'sine', 1500, 1100, 0.3, 0.018, 0.2, pan); this.tone('amb', 'sine', 1650, 1200, 0.28, 0.016, 0.55, pan); }
        else if (r < 0.6) for (let i = 0; i < 14; i++) this.tone('amb', 'square', 5200, 5200, 0.03, 0.004, i * 0.05, pan);
        else if (r < 0.8) for (let i = 0; i < 3; i++) this.tone('amb', 'triangle', 2400 + Math.random() * 300, 2400, 0.08, 0.01, i * 0.5, pan);
        else if (r < 0.86) this.tone('amb', 'sawtooth', 110, 108, 2.2, 0.012, 0, pan);
      } else if (a === 'jungle') {
        // dense rainforest: a constant insect drone, whooping birds, tree frogs, drips from the canopy, a distant howl
        this.ambT = 1.5 + Math.random() * 3;
        for (let i = 0; i < 8; i++) this.tone('amb', 'sine', 3900 + Math.random() * 300, 3900, 0.06, 0.008, i * 0.07, pan);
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
    // the rest of the front: bursts of small-arms fire somewhere over the horizon
    if (inMatch) {
      this.farT -= dt;
      if (this.farT <= 0) {
        this.farT = 4 + Math.random() * 11;
        const ang = Math.random() * 6.28, d = 330 + Math.random() * 160, shots = 2 + ((Math.random() * 6) | 0), gap = 70 + Math.random() * 70;
        const fx = this.lx + Math.cos(ang) * d, fz = this.lz + Math.sin(ang) * d, fy = this.ly;
        for (let i = 0; i < shots; i++) setTimeout(() => this.play('gunFar', 'amb', 1.1, 0.75 + Math.random() * 0.3, fx, fy, fz, 60, 560), i * gap);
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
