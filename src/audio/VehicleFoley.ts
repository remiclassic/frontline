import { mulberry32, TAU } from '../core/math';

/** Render each action as one mono source. All gesture times are in milliseconds. */
export function buildVehicleFoley(ctx: Pick<BaseAudioContext, 'createBuffer' | 'sampleRate'>,
  buffers: Record<string, AudioBuffer>): void {
  const rate = Math.min(32000, ctx.sampleRate), ms = rate / 1000;
  const random = mulberry32(0x61786c65);

  function clip(name: string, duration: number, render: (d: Float32Array) => void) {
    const buffer = ctx.createBuffer(1, Math.round(duration * ms), rate);
    const d = buffer.getChannelData(0);
    render(d);
    // Match the short impulses and sustained horn by energy. Roll off DC after
    // soft clipping so the asymmetry of a big first strike leaves no offset.
    const gain = .119 * Math.sqrt(d.length / d.reduce((sum, x) => sum + x * x, 0));
    const k = 1 - Math.exp(-TAU * 23 / rate);
    let dc = 0;
    for (let i = 0; i < d.length; i++) {
      const x = .72 * Math.tanh(d[i] * gain / .72);
      dc += (x - dc) * k;
      d[i] = (x - dc) * Math.min(1, i / ms, (d.length - 1 - i) / (14 * ms));
    }
    buffers[name] = buffer;
  }

  // A short contact excites several inharmonic modes of the surrounding metal.
  function ring(d: Float32Array, at: number, hz: number, gain: number, decay: number, bend = 0) {
    const start = Math.round(at * ms), end = Math.min(d.length, start + 7 * decay * ms);
    const fall = Math.exp(-1 / (decay * ms)), settle = Math.exp(-1 / (13 * ms));
    let phase = 0;
    for (let i = start; i < end; i++) {
      d[i] += gain * Math.sin(phase) * Math.min(1, (i - start) / (1.4 * ms));
      phase += TAU * (hz + bend) / rate;
      bend *= settle;
      gain *= fall;
    }
  }

  function rub(d: Float32Array, at: number, hz: number, gain: number, decay: number, attack = 1) {
    const start = Math.round(at * ms), end = Math.min(d.length, start + 7 * decay * ms);
    const k = 1 - Math.exp(-TAU * hz / rate), fall = Math.exp(-1 / (decay * ms));
    let first = 0, second = 0, low = 0;
    gain /= Math.sqrt(k);
    for (let i = start; i < end; i++) {
      first += (random() * 2 - 1 - first) * k;
      second += (first - second) * k;
      low += (second - low) * k * .24;
      d[i] += gain * (second - low) * Math.min(1, (i - start) / (attack * ms));
      gain *= fall;
    }
  }

  function strike(d: Float32Array, at: number, hz: number, gain: number, decay: number) {
    rub(d, at, Math.min(3500, hz * 6), gain * 1.4, 8);
    rub(d, at + 2, hz * 1.8, gain * 1.2, decay, 4);
    ring(d, at, hz, gain * .6, decay, hz * .18);
    ring(d, at + 1, hz * 2.36, gain * .27, decay * .55);
  }

  clip('gear', 184, d => {
    strike(d, 0, 532, .52, 10);
    rub(d, 5, 1770, .61, 24, 13);
    strike(d, 47, 241, .73, 15);
    strike(d, 85, 128, .42, 20);
  });

  clip('hatch', 370, d => {
    rub(d, 0, 470, .83, 45, 34);
    strike(d, 7, 604, .46, 13);
    strike(d, 55, 110, 1, 47);
    ring(d, 58, 64, .51, 54, 51);
    ring(d, 57, 337, .17, 55);
    strike(d, 80, 704, .65, 13);
    strike(d, 137, 247, .22, 21);
  });

  clip('chassis', 320, d => {
    strike(d, 0, 86, 1, 42);
    ring(d, 5, 53, .66, 64, 33);
    rub(d, 20, 380, .73, 60, 22);
    strike(d, 89, 127, .4, 32);
    for (const at of [28, 41, 69, 102, 118, 159, 194]) {
      strike(d, at, 460 + 370 * random(), .42 * Math.exp(-at / 163), 11);
    }
  });

  clip('rail', 245, d => {
    for (const [at, gain] of [[0, 1], [90, .79]]) {
      rub(d, at, 3720, gain, 7);
      ring(d, at + 1, 1223, .12 * gain, 50);
      ring(d, at + 2, 1786, .08 * gain, 41);
      ring(d, at + 4, 612, .11 * gain, 31);
      rub(d, at + 3, 1740, gain * .65, 19);
      rub(d, at + 5, 247, gain, 32);
      ring(d, at + 7, 92, .32 * gain, 23, 23);
    }
  });

  clip('carHorn', 410, d => {
    // Two diaphragms catch and release a few milliseconds apart. Pressure
    // settles into a steady pitch while the high harmonics bloom, then recede.
    strike(d, 0, 420, .28, 11);
    for (const [at, hz, hold] of [[6, 403, 293], [14, 501, 279]]) {
      const start = Math.round(at * ms);
      let phase = 0, flutter = 0;
      for (let i = start; i < d.length; i++) {
        const t = (i - start) / ms, off = Math.max(0, t - hold);
        const level = (1 - Math.exp(-t / 9)) * Math.exp(-off / 19);
        flutter += (random() - .5 - flutter) * .075;
        phase += TAU * (hz - 31 * Math.exp(-t / 8) - .31 * off + 7 * flutter) / rate;
        const body = .79 * Math.sin(phase) + .49 * Math.sin(2 * phase + .54);
        const edge = .44 * Math.sin(3 * phase + 1.2) + .19 * Math.sin(4 * phase)
          + .16 * Math.sin(5 * phase + .7) + .09 * Math.sin(7 * phase);
        d[i] += level * (body + level * edge) * (1 + flutter * .34);
      }
    }
    rub(d, 9, 2130, .31, 61, 6);
    strike(d, 307, 313, .26, 12);
  });
}
