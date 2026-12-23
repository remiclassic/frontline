import { mulberry32, TAU } from '../core/math';

/** Render each gesture into a single spatial voice at startup. Times are in ms. */
export function buildFoley(ctx: Pick<BaseAudioContext, 'createBuffer'>): Record<string, AudioBuffer> {
  const rate = 24000, ms = rate / 1000;
  const random = mulberry32(0x6f616b);
  const bank: Record<string, AudioBuffer> = {};
  function make(name: string, length: number) {
    const buffer = ctx.createBuffer(1, length * ms, rate);
    bank[name] = buffer;
    return buffer.getChannelData(0);
  }

  // Two low passes soften the edge. Subtract slow motion so a scrape does
  // not double the low end of the body resonating under it.
  function rub(data: Float32Array, at: number, hz: number, gain: number, decay: number, attack = 2) {
    const start = Math.round(at * ms), end = Math.min(data.length, start + 7 * decay * ms);
    const k = 1 - Math.exp(-TAU * hz / rate), fall = Math.exp(-1 / (decay * ms));
    let hi = 0, mid = 0, low = 0, level = gain / Math.sqrt(k);
    for (let i = start; i < end; i++) {
      hi += (random() * 2 - 1 - hi) * k;
      mid += (hi - mid) * k;
      low += (mid - low) * k * .25;
      data[i] += (mid - low) * level * Math.min(1, (i - start) / (attack * ms));
      level *= fall;
    }
  }

  function ring(data: Float32Array, at: number, hz: number, gain: number, decay: number, bend = 0) {
    const start = Math.round(at * ms), end = Math.min(data.length, start + 7 * decay * ms);
    const fall = Math.exp(-1 / (decay * ms));
    let phase = 0, step = TAU * hz / rate;
    for (let i = start; i < end; i++) {
      data[i] += Math.sin(phase) * gain * Math.min(1, (i - start) / (2 * ms));
      phase += step;
      step += (TAU * (hz + bend) / rate - step) * (1 - fall);
      gain *= fall;
    }
  }

  // A padded strike excites the object, then the contact point damps its
  // higher partials first. The lighter return is offset from the main hit.
  function tap(data: Float32Array, at: number, hz: number, gain: number, decay: number) {
    rub(data, at, Math.min(2600, hz * 4), gain, 8);
    ring(data, at, hz, gain * .62, decay, -hz * .041);
    ring(data, at + .8, hz * 2.38, gain * .31, decay * .55);
    rub(data, at + 9, hz * 1.5, gain * .43, decay * .65, 4);
  }

  const click = make('click', 80);
  tap(click, 0, 710, .59, 10);
  rub(click, 11, 1180, .46, 6);
  const clack = make('clack', 168);
  tap(clack, 0, 415, .67, 18);
  tap(clack, 52, 585, .39, 14);
  const token = make('token', 170);
  tap(token, 0, 302, .68, 24);
  rub(token, 17, 870, .26, 18, 6);

  const out = make('magOut', 165);
  tap(out, 0, 349, .61, 19);
  rub(out, 4, 1720, .52, 35, 20);
  ring(out, 9, 1120, .12, 14);
  const seat = make('magIn', 185);
  rub(seat, 0, 850, .67, 32, 17);
  tap(seat, 42, 228, .79, 24);
  ring(seat, 46, 1123, .15, 14);
  const bolt = make('bolt', 220);
  tap(bolt, 0, 524, .52, 15);
  rub(bolt, 8, 1450, .54, 46, 28);
  tap(bolt, 87, 356, .68, 16);
  ring(bolt, 90, 1340, .11, 20);
  const brass = make('brass', 245);
  for (const [at, gain] of [[0, .21], [86, .13], [137, .068], [166, .034]]) {
    rub(brass, at, 1970, gain, 6);
    ring(brass, at, 1577, gain, 24);
    ring(brass, at, 2823, gain * .48, 15);
  }

  const cloth = make('cloth', 325);
  rub(cloth, 0, 550, .84, 75, 45);
  rub(cloth, 31, 1700, .47, 59, 30);
  rub(cloth, 116, 970, .66, 61, 27);
  const thud = make('thud', 270);
  rub(thud, 0, 480, .83, 24, 4);
  rub(thud, 2, 126, .85, 56, 7);
  ring(thud, 1, 108, .81, 48, -40);
  ring(thud, 8, 178, .21, 28, -22);

  // The table bell stays in tune with the score. Closely spaced modes
  // introduce a slow shimmer behind the damped mallet contact.
  const bronze = make('bronze', 1650);
  rub(bronze, 0, 865, .52, 18, 5);
  ring(bronze, 0, 146.83, .115, 235);
  ring(bronze, 1, 293.66, .35, 256);
  ring(bronze, 4, 589, .17, 222);
  ring(bronze, 1, 797, .12, 98);
  ring(bronze, 2, 1224, .075, 75);

  // Slightly uneven pulses of friction as the joint sticks and releases.
  const hinge = make('hinge', 780);
  for (let at = 0; at < 620; at += 24 + 35 * random()) {
    const gain = (.18 + .16 * random()) * Math.sin(Math.PI * (at + 55) / 710);
    const hz = 218 - .14 * at + 11 * random();
    ring(hinge, at, hz, gain, 43, -19);
    ring(hinge, at + 3, hz * 2.1, gain * .47, 33);
    rub(hinge, at, 680, gain * .85, 28, 6);
  }
  tap(hinge, 650, 164, .38, 25);

  const barrel = make('barrel', 460);
  tap(barrel, 0, 139, .82, 71);
  ring(barrel, 4, 753, .18, 40);
  ring(barrel, 6, 1293, .085, 26);
  rub(barrel, 13, 255, .51, 73, 16);
  const wood = make('wood', 375);
  tap(wood, 0, 180, .77, 47);
  tap(wood, 37, 425, .38, 22);
  rub(wood, 22, 1270, .42, 44, 8);
  const hay = make('hay', 410);
  rub(hay, 0, 206, .99, 62, 6);
  rub(hay, 9, 1430, .53, 86, 18);
  for (let i = 0; i < 32; i++) rub(hay, random() ** 2 * 238, 950 + 1900 * random(), .19, 7);

  const glass = make('glass', 560);
  rub(glass, 0, 910, .92, 22);
  rub(glass, 7, 2650, .53, 43, 9);
  for (let i = 0; i < 26; i++) {
    const at = 8 + 394 * random() ** 2, hz = 840 + 2150 * random();
    const gain = (.046 + random() * .115) * Math.exp(-at / 245);
    rub(glass, at, hz, gain * 1.7, 6);
    ring(glass, at, hz, gain, 12 + random() * 23);
    ring(glass, at + 2, hz * 1.45, gain * .38, 13);
  }

  const steel = make('steel', 570);
  rub(steel, 0, 1960, .65, 9);
  ring(steel, 1, 515, .32, 51, -14);
  ring(steel, 1, 1067, .32, 90, -4);
  ring(steel, 5, 1133, .22, 69);
  ring(steel, 0, 1703, .2, 45);
  ring(steel, 0, 2551, .11, 24);
  const sweep = make('sweep', 265);
  rub(sweep, 0, 395, .92, 74, 74);
  rub(sweep, 23, 1150, .82, 45, 63);
  rub(sweep, 53, 2300, .52, 33, 30);

  for (const buffer of Object.values(bank)) {
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = .92 * Math.tanh(data[i]) * Math.min(1, (data.length - 1 - i) / (12 * ms));
    }
  }
  return bank;
}
