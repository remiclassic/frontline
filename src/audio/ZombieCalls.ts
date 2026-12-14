import { mulberry32, TAU } from '../core/math';

// Length in seconds, resting pitch, pitch rise, throat and mouth resonances.
// Keep the rasp of the windup separate from the much longer rallying scream.
const voices = {
  husk:   [.49,  88,  48,  490, 1080],
  runner: [.34, 143,  90,  770, 2040],
  howler: [.55, 166, 124,  620, 1480],
  brute:  [.91,  49,  39,  315,  735],
  skitter:[.28, 228, 173, 1190, 2870],
  blight: [.78, 102, -46,  770, 1360],
  colossus:[1.31,36,  25,  247,  536],
  scream: [1.42,198, 286,  920, 1680],
} as const;
export type ZombieCall = keyof typeof voices;

/** Damped resonance excited by the voice and the air moving past it. */
function resonator(hz: number, rate: number) {
  const angle = TAU * hz / rate, r = Math.exp(-angle / 9);
  const gain = (1-r) * Math.sin(angle), feedback = 2*r*Math.cos(angle);
  let last = 0, previous = 0;
  return (x: number) => {
    const y = gain*x + feedback*last - r*r*previous;
    previous = last;
    return last = y;
  };
}

/** A single cached mono take per call. Pitch and position vary at playback. */
export function zombieVoice(ctx: Pick<BaseAudioContext, 'createBuffer'>, kind: ZombieCall) {
  const [duration, pitch, bend, low, high] = voices[kind];
  const rate = 16000, buffer = ctx.createBuffer(1, Math.round(rate * duration), rate);
  const data = buffer.getChannelData(0), random = mulberry32(low);
  const throat = resonator(low, rate), mouth = resonator(high, rate);
  const scream = kind === 'scream';
  let phase = 0, breath = 0, flutter = 0;
  for (let i = 0; i < data.length; i++) {
    const t = i / rate, u = i / (data.length - 1);
    const noise = random()*2 - 1;
    breath += (noise - breath) * .38;
    flutter += (noise - flutter) * .008;
    // Snarls drop in pitch. The scream keeps climbing before it breaks.
    const arc = scream ? Math.sin(Math.PI * u) : Math.sin(Math.PI * u**.56);
    const pitchMod = 1 + .039*Math.sin(t*42) + flutter * (scream ? .42 : 1.7);
    phase += TAU * (pitch + bend * arc) * pitchMod / rate;
    const growl = Math.sin(phase*.5);
    const pulse = Math.sin(phase + .76*Math.sin(phase) + growl*.65);
    const air = breath * (scream ? .6 : 2.2);
    const rasp = throat(pulse + air) * 2.1 + mouth(pulse + noise*1.2) * (scream ? .86 : 1.8);
    const voice = .21*pulse + .12*growl + rasp;
    const tremor = .83 + .17*Math.sin(t*114 + 3*Math.sin(t*22));
    const shape = Math.min(1, t/.024, (1-u)*4) * (.6 + .4*arc);
    data[i] = .54 * shape * tremor * Math.tanh(voice);
  }
  return buffer;
}
