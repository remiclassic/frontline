import { worldMat, foliageMat, makeWater, LOOK } from '../render/Look';
import * as THREE from 'three/webgpu';
import { DynamicWorld } from './Dynamic';
import type { Collider } from './Colliders';
import { mulberry32, hash2, vnoise, yawTo } from '../core/math';
import { TEAMS } from '../config';
import { Terrain } from './Terrain';
import { ColliderWorld, MAT_STONE, MAT_WOOD, MAT_METAL, MAT_SAND } from './Colliders';
import { NavGrid } from './NavGrid';
import { GeoAcc, UNIT, sharedMat, release } from './Geo';
import { sideSign, MAP, HQ, OBJ_DEFS, BRIDGE, MAP_HALF, WORLD_HALF, WATER_Y, TRENCHES, FIELDS, siteDist, forestMask, roadDist, trenchDist, riverX, type ObjectiveDef } from './Layout';
import type { Prop, VehicleKind } from './MapDef';
import { VEHICLE_SPECS } from '../sim/Vehicle';

export interface VehicleSpawn { team: number; type: VehicleKind; x: number; z: number; yaw: number; }
export interface Smoker { x: number; y: number; z: number; kind: 'stack' | 'wreck'; }
export interface FlagView { mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; baseY: number; }

const WOOD = 0x7a5c3c, WOOD_D = 0x5e4630, CONCRETE = 0x9a9a96, SANDBAG = 0xb5a57a, SANDBAG_D = 0xa39369, METAL = 0x6f7a80;

interface HouseOpts { h?: number; wall?: number; roof?: number; ruin?: boolean; dw?: number; doorH?: number; windows?: boolean; mat?: number; roofH?: number; }

/** Procedurally dresses the handcrafted layout: buildings, cover, vegetation. Registers colliders + nav blockers. */
/** Parking bays in front of a headquarters, nearest first (x is towards the front line). */
const BAYS: [number, number][] = [[3, -9], [3, -15], [4, 14], [12, 7.5], [40, -16], [42, 14], [50, -30], [54, 30], [66, 0], [36, 0], [48, -6], [48, 7], [60, -14], [60, 15], [72, -8], [72, 9], [80, 0], [34, -28], [34, 28], [84, -18], [84, 18], [92, 0]];

export class WorldBuilder {
  private buckets = new Map<number, GeoAcc>();
  private inst: Record<string, number[]> = { pine: [], broad: [], snowpine: [], palm: [], cactus: [], dead: [], rock: [], bush: [], grass: [], hay: [], pebble: [], flower: [], reed: [], stump: [], log: [] };
  /** second random stream for decoration only, so adding detail never moves gameplay objects */
  private drng: () => number;
  private group = new THREE.Group();
  private rng: () => number;
  smokers: Smoker[] = [];
  flags: FlagView[] = [];
  blink: THREE.Mesh | null = null;
  grass: THREE.Object3D[] = [];
  vehicleSpawns: VehicleSpawn[] = [];
  private shoreTex: THREE.DataTexture | null = null;
  water!: THREE.Mesh;

  /** doors, glass, ladders and breakable props: state that changes during a match */
  dyn = new DynamicWorld();

  constructor(scene: THREE.Scene, private terrain: Terrain, private col: ColliderWorld, private nav: NavGrid, seed = 1337) {
    this.rng = mulberry32(seed);
    this.drng = mulberry32((seed ^ 0x5bd1e995) >>> 0);
    this.group.matrixAutoUpdate = false;
    scene.add(this.group);
  }

  private h(x: number, z: number) { return this.terrain.heightAt(x, z); }
  private r(a: number, b: number) { return a + this.rng() * (b - a); }
  private pick<T>(a: T[]) { return a[(this.rng() * a.length) | 0]; }
  private dr(a: number, b: number) { return a + this.drng() * (b - a); }
  private dpick<T>(a: T[]) { return a[(this.drng() * a.length) | 0]; }

  private acc(x: number, z: number) {
    const k = Math.floor((x + WORLD_HALF) / 100) * 16 + Math.floor((z + WORLD_HALF) / 100);
    let a = this.buckets.get(k);
    if (!a) this.buckets.set(k, (a = new GeoAcc()));
    return a;
  }

  /** Box with its base at y. */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, color: number, collide = true, mat = MAT_STONE) {
    this.acc(x, z).prim(UNIT.box, x, y + sy / 2, z, sx, sy, sz, color, 0, yaw, 0);
    if (collide) this.col.addBox(x, z, sx / 2, sz / 2, yaw, y, y + sy, mat);
  }
  cyl(x: number, y: number, z: number, r: number, hgt: number, color: number, collide = true, mat = MAT_METAL) {
    this.acc(x, z).prim(UNIT.cyl, x, y + hgt / 2, z, r * 2, hgt, r * 2, color);
    if (collide) this.col.addCyl(x, z, r, y, y + hgt, mat);
  }

  private frame(x: number, z: number, yaw: number, follow = false) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const y0 = this.h(x, z);
    const w = (lx: number, lz: number): [number, number] => [x + lx * c + lz * s, z - lx * s + lz * c];
    const by = (wx: number, wz: number) => (follow ? this.h(wx, wz) : y0);
    return {
      y0, w,
      box: (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, color: number, collide = true, mat = MAT_STONE, dyaw = 0) => {
        const [wx, wz] = w(lx, lz);
        this.box(wx, by(wx, wz) + ly, wz, sx, sy, sz, yaw + dyaw, color, collide, mat);
      },
      prism: (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, color: number, dyaw = 0) => {
        const [wx, wz] = w(lx, lz);
        this.acc(wx, wz).prim(UNIT.prism, wx, by(wx, wz) + ly + sy / 2, wz, sx, sy, sz, color, 0, yaw + dyaw, 0);
      },
      cyl: (lx: number, ly: number, lz: number, r: number, hgt: number, color: number, collide = true, mat = MAT_METAL) => {
        const [wx, wz] = w(lx, lz);
        this.cyl(wx, by(wx, wz) + ly, wz, r, hgt, color, collide, mat);
      },
    };
  }

  // ---------------------------------------------------------------- structures

  house(x: number, z: number, w: number, d: number, yaw: number, o: HouseOpts = {}) {
    const f = this.frame(x, z, yaw);
    const h = o.h ?? 3, t = 0.35, ruin = !!o.ruin, mat = o.mat ?? MAT_STONE;
    const wall = o.wall ?? this.pick(MAP.buildings.walls), roof = o.roof ?? this.pick(MAP.buildings.roofs);
    const dw = o.dw ?? 1.5, doorH = o.doorH ?? 2.2, windows = o.windows ?? true;
    const wh = () => (ruin ? h * this.r(0.4, 0.95) : h);
    f.box(0, -0.8, 0, w + 0.4, 0.86, d + 0.4, 0x77726a, false);
    f.box(0, 0.02, 0, w - 0.2, 0.05, d - 0.2, 0x6f6458, false);
    f.box(0, 0, d / 2 - t / 2, w, wh(), t, wall, true, mat);
    const seg = (w - dw) / 2;
    const fh = wh();
    f.box(-(dw / 2 + seg / 2), 0, -d / 2 + t / 2, seg, fh, t, wall, true, mat);
    f.box(dw / 2 + seg / 2, 0, -d / 2 + t / 2, seg, ruin ? wh() : fh, t, wall, true, mat);
    if (!ruin && h > doorH + 0.1) f.box(0, doorH, -d / 2 + t / 2, dw, h - doorH, t, wall, true, mat);
    if (!ruin && dw <= 2.2) { const [dx, dz] = f.w(0, -d / 2 + t / 2); this.dyn.addDoor(this.col, dx, f.y0, dz, yaw, dw, Math.min(doorH, h), false); }
    for (const sx of [-1, 1]) {
      const sh = wh();
      const len = d - 2 * t;
      if (!windows) { f.box(sx * (w / 2 - t / 2), 0, 0, t, sh, len, wall, true, mat); continue; }
      const win = Math.min(1.7, len * 0.4), ps = (len - win) / 2;
      f.box(sx * (w / 2 - t / 2), 0, 0, t, 1.0, len, wall, true, mat);
      if (sh > 1.05) {
        const ph = Math.min(sh, 2.1) - 1.0;
        f.box(sx * (w / 2 - t / 2), 1.0, -(win / 2 + ps / 2), t, ph, ps, wall, true, mat);
        f.box(sx * (w / 2 - t / 2), 1.0, win / 2 + ps / 2, t, ph, ps, wall, true, mat);
      }
      if (sh > 2.15) f.box(sx * (w / 2 - t / 2), 2.1, 0, t, sh - 2.1, len, wall, true, mat);
      if (!ruin && sh > 2.15) { const [px, pz] = f.w(sx * (w / 2 - t / 2), 0); this.dyn.addPane(px, f.y0 + 1.0, pz, yaw + Math.PI / 2, win, 1.1); }
    }
    if (!ruin) {
      const rh = o.roofH ?? (MAP.buildings.flatRoofs ? 0.4 : 1.5);
      f.prism(0, h, 0, w + 0.8, rh, d + 0.8, roof);
      this.col.addBox(x, z, w / 2 + 0.3, d / 2 + 0.3, yaw, f.y0 + h, f.y0 + h + rh * 0.6, mat);
    } else {
      for (let i = 0; i < 4; i++) {
        const s = this.r(0.5, 1.2);
        f.box(this.r(-w / 2, w / 2) * 0.8, 0, this.r(-d / 2, d / 2) * 0.8, s, s * 0.6, s * 1.2, wall, true, mat, this.r(0, 3));
      }
    }
    this.nav.blockRect(x, z, w / 2, d / 2, yaw);
    this.dressHouse(f, w, d, h, t, wall, roof, { ruin, windows, dw, doorH, metal: mat === MAT_METAL, rh: o.roofH ?? (MAP.buildings.flatRoofs ? 0.4 : 1.5) });
  }

  /** Architectural detail for a building shell: trim, frames, roof furniture, facade windows, furniture. Decoration never blocks movement except furniture against the back wall. */
  private dressHouse(f: ReturnType<WorldBuilder['frame']>, w: number, d: number, h: number, t: number, wall: number, roof: number, o: { ruin: boolean; windows: boolean; dw: number; doorH: number; metal: boolean; rh: number }) {
    const tone = (c: number, k: number) => { const r = Math.min(255, ((c >> 16) & 255) * k), g = Math.min(255, ((c >> 8) & 255) * k), b = Math.min(255, (c & 255) * k); return (r << 16) | (g << 8) | (b | 0); };
    const trim = tone(wall, 0.8), light = tone(wall, 1.14), frame = o.metal ? 0x4c555c : 0xded8ca;
    const hw = w / 2, hd = d / 2;
    if (o.ruin) {
      // rubble spilling from the broken walls and a scorched floor
      for (let i = 0; i < 9; i++) {
        const a = this.dr(0, 6.28), rad = this.dr(0.6, 1) * Math.max(hw, hd) + this.dr(0, 1.6), s = this.dr(0.25, 0.7);
        f.box(Math.cos(a) * rad, -0.05, Math.sin(a) * rad, s * 1.3, s * 0.6, s, tone(wall, this.dr(0.7, 1)), false, MAT_STONE, this.dr(0, 3));
      }
      f.box(this.dr(-1, 1), 0.07, this.dr(-1, 1), w * 0.55, 0.02, d * 0.5, 0x2e2a26, false);
      return;
    }
    // base course and corner posts
    const seg = (w - o.dw) / 2;
    for (const sx of [-1, 1]) f.box(sx * (o.dw / 2 + seg / 2), 0, -hd - 0.04, seg + 0.1, 0.42, 0.1, 0x6e6a62, false);
    f.box(0, 0, hd + 0.04, w + 0.1, 0.42, 0.1, 0x6e6a62, false);
    for (const sx of [-1, 1]) f.box(sx * (hw + 0.04), 0, 0, 0.1, 0.42, d + 0.18, 0x6e6a62, false);
    if (!o.metal) for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * (hw - 0.14), 0.42, sz * (hd - 0.14), 0.38, h - 0.42, 0.38, trim, false);
    // door surround, step and lamp
    const dz = -hd + t / 2;
    for (const sx of [-1, 1]) f.box(sx * (o.dw / 2 + 0.07), 0, dz - 0.06, 0.14, Math.min(o.doorH, h) + 0.1, t + 0.08, frame, false);
    if (h > o.doorH + 0.1) f.box(0, o.doorH, dz - 0.06, o.dw + 0.28, 0.14, t + 0.08, frame, false);
    f.box(0, -0.3, -hd - 0.5, o.dw + 0.7, 0.36, 0.8, 0x8a857a, false);
    if (h > o.doorH + 0.5) f.box(o.dw / 2 + 0.35, o.doorH - 0.15, -hd - 0.1, 0.16, 0.22, 0.16, 0xffe6a0, false);
    // side windows: sill, lintel, mullion, shutters
    if (o.windows && h > 2.15) {
      const len = d - 2 * t, win = Math.min(1.7, len * 0.4), shut = this.dpick([0x3f5d4a, 0x6a4a3a, 0x35506b, 0x8a3a32, 0x4a4a4a]);
      for (const sx of [-1, 1]) {
        const ox = sx * (hw + 0.03);
        f.box(ox, 0.92, 0, 0.3, 0.08, win + 0.3, frame, false);
        f.box(ox, 2.1, 0, 0.26, 0.1, win + 0.3, frame, false);
        f.box(sx * (hw - t / 2), 1.0, 0, t * 0.5, 1.1, 0.07, frame, false);
        f.box(sx * (hw - t / 2), 1.5, 0, t * 0.5, 0.07, win, frame, false);
        if (!o.metal) for (const sz of [-1, 1]) f.box(sx * (hw + 0.05), 1.0, sz * (win / 2 + 0.24), 0.06, 1.1, 0.44, shut, false);
      }
    }
    // roof
    if (o.rh > 0.8) {
      f.box(0, h - 0.06, 0, w + 0.95, 0.1, d + 0.95, tone(roof, 0.62), false);
      f.box(0, h + o.rh - 0.05, 0, 0.22, 0.12, d + 0.9, tone(roof, 0.75), false);
      if (!o.metal && this.drng() < 0.75) {
        const cx = this.dpick([-1, 1]) * w * 0.24, cz = this.dr(-0.25, 0.25) * d;
        f.box(cx, h + o.rh * 0.25, cz, 0.62, o.rh * 0.75 + 0.55, 0.62, 0x8a5a48, false);
        f.box(cx, h + o.rh + 0.5, cz, 0.78, 0.12, 0.78, 0x4a4644, false);
      }
    } else {
      // flat roof: parapet and plant
      for (const sz of [-1, 1]) f.box(0, h, sz * (hd + 0.25), w + 0.8, 0.55, 0.22, trim, false);
      for (const sx of [-1, 1]) f.box(sx * (hw + 0.25), h, 0, 0.22, 0.55, d + 0.3, trim, false);
      if (w > 7 && !o.metal) {
        f.box(this.dr(-0.25, 0.25) * w, h + 0.3, this.dr(-0.25, 0.25) * d, 1.6, 0.85, 1.1, 0x9aa0a4, false);
        if (this.drng() < 0.6) { const tx = this.dr(-0.3, 0.3) * w, tz = this.dr(-0.3, 0.3) * d; f.cyl(tx, h + 0.75, tz, 0.75, 1.3, 0x7a6a58, false); for (const a of [-0.5, 0.5]) f.box(tx + a, h + 0.3, tz, 0.1, 0.5, 1.2, 0x4c555c, false); }
        if (h > 6.5) f.box(hw * 0.5, h + 0.3, -hd * 0.45, 2.4, 2.1, 2.2, light, false);
      }
    }
    if (o.metal) {
      // corrugated shed: ribs along the long walls and a skylight strip
      for (const sx of [-1, 1]) for (let z = -hd + 1; z < hd - 0.5; z += 2) f.box(sx * (hw + 0.03), 0.42, z, 0.07, h - 0.42, 0.14, tone(wall, 0.84), false);
      for (let x = -hw + 1; x < hw - 0.5; x += 2) f.box(x, 0.42, hd + 0.03, 0.14, h - 0.42, 0.07, tone(wall, 0.84), false);
      f.box(0, h - 1.1, hd + 0.04, w * 0.7, 0.6, 0.06, 0x2c3a46, false);
      // racking and stock inside, along the side walls
      for (const sx of [-1, 1]) {
        f.box(sx * (hw - t - 0.55), 0, d * 0.12, 0.9, 2.7, d * 0.52, 0x5a646b, true, MAT_METAL);
        for (let i = 0; i < 3; i++) f.box(sx * (hw - t - 0.55), 2.7, d * (0.12 + (i - 1) * 0.16), 0.8, this.dr(0.4, 0.8), d * 0.12, this.dpick([0x8a6a45, 0x4f7a55, 0x7b6a52]), false);
      }
      return;
    }
    // upper floors read as storeys: ledges and rows of windows on every face
    if (!o.windows && h > 4.4) {
      const floors = Math.max(1, Math.floor((h - 0.7) / 3));
      const fh = (h - 0.5) / floors;
      for (let fl = 0; fl < floors; fl++) {
        const y = 0.5 + fl * fh;
        if (fl > 0) {
          for (const sz of [-1, 1]) f.box(0, y - 0.1, sz * (hd + 0.05), w + 0.2, 0.14, 0.12, trim, false);
          for (const sx of [-1, 1]) f.box(sx * (hw + 0.05), y - 0.1, 0, 0.12, 0.14, d + 0.2, trim, false);
        }
        const wy = y + Math.min(1.0, fh * 0.32), whh = Math.min(1.5, fh * 0.46);
        const row = (len: number, put: (u: number, c: number) => void, skipMid: boolean) => {
          const n = Math.max(1, Math.floor((len - 1.2) / 3.3));
          for (let i = 0; i < n; i++) {
            const u = ((i + 0.5) / n - 0.5) * (len - 1.2);
            if (skipMid && Math.abs(u) < o.dw / 2 + 0.9) continue;
            const r = this.drng();
            put(u, r < 0.1 ? 0x1c2228 : r < 0.3 ? 0x3d4f5e : r < 0.36 ? 0x8a8f8a : 0x2b3a47);
          }
        };
        row(w, (u, c) => f.box(u, wy, -hd - 0.02, 1.25, whh, 0.06, c, false), fl === 0);
        row(w, (u, c) => f.box(u, wy, hd + 0.02, 1.25, whh, 0.06, c, false), false);
        for (const sx of [-1, 1]) row(d, (u, c) => f.box(sx * (hw + 0.02), wy, u, 0.06, whh, 1.25, c, false), false);
      }
      // a ceiling makes the ground floor a room, not a shaft
      f.box(0, Math.min(3.1, fh + 0.3), 0, w - 2 * t, 0.2, d - 2 * t, tone(wall, 0.7), true, MAT_STONE);
    }
    // furniture against the back wall, clear of the door and windows
    if (w >= 5 && d >= 4.5 && o.dw <= 2.2) {
      const bz = hd - t;
      f.box(-w * 0.22, 0, bz - 0.42, Math.min(1.5, w * 0.24), 0.78, 0.7, 0x7a5c3c, true, MAT_WOOD);
      f.box(-w * 0.22, 0.78, bz - 0.4, 0.3, 0.22, 0.24, this.dpick([0x4f7a55, 0x9a9a96, 0x35506b]), false);
      f.box(w * 0.22, 0, bz - 0.26, Math.min(1.5, w * 0.24), 1.85, 0.42, 0x5e4630, true, MAT_WOOD);
      for (let i = 0; i < 3; i++) f.box(w * 0.22 + this.dr(-0.4, 0.4), 0.5 + i * 0.5, bz - 0.5, 0.3, 0.26, 0.1, this.dpick([0x8a3a32, 0x35506b, 0xc49a3a, 0x4f7a55]), false);
      f.box(0, 0.075, -d * 0.08, Math.min(2.4, w * 0.36), 0.02, Math.min(1.6, d * 0.3), this.dpick([0x7a3f3a, 0x3f5d4a, 0x5a4a6a]), false);
      if (w > 6.5) f.box(-hw + t + 0.5, 0, hd - t - 1.3, 0.9, 0.42, 1.9, 0x8a8468, true, MAT_WOOD);
    }
  }

  /** Street furniture along city roads: lamp posts and the odd bench or bin. Decoration only. */
  private streetProps() {
    const L = MAP_HALF - 20;
    for (let gz = -L; gz <= L; gz += 22) for (let gx = -L; gx <= L; gx += 22) {
      const ix = Math.round(gx), iz = Math.round(gz);
      const x = gx + (hash2(ix, iz, 61) - 0.5) * 14, z = gz + (hash2(ix, iz, 62) - 0.5) * 14;
      const rd = roadDist(x, z);
      if (rd < 6.2 || rd > 9 || siteDist(x, z) < 4 || this.nav.isBlocked(x, z)) continue;
      const y = this.h(x, z);
      if (y < 0.8) continue;
      const a = this.acc(x, z), yaw = hash2(ix, iz, 63) * 6.28;
      a.prim(UNIT.cyl6, x, y + 2.5, z, 0.16, 5, 0.16, 0x3c4348);
      a.prim(UNIT.box, x + Math.cos(yaw) * 0.6, y + 4.95, z - Math.sin(yaw) * 0.6, 1.3, 0.1, 0.12, 0x3c4348, 0, yaw, 0);
      a.prim(UNIT.box, x + Math.cos(yaw) * 1.15, y + 4.86, z - Math.sin(yaw) * 1.15, 0.42, 0.12, 0.22, 0xffe9b0, 0, yaw, 0);
      if (hash2(ix, iz, 64) < 0.4) a.prim(UNIT.box, x + 1.2, y + 0.25, z + 0.8, 1.5, 0.12, 0.45, 0x6a5238, 0, yaw, 0).prim(UNIT.box, x + 1.2, y + 0.1, z + 0.8, 1.3, 0.2, 0.1, 0x3c4348, 0, yaw, 0);
      else if (hash2(ix, iz, 64) < 0.6) a.prim(UNIT.cyl6, x - 0.9, y + 0.4, z + 0.5, 0.5, 0.8, 0.5, 0x4a5a52);
    }
  }

  /** Ground clutter that gives open land texture: flowers, reeds at the waterline, stumps, fallen logs, pebbles, snow mounds. */
  private clutter() {
    const t = this.terrain, V = MAP.vegetation, vt = V.tint;
    const snowy = MAP.weather.precip === 'snow', dusty = MAP.weather.precip === 'dust';
    const ok = (x: number, z: number) => t.isWild(x, z) && !this.nav.isBlocked(x, z);
    const blooms = [[1.9, 1.75, 0.5], [1.9, 1.85, 1.8], [1.7, 0.75, 0.85], [1.15, 1.0, 1.9], [2.0, 1.3, 0.5]];
    const nFlower = snowy ? 0 : Math.round(V.grass * (dusty ? 0.12 : 0.3));
    for (let i = 0; i < nFlower; i++) {
      // flowers gather in drifts rather than spreading evenly
      const x = this.dr(-296, 296), z = this.dr(-296, 296);
      if (vnoise(x * 0.03, z * 0.03, 41) < 0.52 || !ok(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 0.9) continue;
      const c = blooms[(vnoise(x * 0.01, z * 0.01, 43) * blooms.length * 0.999) | 0];
      for (let k = 0; k < 2; k++) { const fx = x + this.dr(-1.6, 1.6), fz = z + this.dr(-1.6, 1.6); this.addInst('flower', fx, t.heightAt(fx, fz) - 0.02, fz, this.dr(0.8, 1.4), this.dr(0.8, 1.3), this.dr(0, 6), c[0], c[1], c[2]); }
    }
    // reeds along shallow banks
    for (let i = 0, n = 0; i < 9000 && n < 520 && !snowy; i++) {
      const x = this.dr(-298, 298), z = this.dr(-298, 298), y = t.heightAt(x, z);
      if (y < WATER_Y - 0.25 || y > WATER_Y + 0.7 || roadDist(x, z) < 6 || this.nav.isBlocked(x, z)) continue;
      const g = this.dr(0.8, 1.2);
      this.addInst('reed', x, y - 0.05, z, this.dr(0.8, 1.5), this.dr(0.8, 1.4), this.dr(0, 6), g * (dusty ? 1.25 : 0.95), g * 1.05, g * (dusty ? 0.6 : 0.75));
      n++;
    }
    // stumps and fallen logs at the edge of woodland
    const woody = V.treeA !== 'palm' && V.treeA !== 'cactus' || V.treeB === 'broad' || V.treeB === 'dead';
    for (let i = 0, n = 0; i < 4000 && n < (woody ? 110 : 0); i++) {
      const x = this.dr(-290, 290), z = this.dr(-290, 290), m = forestMask(x, z);
      if (m < V.forest - 0.035 || m > V.forest + 0.03 || !ok(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 1) continue;
      const g = this.dr(0.85, 1.1) * (snowy ? 1.1 : 1);
      if (n % 3) this.addInst('stump', x, y - 0.05, z, this.dr(0.8, 1.4), this.dr(0.7, 1.3), this.dr(0, 6), g, g, g);
      else this.addInst('log', x, y + 0.05, z, this.dr(0.8, 1.3), 1, this.dr(0, 6), g, g, g);
      n++;
    }
    // pebbles and small stones everywhere; snow mounds on the winter map
    const rt = V.rockTint ?? [1, 1, 1];
    for (let i = 0; i < 700; i++) {
      const x = this.dr(-296, 296), z = this.dr(-296, 296);
      if (!ok(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 0.4) continue;
      const s = this.dr(0.18, 0.55), g = this.dr(0.8, 1.15);
      this.addInst('pebble', x, y - s * 0.1, z, s * this.dr(0.8, 1.4), this.dr(0.6, 1), this.dr(0, 6), g * rt[0], g * rt[1], g * rt[2]);
    }
    if (snowy) for (let i = 0; i < 380; i++) {
      const x = this.dr(-296, 296), z = this.dr(-296, 296);
      if (!ok(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 0.6) continue;
      this.addInst('rock', x, y - 0.25, z, this.dr(1.2, 3.4), this.dr(0.25, 0.4), this.dr(0, 6), 1.72, 1.78, 1.9);
    }
    void vt;
  }

  sandbags(x1: number, z1: number, x2: number, z2: number) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / 1.5));
    const yaw = Math.atan2(-(z2 - z1), x2 - x1);
    const sl = len / n;
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t, y = this.h(x, z) - 0.08;
      this.box(x, y, z, sl * 0.98, 0.5, 0.62, yaw, i & 1 ? SANDBAG : SANDBAG_D, false);
      this.box(x, y + 0.5, z, sl * 0.9, 0.45, 0.52, yaw + 0.03, i & 1 ? SANDBAG_D : SANDBAG, false);
      this.col.addBox(x, z, sl / 2, 0.31, yaw, y, y + 0.98, MAT_SAND);
    }
  }

  private lineSegs(x1: number, z1: number, x2: number, z2: number, step: number, fn: (x: number, z: number, y: number, yaw: number, len: number, i: number) => void) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const n = Math.max(1, Math.round(len / step));
    const yaw = Math.atan2(-(z2 - z1), x2 - x1);
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n;
      const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
      fn(x, z, this.h(x, z), yaw, len / n, i);
    }
  }

  fence(x1: number, z1: number, x2: number, z2: number) {
    this.lineSegs(x1, z1, x2, z2, 2.6, (x, z, y, yaw, len) => {
      this.dyn.addBreakable(this.col, 'fence', x, y, z, yaw, len, WOOD);
    });
  }

  stoneWall(x1: number, z1: number, x2: number, z2: number, hgt = 1.05) {
    this.lineSegs(x1, z1, x2, z2, 2.2, (x, z, y, yaw, len, i) => {
      this.box(x, y - 0.2, z, len + 0.05, hgt + 0.2 + (hash2(i, Math.round(x), 4) - 0.5) * 0.25, 0.5, yaw, i & 1 ? 0x9a958a : 0x8d887e, true);
    });
  }

  barrier(x: number, z: number, yaw: number) {
    this.box(x, this.h(x, z) - 0.1, z, 3, 1.0, 0.55, yaw, CONCRETE, true);
  }

  tower(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * 1.35, -0.3, sz * 1.35, 0.24, 6.5, 0.24, WOOD_D, true, MAT_WOOD);
    f.box(0, 3, -1.35, 2.7, 0.12, 0.12, WOOD, false); f.box(0, 3, 1.35, 2.7, 0.12, 0.12, WOOD, false);
    f.box(-1.35, 3, 0, 0.12, 0.12, 2.7, WOOD, false); f.box(1.35, 3, 0, 0.12, 0.12, 2.7, WOOD, false);
    f.box(0, 6, 0, 3.5, 0.25, 3.5, WOOD, true, MAT_WOOD);
    for (const s of [-1, 1]) {
      f.box(0, 6.25, s * 1.65, 3.5, 0.9, 0.12, WOOD_D, false);
      f.box(s * 1.65, 6.25, 0, 0.12, 0.9, 3.5, WOOD_D, false);
      f.box(s * 1.6, 6.25, s * 1.6, 0.14, 2.1, 0.14, WOOD_D, false);
      f.box(s * 1.6, 6.25, -s * 1.6, 0.14, 2.1, 0.14, WOOD_D, false);
    }
    f.prism(0, 8.3, 0, 4.2, 1.1, 4.2, 0x6f5b40);
    f.box(0, 0, -1.6, 0.55, 6.1, 0.08, WOOD, false);
    { const [lx, lz] = f.w(0, -1.95); this.dyn.ladders.push({ x: lx, z: lz, yaw: yaw + Math.PI, y0: f.y0, y1: f.y0 + 6.25 }); }
    this.nav.blockRect(x, z, 1.2, 1.2, yaw, false);
  }

  tent(x: number, z: number, yaw: number, color: number) {
    const f = this.frame(x, z, yaw);
    f.prism(0, -0.05, 0, 4.8, 2.7, 7, color);
    this.col.addBox(x, z, 1.7, 3.5, yaw, f.y0, f.y0 + 2.0, MAT_SAND);
    this.nav.blockRect(x, z, 2.4, 3.5, yaw);
  }

  container(x: number, z: number, yaw: number, color: number, stack = 0) {
    const y = this.h(x, z) + stack * 2.6;
    this.box(x, y, z, 2.5, 2.6, 6.1, yaw, color, true, MAT_METAL);
    const c = Math.cos(yaw), s = Math.sin(yaw);
    this.box(x + 3.06 * s, y + 0.15, z + 3.06 * c, 2.3, 2.3, 0.06, yaw, 0x3c4246, false);
    if (!stack) this.nav.blockRect(x, z, 1.25, 3.05, yaw);
  }

  crates(x: number, z: number, n = 3) {
    for (let i = 0; i < n; i++) {
      const cx = x + this.r(-1.4, 1.4), cz = z + this.r(-1.4, 1.4), s = this.r(0.8, 1.2);
      this.box(cx, this.h(cx, cz) - 0.05, cz, s, s, s, this.r(0, 1.5), this.rng() < 0.5 ? 0x6b7a4d : WOOD, true, MAT_WOOD);
    }
  }

  barrels(x: number, z: number, n = 3) {
    for (let i = 0; i < n; i++) {
      const cx = x + this.r(-1.2, 1.2), cz = z + this.r(-1.2, 1.2);
      this.dyn.addBreakable(this.col, 'barrel', cx, this.h(cx, cz) - 0.05, cz, 0, 0, this.pick([0x9c3d2e, 0x3d5a78, 0x5b6b4a]));
    }
  }

  wreck(x: number, z: number, yaw: number) {
    const y = this.h(x, z);
    this.box(x, y - 0.1, z, 2.1, 1.1, 4.4, yaw, 0x2e2b28, true, MAT_METAL);
    this.box(x, y + 1.0, z, 1.8, 0.7, 2.0, yaw + 0.06, 0x242220, false);
    this.smokers.push({ x, y: y + 1.6, z, kind: 'wreck' });
    this.nav.blockRect(x, z, 1.1, 2.2, yaw, false);
  }

  checkpoint(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw, true);
    // booth
    f.box(-5.5, 0, 0, 2.2, 2.3, 2.2, 0xc9c2ad, true);
    f.box(-5.5, 2.3, 0, 2.8, 0.18, 2.8, 0x6b6f76, false);
    // boom gate (raised)
    f.box(-3.9, 0, 0, 0.3, 1.2, 0.3, 0x44484c, true, MAT_METAL);
    const [bx, bz] = f.w(-3.9, 0);
    this.acc(bx, bz).prim(UNIT.box, bx, this.h(bx, bz) + 2.6, bz, 0.14, 3.6, 0.14, 0xd8d2c4, 0, yaw, 0.35);
    const [a1, b1] = f.w(-9, -4), [a2, b2] = f.w(-4.5, -5), [a3, b3] = f.w(4.5, 5), [a4, b4] = f.w(9, 3.5);
    this.sandbags(a1, b1, a2, b2);
    this.sandbags(a3, b3, a4, b4);
    const [c1, d1] = f.w(5.5, -3);
    this.barrier(c1, d1, yaw + 0.5);
    const [c2, d2] = f.w(6.5, 0.5);
    this.crates(c2, d2 + 6, 2);
  }

  radioTower(x: number, z: number) {
    const y0 = this.h(x, z);
    const H = 34, S = 9, sh = H / S;
    for (let k = 0; k < S; k++) {
      const w = 4.4 * (1 - (k / S) * 0.82);
      const c = k & 1 ? 0xdedad0 : 0xb8402e;
      const y = y0 + k * sh;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(x + sx * w / 2, y - 0.2, z + sz * w / 2, 0.2, sh + 0.2, 0.2, 0, c, k === 0, MAT_METAL);
      for (const s of [-1, 1]) {
        this.box(x, y + sh - 0.12, z + s * w / 2, w, 0.12, 0.12, 0, c, false);
        this.box(x + s * w / 2, y + sh - 0.12, z, 0.12, 0.12, w, 0, c, false);
        const a = this.acc(x, z);
        a.prim(UNIT.box, x, y + sh / 2, z + s * w / 2, 0.08, Math.hypot(sh, w), 0.08, c, 0, 0, Math.atan2(w, sh) * (k & 1 ? 1 : -1));
        a.prim(UNIT.box, x + s * w / 2, y + sh / 2, z, 0.08, Math.hypot(sh, w), 0.08, c, Math.atan2(w, sh) * (k & 1 ? 1 : -1), 0, 0);
      }
    }
    this.box(x, y0 + H, z, 0.12, 6, 0.12, 0, 0xdedad0, false);
    const a = this.acc(x, z);
    a.prim(UNIT.cyl, x + 1.2, y0 + 22, z, 1.8, 0.25, 1.8, 0xe4e0d6, 0, 0, Math.PI / 2.4);
    a.prim(UNIT.cyl, x - 1.0, y0 + 26, z + 0.4, 1.4, 0.25, 1.4, 0xe4e0d6, 0, 0, -Math.PI / 2.4);
    const bm = new THREE.Mesh(UNIT.box, new THREE.MeshBasicMaterial({ color: 0xff3020 }));
    bm.position.set(x, y0 + H + 6.1, z);
    bm.scale.setScalar(0.45);
    this.group.add(bm);
    this.blink = bm;
    this.nav.blockRect(x, z, 2.3, 2.3, 0);
  }

  flagpole(x: number, z: number, color: number | null) {
    const y = this.h(x, z);
    this.box(x, y, z, 0.12, 8, 0.12, 0, 0xcfd2d4, false);
    this.box(x, y, z, 0.6, 0.3, 0.6, 0, CONCRETE, false);
    this.col.addCyl(x, z, 0.15, y, y + 8, MAT_METAL);
    const mat = new THREE.MeshLambertMaterial({ color: color ?? 0xd8d8d8, side: THREE.DoubleSide });
    const mesh = new THREE.Mesh(UNIT.box, mat);
    mesh.scale.set(2.2, 1.3, 0.05);
    mesh.position.set(x + 1.2, y + 7.2, z);
    this.group.add(mesh);
    const fv = { mesh, mat, baseY: y };
    if (color === null) this.flags.push(fv);
    return fv;
  }

  // ---------------------------------------------------------------- sites

  private buildHQ(team: number) {
    const { x, z } = HQ[team];
    const sg = sideSign(team);
    const T = TEAMS[team];
    const face = -sg * Math.PI / 2; // door / vehicle yaw facing the battlefield
    const canvas = team === 0 ? 0x66704f : 0xa89668;
    this.house(x - 17 * sg, z - 13, 9, 7, face, { wall: 0x8f8f88, roof: 0x5e625f, h: 2.9, roofH: 0.6, windows: false });
    this.tent(x - 19 * sg, z + 7, Math.PI / 2, canvas);
    this.tent(x - 19 * sg, z + 15, Math.PI / 2, canvas);
    this.tent(x - 6 * sg, z + 24, 0.15, canvas);
    this.tower(x + 15 * sg, z - 25, 0.2);
    this.tower(x + 15 * sg, z + 25, -0.2);
    this.sandbags(x + 24 * sg, z - 20, x + 24 * sg, z - 18.2);
    this.sandbags(x + 24 * sg, z + 17.2, x + 24 * sg, z + 20);
    this.sandbags(x + 24 * sg, z - 20, x + 14 * sg, z - 30);
    this.sandbags(x + 24 * sg, z + 20, x + 14 * sg, z + 30);
    this.sandbags(x - 4 * sg, z - 32, x + 8 * sg, z - 32);
    this.sandbags(x - 4 * sg, z + 33, x + 8 * sg, z + 33);
    this.flagpole(x - 7 * sg, z - 8, T.accent);
    this.crates(x - 9 * sg, z + 9, 5);
    this.crates(x - 10 * sg, z - 22, 4);
    this.barrels(x - 24 * sg, z - 4, 4);
    this.box(x - 26 * sg, this.h(x - 26 * sg, z - 20), z - 20, 0.14, 11, 0.14, 0, 0x8d9296, false);
    this.barrier(x + 31 * sg, z + 0.5, Math.PI / 2);
  }

  /** Vehicle bays are chosen last, once every building, tree and rock is in place, so nothing is parked inside scenery. */
  private placeVehicles(team: number) {
    const { x, z } = HQ[team];
    const sg = sideSign(team);
    const face = -sg * Math.PI / 2;
    const bays = [[3, -9], [3, -15], [4, 14], [12, 7.5], [40, -16], [42, 14], [50, -30], [54, 30], [66, 0]];
    let bi = 0;
    for (const type of MAP.vehicles.filter((k) => (VEHICLE_SPECS as Record<string, unknown>)[k])) {
      if (type === 'boat') {
        // moor at the nearest deep water; maps without any simply have no boat
        let best: [number, number] | null = null, bd = 1e9;
        for (let r = 30; r <= 340 && !best; r += 10) for (let a = 0; a < 6.28; a += 0.2) {
          const wx = x + Math.cos(a) * r, wz = z + Math.sin(a) * r;
          if (Math.abs(wx) > MAP_HALF - 12 || Math.abs(wz) > MAP_HALF - 12) continue;
          let deep = this.h(wx, wz) < -1.1;
          for (let k = 0; deep && k < 6; k++) deep = this.h(wx + Math.cos(k) * 5, wz + Math.sin(k) * 5) < -0.8;
          if (deep && r < bd) { bd = r; best = [wx, wz]; }
        }
        if (best) this.vehicleSpawns.push({ team, type, x: best[0], z: best[1], yaw: face });
        continue;
      }
      if (type === 'heli') {
        // a marked pad set back from the vehicle park
        const zs = sideSign(team);
        let hx = x + 20 * sg, hz = z + 46 * zs;
        for (const [ox, oz] of [[-34, 34], [20, 46], [-20, 46], [34, 52], [20, -48], [-20, -46], [60, 42], [60, -42], [90, 30], [100, 0]]) {
          const cx = x + ox * sg, cz = z + oz * zs;
          if (Math.abs(cx) > MAP_HALF - 14 || Math.abs(cz) > MAP_HALF - 14 || this.h(cx, cz) < 0.6 || this.nav.isBlocked(cx, cz)) continue;
          const near: Collider[] = [];
          this.col.near(cx, cz, 8, near);
          if (near.some((q) => q.y1 > this.h(cx, cz) + 0.4)) continue;
          hx = cx; hz = cz; break;
        }
        const y = this.h(hx, hz);
        this.acc(hx, hz).prim(UNIT.cyl, hx, y + 0.03, hz, 13, 0.06, 13, 0x55585a);
        this.box(hx, y + 0.05, hz, 5, 0.04, 0.8, 0, 0xd8d2b0, false); this.box(hx - 2.1, y + 0.05, hz, 0.8, 0.04, 4.4, 0, 0xd8d2b0, false); this.box(hx + 2.1, y + 0.05, hz, 0.8, 0.04, 4.4, 0, 0xd8d2b0, false);
        this.vehicleSpawns.push({ team, type, x: hx, z: hz, yaw: face });
        continue;
      }
      // take the next parking bay that is actually free: maps differ in what stands around the headquarters
      const need = Math.max(VEHICLE_SPECS[type as keyof typeof VEHICLE_SPECS].hz, 2.4) + 0.6;
      let b = bays[bi % bays.length];
      for (let k = 0; k < BAYS.length; k++) {
        const c = BAYS[(bi + k) % BAYS.length], cx = x + c[0] * sg, cz = z + c[1];
        if (this.vehicleSpawns.some((q) => Math.hypot(q.x - cx, q.z - cz) < need + 3.4) || this.h(cx, cz) < 0.4) continue;
        const near: Collider[] = [];
        this.col.near(cx, cz, need + 1, near);
        const y = this.h(cx, cz);
        if (near.some((q) => q.y1 > y + 0.4 && q.y0 < y + 2.6 && Math.hypot(q.x - cx, q.z - cz) < need + (q.kind ? q.r : Math.hypot(q.hx, q.hz)))) continue;
        b = c; bi = bi + k; break;
      }
      bi++;
      this.vehicleSpawns.push({ team, type, x: x + b[0] * sg, z: z + b[1], yaw: face });
    }
  }

  private buildFarm(o: ObjectiveDef) {
    this.house(o.x - 13, o.z - 19, 10, 14, 0.3, { h: 5, wall: 0x8e3b2e, roof: 0x4a4644, dw: 3.4, doorH: 3.4, windows: false, mat: MAT_WOOD, roofH: 2.6 });
    this.house(o.x + 14, o.z - 16, 8, 7, -0.25, { wall: 0xd9d0bd, roof: 0x9c4a38 });
    this.house(o.x - 6, o.z + 19, 5.5, 4.5, 3.0, { ruin: true, wall: 0x9b8a6e, mat: MAT_WOOD });
    const sx = o.x - 24, sz = o.z - 2, sy = this.h(sx, sz);
    this.cyl(sx, sy - 0.3, sz, 2.4, 9.3, 0xb9bcc0, true, MAT_METAL);
    this.acc(sx, sz).prim(UNIT.cone, sx, sy + 9.9, sz, 5.2, 1.8, 5.2, 0x8c9094);
    this.nav.blockRect(sx, sz, 2.4, 2.4, 0);
    this.fence(o.x + 8, o.z + 6, o.x + 26, o.z + 6);
    this.fence(o.x + 26, o.z + 6, o.x + 26, o.z + 22);
    this.fence(o.x + 26, o.z + 22, o.x + 12, o.z + 22);
    this.fence(o.x + 8, o.z + 6, o.x + 8, o.z + 16);
    this.fence(o.x - 34, o.z - 30, o.x - 34, o.z + 4);
    this.stoneWall(o.x + 2, o.z - 28, o.x + 24, o.z - 30);
    for (let i = 0; i < 9; i++) {
      const hx = o.x + this.r(-30, 30), hz = o.z + this.r(-30, 30);
      if (roadDist(hx, hz) < 5 || this.nav.isBlocked(hx, hz)) continue;
      this.addInst('hay', hx, this.h(hx, hz), hz, this.r(0.9, 1.1), 1, this.r(0, 6), 1, 1, 1);
      this.col.addCyl(hx, hz, 0.75, this.h(hx, hz) - 0.2, this.h(hx, hz) + 1.35, MAT_WOOD);
    }
    this.crates(o.x + 6, o.z - 6, 3);
    this.sandbags(o.x + 28, o.z - 8, o.x + 30, o.z + 2);
    this.flagpole(o.x + 3, o.z + 5, null);
  }

  private buildRadio(o: ObjectiveDef) {
    this.radioTower(o.x, o.z);
    this.house(o.x + 9, o.z - 7, 5.5, 4.5, yawTo(-1, 0.4), { wall: 0x9c9c95, roof: 0x5e625f, h: 2.7, roofH: 0.5, windows: false });
    this.box(o.x + 9, this.h(o.x + 9, o.z + 1), o.z + 1, 1.8, 1.3, 1.1, 0.2, 0x4f6a52, true, MAT_METAL);
    this.sandbags(o.x - 12, o.z - 12, o.x - 2, o.z - 15);
    this.sandbags(o.x + 4, o.z - 15, o.x + 13, o.z - 12.5);
    this.sandbags(o.x + 15, o.z + 3, o.x + 12, o.z + 12);
    this.sandbags(o.x - 14, o.z - 4, o.x - 14, o.z + 7);
    this.crates(o.x - 7, o.z + 8, 3);
    this.barrels(o.x + 5, o.z + 9, 2);
    this.flagpole(o.x - 6, o.z - 7, null);
    this.tower(o.x + 22, o.z - 22, 0.4);
  }

  private buildVillage(o: ObjectiveDef) {
    const placed: number[][] = [];
    const tryHouse = (ang: number, rad: number, ruin: boolean) => {
      for (let k = 0; k < 5; k++) {
        const x = o.x + Math.cos(ang) * rad, z = o.z + Math.sin(ang) * rad;
        if (roadDist(x, z) > 8.5 && placed.every((p) => Math.hypot(p[0] - x, p[1] - z) > 13)) {
          const w = this.r(6, 8.5), d = this.r(5.5, 7.5);
          this.house(x, z, w, d, yawTo(o.x - x, o.z - z) + this.r(-0.25, 0.25), { ruin, h: this.r(2.9, 3.4) });
          placed.push([x, z]);
          return;
        }
        ang += 0.22; rad += 2;
      }
    };
    for (let i = 0; i < 8; i++) tryHouse((i / 8) * Math.PI * 2 + 0.3, 22 + this.rng() * 5, this.rng() < 0.22);
    for (let i = 0; i < 9; i++) tryHouse((i / 9) * Math.PI * 2, 39 + this.rng() * 5, this.rng() < 0.45);
    // chapel with bell tower: the village landmark
    const cx = o.x - 9, cz = o.z + 9;
    if (roadDist(cx, cz) > 7) {
      this.house(cx, cz, 7, 11, yawTo(o.x - cx, o.z - cz), { h: 4.6, wall: 0xe2dccb, roof: 0x6b4a3c, roofH: 2.6 });
    }
    const tx = o.x + 7, tz = o.z + 7, ty = this.h(tx, tz);
    this.box(tx, ty - 0.3, tz, 3.6, 11.3, 3.6, 0.3, 0xe2dccb, true);
    this.acc(tx, tz).prim(UNIT.cone4, tx, ty + 13.2, tz, 5.4, 4.4, 5.4, 0x6b4a3c, 0, 0.3 + Math.PI / 4, 0);
    this.nav.blockRect(tx, tz, 1.8, 1.8, 0.3);
    // square: well, low walls, market clutter
    const wy = this.h(o.x, o.z);
    this.cyl(o.x, wy - 0.1, o.z, 1.5, 0.95, 0x9a958a, true, MAT_STONE);
    this.box(o.x, wy + 0.85, o.z, 0.16, 1.7, 0.16, 0, WOOD_D, false);
    this.box(o.x, wy + 2.5, o.z, 2.6, 0.14, 1.2, 0, 0x7d4a3a, false);
    this.stoneWall(o.x - 12, o.z - 8, o.x - 12, o.z + 2);
    this.stoneWall(o.x + 9, o.z - 12, o.x + 16, o.z - 9);
    this.stoneWall(o.x - 2, o.z + 13, o.x + 3, o.z + 15);
    this.crates(o.x + 6, o.z - 3, 4);
    this.crates(o.x - 6, o.z - 13, 3);
    this.barrels(o.x - 5, o.z + 5, 3);
    this.sandbags(o.x + 15, o.z + 2, o.x + 13, o.z + 9);
    this.sandbags(o.x - 16, o.z - 14, o.x - 9, o.z - 18);
    this.flagpole(o.x + 3.5, o.z - 2.5, null);
    this.wreck(o.x + 20, o.z - 24, 0.7);
  }

  private buildBridge() {
    const b = BRIDGE;
    const deck = 0x8f8a80;
    this.box(b.x, b.y - 0.4, b.z, b.half * 2, 0.4, b.halfW * 2, 0, deck, true, MAT_STONE);
    for (let i = -7; i <= 7; i++) this.box(b.x + i * 2.2, b.y - 0.01, b.z, 0.12, 0.03, b.halfW * 2 - 0.5, 0, 0x7a756c, false);
    for (const s of [-1, 1]) {
      this.box(b.x, b.y, b.z + s * (b.halfW - 0.12), b.half * 2, 0.95, 0.24, 0, 0xa39d92, true);
      for (let i = -4; i <= 4; i++) this.box(b.x + i * 4.1, b.y, b.z + s * (b.halfW - 0.12), 0.42, 1.25, 0.42, 0, 0x8d877c, false);
    }
    for (const px of [-7.5, 7.5]) this.box(b.x + px, -2.2, b.z, 1.4, b.y - 0.4 + 2.2, b.halfW * 2 - 0.6, 0, 0x7f7a70, true);
    for (const px of [-15.5, 15.5]) this.box(b.x + px, -0.5, b.z, 3, b.y - 0.4 + 0.5, b.halfW * 2 + 0.6, 0, 0x857f75, false);
    this.checkpoint(b.x - 27, b.z, 0);
    this.checkpoint(b.x + 27, b.z, Math.PI);
    this.tower(b.x - 26, b.z - 14, 0.1);
    this.tower(b.x + 27, b.z + 15, 0.1);
    this.house(b.x - 22, b.z + 17, 6.5, 5.5, 2.9, { ruin: true });
    this.house(b.x + 21, b.z - 16, 6, 5.5, -0.2, {});
    this.flagpole(b.x - 19, b.z + 6, null);
    this.barrier(b.x - 20, b.z - 5.5, 0.1);
    this.barrier(b.x + 20, b.z + 5.5, 0.1);
  }

  private buildDepot(o: ObjectiveDef) {
    const steel = 0x7c8a94, steel2 = 0x8b7f6c;
    this.house(o.x - 24, o.z - 6, 12, 18, -Math.PI / 2, { h: 6, wall: steel, roof: 0x525a60, dw: 5, doorH: 3.8, windows: false, mat: MAT_METAL, roofH: 1.1 });
    this.house(o.x + 24, o.z + 12, 12, 16, Math.PI / 2, { h: 5.5, wall: steel2, roof: 0x525a60, dw: 5, doorH: 3.8, windows: false, mat: MAT_METAL, roofH: 1.1 });
    for (const [tx, tz] of [[o.x + 14, o.z + 30], [o.x + 23, o.z + 32]]) {
      const ty = this.h(tx, tz);
      this.cyl(tx, ty - 0.3, tz, 3.2, 5.8, 0xd5d7d2, true, MAT_METAL);
      this.acc(tx, tz).prim(UNIT.cyl, tx, ty + 5.6, tz, 6.6, 0.2, 6.6, 0xa9453a);
      this.nav.blockRect(tx, tz, 3.2, 3.2, 0);
    }
    const sx = o.x + 4, sz = o.z + 34, sy = this.h(sx, sz);
    this.cyl(sx, sy - 0.3, sz, 1.3, 24.3, 0x9a5846, true, MAT_STONE);
    this.acc(sx, sz).prim(UNIT.cyl, sx, sy + 20, sz, 2.8, 1.2, 2.8, 0xdedad0);
    this.acc(sx, sz).prim(UNIT.cyl, sx, sy + 23.6, sz, 2.9, 0.6, 2.9, 0x4a4644);
    this.smokers.push({ x: sx, y: sy + 24.5, z: sz, kind: 'stack' });
    this.nav.blockRect(sx, sz, 1.4, 1.4, 0);
    this.container(o.x + 14, o.z - 26, 0.2, 0x3d6f8e);
    this.container(o.x + 17.2, o.z - 25.2, 0.2, 0xa9453a);
    this.container(o.x + 15.6, o.z - 25.6, 0.25, 0xc49a3a, 1);
    this.container(o.x + 11, o.z - 16, 1.4, 0x4f7a55);
    this.container(o.x - 6, o.z + 22, 1.62, 0x7d5a8a);
    // pipe rack
    const py = this.h(o.x - 10, o.z + 10);
    for (let i = 0; i < 3; i++) this.box(o.x - 16 + i * 6, py, o.z + 11, 0.25, 2.6, 0.25, 0, METAL, true, MAT_METAL);
    this.acc(o.x - 10, o.z + 11).prim(UNIT.cyl, o.x - 10, py + 2.5, o.z + 11, 0.5, 14, 0.5, 0xc4b03a, 0, 0, Math.PI / 2);
    this.acc(o.x - 10, o.z + 11).prim(UNIT.cyl, o.x - 10, py + 1.9, o.z + 11, 0.36, 14, 0.36, 0x9aa0a4, 0, 0, Math.PI / 2);
    this.barrier(o.x - 8, o.z - 20, 0.1);
    this.barrier(o.x - 4, o.z - 21, -0.1);
    this.barrier(o.x + 4, o.z + 14, 1.4);
    this.barrels(o.x + 8, o.z + 4, 4);
    this.crates(o.x - 9, o.z + 2, 4);
    this.crates(o.x + 9, o.z - 9, 3);
    this.sandbags(o.x - 16, o.z - 22, o.x - 26, o.z - 19);
    this.flagpole(o.x - 2, o.z - 4, null);
  }

  private prop(p: Prop) {
    const yaw = p.yaw ?? 0, x2 = p.x2 ?? p.x, z2 = p.z2 ?? p.z;
    switch (p.k) {
      case 'tower': this.tower(p.x, p.z, yaw); break;
      case 'wreck': this.wreck(p.x, p.z, yaw); break;
      case 'checkpoint': this.checkpoint(p.x, p.z, yaw); break;
      case 'house': this.house(p.x, p.z, p.w ?? 7, p.d ?? 6, yaw, p.s ? { h: p.s, windows: p.s < 4 } : {}); break;
      case 'ruin': this.house(p.x, p.z, p.w ?? 7, p.d ?? 6, yaw, { ruin: true }); break;
      case 'wall': this.stoneWall(p.x, p.z, x2, z2); break;
      case 'fence': this.fence(p.x, p.z, x2, z2); break;
      case 'sandbags': this.sandbags(p.x, p.z, x2, z2); break;
      case 'crates': this.crates(p.x, p.z, p.s ?? 3); break;
      case 'barrels': this.barrels(p.x, p.z, p.s ?? 3); break;
      case 'container': this.container(p.x, p.z, yaw, this.pick([0x3d6f8e, 0xa9453a, 0xc49a3a, 0x4f7a55, 0x7d5a8a]), p.s ?? 0); break;
      case 'tent': this.tent(p.x, p.z, yaw, 0x8a8468); break;
      case 'barrier': this.barrier(p.x, p.z, yaw); break;
      case 'rocks': this.rockClusters.push([p.x, p.z]); break;
    }
  }
  private rockClusters: number[][] = [];

  /** Sandbagged position: tents, a watchtower and supplies. */
  private buildOutpost(o: ObjectiveDef) {
    for (let i = 0; i < 6; i++) {
      if (i === 1 || i === 4) continue; // two gaps
      const a0 = (i / 6) * Math.PI * 2 + 0.2, a1 = a0 + 0.8;
      this.sandbags(o.x + Math.cos(a0) * 16, o.z + Math.sin(a0) * 16, o.x + Math.cos(a1) * 16, o.z + Math.sin(a1) * 16);
    }
    this.tent(o.x - 7, o.z - 6, 0.4, 0x8a8468);
    this.tent(o.x + 8, o.z + 5, 1.8, 0x8a8468);
    this.tower(o.x + 10, o.z - 11, 0.3);
    this.crates(o.x - 4, o.z + 7, 4);
    this.barrels(o.x + 3, o.z - 8, 3);
    this.house(o.x - 12, o.z + 12, 5.5, 4.5, 2.2, { h: 2.7, roofH: 0.5, windows: false });
    this.flagpole(o.x, o.z, null);
  }

  /** Walled yard with a gate on two sides and a few buildings inside. */
  private buildCompound(o: ObjectiveDef) {
    const R = 21, wall = this.pick(MAP.buildings.walls);
    for (const s of [-1, 1]) {
      this.stoneWall(o.x - R, o.z + s * R, o.x - 4, o.z + s * R, 2.2);
      this.stoneWall(o.x + 4, o.z + s * R, o.x + R, o.z + s * R, 2.2);
      this.stoneWall(o.x + s * R, o.z - R, o.x + s * R, o.z - 5, 2.2);
      this.stoneWall(o.x + s * R, o.z + 5, o.x + s * R, o.z + R, 2.2);
    }
    this.house(o.x - 11, o.z - 11, 8, 7, 0, { wall, h: 3.4 });
    this.house(o.x + 11, o.z - 10, 7, 8, Math.PI / 2, { wall, h: 3 });
    this.house(o.x + 10, o.z + 11, 8, 6.5, Math.PI, { wall, h: 4.4, windows: false });
    this.house(o.x - 11, o.z + 11, 6, 6, -Math.PI / 2, { ruin: true, wall });
    this.tower(o.x - 26, o.z - 26, 0.2);
    this.crates(o.x + 2, o.z + 3, 4);
    this.barrels(o.x - 3, o.z - 4, 3);
    this.sandbags(o.x - 8, o.z + R + 5, o.x + 8, o.z + R + 5);
    this.sandbags(o.x - 8, o.z - R - 5, o.x + 8, o.z - R - 5);
    this.flagpole(o.x + 1, o.z - 1, null);
  }

  /** City blocks: tall buildings on a street grid around a small square. */
  private buildBlocks(o: ObjectiveDef) {
    for (let gx = -1; gx <= 1; gx++) for (let gz = -1; gz <= 1; gz++) {
      if (!gx && !gz) continue;
      const x = o.x + gx * 27 + this.r(-1.5, 1.5), z = o.z + gz * 27 + this.r(-1.5, 1.5);
      if (roadDist(x, z) < 9.5) continue;
      const tall = this.rng() < 0.6;
      this.house(x, z, this.r(13, 17), this.r(12, 16), yawTo(o.x - x, o.z - z) + (gx && gz ? Math.PI / 4 : 0) * 0, { h: tall ? this.r(9, 15) : this.r(4.5, 6), ruin: this.rng() < 0.18, dw: 2.2, doorH: 2.6, windows: !tall, roofH: 0.4 });
    }
    this.barrier(o.x - 9, o.z - 5, 0.3); this.barrier(o.x + 8, o.z + 6, -0.2); this.barrier(o.x + 4, o.z - 10, 1.3);
    this.wreck(o.x - 6, o.z + 9, 0.8);
    this.container(o.x + 12, o.z - 3, 0.1, 0x3d6f8e);
    this.crates(o.x - 3, o.z - 2, 4);
    this.barrels(o.x + 5, o.z + 2, 3);
    this.sandbags(o.x - 13, o.z + 2, o.x - 11, o.z + 10);
    this.sandbags(o.x + 2, o.z + 12, o.x + 10, o.z + 13);
    this.flagpole(o.x, o.z, null);
  }

  /** Broken walls and roofless shells. */
  private buildRuins(o: ObjectiveDef) {
    const wall = this.pick(MAP.buildings.walls);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.4, rad = 13 + (i % 2) * 8;
      const x = o.x + Math.cos(a) * rad, z = o.z + Math.sin(a) * rad;
      if (roadDist(x, z) < 6) continue;
      this.house(x, z, this.r(6, 9), this.r(5.5, 8), a + 1.2, { ruin: true, wall, h: this.r(3, 4.6) });
    }
    this.stoneWall(o.x - 26, o.z - 8, o.x - 26, o.z + 10, 1.6);
    this.stoneWall(o.x + 6, o.z + 26, o.x + 22, o.z + 22, 1.6);
    this.stoneWall(o.x - 8, o.z - 27, o.x + 10, o.z - 25, 1.6);
    this.cyl(o.x + 3, this.h(o.x + 3, o.z + 2) - 0.2, o.z + 2, 0.7, 4.2, 0xc8bda2, true, MAT_STONE);
    this.cyl(o.x - 4, this.h(o.x - 4, o.z - 3) - 0.2, o.z - 3, 0.7, 2.6, 0xc8bda2, true, MAT_STONE);
    this.crates(o.x + 6, o.z - 6, 3);
    this.sandbags(o.x - 10, o.z + 8, o.x - 3, o.z + 11);
    this.flagpole(o.x, o.z + 4, null);
  }

  private buildSite(o: ObjectiveDef) {
    switch (o.site) {
      case 'farm': this.buildFarm(o); break;
      case 'radio': this.buildRadio(o); break;
      case 'village': this.buildVillage(o); break;
      case 'bridge': this.buildBridge(); break;
      case 'depot': this.buildDepot(o); break;
      case 'compound': this.buildCompound(o); break;
      case 'blocks': this.buildBlocks(o); break;
      case 'ruins': this.buildRuins(o); break;
      default: this.buildOutpost(o);
    }
  }

  /** City fabric: buildings line every street, leaving the roads and sites clear. */
  private buildUrban(step: number) {
    const L = MAP_HALF - 24;
    for (let gz = -L; gz <= L; gz += step) for (let gx = -L; gx <= L; gx += step) {
      const ix = Math.round(gx), iz = Math.round(gz);
      const x = gx + (hash2(ix, iz, 21) - 0.5) * 4, z = gz + (hash2(ix, iz, 22) - 0.5) * 4;
      const rd = roadDist(x, z);
      if (rd < 17 || rd > 50 || siteDist(x, z) < 6 || hash2(ix, iz, 23) < 0.18) continue;
      if (this.h(x, z) < 1.2 || this.nav.isBlocked(x, z)) continue;
      const tall = hash2(ix, iz, 24);
      const w = 10 + hash2(ix, iz, 25) * 5, d = 10 + hash2(ix, iz, 26) * 5;
      this.house(x, z, w, d, Math.round(hash2(ix, iz, 27) * 4) * (Math.PI / 2), { h: tall < 0.35 ? 4 + tall * 4 : 7 + tall * 9, ruin: hash2(ix, iz, 28) < 0.1, dw: 2.2, doorH: 2.6, windows: tall < 0.35, roofH: 0.4 });
    }
  }

  private buildMisc() {
    if (MAP.buildings.urban) { this.buildUrban(MAP.buildings.urban); this.streetProps(); }
    for (const p of MAP.props) this.prop(p);
    // sandbag lips + supply clutter along trenches
    for (const tr of TRENCHES) {
      for (let i = 0; i < tr.length - 1; i++) {
        const [x1, z1] = tr[i], [x2, z2] = tr[i + 1];
        const dx = x2 - x1, dz = z2 - z1, l = Math.hypot(dx, dz);
        const sideToCentre = Math.sign((0 - (x1 + x2) / 2) * (-dz) + (-10 - (z1 + z2) / 2) * dx) || 1;
        const nx = (-dz / l) * 3.9 * sideToCentre, nz = (dx / l) * 3.9 * sideToCentre;
        this.sandbags(x1 + dx * 0.08 + nx, z1 + dz * 0.08 + nz, x1 + dx * 0.45 + nx, z1 + dz * 0.45 + nz);
        this.sandbags(x1 + dx * 0.6 + nx, z1 + dz * 0.6 + nz, x1 + dx * 0.95 + nx, z1 + dz * 0.95 + nz);
      }
      this.crates(tr[1][0] + 2, tr[1][1] - 6, 2);
    }
    if (MAP.vegetation.hay) for (const f of FIELDS) for (let i = 0; i < 3; i++) {
      const hx = this.r(f[0] + 4, f[1] - 4), hz = this.r(f[2] + 4, f[3] - 4);
      this.addInst('hay', hx, this.h(hx, hz), hz, this.r(0.9, 1.15), 1, this.r(0, 6), 1, 1, 1);
      this.col.addCyl(hx, hz, 0.75, this.h(hx, hz) - 0.2, this.h(hx, hz) + 1.35, MAT_WOOD);
    }
  }

  // ---------------------------------------------------------------- vegetation / scatter

  private addInst(type: string, x: number, y: number, z: number, s: number, sy: number, ry: number, r: number, g: number, b: number) {
    this.inst[type].push(x, y, z, s, sy, ry, r, g, b);
  }

  private scatter() {
    const t = this.terrain, V = MAP.vegetation, vt = V.tint, rt = V.rockTint ?? [1, 1, 1];
    const R = WORLD_HALF - 14;
    for (let gz = -R; gz < R; gz += 6.5) for (let gx = -R; gx < R; gx += 6.5) {
      const ix = Math.round(gx * 10), iz = Math.round(gz * 10);
      const x = gx + (hash2(ix, iz, 1) - 0.5) * 6, z = gz + (hash2(ix, iz, 2) - 0.5) * 6;
      const outside = Math.abs(x) > MAP_HALF || Math.abs(z) > MAP_HALF;
      const m = forestMask(x, z);
      const lone = hash2(ix, iz, 3) < V.lone;
      let grove = 0;
      if (MAP.groves) for (const gv of MAP.groves) if (Math.hypot(x - gv.x, z - gv.z) < gv.r) grove = gv.clear ? -1 : 1;
      if (grove < 0) continue;
      if (!(m > (outside ? V.forest - 0.065 : V.forest) || lone || (grove > 0 && hash2(ix, iz, 5) < 0.8))) continue;
      if (outside && hash2(ix, iz, 9) < 0.45) continue;
      if (!t.isWild(x, z) || trenchDist(x, z) < 6) continue;
      const y = t.heightAt(x, z);
      if (y < WATER_Y + 0.8 || y > 46) continue;
      const pine = vnoise(x * 0.012, z * 0.012, 90) + (hash2(ix, iz, 4) - 0.5) * 0.3 > 0.5;
      const s = 0.85 + hash2(ix, iz, 5) * 0.75;
      const tint = 0.82 + hash2(ix, iz, 6) * 0.36;
      const warm = !pine && hash2(ix, iz, 7) < 0.14;
      const kind = pine ? V.treeA : V.treeB;
      if (kind === 'cactus' && hash2(ix, iz, 11) < 0.5) continue;
      this.addInst(kind, x, y - 0.25, z, s, s * (0.9 + hash2(ix, iz, 8) * 0.3), hash2(ix, iz, 10) * 6.28,
        warm ? 1.5 * tint : tint, warm ? 1.0 * tint : tint, warm ? 0.55 * tint : tint);
      if (!outside) this.col.addCyl(x, z, (kind === 'cactus' ? 0.4 : 0.28) * s, y - 0.5, y + (kind === 'cactus' ? 2.6 : 4.5) * s, MAT_WOOD);
    }
    // rocks: authored clusters plus random singles
    const clusters = this.rockClusters;
    const rock = (x: number, z: number, s: number) => {
      if (!t.isWild(x, z) || this.nav.isBlocked(x, z)) return;
      const y = t.heightAt(x, z);
      const sy = this.r(0.6, 1.1);
      const g = this.r(0.85, 1.1);
      this.addInst('rock', x, y - s * 0.12, z, s, sy, this.r(0, 6.28), g * rt[0], g * rt[1], g * rt[2] * this.r(0.95, 1.02));
      this.col.addCyl(x, z, s * 0.42, y - 1, y + s * sy * 0.42, MAT_STONE);
      if (s > 3.2) this.nav.blockRect(x, z, s * 0.3, s * 0.3, 0, false);
    };
    for (const [cx, cz] of clusters) {
      const n = 4 + ((this.rng() * 4) | 0);
      for (let i = 0; i < n; i++) rock(cx + this.r(-9, 9), cz + this.r(-9, 9), this.r(1.4, 5.2));
    }
    for (let i = 0; i < V.rocks; i++) rock(this.r(-295, 295), this.r(-295, 295), this.r(0.8, 2.6));
    for (let i = 0; i < (MAP.terrain.river ? 60 : 0); i++) {
      const z = this.r(-295, 295), x = riverX(z) + (this.rng() < 0.5 ? -1 : 1) * this.r(7, 15);
      const y = t.heightAt(x, z), s = this.r(0.6, 1.8), g = this.r(0.8, 1.0);
      if (Math.abs(z - BRIDGE.z) < 8) continue;
      this.addInst('rock', x, y - s * 0.15, z, s, 0.7, this.r(0, 6), g, g, g);
    }
    for (let i = 0; i < V.bushes; i++) {
      const x = this.r(-298, 298), z = this.r(-298, 298);
      if (!t.isWild(x, z) || this.nav.isBlocked(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 0.9) continue;
      const g = this.r(0.8, 1.25);
      this.addInst('bush', x, y - 0.1, z, this.r(0.8, 1.7), this.r(0.8, 1.2), this.r(0, 6), g * vt[0], g * vt[1], g * 0.9 * vt[2]);
    }
    for (let i = 0; i < V.grass; i++) {
      const x = this.r(-298, 298), z = this.r(-298, 298);
      if (!t.isWild(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 0.9) continue;
      const g = this.r(0.8, 1.3);
      this.addInst('grass', x, y - 0.03, z, this.r(0.9, 1.9), this.r(0.8, 1.5), this.r(0, 6), g * vt[0], g * 1.02 * vt[1], g * 0.8 * vt[2]);
    }
  }

  private protos(): Record<string, THREE.BufferGeometry> {
    const pine = new GeoAcc();
    pine.prim(UNIT.cyl6, 0, 1, 0, 0.36, 2.2, 0.36, 0x5b4630);
    pine.prim(UNIT.cone, 0, 2.9, 0, 3.3, 2.8, 3.3, 0x2f5a33).prim(UNIT.cone, 0, 4.45, 0, 2.5, 2.4, 2.5, 0x356338).prim(UNIT.cone, 0, 5.75, 0, 1.7, 2.0, 1.7, 0x3d6f3e);
    const broad = new GeoAcc();
    broad.prim(UNIT.cyl6, 0, 1.3, 0, 0.44, 2.8, 0.44, 0x5e4a34);
    broad.prim(UNIT.ico, 0, 4.0, 0, 3.7, 3.1, 3.7, 0x5f8a3a).prim(UNIT.ico, 1.15, 3.3, 0.4, 2.3, 2.0, 2.3, 0x55803a, 0.4, 1).prim(UNIT.ico, -0.95, 3.5, -0.6, 2.5, 2.1, 2.5, 0x6a9440, 0.2, 2);
    const rg = UNIT.ico1.clone();
    const P = rg.attributes.position;
    for (let i = 0; i < P.count; i++) {
      const x = P.getX(i), y = P.getY(i), z = P.getZ(i);
      const k = 0.78 + hash2(Math.round(x * 50) + Math.round(y * 50) * 131, Math.round(z * 50), 5) * 0.5;
      P.setXYZ(i, x * k, Math.max(-0.3, y * k), z * k);
    }
    rg.computeVertexNormals();
    const rock = new GeoAcc().add(rg, new THREE.Matrix4(), 0x8d877c, 0.35);
    const bush = new GeoAcc().prim(UNIT.ico, 0, 0.45, 0, 1.6, 1.05, 1.6, 0x4f7a35).prim(UNIT.ico, 0.55, 0.35, 0.3, 1.0, 0.8, 1.0, 0x5b8a3c, 0, 1);
    const grass = new GeoAcc().prim(UNIT.cone4, 0, 0.3, 0, 0.2, 0.62, 0.2, 0x7fa046).prim(UNIT.cone4, 0.16, 0.22, 0.1, 0.15, 0.46, 0.15, 0x8aab4c, 0.2, 0, 0.2).prim(UNIT.cone4, -0.13, 0.25, -0.1, 0.16, 0.5, 0.16, 0x759a40, -0.2, 0, -0.15);
    const hay = new GeoAcc().prim(UNIT.cyl, 0, 0.7, 0, 1.4, 1.35, 1.4, 0xc9b25c, 0, 0, Math.PI / 2, 0.1);
    const snowpine = new GeoAcc();
    snowpine.prim(UNIT.cyl6, 0, 1, 0, 0.36, 2.2, 0.36, 0x4d3c2c);
    snowpine.prim(UNIT.cone, 0, 2.9, 0, 3.3, 2.8, 3.3, 0x3f6a4c).prim(UNIT.cone, 0, 3.25, 0, 2.9, 2.3, 2.9, 0xeef3f6).prim(UNIT.cone, 0, 4.45, 0, 2.5, 2.4, 2.5, 0x4a7556).prim(UNIT.cone, 0, 4.8, 0, 2.1, 1.9, 2.1, 0xf4f8fa).prim(UNIT.cone, 0, 5.9, 0, 1.6, 1.9, 1.6, 0xffffff);
    const palm = new GeoAcc();
    palm.prim(UNIT.cyl6, 0.15, 1.5, 0, 0.3, 3.1, 0.3, 0x8a7350, 0, 0, -0.09).prim(UNIT.cyl6, 0.45, 4.3, 0, 0.26, 2.8, 0.26, 0x7d6848, 0, 0, -0.13);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; palm.prim(UNIT.cone4, 0.6 + Math.cos(a) * 1.25, 5.55, Math.sin(a) * 1.25, 0.95, 2.9, 0.2, i % 2 ? 0x3f8a3c : 0x4f9a40, 0, -a, 1.25); }
    palm.prim(UNIT.ico, 0.6, 5.6, 0, 0.7, 0.6, 0.7, 0x5a4a30);
    const cactus = new GeoAcc();
    cactus.prim(UNIT.cyl6, 0, 1.3, 0, 0.5, 2.6, 0.5, 0x5f8a4a).prim(UNIT.cyl6, 0.55, 1.5, 0, 0.26, 0.9, 0.26, 0x578244).prim(UNIT.cyl6, 0.42, 1.2, 0, 0.26, 0.5, 0.26, 0x578244, 0, 0, 1.57).prim(UNIT.cyl6, -0.5, 1.9, 0, 0.24, 0.8, 0.24, 0x66924e).prim(UNIT.cyl6, -0.38, 1.6, 0, 0.24, 0.45, 0.24, 0x66924e, 0, 0, 1.57);
    const dead = new GeoAcc();
    dead.prim(UNIT.cyl6, 0, 1.6, 0, 0.34, 3.4, 0.34, 0x4a4038).prim(UNIT.cyl6, 0.55, 3.5, 0, 0.14, 1.9, 0.14, 0x4a4038, 0, 0, -0.75).prim(UNIT.cyl6, -0.5, 3.1, 0.2, 0.13, 1.6, 0.13, 0x554a40, 0.3, 0, 0.8).prim(UNIT.cyl6, 0.1, 4.2, -0.3, 0.1, 1.5, 0.1, 0x4a4038, -0.4, 0, 0.15);
    const flower = new GeoAcc();
    for (const [fx, fz, fh] of [[0, 0, 0.34], [0.2, 0.12, 0.26], [-0.16, 0.18, 0.3]]) flower.prim(UNIT.cone4, fx, fh / 2, fz, 0.05, fh, 0.05, 0x3f6a2e).prim(UNIT.cone4, fx, fh + 0.03, fz, 0.16, 0.1, 0.16, 0x8a8a8a, Math.PI, fx * 9);
    const pebble = new GeoAcc().prim(UNIT.ico, 0, 0.1, 0, 1, 0.6, 0.8, 0x8d877c, 0.3, 0.4).prim(UNIT.ico, 0.7, 0.05, 0.3, 0.6, 0.4, 0.5, 0x857f74, 0, 1.2);
    const reed = new GeoAcc();
    for (let i = 0; i < 6; i++) { const a = i * 1.05, rr = 0.1 + (i % 3) * 0.09; reed.prim(UNIT.cone4, Math.cos(a) * rr, 0.6 + (i % 2) * 0.2, Math.sin(a) * rr, 0.07, 1.2 + (i % 2) * 0.4, 0.07, i % 2 ? 0x7f9a4a : 0x6c8a42, (i - 2.5) * 0.05, 0, (i % 3 - 1) * 0.08); }
    reed.prim(UNIT.cyl6, 0.1, 1.25, 0.02, 0.07, 0.26, 0.07, 0x5a4630);
    const stump = new GeoAcc().prim(UNIT.cyl6, 0, 0.25, 0, 0.62, 0.6, 0.62, 0x5b4630).prim(UNIT.cyl6, 0, 0.56, 0, 0.54, 0.04, 0.54, 0xb89a6a).prim(UNIT.cone4, 0.34, 0.1, 0.1, 0.3, 0.3, 0.3, 0x4f3d2a, 0, 0.6, -1.1);
    const log = new GeoAcc().prim(UNIT.cyl6, 0, 0.2, 0, 0.44, 3.4, 0.44, 0x5e4a34, 0, 0, Math.PI / 2).prim(UNIT.cyl6, 1.72, 0.2, 0, 0.4, 0.04, 0.4, 0xb89a6a, 0, 0, Math.PI / 2).prim(UNIT.cyl6, -0.5, 0.42, 0.1, 0.12, 0.7, 0.12, 0x4f3d2a, 0.5, 0, 0.3);
    return { pebble: pebble.build(), flower: flower.build(), reed: reed.build(), stump: stump.build(), log: log.build(), snowpine: snowpine.build(), palm: palm.build(), cactus: cactus.build(), dead: dead.build(), pine: pine.build(), broad: broad.build(), rock: rock.build(), bush: bush.build(), grass: grass.build(), hay: hay.build() };
  }

  private buildInstances() {
    const protos = this.protos();
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
    const SECT = 160, SN = 5;
    for (const type of Object.keys(this.inst)) {
      const data = this.inst[type];
      const groups = new Map<number, number[]>();
      for (let i = 0; i < data.length; i += 9) {
        const k = Math.min(SN - 1, Math.floor((data[i] + WORLD_HALF) / SECT)) * SN + Math.min(SN - 1, Math.floor((data[i + 2] + WORLD_HALF) / SECT));
        let g = groups.get(k);
        if (!g) groups.set(k, (g = []));
        g.push(i);
      }
      for (const idx of groups.values()) {
        const soft = type === 'grass' || type === 'bush' || type === 'flower' || type === 'reed' || type === 'pebble';
        const mesh = new THREE.InstancedMesh(protos[type], type === 'rock' || type === 'pebble' || type === 'hay' || type === 'stump' || type === 'log' || type === 'cactus' ? worldMat : foliageMat, idx.length);
        for (let j = 0; j < idx.length; j++) {
          const i = idx[j];
          q.setFromEuler(e.set(0, data[i + 5], 0));
          m.compose(p.set(data[i], data[i + 1], data[i + 2]), q, s.set(data[i + 3], data[i + 3] * data[i + 4], data[i + 3]));
          mesh.setMatrixAt(j, m);
          mesh.setColorAt(j, c.setRGB(data[i + 6], data[i + 7], data[i + 8]));
        }
        mesh.instanceMatrix.needsUpdate = true;
        mesh.computeBoundingSphere();
        mesh.computeBoundingBox();
        mesh.castShadow = !soft;
        mesh.receiveShadow = type === 'rock' || type === 'hay' || type === 'log';
        mesh.matrixAutoUpdate = false;
        this.group.add(mesh);
        if (type === 'grass' || type === 'flower' || type === 'reed' || type === 'pebble') this.grass.push(mesh);
      }
    }
  }

  /** Remove everything this builder added to the scene and free its GPU buffers. */
  dispose() {
    this.group.removeFromParent();
    release(this.group);
    this.shoreTex?.dispose();
    this.group.traverse((o) => { const m = o as THREE.Mesh; m.geometry?.dispose(); if (m === this.water) (m.material as THREE.Material).dispose(); });
  }

  build() {
    // water costs for navigation first, then structures
    for (let z = -MAP_HALF + 2; z < MAP_HALF; z += 4) for (let x = -MAP_HALF + 2; x < MAP_HALF; x += 4) {
      const hh = this.terrain.heightAt(x, z);
      if (hh < -0.6) this.nav.setCost(x, z, 3.2);
      else if (hh < -0.1) this.nav.setCost(x, z, 1.6);
      else if (roadDist(x, z) < 4) this.nav.setCost(x, z, 0.8);
    }
    if (BRIDGE.on) for (let x = BRIDGE.x - BRIDGE.half; x <= BRIDGE.x + BRIDGE.half; x += 2) this.nav.setCost(x, BRIDGE.z, 0.7);
    this.buildHQ(0);
    this.buildHQ(1);
    for (const o of OBJ_DEFS) this.buildSite(o);
    this.buildMisc();
    this.scatter();
    this.clutter();
    this.placeVehicles(0);
    this.placeVehicles(1);
    for (const s of MAP.spawns ?? []) if ((VEHICLE_SPECS as Record<string, unknown>)[s.type] && (s.team === 0 || s.team === 1)) this.vehicleSpawns.push({ team: s.team, type: s.type, x: s.x, z: s.z, yaw: s.yaw });
    for (const acc of this.buckets.values()) {
      if (!acc.vertexCount) continue;
      const mesh = new THREE.Mesh(acc.build(), worldMat);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      this.group.add(mesh);
    }
    this.buildInstances();
    // terrain depth below the water line, baked for shore foam and depth colouring
    const SN = 256, sd = new Uint8Array(SN * SN * 4);
    for (let j = 0; j < SN; j++) for (let i = 0; i < SN; i++) {
      const wx = ((i + 0.5) / SN - 0.5) * WORLD_HALF * 2, wz = ((j + 0.5) / SN - 0.5) * WORLD_HALF * 2;
      const v = Math.max(0, Math.min(255, Math.round(((WATER_Y - this.h(wx, wz)) / 3.2) * 255)));
      const k = (j * SN + i) * 4;
      sd[k] = sd[k + 1] = sd[k + 2] = v; sd[k + 3] = 255;
    }
    this.shoreTex = new THREE.DataTexture(sd, SN, SN, THREE.RGBAFormat);
    this.shoreTex.magFilter = this.shoreTex.minFilter = THREE.LinearFilter;
    this.shoreTex.needsUpdate = true;
    LOOK.waterCol.value.set(MAP.water.color); LOOK.waterAlpha.value = MAP.water.opacity;
    const wm = makeWater(this.shoreTex, WORLD_HALF);
    this.water = new THREE.Mesh(new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2), wm);
    this.water.rotation.x = -Math.PI / 2;
    this.water.position.y = WATER_Y;
    this.group.add(this.water);
  }
}
