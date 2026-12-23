import { mulberry32, TAU } from '../core/math';
import recording from './vehicles.mp3?url';
import slices from './vehicles.json';

export type Bed = Exclude<keyof typeof slices, 'starter' | 'crank' | 'brake'> | 'exhaust' | 'tracks' | 'rotor' | 'air' | 'servo';
type Buffers = Record<string, AudioBuffer>;

// Keep the motor centred. Spread only the diffuse layers around it using
// another stretch of the same texture, with a common centre for mono playback.
function spread(buffer: AudioBuffer) {
  if (buffer.numberOfChannels !== 2) return;
  const left = buffer.getChannelData(0), right = buffer.getChannelData(1);
  const offset = Math.floor(left.length*.387);
  for (let i=0; i<left.length; i++) right[i] = left[(i+offset)%left.length];
  for (let i=0; i<left.length; i++) {
    const a = left[i], b = right[i];
    left[i] = .95*a + .31*b;
    right[i] = .31*a + .95*b;
  }
}

/** These layers also work before the recordings arrive. Each loop is a
 * whole number of uneven pressure pulses or shoe contacts. */
export function buildMotorLayers(ctx: BaseAudioContext, buffers: Buffers) {
  const random = mulberry32(714);
  const rate = 24000;
  for (const name of ['exhaust', 'rotor', 'tracks', 'air', 'servo'] as const) {
    const buffer = ctx.createBuffer(name === 'air' || name === 'tracks' ? 2 : 1, rate * 2, rate);
    const data = buffer.getChannelData(0);
    const hits = { exhaust: 192, rotor: 38, tracks: 32, air: 8, servo: 48 }[name];
    for (let i = 0; i < hits; i++) {
      const start = Math.round((i + random() * (name === 'tracks' ? .24 : .065)) * data.length / hits);
      const weight = (.77 + .34 * random()) * (i % 4 ? .85 : 1.2);
      const ring = 910 + random()*480;
      let lp = 0;
      const length = name === 'air' ? rate / 2 : rate / 10;
      for (let j = 0; j < length; j++) {
        const t = j / rate, a = t * TAU;
        lp += ((random() * 2 - 1) - lp) * (name === 'tracks' ? .42 : name === 'rotor' ? .074 : .13);
        let pulse: number;
        if (name === 'exhaust') {
          // Combustion pop, reflected pressure wave and tailpipe turbulence.
          pulse = Math.exp(-t*195) * (Math.sin(a*148) + .54*Math.sin(a*315) + lp)
            + Math.exp(-t*92) * (.63*Math.sin(a*81) - .27*Math.sin(a*214));
        } else if (name === 'tracks') {
          pulse = Math.exp(-t*70) * (lp*1.1 + .26*Math.sin(a*307))
            + Math.exp(-t*36) * (.16*Math.sin(a*ring) + .42*Math.sin(a*88));
        } else if (name === 'rotor') {
          pulse = Math.exp(-t*55) * Math.min(1,t*160) *
            (lp*2.4 + Math.sin(a*58) + .26*Math.sin(a*123));
        } else if (name === 'servo') {
          pulse = Math.exp(-t*42) * (.34*Math.sin(a*304) + .22*Math.sin(a*539) + lp);
        } else pulse = Math.sin(a) * lp;
        data[(start+j) % data.length] += weight * pulse * Math.min(1, j / 18);
      }
    }
    const level = .125 * Math.sqrt(data.length / data.reduce((s,x) => s+x*x, 0));
    for (let i=0; i<data.length; i++) data[i] *= level;
    spread(buffer);
    buffers[name] = buffer;
  }
}

/** Read slices at the browser's decoded rate. Overlap the repeated margin
 * across each wrap to remove residual MP3/resampling discontinuities. */
export async function loadVehicleBank(ctx: BaseAudioContext, buffers: Buffers) {
  const response = await fetch(recording);
  if (!response.ok) return false;
  const bank = await ctx.decodeAudioData(await response.arrayBuffer());
  const src = bank.getChannelData(0), rate = bank.sampleRate;
  const clips: Buffers = {};
  for (const [name, [start, duration]] of Object.entries(slices)) {
    const offset = Math.round(start*rate), length = Math.round(duration*rate);
    if (offset + length > src.length) return false;
    const stereo = name === 'road' || name === 'grit' || name === 'wash' || name === 'steam';
    const buffer = ctx.createBuffer(stereo ? 2 : 1, length, rate);
    const d = buffer.getChannelData(0);
    d.set(src.subarray(offset, offset + length));
    const hit = name === 'starter' || name === 'crank' || name === 'brake';
    const n = Math.round(rate * (hit ? .003 : .022));
    for (let i=0; i<n; i++) {
      const k = i/n;
      if (hit) {
        d[i] *= k;
        d[length-1-i] *= k;
      } else d[length-1-i] = k*d[length-1-i] + (1-k)*src[offset-1-i];
    }
    spread(buffer);
    clips[name] = buffer;
  }
  Object.assign(buffers, clips);
  return true;
}
