import { Vector3 } from 'three/webgpu';
import { uniform } from 'three/tsl';
import type { CelStyle } from './CelPresets';

// Browser rendering only. Server workers and headless simulations skip GPU setup.
export const lab = typeof window !== 'undefined' && typeof document !== 'undefined';

export const controls = {
  aa: ['Edge smoothing', 0, 2, .1, 1.45],
  wind: ['Wind strength', 0, 2, .05, 1],
  gust: ['Gust intensity', 0, 2, .05, 1],
  grass: ['Grass & flowers', 0, 2, .05, 1],
  trees: ['Tree movement', 0, 2, .05, 1],
  banners: ['Banner motion', 0, 2, .05, 1],
  cape: ['Cape motion', 0, 2, .05, 1],
  character: ['Secondary motion', 0, 2, .05, 1],
  particles: ['Particle density', 0, 1.5, .05, 1],
  contact: ['Contact shading', 0, 1.5, .05, 1.12],
  rim: ['Sunlit rim', 0, 2, .05, 1.45],
  detail: ['Surface detail', 0, 2, .05, 1],
  ao: ['Ambient occlusion', 0, 1.4, .05, 1],
  range: ['Wind range (m)', 8, 140, 1, 85],
  activity: ['NPC activity', 0, 2, .05, 1],
  proximity: ['Ally fade (m)', 0, 1.5, .05, .95],
} as const;
export type Tuning = Record<keyof typeof controls, number>;
export const keys = Object.keys(controls) as (keyof Tuning)[];
export type V7Style = Extract<CelStyle, `ink-v7${string}`>;
export const isV7 = (style: CelStyle): style is V7Style => style.startsWith('ink-v7');

export function tuning(style: V7Style, value?: unknown): Tuning {
  const defaults = Object.fromEntries(keys.map(k => [k, controls[k][4]])) as Tuning;
  if (style === 'ink-v7-polish') Object.assign(defaults, {
    wind:0, gust:0, grass:0, trees:0, banners:0, cape:0, character:0, particles:0, activity:0,
  });
  if (style === 'ink-v7-living') Object.assign(defaults, {aa:1, contact:1, rim:1, detail:0, ao:1});
  if (style === 'ink-v7-mobile') Object.assign(defaults, {
    aa:1, trees:.42, cape:.7, character:.55, particles:.28, contact:1, rim:.65, detail:.45, range:35, activity:.5,
  });
  if (value && typeof value === 'object') for (const k of keys) {
    const n = (value as Partial<Tuning>)[k];
    if (typeof n === 'number' && Number.isFinite(n)) defaults[k] = Math.max(controls[k][1], Math.min(controls[k][2], n));
  }
  return defaults;
}

export const worldWind = {
  direction:[.8,.2], baseStrength:.35, gustStrength:.65,
  gustIntervalMin:6, gustIntervalMax:18, turbulence:.18, spatialVariation:.35,
  grassInfluence:1, flowerInfluence:.85, bushInfluence:.55, branchInfluence:.3,
  canopyInfluence:.20, bannerInfluence:.9, capeInfluence:.65,
} as const;

// One envelope, advected at each vertex. No per-plant state or random
// numbers from the simulation.
class LivingWorld {
  readonly eye = uniform(new Vector3());
  readonly enabled = uniform(0);
  readonly animate = uniform(0);
  readonly clock = uniform(0);
  readonly breeze = uniform(0);
  readonly pulse = uniform(0);
  readonly aa = uniform(0);
  readonly range = uniform(85);
  readonly trees = uniform(1);
  readonly grass = uniform(1);
  readonly banners = uniform(1);
  readonly contact = uniform(1);
  readonly rim = uniform(1);
  readonly detail = uniform(0);
  readonly ao = uniform(1);
  aim = 0;
  particles = 0;
  secondary = 0;
  cape = 0;
  activity = 0;
  readonly fadeRange = uniform(0);
  proximity = 0;
  low = false;
  private next = 7;
  private index = 0;
  private weather = 1;
  private current?: Tuning;

  configure(style: CelStyle, s: Tuning, quality: string, reduced: boolean, touch: boolean) {
    const enabled = isV7(style);
    const animate = enabled && style !== 'ink-v7-polish' && !reduced;
    const low = this.low = quality === 'low';
    const mobile = low || touch || style === 'ink-v7-mobile';
    const ultra = !mobile && (quality === 'ultra' || quality === 'max');
    this.enabled.value = Number(enabled);
    this.animate.value = Number(animate);
    this.current = animate ? s : undefined;
    this.aa.value = enabled ? s.aa : 0;
    this.range.value = Math.min(s.range, low ? 22 : mobile ? 48 : ultra ? 140 : 90);
    this.grass.value = s.grass;
    this.trees.value = s.trees * (low ? .24 : 1);
    this.banners.value = s.banners;
    this.contact.value = enabled ? Math.min(s.contact, mobile ? 1 : 1.5) : 1;
    this.rim.value = enabled ? low ? 0 : Math.min(s.rim, mobile ? .76 : 2) : 1;
    this.detail.value = enabled ? Math.min(s.detail, low ? .24 : mobile ? .6 : 2) : 0;
    this.ao.value = enabled ? s.ao : 1;
    this.particles = animate ? Math.min(s.particles, low ? .16 : mobile ? .42 : ultra ? 1.5 : 1) : 0;
    this.secondary = animate ? s.character : 0;
    this.cape = animate ? s.cape * worldWind.capeInfluence * (low ? .6 : 1) : 0;
    this.activity = animate ? s.activity * (low ? .25 : mobile ? .6 : 1) : 0;
    this.fadeRange.value = this.proximity = enabled ? s.proximity : 0;
    this.update(0, this.weather);
  }

  update(dt: number, weather: number) {
    const s = this.current;
    if (!s) { this.breeze.value = this.pulse.value = 0; return; }
    const t = this.clock.value += dt;
    const w = worldWind;
    this.weather += (weather - this.weather) * (1 - Math.exp(-dt * .9));
    if (t > this.next + 2.4) {
      const u = .5 + .5 * Math.sin(++this.index * 17.813);
      this.next += w.gustIntervalMin + u * (w.gustIntervalMax - w.gustIntervalMin);
    }
    const phase = Math.min(1, Math.abs(t - this.next) / 2.4);
    const strength = Math.min(2, this.weather * s.wind);
    this.breeze.value = strength * w.baseStrength;
    this.pulse.value = strength * s.gust * w.gustStrength * (.5 + .5 * Math.cos(phase * Math.PI));
  }

  windAt(x: number, z: number) {
    const phase = x * .31 + z * .14 - this.clock.value * 1.45;
    return this.breeze.value * (1 + .42 * Math.sin(phase)) + this.pulse.value * (.75 + .25 * Math.cos(phase));
  }
}

export const living = new LivingWorld();
