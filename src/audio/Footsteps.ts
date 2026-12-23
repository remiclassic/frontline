import type { AudioManager } from './Audio';
import type { Position } from './LandscapeAudio';
import recording from './steps.mp3?url';

// Same order as tools/footsteps.py. Even and odd takes are opposite feet.
const grounds = ['grass', 'dirt', 'gravel', 'concrete', 'wood', 'sand', 'snow', 'mud', 'water', 'landing'];
const takes = 6;
const slot = .36;
const fallback = ['hay', 'hay', 'hay', 'wood', 'wood', 'cloth', 'cloth', 'hay', 'cloth', 'thud'];

/** Split once at the browser's decoded rate. Keep the dry foley available
 * during the first download or when the recordings cannot be decoded. */
export class Footsteps {
  private local = [0, 1];
  private nearby = [0, 1];
  private loaded = false;
  ready: Promise<boolean> = Promise.resolve(false);

  constructor(private audio: Pick<AudioManager, 'play'>) {}

  build(ctx: Pick<BaseAudioContext, 'createBuffer' | 'decodeAudioData'>, buffers: Record<string, AudioBuffer>) {
    this.ready = this.load(ctx, buffers).catch(() => false);
  }

  private async load(ctx: Pick<BaseAudioContext, 'createBuffer' | 'decodeAudioData'>, buffers: Record<string, AudioBuffer>) {
    const response = await fetch(recording);
    if (!response.ok) return false;
    const bank = await ctx.decodeAudioData(await response.arrayBuffer());
    const samples = bank.getChannelData(0), rate = bank.sampleRate;
    const length = Math.round(.345 * rate);
    if (samples.length < Math.round((grounds.length * takes - 1) * slot * rate) + length) return false;
    const clips: Record<string, AudioBuffer> = {};
    for (const [g, ground] of grounds.entries()) {
      for (let i = 0; i < takes; i++) {
        const buffer = ctx.createBuffer(1, length, rate);
        const start = Math.round((g * takes + i) * slot * rate);
        const data = buffer.getChannelData(0);
        data.set(samples.subarray(start, start + length));
        const fade = Math.round(.003 * rate);
        for (let j = 0; j < fade; j++) {
          data[j] *= j / fade;
          data[length - 1 - j] *= j / fade;
        }
        clips['boot-' + ground + i] = buffer;
      }
    }
    Object.assign(buffers, clips);
    this.loaded = true;
    return true;
  }

  private take(surface: string, history = this.local) {
    const index = Math.max(0, grounds.indexOf(surface));
    if (!this.loaded) return fallback[index];
    // Alternate sides without reusing the last take for that foot. Other
    // characters never advance the listener's stride.
    const next = (history[0] + (Math.random() < .5 ? 2 : 4)) % takes;
    history[0] = history[1];
    history[1] = next;
    return 'boot-' + grounds[index] + next;
  }

  step(sprint: boolean, wet: boolean, surface = 'grass', quiet = false, origin?: Position) {
    // Short, light taps during the run. A lower, heavier push-off lets
    // the player hear exactly when the wall released their momentum.
    if(!wet && (surface==='wall'||surface==='wallKick')){
      const kick=surface==='wallKick';
      this.audio.play(this.take(kick?'landing':'concrete'),'steps',kick?.265:.166,
        (kick?1.08:1.24)+Math.random()*.07, origin);
      return;
    }
    // Put less weight on the return step. A fast gait can otherwise
    // sound like a drum roll even when every contact is a different take.
    const weight = this.local[0] % 2 ? .78 : 1;
    const gain = (quiet ? .069 : sprint ? .218 : .16) * weight * (.89 + Math.random() * .22);
    const pitch = (quiet ? .9 : sprint ? 1.025 : .955) + Math.random() * .075;
    this.audio.play(this.take(wet ? 'water' : surface), 'steps', gain, pitch, origin);
  }

  stepAt(x: number, y: number, z: number, surface = 'grass', quiet = false) {
    this.audio.play(this.take(surface, this.nearby), 'steps', quiet ? .072 : .165, .92 + Math.random() * .14, x, y, z, 3, 28);
  }

  land(heavy=false, origin?: Position) {
    this.audio.play(this.take('landing'), 'steps', heavy?.395:.29, (heavy?.63:.89)+Math.random()*.1, origin);
  }
}
