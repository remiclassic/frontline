import { progressStore } from './CaptainStorage';
export const QUALITIES = ['low', 'medium', 'high', 'ultra', 'max'] as const;
export type Quality = typeof QUALITIES[number];
export type LodMode = 'preset' | 'extended' | 'full';

export interface SettingsData {
  sens: number;
  fov: number;
  invertY: boolean;
  master: number;
  sfx: number;
  footsteps: number;
  ambient: number;
  music: number;
  viewSway: number;
  viewFov: number;
  ui: number;
  radio: number;
  quality: Quality;
  autoQuality: boolean;
  lod: LodMode;
  showCarriedWeapons: boolean;
  resolution?: string;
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
  thirdPerson: boolean;
  /** Stay over the shoulder for unscoped guns when using mouse or controller. */
  shoulderAim: boolean;
  chaseDistance: number;
  /** 0..1 view bob while walking */ headBob: number;
  fixedPlates: boolean;
  reducedMotion: boolean;
  menuScale: number;
  hudScale: number; touchOrder:string[]; touchSize:number; campStick:number; campActions:number; campFloat:boolean; campNames:boolean; campQuest:boolean; campChat:boolean; touchAim:number; campLeft:boolean; campLabels:boolean; campOpacity:number;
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
  /** Shared by all inputs. Keep the original key to preserve saved preferences. */
  touchAutoAbilities: boolean;
  /** Pin the extra stance buttons outside aiming and crouching. */
  touchPinStances: boolean;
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
  master: 0.8, sfx: 1, footsteps: .67, ambient: 0.7, music: 0.38, viewSway: 1, viewFov: 54, ui: 0.7, radio: 0.8,
  quality: 'high', autoQuality: true, lod: 'preset', showCarriedWeapons: true, renderScale: 1, dynRes: true, dynTarget: 60, dynWeather: true, dayCycle: true, showFps: false, shake: 1,
  motionIntensity: 1, cameraSway: 1, landingMotion: 1, followSmoothing: 0.55, thirdPerson: true, shoulderAim: false,
  fxPost: true, fxBloom: true, fxAO: true, fxDetail: true, fxClouds: true, fxWater: true,
  chaseDistance: 3.1, headBob: 1, fixedPlates: false, reducedMotion: false, menuScale: 1, hudScale: 1, touchOrder:[], touchSize:1, campStick:0, campActions:0, campFloat:false, campNames:true, campQuest:true, campChat:true, touchAim:1, campLeft:false, campLabels:false, campOpacity:0.9, hudLean: false, palette: 'default', captions: false, companions: true, hints: true, toggleAim: false, toggleSprint: false, toggleCrouch: true, padSens: 1, touchSens: 1, touchAutoAbilities: true, touchPinStances: false, binds: {}, suppressFx: 1, tiredFx: true, fireModes: {},
};
const STAT_DEFAULTS: StatsData = { matches: 0, wins: 0, losses: 0, kills: 0, deaths: 0, revives: 0, captures: 0, bestScore: 0, playSeconds: 0 };

const KEY = 'frontline.settings.v1';
const STAT_KEY = 'frontline.stats.v1';

function load<T>(key: string, def: T): T {
  try {
    const raw = (key===STAT_KEY?progressStore():localStorage).getItem(key);
    if (raw) return { ...def, ...JSON.parse(raw) };
  } catch { /* storage unavailable */ }
  return { ...def };
}

function loadSettings(): SettingsData {
  const saved = load<Partial<SettingsData>>(KEY, {});
  // Older saves contain a fixed preset. Keep it and the original resolution preference.
  const autoQuality = saved.autoQuality ?? !saved.quality;
  const d = { ...DEFAULTS, ...saved, autoQuality, dynRes: saved.dynRes ?? autoQuality };
  // Move custom actions together, so old swaps involving V, [ or . keep
  // their physical keys. Other profiles get the new V camera shortcut.
  const old = saved.binds;
  if (saved.thirdPerson === undefined && old &&
      (old.KeyV || old.BracketLeft || Object.values(old).includes('Period'))) {
    d.binds = {...old, KeyV:old.BracketLeft ?? 'BracketLeft', Period:old.KeyV ?? 'KeyV'};
    delete d.binds.BracketLeft;
  }
  // Older saves may use a new action key. Follow the swap chain to find
  // the physical key left free without moving the player's existing binds.
  for (const action of ['Minus','Equal','Slash','Quote']) {
    if (!d.binds || d.binds[action] || !Object.values(d.binds).includes(action)) continue;
    const assigned=Object.entries(d.binds);
    let free=action;
    for (let i=0;i<assigned.length;i++) {
      const previous=assigned.find(([,key])=>key===free);
      if (!previous) break;
      free=previous[0];
    }
    d.binds={...d.binds,[action]:free};
  }
  if (typeof d.thirdPerson !== 'boolean') d.thirdPerson = true;
  if (typeof d.shoulderAim !== 'boolean') d.shoulderAim = DEFAULTS.shoulderAim;
  if (typeof d.showCarriedWeapons !== 'boolean') d.showCarriedWeapons = DEFAULTS.showCarriedWeapons;
  for(const [key,min,max] of [['touchSize',.85,1.2],['campOpacity',.4,1],['touchAim',.4,2],['campStick',0,24],['campActions',0,24]] as const){
    d[key]=Number.isFinite(d[key])?Math.max(min,Math.min(max,d[key])):DEFAULTS[key];
  }
  if (typeof d.touchAutoAbilities !== 'boolean') d.touchAutoAbilities = true;
  if (typeof d.touchPinStances !== 'boolean') d.touchPinStances = false;
  if (!Number.isFinite(d.menuScale) || d.menuScale < .8 || d.menuScale > 1.25) d.menuScale = DEFAULTS.menuScale;
  if (!QUALITIES.includes(d.quality)) d.quality = DEFAULTS.quality;
  return d;
}

export class Settings {
  data = loadSettings();
  private recommended: Quality = 'high';
  stats: StatsData = load(STAT_KEY, STAT_DEFAULTS);
  private listeners: ((k: keyof SettingsData, adaptive?: boolean) => void)[] = [];

  onChange(fn: (k: keyof SettingsData, adaptive?: boolean) => void) { this.listeners.push(fn); }

  detectQuality(quality: Quality) {
    this.recommended = quality;
    if (!this.data.autoQuality) return;
    this.data.quality = quality;
    for (const l of this.listeners) l('quality');
  }

  /** Session feedback never saves a transient performance dip as a manual choice. */
  adaptQuality(quality: Quality) {
    if (!this.data.autoQuality || this.data.quality === quality) return;
    this.data.quality = quality;
    for (const l of this.listeners) l('quality', true);
  }

  chooseQuality(mode: Quality | 'auto') {
    const d = this.data;
    if (mode === 'auto' || mode === 'max') {
      if (mode === 'auto') d.lod = 'preset';
      d.renderScale = mode === 'max' ? 1.25 : 1;
      d.dynRes = mode === 'auto';
      if (mode === 'max') d.fxPost = d.fxBloom = d.fxAO = d.fxDetail = d.fxClouds = d.fxWater = true;
    } else {
      if (d.autoQuality) d.dynRes = false;
      if (d.quality === 'max' && d.renderScale === 1.25) d.renderScale = 1;
    }
    d.autoQuality = mode === 'auto';
    this.data.quality = mode === 'auto' ? this.recommended : mode;
    this.save('quality');
  }

  set<K extends keyof SettingsData>(k: K, v: SettingsData[K]) {
    if (k === 'quality') return this.chooseQuality(v as Quality);
    this.data[k] = v;
    this.save(k);
  }
  private save(k: keyof SettingsData) {
    try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch { /* ignore */ }
    for (const l of this.listeners) l(k);
  }
  reset() {
    this.data = { ...DEFAULTS, quality: this.recommended };
    this.save('quality');
  }
  saveStats() {
    try { progressStore().setItem(STAT_KEY, JSON.stringify(this.stats)); } catch { /* ignore */ }
  }
  resetStats() {
    this.stats = { ...STAT_DEFAULTS };
    this.saveStats();
  }
}
