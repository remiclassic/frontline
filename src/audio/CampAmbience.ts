import { mulberry32, smoothstep, TAU } from '../core/math';
import {regional,trails} from '../living/Trails';
import { site } from '../warcamp/Places';
import { MAP, riverX } from '../world/Layout';

type Bed = 'hearth' | 'river';
const fireX = site('fire').x; // The hearth is at z=0, two metres beyond the interaction point.
const rate = 16000;
const random = mulberry32(Math.floor(Math.random() * 2 ** 32));
const noise = () => random() * 2 - 1;

function nearby(x:number, z:number, yaw:number, field:boolean,rain:boolean) {
  if(field&&!rain)for(const [a,b,kind] of trails){
    if(kind!=='fire'&&kind!=='watch')continue;
    const dx=a-x,dz=b-z,d=Math.hypot(dx,dz);
    if(d<13)return {kind:'hearth' as const,gain:.078*smoothstep(13,2,d),
      pan:.76*(dx*Math.cos(yaw)-dz*Math.sin(yaw))/Math.max(3,d)};
  }
  const dx = fireX - x, distance = Math.hypot(dx, z);
  if (distance < 17) return {
    kind: 'hearth' as const,
    gain: .096 * smoothstep(17, 2, distance),
    pan: .76 * (dx * Math.cos(yaw) + z * Math.sin(yaw)) / Math.max(3, distance),
  };
  // The river is wide. Spread the sound across both ears above the channel.
  const offset = MAP?.terrain.river ? riverX(z) - x : Infinity;
  if (Math.abs(offset) < 32) return {
    kind: 'river' as const,
    gain: .135 * smoothstep(32, 6, Math.abs(offset)),
    pan: .53 * Math.tanh(offset / 9) * Math.cos(yaw),
  };
}

/** Render once when first in earshot. Ember snaps decay into a low flutter,
 * while the current has a broader wash and short rising bubble resonances. */
function texture(ctx:AudioContext, kind:Bed) {
  const buffer = ctx.createBuffer(1, rate * 6, rate), data = buffer.getChannelData(0);
  const fire = kind === 'hearth';
  let low = 0, mid = 0, high = 0, swell = 1, target = 1, snap = 0;
  for (let i = 0; i < data.length; i++) {
    if (i % 2700 === 0) target = 1 + noise() * (fire ? .47 : .27);
    swell += (target - swell) * .0009;
    const n = noise();
    high += (n - high) * .63;
    mid += (high - mid) * (fire ? .095 : .32);
    low += (mid - low) * .034;
    if (fire) {
      if (random() < .0016) snap += .05 + .44 * random() ** 5;
      snap *= .986;
      data[i] = (.96 * (mid - low) + .034 * high + snap * (.74 * high + .26 * mid)) * swell;
    } else data[i] = (.58 * (mid - low) + .055 * high) * swell;
  }
  if (!fire) {
    for (let i = 0; i < data.length; i += 110 + Math.floor(random() * 670)) {
      const freq = 380 + random() ** 2 * 1700, level = .04 + random() ** 3 * .21;
      const length = Math.floor(rate * (.014 + random() * .046));
      for (let j = 0; j < length && i+j < data.length; j++) {
        const u = j / length;
        data[i+j] += level * Math.sin(TAU * freq * j / rate * (1 + .24*u)) * Math.sin(Math.PI*u) * (1-u);
      }
    }
  }
  for (let i = 0; i < 96; i++) {
    data[i] *= i / 96;
    data[data.length-1-i] *= i / 96;
  }
  return buffer;
}

/** Fresh, infrequent gestures. Longer hollow dove calls alternate with
 * short fluted phrases by day, and clustered cricket pulses after dusk. */
function wildlife(ctx:AudioContext, night:boolean) {
  const dove = !night && random() < .52;
  const buffer = ctx.createBuffer(1, rate * (night ? 3 : 2), rate), data = buffer.getChannelData(0);
  const pitch = (night ? 3320 : dove ? 390 : 1750) * (1 + .13 * noise());
  const count = night ? 5 : dove ? 3 : 2 + Math.floor(3 * random());
  let start = 0;
  for (let k = 0; k < count; k++) {
    const length = rate * (night ? .235 : dove ? (k ? .37 : .57) : .18) * (1 + .14 * noise());
    const f = pitch * (dove && k ? .89 : 1) * (1 + .024 * noise());
    let phase = 0, breath = 0;
    for (let i = 0; i < length && start+i < data.length; i++) {
      const t = i / rate, u = i / length, arch = Math.sin(Math.PI * u);
      breath += (noise() - breath) * .09;
      const bend = night ? .006 * arch : dove ? .11 * arch - .046*u : .26 * arch - .19*u + .02 * Math.sin(105*t);
      phase += TAU * f / rate * (1 + bend + .008 * breath);
      const pulse = night ? Math.sin(Math.PI * 21 * t) ** 4 : 1;
      data[start+i] = arch * pulse * (.77 * Math.sin(phase) + (night ? 0 : .09 * Math.sin(2*phase)) + .16 * breath);
    }
    start += Math.round(length + rate * (night ? .26 : dove ? .16 : .085) * (1 + .23 * noise()));
  }
  return buffer;
}

function play(ctx:AudioContext, out:AudioNode, buffer:AudioBuffer, loop:boolean) {
  const gain = ctx.createGain(), pan = ctx.createStereoPanner?.();
  gain.gain.value = 0;
  if (pan) { gain.connect(pan); pan.connect(out); }
  else gain.connect(out);
  // Overlap two copies at independent speeds so the crackle and bubbles
  // keep changing even when the listener stands still for a long time.
  const sources = (loop ? [1, .84 + .05 * noise()] : [1]).map(speed => {
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    source.playbackRate.value = speed;
    source.connect(gain);
    source.start(0, loop ? random() * buffer.duration : 0);
    return source;
  });
  let lastLevel = -1, lastPan = -2;
  return {
    set(level:number, position:number) {
      if (Math.abs(level - lastLevel) > .0001) {
        gain.gain.setTargetAtTime(loop ? level * Math.SQRT1_2 : level, ctx.currentTime, loop ? .18 : .015);
        lastLevel = level;
      }
      if (Math.abs(position - lastPan) > .001) {
        pan?.pan.setTargetAtTime(position, ctx.currentTime, .065);
        lastPan = position;
      }
    },
    fade() {
      gain.gain.setTargetAtTime(0, ctx.currentTime, .08);
      for (const source of sources) source.stop(ctx.currentTime + .56);
    },
  };
}

export class CampAmbience {
  private buffers: Partial<Record<Bed,AudioBuffer>> = {};
  private bed?: ReturnType<typeof play> & {kind:Bed};
  private call?: ReturnType<typeof play>;
  private nextCall = 0;
  private readonly field=regional();

  constructor(private ctx:AudioContext, private out:AudioNode) {}

  update(active:boolean, x:number, z:number, yaw:number, night=false, rain=false, calls=active) {
    const here = active ? nearby(x,z,yaw,this.field,rain) : undefined;
    if (this.bed?.kind !== here?.kind) {
      this.bed?.fade();
      this.bed = undefined;
      if (here) {
        const buffer = this.buffers[here.kind] ??= texture(this.ctx, here.kind);
        this.bed = {kind:here.kind, ...play(this.ctx, this.out, buffer, true)};
      }
    }
    if (here) this.bed?.set(here.gain, here.pan);
    if (!calls || rain) {
      this.call?.fade();
      this.call = undefined;
      this.nextCall = 0;
      return;
    }
    const t = this.ctx.currentTime;
    if (!this.nextCall) this.nextCall = t + 2 + random() * 4;
    if (t >= this.nextCall) {
      this.nextCall = t + (night ? 4 + random() * 5 : 7 + random() * 11);
      this.call = play(this.ctx, this.out, wildlife(this.ctx, night), false);
      const level=(night ? .006 : .012) * (1 + .25 * noise()), pan=noise() * .85;
      this.call.set(level,pan);
      return pan;
    }
  }
}
