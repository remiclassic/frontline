import { mulberry32 } from '../core/math';
import { bpm, movement, scoreStep, type Cue, type Note, type Voice } from './Arrangements';
import bank from './orchestra.json';
import recording from './orchestra.mp3?url';

export { scoreStep, type Cue, type Note } from './Arrangements';

// Seat sections across the stage. All players share a short stereo hall.
const seats: Record<Voice, number> = {
  bass:.15, cello:.32, viola:-.21, violin:-.46, spiccato:.24, horn:-.27, brass:.34,
  harp:-.36, clarinet:.14, flute:-.09, drum:0, frame:-.37, tenor:.42, snare:-.19,
  gong:.16, cymbal:.35, swell:-.33,
};
const sustained = new Set<Voice>(['bass','cello','viola','violin','brass','horn','flute','clarinet']);

function hall(ctx: BaseAudioContext, stage: AudioNode, out: AudioNode) {
  if (!ctx.createConvolver) return;
  const rate = ctx.sampleRate, ir = ctx.createBuffer(2, Math.ceil(2.6*rate), rate);
  const random = mulberry32(481);
  for (let c = 0; c < 2; c++) {
    const channel = ir.getChannelData(c);
    let low = 0;
    for (let i = Math.round(rate*.032); i < channel.length; i++) {
      const t = i/rate;
      low += (random()*2 - 1 - low) * (.09 + .55*Math.exp(-t*3));
      channel[i] = low * Math.exp(-2.25*t);
    }
  }
  const reverb = ctx.createConvolver(), wet = ctx.createGain();
  reverb.buffer = ir;
  wet.gain.value = .91;
  stage.connect(reverb); reverb.connect(wet); wet.connect(out);
}

/** A single transport for the adaptive score. Buffer sources use the audio
 * clock even when rendering stalls. No timers or unbounded note queue. */
export class WoodlandScore {
  readonly ready: Promise<boolean>;
  private loading = true;
  private samples?: AudioBuffer;
  private cue: Cue = 'quiet';
  private part: Cue = 'quiet';
  private next = 0;
  private step = 0;
  private take = 0;
  private visits = new Map<Cue, number>();
  private roundRobin: Partial<Record<Voice, number>> = {};
  private readonly stage: GainNode;
  private readonly output: GainNode;
  private section?: GainNode;
  private random;

  constructor(private ctx: BaseAudioContext, out: AudioNode, seed = Math.random()*2**32) {
    this.random = mulberry32(seed);
    this.stage = ctx.createGain();
    this.stage.gain.value = 1.76;
    this.output = ctx.createGain();
    this.output.gain.value = 0;
    this.stage.connect(this.output);
    this.output.connect(out);
    hall(ctx,this.stage,this.output);
    this.ready = this.load();
  }

  private async load() {
    try {
      const response = await fetch(recording);
      if (!response.ok) throw Error(String(response.status));
      this.samples = await this.ctx.decodeAudioData(await response.arrayBuffer());
      return true;
    } catch (e) {
      console.warn('Orchestra unavailable, using the backup voices.',e);
      return false;
    } finally {
      this.loading = false;
    }
  }

  update(cue: Cue) {
    if (this.loading) return;
    const now = this.ctx.currentTime, part = movement(cue);
    const period = 30 / bpm[cue];
    if (cue !== this.cue) {
      const resume = this.cue === 'quiet';
      this.cue = cue;
      if (resume || cue === 'quiet') this.output.gain.setTargetAtTime(cue === 'quiet' ? 0 : 1,now,.038);
      if (part !== this.part || resume) {
        this.section?.gain.setTargetAtTime(0,now,cue === 'quiet' ? .03 : .19);
        if (cue === 'quiet') return;
        if (part !== this.part) {
          this.part = part;
          this.step = 0;
          this.take = this.visits.get(part) ?? Math.floor(this.random()*3);
          this.visits.set(part,this.take+1);
        }
        this.section = this.ctx.createGain();
        this.section.connect(this.stage);
        this.next = now + .035;
      }
    }
    if (cue === 'quiet') return;
    if (this.next < now) {
      const skipped = Math.ceil((now-this.next)/period);
      this.next += skipped * period;
      this.step += skipped;
    }
    while (this.next < now + .32) {
      for (const note of scoreStep(cue,this.step,this.take)) this.play(note,this.next,period);
      this.next += period;
      this.step++;
    }
  }

  private play({voice,midi,beats,level}: Note, time: number, period: number) {
    const ctx = this.ctx, legato = sustained.has(voice);
    const t = time + this.random() * (legato ? .026 : .012);
    const g = ctx.createGain(), pan = ctx.createStereoPanner?.();
    const detune = (this.random()-.5) * (legato ? .07 : .14);
    const length = beats * period;
    let src: AudioScheduledSourceNode, limit = length+1;
    if (this.samples) {
      const {offset, pitches, takes, length: span} = bank[voice];
      let key = 0;
      for (let i = 1; i < pitches.length; i++)
        if (Math.abs(pitches[i]-midi) < Math.abs(pitches[key]-midi)) key = i;
      const index = this.roundRobin[voice] ?? 0;
      this.roundRobin[voice] = (index+1)%takes;
      const sample = ctx.createBufferSource();
      sample.buffer = this.samples;
      const speed = 2 ** ((midi - pitches[key] + detune)/12);
      sample.playbackRate.value = speed;
      limit = (span-.045)/speed;
      sample.start(t,offset + span*(key*takes+index),span-.045);
      src = sample;
    } else {
      // Preserve rhythm and harmony if the browser cannot decode the bank.
      const osc = ctx.createOscillator();
      osc.type = legato ? 'triangle' : 'sine';
      const f = 440 * 2 ** ((midi+detune-69)/12);
      osc.frequency.setValueAtTime(f,t);
      if (!legato && voice !== 'harp') osc.frequency.exponentialRampToValueAtTime(f*.52,t+.12);
      level *= legato ? .24 : .33;
      if (!legato) limit = voice === 'harp' ? .6 : .19;
      osc.start(t);
      src = osc;
    }
    const attack = legato ? Math.min(.15,length*.18) : .002;
    const end = Math.min(limit,length+(legato ? .48 : .13));
    const peak = level * (.92 + .13*this.random());
    g.gain.setValueAtTime(0,t);
    g.gain.linearRampToValueAtTime(peak,t+attack);
    if (legato) {
      g.gain.linearRampToValueAtTime(peak*1.11,t+end*.56);
      g.gain.linearRampToValueAtTime(peak*.79,t+end*.81);
      g.gain.linearRampToValueAtTime(peak*.15,t+end*.96);
    } else if (this.samples) g.gain.setValueAtTime(peak,t+end*.72);
    g.gain.exponentialRampToValueAtTime(.00001,t+end);
    src.connect(g);
    if (pan) {
      pan.pan.value = seats[voice] + (this.random()-.5)*.13;
      g.connect(pan); pan.connect(this.section!);
    } else g.connect(this.section!);
    src.stop(t+end);
    src.onended = () => { src.disconnect(); g.disconnect(); pan?.disconnect(); };
  }
}
