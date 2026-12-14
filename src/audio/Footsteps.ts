import type { AudioManager } from './Audio';
import type { Surface } from '../player/PlayerController';
import { mulberry32, TAU } from '../core/math';

const surfaces: Surface[] = ['grass', 'sand', 'snow', 'gravel', 'concrete', 'wood', 'water'];
const takes = 4;
const rate = 24000;
const ms = rate / 1000;

/** Bake heel, toe, disturbed ground and clothing into one mono voice per contact.
 * Times are in ms. Each take gets its own timing as well as fresh noise. */
function render(data: Float32Array, surface: Surface | 'landing', random: () => number) {
  function rustle(at: number, attack: number, decay: number, hz: number, level: number) {
    const start = Math.round(at * ms), end = Math.min(data.length, start + Math.ceil(5 * decay * ms));
    const k = 1 - Math.exp(-TAU * hz / rate), fall = Math.exp(-1 / (decay * ms));
    let low = 0, mid = 0, bass = 0, gain = level / Math.sqrt(k);
    for (let i = start; i < end; i++) {
      low += k * (random() * 2 - 1 - low);
      mid += k * (low - mid);
      bass += k * .22 * (mid - bass);
      data[i] += (mid - bass) * gain * Math.min(1, (i - start) / (ms * attack));
      gain *= fall;
    }
  }

  function ring(at: number, hz: number, decay: number, gain: number, endHz = hz) {
    const start = Math.round(at * ms), end = Math.min(data.length, start + Math.ceil(5 * decay * ms));
    const fall = Math.exp(-1 / (decay * ms));
    const target = TAU * endHz / rate;
    let phase = 0, step = TAU * hz / rate;
    for (let i = start; i < end; i++) {
      data[i] += Math.sin(phase) * gain;
      phase += step;
      step += (target - step) * (1 - fall);
      gain *= fall;
    }
  }

  const toe = 44 + random() * 28;
  const hard = surface === 'wood' || surface === 'concrete';
  const weight = surface === 'water' ? .48 : surface === 'landing' ? 1.5 : 1;
  rustle(0, hard ? 2 : 6, 38, 215, weight * .87);
  rustle(toe, 7, 31, 320, weight * .55);
  rustle(toe + 15, 45, 75, 1600, .23); // coat follows the weight shift
  rustle(toe + 62, 30, 50, 930, .16);

  switch (surface) {
    case 'wood':
      ring(1, 132, 42, .32);
      ring(2, 311, 23, .14);
      ring(toe, 204, 27, .17);
      rustle(0, 1, 10, 1900, .65);
      break;
    case 'concrete':
      rustle(0, 1.3, 10, 2900, .92);
      rustle(toe, 2, 13, 1750, .62);
      rustle(toe + 12, 8, 18, 4300, .18);
      break;
    case 'gravel':
      rustle(2, 4, 54, 1180, .55);
      for (let i = 0; i < 26; i++) {
        const at = random() ** 2 * 179;
        const f = 1100 + random() * 3400;
        rustle(at, .45, 3, f, .2 + random() * .55);
        ring(at, f, 2, .09);
      }
      break;
    case 'snow':
      // Compressed snow creaks, then breaks into a softer crunch.
      rustle(4, 20, 65, 720, .78);
      for (let i = 0; i < 57; i++) rustle(random() * 142, 1, 4, 2600 + random() * 3500, .29);
      break;
    case 'sand':
      rustle(0, 9, 46, 520, .61);
      rustle(toe, 29, 70, 3200, .38);
      break;
    case 'water':
      rustle(0, 7, 55, 650, .95);
      rustle(10, 21, 60, 3900, .71);
      for (let i = 0; i < 20; i++) {
        const at = 19 + random() * 208;
        rustle(at, 1, 8, 2600, .25);
        const pitch = 400 + random() * 1450;
        ring(at, pitch, 7, .09, pitch + 340);
      }
      break;
    case 'grass':
      rustle(3, 7, 40, 950, .52);
      for (let i = 0; i < 18; i++) rustle(random() * 149, 3, 9, 1500 + random() * 2700, .26);
      rustle(toe + 13, 14, 24, 570, .45);
      break;
    case 'landing':
      ring(0, 101, 43, .54, 54);
      rustle(2, 2, 22, 1450, .88);
      rustle(toe, 6, 63, 660, .74);
      rustle(toe + 38, 24, 58, 2300, .28);
      break;
  }
  for (let i = 0; i < data.length; i++) {
    const sample = data[i];
    data[i] = sample / Math.sqrt(1 + sample * sample) * Math.min(1, (data.length - 1 - i) / (20 * ms));
  }
}

/** Reuse the spatial mixer and its voice limit, including in a crowd. */
export class Footsteps {
  private last = 0;
  private lastNearby = 0;
  private side = 1;
  private audio: Pick<AudioManager, 'play'>;

  constructor(audio: Pick<AudioManager, 'play'>) { this.audio = audio; }

  build(ctx: Pick<AudioContext, 'createBuffer'>, buffers: Record<string, AudioBuffer>) {
    const random = mulberry32(0x7185);
    for (const surface of [...surfaces, 'landing' as const]) {
      for (let i = 0; i < takes; i++) {
        const buffer = ctx.createBuffer(1, 320 * ms, rate);
        render(buffer.getChannelData(0), surface, random);
        buffers['boot-' + surface + i] = buffer;
      }
    }
  }

  private take(surface: string, nearby = false) {
    const ground = surface === 'landing' || surfaces.includes(surface as Surface) ? surface : 'grass';
    const key = nearby ? 'lastNearby' : 'last';
    this[key] = (this[key] + 1 + Math.floor(Math.random() * (takes - 1))) % takes;
    return 'boot-' + ground + this[key];
  }

  step(sprint: boolean, wet: boolean, surface = 'grass', quiet = false) {
    this.side *= -1;
    const gain = (quiet ? .105 : sprint ? .33 : .215) * (.9 + Math.random() * .2);
    const pitch = (sprint ? 1.06 : .97) + .035 * this.side + Math.random() * .055;
    this.audio.play(this.take(wet ? 'water' : surface), 'sfx', gain, pitch);
  }

  stepAt(x: number, y: number, z: number, surface = 'grass', quiet = false) {
    this.audio.play(this.take(surface, true), 'sfx', quiet ? .1 : .22, .91 + Math.random() * .19, x, y, z, 3, 28);
  }

  land() {
    this.audio.play(this.take('landing'), 'sfx', .49, .92 + Math.random() * .14);
  }
}
