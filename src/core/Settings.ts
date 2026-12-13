export type Quality = 'low' | 'medium' | 'high' | 'ultra';

export interface SettingsData {
  sens: number;
  fov: number;
  invertY: boolean;
  master: number;
  sfx: number;
  ambient: number;
  music: number;
  viewSway: number;
  viewFov: number;
  ui: number;
  radio: number;
  quality: Quality;
  renderScale: number;
  dynRes: boolean;
  /** frame rate dynamic resolution aims for */
  dynTarget: number;
  /** weather drifts during a battle */
  dynWeather: boolean;
  dayCycle: boolean;
  showFps: boolean;
  /** individual effects; each also needs a quality preset that allows it */
  fxPost: boolean; fxBloom: boolean; fxAO: boolean; fxDetail: boolean; fxClouds: boolean; fxWater: boolean;
  shake: number;
  /** Cosmetic movement only. Never changes input sensitivity. */
  motionIntensity: number;
  cameraSway: number;
  landingMotion: number;
  followSmoothing: number;
  chaseDistance: number;
  /** 0..1 view bob while walking */ headBob: number;
  reducedMotion: boolean;
  hudScale: number;
  /** show only what the moment needs: no kill feed, no slot strip, smaller map */ hudLean: boolean;
  palette: 'default' | 'deuter' | 'protan' | 'tritan' | 'contrast';
  captions: boolean;
  companions: boolean;
  hints: boolean;
  toggleAim: boolean;
  toggleSprint: boolean;
  toggleCrouch: boolean;
  padSens: number;
  /** look speed for dragging a finger on a touch screen */
  touchSens: number;
  /** custom key bindings: action id → physical key code */
  binds: Record<string, string>;
  /** strength of the screen effect when rounds pass close (0 = none; the effect on aim is the same either way) */
  suppressFx: number;
  /** darkened screen edge and heavier breathing sway when out of breath */
  tiredFx: boolean;
  /** last fire mode chosen for each weapon: weapon id → index */
  fireModes: Record<string, number>;
}

export interface StatsData {
  matches: number;
  wins: number;
  losses: number;
  kills: number;
  deaths: number;
  revives: number;
  captures: number;
  bestScore: number;
  playSeconds: number;
}

const DEFAULTS: SettingsData = {
  sens: 1, fov: 78, invertY: false,
  master: 0.8, sfx: 1, ambient: 0.7, music: 0.38, viewSway: 1, viewFov: 54, ui: 0.7, radio: 0.8,
  quality: 'high', renderScale: 1, dynRes: false, dynTarget: 60, dynWeather: true, dayCycle: true, showFps: false, shake: 1,
  motionIntensity: 1, cameraSway: 1, landingMotion: 1, followSmoothing: 0.55,
  fxPost: true, fxBloom: true, fxAO: true, fxDetail: true, fxClouds: true, fxWater: true,
  chaseDistance: 3.1, headBob: 1, reducedMotion: false, hudScale: 1, hudLean: false, palette: 'default', captions: false, companions: true, hints: true, toggleAim: false, toggleSprint: false, toggleCrouch: true, padSens: 1, touchSens: 1, binds: {}, suppressFx: 1, tiredFx: true, fireModes: {},
};
const STAT_DEFAULTS: StatsData = { matches: 0, wins: 0, losses: 0, kills: 0, deaths: 0, revives: 0, captures: 0, bestScore: 0, playSeconds: 0 };

const KEY = 'frontline.settings.v1';
const STAT_KEY = 'frontline.stats.v1';

function load<T>(key: string, def: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return { ...def, ...JSON.parse(raw) };
  } catch { /* storage unavailable */ }
  return { ...def };
}

export class Settings {
  data: SettingsData = load(KEY, DEFAULTS);
  stats: StatsData = load(STAT_KEY, STAT_DEFAULTS);
  private listeners: ((k: keyof SettingsData) => void)[] = [];

  onChange(fn: (k: keyof SettingsData) => void) { this.listeners.push(fn); }

  set<K extends keyof SettingsData>(k: K, v: SettingsData[K]) {
    this.data[k] = v;
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */ }
    for (const l of this.listeners) l(k);
  }
  reset() {
    this.data = { ...DEFAULTS };
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */ }
    for (const l of this.listeners) l('quality');
  }
  saveStats() {
    try { localStorage.setItem(STAT_KEY, JSON.stringify(this.stats)); } catch { /* ignore */ }
  }
  resetStats() {
    this.stats = { ...STAT_DEFAULTS };
    this.saveStats();
  }
}
