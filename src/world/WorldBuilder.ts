import { worldMat, foliageMat, makeWater, LOOK } from '../render/Look';
import * as THREE from 'three/webgpu';
import { DynamicWorld } from './Dynamic';
import type { Collider } from './Colliders';
import { mulberry32, hash2, vnoise, yawTo } from '../core/math';
import { CULTURE } from '../render/creatures/Culture';
import { TEAMS } from '../config';
import { Terrain } from './Terrain';
import { ColliderWorld, MAT_STONE, MAT_WOOD, MAT_METAL, MAT_SAND } from './Colliders';
import { NavGrid } from './NavGrid';
import { GeoAcc, UNIT, sharedMat, release } from './Geo';
import { sideSign, MAP, HQ, OBJ_DEFS, BRIDGE, MAP_HALF, WORLD_HALF, WATER_Y, TRENCHES, FIELDS, siteDist, forestMask, roadDist, trenchDist, riverX, type ObjectiveDef } from './Layout';
import type { Prop, VehicleKind } from './MapDef';
import { VEHICLE_SPECS } from '../sim/Vehicle';
import { rock as woodRock, grassTuft as woodGrass, grassThin } from '../render/creatures/Woodland';
import { VegLod, type VegLevels } from '../render/VegLod';
import { mountainRanges } from './Ranges';
import { fir as alpineFir, valleyPine } from './Conifer';
import { shade, tri, type V3 } from '../render/creatures/Sculpt';
import { campDetails } from './CampDetails';

export interface VehicleSpawn { team: number; type: VehicleKind; x: number; z: number; yaw: number; }
export interface Smoker { x: number; y: number; z: number; kind: 'stack' | 'wreck' | 'steam'; }
export interface FlagView { mesh: THREE.Mesh; mat: THREE.MeshLambertMaterial; baseY: number; }

const WOOD = 0x7a5c3c, WOOD_D = 0x5e4630, CONCRETE = 0x9a9a96, SANDBAG = 0xb5a57a, SANDBAG_D = 0xa39369, METAL = 0x6f7a80;

// HDR glass shares the static world batch. See the emission mask in Look.surface.
const LAMP_GLASS = new THREE.Color(2.8,1.52,0.39);

interface HouseOpts { gallery?: boolean; h?: number; wall?: number; roof?: number; ruin?: boolean; dw?: number; doorH?: number; windows?: boolean; mat?: number; roofH?: number; }

/** Procedurally dresses the handcrafted layout: buildings, cover, vegetation. Registers colliders + nav blockers. */
/** Parking bays in front of a headquarters, nearest first (x is towards the front line). */
const BAYS: [number, number][] = [[3, -9], [3, -15], [4, 14], [12, 7.5], [40, -16], [42, 14], [50, -30], [54, 30], [66, 0], [36, 0], [48, -6], [48, 7], [60, -14], [60, 15], [72, -8], [72, 9], [80, 0], [34, -28], [34, 28], [84, -18], [84, 18], [92, 0]];

export class WorldBuilder {
  private buckets = new Map<number, GeoAcc>();
  private inst: Record<string, number[]> = { pine: [], broad: [], snowpine: [], palm: [], cactus: [], dead: [], fir: [], olive: [], cypress: [], jungle: [], rock: [], bush: [], grass: [], hay: [], pebble: [], flower: [], reed: [], stump: [], log: [] };
  /** second random stream for decoration only, so adding detail never moves gameplay objects */
  private drng: () => number;
  private group = new THREE.Group();
  /** the static scenery: its direct children are what the distance culler shows and hides */
  get scenery() { return this.group; }
  private rng: () => number;
  smokers: Smoker[] = [];
  flags: FlagView[] = [];
  blink: THREE.Mesh | null = null;
  grass: THREE.Object3D[] = [];
  /** Distance levels for trees and ground cover. */
  veg = new VegLod();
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
    const k = Math.floor((x + WORLD_HALF) / 100) * 64 + Math.floor((z + WORLD_HALF) / 100);
    let a = this.buckets.get(k);
    if (!a) this.buckets.set(k, (a = new GeoAcc()));
    return a;
  }

  /** Box with its base at y. */
  box(x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, color: number | THREE.Color, collide = true, mat = MAT_STONE) {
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
      // Decorative timber and canvas seams in the local vertical plane.
      beam: (ax: number, ay: number, bx: number, by: number, lz: number, size: number, color: number) => {
        const [wx, wz] = w((ax + bx) / 2, lz);
        this.acc(wx, wz).box(wx, y0 + (ay + by) / 2, wz, Math.hypot(bx-ax, by-ay), size, size, color, 0, yaw, Math.atan2(by-ay, bx-ax));
      },
      banner: (lx: number, ly: number, lz: number, scale: number, color: number) => {
        const [wx, wz] = w(lx, lz), acc = this.acc(wx, wz);
        const point = (u: number, v: number, depth: number): V3 =>
          [wx + scale * (u*c + depth*s), y0 + ly - v*scale, wz + scale * (depth*c - u*s)];
        acc.box(wx, y0 + ly, wz, scale * 1.32, 0.08, 0.08, 0xb58749, 0, yaw);
        for (const side of [-1, 1]) {
          const face = (a: number[], b: number[], d: number[], col: number, layer = 0) => {
            const p = ([u,v]: number[]) => point(u,v,side * (0.006 + layer));
            tri(acc, p(a), p(side > 0 ? d : b), p(side > 0 ? b : d), col);
          };
          for (const sign of [-1, 1]) {
            const edge = sign * 0.53, cloth = sign === 1 ? color : shade(color, 0.78);
            const p = [0,0], q = [0,1.37], r = [edge,1.06], t = [edge,0];
            face(p, sign > 0 ? t : q, r, cloth);
            face(p, r, sign > 0 ? q : t, cloth);
          }
          const gold = 0xffca64;
          face([-0.36,0.54], [0.36,0.54], [0,1.03], gold, 0.013);
          face([-0.34,0.23], [-0.05,0.56], [-0.29,0.61], gold, 0.014);
          face([0.34,0.23], [0.29,0.61], [0.05,0.56], gold, 0.014);
          face([-0.22,0.61], [-0.07,0.68], [-0.13,0.71], color, 0.022);
          face([0.22,0.61], [0.13,0.71], [0.07,0.68], color, 0.022);
        }
      },
      box: (lx: number, ly: number, lz: number, sx: number, sy: number, sz: number, color: number | THREE.Color, collide = true, mat = MAT_STONE, dyaw = 0) => {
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
    const workshop=mat===MAT_METAL && dw>2.2 && !ruin;
    let foundation=0.8;
    if(workshop){
      for(const side of [-1,1])for(const u of [-w/2,0,w/2]){
        foundation=Math.max(foundation,f.y0-this.h(...f.w(u,side*d/2))+0.35);
        f.box(side*4.6,2.62,-1.48,0.245,0.43,0.37,LAMP_GLASS,false);
        f.box(side*4.6,2.5,-1.43,0.52,0.1,0.52,WOOD_D,false);
      }
      // A downhill loading bay needs actual treads. A visual slab alone can
      // leave arriving soldiers walking below the floor through a new opening.
      for(const side of [-1,1]){
        const clear=side===1?Math.min(w*0.55,3.6):dw;
        for(let i=1;i<=12;i++){
          const z=side*(d/2+0.2+0.52*(i-0.5)), top=0.06-i*0.37;
          const grade=this.h(...f.w(0,z+side*0.66))-f.y0;
          if(grade>=top)break;
          const foot=grade-0.36;
          f.box(0,foot,z,clear,top-foot,0.52,i%2?0x79756b:0x928779,true,MAT_STONE);
        }
      }
    }
    f.box(0, -foundation, 0, w + 0.4, foundation+0.06, d + 0.4, 0x77726a, workshop);
    f.box(0, 0.02, 0, w - 0.2, 0.05, d - 0.2, 0x6f6458, false);
    let rear;
    const rearHeight = wh();
    if (!ruin && w >= 5 && !o.gallery && (h <= 6 || mat === MAT_METAL)) {
      // Leave the corners and lintel in place when a rear bay falls.
      const bay = Math.min(3.6, w*0.55), side=(w-bay)/2, z0=(d-t)/2, bh=Math.min(h,2.65);
      for (const sign of [-1,1]) f.box(sign*(w+bay)/4,0,z0,side,bh,t,wall,true,mat);
      if (h>bh) f.box(0,bh,z0,w,h-bh,t,wall,true,mat);
      const [bx,bz]=f.w(0,z0);
      rear=this.dyn.section(this.col,'house',bx,f.y0,bz,yaw,bay,bh,t,wall,mat);
    } else f.box(0, 0, d / 2 - t / 2, w, rearHeight, t, wall, true, mat);
    if (ruin) {
      for (let i = 0; i < 11; i++) {
        const r = hash2(i, Math.round(x), Math.round(z));
        f.box(w*((i+0.5)/11-0.5),rearHeight-0.13,(d-t)/2,w/11,0.14+r*0.27,t+0.04,shade(wall,0.55+r*0.32),false);
      }
      f.beam(-w*0.4,0.12,-w*0.14,rearHeight,d/2+0.13,0.17,WOOD_D);
    }
    const seg = (w - dw) / 2;
    const fh = wh();
    f.box(-(dw / 2 + seg / 2), 0, -d / 2 + t / 2, seg, fh, t, wall, true, mat);
    f.box(dw / 2 + seg / 2, 0, -d / 2 + t / 2, seg, ruin ? wh() : fh, t, wall, true, mat);
    if (!ruin && h > doorH + 0.1) f.box(0, doorH, -d / 2 + t / 2, dw, h - doorH, t, wall, true, mat);
    if (!ruin && dw<=2.2) {
      const [dx,dz]=f.w(0,-d/2+t/2);
      this.dyn.addDoor(this.col,dx,f.y0,dz,yaw,dw,Math.min(doorH,h),false);
    }
    if (!ruin && dw>=1.1 && d>=4 && w>=4) {
      // Wide entrances are open portals. They have no hinged or interactable door.
      const door=dw<=2.2 ? this.dyn.doors[this.dyn.doors.length-1] : undefined;
      this.dyn.indoor.add({x,z,w,d,yaw,y:f.y0,door,rear,gallery:!!o.gallery});
    }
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
    const rh = o.roofH ?? (MAP.buildings.flatRoofs ? 0.4 : 1.5);
    const overhang = rear && rh > .8 && d>=6 ? Math.min(2.4,d*.2) : 0;
    if (!ruin) {
      // The last truss remains standing when its roof skin and supporting bay drop.
      const [cx,cz]=f.w(0,-overhang/2);
      f.prism(0,h,-overhang/2,w+.8,rh,d+.8-overhang,roof);
      this.col.addBox(cx,cz,w/2+.3,(d+.6-overhang)/2,yaw,f.y0+h,f.y0+h+rh*.6,mat);
      if (rear && overhang) {
        const [rx,rz]=f.w(0,(d+.6-overhang)/2);
        rear.gable={x:rx,y:f.y0+h,z:rz,w:w+.6,h:rh,d:overhang,color:roof,
          col:this.col.addBox(rx,rz,w/2+.3,overhang/2,yaw,f.y0+h,f.y0+h+rh*.6,mat)};
      }
    } else {
      for (let i = 0; i < 4; i++) {
        const s = this.r(0.5, 1.2);
        f.box(this.r(-w / 2, w / 2) * 0.8, 0, this.r(-d / 2, d / 2) * 0.8, s, s * 0.6, s * 1.2, wall, true, mat, this.r(0, 3));
      }
    }
    this.nav.blockRect(x, z, w / 2, d / 2, yaw);
    this.dressHouse(f, w, d, h, t, wall, roof, { ruin, windows, dw, doorH, bay:rear?.w??0, metal: mat === MAT_METAL, rh },overhang);
  }

  /** Architectural detail for a building shell: trim, frames, roof furniture, facade windows, furniture. Decoration never blocks movement except furniture against the back wall. */
  private dressHouse(f: ReturnType<WorldBuilder['frame']>, w: number, d: number, h: number, t: number, wall: number, roof: number, o: { ruin: boolean; windows: boolean; dw: number; doorH: number; bay:number; metal: boolean; rh: number },overhang:number) {
    const tone = (c: number, k: number) => { const r = Math.min(255, ((c >> 16) & 255) * k), g = Math.min(255, ((c >> 8) & 255) * k), b = Math.min(255, (c & 255) * k); return (r << 16) | (g << 8) | (b | 0); };
    const trim = tone(wall, 0.8), light = tone(wall, 1.14), frame = o.metal ? 0x4c555c : 0xded8ca;
    const hw = w / 2, hd = d / 2;
    // Plant along the ends of the eaves and the corners of ruined shells,
    // leaving the central doorway and every breakable bay clear.
    if (w>=4 && w<14 && h<7) for(const end of [-1,1]) {
      const [px,pz]=f.w(end*hw,hd);
      const key=Math.round(px*13+pz);
      for (let j=0;j<8;j++) {
        const v=hash2(key,j,1), u=hash2(key,j,23);
        const [x,z]=f.w(end*(hw+0.21+u*0.78),hd-1.95+v*3.64);
        this.verge(x,z,key+j);
      }
      const [x,z]=f.w(end*(hw+0.24),hd-0.35);
      if (MAP.weather.precip!=='snow') {
        const a=this.acc(x,z);
        a.prim(UNIT.ico,x,this.h(x,z)+0.26,z,1.21,0.82,1.42,0x78833c,0,key);
        if (MAP.vegetation.grass) for(let j=0;j<3;j++) {
          const [u,v]=f.w(end*(hw+0.55),hd+0.39-0.2*j);
          a.prim(UNIT.ico,u,this.h(u,v)+0.44,v,0.19,0.16,0.18,j===1?0xffbf4a:0xfff2a9);
        }
      }
    }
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
    if(o.bay) for(const side of [-1,1]) f.box(side*(w+o.bay)/4,0,hd+0.04,(w-o.bay)/2,0.42,0.1,0x6e6a62,false);
    else f.box(0, 0, hd + 0.04, w + 0.1, 0.42, 0.1, 0x6e6a62, false);
    for (const sx of [-1, 1]) f.box(sx * (hw + 0.04), 0, 0, 0.1, 0.42, d + 0.18, 0x6e6a62, false);
    if (!o.metal) for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * (hw - 0.14), 0.42, sz * (hd - 0.14), 0.38, h - 0.42, 0.38, trim, false);
    // door surround, step and lamp
    const dz = -hd + t / 2;
    for (const sx of [-1, 1]) f.box(sx * (o.dw / 2 + 0.07), 0, dz - 0.06, 0.14, Math.min(o.doorH, h) + 0.1, t + 0.08, frame, false);
    if (h > o.doorH + 0.1) f.box(0, o.doorH, dz - 0.06, o.dw + 0.28, 0.14, t + 0.08, frame, false);
    f.box(0, -0.3, -hd - 0.5, o.dw + 0.7, 0.36, 0.8, 0x8a857a, false);
    if (h > o.doorH + 0.5) f.box(o.dw / 2 + 0.35, o.doorH - 0.15, -hd - 0.1, 0.16, 0.22, 0.16, LAMP_GLASS, false);
    // side windows: sill, lintel, mullion, shutters
    if (o.windows && h > 2.15) {
      const len = d - 2 * t, win = Math.min(1.7, len * 0.4), shut = this.dpick([0x3f5d4a, 0x6a4a3a, 0x35506b, 0x8a3a32, 0x4a4a4a]);
      if (!o.metal && w >= 6) for (const sx of [-1,1]) {
        const cx = sx*w*0.32;
        f.box(cx,0.96,hd+0.035,1.08,1.2,0.09,0x36444a,false);
        f.box(cx,0.86,hd+0.1,1.48,0.13,0.29,WOOD,false);
        f.box(cx,2.12,hd+0.1,1.53,0.15,0.23,WOOD_D,false);
        f.box(cx,0.99,hd+0.105,0.07,1.14,0.07,frame,false);
        f.box(cx,1.57,hd+0.11,1.05,0.068,0.07,frame,false);
        for (const u of [-1,1]) f.box(cx+u*0.69,1,hd+0.07,0.32,1.12,0.12,shut,false);
        // Painted shutter boxes are on the side piers of the rear wall.
        if (Math.abs(cx)>o.bay/2+0.43) {
          f.box(cx,0.61,hd+0.16,1.04,0.25,0.29,WOOD,false);
          const [x,z]=f.w(cx,hd+0.17);
          this.acc(x,z).prim(UNIT.ico,x,f.y0+0.91,z,0.96,0.32,0.33,MAP.weather.precip==='snow'?0xe8f2ff:0x739034,0,Math.atan2(f.w(1,0)[0]-f.w(0,0)[0],f.w(1,0)[1]-f.w(0,0)[1])-Math.PI/2);
        }
      }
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
      f.box(0, h - 0.06, -overhang/2, w + 0.95, 0.1, d + 0.95-overhang, tone(roof, 0.62), false);
      f.box(0, h + o.rh - 0.05, -overhang/2, 0.22, 0.12, d + 0.9-overhang, tone(roof, 0.75), false);
      if (!o.metal && w>=4 && d>=4) for (const side of [-1,1]) {
        // Half timbering sits on the fixed corner and gable, away from breakable bays.
        const depth=side*(hd+0.415)-(side>0?overhang:0);
        for (const end of [-1,1]) {
          const u=end*(hw-0.12);
          f.beam(end*(hw+0.4),h+0.03,0,h+o.rh,depth,0.156,WOOD_D);
          f.beam(u,h-0.98,u*0.72,h-0.14,side*(hd+0.105),0.145,WOOD_D);
          f.box(u,0.39,side*(hd+0.06),0.19,h-0.39,0.18,WOOD,false);
          const [px,pz]=f.w(u*1.12,side*(hd+0.47));
          this.verge(px,pz,side+end+4);
        }
        f.box(0,h-0.14,side*(hd+0.095),w,0.15,0.18,WOOD_D,false);
        f.box(0,h,depth,0.16,o.rh,0.12,WOOD_D,false);
        if(side===1 && overhang) f.box(0,h-0.06,depth,w+0.72,0.19,0.2,WOOD,false);
      }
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
      for (let x = -hw + 1; x < hw - 0.5; x += 2) {
        const base=Math.abs(x)<o.bay/2?2.65:0.42;
        if(h>base)f.box(x,base,hd+0.03,0.14,h-base,0.07,tone(wall,0.84),false);
      }
      f.box(0, h - 1.1, hd + 0.04, w * 0.7, 0.6, 0.06, 0x2c3a46, false);
      // racking and stock inside, along the side walls
      for (const sx of [-1, 1]) {
        f.box(sx * (hw - t - 0.55), 0, d * 0.12, 0.9, 2.7, d * 0.52, 0x5a646b, true, MAT_METAL);
        for (let i = 0; i < 3; i++) f.box(sx * (hw - t - 0.55), 2.7, d * (0.12 + (i - 1) * 0.16), 0.8, this.dr(0.4, 0.8), d * 0.12, this.dpick([0x8a6a45, 0x4f7a55, 0x7b6a52]), false);
      }
      return;
    }
    if (o.rh > 0.8 && w >= 5 && h >= 2.6) {
      for (const side of [-1, 1]) {
        if (side>0 && overhang) continue;
        const z = side * (hd + 0.42);
        f.beam(-hw-0.4,h,0,h+o.rh,z,0.115,WOOD_D);
        f.beam(hw+0.4,h,0,h+o.rh,z,0.115,WOOD_D);
        f.box(0,h,z,0.13,o.rh,0.13,WOOD_D,false);
        f.box(0,h-0.12,z,w+0.92,0.15,0.14,WOOD,false);
      }
      if (o.windows && !o.bay) f.banner(0,h-0.21,hd+0.14,Math.min(1.55,h*0.57),0xa13224);
      if (o.windows && o.bay) {
        // Hang the pennant on the standing gable, never across the breach.
        f.banner(0,h+o.rh*0.73,hd+0.53,Math.min(1.14,o.rh*0.71),0xa13224);
        for (const sign of [-1,1]) {
          f.beam(sign*(hw-0.1),h-0.15,sign*(hw*0.5),h-0.61,hd+0.19,0.084,WOOD);
          f.box(sign*(hw*0.53),h-0.92,hd+0.19,0.167,0.33,0.168,LAMP_GLASS,false);
        }
      }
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
        row(w, (u, c) => {if(fl||!o.bay||Math.abs(u)>o.bay/2+0.63)f.box(u, wy, hd + 0.02, 1.25, whh, 0.06, c, false);}, false);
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
      a.prim(UNIT.box, x + Math.cos(yaw) * 1.15, y + 4.86, z - Math.sin(yaw) * 1.15, 0.42, 0.12, 0.22, LAMP_GLASS, 0, yaw, 0);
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
      const x = this.dr(-MAP_HALF + 10, MAP_HALF - 10), z = this.dr(-MAP_HALF + 10, MAP_HALF - 10), m = forestMask(x, z);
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
      this.acc(x,z)
        .prim(UNIT.ico,x,y+0.28,z,sl*1.23,0.72,0.84,i&1?SANDBAG:SANDBAG_D,0.05,yaw,0.05)
        .prim(UNIT.ico,x,y+0.71,z,sl*1.16,0.636,0.72,i&1?SANDBAG_D:SANDBAG,0,yaw+0.093,0.073*(i%3-1));
      if (i%3!==1) this.verge(x+Math.sin(yaw)*0.52,z+Math.cos(yaw)*0.52,i);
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
      this.dyn.section(this.col,'wall',x,y-0.2,z,yaw,len+0.05,hgt+0.2+(hash2(i,Math.round(x),4)-0.5)*0.25,0.5,i&1?0x9a958a:0x8d887e);
    });
  }

  barrier(x: number, z: number, yaw: number) {
    this.dyn.section(this.col,'wall',x,this.h(x,z)-0.1,z,yaw,3,1,0.55,CONCRETE);
  }

  tower(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * 1.35, -0.3, sz * 1.35, 0.24, 6.5, 0.24, WOOD_D, true, MAT_WOOD);
    f.box(0, 3, -1.35, 2.7, 0.12, 0.12, WOOD, false); f.box(0, 3, 1.35, 2.7, 0.12, 0.12, WOOD, false);
    f.box(-1.35, 3, 0, 0.12, 0.12, 2.7, WOOD, false); f.box(1.35, 3, 0, 0.12, 0.12, 2.7, WOOD, false);
    f.box(0, 6, 0, 3.5, 0.25, 3.5, WOOD, true, MAT_WOOD);
    for (const s of [-1, 1]) {
      f.box(0, 6.25, s * 1.65, 3.5, 0.9, 0.12, WOOD_D, false);
      const [px,pz]=f.w(s*1.65,0);
      this.dyn.section(this.col,'parapet',px,f.y0+6.25,pz,yaw+Math.PI/2,3.5,0.9,0.12,WOOD_D,MAT_WOOD);
      f.box(s * 1.6, 6.25, s * 1.6, 0.14, 2.1, 0.14, WOOD_D, false);
      f.box(s * 1.6, 6.25, -s * 1.6, 0.14, 2.1, 0.14, WOOD_D, false);
    }
    f.prism(0, 8.3, 0, 4.2, 1.1, 4.2, 0x94613c);
    for (const s of [-1,1]) {
      f.box(0,7.14,s*1.65,3.65,0.11,0.22,0xb68a55,false);
      f.beam(-1.35,0.16,1.35,5.98,s*1.35,0.15,WOOD);
      f.beam(1.35,0.16,-1.35,5.98,s*1.35,0.15,WOOD);
    }
    f.banner(0,7.1,1.8,1.65,0x922f23);
    for (const side of [-1,1]) {
      for (const u of [-1,1]) {
        f.beam(0,9.43,u*2.12,8.27,side*2.09,0.126,WOOD_D);
        f.beam(u*1.57,7.72,u*1.08,8.33,side*1.61,0.131,WOOD);
      }
      f.box(side*1.76,8.13,0,0.22,0.23,4.3,WOOD_D,false);
      f.box(side*1.25,7.67,1.73,0.185,0.34,0.185,LAMP_GLASS,false);
      f.box(side*1.25,8,1.73,0.1,0.32,0.1,WOOD_D,false);
    }
    f.box(0, 0, -1.6, 0.55, 6.1, 0.08, WOOD, false);
    { const [lx, lz] = f.w(0, -1.95); this.dyn.ladders.push({ x: lx, z: lz, yaw: yaw + Math.PI, y0: f.y0, y1: f.y0 + 6.25 }); }
    this.nav.blockRect(x, z, 1.2, 1.2, yaw, false);
  }

  tent(x: number, z: number, yaw: number, color: number, role?: 'command' | 'medic', banner = 0x972f24) {
    const f = this.frame(x, z, yaw);
    const command = role === 'command';
    const canvas = role === 'medic' ? 0xffe6b0 : command ? 0xae8b50 : color;
    const rise = command ? 2.49 : 1.35;
    const span = command ? 2.92 : 2.4;
    const apex = 1.6 + rise;
    f.box(0,-0.22,0,3.42,1.88,5.12,shade(canvas,0.72),false);
    // Sag the fabric between ridge, seams and eaves, keeping the gable taut.
    const roof = this.acc(x,z);
    const roofPoint = (side:number, u:number, t:number): V3 => {
      const [px,pz] = f.w(side*span*u, t*3.71);
      const slack = Math.sin(Math.PI*u)*Math.sin(2*Math.PI*Math.abs(t));
      return [px, f.y0+apex-rise*u-0.16*slack*slack, pz];
    };
    for (const side of [-1,1]) {
      for (let j=-4;j<4;j++) for (let i=0;i<4;i++) {
        const a = roofPoint(side,i/4,j/4), b = roofPoint(side,(i+1)/4,j/4);
        const c = roofPoint(side,(i+1)/4,(j+1)/4), d = roofPoint(side,i/4,(j+1)/4);
        const tone = shade(canvas,1.08-0.035*i+0.035*(j%2));
        tri(roof,a,side>0 ? c : b,side>0 ? b : c,tone);
        tri(roof,a,side>0 ? d : c,side>0 ? c : d,tone);
      }
      // The cloth billows between sewn gable ribs. Keep the seams taut at the eaves.
      const summit=roofPoint(side,0,side);
      for(let j=-6;j<6;j++) {
        const point=(k:number):V3=>{
          const [wx,wz]=f.w(k*span/6,side*(3.713+(k%2?0.041:0)));
          return [wx,f.y0+1.6,wz];
        };
        tri(roof,point(j*side),point((j+1)*side),summit,shade(canvas,j%2?1:0.87));
      }
    }
    // The underside remains visible under the overhang.
    f.box(0,1.56,0,span*2,0.065,7.36,shade(canvas,0.62),false);
    f.box(0,apex-0.03,0,0.13,0.11,7.66,WOOD_D,false);
    for (const side of [-1,1]) {
      f.box(side*(span-0.06),1.43,0,0.09,0.21,7.4,shade(canvas,0.88),false);
      for (const dz of [-3.48,0,3.48]) {
        f.box(side*1.77,-0.15,dz,0.115,2.13,0.115,WOOD,false);
        f.beam(side*span,1.64,0,apex+0.04,dz,0.052,shade(canvas,1.32));
      }
      const front = side*3.5;
      f.box(0,0,side*2.58,2.06,1.66,0.074,0x463329,false);
      for (const u of [-1,1]) {
        f.box(u*1.35,-0.22,side*3.01,0.72,1.88,0.94,shade(canvas,0.81),false);
        f.beam(u*span,1.58,u*3.2,0,side*3.4,0.032,0xc39b64);
        f.box(u*3.2,-0.14,side*3.4,0.08,0.44,0.08,WOOD_D,false);
      }
      f.box(0,1.6,front,3.56,0.13,0.21,WOOD_D,false);
      for (const u of [-1,1]) {
        f.beam(u*0.91,0,u*0.56,1.59,front*1.02,0.3,shade(canvas,1.15));
        f.beam(u*span,1.61,0,apex,side*3.72,0.11,WOOD_D);
      }
      // Rolled canopy edge, brass tie points and short diagonal supports.
      for (const u of [-1,1]) {
        f.beam(u*1.76,1.11,u*1.19,1.68,side*3.51,0.092,WOOD);
        f.box(u*1.77,1.31,side*3.48,0.164,0.14,0.164,0xf2b74f,false);
        f.beam(u*(span-0.22),1.59,0,apex-0.16,side*3.745,0.062,0xffce73);
        if (command) {
          f.beam(u*1.41,1.7,0,2.69,side*3.768,0.13,WOOD);
          f.box(u*1.46,1.73,side*3.77,1.18,0.14,0.08,banner,false);
        }
      }
      if (command) {
        f.banner(0,3.34,side*3.85,1.16,banner);
        for (const u of [-1,1]) {
          f.beam(0,3.92,2.89*u,1.59,side*3.817,0.12,banner);
          f.beam(0,3.82,2.78*u,1.58,side*3.839,0.053,0xf4bf63);
        }
      }
      // Service counter fills the solid footprint, with supplies set back under the eaves.
      f.box(0,-0.32,side*3.28,2.14,1.03,0.4,0x795033,false);
      f.box(0,0.71,side*3.3,2.18,0.1,0.68,0xc18a4b,false);
      for (const u of [-1,1]) f.box(u*0.82,0,side*3.51,0.09,0.72,0.08,WOOD_D,false);
      f.box(-0.52,0.82,side*3.22,0.43,0.31,0.37,role === 'medic' ? 0xb99673 : 0x51573b,false);
      f.box(-0.52,1.1,side*3.22,0.47,0.07,0.41,0x907042,false);
      f.box(-0.52,1.02,side*3.43,0.1,0.12,0.04,0xf4bf62,false);
      f.box(0.36,0.82,side*3.34,0.46,0.07,0.31,0xf3cf91,false,MAT_WOOD,0.18);
      for (let i=0;i<4;i++) f.box(0,-0.2,side*(3.7+i*0.31),2.1,0.31-i*0.02,0.295,i%2 ? 0x94633d : 0xb47c47,false);
      f.box(1.32,1.14,side*3.71,0.22,0.35,0.22,LAMP_GLASS,false);
      f.box(1.32,1.5,side*3.71,0.04,0.16,0.04,WOOD_D,false);
      for (const y of [1.1,1.48]) f.box(1.32,y,side*3.71,0.29,0.065,0.29,WOOD_D,false);
      if (role === 'command') {
        f.box(-1.34,0.83,side*3.53,0.61,0.56,0.08,WOOD_D,false);
        f.box(-1.34,0.89,side*3.58,0.5,0.44,0.04,0xe9cb89,false);
        f.beam(-1.53,1.19,-1.18,1,side*3.61,0.034,0x805733);
        f.box(-1.27,1.02,side*3.64,0.08,0.08,0.04,banner,false);
      }
      if (role === 'medic') {
        f.box(0,1.85,side*3.73,0.22,0.72,0.06,0x296943,false);
        f.box(0,2.1,side*3.73,0.72,0.22,0.07,0x296943,false);
      }
      if (role) campDetails(f, roof, side, role, canvas, banner);
    }
    if (role === 'command') {
      for (const u of [-1,1]) f.box(u*1.21,2.29,0,0.098,4.64,0.088,WOOD_D,false);
      f.banner(0,6.74,0,2.21,banner);
      // Cluster the relay with the rear tent leg, inside its existing footprint.
      const mast = -1.62;
      for (const u of [-1,1]) f.box(mast+u*0.31,1,-2.8,0.093,4.9,0.1,WOOD_D,false);
      for (let i=0;i<4;i++) for (const u of [-1,1])
        f.beam(mast+u*0.31,2.34+i*0.86,mast-u*0.31,3.2+i*0.86,-2.8,0.056,WOOD);
      f.box(mast,5.78,-2.8,1.33,0.16,1.19,WOOD,false);
      f.box(mast,5.93,-2.8,0.23,0.64,0.23,WOOD_D,false);
      const [rx,rz] = f.w(mast,-2.8);
      const azimuth = yaw+0.83;
      roof.prim(UNIT.cyl,rx,f.y0+6.62,rz,1.73,0.21,1.73,0x745741,0,azimuth,1.03);
      roof.prim(UNIT.cyl,rx-0.13*Math.cos(azimuth),f.y0+6.7,rz+0.13*Math.sin(azimuth),1.61,0.1,1.61,0xffedc7,0,azimuth,1.03);
      roof.prim(UNIT.cyl6,rx-0.4*Math.cos(azimuth),f.y0+6.86,rz+0.4*Math.sin(azimuth),0.078,0.92,0.078,WOOD_D,0,azimuth,1.03);
      f.box(mast-0.54,7,-2.21,0.18,0.2,0.22,0xc3893e,false);
    }
    // Open briefing board at the edge of the command awning.
    if (command) for (const sign of [-1,1]) {
      const k = sign * 3.78;
      for (const u of [-2.57,-1.24]) f.box(u,-0.17,k,0.106,2.04,0.106,WOOD_D,false);
      f.box(-1.91,0.42,k,1.59,1.33,0.18,WOOD,false);
      f.box(-1.91,0.52,k+sign*0.1,1.39,1.09,0.04,0xffdfa6,false);
      f.box(-1.91,1.77,k,1.83,0.114,0.71,0xa97848,false);
      for (let j=0;j<5;j++) {
        const u=-2.47+0.23*j, v=0.91+0.24*Math.sin(j*2);
        f.beam(u,v,u+0.24,0.91+0.24*Math.sin((j+1)*2),k+sign*0.13,0.048,0x547c81);
        f.box(u,1.21-0.1*Math.sin(j),k+sign*0.14,0.085,0.091,0.064,j%2?banner:0x536638,false);
      }
    }
    if (MAP.vegetation.grass) for (const side of [-1,1]) for (let i=0;i<18;i++) {
      const k = hash2(i,side,71);
      const [px,pz] = f.w(side*(1.84+0.88*k), (hash2(i,side,73)-0.5)*9);
      this.addInst('grass',px,this.h(px,pz)-0.035,pz,1.15+k*0.48,0.52+k*0.32,k*6.28,1.36,0.87,0.48);
    }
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
      const yaw = this.r(0,1.5);
      // Every crate in the stack owns its own collider and damage state.
      this.dyn.section(this.col,'crate',cx,this.h(cx,cz)-0.05,cz,yaw,s,s,s,this.rng()<0.5?0x606949:WOOD);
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

  /** Low foliage and stones around trail edges. Included in the terrain sector,
   * so the camp still has a ground layer on presets with distant grass off. */
  private verge(x:number,z:number,seed:number) {
    const a=this.acc(x,z), snow=MAP.weather.precip==='snow';
    const y=this.h(x,z), size=0.2+0.25*hash2(seed,1,8);
    if (seed%4===0 || snow)
      a.prim(UNIT.ico,x,y,z,size*1.42,size*0.84,size,snow?0xd3dfec:0x998365,0,seed*2.21);
    if (snow) return;
    for (let i=0;i<7;i++) {
      const theta=i*2.4+seed, dx=Math.cos(theta)*size, dz=Math.sin(theta)*size;
      const top:V3=[x+dx,y+size*(0.55+hash2(i,seed,9)*0.63),z+dz];
      const l:V3=[x-dz*0.31,y-0.038,z+dx*0.31],r:V3=[x+dz*0.31,y-0.038,z-dx*0.31];
      const color=[0xa8a43b,0x748138,0xc5ac46,0x919433][(i+seed)&3];
      tri(a,l,r,top,color);
      tri(a,r,l,top,color,0.83);
    }
  }

  /** Headquarters ground dressing uses the existing hardstand and leaves the lanes open. */
  private serviceYard(x:number,z:number,sg:number,cloth:number) {
    const walk=(sx:number,sz:number,n:number,across:boolean)=>{
      for(let j=0;j<n;j++){
        const k=hash2(sx,j,31), step=0.33*j;
        const px=x-sg*(sx-(across?0:step)), pz=z+sz+(across?step:0);
        this.box(px,this.h(px,pz)-0.056,pz,1.49+0.12*k,0.091,0.316,(across?0:Math.PI/2)+0.027*(k-0.5),
          [0xb18150,0x9f7045,0xa77851,0xc49765][Math.floor(k*4)],false);
      }
    };
    walk(14.1,7,12,false);
    walk(14.1,15,12,false);
    walk(10,5.91,34,true);
    walk(9,14.8,17,false);
    walk(13,-13,21,false);
    for(let i=0;i<88;i++) {
      const cluster=i%5;
      const cx=[8,7,8,11,14][cluster],cz=[4.6,13.2,-8.2,-17,-6.6][cluster];
      const u=hash2(i,32,15), v=hash2(i,13,8);
      const px=x-sg*(cx+2*u-1), pz=z+cz+1.72*v-0.86;
      if (cluster===1 && v>0.7) continue;
      this.verge(px,pz,17+i);
      if(i%9===1 && MAP.vegetation.grass)
        this.acc(px,pz).prim(UNIT.ico,px,this.h(px,pz)+0.16,pz,1.24,0.71,1.26,0x859034,0,v*6);
    }
    // Dedicated framing for the workshop entrance. Keep the whole door opening clear.
    const shop=this.frame(x-17*sg,z-13,-sg*Math.PI/2);
    for(const u of [-1,1]){
      shop.box(u*2.86,0,-3.52,0.2,2.86,0.22,WOOD_D,false);
      shop.beam(u*2.86,1.98,u*2.19,2.66,-3.58,0.14,WOOD);
      shop.box(u*2.86,1.67,-3.74,0.2,0.39,0.24,LAMP_GLASS,false);
      for(const v of [1.59,2.06]) shop.box(u*2.86,v,-3.73,0.34,0.08,0.35,WOOD_D,false);
      for(let j=0;j<4;j++){
        shop.box(u*(1.1+j*0.43),0.96,-3.555,0.396,0.84,0.08,j%2?0x3c5257:0x273b42,false);
        shop.box(u*(1.1+j*0.43),1.86,-3.58,0.42,0.08,0.17,WOOD_D,false);
      }
    }
    shop.box(0,2.52,-3.77,6.47,0.16,1.19,cloth,false);
    shop.box(0,2.41,-4.32,6.48,0.14,0.1,0xe8ac54,false);
    shop.banner(3.72,2.83,-3.72,1.44,cloth);
    shop.prism(0,3.31,0,10.54,1.77,8.19,0x774331);
    shop.box(0,5.07,0,0.22,0.18,8.29,WOOD_D,false);
    for (const sign of [-1,1]) {
      shop.beam(sign*5.25,3.32,0,5.09,-4.12,0.13,WOOD_D);
      shop.beam(sign*2.39,3.42,0,4.45,-4.11,0.135,WOOD);
      shop.box(sign*1.85,3.38,-4.12,0.134,0.99,0.134,WOOD_D,false);
    }
    shop.box(3.48,3.7,1.37,0.81,2.65,0.81,0x984e36,false);
    shop.box(3.48,6.31,1.37,1.11,0.31,1.1,WOOD_D,false);
    // Rolling stock, drawers and tools along the interior side wall.
    shop.box(4.04,0.78,0,0.52,0.14,3.17,WOOD,false);
    for(let j=0;j<5;j++) {
      const t=j*0.56-1.1;
      shop.box(4.06,0.04,t,0.44,0.73,0.52,WOOD_D,false);
      shop.box(3.82,0.47,t,0.054,0.08,0.21,0xdca64f,false);
      shop.box(4.06,1.42,t,0.12,0.3+j*0.09,0.072,0xbb8d58,false);
      shop.box(4.06,1.35,t,0.14,0.096,0.22,METAL,false);
    }
    // Bolted communications frame above the existing radio pole.
    const relay=this.frame(x-26*sg,z-20,Math.PI/2);
    for(const side of [-1,1]) {
      relay.beam(side,0,side*0.31,9,0,0.15,WOOD_D);
      for(let i=0;i<6;i++)
        relay.beam(side*(1-0.115*i),i*1.5,-side*(0.885-0.115*i),(i+1)*1.5,0,0.079,WOOD);
      relay.box(side*0.28,8.87,0,0.24,0.69,0.33,0xf2d68a,false);
    }
    // Perimeter lookout beyond the playable boundary, overlooking the two service tents.
    const px=-sg*(MAP_HALF+7), pz=z+14;
    if(Math.abs(px)<WORLD_HALF-6 && this.h(px,pz)>WATER_Y+0.8) {
      const f=this.frame(px,pz,sg*Math.PI/2);
      for (const u of [-1,1]) for (const v of [-1,1]) {
        f.box(u*1.85,-1,v*1.85,0.31,11.83,0.31,WOOD_D,false);
        for(let i=0;i<2;i++) f.beam(u*1.85,i*3.7,-u*1.85,(i+1)*3.7,v*1.85,0.191,WOOD);
      }
      f.box(0,7.43,0,5.16,0.4,5.16,WOOD_D,false);
      f.box(0,7.83,0,4.58,1.46,4.58,WOOD,false);
      f.box(0,9.23,0,4.76,0.23,4.76,0xd39f54,false);
      f.box(0,10.71,0,5.8,0.2,5.8,WOOD_D,false);
      f.prism(0,10.87,0,5.8,2.77,5.82,MAP.weather.precip==='snow'?0xc8def5:0x8c4931);
      f.banner(0,9.42,-2.54,2.35,cloth);
      f.box(0,9.56,0,0.51,0.79,0.51,LAMP_GLASS,false);
    }
  }

  private buildHQ(team: number) {
    const { x, z } = HQ[team];
    const sg = sideSign(team);
    const T = TEAMS[team];
    const face = -sg * Math.PI / 2; // door / vehicle yaw facing the battlefield
    const canvas = T.canvas;
    this.house(x - 17 * sg, z - 13, 9, 7, face, { wall: T.hqWall, roof: T.hqRoof, h: 2.9, roofH: 0.6, windows: false });
    this.tent(x - 19 * sg, z + 7, Math.PI / 2, canvas, 'command', CULTURE[T.faction].primary);
    this.tent(x - 19 * sg, z + 15, Math.PI / 2, canvas, 'medic');
    this.tent(x - 6 * sg, z + 24, 0.15, canvas);
    this.serviceYard(x,z,sg,CULTURE[T.faction].primary);
    for (let i=0;i<68;i++) {
      const u=hash2(i,72,41), v=hash2(i,98,7);
      const px = x-sg*(i%2 ? 14.7+v*1.44 : 8+v*3.7);
      const pz = z+2.3+(i%3)*8+u*2.05;
      this.verge(px,pz,i);
    }
    // Groves behind the playable perimeter leave all original movement lanes clear.
    const groveCount = MAP.vegetation.treeA==='pine' ? 78 : 0;
    for (let i=0;i<groveCount;i++) {
      const px=-sg*(MAP_HALF+6+hash2(i,31,11)*42);
      const pz=z+(hash2(i,11,14)-0.5)*148;
      const py=this.h(px,pz), k=hash2(i,5,81);
      if (Math.abs(px)>=WORLD_HALF-3 || py<WATER_Y+1 || py>42 || roadDist(px,pz)<5) continue;
      const species=i%6===0?MAP.vegetation.treeB:MAP.vegetation.treeA;
      this.addInst(species,px,py-0.24,pz,0.87+k*0.83,0.79+k*0.42,i*1.97,1,1,1);
    }
    this.tower(x + 15 * sg, z - 25, 0.2);
    this.tower(x + 15 * sg, z + 25, -0.2);
    this.sandbags(x + 24 * sg, z - 20, x + 24 * sg, z - 18.2);
    this.sandbags(x + 24 * sg, z + 17.2, x + 24 * sg, z + 20);
    this.sandbags(x + 24 * sg, z - 20, x + 14 * sg, z - 30);
    this.sandbags(x + 24 * sg, z + 20, x + 14 * sg, z + 30);
    this.sandbags(x - 4 * sg, z - 32, x + 8 * sg, z - 32);
    this.sandbags(x - 4 * sg, z + 33, x + 8 * sg, z + 33);
    this.flagpole(x - 7 * sg, z - 8, T.accent);
    // faction banner: two poles carrying a board in the faction colour, its insignia picked out in white and the dark stripe of its kit
    {
      const bx = x - 9 * sg, bz = z - 18, by = this.h(bx, bz);
      this.box(bx, by, bz - 1.3, 0.12, 4.2, 0.12, 0, 0x5a5d5f, false); this.box(bx, by, bz + 1.3, 0.12, 4.2, 0.12, 0, 0x5a5d5f, false);
      this.box(bx, by + 2.0, bz, 0.08, 1.9, 2.5, 0, T.accent, false);
      this.box(bx, by + 1.85, bz, 0.1, 0.22, 2.5, 0, T.gear, false);
      const e = 0xe6e4da, ins = T.insignia;
      if (ins === 'bars') { this.box(bx, by + 2.95, bz, 0.12, 0.16, 1.4, 0, e, false); this.box(bx, by + 2.55, bz, 0.12, 0.16, 1.4, 0, e, false); }
      else if (ins === 'chevron') { this.acc(bx, bz).prim(UNIT.box, bx, by + 2.8, bz - 0.32, 0.12, 0.16, 0.8, e, 0.6, 0, 0).prim(UNIT.box, bx, by + 2.8, bz + 0.32, 0.12, 0.16, 0.8, e, -0.6, 0, 0); }
      else if (ins === 'diamond') this.acc(bx, bz).prim(UNIT.box, bx, by + 2.8, bz, 0.12, 0.7, 0.7, e, Math.PI / 4, 0, 0);
      else if (ins === 'ring') this.acc(bx, bz).prim(UNIT.cyl, bx, by + 2.8, bz, 0.8, 0.12, 0.8, e, 0, 0, Math.PI / 2).prim(UNIT.cyl, bx, by + 2.8, bz, 0.5, 0.14, 0.5, T.accent, 0, 0, Math.PI / 2).prim(UNIT.cyl, bx, by + 2.8, bz, 0.18, 0.16, 0.18, e, 0, 0, Math.PI / 2);
      else if (ins === 'leaf') this.acc(bx, bz).prim(UNIT.box, bx, by + 2.8, bz, 0.12, 0.85, 0.45, e).prim(UNIT.box, bx, by + 2.8, bz, 0.13, 0.85, 0.06, T.accent);
      else this.box(bx, by + 2.45, bz, 0.12, 0.7, 0.7, 0, e, false);
    }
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
      // Flush paint marks the actual free parking bay, including alternate bays.
      for (const sign of [-1,1]) {
        const px=x+b[0]*sg, pz=z+b[1]+sign*1.95;
        for (let j=-2;j<=2;j++) this.box(px+j,this.h(px+j,pz)+0.008,pz,0.82,0.014,0.115,0,0xd0b078,false);
      }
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
    const bell = this.frame(tx,tz,0.3);
    for (const y of [0, 7.6, 10.78]) bell.box(0,y,0,4,0.25,4,0x896a50,false);
    for (const side of [-1,1]) {
      bell.banner(0,7.5,side*1.88,2.22,0x9b3025);
      for (const offset of [-0.64,0.64]) {
        bell.box(offset,8.26,side*1.81,0.8,1.92,0.06,0x3f332f,false);
        bell.box(side*1.81,8.26,offset,0.06,1.92,0.8,0x3f332f,false);
        bell.box(offset,8.12,side*1.85,1.03,0.15,0.2,0xb8966c,false);
        bell.box(side*1.85,8.12,offset,0.2,0.15,1.03,0xb8966c,false);
      }
      for (const u of [-1,1]) bell.box(side*1.74,0.2,u*1.74,0.23,10.65,0.23,0xb19980,false);
    }
    this.nav.blockRect(tx, tz, 1.8, 1.8, 0.3);
    // square: well, low walls, market clutter
    const wy = this.h(o.x, o.z);
    this.cyl(o.x, wy - 0.1, o.z, 1.5, 0.95, 0x9a958a, true, MAT_STONE);
    this.box(o.x, wy + 0.85, o.z, 0.16, 1.7, 0.16, 0, WOOD_D, false);
    const well = this.frame(o.x,o.z,0);
    well.prism(0,2.5,0,3.2,0.86,2.6,0x934d36);
    for (const s of [-1,1]) well.box(s*1.12,0.84,0,0.16,1.72,0.16,WOOD,false);
    well.box(0,2.44,0,3.1,0.16,0.22,WOOD_D,false);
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
    const gap=5, len=b.half-gap;
    this.dyn.section(this.col,'span',b.x,b.y-0.4,b.z,0,gap*2,0.4,b.halfW*2,deck);
    for (const end of [-1,1]) {
      const x=b.x+end*(gap+len/2);
      this.box(x,b.y-0.4,b.z,len,0.4,b.halfW*2,0,deck,true,MAT_STONE);
      for (let i=0;i<5;i++) this.box(x+(i-2)*2.2,b.y-0.01,b.z,0.12,0.03,b.halfW*2-0.5,0,0x7a756c,false);
      for (const side of [-1,1]) {
        const z=b.z+side*(b.halfW-0.12);
        this.box(x,b.y,z,len,0.95,0.24,0,0xa39d92,true);
        for(let i=-1;i<=1;i++) this.box(x+i*5.4,b.y,z,0.42,1.25,0.42,0,0x8d877c,false);
      }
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

  /** Dress the standard rear desk, cabinet and bunk. All interaction points face the central aisle. */
  private guardRoom(f: ReturnType<WorldBuilder['frame']>, yaw:number, cloth:number) {
    const register=(kind:'map'|'cabinet'|'lamp',u:number,v:number,height:number)=>{
      const [x,z]=f.w(u,v);
      this.dyn.fixtures.push({kind,x,z,y:f.y0+height,yaw,stock:3,lit:true});
    };
    // A bracketed map rail above the campaign desk. Keep the floor and stairs open.
    const dark=0x4d3021, timber=0x946038, brass=0xfac050;
    for (const side of [-1,1]) {
      f.box(side*3.4,0,3.38,0.31,2.65,0.33,timber,false);
      f.beam(side*3.43,1.61,side*2.46,2.52,3.36,0.22,dark);
      f.box(side*0.83,0,3.45,0.15,2.54,0.22,timber,false);
      f.box(side*0.76,0.104,-0.71,0.052,0.011,2.32,brass,false);
      f.box(0,0.104,-0.71+side*1.13,1.53,0.011,0.055,brass,false);
      f.box(side*3.6,0,0,0.14,0.38,7.1,dark,false);
    }
    f.box(0,0.094,-0.71,1.64,0.01,2.41,cloth,false);
    f.box(0,2.36,3.32,7.34,0.25,0.34,timber,false);
    f.box(-1.91,1.05,3.48,1.89,1.15,0.12,dark,false);
    f.box(-1.91,1.13,3.41,1.73,0.99,0.11,0xedbd72,false);
    for(let i=0;i<7;i++) {
      const u=-2.66+0.211*i;
      f.beam(u,1.56+0.24*Math.sin(i),u+0.217,1.56+0.24*Math.sin(i+1),3.34,0.049,0x4289ac);
      f.box(u+0.06,1.69+0.16*Math.cos(i),3.314,0.084,0.09,0.04,i%2?cloth:0x537136,false);
    }
    f.box(-1.23,0.8,2.99,0.17,0.32,0.17,LAMP_GLASS,false);
    f.box(-1.23,1.11,2.99,0.21,0.07,0.21,brass,false);
    f.box(-1.76,0.64,2.74,1.56,0.11,0.12,timber,false);
    for(const y of [0.19,0.47]) {
      f.box(-1.76,y,2.745,1.31,0.21,0.089,timber,false);
      f.box(-1.76,y+0.087,2.687,0.19,0.051,0.066,brass,false);
    }
    for(const v of [1.55,1.66,2.35]) f.box(-3.15,0.562,v,0.91,0.017,0.059,brass,false);
    // Chart, ink river and three brass pins on the desk.
    f.box(-1.76,0.79,3.07,1.37,0.03,0.49,0xffdc96,false);
    for (let i=-1;i<=1;i++) {
      f.box(-1.76+i*0.36,0.825,3.07+i*0.08,0.4,0.01,0.06,0x358399,false);
      f.cyl(-1.76+i*0.34,0.84,3.02-i*0.08,0.048,0.09,0xffac32,false);
    }
    register('map',-1.76,2.8,0.85);
    // Bunk, pillow, coverlet, supply shelves and a lantern in a timber sconce.
    f.box(-3.15,0.43,2.85,0.78,0.18,0.42,0xf1deaf,false);
    f.box(-3.15,0.43,1.96,0.92,0.13,1.22,cloth,false);
    for (let i=0;i<4;i++) f.box(1.76,0.36+i*0.49,3.17,1.56,0.075,0.43,WOOD,false);
    for (let j=0;j<3;j++) for(let i=0;i<4;i++) {
      const u=1.23+0.31*i, y=0.437+0.49*j;
      const height=0.19+hash2(i,j,51)*0.176;
      f.box(u,y,3.14,0.225,height,0.26,[cloth,WOOD_D,0x497164,0xad7445][(i+j)%4],false);
      f.box(u,y+0.06,2.997,0.22,0.032,0.022,0xeec379,false);
    }
    f.box(1.76,1.95,3.46,1.44,0.48,0.11,cloth,false);
    for (const side of [-1,1]) f.box(1.76+0.14*side,2.06,3.39,0.07,0.25,0.04,0xffc764,false);
    register('cabinet',1.76,2.94,1.13);
    f.box(3.54,1.01,1.35,0.18,1.05,0.28,WOOD_D,false);
    for(const y of [1.22,1.68]) f.box(3.32,y,1.35,0.52,0.09,0.44,0x493526,false);
    register('lamp',3.27,1.35,1.5);
    f.banner(0,2.89,3.48,1.41,cloth);
  }

  /** Four independent modules. Local -Z faces the arriving player. */
  private fort(p: Prop) {
    const {x,z,yaw=0}=p, f=this.frame(x,z,yaw);
    const sand=MAP.weather.precip==='dust', snow=MAP.weather.precip==='snow';
    const stone=sand?0xc49162:snow?0x7f8796:0x8f867c;
    const cap=sand?0xf1c287:snow?0xe6ecf4:0xc5b79d;
    const cloth=sand?0x127778:snow?0x35478a:0x942f34;
    if (p.k==='rampart') {
      this.dyn.section(this.col,'rampart',x,f.y0-0.45,z,yaw,6.03,5.65,2.2,stone);
      return;
    }
    if (p.k==='drawbridge') {
      this.dyn.bridges.push({x,z,y:f.y0,yaw,down:true});
      for(const side of [-1,1]) {
        f.box(side*3.81,0.12,0,0.21,0.26,7.7,WOOD_D);
        for (const z0 of [-3.4,0,3.4]) f.box(side*3.81,0,z0,0.29,1.23,0.29,WOOD);
      }
      return;
    }
    if(p.k==='gatehouse') {
      this.dyn.section(this.col,'gate',x,f.y0-0.42,z,yaw,8.1,5.23,0.55,WOOD);
      for(const side of [-1,1]) {
        f.box(side*4.59,-0.65,0,1.24,5.7,2.35,stone);
        this.nav.blockRect(...f.w(side*4.59,0),0.62,1.18,yaw);
        for (let i=0;i<7;i++) f.box(side*4.57,i*0.69,-1.2,1.23,0.61,0.22,i%2?cap:stone,false);
        f.box(side*4.6,2.55,-1.43,0.32,0.61,0.32,0xffcb65,false);
        // Matching brass winches mark both sides of the gateway.
        for (const face of [-1,1]) {
          f.box(side*4.55,0.78,face*1.29,0.75,0.9,0.23,WOOD_D,false);
          f.box(side*4.55,1.01,face*1.46,0.48,0.46,0.15,0xcd903e,false);
          f.box(side*4.55,1.12,face*1.59,0.67,0.16,0.16,0xffde8a,false);
        }
        f.prism(side*4.6,3.16,-1.43,0.48,0.25,0.5,WOOD_D);
      }
      f.box(0,4.79,0,10.4,2.52,2.42,stone);
      f.box(0,7.26,0,10.76,0.29,2.72,cap);
      for(let i=-3;i<=3;i++) f.box(i*1.51,7.54,0,0.9,0.84,2.3,stone);
      // Recessed voussoirs frame the opening without intruding on the moving gate.
      for (const face of [-1,1]) {
        for (let i=0;i<14;i++) {
          const t=i*Math.PI/14, u=(i+0.93)*Math.PI/14;
          f.beam(4.27*Math.cos(t),4.91+1.74*Math.sin(t),4.27*Math.cos(u),4.91+1.74*Math.sin(u),
            face*1.29,0.37,i%2?cap:shade(cap,0.78));
        }
        f.box(0,6.28,face*1.36,0.74,0.92,0.39,cap,false);
        for(const side of [-1,1]) f.box(side*4.27,4.52,face*1.32,0.83,0.32,0.43,cap,false);
      }
      f.banner(0,8.28,-1.69,2.15,cloth);
      if (snow) {
        // Split northern belfry. Tall flanking peaks leave the raised gate visible.
        for(const sign of [-1,1]) {
          const u=sign*3.6;
          f.box(u,8.12,0,2.38,1.83,2.89,WOOD_D,false);
          f.box(u,8.59,-1.46,0.39,0.93,0.18,LAMP_GLASS,false);
          f.prism(u,9.85,0,3.37,3.88,3.93,0x364b67);
          f.prism(u,10.17,0,3.35,3.89,4.01,cap);
          for (const end of [-1,1]) f.beam(u+1.55*end,9.92,u,13.64,-1.99,0.18,WOOD_D);
        }
      } else if (sand) {
        // Low striped gallery runs the entire width between squat corner towers.
        f.box(0,8.15,0,10.61,0.32,2.89,0xb44b2e,false);
        for(let i=-3;i<=3;i++){
          f.box(i*1.42,8.47,0,0.36,1.19,2.42,cap,false);
          f.box(i*1.42,9.36,0,0.71,0.35,2.64,0xba572f,false);
        }
        f.prism(0,9.7,0,4.41,0.98,11.81,0xb33c22,Math.PI/2);
        f.box(0,9.63,-2.13,11.81,0.13,0.17,0xffbb57,false);
        for (const side of [-1,1]) f.banner(side*3.19,8.67,-1.73,1.45,0xb24024);
      }
      if (!snow && !sand) {
        f.box(0,8.36,0,9.52,1.02,2.45,WOOD_D);
        for (let i=-3;i<=3;i++) f.box(i*1.26,8.44,-1.24,0.76,0.78,0.12,0xffba56,false);
        f.prism(0,9.38,0,4.21,1.85,11.24,0x774535,Math.PI/2);
        f.box(0,10.01,0,3.3,2.62,3.11,0xb28250,false);
        for(const side of [-1,1]){
          f.box(side*1.51,9.48,0,0.26,3.33,3.44,WOOD_D,false);
          f.box(side*0.58,11.41,-1.59,0.59,0.96,0.17,LAMP_GLASS,false);
          f.beam(side*1.96,12.52,0,15.42,-2.02,0.16,WOOD_D);
        }
        f.prism(0,12.48,0,4.27,3.03,4.03,0xa34327);
        f.box(0,15.45,0,0.21,0.18,4.32,0xce9444,false);
      }
      return;
    }
    const h=8.5;
    this.house(x,z,8,8,yaw,{wall:stone, roof:stone, h, roofH:0.12, dw:2,doorH:2.56,gallery:true});
    this.guardRoom(f,yaw,cloth);
    // Timber gallery with an open stairwell. 36 cm risers fit the existing character step.
    f.box(1.05,2.67,0,5.2,0.21,7.3,WOOD,true,MAT_WOOD);
    f.box(-2.6,2.67,-3.115,2.1,0.21,1.07,WOOD,true,MAT_WOOD);
    for (let i=0;i<8;i++) {
      const z=0.87-i*0.46;
      f.box(-2.48,0,z,1.68,(i+1)*0.36,0.46,i%2?WOOD:WOOD_D,true,MAT_WOOD);
      f.box(-2.48,(i+1)*0.36-0.05,z+0.22,1.69,0.05,0.045,0xd3a25c,false);
    }
    for(let i=0;i<5;i++) f.box(-1.51,2.88,-1.93+i*1.25,0.12,0.84,0.12,WOOD_D,false);
    f.box(-1.51,3.68,0.5,0.14,0.12,5.3,WOOD_D,true,MAT_WOOD);
    for(const z of [-2.55,2.55]) {
      f.box(3.08,2.88,z,0.83,0.78,1.13,WOOD_D,true,MAT_WOOD);
      f.box(3.08,3.66,z,0.93,0.08,1.19,WOOD,false);
      f.box(3.08,3.74,z,0.25,0.34,0.25,LAMP_GLASS,false);
      f.banner(1.62,5.77,Math.sign(z)*3.49,1.31,cloth);
    }
    f.box(0,h,0,8.84,0.46,8.84,cap);
    for (const side of [-1,1]) {
      for (let i=-2;i<=2;i++) {
        if (side!==-1 || i!==-1) f.box(i*1.96,h+0.46,side*3.94,1.04,1.1,0.86,stone);
        if (Math.abs(i)<2) f.box(side*3.94,h+0.46,i*1.96,0.86,1.1,1.04,stone);
      }
      for (let i=0;i<10;i++) for (const corner of [-1,1])
        f.box(side*3.82,i*0.85,corner*3.82,i%2?0.81:0.61,0.79,0.72,cap,false);
      for (const u of [-2.4,0,2.4]) f.box(u,5.5,side*4.02,0.39,1.56,0.09,0x343136,false);
      f.box(-1.96+side*0.4,0,-4.51,0.1,h+1,0.1,WOOD_D,false);
    }
    // Shallow stone courses and corbels leave the ladder, parapet and doors unobstructed.
    for (const front of [-1,1]) {
      for (let i=-2;i<=2;i++) {
        if (i===0 && front<0) continue;
        f.box(i*1.58,7.81,front*4.12,0.52,0.72,0.52,cap,false);
        f.box(i*1.58,7.54,front*4.04,0.38,0.28,0.38,shade(stone,0.9),false);
      }
      for (const side of [-1,1]) {
        f.box(side*2.42,5.38,front*4.12,0.81,0.16,0.25,cap,false);
        f.box(side*2.42,7.04,front*4.12,0.79,0.16,0.26,cap,false);
        if (snow || sand) f.box(side*2.42,5.88,front*4.08,0.175,0.79,0.064,LAMP_GLASS,false);
        if (front<0) for(let j=0;j<6;j++)
          f.box(side*(2.55+0.55*Math.sin(j*4)),0.55+j*0.74,-4.04,0.78+0.23*Math.sin(j),0.48,0.118,
            shade(stone,0.78+0.24*(j%2)),false);
      }
    }
    for(const side of [-1,1]) f.box(side*1.16,-0.1,-4.11,0.32,2.73,0.37,cap,false);
    f.box(0,2.56,-4.11,2.89,0.38,0.44,cap,false);
    f.box(0,2.92,-4.11,2.43,0.14,0.35,WOOD_D,false);
    f.box(0,3.06,-4.14,0.46,0.32,0.26,LAMP_GLASS,false);
    f.banner(0,8.76,-4.28,2.8,cloth);
    for(let i=1;i<=26;i++) f.box(-1.96,i*0.34,-4.51,0.92,0.09,0.1,WOOD,false);
    // Approach from the facade. The side walls abut ramparts and winches.
    const [lx,lz]=f.w(-1.96,-4.66);
    this.dyn.ladders.push({x:lx,z:lz,yaw:yaw+Math.PI,y0:f.y0,y1:f.y0+h+0.46,roof:{x,z,yaw}});
    if (snow || sand) {
      const [px,pz]=f.w(1,1);
      f.cyl(1,h+0.46,1,2.47,1.95,stone,true,MAT_STONE);
      const a=this.acc(px,pz);
      a.prim(UNIT.cyl16,px,f.y0+h+2.46,pz,5.46,0.28,5.46,cap);
      if (snow) {
        // Snow skirts, dark reveals and a steep needle above the drum.
        a.prim(UNIT.cone,px,f.y0+h+6.76,pz,6.88,8.53,6.88,0x304158);
        for (let i=0;i<3;i++) {
          const width=6.51-1.51*i, y=h+3.08+i*2.07;
          a.prim(UNIT.cone,px,f.y0+y+(8.29-1.94*i)/2,pz,width,8.29-1.94*i,width,cap);
          a.prim(UNIT.cyl16,px,f.y0+y-0.09,pz,width,0.18,width,0x374e70);
        }
        f.cyl(1,h+11.19,1,0.094,1.51,0xe3ad54,false);
        a.prim(UNIT.ico,px,f.y0+h+12.63,pz,0.41,0.69,0.41,0xf5c15a);
      } else {
        a.prim(UNIT.cyl16,px,f.y0+h+2.61,pz,6.25,0.47,6.25,0xb73c25);
        a.prim(UNIT.dome,px,f.y0+h+2.78,pz,5.53,4.88,5.53,0xca502a);
        for (const dy of [2.39,2.91]) a.prim(UNIT.cyl16,px,f.y0+h+dy,pz,6.27,0.16,6.27,0xffcc64);
        for (let i=0;i<12;i++) {
          const theta=i*Math.PI/6;
          a.box(px+3*Math.cos(theta),f.y0+h+3.17,pz+3*Math.sin(theta),0.44,0.75,0.53,cap,0,-theta);
        }
        f.cyl(1,h+5,1,0.1,1.45,0xffc161,false);
        a.prim(UNIT.ico,px,f.y0+h+6.34,pz,0.47,0.79,0.47,0xffce72);
      }
      return;
    }
    // Warm timber cantilever on the fixed upper face, clear of ladder and roof.
    for(const front of [-1,1]){
      for (let i=-2;i<=2;i++) {
        const u=1.57*i;
        if(front===-1 && (i===-1||i===0||i===1))continue;
        f.box(u,7.36,front*4.19,1.49,0.51,0.38,WOOD,false);
        f.box(u+0.68,7.21,front*4.36,0.13,0.92,0.16,WOOD_D,false);
        const [mx,mz]=f.w(u-0.21,front*4.22);
        this.acc(mx,mz).prim(UNIT.ico,mx,f.y0+7.91,mz,1.13,0.64,0.88,0x617539,0,yaw);
      }
      for(const u of [-3.2,3.2]) f.banner(u,8.18,front*4.63,1.13,cloth);
    }
    f.cyl(2.8,h+0.4,2.7,0.09,4.5,WOOD_D,false);
    f.banner(2,h+4.72,2.7,1.65,cloth);
    for (const y of [3.3,6.99]) f.box(0,y,0,8.31,0.22,8.31,shade(stone,0.86),false);
    for(const side of [-1,1]) for(let i=0;i<5;i++) {
      f.box(side*2.48,0.25+i*0.52,-4.03,1.18,0.39,0.07,shade(stone,0.8+0.05*i),false);
    }

  }

  private prop(p: Prop) {
    const yaw = p.yaw ?? 0, x2 = p.x2 ?? p.x, z2 = p.z2 ?? p.z;
    switch (p.k) {
      case 'bastion': case 'gatehouse': case 'drawbridge': case 'rampart': {
        const first=this.dyn.sections.length;
        this.fort(p);
        if (p.damage && (p.k==='rampart' || p.k==='gatehouse')) {
          const b=this.dyn.sections[first];
          b.initial=Math.min(3,Math.max(0,Math.round(p.damage)));
          this.dyn.setStage(this.col,b,b.initial);
        }
        break;
      }
      case 'aidpost': this.tent(p.x,p.z,yaw,0xead5ab,'medic'); break;
      case 'depotcrate': {
        const f=this.frame(p.x,p.z,yaw);
        f.box(0,-0.2,0,2.2,1.42,1.32,0x484e3a,true,MAT_WOOD);
        f.box(0,1.21,0,2.3,0.13,1.39,0x838045);
        for(const side of [-1,1]) {
          f.box(side*0.81,0,0,0.09,1.36,1.41,WOOD_D,false);
          f.box(0,0.46,side*0.68,0.95,0.19,0.05,0xffce66,false);
        }
        this.nav.blockRect(p.x,p.z,1.1,0.66,yaw);
        break;
      }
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
      case 'cooling': this.coolingTower(p.x, p.z, p.s ?? 1); break;
      case 'pylon': this.pylon(p.x, p.z, yaw); break;
      case 'tank': this.storageTank(p.x, p.z, p.s ?? 6); break;
      case 'crane': this.crane(p.x, p.z, yaw); break;
      case 'chapel': this.chapel(p.x, p.z, yaw); break;
      case 'lighthouse': this.lighthouse(p.x, p.z); break;
      case 'hut': this.stiltHut(p.x, p.z, yaw); break;
      case 'statue': this.statue(p.x, p.z, yaw); break;
      case 'fountain': this.fountain(p.x, p.z); break;
      case 'bunker': this.bunker(p.x, p.z, yaw); break;
      case 'arch': this.arch(p.x, p.z, yaw); break;
      case 'boat': this.boat(p.x, p.z, yaw); break;
      case 'chalet': this.chalet(p.x, p.z, yaw, p.w ?? 8, p.d ?? 7); break;
    }
  }
  private rockClusters: number[][] = [];
  /** Draw a building outline on the maps without touching navigation. */
  private footprintOnly(x: number, z: number, hx: number, hz: number) { this.nav.footprints.push([x, z, hx, hz, 0]); }

  // ---------------------------------------------------------------- landmarks (0.6)

  /** Hyperbolic concrete cooling tower, about 42 m tall at scale 1, venting steam. Solid to bullets and vehicles. */
  coolingTower(x: number, z: number, k = 1) {
    const y0 = this.h(x, z), H = 42 * k, D = 32 * k;
    this.acc(x, z).prim(UNIT.cooling, x, y0 - 1 + H / 2, z, D, H, D, 0xc4c1b8, 0, 0, 0, 0);
    this.acc(x, z).prim(UNIT.cyl16, x, y0 - 1 + H - 0.6, z, D * 0.72, 1.2, D * 0.72, 0x8f8c84, 0, 0, 0, 0); // darker lip band
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; this.box(x + Math.cos(a) * D * 0.49, y0 - 0.5, z + Math.sin(a) * D * 0.49, 1.2, 4.2, 1.2, a, 0x8a877f, false); } // splayed foot columns
    this.col.addCyl(x, z, D * 0.46, y0 - 1, y0 + H * 0.4, MAT_STONE);
    this.col.addCyl(x, z, D * 0.36, y0 + H * 0.4, y0 + H, MAT_STONE);
    this.smokers.push({ x, y: y0 + H + 2, z, kind: 'steam' });
    this.nav.blockRect(x, z, D * 0.48, D * 0.48, 0);
  }

  /** Steel lattice transmission pylon with three cross arms. */
  pylon(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw), S = 6, H = 26, sh = H / S, c = 0x8d9496;
    for (let k = 0; k < S; k++) {
      const w = 6 * (1 - (k / S) * 0.78), y = k * sh;
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * w / 2, y - 0.2, sz * w / 2, 0.24, sh + 0.25, 0.24, c, k === 0, MAT_METAL);
      for (const s2 of [-1, 1]) { f.box(0, y + sh - 0.1, s2 * w / 2, w, 0.12, 0.12, c, false); f.box(s2 * w / 2, y + sh - 0.1, 0, 0.12, 0.12, w, c, false); }
      const [wx, wz] = f.w(0, 0), a = this.acc(wx, wz);
      a.prim(UNIT.box, wx, f.y0 + y + sh / 2, wz, Math.hypot(w, sh) * 0.98, 0.08, 0.08, c, 0, yaw, Math.atan2(sh, w) * (k & 1 ? 1 : -1));
    }
    for (const [ay, aw] of [[H * 0.72, 13], [H * 0.86, 10], [H, 7]]) {
      f.box(0, ay, 0, aw, 0.4, 0.7, c, false);
      for (const s2 of [-1, 1]) f.box(s2 * (aw / 2 - 0.3), ay - 1.6, 0, 0.18, 1.6, 0.18, 0x6a7276, false); // insulators
    }
    this.nav.blockRect(x, z, 3, 3, yaw);
  }

  /** Squat steel storage tank with a shallow roof and a stair rail. */
  storageTank(x: number, z: number, r = 6) {
    const y0 = this.h(x, z), H = r * 1.25;
    this.cyl16(x, y0 - 0.4, z, r, H + 0.4, 0xd3d4ce, true, MAT_METAL);
    this.acc(x, z).prim(UNIT.cone, x, y0 + H + r * 0.1, z, r * 2.05, r * 0.2, r * 2.05, 0xb5b7b2, 0, 0, 0, 0);
    this.acc(x, z).prim(UNIT.cyl16, x, y0 + H * 0.5, z, r * 2.02, 0.5, r * 2.02, 0x8a4a3a, 0, 0, 0, 0);
    for (let i = 0; i < 8; i++) { const a = 0.4 + i * 0.22; this.box(x + Math.cos(a) * (r + 0.6), y0 + i * (H / 8), z + Math.sin(a) * (r + 0.6), 1.0, 0.12, 1.0, a, 0x5c6468, false); }
    this.nav.blockRect(x, z, r, r, 0);
  }
  /** 16-sided cylinder with a collider, for big round landmarks. */
  private cyl16(x: number, y: number, z: number, r: number, hgt: number, color: number, collide = true, mat = MAT_METAL) {
    this.acc(x, z).prim(UNIT.cyl16, x, y + hgt / 2, z, r * 2, hgt, r * 2, color);
    if (collide) this.col.addCyl(x, z, r, y, y + hgt, mat);
  }

  /** Dockside gantry crane; the boom reaches out along local +z (over the water). */
  crane(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw), Y = 0xd9a23a, D = 0x3d4a52;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * 5, -0.3, sz * 4, 0.9, 17, 0.9, Y, true, MAT_METAL);
    for (const sx of [-1, 1]) { f.box(sx * 5, 6, 0, 0.5, 0.5, 8.5, Y, false); f.box(sx * 5, 16, 0, 1, 1.2, 9, Y, false); }
    for (const sz of [-1, 1]) f.box(0, 16, sz * 4, 11, 1.2, 1, Y, false);
    for (const side of [-1,1]) {
      f.beam(side*4.9,11.9,side*1.45,16,4,0.37,Y);
      f.box(side*5,0,4,1.12,1.38,1.12,D,false);
      f.box(side*5,5.8,4,1.06,0.56,1.06,D,false);
      f.box(side*1.34,14.3,2.4,0.12,1,2.1,0x668599,false);
    }
    f.box(0,14.3,3.74,2.18,1.04,0.12,0x668599,false);
    f.box(0,15.78,2.4,3.08,0.25,3.06,Y,false);
    f.box(0, 17.2, 6, 3, 1.4, 36, Y, false); // boom and counter-jib
    f.box(0, 18.6, -9, 4, 2.4, 3.6, D, false); // counterweight
    f.box(0, 13.8, 2.4, 2.6, 2.2, 2.6, D, false); // cab
    f.box(0, 14.3, 1.05, 2.2, 1.0, 0.06, 0x9fc4d8, false);
    f.box(0, 18.6, 0, 0.3, 6, 0.3, Y, false); f.box(0, 24.4, 6, 0.12, 0.12, 30, 0x2a2a2a, false); // mast and stay cable
    f.box(0, 9, 20, 0.08, 8, 0.08, 0x2a2a2a, false); f.box(0, 8.4, 20, 1.6, 0.6, 1.2, 0xb04030, false); // hook
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const [lx, lz] = f.w(sx * 5, sz * 4); this.nav.blockRect(lx, lz, 0.8, 0.8, yaw); }
  }

  /** Mountain chapel: whitewashed nave, a slim bell tower with a pointed roof, a small graveyard wall. */
  chapel(x: number, z: number, yaw: number) {
    this.house(x, z, 6.5, 10, yaw, { h: 4.4, wall: 0xe6e1d4, roof: 0x5a4a40, roofH: 3, windows: true });
    const f = this.frame(x, z, yaw);
    f.box(0, -0.3, 6.2, 2.8, 12, 2.8, 0xe6e1d4, true, MAT_STONE);
    f.box(0, 8.6, 6.2, 3, 0.3, 3, 0x9a8f80, false);
    for (const sx of [-1, 1]) f.box(sx * 1.42, 9.2, 6.2, 0.06, 1.4, 0.9, 0x2a2826, false); // belfry openings
    const [tx, tz] = f.w(0, 6.2);
    this.acc(tx, tz).prim(UNIT.cone4, tx, f.y0 + 14.2, tz, 4, 4.6, 4, 0x4a5a5c, 0, yaw + Math.PI / 4, 0);
    this.box(tx, f.y0 + 16.4, tz, 0.12, 1.6, 0.12, yaw, 0x3a3836, false); this.box(tx, f.y0 + 17, tz, 0.8, 0.12, 0.12, yaw, 0x3a3836, false);
    this.nav.blockRect(tx, tz, 1.5, 1.5, yaw);
    const [a1, b1] = f.w(-6, -9), [a2, b2] = f.w(6, -9);
    this.stoneWall(a1, b1, a2, b2, 0.9);
  }

  /** Painted lighthouse on a rocky base, with a lit lantern room. */
  lighthouse(x: number, z: number) {
    const y0 = this.h(x, z);
    for (let i = 0; i < 5; i++) {
      const r = 2.9 - i * 0.3;
      this.acc(x, z).prim(UNIT.cyl16, x, y0 + i * 3.8 + 1.9 - 0.5, z, r * 2, 3.8, r * 2, i & 1 ? 0xb8402e : 0xeeeae2);
    }
    this.col.addCyl(x, z, 2.8, y0 - 1, y0 + 19, MAT_STONE);
    this.acc(x, z).prim(UNIT.cyl16, x, y0 + 18.9, z, 5, 0.3, 5, 0x3a3e42).prim(UNIT.cyl16, x, y0 + 20.2, z, 2.8, 2.4, 2.8, LAMP_GLASS, 0, 0, 0, 0).prim(UNIT.cone, x, y0 + 22.1, z, 3.4, 1.6, 3.4, 0xb8402e);
    this.house(x + 5.5, z, 5, 4.5, Math.PI / 2, { h: 2.8, wall: 0xeeeae2, roof: 0xa8553e });
    this.nav.blockRect(x, z, 2.9, 2.9, 0);
    this.rockClusters.push([x - 2, z + 6]);
  }

  /** Thatched hut on stilts with a ladder; the floor is 2.2 m up and can be stood on. */
  stiltHut(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw), P = 0x5e4a34, B = 0x9a8456;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * 2.4, -0.4, sz * 2.4, 0.26, 2.7, 0.26, P, true, MAT_WOOD);
    f.box(0, 2.2, 0, 5.6, 0.2, 5.6, 0x7a6040, true, MAT_WOOD);
    for (const sz of [-1, 1]) f.box(0, 2.4, sz * 2.6, 5.2, 1.1, 0.12, B, true, MAT_WOOD);
    f.box(-2.6, 2.4, 0, 0.12, 1.1, 5.2, B, true, MAT_WOOD);
    f.box(2.6, 2.4, 1.6, 0.12, 1.1, 2, B, true, MAT_WOOD);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * 2.5, 2.4, sz * 2.5, 0.16, 2.2, 0.16, P, false);
    f.prism(0, 4.5, 0, 7, 2.6, 7, 0xa08c52);
    f.box(3.1, 0, -1.4, 0.5, 2.3, 0.08, P, false);
    { const [lx, lz] = f.w(3.4, -1.4); this.dyn.ladders.push({ x: lx, z: lz, yaw: yaw - Math.PI / 2, y0: f.y0, y1: f.y0 + 2.4 }); }
    this.nav.blockRect(x, z, 2.8, 2.8, yaw, false);
  }

  /** Bronze figure on a stepped stone plinth. */
  statue(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw), S = 0xb7b0a0, Bz = 0x4f6a5a;
    f.box(0, -0.4, 0, 5, 1.0, 5, 0x9a958a, true, MAT_STONE);
    f.box(0, 0.6, 0, 3.4, 3.2, 3.4, S, true, MAT_STONE);
    f.box(0, 3.8, 0, 3.8, 0.3, 3.8, 0x9a958a, false);
    f.cyl(0, 4.1, 0, 0.55, 2.4, Bz, false); // greatcoat
    f.box(0, 6.4, 0, 0.6, 0.65, 0.6, Bz, false); // head
    f.box(0.75, 5.6, 0.2, 0.3, 1.7, 0.3, Bz, false, MAT_METAL); // raised arm
    f.box(-0.55, 4.6, 0.3, 0.26, 1.4, 0.26, Bz, false);
    f.box(0, 4.1, -0.9, 1.4, 1.6, 0.5, Bz, false); // flag fold
    this.nav.blockRect(x, z, 2.5, 2.5, yaw);
  }

  /** Round stone fountain with water and a centre bowl. */
  fountain(x: number, z: number) {
    const y0 = this.h(x, z);
    this.cyl16(x, y0 - 0.3, z, 4.2, 1.0, 0xb9b2a2, true, MAT_STONE);
    this.acc(x, z).prim(UNIT.cyl16, x, y0 + 0.66, z, 7.6, 0.06, 7.6, 0x4a8a9a, 0, 0, 0, 0);
    this.cyl16(x, y0 + 0.4, z, 0.5, 1.8, 0xb9b2a2, true, MAT_STONE);
    this.acc(x, z).prim(UNIT.cyl16, x, y0 + 2.3, z, 2.6, 0.35, 2.6, 0xa9a292).prim(UNIT.ico, x, y0 + 2.75, z, 0.6, 0.6, 0.6, 0xa9a292);
    this.nav.blockRect(x, z, 4.2, 4.2, 0);
  }

  /** Concrete pillbox: firing slit facing local -z, entrance at the back. */
  bunker(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw, true), C = 0x8e8d86, T = 0.6;
    f.box(-2.6, -0.3, -2.2, 2.2, 2.7, T, C); f.box(2.6, -0.3, -2.2, 2.2, 2.7, T, C); // front walls either side of the slit
    f.box(0, -0.3, -2.2, 3.0, 1.25, T, C); f.box(0, 1.55, -2.2, 3.0, 0.85, T, C);
    for (const sx of [-1, 1]) f.box(sx * 3.4, -0.3, 0, T, 2.7, 5, C);
    f.box(-2.2, -0.3, 2.2, 3, 2.7, T, C); f.box(2.6, -0.3, 2.2, 2.2, 2.7, T, C);
    f.box(0, 2.4, 0, 7.6, 0.6, 5.4, 0x85847d);
    f.box(0, 3.0, 0, 6.4, 0.3, 4.2, 0x6f6a5a, false); // soil and turf on the roof
    this.nav.blockRect(x, z, 3.7, 2.6, yaw);
  }

  /** Monumental arch: two piers and an attic, 8 m passage. */
  arch(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw), S = 0xd8d0be, D = 0xbfb6a2;
    for (const sx of [-1, 1]) {
      f.box(sx * 6.5, -0.4, 0, 5, 13.4, 6, S, true, MAT_STONE);
      f.box(sx * 6.5, 1, -3.05, 3.2, 6, 0.1, D, false); f.box(sx * 6.5, 1, 3.05, 3.2, 6, 0.1, D, false); // relief panels
      const [px, pz] = f.w(sx * 6.5, 0); this.nav.blockRect(px, pz, 2.5, 3, yaw);
    }
    f.box(0, 13, 0, 18, 4.4, 6.4, S, true, MAT_STONE);
    f.box(0, 12.4, 0, 8.2, 0.6, 6, D, false);
    f.box(0, 17.4, 0, 18.6, 0.5, 6.8, D, false);
    f.box(0, 17.9, 0, 5, 2.2, 2.4, 0x4f6a5a, false); // bronze group on top
  }

  /** Small fishing boat moored at the water line. */
  boat(x: number, z: number, yaw: number) {
    const f = this.frame(x, z, yaw), y = WATER_Y - f.y0 - 0.5;
    const hull = this.pick([0x2f6a8a, 0xb8402e, 0xe8e2d2, 0x3f7a4a]);
    f.box(0, y, 0, 2.6, 1.3, 7.4, hull, true, MAT_WOOD);
    f.box(0, y + 1.3, 0, 2.7, 0.12, 7.5, 0xe8e2d2, false);
    f.prism(0, y - 0.3, 4.2, 2.6, 1.6, 1.2, hull, Math.PI / 2);
    f.box(0, y + 1.4, -1.6, 1.8, 1.4, 2.2, 0xe8e2d2, false);
    f.box(0, y + 2.8, -1.6, 2.0, 0.1, 2.4, 0x5a6670, false);
    f.box(0, y + 1.4, 1.2, 0.12, 4.2, 0.12, 0x5e4630, false);
    for (const s of [-1,1]) {
      f.box(s*0.92,y+2.06,-1.6,0.08,0.56,1.72,0x385362,false);
      f.box(0,y+2.06,-1.6+s*1.12,1.5,0.56,0.08,0x385362,false);
      f.box(s*1.3,y+1.05,0,0.13,0.14,7.34,WOOD_D,false);
      f.box(s*1.3,y+0.82,s*2.28,0.22,0.65,0.36,0x353239,false);
    }
    f.box(0,y+2.93,-1.6,0.56,0.18,0.52,WOOD,false);
    f.box(0.54,y+5.02,1.2,1.08,0.48,0.045,0xb83923,false);
    f.box(0,y+4.78,1.2,1.68,0.085,0.085,WOOD,false);
  }

  /** Timber chalet on a stone ground floor, with a deep roof and a wrap-around balcony. */
  chalet(x: number, z: number, yaw: number, w = 8, d = 7) {
    this.house(x, z, w, d, yaw, { h: 5.4, wall: this.pick([0x7a5a3c, 0x6e4e32, 0x86643f]), roof: this.pick([0x4a4644, 0x5a4a40, 0x6a6e70]), roofH: 2.8, mat: MAT_WOOD });
    const f = this.frame(x, z, yaw);
    f.box(0, 0, 0, w + 0.1, 1.6, d + 0.1, 0x8f8a80, false); // stone plinth course
    f.box(0, 2.8, -d / 2 - 0.9, w + 0.6, 0.12, 1.6, 0x6a5038, false); // balcony
    f.box(0, 2.9, -d / 2 - 1.65, w + 0.6, 0.9, 0.08, 0x5e4630, false);
    f.box(-w / 2 - 1.2, -0.1, 0, 1.4, 1.2, d * 0.7, 0x8a6a45, true, MAT_WOOD); // woodpile
  }

  // ---------------------------------------------------------------- landmark sites (0.6)

  /** Reactor block: containment dome, turbine hall, vent stack, transformer yard and pipe runs. */
  private buildPlant(o: ObjectiveDef) {
    const rx = o.x - 18, rz = o.z - 14, ry = this.h(rx, rz);
    this.cyl16(rx, ry - 0.4, rz, 11, 17.4, 0xbcb8ae, true, MAT_STONE);
    this.acc(rx, rz).prim(UNIT.dome, rx, ry + 17, rz, 22, 18, 22, 0xc9c5bb, 0, 0, 0, 0);
    this.acc(rx, rz).prim(UNIT.cyl16, rx, ry + 8, rz, 22.3, 1.2, 22.3, 0x9a8f6a, 0, 0, 0, 0);
    this.col.addCyl(rx, rz, 9, ry + 17, ry + 25, MAT_STONE);
    this.nav.blockRect(rx, rz, 11, 11, 0);
    this.house(o.x + 16, o.z - 10, 30, 13, Math.PI / 2, { h: 10, wall: 0x8a9196, roof: 0x55595c, dw: 5, doorH: 4.5, windows: false, mat: MAT_METAL, roofH: 1.2 });
    const sx = o.x - 2, sz = o.z - 34, sy = this.h(sx, sz);
    this.cyl(sx, sy - 0.3, sz, 2, 46, 0xcfcac0, true, MAT_STONE);
    for (let i = 0; i < 4; i++) this.acc(sx, sz).prim(UNIT.cyl, sx, sy + 12 + i * 10, sz, 4.3, 1.4, 4.3, i & 1 ? 0xd8d4ca : 0xb8402e);
    this.smokers.push({ x: sx, y: sy + 46, z: sz, kind: 'stack' });
    this.nav.blockRect(sx, sz, 2, 2, 0);
    // transformer yard behind a fence
    for (let i = 0; i < 3; i++) { const tx = o.x - 26 + i * 6, tz = o.z + 20, ty = this.h(tx, tz); this.box(tx, ty, tz, 3, 3, 2.4, 0, 0x5d6b5a, true, MAT_METAL); for (const k of [-0.8, 0, 0.8]) this.cyl(tx + k, ty + 3, tz, 0.15, 1.2, 0x9a5a3a, false); }
    this.fence(o.x - 31, o.z + 15, o.x - 11, o.z + 15); this.fence(o.x - 31, o.z + 25, o.x - 11, o.z + 25); this.fence(o.x - 31, o.z + 15, o.x - 31, o.z + 25);
    // pipe run from the reactor to the hall
    const py = this.h(o.x, o.z - 14);
    for (let i = 0; i < 3; i++) this.box(o.x - 4 + i * 4, py, o.z - 14, 0.3, 4.2, 0.3, 0, METAL, true, MAT_METAL);
    this.acc(o.x, o.z - 14).prim(UNIT.cyl, o.x, py + 4.4, o.z - 14, 0.9, 14, 0.9, 0xc4b03a, 0, 0, Math.PI / 2).prim(UNIT.cyl, o.x, py + 3.4, o.z - 14, 0.6, 14, 0.6, 0x9aa0a4, 0, 0, Math.PI / 2);
    this.barrels(o.x + 2, o.z + 6, 4); this.crates(o.x - 6, o.z + 4, 3);
    this.barrier(o.x + 4, o.z - 2, 0.3); this.barrier(o.x - 8, o.z + 12, 1.2);
    this.sandbags(o.x - 6, o.z + 10, o.x + 4, o.z + 13);
    this.wreck(o.x + 6, o.z + 18, 1.1);
    this.flagpole(o.x - 2, o.z + 2, null);
  }

  /** Harbour quay: a concrete apron along the water, two cranes, container stacks, a warehouse and moored boats. */
  private buildHarbour(o: ObjectiveDef) {
    // the quay faces the sea, which is towards +z on coastal maps
    const qy = Math.max(this.h(o.x, o.z), WATER_Y + 1.2);
    this.box(o.x, qy - 2.6, o.z + 22, 60, 2.8, 10, 0, 0xa7a59c, true, MAT_STONE);
    // Stone pilings meet the sloping bank beneath the existing apron.
    for (let i = -5; i <= 5; i++) {
      const x = o.x + i*5.5, z = o.z + 26;
      const base = Math.min(this.h(x,z+1.2),this.h(x-1,z),this.h(x+1,z))-1;
      if (base < qy - 2.5) {
        this.box(x,base,z,1.48,qy-2.35-base,2.08,0,0x726657,false);
        this.box(x,qy-3.24,z,2.06,0.78,2.34,0,0x594c43,false);
      }
      this.box(x,qy-2.52,z+1.12,0.48,2.72,0.48,0,WOOD_D,false);
      for (const y of [-0.35,-2.24]) this.box(x,qy+y,z+1.14,0.55,0.16,0.55,0,0x373737,false);
    }
    this.box(o.x,qy-0.24,o.z+27,60.2,0.38,0.2,0,WOOD,false);
    for (let i = -5; i <= 5; i++) this.cyl(o.x + i * 5.5, qy + 0.18, o.z + 26.4, 0.28, 0.6, 0x3a3e42, true);
    this.crane(o.x - 14, o.z + 20, 0);
    this.crane(o.x + 12, o.z + 20, 0);
    this.house(o.x + 2, o.z - 18, 22, 12, 0, { h: 7, wall: 0xd8cdb2, roof: 0xa8553e, dw: 4.5, doorH: 4, windows: false, roofH: 2 });
    for (const [cx, cz, yw, st] of [[o.x - 22, o.z - 2, 0, 0], [o.x - 22, o.z - 2, 0, 1], [o.x - 18.5, o.z - 2, 0, 0], [o.x + 22, o.z + 2, 0.05, 0], [o.x + 25.5, o.z + 2, 0.05, 0], [o.x + 22, o.z + 2, 0.05, 1], [o.x - 4, o.z + 6, 1.57, 0]] as const)
      this.container(cx, cz, yw, this.pick([0x3d6f8e, 0xa9453a, 0xc49a3a, 0x4f7a55, 0xe0dcd0]), st);
    this.boat(o.x - 30, o.z + 30, 1.5); this.boat(o.x + 30, o.z + 31, -1.6);
    this.crates(o.x + 8, o.z + 4, 4); this.barrels(o.x - 10, o.z + 10, 4);
    this.sandbags(o.x - 6, o.z - 6, o.x + 4, o.z - 8);
    this.flagpole(o.x + 1, o.z + 2, null);
  }

  /** Overgrown stepped stone terraces in the forest, with a shrine on top and fallen columns around. */
  private buildTemple(o: ObjectiveDef) {
    const f = this.frame(o.x, o.z, 0), S = [0x8a8a76, 0x7d7f6a, 0x93917c, 0x868670], N = 4, TH = 1.6, R0 = 11, STEP = 2.2;
    // each terrace leaves a 4 m slot on the north and south faces where it would stand in front of the stairs
    const SL = 2.05;
    for (let k = 0; k < N; k++) {
      const Rk = R0 - k * STEP, Rn = R0 - (k + 1) * STEP, y = k * TH - (k ? 0 : 0.6), hh = TH + (k ? 0 : 0.6);
      f.box(0, y, 0, Rk * 2, hh, Rn * 2, S[k], true, MAT_STONE);
      for (const sz of [-1, 1]) for (const sx of [-1, 1]) f.box(sx * (SL + Rk) / 2, y, sz * (Rn + Rk) / 2, Rk - SL, hh, Rk - Rn, S[k], true, MAT_STONE);
    }
    // stairs up the north and south faces: 0.4 m risers
    const rise = 0.4, n = Math.round((N * TH) / rise), run = (N * STEP) / n;
    for (const sz of [-1, 1]) for (let i = 0; i < n; i++) f.box(0, -0.4, sz * (R0 - (i + 0.5) * run), 4, (i + 1) * rise + 0.4, run + 0.02, 0x9c9a86, true, MAT_STONE);
    // shrine on the top platform
    const top = N * TH, tw = (R0 - N * STEP) - 0.4;
    for (const sx of [-1, 1]) f.box(sx * (tw - 0.6), top, 0, 1, 2.8, 1, 0x7a7c68, true, MAT_STONE);
    f.box(0, top + 2.8, 0, tw * 2, 0.8, 2.4, 0x7a7c68, true, MAT_STONE);
    // closed to navigation except the stair corridor over the top, so soldiers climb it rather than walk through stone
    this.nav.blockRect(o.x - 7.5, o.z, 3.5, R0, 0); this.nav.blockRect(o.x + 7.5, o.z, 3.5, R0, 0);
    this.footprintOnly(o.x, o.z, R0, R0);
    // broken columns and blocks around the base, half swallowed by plants
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.3, rad = 19 + (i % 3) * 4, cx = o.x + Math.cos(a) * rad, cz = o.z + Math.sin(a) * rad;
      if (roadDist(cx, cz) < 5) continue;
      const cy = this.h(cx, cz);
      if (i % 2) this.cyl(cx, cy - 0.2, cz, 0.8, this.r(1.5, 4.5), 0x8e8c78, true, MAT_STONE);
      else this.box(cx, cy - 0.2, cz, this.r(1.2, 2.4), this.r(0.6, 1.2), this.r(1.2, 2.4), this.r(0, 3), 0x86846f, true, MAT_STONE);
      this.addInst('bush', cx + 1.4, cy - 0.1, cz + 0.8, this.r(1.0, 1.6), 1, this.r(0, 6), 0.8, 1.05, 0.7);
    }
    this.stoneWall(o.x - 24, o.z - 18, o.x - 24, o.z + 4, 1.3);
    this.stoneWall(o.x + 18, o.z + 22, o.x + 26, o.z + 8, 1.3);
    this.crates(o.x + 14, o.z - 14, 3);
    this.sandbags(o.x - 16, o.z + 14, o.x - 9, o.z + 17);
    this.flagpole(o.x + 13, o.z + 2, null);
  }

  /** Government square: a domed assembly hall behind a colonnade, ministries on the sides, a fountain and a statue. */
  private buildPlaza(o: ObjectiveDef) {
    const L = 0xd8d0be, G = 0x5f8a7a;
    // assembly hall to the north of the square
    const hx = o.x, hz = o.z - 30, f = this.frame(hx, hz, Math.PI); // local -z faces the square
    this.house(hx, hz, 34, 18, Math.PI, { h: 11, wall: L, roof: 0x8a8f8c, dw: 4, doorH: 5, windows: false, roofH: 0.6 });
    for (let i = -5; i <= 5; i++) f.box(i * 3, 0, -11, 1.1, 10, 1.1, 0xe6dfcd, true, MAT_STONE); // colonnade
    f.box(0, 10, -11, 34, 1.2, 2.6, L, false);
    f.prism(0, 11.2, -11, 34, 2.4, 2.6, 0xc9c0ac, 0);
    f.cyl(0, 11.6, 0, 7, 4, L, false);
    this.acc(hx, hz).prim(UNIT.dome, hx, f.y0 + 15.6, hz, 14, 12, 14, G, 0, 0, 0, 0);
    this.acc(hx, hz).prim(UNIT.cyl, hx, f.y0 + 22, hz, 1.4, 2, 1.4, G).prim(UNIT.cone, hx, f.y0 + 23.6, hz, 1.2, 1.4, 1.2, 0xc9a84a);
    for (let i = 0; i < 4; i++) f.box(0, -0.6 + i * 0.3, -13.2 - i * 0.5, 16, 0.7 - i * 0.0, 1.2, 0xcfc7b4, true, MAT_STONE); // front steps
    // ministries east and west, tall and flat-roofed
    for (const s2 of [-1, 1]) this.house(o.x + s2 * 34, o.z + 2, 16, 30, s2 * Math.PI / 2, { h: 14, wall: 0xcfc6b0, roof: 0x6a6e70, dw: 2.2, doorH: 2.6, windows: false, roofH: 0.4 });
    this.fountain(o.x - 6, o.z + 6);
    this.statue(o.x - 14, o.z + 20, Math.PI);
    for (const [bx, bz, yw] of [[o.x - 13, o.z - 6, 0.3], [o.x + 13, o.z - 4, -0.2]] as const) this.barrier(bx, bz, yw);
    this.sandbags(o.x + 12, o.z + 10, o.x + 16, o.z + 16);
    this.wreck(o.x + 16, o.z + 26, 0.6);
    this.crates(o.x - 14, o.z - 12, 3);
    this.flagpole(o.x + 3, o.z - 2, null);
  }

  /** Mountain hamlet around a lift station: chalets, a chapel, fences and log piles. */
  private buildLodge(o: ObjectiveDef) {
    const spots: [number, number, number][] = [[-20, -12, 0.3], [18, -16, -0.4], [22, 14, 2.6], [-14, 20, 3.4], [-30, 4, 1.5]];
    for (const [dx, dz, yw] of spots) { const x = o.x + dx, z = o.z + dz; if (roadDist(x, z) > 7) this.chalet(x, z, yw, this.r(7.5, 9.5), this.r(6.5, 8)); }
    this.chapel(o.x + 4, o.z + 30, Math.PI);
    // lift station: an open shed with a bullwheel, and the first pylon of the line going uphill
    const f = this.frame(o.x + 2, o.z - 30, 0);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) f.box(sx * 4, -0.3, sz * 3, 0.4, 5.3, 0.4, 0x5a5f62, true, MAT_METAL);
    f.box(0, 5, 0, 9.4, 0.4, 7.4, 0x6a6e70, false);
    f.cyl(0, 3.2, 0, 2.6, 0.4, 0x3a3e42, false);
    this.nav.blockRect(o.x + 2, o.z - 30, 4.2, 3.2, 0);
    this.pylon(o.x + 2, o.z - 62, 0);
    this.fence(o.x - 36, o.z - 20, o.x - 36, o.z + 14); this.fence(o.x + 30, o.z - 4, o.x + 40, o.z + 20);
    this.crates(o.x - 4, o.z - 6, 3); this.barrels(o.x + 8, o.z + 4, 2);
    this.sandbags(o.x - 10, o.z + 8, o.x - 3, o.z + 12); this.sandbags(o.x + 8, o.z - 12, o.x + 14, o.z - 7);
    this.flagpole(o.x, o.z, null);
  }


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
      case 'court': {
        // A clear entry lane, with stands of local trees framing the approach.
        for(const side of [-1,1]) {
          for(let i=0;i<9;i++) {
            const x=o.x-32-hash2(i,side,13)*14;
            const z=o.z+side*(10+i*3.6);
            const size=1.12+hash2(i,side,77)*0.65;
            const kind=i%3===0?MAP.vegetation.treeB:MAP.vegetation.treeA;
            const y=this.h(x,z);
            if (i%3===1 && this.dyn.sections.filter(b=>b.kind==='pine').length<48) {
              const color=MAP.id==='frostwatch'?0x365b56:MAP.id==='sunstone'?0x787333:0x416034;
              this.dyn.section(this.col,'pine',x,y-0.15,z,side*0.35,0.56*size,5.7*size,0.56*size,color);
              continue;
            }
            this.addInst(kind,x,y-0.21,z,size,size,i*1.69,1,0.95,0.86);
            this.col.addCyl(x,z,0.28*size,y-0.45,y+4*size,MAT_WOOD);
          }
          for(let i=0;i<115;i++) {
            const x=o.x-49+hash2(i,side,33)*24;
            const z=o.z+side*(4+hash2(i,side,22)*21);
            if (i%4===0) this.verge(x,z,i);
            if (MAP.weather.precip!=='snow') {
              this.addInst(i%11===0?'bush':'grass',x,this.h(x,z)-0.04,z,1.47,0.94,i*2.73,1.2,0.96,0.73);
            }
          }
          // Leave the doorway, ladder and winch approaches clear.
          this.crates(o.x-33,o.z+side*16,3);
        }
        break;
      }
      case 'farm': this.buildFarm(o); break;
      case 'radio': this.buildRadio(o); break;
      case 'village': this.buildVillage(o); break;
      case 'bridge': this.buildBridge(); break;
      case 'depot': this.buildDepot(o); break;
      case 'compound': this.buildCompound(o); break;
      case 'blocks': this.buildBlocks(o); break;
      case 'ruins': this.buildRuins(o); break;
      case 'plant': this.buildPlant(o); break;
      case 'harbour': this.buildHarbour(o); break;
      case 'temple': this.buildTemple(o); break;
      case 'plaza': this.buildPlaza(o); break;
      case 'lodge': this.buildLodge(o); break;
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
    // Reject steep faces after sampling the decoration, preserving the seeded layout.
    if ((type === 'grass' || type === 'flower') &&
        (Math.abs(this.h(x+1,z)-this.h(x-1,z)) > 1.45 || Math.abs(this.h(x,z+1)-this.h(x,z-1)) > 1.45)) return;
    this.inst[type].push(x, y, z, s, sy, ry, r, g, b);
  }

  /** Short clumps at the transition from dirt to meadow. Use position hashes so
   * landscape detail cannot change the random sequence for gameplay objects. */
  private verges() {
    const { grass, tint } = MAP.vegetation;
    if (!grass) return;
    const patch = (x: number, z: number, seed: number) => {
      if (this.nav.isBlocked(x,z) || this.h(x,z) < WATER_Y + 0.5) return;
      for (let i = 0; i < 4; i++) {
        const px = x + hash2(seed,i,42)*1.8 - 0.9, pz = z + hash2(seed,i,43)*1.8 - 0.9;
        const k = hash2(seed,i,44);
        this.addInst('grass',px,this.h(px,pz)-0.02,pz,1.2+k*0.67,0.72,k*6.28,
          tint[0]*(1.1+k),tint[1]*(0.85+k*0.32),tint[2]*0.7);
      }
    };
    for (const site of [...HQ, ...OBJ_DEFS]) {
      for (let i = 0; i < Math.min(96,grass/40); i++) {
        const x = site.x + (hash2(i,site.x,54)-0.5)*64, z = site.z + (hash2(i,site.z,53)-0.5)*64;
        if (roadDist(x,z) > 3.6) patch(x,z,i);
      }
    }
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
      // addInst multiplies the height by scale. Keep tall conifers from
      // receiving that factor twice, without changing the trunk collider.
      const aspect = hash2(ix,iz,8);
      const conifer = kind==='pine' || kind==='snowpine' || kind==='fir';
      const sy = conifer ? 0.79+aspect*0.39+0.14*(s-1) : s*(0.9+aspect*0.3);
      this.addInst(kind, x, y - 0.25, z, s, sy, hash2(ix, iz, 10) * 6.28,
        warm ? 1.5 * tint : tint, warm ? 1.0 * tint : tint, warm ? 0.55 * tint : tint);
      // Scatter short saplings or windfall at sparse forest edges, independent of
      // gameplay RNG. Use the same world chunk and no new obstacle registration.
      if (!outside && (conifer || kind==='broad') && m<V.forest+0.034 && hash2(ix,iz,110)<0.36) {
        const u=x+hash2(ix,iz,112)*2-1, v=z+hash2(ix,iz,113)*2-1;
        this.verge(u,v,ix);
        if (hash2(ix,iz,115)<0.42) this.acc(u,v).box(u,this.h(u,v)+0.049,v,1.18,0.077,0.096,0x785336,0,iz);
      }
      if (!outside) this.col.addCyl(x, z, (kind === 'cactus' ? 0.4 : kind === 'jungle' ? 0.55 : 0.28) * s, y - 0.5, y + (kind === 'cactus' ? 2.6 : kind === 'jungle' ? 8 : 4.5) * s, MAT_WOOD);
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
    // counts in a map definition are for a 600 m square; bigger battlefields get proportionally more
    const area = (MAP_HALF / 300) ** 2, L = MAP_HALF - 5;
    for (let i = 0; i < V.rocks * area; i++) rock(this.r(-L, L), this.r(-L, L), this.r(0.8, 2.6));
    for (let i = 0; i < (MAP.terrain.river ? 60 * Math.sqrt(area) : 0); i++) {
      const z = this.r(-L, L), x = riverX(z) + (this.rng() < 0.5 ? -1 : 1) * this.r(7, 15);
      const y = t.heightAt(x, z), s = this.r(0.6, 1.8), g = this.r(0.8, 1.0);
      if (Math.abs(z - BRIDGE.z) < 8) continue;
      this.addInst('rock', x, y - s * 0.15, z, s, 0.7, this.r(0, 6), g, g, g);
    }
    for (let i = 0; i < V.bushes * area; i++) {
      const x = this.r(-L, L), z = this.r(-L, L);
      if (!t.isWild(x, z) || this.nav.isBlocked(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 0.9) continue;
      const g = this.r(0.8, 1.25);
      this.addInst('bush', x, y - 0.1, z, this.r(0.8, 1.7), this.r(0.8, 1.2), this.r(0, 6), g * vt[0], g * vt[1], g * 0.9 * vt[2]);
    }
    for (let i = 0; i < V.grass * area; i++) {
      const x = this.r(-L, L), z = this.r(-L, L);
      if (!t.isWild(x, z)) continue;
      const y = t.heightAt(x, z);
      if (y < 0.9) continue;
      const g = this.r(0.8, 1.3);
      this.addInst('grass', x, y - 0.03, z, this.r(0.9, 1.9), this.r(0.8, 1.5), this.r(0, 6), g * vt[0], g * 1.02 * vt[1], g * 0.8 * vt[2]);
    }
  }

  private protos(): Record<string, THREE.BufferGeometry> {
    const pine = new GeoAcc();
    valleyPine(pine, 0);
    const broad = new GeoAcc();
    broad.prim(UNIT.cyl6, 0, 1.46, 0, 0.52, 3.12, 0.52, 0x6a4630);
    for (let i = 0; i < 4; i++) {
      const angle = i * 1.62 + 0.34, x = Math.sin(angle), z = Math.cos(angle);
      broad.prim(UNIT.cyl6, x*0.53, 2.4, z*0.53, 0.21, 1.89, 0.21, 0x68432d, 0.79, angle);
      broad.prim(UNIT.ico, x*(1.29+i*0.095), 3.08 + i*0.38, z*1.19, 2.36+i*0.19, 1.88+i*0.11, 2.21,
        [0x768339,0x8c993e,0x61783a,0x9da440][i], 0.25, angle);
    }
    broad.prim(UNIT.ico1, 0.36, 4.84, -0.29, 3.91, 2.67, 3.39, 0x889837);
    const rock = new GeoAcc();
    woodRock(rock, 0, 0, 0.36, 5);
    const bush = new GeoAcc().prim(UNIT.ico, 0, 0.45, 0, 1.6, 1.05, 1.6, 0x4f7a35).prim(UNIT.ico, 0.55, 0.35, 0.3, 1.0, 0.8, 1.0, 0x5b8a3c, 0, 1);
    const grass = new GeoAcc();
    woodGrass(grass, 0, 0, 2);
    woodGrass(grass, 0.18, 0.1, 9);
    const hay = new GeoAcc().prim(UNIT.cyl, 0, 0.7, 0, 1.4, 1.35, 1.4, 0xc9b25c, 0, 0, Math.PI / 2, 0.1);
    const snowpine = new GeoAcc();
    alpineFir(snowpine,true,0);
    const palm = new GeoAcc();
    palm.prim(UNIT.cyl6, 0.15, 1.5, 0, 0.3, 3.1, 0.3, 0x8a7350, 0, 0, -0.09).prim(UNIT.cyl6, 0.45, 4.3, 0, 0.26, 2.8, 0.26, 0x7d6848, 0, 0, -0.13);
    for (let i = 0; i < 6; i++) { const a = (i / 6) * 6.283; palm.prim(UNIT.cone4, 0.6 + Math.cos(a) * 1.25, 5.55, Math.sin(a) * 1.25, 0.95, 2.9, 0.2, i % 2 ? 0x3f8a3c : 0x4f9a40, 0, -a, 1.25); }
    palm.prim(UNIT.ico, 0.6, 5.6, 0, 0.7, 0.6, 0.7, 0x5a4a30);
    const cactus = new GeoAcc();
    cactus.prim(UNIT.cyl6, 0, 1.3, 0, 0.5, 2.6, 0.5, 0x5f8a4a).prim(UNIT.cyl6, 0.55, 1.5, 0, 0.26, 0.9, 0.26, 0x578244).prim(UNIT.cyl6, 0.42, 1.2, 0, 0.26, 0.5, 0.26, 0x578244, 0, 0, 1.57).prim(UNIT.cyl6, -0.5, 1.9, 0, 0.24, 0.8, 0.24, 0x66924e).prim(UNIT.cyl6, -0.38, 1.6, 0, 0.24, 0.45, 0.24, 0x66924e, 0, 0, 1.57);
    const dead = new GeoAcc();
    dead.prim(UNIT.cyl6, 0, 1.6, 0, 0.34, 3.4, 0.34, 0x4a4038).prim(UNIT.cyl6, 0.55, 3.5, 0, 0.14, 1.9, 0.14, 0x4a4038, 0, 0, -0.75).prim(UNIT.cyl6, -0.5, 3.1, 0.2, 0.13, 1.6, 0.13, 0x554a40, 0.3, 0, 0.8).prim(UNIT.cyl6, -0.1, 3.84, -0.33, 0.127, 1.93, 0.1, 0x4a4038, -0.4, 0, 0.15);
    const flower = new GeoAcc();
    for (const [fx, fz, fh] of [[0, 0, 0.34], [0.2, 0.12, 0.26], [-0.16, 0.18, 0.3]]) flower.prim(UNIT.cone4, fx, fh / 2, fz, 0.05, fh, 0.05, 0x3f6a2e).prim(UNIT.cone4, fx, fh + 0.03, fz, 0.16, 0.1, 0.16, 0x8a8a8a, Math.PI, fx * 9);
    const pebble = new GeoAcc().prim(UNIT.ico, 0, 0.1, 0, 1, 0.6, 0.8, 0x8d877c, 0.3, 0.4).prim(UNIT.ico, 0.7, 0.05, 0.3, 0.6, 0.4, 0.5, 0x857f74, 0, 1.2);
    const reed = new GeoAcc();
    for (let i = 0; i < 6; i++) { const a = i * 1.05, rr = 0.1 + (i % 3) * 0.09; reed.prim(UNIT.cone4, Math.cos(a) * rr, 0.6 + (i % 2) * 0.2, Math.sin(a) * rr, 0.07, 1.2 + (i % 2) * 0.4, 0.07, i % 2 ? 0x7f9a4a : 0x6c8a42, (i - 2.5) * 0.05, 0, (i % 3 - 1) * 0.08); }
    reed.prim(UNIT.cyl6, 0.1, 1.25, 0.02, 0.07, 0.26, 0.07, 0x5a4630);
    const stump = new GeoAcc().prim(UNIT.cyl6, 0, 0.25, 0, 0.62, 0.6, 0.62, 0x5b4630).prim(UNIT.cyl6, 0, 0.56, 0, 0.54, 0.04, 0.54, 0xb89a6a).prim(UNIT.cone4, 0.34, 0.1, 0.1, 0.3, 0.3, 0.3, 0x4f3d2a, 0, 0.6, -1.1);
    const log = new GeoAcc().prim(UNIT.cyl6, 0, 0.2, 0, 0.44, 3.4, 0.44, 0x5e4a34, 0, 0, Math.PI / 2).prim(UNIT.cyl6, 1.72, 0.2, 0, 0.4, 0.04, 0.4, 0xb89a6a, 0, 0, Math.PI / 2).prim(UNIT.cyl6, -0.5, 0.42, 0.1, 0.12, 0.7, 0.12, 0x4f3d2a, 0.5, 0, 0.3);
    // alpine fir: tall and narrow, dark blue-green, many short tiers
    const fir = new GeoAcc();
    alpineFir(fir,false,0);
    // olive: short, split grey trunk and a low silvery crown
    const olive = new GeoAcc();
    olive.prim(UNIT.cyl6, -0.25, 0.8, 0, 0.42, 1.8, 0.42, 0x6b6052, 0, 0, 0.25).prim(UNIT.cyl6, 0.3, 0.9, 0.1, 0.36, 1.9, 0.36, 0x625848, 0.1, 0, -0.35);
    olive.prim(UNIT.ico, 0, 2.5, 0, 3.4, 1.6, 3.2, 0x7d8a5c).prim(UNIT.ico, 0.9, 2.2, 0.5, 2.0, 1.2, 2.0, 0x8a9668, 0.3, 1).prim(UNIT.ico, -1.0, 2.3, -0.4, 2.2, 1.3, 2.1, 0x72805a, 0.2, 2);
    // cypress: a dark narrow column
    const cypress = new GeoAcc();
    cypress.prim(UNIT.cyl6, 0, 0.5, 0, 0.3, 1.2, 0.3, 0x4a3c2c).prim(UNIT.ico, 0, 3.8, 0, 1.5, 6.6, 1.5, 0x2a4a2c).prim(UNIT.ico, 0, 6.7, 0, 0.9, 2.4, 0.9, 0x2f522f);
    // rainforest giant: buttress roots, a tall bare trunk and a broad flat canopy in layers
    const jungle = new GeoAcc();
    jungle.prim(UNIT.cyl6, 0, 4.5, 0, 0.75, 9, 0.75, 0x6e604c);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; jungle.prim(UNIT.prism, Math.cos(a) * 0.7, 0.9, Math.sin(a) * 0.7, 0.25, 1.8, 1.6, 0x655844, 0, -a, 0); }
    jungle.prim(UNIT.ico, 0, 9.6, 0, 8.2, 2.6, 7.6, 0x2f6a2a).prim(UNIT.ico, 1.8, 8.6, 1.2, 4.6, 2.0, 4.6, 0x3a7a30, 0.2, 1).prim(UNIT.ico, -2.0, 8.9, -1.0, 4.8, 2.1, 4.4, 0x28602a, 0.1, 2).prim(UNIT.ico, 0.4, 11, -0.3, 4.4, 1.6, 4.4, 0x36782e);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; jungle.prim(UNIT.cyl6, Math.cos(a) * 2.6, 6.4, Math.sin(a) * 2.6, 0.06, 4.2, 0.06, 0x3f5a2a); } // hanging vines
    return { fir: fir.build(), olive: olive.build(), cypress: cypress.build(), jungle: jungle.build(), pebble: pebble.build(), flower: flower.build(), reed: reed.build(), stump: stump.build(), log: log.build(), snowpine: snowpine.build(), palm: palm.build(), cactus: cactus.build(), dead: dead.build(), pine: pine.build(), broad: broad.build(), rock: rock.build(), bush: bush.build(), grass: grass.build(), hay: hay.build() };
  }

  /** Woodland vegetation switches level of detail with distance. */
  private vegLevels(protos: Record<string, THREE.BufferGeometry>): Record<string, VegLevels> {
    const lvl = (f: (a: GeoAcc) => void) => { const a = new GeoAcc(); f(a); return a.build(); };
    const pineMid = lvl((a) => valleyPine(a, 1)), pineFar = lvl((a) => valleyPine(a, 2));
    const broadMid = lvl(a => {
      a.prim(UNIT.cyl6,0,1.4,0,0.48,3,0.48,0x6a4630)
        .prim(UNIT.ico,0,4.25,0,4.2,3.6,4.2,0x86933e)
        .prim(UNIT.ico,1,3.48,0,2.6,2.3,2.8,0x677839)
        .prim(UNIT.ico,-1.1,3.66,0,2.6,2.4,2.8,0x7b8832);
    });
    const broadFar = lvl(a => {
      a.box(0,1.36,0,0.42,3,0.42,0x654631);
      a.prim(UNIT.ico, 0, 4.05, 0, 4.7, 3.9, 4.7, 0x79863e);
    });
    const thin = lvl((a) => grassThin(a, 4));
    return {
      pine: { geos: [protos.pine, pineMid, pineFar], shadow: [true, true, false], grass: false },
      snowpine: { geos: [protos.snowpine, lvl(a=>alpineFir(a,true,1)), lvl(a=>alpineFir(a,true,2))], shadow: [true,true,false], grass: false },
      fir: { geos: [protos.fir, lvl(a=>alpineFir(a,false,1)), lvl(a=>alpineFir(a,false,2))], shadow: [true,true,false], grass: false },
      broad: { geos: [protos.broad, broadMid, broadFar], shadow: [true, true, false], grass: false },
      grass: { geos: [protos.grass, thin], shadow: [false, false], grass: true },
      flower: { geos: [protos.flower, protos.flower], shadow: [false, false], grass: true },
    };
  }

  private buildInstances() {
    const protos = this.protos(), lod = this.vegLevels(protos);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
    // vegetation is split into 160 m sectors so each can be culled on its own; bigger battlefields get more of them
    const SECT = 160, SN = Math.ceil((WORLD_HALF * 2) / SECT);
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
        const material = type === 'rock' || type === 'pebble' || type === 'hay' || type === 'stump' || type === 'log' || type === 'cactus' ? worldMat : foliageMat;
        const L = lod[type];
        if (L) {
          const mats = new Float32Array(idx.length * 16), cols = new Float32Array(idx.length * 3);
          for (let j = 0; j < idx.length; j++) {
            const i = idx[j];
            const tree=!L.grass;
            const spread=tree?hash2(Math.floor(data[i]*5),Math.floor(data[i+2]*5),321)-0.5:0;
            const lean=tree?0.085*spread:0;
            q.setFromEuler(e.set(0,data[i+5],lean,'YXZ'));
            const scale=data[i+3];
            m.compose(p.set(data[i],data[i+1],data[i+2]),q,s.set(scale*(1+spread*0.55),scale*data[i+4],scale*(1-spread*0.31))).toArray(mats,j*16);
            cols[j*3]=data[i+6]*(1+0.44*spread);
            cols[j*3+1]=data[i+7]*(1+0.17*spread);
            cols[j*3+2]=data[i+8]*(1-0.18*spread);
          }
          for (const lm of this.veg.add(L, mats, cols, material, false)) { lm.userData.veg = type; this.group.add(lm); if (L.grass) this.grass.push(lm); }
          continue;
        }
        const mesh = new THREE.InstancedMesh(protos[type], material, idx.length);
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
        mesh.userData.veg = type;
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
    // Pair by hinge position after all editor props exist, regardless of placement order.
    const gates=this.dyn.sections.filter(b=>b.kind==='gate');
    for (const deck of this.dyn.bridges) {
      const x=deck.x+Math.sin(deck.yaw)*5,z=deck.z+Math.cos(deck.yaw)*5;
      deck.gate=gates.find(g=>Math.hypot(g.x-x,g.z-z)<1.8 && Math.abs(Math.cos(g.yaw-deck.yaw))>0.95);
      this.dyn.setDeck(this.col,deck,!deck.gate || deck.gate.stage===3);
    }
    this.scatter();
    this.clutter();
    this.verges();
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
    if (MAP.terrain.border > 0) this.group.add(new THREE.Mesh(mountainRanges(), worldMat));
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
