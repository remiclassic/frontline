import type { Quality } from './Settings';

/** Hardware and browser compatibility: what this device can do, what to warn about, and a sensible starting quality. */
export interface DeviceInfo {
  backend: string;          // 'WebGPU' | 'WebGL 2'
  forcedWebGL?: boolean;    // the player asked for WebGL 2 with ?webgl
  gpu: string;              // adapter / renderer description, '' when the browser hides it
  cores: number;            // logical processors, 0 when unknown
  memoryGb: number;         // navigator.deviceMemory (capped at 8 by browsers), 0 when unknown
  width: number; height: number; dpr: number;
  touchOnly: boolean;       // no fine pointer: phone or tablet
  pointerLock: boolean;
  storage: boolean;         // local storage usable
  audio: boolean;
}
export interface Compat { level: 'good' | 'limited' | 'unsupported'; quality: Quality; notes: string[]; summary: string }

const SOFTWARE = /swiftshader|llvmpipe|software|basic render|microsoft basic|softpipe/i;
const INTEGRATED = /intel|uhd|iris|hd graphics|radeon\(tm\) graphics|vega \d|mali|adreno|powervr|apple gpu/i;
const DISCRETE = /nvidia|rtx|gtx|geforce|radeon rx|radeon pro|arc\b|quadro|apple m\d/i;
const FLAGSHIP = /rtx\s*(?:40[89]0|50[89]0)|rx\s*7900\s*xtx|apple m[34]\s*ultra/i;
const FAST = /rtx\s*(?:30[89]0|[45]0[789]0)|nvidia\s+(?:lovelace|blackwell)|rx\s*(?:6[89]00|7[89]00|9070)|apple m[2345]\s*(?:max|ultra)/i;

/** A starting point only. Browsers may expose just the vendor or hide the adapter entirely. */
function desktopQuality(d: DeviceInfo): Quality {
  const pixels = d.width * d.height * d.dpr ** 2;
  const fastCpu = !d.cores || d.cores >= 8;
  const ampleMemory = !d.memoryGb || d.memoryGb >= 8;
  if (fastCpu && ampleMemory && (FAST.test(d.gpu) || FLAGSHIP.test(d.gpu))) {
    if (FLAGSHIP.test(d.gpu) && !/laptop|mobile/i.test(d.gpu) && pixels <= 2560 * 1600) return 'max';
    if (pixels <= 2560 * 1600 || (FLAGSHIP.test(d.gpu) && pixels <= 3840 * 2160)) return 'ultra';
    return 'high';
  }
  if (!DISCRETE.test(d.gpu) && (INTEGRATED.test(d.gpu) || pixels > 3840 * 2160 * .9)) return 'medium';
  return 'high';
}

export function assess(d: DeviceInfo): Compat {
  const notes: string[] = [];
  let level: Compat['level'] = 'good', quality: Compat['quality'] = 'high';
  const software = SOFTWARE.test(d.gpu);
  if (software) {
    level = 'limited'; quality = 'low';
    notes.push('The browser is drawing without the graphics card (software rendering), so the frame rate will be very low. Turn on hardware acceleration in the browser settings and update the graphics driver.');
  } else quality = desktopQuality(d);
  if (d.backend !== 'WebGPU') {
    notes.push(d.forcedWebGL ? 'Running on WebGL 2 because the address asks for it (?webgl). Remove that to use WebGPU where it is available.' : 'WebGPU is not available here, so the game is using WebGL 2. Everything works; some effects are simpler.');
    if (quality === 'max') quality = 'ultra';
    else if (quality === 'ultra') quality = 'high';
    else if (quality === 'high') quality = 'medium';
  }
  if (d.cores > 0 && d.cores <= 2) { quality = 'low'; notes.push('This device has two processor cores or fewer. Battles of 8 v 8 or smaller will run best.'); }
  else if (d.cores > 0 && d.cores <= 4 && quality === 'high') quality = 'medium';
  if (d.memoryGb > 0 && d.memoryGb < 4) { quality = 'low'; notes.push('This device reports less than 4 GB of memory. Close other tabs if the game stutters.'); }
  if (d.touchOnly) { quality = 'low'; notes.push('Touch controls: left thumb moves (push to the edge to sprint), drag on the right to look. Play with the device held sideways.'); }
  else if (!d.pointerLock) { level = 'limited'; notes.push('This browser cannot capture the mouse, so aiming with the mouse will not work. A gamepad still does.'); }
  if (!d.touchOnly && (d.width < 1024 || d.height < 600)) { if (level === 'good') level = 'limited'; notes.push('The window is small: the HUD is designed for 1280 × 720 and larger. Fullscreen (in Settings) helps.'); }
  if (d.width * d.dpr * d.height * d.dpr > 3840 * 2160 * 0.9 && quality !== 'low' && !DISCRETE.test(d.gpu)) notes.push('This is a very high resolution display. If the frame rate is low, reduce Render scale in Settings.');
  if (!d.storage) notes.push('Browser storage is blocked (private window or strict settings): settings, progress and battlefields will not be kept after you close the tab.');
  if (!d.audio) notes.push('This browser has no Web Audio support, so the game will be silent.');
  const summary = `${d.backend}${d.gpu ? ' · ' + d.gpu : ''}${d.cores ? ` · ${d.cores} cores` : ''}${d.memoryGb ? ` · ${d.memoryGb >= 8 ? '8+' : d.memoryGb} GB` : ''} · ${Math.round(d.width * d.dpr)} × ${Math.round(d.height * d.dpr)}`;
  return { level, quality, notes, summary };
}

/** Read what the browser will tell us. Nothing here leaves the device. */
/** 'ANGLE (Intel, Intel(R) UHD Graphics (0x0000A788) Direct3D11 vs_5_0 ps_5_0, D3D11)' -> 'Intel(R) UHD Graphics' */
export function gpuLabel(raw: string) {
  const m = /^ANGLE \((?:[^,]*,\s*)?([^,]+)/.exec(raw);
  return (m ? m[1] : raw).replace(/\s*\(0x[0-9a-f]+\)/i, '').replace(/\s+Direct3D.*$/i, '').replace(/\s+OpenGL.*$/i, '').trim().slice(0, 60);
}
export function probe(backend: string, gpu: string, forcedWebGL = false): DeviceInfo {
  const n = navigator as Navigator & { deviceMemory?: number };
  let storage = false;
  try { localStorage.setItem('frontline.probe', '1'); localStorage.removeItem('frontline.probe'); storage = true; } catch { storage = false; }
  return {
    backend, forcedWebGL, gpu: gpuLabel(gpu), cores: n.hardwareConcurrency || 0, memoryGb: n.deviceMemory || 0,
    width: innerWidth, height: innerHeight, dpr: devicePixelRatio || 1,
    touchOnly: typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches,
    pointerLock: 'requestPointerLock' in Element.prototype, storage,
    audio: 'AudioContext' in window || 'webkitAudioContext' in window,
  };
}

export interface CompatRow { name: string; ok: boolean; need: boolean; note: string }
/** Feature-by-feature table shown in Settings: what this browser supports and what is in use. */
export function checkCompat(backend: string): CompatRow[] {
  const n = navigator as Navigator & { gpu?: unknown };
  let storage = false;
  try { localStorage.setItem('frontline.probe', '1'); localStorage.removeItem('frontline.probe'); storage = true; } catch { /* blocked */ }
  let gl2 = false;
  try { gl2 = !!document.createElement('canvas').getContext('webgl2'); } catch { /* none */ }
  const lock = 'requestPointerLock' in Element.prototype, audio = 'AudioContext' in window || 'webkitAudioContext' in window;
  const pad = 'getGamepads' in navigator, full = 'requestFullscreen' in document.documentElement;
  return [
    { name: 'WebGPU', ok: !!n.gpu, need: false, note: n.gpu ? (backend === 'WebGPU' ? 'In use' : 'Available but not in use') : 'Not available — using the WebGL 2 renderer instead' },
    { name: 'WebGL 2', ok: gl2, need: !n.gpu, note: gl2 ? (backend === 'WebGL 2' ? 'In use' : 'Available as a fallback') : 'Not available' },
    { name: 'Mouse capture (Pointer Lock)', ok: lock, need: true, note: lock ? 'Supported' : 'Not supported — mouse look will not work' },
    { name: 'Sound (Web Audio)', ok: audio, need: false, note: audio ? 'Supported' : 'Not supported — the game will be silent' },
    { name: 'Saving (Local Storage)', ok: storage, need: false, note: storage ? 'Settings and career are saved on this device' : 'Blocked — settings and progress will not be kept' },
    { name: 'Controller (Gamepad)', ok: pad, need: false, note: pad ? 'Supported — press any button on the controller to wake it' : 'Not supported' },
    { name: 'Fullscreen', ok: full, need: false, note: full ? 'Supported' : 'Not supported' },
    { name: 'Clipboard', ok: !!navigator.clipboard, need: false, note: navigator.clipboard ? 'Supported' : 'Not available on this page — benchmark results can still be read on screen' },
  ];
}
