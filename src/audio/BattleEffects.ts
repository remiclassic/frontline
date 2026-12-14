import { mulberry32, TAU } from '../core/math';

// Mono takes are rendered once. The mixer still owns direction, distance and
// room reflections, so even the busiest impacts cost one source at playback.
export function buildBattleEffects(ctx: Pick<BaseAudioContext, 'createBuffer'>) {
  const rate = 32000;
  const random = mulberry32(0x51e77);
  const bank: Record<string, AudioBuffer> = {};
  const create = (name: string, seconds: number) => {
    const buffer = ctx.createBuffer(1, Math.round(seconds * rate), rate);
    bank[name] = buffer;
    return buffer.getChannelData(0);
  };

  // A short band of air or grit. Normalize the low-pass noise power so a
  // darker layer can be voiced by ear at the same level as a brighter one.
  function burst(data: Float32Array, start: number, hz: number, attack: number, decay: number, level: number) {
    const begin = Math.round(start * rate);
    const end = Math.min(data.length, begin + Math.round(7 * decay * rate));
    const low = 1 - Math.exp(-TAU * hz / rate);
    const high = 1 - Math.exp(-TAU * hz * .24 / rate);
    const fall = Math.exp(-1 / (decay * rate));
    let gain = level * Math.sqrt(3 * (2 - low) / low);
    let smooth = 0, bass = 0;
    for (let i = begin; i < end; i++) {
      smooth += (random() * 2 - 1 - smooth) * low;
      bass += (smooth - bass) * high;
      data[i] += (smooth - bass) * gain * Math.min(1, (i - begin) / (attack * rate));
      gain *= fall;
    }
  }

  function finish(data: Float32Array, level = 1) {
    // Round the strongest transients, and release to zero at both cut points.
    for (let i = 0; i < data.length; i++) {
      data[i] = .96 * Math.tanh(data[i] * level) * Math.min(1, i / 12, (data.length - 1 - i) / 480);
    }
  }

  // Each family gets two independent performances. The brief pitched knock
  // gives way to a noisy body, then a scattering of softer, darker returns.
  function impact(name: string, seconds: number, pitch: number, edge: number, weight: number, level = 1) {
    const data = create(name, seconds);
    const body = pitch * (.94 + random() * .12);
    const decay = seconds * (.118 + random() * .022);
    const snap = edge * (.9 + random() * .2);
    burst(data, 0, snap, .0004, .006, .84);
    burst(data, .001, snap * .28, .001, decay * .49, .58);
    burst(data, .003, body * 2.2, .004, decay, weight);
    burst(data, .018, body * 1.4, .025, decay * 1.5, weight * .33);
    for (let i = 0; i < rate * .09; i++) {
      const t = i / rate;
      data[i] += .72 * Math.sin(TAU * body * t) * Math.exp(-t * 55);
    }
    for (let i = 0; i < 4; i++) {
      const start = (.04 + .07 * i + .034 * random()) * seconds;
      burst(data, start, snap / (i + 2), .001 + .002 * i, decay * .5, .3 / (i + 1));
    }
    if (pitch > 150) {
      // A short, bright double hit for the lighter sounds.
      burst(data, .012 + .008 * random(), 3200, .0006, .008, .43);
    } else {
      // Longer, separated reflections for the heavy ones.
      burst(data, seconds * (.23 + .05 * random()), snap * .24, .002, decay * .43, .14);
    }
    finish(data, level);
  }

  for (const take of ['', 'b']) {
    impact('gun0' + take, .5, 126, 5450, .64);
    impact('gun1' + take, .4, 171, 7100, .53);
    impact('gun2' + take, .59, 91, 2950, .78);
    impact('gun3' + take, .29, 214, 8200, .42);
    impact('cannon' + take, 1.04, 68, 2400, .7, .85);
    impact('gunFar' + take, .54, 83, 465, .47, .64);

    // Rolling low end, a second swell, then small, irregular debris sounds.
    const data = create('boom' + take, 2.6);
    burst(data, 0, 5100, .0008, .023, .93);
    burst(data, .002, 680, .003, .135, .73);
    burst(data, .004, 135, .01, .27, .89);
    burst(data, .06, 82, .12, .52, .45);
    burst(data, .17 + random() * .11, 205, .04, .19, .26);
    for (let i = 0; i < 24; i++) {
      const start = .09 + random() ** 2 * 1.15;
      burst(data, start, 670 + random() * 3900, .001, .008 + .026 * random(), .15 * Math.exp(-start * 1.8));
    }
    finish(data);
  }

  // Also played at low rates for wind, smoke and radio squelch. Keep this
  // rush unpitched, moving from a bright leading edge to a softer wake.
  const air = create('whiz', .19);
  burst(air, 0, 7500, .068, .063, .26);
  burst(air, .04, 3700, .03, .045, .21);
  burst(air, .057, 1700, .025, .037, .18);
  finish(air, 1.4);
  return bank;
}
