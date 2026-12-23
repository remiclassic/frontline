import type { Settings } from './Settings';

const presets = ['1280x720','1280x800','1280x960','1280x1024','1366x768','1600x900','1680x1050','1920x1080','1920x1200','2560x1080','2560x1440','2560x1600','3440x1440','3840x1080','3840x1600','3840x2160','5120x1440'];

export function dimensions(key = '') {
  return presets.includes(key) ? key.split('x').map(Number) : null;
}

export function recommend(width: number, height: number) {
  // Prefer a standard perspective on extra-wide displays to reduce edge distortion.
  const aspect = Math.min(width / height, 16/9);
  const target = Math.min(width, height * aspect);
  const score = (key: string) => {
    const [w,h] = dimensions(key)!;
    return 4*Math.abs(Math.log(w/h/aspect)) + Math.abs(Math.log(w/target));
  };
  return presets.reduce((a,b) => score(a) <= score(b) ? a : b);
}

export function fit(w: number, h: number, aspect: number) {
  return { width: Math.min(w,h*aspect), height: Math.min(h,w/aspect) };
}

export function displayOptions(settings: Settings) {
  const slider = document.getElementById('opt-renderScale');
  if (!slider) return;
  let select = document.querySelector<HTMLSelectElement>('#screen-resolution');
  if (!select) {
    const row = document.createElement('div');
    row.className = 'srow';
    row.innerHTML = '<label for="screen-resolution">Screen resolution</label><select id="screen-resolution" style="background:#182126;color:#f4e5c2;border:1px solid #927549;border-radius:4px;padding:7px;max-width:100%;font:inherit"></select>';
    const help = document.createElement('p');
    help.className = 'bdesc';
    help.textContent = 'Auto switches to Ultrawide when the game window is wider than 16:9. Choose a fixed resolution to keep that size as the window changes. Fixed sizes may add black bars.';
    slider.closest('.srow')!.before(row,help);
    select = row.querySelector('select')!;
    select.onchange = () => settings.set('resolution',select!.value);
  }
  const wide = innerWidth / innerHeight > 16/9;
  const best = wide ? 'wide' : recommend(innerWidth*devicePixelRatio,innerHeight*devicePixelRatio);
  if (select.dataset.best !== best) {
    select.dataset.best = best;
    select.replaceChildren(new Option(wide ? 'Auto · Ultrawide' : 'Auto · Fit window','auto'),
      new Option(wide ? 'Ultrawide · Recommended' : 'Ultrawide · Expand sides','wide'), ...presets.map(key =>
      new Option(key.replace('x',' × ') + (key===best?' · Recommended':''),key)));
  }
  const fixed = !!dimensions(settings.data.resolution);
  select.value = fixed || settings.data.resolution === 'wide' ? settings.data.resolution! : 'auto';
  for (const id of ['opt-renderScale','opt-dynRes']) {
    const control = document.getElementById(id);
    control?.toggleAttribute('disabled',fixed);
    if (control) control.style.opacity = fixed ? '.45' : '';
  }
  const canvas = document.querySelector<HTMLCanvasElement>('#game');
  const info = document.getElementById('resNow');
  if (canvas && info) info.textContent = canvas.width+' × '+canvas.height+' pixels';
}

// Alternate scene cameras share the same projection as the main canvas.
export const sceneFrame = { width: 1, height: 1, aspect: 1 };
export function configureFrame(canvas: HTMLCanvasElement, key?: string) {
  const fixed = dimensions(key);
  const [w,h] = fixed ?? [Math.max(1,innerWidth), Math.max(1,innerHeight)];
  Object.assign(sceneFrame, fit(Math.max(1,innerWidth), Math.max(1,innerHeight), w/h), {aspect:w/h});
  canvas.style.objectFit = fixed ? 'contain' : '';
  canvas.style.backgroundColor = fixed ? 'black' : '';
  return { w,h,fixed };
}

// The scene extends beyond the normal frustum. Keep the centre at unit
// magnification and progressively compress horizontal angles near the edges.
export function wideStrength(aspect: number) {
  return Math.min(.24, Math.max(0, (aspect - 16/9) * .26));
}

// Inverse of the renderer's x / (1 - k*x*x), for projected HUD positions.
export function screenX(x: number, k: number) {
  return k ? 2*x / (1 + Math.sqrt(1 + 4*k*x*x)) : x;
}
