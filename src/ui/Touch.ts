import './mobileSurfaces.css';
import {applyControls,editCombat} from './TouchLayout';
import {MobileSurface} from './MobileSurface';
import type { Game } from '../Game';
import type { PlayerController } from '../player/PlayerController';
import { arsenalItem } from '../core/Arsenal';
import type { Vehicle } from '../sim/Vehicle';
import type { MechFrame } from '../core/Mechs';

/**
 * Phone and tablet controls, landscape only.
 * Left side: a stick that appears where the thumb lands (push to the edge to sprint).
 * Right side: drag to look, double-tap and drag to fire, or drag FIRE / AIM.
 * Every button is the key or mouse button it stands for, so the game code does not know the difference.
 */
interface Btn { id: string; label: string; key?: string; mouse?: number; drag?: boolean; cls?: string; act?: () => void }

const icons: Record<string,string> = {
  fire: '<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2" fill="currentColor"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
  aim: '<path d="M3 9V4h5m8 0h5v5m0 6v5h-5M8 20H3v-5"/><circle cx="12" cy="12" r="4"/>',
  zoom: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6m-3-3v6"/>',
  wide: '<circle cx="10" cy="10" r="7"/><path d="m15 15 6 6M7 10h6"/>',
  nade: '<path d="m7 8 4-4 8 8-4 4a6 6 0 0 1-8-8ZM13 6l3-3 5 5m-9 8-5-5m10-1L9 18"/>',
  reload: '<path d="M5 9a8 8 0 1 1 0 7M4 4v6h6"/>',
  jump: '<path d="M5 11l7-7 7 7m-7-6v12M5 20h14"/>',
  dodge: '<path d="M3 8h4M1 12h8M3 16h4m3-10 6 6-6 6m6-12 6 6-6 6"/>',
  crouch: '<circle cx="14" cy="5" r="2"/><path d="M11 9l-5 6 8 1 3 5M11 9l4 4h5M7 15l-3 6"/>',
  prone: '<circle cx="16" cy="9" r="2"/><path d="m2 15 6-2 5-1 3 4h6m-9-4 9 1"/>',
  'lean-left': '<circle cx="7" cy="5" r="2"/><path d="m8 9 5 6v6m-8-6 3-6 7 1M19 4v17"/>',
  'lean-right': '<circle cx="17" cy="5" r="2"/><path d="m16 9-5 6v6m8-6-3-6-7 1M5 4v17"/>',
  orders: '<path d="M5 21V4l7-2 7 3v10l-7-3-7 2"/>',
  morebtn: '<path stroke-width="3.5" d="M5 12h.1m6.9 0h.1m6.9 0h.1"/>',
  pause: '<path stroke-width="3.5" d="M8 5v14m8-14v14"/>',
  full: '<path d="M3 9V4h6m6 0h6v5m0 6v5h-6m-6 0H3v-5"/>',
  view: '<path d="M3 6.5h4L9 3h6l2 3.5h4a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="4"/>',
  swap: '<path d="M3 8h17l-4-4m5 12H4l4 4"/>',
  exit: '<path d="M10 3H4v18h6m-1-9h12m-5-5 5 5-5 5"/>',
  up: '<path d="m4 16 8-8 8 8M4 9l8-7 8 7"/>',
  down: '<path d="m4 8 8 8 8-8M4 15l8 7 8-7"/>',
  brake: '<circle cx="12" cy="12" r="8"/><path d="M12 8v5m0 3h.01M3 4q-5 8 0 16M21 4q5 8 0 16"/>',
};
function buttonContent(id:string, label:string) {
  const icon = icons[id];
  if (!icon) return label;
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg><span>${label}</span>`;
}

export function stickRadius(height:number) { return Math.max(36,Math.min(56,height*0.135)); }

/** CSS pixels per millisecond, independent of touch sampling rate. Slow
 * corrections stay precise. A fast 200px swipe can turn about 90 degrees. */
export function lookGain(distance:number, ms:number, aiming:boolean) {
  const speed=distance/Math.max(4,ms);
  const t=Math.max(0,Math.min(1,(speed-.22)/1.35));
  return 1.7 + (aiming ? .7 : 2.2)*t*t*(3-2*t);
}

/** keys named in prompts that have no button of their own on the main pad: they get one beside the prompt */
const CTX: Record<string, [string, string]> = { '@':['Enter','CALL MECH'], '0':['Digit0','PUSH'], E: ['KeyE','USE'], F: ['KeyF','REVIVE · FIX'], K: ['KeyK', 'BANDAGE'], J: ['KeyJ', 'DRAG'], B: ['KeyB', 'BUILD'], L: ['KeyL', 'PASSENGERS OUT'], X: ['KeyX', 'SWITCH SEAT'], U: ['KeyU', 'TAKE DOWN'] };
/** key names in prompts and tips → the touch button that does the same */
const WORDS: [RegExp, string][] = [
  [/\[0\] Push/g,'[PUSH]'], [/\[0\] /g,'••• '],
  [/\[E\] Carry/g,'[CARRY]'], [/\[E\] Load/g,'[LOAD]'], [/\[J\] Release/g,'[RELEASE]'],
  [/\[E\] Open gate/g,'[OPEN] Gate'], [/\[E\] Close gate/g,'[CLOSE] Gate'], [/\[E\] Breach/g,'[BREACH]'],
  [/hold \[F\] first aid · \[J\] drag to a medic/g,'hold [AID] or tap [DRAG]'],
  [/\[Space\] (Vault|Climb ledge)/g,'[JUMP] $1'], [/\[E\]/g, '[USE]'], [/\[F\]/g, '[REVIVE · FIX]'], [/\[Q\]/g, '[ORDERS]'], [/\[K\]/g, '[BANDAGE]'], [/\[J\]/g, '[DRAG]'], [/\[B\]/g, '[BUILD]'],
  [/\[L\]/g, '[PASSENGERS OUT]'], [/\[X\]/g, '[SWITCH SEAT]'], [/\[U\]/g, '[TAKE DOWN]'], [/\[Space\]/g, '[UP]'], [/\[Ctrl\]/g, '[DOWN]'],
  [/\[LMB\]/g, '[FIRE]'], [/\[RMB\]/g, '[AIM]'], [/\[1-7\]/g, '[tap a row]'], [/W \/ S climb · \[UP\] let go/g, 'Stick climbs · [JUMP] let go'],
  [/Hold Space to climb and Ctrl to descend\. W flies forward, A and D turn\./, 'Hold UP to climb and DOWN to descend. The stick flies and turns.'],
  [/W and S drive, A and D steer, Space brakes\. X changes seat and E gets out\./, 'The left stick drives and steers, BRAKE brakes. EXIT gets out; tap SEAT to switch seats.'],
  [/Aim with the mouse and fire the deck gun with the left button\. Press E near a shore to step off\./, 'Drag to aim and hold FIRE for the deck gun. EXIT near a shore to step off.'],
  [/W climbs, S goes down, Space lets go\./, 'The stick climbs and goes down, JUMP lets go.'],
  [/Press E to open or close a door\./, 'Tap USE to open or close a door.'], [/press B outside/, 'tap BUILD (under •••) outside'],
  [/hold F to/, 'hold REVIVE · FIX to'], [/Hold Q to give your squad an order\. Open the map with M and click an objective to send them there\./, 'Hold ORDERS and slide to give your squad an order. Open MAP and tap an objective to send them there.'],
];
export function touchWords(s: string) { for (const [a, b] of WORDS) s = s.replace(a, b); return s; }

// Keep drill steps in sync with the touch labels, including actions in More.
const drillLabels: Record<string,string> = {
  move:'Drag the left stick', sprint:'Push the stick fully forward', crouch:'Slow to a walk and tap Crouch',
  prone:'Tap Prone at rest, then move the stick to crawl', jump:'Tap Jump', lean:'Stand or crouch and hold Lean L or Lean R',
  ads:'Tap Aim', fire:'Tap Fire', reload:'Tap Reload', switch:'Tap Swap beside the ammo count',
  inspect:'Tap Inspect in •••', grenade:'Tap Frag', smoke:'Tap Smoke in •••',
  fireMode:'Tap Fire Mode in •••', freeLook:'Hold Free Look in ••• and drag', wheel:'Tap Swap',
  order:'Hold Orders and slide', map:'Tap the mini-map', mapOrder:'Tap an objective on the map',
  rally:'Tap Rally Point in •••', revive:'Hold Revive · Fix', bandage:'Hold Bandage in •••',
  bandageMate:'Face your teammate and hold Bandage', stabilise:'Hold Revive · Fix beside your teammate',
  view:'Tap View to switch to third person', signal:'Use Pack to send a wave, point or cheer',
  dragStart:'Tap Drag', drag:'Move 8 m and tap Drag again', optic:'Select the optic and tap Aim',
  spot:'Tap Spot in •••', ping:'Tap Spot in •••', scope:'Tap Aim', enter:'Tap Use',
  enterTruck:'Tap Use beside the truck, then Exit', fob:'Exit, then tap Build and Place on open ground',
  supply:'Tap Unload in Build', campWall:'Tap Sandbag wall. Step sideways and tap Place.',
  campWard:'Tap Ward turret, then Place. Stay close until it finishes.',
  rearSeat:'Tap SEAT to take the rear bench gun', riderView:'Tap CAMERA for the gunner’s view',
  rideExit:'Tap EXIT to step out of the truck',
  pilotLaunch:'Tap FIRE to launch a missile', leftBurst:'Tap LEFT GUN, then FIRE',
  rightBurst:'Tap RIGHT GUN, then FIRE', returnPilot:'Tap PILOT to take the controls again',
  seat:'Tap Camera', exit:'Stop and tap Exit', enterHeli:'Tap Use beside the helicopter',
  lift:'Tap Drag, then Carry', aboard:'Move to the Haven and tap Load',
  summit:'Push the stick forward to climb', backDown:'Tap Use at the top, then pull back',
  openGate:'Tap Open beside the brass winch',
  enterBoat:'Push the stick forward', editorTest:'Tap Playtest in the toolbar',
};
export function touchDrill(flag:string, text:string) {
  return drillLabels[flag] ?? text.replace('left mouse','Fire').replace('right mouse','Aim');
}

const mechAction:Record<MechFrame,string> = {scout:'RECON',assault:'BOOST',siege:'GUARD',support:'REPAIR'};

/** The small circular button names the next position, including both doors. */
export function seatAction(v: Vehicle, seat: number) {
  const next = v.nextSeat(seat);
  if (next === 0) return v.spec.move === 'air' ? 'PILOT' : 'DRIVE';
  const mount = v.mountAt(next);
  if (mount) {
    if (mount.label === 'Left gunner') return 'LEFT GUN';
    if (mount.label === 'Right gunner') return 'RIGHT GUN';
    if (mount.label === 'Rear gunner') return 'REAR GUN';
    return 'GUNNER';
  }
  return v.spec.gun ? 'GUNNER' : 'SEAT';
}

export function touchWanted(): boolean {
  const q = new URLSearchParams(location.search);
  if (q.has('touch')) return true;
  if (q.has('notouch')) return false;
  const mm = (s: string) => typeof matchMedia === 'function' && matchMedia(s).matches;
  return mm('(pointer: coarse)');
}

export class TouchControls {
  root: HTMLElement;
  private rotate: HTMLElement;
  private stick: HTMLElement;
  private knob: HTMLElement;
  private more: HTMLElement;
  /** finger id → what it is doing */
  private fingers = new Map<number, { kind: 'stick' | 'look' | 'btn'; x: number; y: number; ox: number; oy: number; at:number; tapStart?:number; btn?: Btn; el?: HTMLElement }>();
  private lastTap?: {x:number;y:number;at:number};
  private btns = new Map<string, HTMLElement>();
  private shown = '';
  readonly surface:MobileSurface;
  private ctx: HTMLElement;
  private ctxKeys = '';
  private autoFull = true;
  private requesting = false;
  private radius = 48;
  private lastPrompt = '';
  scoreVisible = false;
  private heldContext = '';
  private scaleFactor = 1;
  private expedition?: PlayerController;
  private pauseExpedition?: () => void;

  /** A Warcamp expedition owns a match controller while Game is still in the camp. */
  setExpedition(pc?:PlayerController, pause?:()=>void) {
    this.pauseExpedition=pause;
    if (pc===this.expedition) return;
    this.releaseAll();
    this.expedition=pc;
    this.root.toggleAttribute('data-expedition',!!pc);
    this.root.className='';
    this.shown='';
    this.scoreVisible=false;
  }

  private pause() {
    if (this.expedition) this.pauseExpedition?.();
    else this.g.pause();
  }

  constructor(private g: Game) {
    document.body.classList.add('touch');
    const B: Btn[] = [
      { id: 'fire', label: 'FIRE', mouse: 0, drag: true, cls: 'big' },
      { id: 'aim', label: 'AIM', mouse: 2, drag: true },
      { id: 'zoom', label: 'ZOOM', act: () => (this.expedition ?? this.g.pc)?.cycleTouchZoom(), drag: true },
      { id: 'jump', label: 'JUMP', key: 'Space' },
      { id: 'dodge', label: 'DODGE', key: 'Backslash' },
      { id: 'reload', label: 'RELOAD', key: 'KeyR' },
      { id: 'crouch', label: 'CROUCH', key: 'KeyC' },
      { id: 'prone', label: 'PRONE', key: 'KeyH' },
      { id: 'nade', label: 'FRAG', key: 'KeyG' },
      { id: 'lean-left', label: 'LEAN L', key: 'KeyZ' },
      { id: 'lean-right', label: 'LEAN R', key: 'KeyX' },
      { id: 'swap', label: 'SWAP', act: () => { this.g.input.wheel += 1; } },
      { id: 'use', label: 'USE', key: 'KeyE' },
      { id: 'seat', label: 'SEAT', key: 'KeyX' },
      { id: 'full', label: 'Fullscreen', cls: 'top' },
      { id: 'view', label: 'VIEW', key: 'KeyV' },
      { id: 'orders', label: 'ORDERS', key: 'KeyQ', drag: true },
      { id: 'down', label: 'DOWN', key: 'ControlLeft' },
      { id: 'pause', label: 'Ⅱ', act: () => this.pause(), cls: 'top' },
      { id: 'map', label: 'MAP', key: 'KeyM', cls: 'top' },
      { id: 'retry', label: 'RETRY', key: 'Home' },
      { id: 'morebtn', label: '•••', act: () => {this.releaseAll();this.more.classList.add('show')}, cls: 'top' },
      { id: 'closescore', label: 'CLOSE SCORE', act: () => { this.scoreVisible = false; }, cls: 'top' },
      { id: 'closemap', label: 'CLOSE MAP', key: 'KeyM', cls: 'top wide' },
    ];
    const MORE: Btn[] = [
      {id:'m-fieldwork',label:'FIELDWORK',act:()=>this.g.fieldwork.requestMenu()},
      { id: 'm-auto', label: 'AUTO ABILITIES', act: () => {
        const s=this.g.settings;
        s.set('touchAutoAbilities',!s.data.touchAutoAbilities);
      } },
      { id: 'm-score', label: 'SCORE', act: () => { this.scoreVisible = true; } },
      { id: 'm-emotes', label:'EMOTES', key:'F2' },
      { id: 'm-holster', label:'HOLSTER', key:'Quote' },
      { id: 'm-use', label: 'USE', key: 'KeyE' }, { id: 'm-act', label: 'REVIVE · FIX', key: 'KeyF' },
      { id: 'm-bandage', label: 'BANDAGE (HOLD)', key: 'KeyK' }, { id: 'm-smoke', label: 'SMOKE', key: 'KeyT' },
      { id: 'm-build', label: 'BUILD', key: 'KeyB' }, { id: 'm-rally', label: 'RALLY POINT', key: 'Period' },
      { id: 'm-spot', label: 'SPOT', key: 'KeyY' }, { id: 'm-mode', label: 'FIRE MODE', key: 'KeyN' },
      { id: 'm-drag', label: 'DRAG CASUALTY', key: 'KeyJ' }, { id: 'm-down', label: 'TAKE DOWN (HOLD)', key: 'KeyU' },
      { id:'m-tow', label:'TOW / RELEASE', key:'KeyR' }, { id: 'm-horn', label: 'HORN', key: 'KeyH' }, { id: 'm-light', label: 'LIGHTS', key: 'KeyI' },
      { id: 'm-seat', label: 'SWITCH SEAT', key: 'KeyX' }, { id: 'm-out', label: 'PASSENGERS OUT', key: 'KeyL' },
      { id:'m-park',label:'PARK',key:'Digit0' },
      { id: 'm-pack', label:'PACK', key:'Backspace' }, { id:'m-shop', label:'SHOP', key:'Digit9' },
      { id: 'm-cmd', label: 'COMMAND POST', key: 'KeyO' },
      { id:'m-prev', label:'PREV DRILL', key:'PageUp' }, { id:'m-next', label:'NEXT DRILL', key:'PageDown' },
      { id:'m-travel', label:'DRILL AREA', key:'Home' },
      { id:'m-inspect', label:'INSPECT', key:'KeyI' }, { id:'m-look', label:'FREE LOOK', key:'AltLeft', drag:true },
    ];
    this.root = document.createElement('div');
    this.root.id = 'touch';
    this.root.innerHTML = `<div class="t-stick"><i></i></div><div class="t-more panel"></div><div class="t-ctx"></div>`;
    this.ctx = this.root.querySelector('.t-ctx') as HTMLElement;
    this.stick = this.root.querySelector('.t-stick') as HTMLElement;
    this.knob = this.stick.firstElementChild as HTMLElement;
    this.more = this.root.querySelector('.t-more') as HTMLElement;
    this.surface=new MobileSurface(g,()=>this.releaseAll());
    const all = new Map<string, Btn>();
    const make = (b: Btn, parent: HTMLElement) => {
      const el = document.createElement('div');
      el.className = `t-btn t-${b.id} ${b.cls ?? ''}`;
      el.innerHTML = buttonContent(b.id,b.label);
      el.setAttribute('role','button');
      el.setAttribute('aria-label',b.id === 'pause' ? 'Pause' : b.id === 'morebtn' ? 'More actions' : b.label);
      el.dataset.tb = b.id;
      parent.appendChild(el);
      this.btns.set(b.id, el);
      all.set(b.id, b);
    };
    for (const b of B) make(b, this.root);
    for (const b of MORE) make(b, this.more);
    // Keep the three power targets in the layer that owns the touch pads.
    const abilities=document.getElementById('abilityBar')!;
    // The first desktop HUD layout runs before touch controls mount.
    abilities.style.zoom='';
    this.root.append(abilities);
    document.body.appendChild(this.root);
    applyControls(this.root,g.settings.data);
    g.settings.onChange(k=>{
      if(['touchOrder','touchSize','campOpacity','campLeft','quality'].includes(k))applyControls(this.root,g.settings.data);
    });
    const controls=document.createElement('button');
    controls.className='btn';controls.textContent='Edit controls';controls.onclick=()=>editCombat(g);
    document.querySelector('#pause [data-act=settings]')!.after(controls);

    this.rotate = document.createElement('div');
    this.rotate.id = 'rotate';
    this.rotate.innerHTML = '<div><svg viewBox="0 0 64 64" aria-hidden="true"><rect x="20" y="8" width="24" height="44" rx="4" fill="none" stroke="currentColor" stroke-width="3"/><path d="M50 40a18 18 0 0 1-14 14" fill="none" stroke="currentColor" stroke-width="3"/><path d="M36 50l0 6 6-2" fill="none" stroke="currentColor" stroke-width="3"/></svg><b>TURN YOUR DEVICE SIDEWAYS</b><i>Frontline plays in landscape.</i></div>';
    document.body.appendChild(this.rotate);

    // Separate pinned actions from content that needs to scroll on short screens.
    const right = document.querySelector('#deploy .dep-right')!;
    const list = document.createElement('div');
    list.className = 'dep-scroll';
    for (const child of Array.from(right.children)) if (child.id !== 'deployBtn' && child.id !== 'depShop') list.append(child);
    right.prepend(list);
    // Each rail keeps its own choices mounted so spawn and class updates
    // don't reset the player's selection or the map canvas.
    const left=document.querySelector<HTMLElement>('#deploy .dep-left')!;
    const tabs=document.createElement('nav');
    tabs.className='dep-tabs';
    tabs.ariaLabel='Deployment options';
    const choose=(group:string)=>{
      left.dataset.group=group;
      for(const b of tabs.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.group===group));
      left.scrollTop=0;
    };
    for(const group of ['Class','Team']){
      const tab=document.createElement('button');
      tab.textContent=group;tab.dataset.group=group;tab.onclick=()=>choose(group);tabs.append(tab);
    }
    left.prepend(tabs);choose('Class');
    const options=document.createElement('details');
    options.className='dep-options';
    options.innerHTML='<summary>More options</summary>';
    for(const button of list.querySelectorAll('.spec-btn'))options.append(button);
    list.append(options);
    list.insertBefore(document.getElementById('depShop')!,options);
    const side = document.querySelector('.map-side')!;
    side.querySelector('p')!.textContent = 'Tap an objective to send your squad. Drag to pan when zoomed in.';
    side.querySelector('p:nth-of-type(2)')!.remove();
    side.querySelector('p:last-child')!.remove();
    side.querySelector('h3')!.after(document.querySelector('#mapOverlay .maptools')!);
    side.querySelector('.maptools')!.after(document.getElementById('squad')!);
    // On touch the health panel belongs beside the minimap, independent of the squad.
    document.getElementById('fieldStatus')!.replaceWith(document.getElementById('vitals')!);
    for (const tools of document.querySelectorAll('.maptools')) {
      const filters = document.createElement('details');
      filters.innerHTML = '<summary>Map layers</summary>';
      filters.append(tools.querySelector('.mt-row')!);
      tools.append(filters);
    }
    document.querySelector('#command .dep-right')!.prepend(document.querySelector('#command .maptools')!);
    for (const [action, name] of Object.entries({ handback:'Reset orders', squads:'Squads', leave:'Return' })) {
      document.querySelector('#command [data-cmd="' + action + '"]')!.textContent = name;
    }
    const opt = { passive: false } as AddEventListenerOptions;
    this.root.addEventListener('touchstart', (e) => this.start(e, all), opt);
    this.root.addEventListener('touchmove', (e) => this.move(e), opt);
    this.root.addEventListener('touchend', (e) => this.end(e), opt);
    this.root.addEventListener('touchcancel', (e) => this.end(e), opt);
    // Request only during user activation. Rotation itself cannot grant fullscreen.
    const enter = (e:Event) => {
      if (!e.isTrusted) return;
      const target = e.target as Element;
      if (target.closest('[data-act="fullscreen"]')) return;
      if (target.closest('.t-full, #rotate .primary') || (this.autoFull && !this.portrait)) {
        this.autoFull = false;
        void this.fullscreen();
      }
    };
    window.addEventListener('click',enter,true);
    this.root.addEventListener('touchend',enter,{passive:true});
    this.rotate.querySelector('div')!.insertAdjacentHTML('beforeend',
      '<button class="btn primary">Play fullscreen</button><button class="btn rotate-camp">Browse Warcamp</button>');
    this.rotate.querySelector('.rotate-camp')!.addEventListener('click',()=>{
      const g=this.g;
      if(g.state!=='menu'||!g.camp?.canBrowse)return;
      if(g.ui.modalOpen)g.ui.closeModal();
      if(!g.camp.browsing)g.camp.open('command');
    });
    const orient = () => this.orient();
    document.addEventListener('fullscreenchange',orient);
    document.addEventListener('webkitfullscreenchange',orient);
    window.visualViewport?.addEventListener('resize',orient);
    window.addEventListener('blur',()=>this.releaseAll());
    window.addEventListener('resize', orient);
    screen.orientation?.addEventListener?.('change', orient);
    document.addEventListener('visibilitychange', () => { if (document.hidden) { this.releaseAll(); this.pause(); } });
    const give = document.querySelector('#downed small');
    if (give) give.textContent = 'HOLD GIVE UP TO REDEPLOY';
    this.orient();
  }

  /** Fullscreen and landscape lock where the browser allows them (both need a tap first). */
  private get full() {
    return !!(document.fullscreenElement || (document as Document & {webkitFullscreenElement?:Element}).webkitFullscreenElement ||
      matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches);
  }

  async fullscreen() {
    this.autoFull = false;
    if (this.requesting || this.full) return;
    this.requesting = true;
    const el = document.documentElement as HTMLElement & { webkitRequestFullscreen?: () => void };
    try {
      if (el.requestFullscreen) await el.requestFullscreen({navigationUI:'hide'});
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      else throw new Error('Unsupported');
      const orientation = screen.orientation as ScreenOrientation & {lock?: (mode:string)=>Promise<void>};
      await orientation?.lock?.('landscape').catch(()=>{});
    } catch {
      const hint = 'Fullscreen unavailable · try Add to Home Screen';
      this.g.ui.note(hint);
      const notes = document.getElementById('menuNotes');
      if (notes && this.g.compat.level !== 'unsupported') notes.textContent = hint;
    } finally {
      this.requesting = false;
      document.body.classList.toggle('mobile-full', this.full);
    }
  }

  get portrait() { return innerHeight > innerWidth; }
  private orient() {
    document.body.classList.toggle('mobile-full',this.full);
    this.rotate.classList.toggle('show', this.portrait);
    const restoreMore=this.more.classList.contains('show')&&!this.portrait;
    if (this.portrait && !this.full) this.autoFull = true;
    this.releaseAll();
    if(restoreMore)this.more.classList.add('show');
    if (this.portrait && (this.expedition || this.g.state === 'playing')) this.pause();
    this.scale();
  }
  /** Scale legacy overlays and size the movement stick independently. */
  scale() {
    const z = Math.max(0.55, Math.min(1, innerWidth / 1060, innerHeight / 540));
    this.radius = stickRadius(innerHeight);
    this.root.style.setProperty('--stick-r',this.radius+'px');
    this.scaleFactor = z;
    document.documentElement.style.setProperty('--tz', z.toFixed(3));
    document.documentElement.style.setProperty('--wheel-scale', String(Math.min(1, innerHeight / 376)));
    this.g.access?.apply();
  }
  get zoom() { return this.scaleFactor; }

  private start(e: TouchEvent, all: Map<string, Btn>) {
    if(this.surface.blocked)return;
    e.preventDefault();
    const inp = this.g.input;
    for (const t of Array.from(e.changedTouches)) {
      if(this.more.classList.contains('show')){
        if(!this.more.contains(t.target as Node)){this.more.classList.remove('show');continue}
        // Padding and gaps in the action tray must not start a stick or camera drag.
        if(!(t.target as Element).closest('[data-tb]'))continue;
      }
      let el = (t.target as HTMLElement).closest('[data-tb],[data-ability]') as HTMLElement | null;
      // Only a deliberate pair of taps on open ground counts. Swipes and
      // taps on controls must never prime a shot or activate a tool.
      const pc=this.expedition ?? this.g.pc;
      const p=pc?.m.player;
      const mirrored=this.shown==='foot'&&this.g.settings.data.campLeft&&!pc?.build.open;
      const side=mirrored?innerWidth-t.clientX:t.clientX;
      const canTap=!el && this.shown==='foot' && p?.slot.def.kind==='gun' && !p.holstered &&
        arsenalItem(p.slot.def.id)?.family!=='melee' && !pc?.build.open &&
        !this.g.ui.radialOpen && !this.more.classList.contains('show') &&
        !inp.buttons[0] && side>=innerWidth*.35;
      const last=this.lastTap;
      this.lastTap=undefined;
      if (canTap && last && e.timeStamp-last.at<280 && Math.hypot(t.clientX-last.x,t.clientY-last.y)<30) {
        el=this.btns.get('fire')!;
      }
      if (el) {
        const action=el.dataset.ability;
        if (action && el.ariaDisabled==='true') continue;
        const b:Btn=action ? {id:'ability',label:el.title,key:action} :
          all.get(el.dataset.tb!) ?? this.ctxBtn(el.dataset.tb!);
        if (b.mouse!==undefined && inp.buttons[b.mouse]) continue;
        el.classList.add('on');
        this.fingers.set(t.identifier, { kind: 'btn', x: t.clientX, y: t.clientY, ox: t.clientX, oy: t.clientY, at:e.timeStamp, btn: b, el });
        if (b.id.startsWith('ctx-')) this.heldContext += b.id.slice(4);
        if (b.act) b.act();
        else if (b.mouse !== undefined) inp.setButton(b.mouse, true);
        else if (b.key) inp.press(b.key);
        if (b.id.startsWith('m-') && b.key !== 'KeyK' && b.key !== 'KeyU' && b.id!=='m-auto') this.more.classList.remove('show');
        continue;
      }
      if (this.more.classList.contains('show')) { this.more.classList.remove('show'); continue; }
      // weapon slots and construction-menu rows on the HUD can be tapped
      const targets=document.elementsFromPoint(t.clientX,t.clientY);
      const hudItem = targets.map((n) => (n as HTMLElement).closest?.('#hud [data-k]') as HTMLElement | null).find((n) => n);
      if (hudItem) { const k = hudItem.dataset.k!; inp.press(k); setTimeout(() => inp.release(k), 80); continue; }
      if(targets.some(n=>n.id==='buildMenu'))continue;
      if(this.shown==='downed'||this.shown==='score'||this.shown==='map')continue;
      const foot=this.shown==='foot';
      if (side < innerWidth * (foot ? .35 : .42) && !this.root.classList.contains('passenger')) {
        if ([...this.fingers.values()].some((f) => f.kind === 'stick')) continue;
        this.fingers.set(t.identifier, { kind: 'stick', x: t.clientX, y: t.clientY, ox: t.clientX, oy: t.clientY, at:e.timeStamp });
        const capped=foot?Math.min(side,innerWidth*.32-this.radius):side;
        this.stick.style.left = (mirrored?innerWidth-capped:capped) + 'px';
        this.stick.style.top = t.clientY + 'px';
        this.stick.classList.add('on');
        this.knob.style.transform = '';
      } else this.fingers.set(t.identifier, { kind: 'look', x: t.clientX, y: t.clientY, ox: t.clientX, oy: t.clientY, at:e.timeStamp, tapStart:canTap?e.timeStamp:undefined });
    }
  }

  private move(e: TouchEvent) {
    e.preventDefault();
    const inp = this.g.input, sens = this.g.settings.data.touchSens ?? 1;
    for (const t of Array.from(e.changedTouches)) {
      const f = this.fingers.get(t.identifier);
      if (!f) continue;
      const dx = t.clientX - f.x, dy = t.clientY - f.y;
      const ms=e.timeStamp-f.at;
      f.x = t.clientX; f.y = t.clientY; f.at=e.timeStamp;
      if (f.kind === 'stick') {
        let sx = f.x - f.ox, sy = f.y - f.oy;
        const l = Math.hypot(sx, sy);
        if (l > this.radius) { sx *= this.radius / l; sy *= this.radius / l; }
        this.knob.style.transform = `translate(${sx}px, ${sy}px)`;
        const dz = (v: number) => (Math.abs(v) < 0.14 ? 0 : (v - Math.sign(v) * 0.14) / 0.86);
        inp.moveX = dz(sx / this.radius); inp.moveY = dz(-sy / this.radius);
        // push the stick right to the edge (mostly forward) to sprint
        const sprint = l > this.radius * 1.15 && -sy > Math.abs(sx);
        if (sprint) inp.press('ShiftLeft'); else inp.release('ShiftLeft');
      } else if (f.kind === 'look' || f.btn?.drag) {
        if (Math.hypot(f.x-f.ox,f.y-f.oy)>9) f.tapStart=undefined;
        // Orders sits near the lower bezel. Even short downward drags
        // need to reach Hold and Regroup at low camera sensitivity.
        const gain=f.btn?.id==='orders'
          ? Math.max(1.9*sens,72/Math.max(14,innerHeight-f.oy-10))
          : sens*(this.shown==='foot' && !this.g.ui.radialOpen
            ? lookGain(Math.hypot(dx,dy),ms,!!(this.expedition ?? this.g.pc)?.aimOn || f.btn?.id==='aim') : 1.9);
        const aimScale=this.shown==='foot'&&(this.expedition??this.g.pc)?.aimOn?this.g.settings.data.touchAim:1;
        inp.addLook(dx * gain * aimScale, dy * gain * aimScale);
      }
    }
  }

  private end(e: TouchEvent) {
    e.preventDefault();
    const inp = this.g.input;
    for (const t of Array.from(e.changedTouches)) {
      const f = this.fingers.get(t.identifier);
      if (!f) continue;
      this.fingers.delete(t.identifier);
      if (e.type==='touchend' && f.tapStart!==undefined && e.timeStamp-f.tapStart<190 &&
          Math.hypot(t.clientX-f.ox,t.clientY-f.oy)<=9) this.lastTap={x:t.clientX,y:t.clientY,at:e.timeStamp};
      if (f.kind === 'stick') { inp.moveX = inp.moveY = 0; inp.release('ShiftLeft'); this.stick.classList.remove('on'); }
      else if (f.kind === 'btn' && f.btn) {
        if (f.btn.id.startsWith('ctx-')) this.heldContext = this.heldContext.replace(f.btn.id.slice(4),'');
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
    this.heldContext = '';
    this.lastTap=undefined;
    this.fingers.clear();
    inp.moveX = inp.moveY = 0; inp.release('ShiftLeft');
    this.stick.classList.remove('on');
    this.more.classList.remove('show');
  }

  /** Called every frame: show the set of controls that fits what the player is doing. */
  update() {
    const g = this.g, pc = this.expedition ?? g.pc, m = this.expedition?.m ?? g.match;
    const p = m?.player, inp = g.input;
    // Camp menus, emotes, the story journal and puzzle boards support portrait.
    // Keep the landscape prompt for walking, other activities and battles.
    if(this.portrait){
      if (this.expedition) return this.pause();
      const camp=g.state==='menu'?g.camp:undefined;
      const browsing=!!g.honors.stage || !!g.ui.journal || g.state==='menu'&&(g.ui.trainingOpen||g.ui.storyOpen||g.ui.mechOpen||g.ui.workshopOpen||((camp?.browsing||camp?.walker.performing)&&!g.ui.modalOpen));
      this.rotate.classList.toggle('show',!browsing);
      this.rotate.classList.toggle('can-browse',!!camp?.canBrowse);
      if(g.state==='playing')return g.pause();
    }
    let mode = '';
    if (!this.surface.blocked && (this.expedition || g.state === 'playing') && m && p) {
      if (!this.expedition && g.ui.scoreOpen) mode = 'score';
      else if (!this.expedition && g.ui.mapOpen) mode = 'map';
      else if (!inp.active) mode = '';
      else if (p.state === 'down') mode = 'downed';
      else if (p.state !== 'alive') mode = '';
      else if (p.vehicle) mode = p.vehicle.spec.move === 'air' && p.seat === 0 ? 'air' : 'vehicle';
      else mode = 'foot';
    }
    this.surface.update(mode);
    if (g.state !== 'playing') this.scoreVisible = false;
    if (mode !== this.shown) {
      this.releaseAll();
      this.shown = mode;
      this.root.className = mode ? 'show m-' + mode + (m?.opts.training ? ' training' : '') : '';
      const label = (id:string,text:string,icon=id) => {
        const el = this.btns.get(id)!;
        el.innerHTML = buttonContent(icon,text);
        el.setAttribute('aria-label',text);
      };
      label('use','EXIT','exit');
      if(mode==='downed')label('jump','HOLD TO GIVE UP','');
      else if(mode==='air')label('jump','UP','up');
      else if(mode==='vehicle')label('jump','BRAKE','brake');
      else label('jump','JUMP');
      label('crouch',p?.vehicle ? 'CAMERA' : 'CROUCH',p?.vehicle ? 'view':'crouch');
      this.btns.get('crouch')!.removeAttribute('aria-pressed');
    }
    if (mode === 'foot') {
      const view = this.btns.get('view')!;
      const target = pc?.thirdPerson ? 'View · Switch to first person' : 'View · Switch to third person';
      if (view.getAttribute('aria-label') !== target) view.setAttribute('aria-label',target);
      const prone = this.btns.get('prone')!;
      if (prone.ariaPressed !== String(p!.prone)) prone.ariaPressed = String(p!.prone);
      this.root.classList.toggle('braced', p!.wallBrace > .5);
    }
    const reload=this.btns.get('reload')!, zoom=mode==='foot' && p?.slot.def.kind==='optic';
    const melee=mode==='foot' && p && arsenalItem(p.slot.def.id)?.family==='melee';
    const b = pc?.build, building = mode === 'foot' && !!b?.open;
    const holstered = mode==='foot' && !building && p?.holstered;
    this.root.classList.toggle('building', building);
    this.root.classList.toggle('placing', building && !!b?.kind);
    this.root.classList.toggle('camp-plan', building && b?.kind === 'camp');
    this.btns.get('aim')!.style.display = reload.style.display = holstered || (melee && !building) ? 'none' : '';
    const actionLabel = (id: string, label: string) => {
      const el = this.btns.get(id)!;
      if (el.getAttribute('aria-label') !== label) {
        el.setAttribute('aria-label', label);
        el.innerHTML = buttonContent(building || (id === 'fire' && holstered) || (id === 'reload' && zoom) ? '' : id, label);
      }
    };
    actionLabel('m-holster', holstered ? 'DRAW' : 'HOLSTER');
    actionLabel('fire', building ? 'PLACE' : holstered ? 'DRAW' : 'FIRE');
    actionLabel('aim', building ? b.kind ? 'BACK' : 'CLOSE' : 'AIM');
    actionLabel('reload', building ? 'ROTATE' : zoom ? 'ZOOM' : 'RELOAD');
    const next=mode==='foot' && !building && !melee && !holstered ? pc?.touchZoom : 0;
    this.root.classList.toggle('can-zoom',!!next);
    if(next) {
      const button=this.btns.get('zoom')!;
      const target='Zoom to '+next+'×';
      if (button.getAttribute('aria-label')!==target) {
        button.setAttribute('aria-label',target);
        const wide=next<pc!.touchMagnification;
        button.innerHTML=buttonContent(wide?'wide':'zoom',wide?'WIDE':next+'×');
      }
    }
    const aiming=!!pc?.aimOn && !building;
    const aim=this.btns.get('aim')!;
    if(aim.ariaPressed!==String(aiming))aim.ariaPressed=String(aiming);
    const auto=this.btns.get('m-auto')!, enabled=g.settings.data.touchAutoAbilities;
    const hideAuto=mode!=='foot' || !!m?.zombies?.crown;
    if(auto.hidden!==hideAuto)auto.hidden=hideAuto;
    if(auto.ariaPressed!==String(enabled)) {
      auto.ariaPressed=String(enabled);
      actionLabel('m-auto','AUTO ABILITIES · '+(enabled?'ON':'OFF'));
    }
    if (mode === 'foot' && !building) {
      // Keep the same thumb targets through a stance change. A held lean must
      // still be releasable if Aim is toggled with the other thumb.
      const crouch=this.btns.get('crouch')!;
      if(crouch.ariaPressed!==String(p!.crouch))crouch.ariaPressed=String(p!.crouch);
      const showStances=!!(g.settings.data.touchPinStances || m?.opts.training || aiming || p!.crouch);
      const leaning=inp.down('KeyZ') || inp.down('KeyX');
      this.root.classList.toggle('show-lean',!p!.prone && (showStances || leaning));
      this.root.classList.toggle('show-prone',showStances || p!.prone || !!pc?.canDive);
      actionLabel('crouch', pc?.canSlide ? 'SLIDE' : 'CROUCH');
      actionLabel('prone', pc?.canDive ? 'DIVE' : 'PRONE');
      actionLabel('dodge', p?.gait?.onWall ? 'KICK' : pc?.canRoll ? 'ROLL' : 'DODGE');
    }
    const rig=p?.vehicle;
    const park=this.btns.get('m-park')!;
    const command=p?.seat===0?(rig?.parked?'START ENGINE':'PARK'):'REQUEST STOP';
    if(park.textContent!==command){park.textContent=command;park.setAttribute('aria-label',command);}
    const canPark=!!rig&&!rig.mech&&(p?.seat===0||!!rig.driver?.ai&&rig.spec.move==='ground'&&!rig.railLength&&!rig.afloat);
    park.style.display=canPark?'':'none';
    const cargo=rig?.type==='truck' && !rig.convoy && p?.seat===0;
    this.root.classList.toggle('delivery',cargo);
    const build=this.btns.get('m-build'), label=cargo?'UNLOAD':'BUILD';
    if (build && build.textContent!==label) { build.textContent=label; build.setAttribute('aria-label',label); }
    const tow=rig?.variant==='recovery';
    const request=rig && rig.spec.move==='ground' && !rig.railLength && (rig.mob<0.6 || rig.hp<rig.spec.hp*0.6) &&
      m?.vehicles.some(t=>t.alive && t.team===rig.team && t.variant==='recovery');
    this.root.classList.toggle('recovery',!!(tow || request) && p?.seat===0);
    const action=this.btns.get('m-tow'), title=tow?(rig?.tow?'RELEASE':'TOW'):(rig?.requested?'CANCEL REQUEST':'CALL RECOVERY');
    if (action && action.textContent!==title) { action.textContent=title; action.setAttribute('aria-label',title); }
    this.root.classList.toggle('transport', !!rig && rig.operator !== p && !rig.mountAt(p!.seat));
    this.root.classList.toggle('passenger', !!rig && rig.driver !== p);
    this.root.classList.toggle('mech',!!rig?.mech);
    this.root.classList.toggle('arena',!!m?.mechs?.arena);
    actionLabel('seat', rig?.mech?mechAction[rig.mech.frame]:rig && p && g.drill?.drill.id !== 'riders' ? seatAction(rig, p.seat) : 'SEAT');
    // buttons for the drawer actions the current prompt mentions
    const pr = mode === 'foot' || mode === 'downed' ? pc?.prompt ?? '' : '';
    // a button stays while a finger holds it (the prompt changes once the action starts: "Dressing the wound")
    const call = mode==='foot' && m?.mechs?.ready && !building ? '@':'';
    const prompt = pr + '|' + this.heldContext + '|' + mode+call;
    if (this.lastPrompt === prompt) return;
    this.lastPrompt = prompt;
    const useButton = this.ctx.querySelector('[data-tb="ctx-E"]');
    const useLabel=pr.includes('[E] Gather')?'GATHER':pr.includes('[E] Call final')?'EVAC':
      pr.includes('[E] Board up')||pr.includes('[E] Reinforce')?'BOARD':pr.includes('[E] Repair')?'REPAIR':pr.includes('[E] Place propane')?'PLACE':
      pr.includes('Paw tag')?'TAG':pr.includes('[E] Load')?'LOAD':pr.includes('[E] Carry')?'CARRY':
      pr.includes('[E] Open gate')?'OPEN':pr.includes('[E] Close gate')?'CLOSE':pr.includes('[E] Breach')?'BREACH':'USE';
    if (useButton && useButton.textContent!==useLabel) useButton.textContent=useLabel;
    const aidButton=this.ctx.querySelector('[data-tb="ctx-F"]');
    const aidLabel=pr.includes('first aid')?'AID':pr.includes('[F] Revive')?'REVIVE':CTX.F[1];
    if (aidButton && aidButton.textContent!==aidLabel) aidButton.textContent=aidLabel;
    const dragButton = this.ctx.querySelector('[data-tb="ctx-J"]');
    if (dragButton) dragButton.textContent = p?.dragging ? 'RELEASE' : 'DRAG';
    const keys = [...new Set([...call,...this.heldContext, ...[...pr.matchAll(/\[([A-Z0])\]/g)]
      .map(x=>x[1]).filter(k=>CTX[k] && (k !== 'E' || mode === 'foot'))])].sort().join('');
    if (!this.heldContext && keys !== this.ctxKeys) {
      this.ctxKeys = keys;
      this.ctx.innerHTML = [...keys].map((k) => `<div class="t-btn ctx" data-tb="ctx-${k}">${k === 'J' && p?.dragging ? 'RELEASE' : k==='E' ? useLabel : k==='F' ? aidLabel : CTX[k][1]}</div>`).join('');
    }
  }
}
