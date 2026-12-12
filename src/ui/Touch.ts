import type { Game } from '../Game';

/**
 * Phone and tablet controls, landscape only.
 * Left side: a stick that appears where the thumb lands (push to the edge to sprint).
 * Right side: drag anywhere to look; FIRE, AIM and ORDERS can be dragged to look (or pick an order) while held.
 * Every button is the key or mouse button it stands for, so the game code does not know the difference.
 */
interface Btn { id: string; label: string; key?: string; mouse?: number; drag?: boolean; cls?: string; act?: () => void }

const STICK_R = 56;

/** keys named in prompts that have no button of their own on the main pad: they get one beside the prompt */
const CTX: Record<string, [string, string]> = { K: ['KeyK', 'BANDAGE'], J: ['KeyJ', 'DRAG'], B: ['KeyB', 'BUILD'], L: ['KeyL', 'PASSENGERS OUT'], X: ['KeyX', 'SWITCH SEAT'], U: ['KeyU', 'TAKE DOWN'] };
/** key names in prompts and tips → the touch button that does the same */
const WORDS: [RegExp, string][] = [
  [/\[E\]/g, '[USE]'], [/\[F\]/g, '[REVIVE · FIX]'], [/\[Q\]/g, '[ORDERS]'], [/\[K\]/g, '[BANDAGE]'], [/\[J\]/g, '[DRAG]'], [/\[B\]/g, '[BUILD]'],
  [/\[L\]/g, '[PASSENGERS OUT]'], [/\[X\]/g, '[SWITCH SEAT]'], [/\[U\]/g, '[TAKE DOWN]'], [/\[Space\]/g, '[UP]'], [/\[Ctrl\]/g, '[DOWN]'],
  [/\[LMB\]/g, '[FIRE]'], [/\[RMB\]/g, '[AIM]'], [/\[1-7\]/g, '[tap a row]'], [/W \/ S climb · \[UP\] let go/g, 'Stick climbs · [JUMP] let go'],
  [/Hold Space to climb and Ctrl to descend\. W flies forward, A and D turn\./, 'Hold UP to climb and DOWN to descend. The stick flies and turns.'],
  [/W and S drive, A and D steer, Space brakes\. X changes seat and E gets out\./, 'The left stick drives and steers, BRAKE brakes. EXIT gets out; SWITCH SEAT is under •••.'],
  [/Aim with the mouse and fire the deck gun with the left button\. Press E near a shore to step off\./, 'Drag to aim and hold FIRE for the deck gun. EXIT near a shore to step off.'],
  [/W climbs, S goes down, Space lets go\./, 'The stick climbs and goes down, JUMP lets go.'],
  [/Press E to open or close a door\./, 'Tap USE to open or close a door.'], [/press B outside/, 'tap BUILD (under •••) outside'],
  [/Press C to crouch or H to go prone and make yourself a smaller target\. Hold Z or X to lean around a corner without stepping out\./, 'Tap CROUCH or PRONE to make yourself a smaller target.'],
  [/hold F to/, 'hold REVIVE · FIX to'], [/Hold Q to give your squad an order\. Open the map with M and click an objective to send them there\./, 'Hold ORDERS and slide to give your squad an order. Open MAP and tap an objective to send them there.'],
];
export function touchWords(s: string) { for (const [a, b] of WORDS) s = s.replace(a, b); return s; }

export function touchWanted(): boolean {
  const q = new URLSearchParams(location.search);
  if (q.has('touch')) return true;
  if (q.has('notouch')) return false;
  const mm = (s: string) => typeof matchMedia === 'function' && matchMedia(s).matches;
  return mm('(pointer: coarse)') && !mm('(any-pointer: fine)');
}

export class TouchControls {
  root: HTMLElement;
  private rotate: HTMLElement;
  private stick: HTMLElement;
  private knob: HTMLElement;
  private more: HTMLElement;
  /** finger id → what it is doing */
  private fingers = new Map<number, { kind: 'stick' | 'look' | 'btn'; x: number; y: number; ox: number; oy: number; btn?: Btn; el?: HTMLElement }>();
  private btns = new Map<string, HTMLElement>();
  private shown = '';
  private ctx: HTMLElement;
  private ctxKeys = '';
  private askedFull = false;

  constructor(private g: Game) {
    document.body.classList.add('touch');
    const B: Btn[] = [
      { id: 'fire', label: 'FIRE', mouse: 0, drag: true, cls: 'big' },
      { id: 'aim', label: 'AIM', mouse: 2, drag: true },
      { id: 'jump', label: 'JUMP', key: 'Space' },
      { id: 'reload', label: 'RELOAD', key: 'KeyR' },
      { id: 'crouch', label: 'CROUCH', key: 'KeyC' },
      { id: 'prone', label: 'PRONE', key: 'KeyH' },
      { id: 'nade', label: 'GRENADE', key: 'KeyG' },
      { id: 'swap', label: 'SWAP', act: () => { this.g.input.wheel += 1; } },
      { id: 'use', label: 'USE', key: 'KeyE' },
      { id: 'act', label: 'REVIVE · FIX', key: 'KeyF' },
      { id: 'orders', label: 'ORDERS', key: 'KeyQ', drag: true },
      { id: 'down', label: 'DOWN', key: 'ControlLeft' },
      { id: 'pause', label: 'Ⅱ', act: () => this.g.pause(), cls: 'top' },
      { id: 'map', label: 'MAP', key: 'KeyM', cls: 'top' },
      { id: 'score', label: 'SCORE', key: 'Tab', cls: 'top' },
      { id: 'morebtn', label: '•••', act: () => this.more.classList.toggle('show'), cls: 'top' },
      { id: 'closemap', label: 'CLOSE MAP', key: 'KeyM', cls: 'top wide' },
    ];
    const MORE: Btn[] = [
      { id: 'm-bandage', label: 'BANDAGE (HOLD)', key: 'KeyK' }, { id: 'm-smoke', label: 'SMOKE', key: 'KeyT' },
      { id: 'm-build', label: 'BUILD', key: 'KeyB' }, { id: 'm-rally', label: 'RALLY POINT', key: 'KeyV' },
      { id: 'm-spot', label: 'SPOT', key: 'KeyY' }, { id: 'm-mode', label: 'FIRE MODE', key: 'KeyN' },
      { id: 'm-drag', label: 'DRAG CASUALTY', key: 'KeyJ' }, { id: 'm-down', label: 'TAKE DOWN (HOLD)', key: 'KeyU' },
      { id: 'm-seat', label: 'SWITCH SEAT', key: 'KeyX' }, { id: 'm-out', label: 'PASSENGERS OUT', key: 'KeyL' },
      { id: 'm-cmd', label: 'COMMAND POST', key: 'KeyO' },
    ];
    this.root = document.createElement('div');
    this.root.id = 'touch';
    this.root.innerHTML = `<div class="t-stick"><i></i></div><div class="t-more panel"></div><div class="t-ctx"></div>`;
    this.ctx = this.root.querySelector('.t-ctx') as HTMLElement;
    this.stick = this.root.querySelector('.t-stick') as HTMLElement;
    this.knob = this.stick.firstElementChild as HTMLElement;
    this.more = this.root.querySelector('.t-more') as HTMLElement;
    const all = new Map<string, Btn>();
    const make = (b: Btn, parent: HTMLElement) => {
      const el = document.createElement('div');
      el.className = `t-btn t-${b.id} ${b.cls ?? ''}`;
      el.textContent = b.label;
      el.dataset.tb = b.id;
      parent.appendChild(el);
      this.btns.set(b.id, el);
      all.set(b.id, b);
    };
    for (const b of B) make(b, this.root);
    for (const b of MORE) make(b, this.more);
    document.body.appendChild(this.root);

    this.rotate = document.createElement('div');
    this.rotate.id = 'rotate';
    this.rotate.innerHTML = '<div><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="20" y="8" width="24" height="44" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M50 40a18 18 0 0 1-14 14" fill="none" stroke="currentColor" stroke-width="3"/><path d="M36 50l0 6 6-2" fill="none" stroke="currentColor" stroke-width="3"/></svg><b>TURN YOUR DEVICE SIDEWAYS</b><i>Frontline plays in landscape.</i></div>';
    document.body.appendChild(this.rotate);

    const opt = { passive: false } as AddEventListenerOptions;
    this.root.addEventListener('touchstart', (e) => this.start(e, all), opt);
    this.root.addEventListener('touchmove', (e) => this.move(e), opt);
    this.root.addEventListener('touchend', (e) => this.end(e), opt);
    this.root.addEventListener('touchcancel', (e) => this.end(e), opt);
    // the first tap anywhere asks for fullscreen and a landscape lock (Android); iPhones ignore both and rely on the prompt
    const full = () => { if (!this.askedFull) { this.askedFull = true; this.fullscreen(); } };
    window.addEventListener('touchend', full, { passive: true });
    const orient = () => this.orient();
    window.addEventListener('resize', orient);
    screen.orientation?.addEventListener?.('change', orient);
    document.addEventListener('visibilitychange', () => { if (document.hidden) this.g.pause(); });
    const give = document.querySelector('#downed small');
    if (give) give.textContent = 'HOLD GIVE UP TO REDEPLOY';
    this.scale();
    this.orient();
  }

  /** Fullscreen and landscape lock where the browser allows them (both need a tap first). */
  fullscreen() {
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    try {
      const p = el.requestFullscreen ? el.requestFullscreen({ navigationUI: 'hide' }) : (el.webkitRequestFullscreen?.(), null);
      const lock = () => { try { const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }; o.lock?.('landscape').catch(() => {}); } catch { /* not supported */ } };
      if (p && p.then) p.then(lock, () => {}); else lock();
    } catch { /* not supported */ }
  }

  get portrait() { return innerHeight > innerWidth; }
  private orient() {
    this.rotate.classList.toggle('show', this.portrait);
    if (this.portrait && this.g.state === 'playing') this.g.pause();
    this.scale();
  }
  /** Menus and the HUD were laid out for 1280 × 720: shrink them to fit a phone held sideways. */
  scale() {
    const z = Math.max(0.55, Math.min(1, innerWidth / 1180, innerHeight / 620));
    document.documentElement.style.setProperty('--tz', z.toFixed(3));
    this.g.access?.apply();
  }
  get zoom() { return Number(getComputedStyle(document.documentElement).getPropertyValue('--tz')) || 1; }

  private start(e: TouchEvent, all: Map<string, Btn>) {
    e.preventDefault();
    const inp = this.g.input;
    for (const t of Array.from(e.changedTouches)) {
      const el = (t.target as HTMLElement).closest('[data-tb]') as HTMLElement | null;
      if (el) {
        const b = all.get(el.dataset.tb!) ?? this.ctxBtn(el.dataset.tb!);
        el.classList.add('on');
        this.fingers.set(t.identifier, { kind: 'btn', x: t.clientX, y: t.clientY, ox: t.clientX, oy: t.clientY, btn: b, el });
        if (b.act) b.act();
        else if (b.mouse !== undefined) inp.setButton(b.mouse, true);
        else if (b.key) inp.press(b.key);
        if (b.id.startsWith('m-') && b.key !== 'KeyK' && b.key !== 'KeyU') this.more.classList.remove('show');
        continue;
      }
      if (this.more.classList.contains('show')) { this.more.classList.remove('show'); continue; }
      // weapon slots and construction-menu rows on the HUD can be tapped
      const hudItem = document.elementsFromPoint(t.clientX, t.clientY).map((n) => (n as HTMLElement).closest?.('#hud [data-k]') as HTMLElement | null).find((n) => n);
      if (hudItem) { const k = hudItem.dataset.k!; inp.press(k); setTimeout(() => inp.release(k), 80); continue; }
      if (t.clientX < innerWidth * 0.42) {
        if ([...this.fingers.values()].some((f) => f.kind === 'stick')) continue;
        this.fingers.set(t.identifier, { kind: 'stick', x: t.clientX, y: t.clientY, ox: t.clientX, oy: t.clientY });
        this.stick.style.left = t.clientX + 'px'; this.stick.style.top = t.clientY + 'px';
        this.stick.classList.add('on');
        this.knob.style.transform = '';
      } else this.fingers.set(t.identifier, { kind: 'look', x: t.clientX, y: t.clientY, ox: t.clientX, oy: t.clientY });
    }
  }

  private move(e: TouchEvent) {
    e.preventDefault();
    const inp = this.g.input, k = 1.9 * (this.g.settings.data.touchSens ?? 1);
    for (const t of Array.from(e.changedTouches)) {
      const f = this.fingers.get(t.identifier);
      if (!f) continue;
      const dx = t.clientX - f.x, dy = t.clientY - f.y;
      f.x = t.clientX; f.y = t.clientY;
      if (f.kind === 'stick') {
        let sx = f.x - f.ox, sy = f.y - f.oy;
        const l = Math.hypot(sx, sy);
        if (l > STICK_R) { sx *= STICK_R / l; sy *= STICK_R / l; }
        this.knob.style.transform = `translate(${sx}px, ${sy}px)`;
        const dz = (v: number) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86);
        inp.moveX = dz(sx / STICK_R); inp.moveY = dz(-sy / STICK_R);
        // push the stick right to the edge (mostly forward) to sprint
        const sprint = l > STICK_R * 1.15 && -sy > Math.abs(sx);
        if (sprint) inp.press('ShiftLeft'); else inp.release('ShiftLeft');
      } else if (f.kind === 'look' || f.btn?.drag) inp.addLook(dx * k, dy * k);
    }
  }

  private end(e: TouchEvent) {
    e.preventDefault();
    const inp = this.g.input;
    for (const t of Array.from(e.changedTouches)) {
      const f = this.fingers.get(t.identifier);
      if (!f) continue;
      this.fingers.delete(t.identifier);
      if (f.kind === 'stick') { inp.moveX = inp.moveY = 0; inp.release('ShiftLeft'); this.stick.classList.remove('on'); }
      else if (f.kind === 'btn' && f.btn) {
        f.el?.classList.remove('on');
        if (f.btn.mouse !== undefined) inp.setButton(f.btn.mouse, false);
        else if (f.btn.key) inp.release(f.btn.key);
      }
    }
  }

  private ctxBtn(id: string): Btn { const c = CTX[id.slice(4)]; return { id, label: c[1], key: c[0] }; }

  /** Let go of everything (the battle paused, the map opened, the player died). */
  private releaseAll() {
    const inp = this.g.input;
    for (const f of this.fingers.values()) {
      f.el?.classList.remove('on');
      if (f.btn?.mouse !== undefined) inp.setButton(f.btn.mouse, false);
      else if (f.btn?.key) inp.release(f.btn.key);
    }
    this.fingers.clear();
    inp.moveX = inp.moveY = 0; inp.release('ShiftLeft');
    this.stick.classList.remove('on');
    this.more.classList.remove('show');
  }

  /** Called every frame: show the set of controls that fits what the player is doing. */
  update() {
    const g = this.g, m = g.match, p = m?.player, inp = g.input;
    let mode = '';
    if (g.state === 'playing' && m && p) {
      if (g.ui.mapOpen) mode = 'map';
      else if (!inp.active) mode = '';
      else if (p.state === 'down') mode = 'downed';
      else if (p.state !== 'alive') mode = '';
      else if (p.vehicle) mode = p.vehicle.spec.move === 'air' && p.seat === 0 ? 'air' : 'vehicle';
      else mode = 'foot';
    }
    if (mode !== this.shown) {
      if (!mode || mode === 'map') this.releaseAll();
      this.shown = mode;
      this.root.className = mode ? 'show m-' + mode : '';
      const v = p?.vehicle;
      this.btns.get('use')!.textContent = mode === 'air' || mode === 'vehicle' ? 'EXIT' : 'USE';
      this.btns.get('jump')!.textContent = mode === 'air' ? 'UP' : mode === 'vehicle' ? 'BRAKE' : mode === 'downed' ? 'GIVE UP (HOLD)' : 'JUMP';
      this.btns.get('crouch')!.textContent = v ? 'CAMERA' : 'CROUCH';
    }
    // buttons for the drawer actions the current prompt mentions
    const pr = mode && mode !== 'map' ? g.pc?.prompt ?? '' : '';
    // a button stays while a finger holds it (the prompt changes once the action starts: "Dressing the wound")
    const held = [...this.fingers.values()].filter((f) => f.btn?.id.startsWith('ctx-')).map((f) => f.btn!.id.slice(4));
    const keys = [...new Set([...held, ...[...pr.matchAll(/\[([A-Z])\]/g)].map((x) => x[1]).filter((k) => CTX[k])])].sort().join('');
    if (keys !== this.ctxKeys) {
      this.ctxKeys = keys;
      this.ctx.innerHTML = [...keys].map((k) => `<div class="t-btn ctx" data-tb="ctx-${k}">${CTX[k][1]}</div>`).join('');
    }
  }
}
