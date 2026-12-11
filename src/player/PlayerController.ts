import * as THREE from 'three/webgpu';
import { clamp, damp, lerp, dampAngle, angleDiff } from '../core/math';
import { Input } from '../core/Input';
import { Settings } from '../core/Settings';
import { MAP_HALF, HQ, MAP, roadDist } from '../world/Layout';
import type { Ladder } from '../world/Dynamic';
import type { RayHit } from '../world/Colliders';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import type { Vehicle } from '../sim/Vehicle';

const _p = { x: 0, z: 0 };
const _lh: RayHit = { t: 0, nx: 0, ny: 0, nz: 0, mat: 0 };
export type Surface = 'grass' | 'sand' | 'snow' | 'gravel' | 'concrete' | 'wood' | 'water';
const BASE_SENS = 0.0021;

/** Translates input into the player's soldier state and drives the camera. */
export class PlayerController {
  yaw = 0;
  pitch = 0;
  velX = 0; velZ = 0; velY = 0;
  onGround = true;
  ads = 0;
  recoilP = 0; recoilY = 0;
  bloom = 0;
  shake = 0;
  bob = 0;
  eyeH = 1.62;
  landDip = 0;
  swayX = 0; swayY = 0;
  switchT = 0;
  spread = 0.02;
  prompt = '';
  reviveTarget: Soldier | null = null;
  giveUp = 0;
  using = false;
  lookFrozen = false;
  crouchToggle = false;
  proneToggle = false;
  sprintOn = false;
  aimOn = false;
  lean = 0;
  vaultT = 0;
  /** vehicle camera: seat view instead of the chase camera */
  cockpit = false;
  private camLag = new THREE.Vector3(0, -999, 0);
  ladder: Ladder | null = null;
  private stepDist = 0;
  private prevVYaw = 0;
  private ammoRegen = 0;
  private fwd = new THREE.Vector3();

  constructor(public m: Match, private input: Input, private settings: Settings, public camera: THREE.PerspectiveCamera) {
    camera.rotation.order = 'YXZ';
    m.ev.on('spawn', (s: Soldier) => {
      if (!s.isPlayer) return;
      this.yaw = s.yaw; this.pitch = 0;
      this.velX = this.velZ = this.velY = 0;
      this.onGround = true; this.ads = 0; this.recoilP = this.recoilY = 0; this.giveUp = 0; this.crouchToggle = false; this.proneToggle = false; this.lean = 0; this.vaultT = 0; this.ladder = null;
      this.switchT = 0.3;
    });
    m.ev.on('enterVehicle', (e: { s: Soldier; v: Vehicle }) => { if (e.s.isPlayer) this.prevVYaw = e.v.yaw; });
    m.ev.on('exitVehicle', (e: { s: Soldier }) => { if (e.s.isPlayer) { this.velX = this.velZ = this.velY = 0; this.pitch = clamp(this.pitch, -1.2, 1.2); } });
    m.ev.on('explosion', (e: { x: number; y: number; z: number; r: number }) => {
      const d = Math.hypot(e.x - camera.position.x, e.y - camera.position.y, e.z - camera.position.z);
      this.shake = Math.max(this.shake, clamp(1.4 - d / (e.r * 3.2), 0, 1));
    });
    m.ev.on('hurt', (e: { target: Soldier; amount: number }) => { if (e.target.isPlayer) this.shake = Math.max(this.shake, clamp(e.amount / 60, 0.15, 0.6)); });
  }

  update(dt: number) {
    const s = this.m.player, inp = this.input;
    const zoom = s.state === 'alive' && !s.vehicle ? lerp(1, s.slot.def.zoom, this.ads) : 1;
    if (!this.lookFrozen && inp.active && s.state !== 'dead') {
      const k = BASE_SENS * this.settings.data.sens / zoom;
      this.yaw -= inp.mouseDX * k;
      this.pitch -= inp.mouseDY * k * (this.settings.data.invertY ? -1 : 1);
      this.pitch = clamp(this.pitch, -1.5, 1.5);
      this.swayX = damp(this.swayX, clamp(inp.mouseDX * 0.0012, -0.06, 0.06), 12, dt);
      this.swayY = damp(this.swayY, clamp(inp.mouseDY * 0.0012, -0.06, 0.06), 12, dt);
    } else { this.swayX = damp(this.swayX, 0, 12, dt); this.swayY = damp(this.swayY, 0, 12, dt); }
    this.prompt = '';
    this.reviveTarget = null;
    this.using = false;
    if (s.state === 'alive') {
      this.giveUp = 0;
      if (s.vehicle) this.updateVehicle(s, s.vehicle, dt);
      else this.updateFoot(s, dt);
    } else if (s.state === 'down') {
      this.ads = 0;
      if (inp.active && inp.down('Space')) { this.giveUp += dt / 1.1; if (this.giveUp >= 1) this.m.kill(s); }
      else this.giveUp = Math.max(0, this.giveUp - dt * 2);
    }
    this.recoilP = damp(this.recoilP, 0, 8, dt);
    this.recoilY = damp(this.recoilY, 0, 8, dt);
    this.bloom = damp(this.bloom, 0, 7, dt);
    this.shake = Math.max(0, this.shake - dt * 2.2);
    this.landDip = damp(this.landDip, 0, 9, dt);
    this.updateCamera(s, dt);
  }

  private updateFoot(s: Soldier, dt: number) {
    const m = this.m, inp = this.input, on = inp.active && !this.lookFrozen;
    const def = s.slot.def;
    const st0 = this.settings.data;
    let f = 0, r = 0;
    if (inp.active) {
      if (inp.down('KeyW')) f += 1; if (inp.down('KeyS')) f -= 1;
      if (inp.down('KeyD')) r += 1; if (inp.down('KeyA')) r -= 1;
      if (st0.toggleCrouch) { if (inp.hit('KeyC')) { this.crouchToggle = !this.crouchToggle; this.proneToggle = false; } } else { this.crouchToggle = inp.down('KeyC'); if (this.crouchToggle) this.proneToggle = false; }
      if (inp.hit('KeyH')) { this.proneToggle = !this.proneToggle; this.crouchToggle = false; }
    }
    if (this.climb(s, f, dt)) { this.afterMove(s, 0, dt); return; }
    const l = Math.hypot(f, r);
    if (l > 1) { f /= l; r /= l; }
    const ctrl = inp.active && (inp.down('ControlLeft') || inp.down('ControlRight'));
    const st = this.settings.data;
    if (st.toggleSprint) { if (inp.active && inp.hit('ShiftLeft')) this.sprintOn = !this.sprintOn; if (f <= 0.5) this.sprintOn = false; }
    const wantSprint = inp.active && (st.toggleSprint ? this.sprintOn : inp.down('ShiftLeft')) && f > 0.5 && this.onGround;
    if (wantSprint) { this.crouchToggle = false; this.proneToggle = false; }
    s.prone = this.proneToggle && this.onGround;
    s.crouch = (ctrl || this.crouchToggle) && !wantSprint && !s.prone;
    if (st.toggleAim) { if (on && inp.btnPressed[2]) this.aimOn = !this.aimOn; if (wantSprint || s.reloadT > 0) this.aimOn = false; }
    const aiming = on && (st.toggleAim ? this.aimOn : inp.buttons[2]) && def.kind === 'gun' && s.reloadT <= 0 && this.switchT <= 0 && !wantSprint;
    s.sprinting = wantSprint && !s.crouch;
    this.ads = damp(this.ads, aiming ? 1 : 0, 16, dt);
    const wet = m.terrain.heightAt(s.pos.x, s.pos.z) < -0.45;
    // lean: hold Z / X, but never through a wall
    let wantLean = on && !s.sprinting && !s.prone ? (inp.down('KeyX') ? 1 : 0) - (inp.down('KeyZ') ? 1 : 0) : 0;
    if (wantLean) {
      const lx = Math.cos(this.yaw) * wantLean, lz = -Math.sin(this.yaw) * wantLean;
      if (m.col.raycast(s.pos.x, s.pos.y + this.eyeH, s.pos.z, lx, 0, lz, 0.85, _lh)) wantLean *= clamp((_lh.t - 0.3) / 0.55, 0, 1);
    }
    this.lean = damp(this.lean, wantLean, 11, dt);
    s.lean = this.lean;
    const speed = (s.prone ? 1.25 : s.sprinting ? 7.7 : s.crouch ? 2.6 : this.ads > 0.5 ? 3.3 : 5.1) * s.classSpeed * (wet ? 0.6 : 1);
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw), rx = Math.cos(this.yaw), rz = -Math.sin(this.yaw);
    const rate = this.onGround ? 13 : 2.5;
    this.velX = damp(this.velX, (fx * f + rx * r) * speed, rate, dt);
    this.velZ = damp(this.velZ, (fz * f + rz * r) * speed, rate, dt);
    if (inp.active && inp.hit('Space') && this.onGround) {
      if (s.prone) { this.proneToggle = false; }
      else {
        this.velY = 5.5; this.onGround = false; this.crouchToggle = false;
        // a low wall, fence, sandbag or window sill straight ahead: go over it instead of bumping into it
        const h = this.vaultHeight(s, fx, fz);
        if (h > 0) { this.velY = Math.sqrt(34 * (h + 0.22)); this.vaultT = 0.62; m.ev.emit('vault'); }
        m.ev.emit('jump');
      }
    }
    if (this.vaultT > 0) {
      this.vaultT -= dt;
      const along = this.velX * fx + this.velZ * fz;
      if (along < 3.4) { this.velX += fx * (3.4 - along); this.velZ += fz * (3.4 - along); }
      for (const p of m.dyn.panes) if (!p.broken && Math.hypot(p.x - s.pos.x, p.z - s.pos.z) < 0.9 && s.pos.y + 1.2 > p.y) m.breakPane(p);
      if (this.onGround && this.vaultT < 0.4) this.vaultT = 0;
    }
    this.velY -= 17 * dt;
    _p.x = clamp(s.pos.x + this.velX * dt, -MAP_HALF + 1.5, MAP_HALF - 1.5);
    _p.z = clamp(s.pos.z + this.velZ * dt, -MAP_HALF + 1.5, MAP_HALF - 1.5);
    m.col.resolveCircle(_p, 0.4, s.pos.y, this.vaultT > 0 ? 0.8 : s.prone ? 0.6 : s.crouch ? 1.2 : 1.75);
    s.pos.x = _p.x; s.pos.z = _p.z;
    const ground = m.groundAt(s.pos.x, s.pos.z, s.pos.y);
    let y = s.pos.y + this.velY * dt;
    if (y <= ground) {
      if (!this.onGround) { this.landDip = Math.min(0.3, -this.velY * 0.03); if (this.velY < -4) m.ev.emit('land'); }
      y = ground; this.velY = 0; this.onGround = true;
    } else if (this.onGround && y - ground < 0.55 && this.velY <= 0) { y = ground; this.velY = 0; }
    else this.onGround = false;
    s.pos.y = y;
    const hs = Math.hypot(this.velX, this.velZ);
    s.speed = hs;
    if (this.onGround && hs > 0.5) {
      this.bob += hs * dt * 1.55;
      s.walkPhase = this.bob;
      this.stepDist += hs * dt;
      if (this.stepDist > (s.prone ? 1.1 : s.sprinting ? 2.5 : 2.0)) { this.stepDist = 0; m.ev.emit('step', { sprint: s.sprinting, wet, surface: this.surface(s, wet), quiet: s.prone || s.crouch }); }
    }
    this.afterMove(s, hs, dt);
  }

  /** What the soldier is standing on, for footstep sounds. */
  surface(s: Soldier, wet: boolean): Surface {
    const m = this.m;
    if (wet) return 'water';
    if (s.pos.y > m.terrain.heightAt(s.pos.x, s.pos.z) + 0.2 || m.nav.isBlocked(s.pos.x, s.pos.z)) return 'wood';
    if (roadDist(s.pos.x, s.pos.z) < 3.2) return MAP.biome === 'urban' ? 'concrete' : 'gravel';
    return MAP.biome === 'snow' ? 'snow' : MAP.biome === 'desert' || MAP.biome === 'coast' ? 'sand' : MAP.biome === 'urban' ? 'concrete' : 'grass';
  }

  /** Height of a climbable obstacle directly ahead (0 when there is none or it is too tall). */
  private vaultHeight(s: Soldier, fx: number, fz: number): number {
    const m = this.m;
    if (!m.col.raycast(s.pos.x, s.pos.y + 0.4, s.pos.z, fx, 0, fz, 1.15, _lh)) return 0;
    const d = _lh.t + 0.12;
    const top = m.col.groundTop(s.pos.x + fx * d, s.pos.z + fz * d, s.pos.y + 1.1);
    const h = top - s.pos.y;
    if (!(h > 0.45 && h <= 1.5)) return 0;
    // needs clear space above the obstacle to pass through
    if (m.col.raycast(s.pos.x, s.pos.y + h + 0.45, s.pos.z, fx, 0, fz, 1.9, _lh)) return 0;
    return h;
  }

  /** Ladders: walk into one to climb, W/S to move, Space to let go. Returns true while on the ladder. */
  private climb(s: Soldier, f: number, dt: number): boolean {
    const m = this.m, inp = this.input;
    let L = this.ladder;
    if (!L) {
      for (const q of m.dyn.ladders) {
        if (Math.hypot(q.x - s.pos.x, q.z - s.pos.z) > 0.95 || s.pos.y < q.y0 - 0.5 || s.pos.y > q.y1 - 0.6) continue;
        if (f > 0.3 && Math.cos(angleDiff(this.yaw, q.yaw)) > 0.3) { L = this.ladder = q; this.proneToggle = false; this.crouchToggle = false; break; }
      }
      if (!L) { s.climbing = false; return false; }
    }
    s.climbing = true; s.prone = false; s.crouch = false; s.sprinting = false;
    this.velX = this.velZ = this.velY = 0; this.onGround = false;
    s.pos.x = damp(s.pos.x, L.x, 14, dt); s.pos.z = damp(s.pos.z, L.z, 14, dt);
    s.pos.y += f * 2.5 * dt;
    this.stepDist += Math.abs(f) * 2.5 * dt;
    if (this.stepDist > 0.9) { this.stepDist = 0; m.ev.emit('step', { sprint: false, wet: false, surface: 'wood', quiet: false }); }
    const fx = -Math.sin(L.yaw), fz = -Math.cos(L.yaw);
    if (s.pos.y >= L.y1) { s.pos.x = L.x + fx * 1.15; s.pos.z = L.z + fz * 1.15; s.pos.y = L.y1 + 0.03; this.onGround = true; this.ladder = null; s.climbing = false; }
    else if (s.pos.y <= L.y0 && f < 0) { s.pos.y = m.groundAt(s.pos.x, s.pos.z, s.pos.y + 0.3); this.onGround = true; this.ladder = null; s.climbing = false; }
    else if (inp.active && inp.hit('Space')) { this.ladder = null; s.climbing = false; this.velX = -fx * 2.5; this.velZ = -fz * 2.5; this.velY = 2; }
    s.speed = 0;
    return true;
  }

  private afterMove(s: Soldier, hs: number, dt: number) {
    const m = this.m, inp = this.input, on = inp.active && !this.lookFrozen;
    const fx = -Math.sin(this.yaw), fz = -Math.cos(this.yaw);
    s.yaw = this.yaw; s.pitch = this.pitch;

    // --- equipment
    if (this.switchT > 0) this.switchT -= dt;
    if (on) {
      for (let i = 0; i < s.slots.length; i++) {
        if (inp.hit('Digit' + (i + 1)) && s.cur !== i) { s.cur = i; s.reloadT = 0; this.switchT = 0.32; m.ev.emit('switch'); }
      }
    }
    const sl = s.slot, d = sl.def;
    const lmb = on && inp.buttons[0], click = on && inp.btnPressed[0];
    const ready = s.cooldown <= 0 && s.reloadT <= 0 && this.switchT <= 0 && !s.sprinting;
    this.spread = d.kind === 'gun' ? lerp(d.hip, d.ads, this.ads) * (hs > 1 ? 1.5 : 1) * (s.prone ? 0.55 : s.crouch ? 0.75 : 1) * (s.climbing ? 2.5 : 1) * (1 + Math.abs(this.lean) * 0.15) * (this.onGround ? 1 : 2.4) + this.bloom : 0.012;
    if (d.kind === 'gun') {
      if ((d.auto ? lmb : click) && ready) {
        if (sl.ammo > 0) {
          this.camera.getWorldDirection(this.fwd);
          const a = Math.random() * 6.283, rr = Math.sqrt(Math.random()) * this.spread;
          // perturb inside a cone using camera right/up
          const cy = Math.cos(this.yaw), sy = Math.sin(this.yaw);
          const ux = rr * Math.cos(a), uy = rr * Math.sin(a);
          let dx = this.fwd.x + cy * ux, dy = this.fwd.y + uy, dz = this.fwd.z - sy * ux;
          const n = Math.hypot(dx, dy, dz);
          dx /= n; dy /= n; dz /= n;
          const c = this.camera.position;
          m.fireGun(s, c.x, c.y, c.z, dx, dy, dz);
          const k = 1 - 0.4 * this.ads;
          this.recoilP += d.recoil * 0.0115 * k;
          this.pitch = clamp(this.pitch + d.recoil * 0.0035 * k, -1.5, 1.5);
          this.recoilY += (Math.random() - 0.5) * d.recoil * 0.009 * k;
          this.bloom = Math.min(0.03, this.bloom + 0.0035);
          m.ev.emit('playerFire', d);
        } else {
          if (click) m.ev.emit('dry');
          if (sl.reserve > 0 && s.reloadT <= 0) { s.reloadT = d.reload; m.ev.emit('reload', d); }
        }
      }
      if (on && inp.hit('KeyI') && s.reloadT <= 0 && this.switchT <= 0 && !s.sprinting) m.ev.emit('inspect');
      if (on && inp.hit('KeyR') && sl.ammo < d.mag && sl.reserve > 0 && s.reloadT <= 0 && this.switchT <= 0) { s.reloadT = d.reload; m.ev.emit('reload', d); }
    } else if (d.kind === 'medkit') {
      if ((lmb || (on && inp.buttons[2])) && this.switchT <= 0) {
        let tg: Soldier | null = null, best = 0.8;
        if (lmb) for (const o of m.teams[s.team]) {
          if (o === s || o.state !== 'alive' || o.hp >= 100) continue;
          const dx = o.pos.x - s.pos.x, dz = o.pos.z - s.pos.z, dd = Math.hypot(dx, dz);
          if (dd > 4.5) continue;
          const dot = (dx * fx + dz * fz) / (dd + 0.01);
          if (dot > best) { best = dot; tg = o; }
        }
        if (tg) { tg.hp = Math.min(100, tg.hp + 45 * dt); s.score += 6 * dt; this.using = true; this.prompt = 'Healing ' + tg.name; }
        else if (s.hp < 100) { s.hp = Math.min(100, s.hp + 30 * dt); this.using = true; }
      }
    } else if (d.kind === 'repair') {
      if (lmb && this.switchT <= 0) {
        for (const v of m.vehicles) {
          if (!v.alive || v.hp >= v.spec.hp || v.team !== s.team) continue;
          if (Math.hypot(v.pos.x - s.pos.x, v.pos.z - s.pos.z) < v.spec.hz + 2.6) {
            v.hp = Math.min(v.spec.hp, v.hp + 45 * dt); s.score += 4 * dt; this.using = true;
            this.prompt = 'Repairing ' + Math.round(v.hp / v.spec.hp * 100) + '%';
            if (Math.random() < dt * 14) m.ev.emit('repairSpark', { x: s.pos.x + fx * 1.4, y: s.pos.y + 1.1, z: s.pos.z + fz * 1.4 });
            break;
          }
        }
      }
    } else if (d.kind === 'ammo') {
      if (sl.ammo < d.mag) { this.ammoRegen += dt; if (this.ammoRegen > 35) { sl.ammo++; this.ammoRegen = 0; } }
      if (click && this.switchT <= 0 && sl.ammo > 0) { sl.ammo--; m.dropAmmoBox(s, s.pos.x + fx * 1.6, s.pos.z + fz * 1.6); s.score += 10; m.ev.emit('place'); }
    } else if (d.kind === 'sandbag') {
      if (click && this.switchT <= 0 && sl.ammo > 0) {
        const px = s.pos.x + fx * 2.7, pz = s.pos.z + fz * 2.7;
        if (!m.nav.isBlocked(px, pz)) { sl.ammo--; m.placeSandbag(s, px, pz, this.yaw); m.ev.emit('place'); }
      }
    } else if (d.kind === 'grenade') {
      if (click && this.switchT <= 0) this.throwGrenade(s);
    }
    if (on && inp.hit('KeyG')) this.throwGrenade(s);
    if (on && inp.hit('KeyT')) this.throwGrenade(s, true);
    if (on && inp.hit('KeyV')) { const err = m.placeRally(s); if (err) m.notice(err); }
    const fob = m.fobNear(s.team, s.pos.x, s.pos.z, 12);
    const truck = m.supplyTruck(s.team, s.pos.x, s.pos.z, 1, 25);
    if (fob && truck && fob.supplies < 600) this.prompt = `[B] Unload ${Math.round(truck.cargo)} supplies into outpost`;
    else if (!fob && truck && truck.cargo >= 150 && Math.hypot(s.pos.x - truck.pos.x, s.pos.z - truck.pos.z) < 12 && Math.hypot(s.pos.x - HQ[s.team].x, s.pos.z - HQ[s.team].z) > 90) this.prompt = '[B] Build outpost here (150 supplies)';
    if (on && inp.hit('KeyB')) {
      const err = fob ? m.unloadSupplies(s, fob) : m.buildFob(s);
      if (err) m.notice(err); else m.ev.emit('place');
    }

    // --- contextual interactions
    let nearV: Vehicle | null = null, bd = 1e9;
    for (const v of m.vehicles) {
      if (!v.alive || v.freeSeat() < 0 || v.seats.some((o) => o && o.team !== s.team)) continue;
      const dd = Math.hypot(v.pos.x - s.pos.x, v.pos.z - s.pos.z) - v.spec.hz;
      if (dd < 2.3 && dd < bd) { bd = dd; nearV = v; }
    }
    let downMate: Soldier | null = null; bd = 2.7 * 2.7;
    for (const o of m.teams[s.team]) {
      if (o.state !== 'down') continue;
      const dd = o.dist2(s);
      if (dd < bd) { bd = dd; downMate = o; }
    }
    if (downMate) {
      if (s.cls === 'medic') {
        if (!this.prompt) this.prompt = 'Hold [F] Revive ' + downMate.name;
        this.reviveTarget = downMate;
        if (inp.active && inp.down('KeyF')) {
          downMate.reviver = s;
          downMate.reviveProg += dt / 1.5;
          this.using = true;
          if (downMate.reviveProg >= 1) m.revive(downMate, s);
        }
      } else if (!this.prompt) this.prompt = downMate.name + ' is down — only medics can revive';
    } else if (nearV) {
      if (!this.prompt) this.prompt = '[E] Enter ' + nearV.spec.name;
      if (on && inp.hit('KeyE')) { m.enterVehicle(s, nearV); this.ads = 0; }
    } else {
      // doors, and ladders from the top
      const d = m.doorNear(s.pos.x - Math.sin(this.yaw) * 0.9, s.pos.z - Math.cos(this.yaw) * 0.9, 1.5);
      if (d && Math.abs(d.y - s.pos.y) < 1.5) {
        if (!this.prompt) this.prompt = d.open ? '[E] Close door' : '[E] Open door';
        if (on && inp.hit('KeyE')) m.toggleDoor(d, s);
      } else if (!this.ladder) {
        for (const q of m.dyn.ladders) {
          if (Math.abs(s.pos.y - q.y1) > 0.6 || Math.hypot(q.x - s.pos.x, q.z - s.pos.z) > 2.2) continue;
          if (!this.prompt) this.prompt = '[E] Climb down';
          if (on && inp.hit('KeyE')) { this.ladder = q; s.pos.x = q.x; s.pos.z = q.z; s.pos.y = q.y1 - 0.7; this.yaw = q.yaw; }
        }
      } else if (!this.prompt) this.prompt = 'W / S climb · [Space] let go';
    }
  }

  private throwGrenade(s: Soldier, smoke = false) {
    if ((smoke ? s.smokes : s.grenades) <= 0 || s.sprinting) return;
    if (smoke) s.smokes--;
    else { s.grenades--; for (const sl of s.slots) if (sl.def.kind === 'grenade') sl.ammo = s.grenades; }
    this.camera.getWorldDirection(this.fwd);
    const dx = this.fwd.x, dy = this.fwd.y + 0.16, dz = this.fwd.z, n = Math.hypot(dx, dy, dz);
    const c = this.camera.position;
    this.m.throwGrenade(s, c.x + dx * 0.5, c.y - 0.1, c.z + dz * 0.5, dx / n, dy / n, dz / n, 20, smoke);
    this.m.ev.emit('throw');
    this.switchT = Math.max(this.switchT, 0.35);
  }

  private updateVehicle(s: Soldier, v: Vehicle, dt: number) {
    const m = this.m, inp = this.input, on = inp.active && !this.lookFrozen;
    this.ads = 0;
    this.pitch = clamp(this.pitch, -0.9, 0.5);
    if (!v.spec.gun || s.seat !== 0) this.yaw += angleDiff(this.prevVYaw, v.yaw);
    this.prevVYaw = v.yaw;
    if (s.seat === 0) {
      let th = 0, st = 0;
      if (inp.active) {
        if (inp.down('KeyW')) th += 1; if (inp.down('KeyS')) th -= 1;
        if (inp.down('KeyA')) st += 1; if (inp.down('KeyD')) st -= 1;
        if (v.spec.move === 'air') v.lift = (inp.down('Space') ? 1 : 0) - (inp.down('ControlLeft') || inp.down('KeyC') ? 1 : 0);
        else if (inp.down('Space')) th = v.speed > 0.5 ? -1 : v.speed < -0.5 ? 1 : 0;
      } else v.lift = 0;
      v.throttle = th; v.steerIn = st;
      if (v.spec.gun) {
        const tr = v.spec.gun === 2 ? 1.3 : 2.2;
        const dy = clamp(angleDiff(v.turretYaw, this.yaw), -tr * dt, tr * dt);
        v.turretYaw += dy;
        v.turretPitch = clamp(dampAngle(v.turretPitch, this.pitch + 0.1, 8, dt), -0.14, 0.5);
        if (on && inp.buttons[0]) { if (m.fireCannon(v, s)) this.shake = Math.max(this.shake, v.spec.gun === 2 ? 0.9 : 0.35); else if (inp.btnPressed[0] && v.ammo <= 0) m.ev.emit('dry'); }
      }
      this.prompt = v.spec.move === 'air' ? (v.alt > 3.5 ? '[Space] Climb · [Ctrl] Descend · land to let soldiers out' : '[E] Exit · [Space] Climb · [Ctrl] Descend · W/S fly · A/D turn') : v.spec.gun ? '[E] Exit · [X] Switch seat · [LMB] Fire cannon' : v.spec.heal ? '[E] Exit · [X] Switch seat · Park to heal and revive nearby soldiers' : v.type === 'truck' ? `[E] Exit · [X] Switch seat · Cargo ${Math.round(v.cargo)}/${v.spec.cargo}` : '[E] Exit · [X] Switch seat';
    } else this.prompt = v.driver && v.driver.ai ? `[E] Exit · ${v.driver.name} is driving` : '[E] Exit · [X] Switch seat';
    if (on && inp.hit('KeyX')) m.switchSeat(s);
    if (on && inp.hit('KeyE')) { if (v.spec.move === 'air' && v.alt > 3.5) m.notice('Too high — land first'); else m.exitVehicle(s); }
    s.speed = 0;
  }

  private updateCamera(s: Soldier, dt: number) {
    const cam = this.camera, m = this.m;
    const calm = this.settings.data.reducedMotion;
    const sh = calm ? 0 : this.shake * this.shake * this.settings.data.shake;
    if (calm) this.landDip = 0;
    const jx = (Math.random() - 0.5) * sh * 0.05, jy = (Math.random() - 0.5) * sh * 0.05;
    let fov = this.settings.data.fov;
    if (s.vehicle && s.state === 'alive') {
      const v = s.vehicle;
      const dist = v.spec.cam[0], up = v.spec.cam[1];
      const cp = Math.cos(this.pitch);
      const fx = -Math.sin(this.yaw) * cp, fy = Math.sin(this.pitch), fz = -Math.cos(this.yaw) * cp;
      if (this.input.active && this.input.hit('KeyC')) this.cockpit = !this.cockpit;
      if (this.cockpit) {
        // seat view: just above the hull (nose for helicopters), rolling and pitching with the vehicle
        const heli = v.type === 'heli';
        const lz = heli ? -(v.spec.hz + 0.3) : -v.spec.hz * 0.15, ly = heli ? 1.7 : v.spec.height + 0.35;
        cam.position.set(v.pos.x + Math.sin(v.yaw) * lz, v.pos.y + ly, v.pos.z + Math.cos(v.yaw) * lz);
        cam.rotation.set(this.pitch + jx + (calm ? 0 : v.pitch * 0.6), this.yaw + jy, calm ? 0 : v.roll * 0.7);
        this.camLag.copy(cam.position);
      } else {
        let cx = v.pos.x - fx * dist, cy = v.pos.y + up - fy * dist, cz = v.pos.z - fz * dist;
        const gy = m.terrain.heightAt(cx, cz) + 0.7;
        if (cy < gy) cy = gy;
        // the chase camera trails slightly so speed and turns can be felt
        if (this.camLag.distanceToSquared(v.pos) > 60 * 60 || calm) this.camLag.set(cx, cy, cz);
        this.camLag.x = damp(this.camLag.x, cx, 14, dt); this.camLag.y = damp(this.camLag.y, cy, 9, dt); this.camLag.z = damp(this.camLag.z, cz, 14, dt);
        if (this.camLag.y < gy) this.camLag.y = gy;
        cam.position.copy(this.camLag);
        cam.rotation.set(this.pitch + jx, this.yaw + jy, 0);
      }
      if (!calm) fov += Math.abs(v.speed) * 0.35;
    } else {
      const down = s.state !== 'alive';
      this.eyeH = damp(this.eyeH, down ? 0.4 : s.prone ? 0.34 : s.crouch ? 1.08 : 1.62, down ? 6 : s.prone ? 7 : 12, dt);
      const moving = this.onGround && s.speed > 0.5 && !down;
      const bobAmp = moving && !calm ? (s.sprinting ? 0.055 : 0.03) * (1 - this.ads * 0.7) * this.settings.data.headBob : 0;
      const lo = this.lean * 0.5;
      cam.position.set(s.pos.x + Math.cos(this.yaw) * lo, s.pos.y + this.eyeH - this.landDip - Math.abs(this.lean) * 0.07 + Math.sin(this.bob * 2) * bobAmp, s.pos.z - Math.sin(this.yaw) * lo);
      cam.rotation.set(this.pitch + this.recoilP + jx, this.yaw + this.recoilY + jy, down ? damp(cam.rotation.z, 0.5, 5, dt) : Math.sin(this.bob) * bobAmp * 0.25 - this.lean * 0.15);
      if (!down) fov = lerp(fov, fov / s.slot.def.zoom, this.ads) + (s.sprinting && !calm ? 5 : 0);
    }
    if (Math.abs(cam.fov - fov) > 0.01) { cam.fov = damp(cam.fov, fov, 12, dt); cam.updateProjectionMatrix(); }
  }
}
