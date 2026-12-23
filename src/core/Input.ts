import { buildLookup } from './Bindings';

/** Xbox-layout controller buttons → the action each one presses. */
const PAD: Record<number, string> = { 0: 'Space', 1: 'KeyC', 2: 'KeyR', 3: 'KeyE', 4: 'KeyG', 5: 'KeyF', 8: 'KeyM', 10: 'ShiftLeft', 11: 'KeyH', 12: 'KeyQ', 13: 'KeyB', 14: 'Digit1', 15: 'Digit2' };
const VEHICLE_PAD: Record<number, string> = { 4: 'ControlLeft', 5: 'KeyX', 14: 'Digit0', 15: 'KeyL' };

/** Keyboard / mouse state with per-frame edge detection and pointer lock handling. */
export class Input {
  keys = new Set<string>();
  pressed = new Set<string>();
  released = new Set<string>();
  mouseDX = 0;
  mouseDY = 0;
  buttons = [false, false, false];
  btnPressed = [false, false, false];
  locked = false;
  /** Debug: behave as if pointer-locked (used for automated testing). */
  fakeLock = false;
  onLockChange: (locked: boolean) => void = () => {};
  /** Embedded browsers can deny pointer lock. Keep normal input working inside the window. */
  windowed = false;
  private requestId = 0;
  private wantsMouse = false;
  private pending = false;
  private promiseLock = false;
  private lockTimer?: number;
  onLockError: () => void = () => {};
  /** lock requests refused so far (shown in the debug overlay) */
  lockErrors = 0;
  onKey: (code: string) => void = () => {};
  /** physical key → action (custom bindings) */
  private look = buildLookup({});
  /** when set, the next key press is handed to this instead of the game (key rebinding) */
  capture: ((code: string) => void) | null = null;
  padSens = 1;
  /** mouse wheel notches this frame (+ down, − up) */
  wheel = 0;
  padActive = false;
  /** phone / tablet: on-screen controls stand in for the keyboard and mouse, and "capturing" needs no pointer lock */
  touchMode = false;
  /** Camp movement and gamepad look work before mouse capture. */
  exploring = false;
  /** the battle has the controls (the touch equivalent of a pointer lock) */
  touchLock = false;
  /** analogue movement from the on-screen stick: x right, y forward, each −1..1 */
  moveX = 0;
  moveY = 0;
  private padHeld = new Set<string>();
  private padBtn = [false, false];
  private stickFlicked = false;
  private padView = false;
  private padDive = false;
  private padLean = [false, false];
  /** A solo tap opens the map. View + A/B activates a power instead. */
  private viewButton: 'up'|'map'|'pending'|'used' = 'up';
  private tap?: { x: number; y: number; pad: boolean; at: number };
  /** Keep the direction even when the player lets go before the next frame. */
  dodgeDir?: { x: number; y: number };

  queueDodge(x: number, y: number) {
    this.pressed.add('Backslash');
    this.dodgeDir = x || y ? { x, y } : undefined;
    this.tap = undefined;
  }

  private movementTap(x: number, y: number, pad: boolean, now = performance.now()) {
    if (!this.active && !this.exploring) { this.tap = undefined; return; }
    const t = this.tap;
    if (t && t.pad === pad && t.x === x && t.y === y && now >= t.at && now - t.at <= 230) {
      this.queueDodge(x, y);
    } else this.tap = { x, y, pad, at: now };
  }

  private resetDodge() {
    this.tap = this.dodgeDir = undefined;
    this.pressed.delete('Backslash');
  }

  setBinds(b: Record<string, string>) { this.look = buildLookup(b); this.keys.clear(); this.resetDodge(); }

  constructor(private el: HTMLElement) {
    window.addEventListener('keydown', (e) => {
      const target=e.target as HTMLElement|null;
      const photoControl=target?.closest?.('#photoMode,#cinema');
      const cameraKey=photoControl && /^(Key[WASDQEH]|ShiftLeft|Escape)$/.test(e.code);
      if (!cameraKey && (target?.isContentEditable || target?.matches?.('input,textarea,select'))) return;
      // Keep native traversal, activation and slider keys in menus, including replay.
      if(!this.active && !this.capture && (!this.exploring || target?.closest?.('button,input,select') || e.code==='Tab') && (e.code==='Tab'||e.code==='Space'||e.code.startsWith('Arrow')))return;
      if (e.code === 'Tab' || e.code === 'F3' || e.code === 'Space' || e.code.startsWith('Arrow') || ((e.ctrlKey || e.altKey || e.code === 'AltLeft') && this.active)) e.preventDefault();
      
      if (e.code === 'Quote' && this.active) e.preventDefault(); // Firefox quick find
      if (e.code === 'F1') e.preventDefault();
      if(cameraKey)e.preventDefault();
      if (e.repeat) return;
      if (this.capture) { const c = this.capture; this.capture = null; e.preventDefault(); c(e.code); return; }
      const code = this.look(e.code);
      if (!code) return;
      // Input timestamps survive a busy render frame delaying event dispatch.
      this.padActive = false;
      this.press(code, e.timeStamp);
    });
    window.addEventListener('keyup', (e) => {
      const code = this.look(e.code);
      this.keys.delete(code);
      this.released.add(code);
    });
    window.addEventListener('blur', () => { this.resetDodge(); this.keys.clear(); this.buttons.fill(false); if (this.windowed) this.unlock(); });
    document.addEventListener('mousemove', (e) => {
      if (this.active) { this.mouseDX += e.movementX; this.mouseDY += e.movementY; }
    });
    document.addEventListener('mousedown', (e) => {
      if (!this.active || e.button > 2 || (e.target as Element|null)?.closest?.('button,input,select,textarea,dialog,[contenteditable=true]')) return;
      this.padActive = false;
      this.buttons[e.button] = true;
      this.btnPressed[e.button] = true;
    });
    document.addEventListener('mouseup', (e) => { if (e.button <= 2) this.buttons[e.button] = false; });
    document.addEventListener('contextmenu', (e) => e.preventDefault());
    document.addEventListener('wheel', (e) => { if (this.active && e.deltaY) this.wheel += Math.sign(e.deltaY); }, { passive: true });
    // the middle button is a key like any other (spotting), and must not start the browser's auto-scroll
    document.addEventListener('mousedown', (e) => { if (this.active && e.button === 1) { e.preventDefault(); this.pressed.add('KeyY'); } });
    document.addEventListener('pointerlockchange', () => {
      const captured = document.pointerLockElement === this.el;
      if (captured) {
        if (!this.wantsMouse) { document.exitPointerLock(); return; }
        this.finishRequest();
        this.windowed = false;
        this.locked = true;
        this.onLockChange(true);
      } else if (this.locked) {
        // Only losing an actual capture (usually Escape) should pause play.
        this.locked = this.wantsMouse = false;
        this.resetDodge();
        this.buttons.fill(false);
        this.onLockChange(false);
      }
    });
    document.addEventListener('pointerlockerror', () => {
      // Modern browsers also reject the promise. Handle each request just once.
      if (!this.promiseLock) this.fallback(this.requestId);
    });
  }

  private idle = false;
  /** Keep gravity and movement ticking in live command view without turning
   * map clicks into field actions, including in the windowed test harness. */
  withoutControls(run: () => void) {
    this.resetDodge();
    this.idle = true;
    try { run(); } finally { this.idle = false; }
  }
  get capturingMouse() { return this.locked || this.windowed || this.pending; }
  get active() { return !this.idle && (this.locked || this.windowed || this.fakeLock || this.touchLock); }

  private finishRequest() {
    this.pending = false;
    window.clearTimeout(this.lockTimer);
  }

  private fallback(id: number) {
    if (id !== this.requestId || !this.pending || !this.wantsMouse || this.locked) return;
    this.finishRequest();
    this.lockErrors++;
    this.windowed = true;
    this.onLockError();
  }

  lock() {
    if (this.fakeLock || this.locked || this.pending) return;
    if (this.touchMode) { if (!this.touchLock) { this.touchLock = true; this.onLockChange(true); } return; }
    this.wantsMouse = this.pending = true;
    const id = ++this.requestId;
    // Some webviews silently ignore the request without firing either event.
    this.lockTimer = window.setTimeout(() => this.fallback(id), 1000);
    const request = (raw: boolean) => {
      this.promiseLock = false;
      try {
        const result = raw ? this.el.requestPointerLock({ unadjustedMovement: true }) : this.el.requestPointerLock();
        this.promiseLock = !!result;
        result?.catch((error) => {
          if (id !== this.requestId || !this.pending) return;
          if (raw && error?.name === 'NotSupportedError') request(false);
          else this.fallback(id);
        });
      } catch {
        if (raw) request(false);
        else this.fallback(id);
      }
    };
    request(true);
  }
  unlock() {
    this.resetDodge();
    this.wantsMouse = false;
    this.finishRequest();
    if (this.windowed) {
      this.windowed = false;
      this.buttons.fill(false);
      this.onLockChange(false);
    }
    if (this.touchLock) { this.touchLock = false; this.buttons.fill(false); this.moveX = this.moveY = 0; this.onLockChange(false); }
    if (document.pointerLockElement) document.exitPointerLock();
  }
  /** Physical and on-screen buttons share the same action edges. */
  press(code: string, at?: number) {
    if (this.keys.has(code)) return;
    this.keys.add(code);
    if (code === 'Backslash') this.queueDodge(
      Number(this.down('KeyD')) - Number(this.down('KeyA')) + this.moveX,
      Number(this.down('KeyW')) - Number(this.down('KeyS')) + this.moveY);
    else this.pressed.add(code);
    if (code === 'KeyA' || code === 'KeyD') this.movementTap(code === 'KeyD' ? 1 : -1, 0, false, at);
    if (code === 'KeyW' || code === 'KeyS') this.movementTap(0, code === 'KeyW' ? 1 : -1, false, at);
    this.onKey(code);
  }
  release(code: string) { if (!this.keys.delete(code)) return; this.released.add(code); }
  /** a finger dragged across the look area, in screen pixels */
  addLook(dx: number, dy: number) { if (this.active) { this.mouseDX += dx; this.mouseDY += dy; } }
  /** an on-screen mouse button (0 fire, 2 aim) */
  setButton(i: number, down: boolean) { if (down && !this.buttons[i]) this.btnPressed[i] = true; this.buttons[i] = down; }

  /** Read the first connected controller: sticks move and look, buttons press the same actions as the keyboard. */
  pollPad(dt: number, inVehicle = false, canCallMech = false, canDive = false) {
    // Allow continuous turns even with the mouse at the edge of the window.
    if (this.windowed) {
      this.mouseDX += (Number(this.down('ArrowRight')) - Number(this.down('ArrowLeft'))) * 1050 * dt;
      this.mouseDY += (Number(this.down('ArrowDown')) - Number(this.down('ArrowUp'))) * 700 * dt;
    }
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let gp: Gamepad | null = null;
    for (const q of pads) if (q && q.connected && q.mapping === 'standard') { gp = q; break; }
    const held = new Set<string>();
    let fire = false, aim = false;
    if (gp) {
      const dz = (v: number) => (Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82);
      const lx = dz(gp.axes[0] ?? 0), ly = dz(gp.axes[1] ?? 0), rx = dz(gp.axes[2] ?? 0), ry = dz(gp.axes[3] ?? 0);
      if (ly < -0.35) held.add('KeyW'); if (ly > 0.35) held.add('KeyS');
      if (lx < -0.35) held.add('KeyA'); if (lx > 0.35) held.add('KeyD');
      // Require a return to centre between deliberate flicks. Normal steering
      // and stick noise near the walk threshold must never trigger a dodge.
      const tilt = lx * lx + ly * ly;
      if (tilt < .2 * .2) this.stickFlicked = false;
      if (!this.stickFlicked && tilt > .68 * .68) {
        this.stickFlicked = true;
        this.movementTap(Math.abs(lx) > .35 ? Math.sign(lx) : 0, Math.abs(ly) > .35 ? -Math.sign(ly) : 0, true);
      }
      if (this.active || this.exploring) { this.mouseDX += rx * Math.abs(rx) * 1500 * this.padSens * dt; this.mouseDY += ry * Math.abs(ry) * 1100 * this.padSens * dt; }
      fire = (gp.buttons[7]?.value ?? 0) > 0.3; aim = (gp.buttons[6]?.value ?? 0) > 0.3;
      // Choose the D-pad action on press, so releasing aim first cannot
      // switch equipment. Do not repurpose the camp or crew shortcuts.
      for (let side = 0; side < 2; side++) {
        const button = 14 + side;
        if (!gp.buttons[button]?.pressed) this.padLean[side] = false;
        else if (!this.padHeld.has(PAD[button]) && !this.padHeld.has(VEHICLE_PAD[button]) &&
          !inVehicle && !this.exploring && this.active && aim) this.padLean[side] = true;
      }
      const view=gp.buttons[8]?.pressed;
      if (!view) {
        if (this.viewButton==='pending' && this.active && !inVehicle) held.add('KeyM');
        this.viewButton='up';
      } else if (this.viewButton==='up') {
        this.viewButton=!inVehicle && this.active && !this.exploring ? 'pending':'map';
      }
      const shortcuts=view && this.viewButton!=='map';
      if (shortcuts && gp.buttons[13]?.pressed) {
        this.viewButton='used';
        held.add('Backspace');
      }
      // R3 already switches perspective while L3 is down. At sprint speed
      // route a fresh LB through Prone. Keep its original action until
      // release, even across a slide, a seat change or letting go of L3.
      if (!gp.buttons[4]?.pressed) this.padDive = false;
      else if (canDive && this.active && !this.exploring && !inVehicle &&
          gp.buttons[10]?.pressed && !gp.buttons[11]?.pressed &&
          !this.padHeld.has('KeyG') && !this.padHeld.has('ControlLeft')) this.padDive = true;
      gp.buttons.forEach((b, i) => {
        if (!b.pressed || !PAD[i]) return;
        if (i === 4 && this.padDive) return;
        if (shortcuts && (i===8 || i===13)) return;
        // Latch until release so letting go of View first won't jump, crouch or reload.
        if (i===0 || i===1 || i===2 || i===5) {
          const key=i===0?'Minus':i===1?'Equal':i===2?'Quote':'F8';
          if (this.padHeld.has(key) || shortcuts && !this.padHeld.has(PAD[i])) {
            this.viewButton=view?'used':'up';
            held.add(key);
            return;
          }
        }
        // Choose the signature on the rising edge. Releasing LT first must
        // never open Orders, or change an in-progress order into a signature.
        if (i===12 && (this.padHeld.has('F2') ||
            shortcuts && !aim && !this.padHeld.has('KeyQ') && !this.padHeld.has('Slash'))) {
          if(view)this.viewButton='used';
          held.add('F2');
          return;
        }
        if (i === 12 && (this.padHeld.has('Slash') ||
            aim && this.active && !inVehicle && !this.exploring && !this.padHeld.has('KeyQ'))) {
          held.add('Slash');
          return;
        }
        if (this.padLean[i-14]) {
          if (!inVehicle && !this.exploring) held.add(i===14?'KeyZ':'KeyX');
          return;
        }
        // Retain the action until release. Holding descend while exiting must
        // never turn into a fresh grenade press.
        const vehicleKey = VEHICLE_PAD[i];
        const useVehicleKey = vehicleKey && (this.padHeld.has(vehicleKey) || (inVehicle && !this.padHeld.has(PAD[i])));
        held.add(useVehicleKey ? vehicleKey : PAD[i]);
      });
      // Keep Y latched to Call until released, including the first frame
      // in the cockpit, where Y would otherwise eject the pilot immediately.
      if(held.has('KeyE') && (this.padHeld.has('Enter') || canCallMech && aim && !this.padHeld.has('KeyE'))){
        held.delete('KeyE');held.add('Enter');
      }
      if (gp.buttons[9]?.pressed && !this.padHeld.has('Escape')) this.onKey('Escape');
      if (gp.buttons[9]?.pressed) held.add('Escape');
      if (view || held.size || fire || aim || rx || ry) this.padActive = true;
    } else {
      this.padDive = false;
      this.padLean.fill(false);
      this.viewButton='up';
    }
    // Click the right stick while holding the left one to change view.
    // Latch until release so lifting the left stick first won't toggle prone.
    if (!held.has('KeyH')) this.padView = false;
    else if (held.has('ShiftLeft') && !this.padHeld.has('KeyH')) this.padView = true;
    if (this.padView) { held.delete('KeyH'); held.add('KeyV'); }
    if (this.padDive) held.add('KeyH');
    if (held.has('KeyM') && held.has('KeyB')) {
      held.delete('KeyM'); held.delete('KeyB'); held.add('Backspace');
    }
    for (const c of held) if (!this.padHeld.has(c)) { this.keys.add(c); if (c !== 'Escape') { this.pressed.add(c); this.onKey(c); } }
    for (const c of this.padHeld) if (!held.has(c)) { this.keys.delete(c); this.released.add(c); }
    this.padHeld = held;
    if (this.active || this.exploring) {
      if (fire !== this.padBtn[0]) { this.buttons[0] = fire; if (fire) this.btnPressed[0] = true; }
      if (aim !== this.padBtn[1]) { this.buttons[2] = aim; if (aim) this.btnPressed[2] = true; }
    }
    this.padBtn[0] = fire; this.padBtn[1] = aim;
  }

  down(code: string) { return this.keys.has(code); }
  hit(code: string) { return this.pressed.has(code); }

  endFrame() {
    if (!this.active && !this.exploring) this.tap = undefined;
    this.dodgeDir = undefined;
    this.pressed.clear();
    this.released.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
    this.btnPressed.fill(false);
    this.wheel = 0;
  }
}
