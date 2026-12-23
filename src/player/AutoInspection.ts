import type { Input } from '../core/Input';
import type { Soldier } from '../sim/Soldier';
import type { PlayerController } from './PlayerController';

/** Cosmetic only. Follow simulation time so that pausing can't queue a gesture. */
export class AutoInspection {
  private owner?: Soldier;
  private spawn = -1;
  private inventory: string[] = [];
  private held = '';
  private quiet = 0;
  private pickupAt = -Infinity;
  private equipAt = -Infinity;
  private playing?: 'pickup' | 'idle' | 'equip';
  private started = -Infinity;

  update(pc: PlayerController, input: Input, dt: number) {
    const m = pc.m, s = m.player, now = m.time;
    const fresh = this.owner !== s || this.spawn !== s.spawnCount;
    const id = s.slot.def.id;
    // A field cache, shop or loot change can replace an existing slot.
    // A draw from the current loadout or a same-item refill isn't a pickup.
    const acquired = !fresh && this.inventory[s.cur] !== id && !this.inventory.includes(id);
    this.inventory.length = s.slots.length;
    for (let i = 0; i < s.slots.length; i++) this.inventory[i] = s.slots[i].def.id;
    this.owner = s;
    this.spawn = s.spawnCount;
    const held = s.holstered ? '' : id;
    const changed = fresh || this.held !== held;
    this.held = held;
    // A later selection replaces the pending flourish. Direct inventory
    // edits and respawns have no draw and must not start one.
    if (changed) this.equipAt = !fresh && !acquired && held && pc.switchT > 0 ? now : -Infinity;
    if (acquired) this.pickupAt = now;
    else if (changed || now - this.pickupAt > 3) this.pickupAt = -Infinity;

    const manual = input.hit('KeyI');
    const blocked = m.over || s.state !== 'alive' || s.vehicle || s.holstered ||
      s.slot.def.kind !== 'gun' || m.colossus?.assault?.turrets.seated ||
      s.reloadT > 0 || s.burstLeft > 0 || s.knockdownT > 0 || s.dragging || s.climbing ||
      s.swimming || s.celebration || s.gestureUntil > now || s.suppress > .1 ||
      now - Math.max(s.lastShotT, s.lastHurtT, s.throwAt) < 1.5 ||
      pc.using || pc.treatProg > 0 || pc.build.open || pc.aimOn || pc.ads > .05 ||
      input.buttons[0] || input.buttons[2] || input.btnPressed[0] || input.btnPressed[2];
    const busy = blocked || !input.active || m.shopping || pc.lookFrozen || pc.freeLook ||
      s.sprinting || !pc.onGround || pc.vaultT > 0 || pc.switchT > 0 || s.cooldown > 0;
    const moving = input.keys?.size || input.pressed?.size || input.mouseDX || input.mouseDY ||
      input.wheel || input.moveX || input.moveY || s.speed > .1;

    if (manual || blocked) this.pickupAt = -Infinity;
    if (manual || blocked || !input.active || m.shopping || now-this.equipAt>1.5) this.equipAt=-Infinity;
    if (manual || now - this.started >= 2.8) this.playing = undefined;
    if (this.playing && (changed || busy || (this.playing === 'idle' && moving))) {
      if (s.inspectAt === this.started) s.inspectAt = -99;
      m.ev.emit('cancelAutoInspect');
      this.playing = undefined;
    }
    if (changed || moving || busy || manual) this.quiet = 0;
    if (busy || manual || this.playing) return;
    if (!moving) this.quiet += dt;
    const pickup = this.pickupAt !== -Infinity && now - this.pickupAt >= .45;
    const equip = now >= this.equipAt + .4 && this.equipAt !== -Infinity;
    if (!pickup && !equip && this.quiet < 12) return;
    this.equipAt = -Infinity;
    this.pickupAt = -Infinity;
    this.quiet = 0;
    this.started = now;
    this.playing = pickup ? 'pickup' : equip ? 'equip' : 'idle';
    m.ev.emit('inspect', { automatic: this.playing });
  }
}
