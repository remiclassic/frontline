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
    // The brief edge carries direction. Darken the tail as it recedes and
    // smooth the high harmonics left by saturation, including on loud hits.
    let body = 0;
    for (let i = 0; i < data.length; i++) {
      const brightness = .64 - .26 * Math.min(1, i / (rate * .16));
      body += (Math.tanh(data[i] * level) - body) * brightness;
      data[i] = .78 * body * Math.min(1, i / 48, (data.length - 1 - i) / 480);
    }
  }

  // Each family gets two independent performances. The brief pitched knock
  // gives way to a noisy body, then a scattering of softer, darker returns.
  function impact(name: string, seconds: number, pitch: number, edge: number, weight: number, level = 1) {
    const data = create(name, seconds);
    const body = pitch * (.94 + random() * .12);
    const decay = seconds * (.118 + random() * .022);
    const snap = edge * (.9 + random() * .2);
    burst(data, 0, snap * .78, .0013, .007, .68);
    burst(data, .001, snap * .24, .002, decay * .49, .54);
    burst(data, .003, body * 2.2, .004, decay, weight);
    burst(data, .018, body * 1.4, .025, decay * 1.5, weight * .33);
    // A short pitch drop as the resonant body settles. Vary its depth
    // independently of the body pitch on each take.
    const bend = body * (.09 + random() * .14);
    for (let i = 0; i < rate * .09; i++) {
      const t = i / rate;
      const fall = Math.exp(-t * 55);
      const phase = TAU * (body * t + bend * (1 - fall) / 55);
      data[i] += .66 * Math.sin(phase) * fall;
    }
    for (let i = 0; i < 4; i++) {
      const start = (.04 + .07 * i + .034 * random()) * seconds;
      burst(data, start, snap / (i + 2), .001 + .002 * i, decay * .5, .3 / (i + 1));
    }
    if (pitch > 150) {
      // A short, bright double hit for the lighter sounds.
      burst(data, .012 + .008 * random(), 2650, .0014, .009, .37);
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
    burst(data, 0, 3650, .002, .024, .68);
    burst(data, .002, 625, .004, .135, .67);
    burst(data, .004, 135, .01, .27, .89);
    burst(data, .06, 82, .12, .52, .45);
    burst(data, .17 + random() * .11, 205, .04, .19, .26);
    for (let i = 0; i < 24; i++) {
      const start = .09 + random() ** 2 * 1.15;
      burst(data, start, 670 + random() * 2800, .002, .008 + .026 * random(), .13 * Math.exp(-start * 1.8));
    }
    finish(data);
  }

  // Also played at low rates for wind, smoke and radio squelch. Keep this
  // rush unpitched, moving from a bright leading edge to a softer wake.
  const air = create('whiz', .19);
  burst(air, 0, 4750, .068, .063, .24);
  burst(air, .04, 2750, .03, .045, .21);
  burst(air, .057, 1350, .025, .037, .20);
  finish(air, 1.6);

  // Render each beat separately. The simulation cues the brakes and contact
  // so pausing between the signal and the landing cannot fire the impact.
  function ring(data: Float32Array, start: number, hz: number, decay: number, level: number, bend = 0) {
    const begin = Math.round(start * rate);
    for (let i = begin; i < data.length; i++) {
      const t = (i - begin) / rate;
      const phase = TAU * (hz * t + bend * (1 - Math.exp(-t * 24)) / 24);
      data[i] += Math.sin(phase) * level * Math.min(1, t * 250) * Math.exp(-t / decay);
    }
  }
  // A two-note brass beacon with a hard mechanical attack.
  const beacon = create('mechInbound', .84);
  for (const [start, pitch] of [[0, 293.66], [.18, 440]]) {
    burst(beacon, start, 1540, .002, .025, .38);
    ring(beacon, start, pitch, .14, .32, -16);
    ring(beacon, start, pitch * 2.015, .092, .2);
    ring(beacon, start, pitch * 3.47, .072, .13);
  }
  finish(beacon);

  // A falling turbine whistle disappears into two widening jets of air.
  const brake = create('mechBrake', .75);
  for (let i = 0; i < brake.length; i++) {
    const u = i / brake.length;
    const phase = TAU * .75 * (560 * u - 222 * u * u);
    brake[i] = Math.sin(Math.PI * u) * (.15 * Math.sin(phase) + .07 * Math.sin(phase * 1.515));
  }
  burst(brake, 0, 1560, .43, .58, .39);
  burst(brake, .28, 490, .32, .49, .49);
  burst(brake, .49, 158, .13, .21, .52);
  finish(brake);

  // Ground strike, chassis compression, then the two suspension locks
  // engaging a fraction apart as the low rumble rolls away.
  const land = create('mechLand', 1.64);
  burst(land, 0, 2530, .002, .028, .75);
  burst(land, .003, 276, .007, .13, .69);
  burst(land, .016, 105, .036, .37, .47);
  ring(land, .005, 49, .22, .83, 78);
  ring(land, .008, 119, .16, .38, 39);
  ring(land, .011, 361, .19, .21);
  burst(land, .074, 1580, .116, .15, .35);
  for (const start of [.31, .395]) {
    burst(land, start, 1850, .002, .023, .49);
    ring(land, start, 166, .088, .33, 18);
    ring(land, start, 486, .12, .18);
  }
  finish(land);
  return bank;
}
