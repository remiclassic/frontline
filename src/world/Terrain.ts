import {woodlandGround} from './WestWood';
import {academyPreview,trenchDepth,pathDepth} from '../warcamp/AcademyLayout';
import { LOOK, marketTerrain, meadowTerrain, terrainMat } from '../render/Look';
import { release } from './Geo';
import * as THREE from 'three/webgpu';
import { fbm, vnoise, smoothstep, lerp, hash2 } from '../core/math';
import { WORLD_HALF, MAP_HALF, WATER_Y, MAP, heightFn, riverX, roadDist, trenchDist, fieldAt, FIELDS, SITES, forestMask, siteDist, seaAt } from './Layout';
import type { PaletteKey } from './MapDef';
import { groundFinish, surveyRoads } from './Roads';
import { survey } from './Layout';

const G = 2.5;
const CHUNK_CELLS = 40;

const col = (hex: number) => { const c = new THREE.Color(hex); return [c.r, c.g, c.b]; };
/** Default (temperate) palette; a map definition overrides any subset. */
const BASE_PALETTE: Record<PaletteKey, number> = {
  grassA: 0x778347, grassB: 0xabba59, dry: 0xc6a35e, forest: 0x4b603e,
  dirt: 0xbe925f, dirtDark: 0x846141, rock: 0x817972, rockHi: 0xb1a69b,
  sand: 0xb8a878, wet: 0x5f6648, fieldA: 0xc2a85a, fieldB: 0x8f9a44, fieldC: 0x7a6240,
  hq: 0xb49469, village: 0xb49b7b, depot: 0x8d8f90, farm: 0x8f7a55, trench: 0x6e5a3e, peak: 0xa7a297,
};
const C = {} as Record<PaletteKey, number[]>;
const SITE_COL: Record<string, PaletteKey> = { hq: 'hq', village: 'village', blocks: 'village', compound: 'village', depot: 'depot', farm: 'farm', outpost: 'hq', ruins: 'hq' };
function loadPalette() {
  for (const k of Object.keys(BASE_PALETTE) as PaletteKey[]) C[k] = col(MAP.palette[k] ?? BASE_PALETTE[k]);
}
const iceShadow = col(0x83a4cb), snowCrest = col(0xfff4e6);
const roadClay = col(0x846046), oldMortar = col(0x746259), bankMoss = col(0x687339), shadeGrass = col(0x424e2d);
const tmp = [0, 0, 0];
function mix(a: number[], b: number[], t: number) {
  a[0] += (b[0] - a[0]) * t; a[1] += (b[1] - a[1]) * t; a[2] += (b[2] - a[2]) * t;
}

/** Keep a complete distant surface, but allocate the 2.5 m triangle mesh
 * only for sectors the camera approaches. Evict with a whole chunk of
 * hysteresis so moving around a boundary never churns vertex buffers. */
class StreamingChunk extends THREE.LOD {
  private detail = new THREE.Mesh(new THREE.BufferGeometry(),terrainMat);
  private loaded = false;
  constructor(coarse:THREE.Mesh,distance:number,private refine:()=>THREE.BufferGeometry) {
    super();
    this.detail.receiveShadow=true;
    this.detail.matrixAutoUpdate=false;
    this.detail.visible=false;
    this.addLevel(this.detail,0);
    // Allow a short return journey before swapping back to the near mesh.
    // Camera bob near a threshold otherwise changes the whole tile every step.
    this.addLevel(coarse,distance,.05);
  }
  override update(camera:THREE.PerspectiveCamera|THREE.OrthographicCamera) {
    // The sun's orthographic shadow pass also traverses every LOD. Its
    // 200 m offset can evict meshes still queued for the player's frame.
    if (camera instanceof THREE.OrthographicCamera) return;
    super.update(camera);
    if (this.detail.visible && !this.loaded) {
      this.detail.geometry.dispose();
      this.detail.geometry=this.refine();
      this.loaded=true;
    } else if(!this.detail.visible && this.loaded &&
        camera.position.distanceTo(this.position)>this.levels[1].distance*camera.zoom+100) {
      release(this.detail);
      this.detail.geometry.dispose();
      this.detail.geometry=new THREE.BufferGeometry();
      this.loaded=false;
    }
  }
}

/** Heightfield terrain: owns height data, biome colours and chunked render meshes. */
export class Terrain {
  /** vertices per side and half the side length of the generated area; set from the active map by generate() */
  N = Math.round((WORLD_HALF * 2) / G) + 1;
  half = WORLD_HALF;
  heights = new Float32Array(this.N * this.N);
  colors = new Float32Array(this.N * this.N * 3);
  private meadowTint?:Float32Array;
  private roads = new Int8Array(0);
  get n() { return this.N; }
  readonly step = G;
  /** one per chunk: a Mesh, or on battlefields over 600 m a THREE.LOD holding the full and the half-detail mesh */
  meshes: THREE.Object3D[] = [];
  /** beyond this distance a chunk of a large battlefield is drawn at half detail */
  static LOD_DIST = 240;
  private detailDistance = Terrain.LOD_DIST;
  setDetailScale(scale: number) {
    // Three subtracts distance * hysteresis even when hysteresis is zero, so use a finite distance.
    const distance = Number.isFinite(scale) ? Terrain.LOD_DIST * scale : Number.MAX_SAFE_INTEGER;
    if (distance === this.detailDistance) return;
    this.detailDistance = distance;
    for (const mesh of this.meshes) if (mesh instanceof THREE.LOD) mesh.levels[1].distance = distance;
  }

  generate() {
    loadPalette();
    // the generated area follows the active map's size (WORLD_HALF is set by setActiveMap)
    if (this.half !== WORLD_HALF) {
      this.half = WORLD_HALF; this.N = Math.round((WORLD_HALF * 2) / G) + 1;
      this.heights = new Float32Array(this.N * this.N); this.colors = new Float32Array(this.N * this.N * 3);
    }
    const h = this.heights;
    this.meadowTint=MAP.id==='warcamp' ? new Float32Array(this.colors.length) : undefined;
    const academy=academyPreview&&MAP.id==="warcamp";
    this.roads = surveyRoads(this.N, this.half, this.step);
    for (let j = 0; j < this.N; j++) {
      const z = -this.half + j * G;
      for (let i = 0; i < this.N; i++) h[j * this.N + i] = heightFn(-this.half + i * G, z)-(academy?trenchDepth(-this.half+i*G,z)+pathDepth(-this.half+i*G,z):0);
    }
    for (let j = 0; j < this.N; j++) {
      const z = -this.half + j * G;
      for (let i = 0; i < this.N; i++) {
        const x = -this.half + i * G;
        const k = j * this.N + i;
        const hx = h[j * this.N + Math.min(this.N - 1, i + 1)] - h[j * this.N + Math.max(0, i - 1)];
        const hz = h[Math.min(this.N - 1, j + 1) * this.N + i] - h[Math.max(0, j - 1) * this.N + i];
        const slope = Math.hypot(hx, hz) / (2 * G);
        this.biome(x, z, h[k], slope, k);
        if(academy&&z>=-12.5&&z<=0&&Math.abs(x+42)<5){
          const depth=pathDepth(x,z);
          mix(tmp,depth>.087?C.dirtDark:C.dirt,depth>.04?.95:.39);
          if(depth>.115)mix(tmp,C.wet,.58);
        }
        this.colors[k * 3] = tmp[0]; this.colors[k * 3 + 1] = tmp[1]; this.colors[k * 3 + 2] = tmp[2];
      }
    }
  }

  private biome(x: number, z: number, h: number, slope: number, k: number) {
    const n1 = fbm(x * 0.02, z * 0.02, 3, 7);
    tmp[0] = C.grassA[0]; tmp[1] = C.grassA[1]; tmp[2] = C.grassA[2];
    mix(tmp, C.grassB, smoothstep(0.3, 0.7, n1));
    mix(tmp, C.dry, smoothstep(0.52, 0.72, fbm(x * 0.008 + 9, z * 0.008, 2, 21)) * 0.8);
    const forest = smoothstep(MAP.vegetation.forest - 0.04, MAP.vegetation.forest + 0.095, forestMask(x, z));
    mix(tmp, C.forest, forest * 0.68);
    // Surface concavity is a cheap proxy for soil saturation. The drainage
    // channels keep their moss and the wind-exposed shoulders dry out.
    const dr = Math.abs(x - riverX(z));
    if (Math.max(Math.abs(x), Math.abs(z)) < this.half - G) {
      const a = this.heights;
      const bowl = (a[k-2] + a[k+2] + a[k-2*this.N] + a[k+2*this.N]) * 0.25 - h;
      const wet = smoothstep(0.02, 0.78, bowl) * (0.25 + 0.48 * forest + 0.24 * smoothstep(50, 16, dr));
      mix(tmp, C.wet, wet);
      mix(tmp, C.dry, 0.4 * smoothstep(-0.05, -0.84, bowl));
    }
    const f = fieldAt(x, z);
    if (f >= 0) {
      const fd = FIELDS[f];
      const u = fd[4] === 0 ? z : x;
      const stripe = Math.floor(u / 2.6) & 1;
      const base = f % 3 === 0 ? C.fieldA : f % 3 === 1 ? C.fieldB : C.fieldC;
      mix(tmp, base, 0.9);
      if (stripe) mix(tmp, C.dirtDark, 0.35);
    }
    for (const s of SITES) {
      const d = Math.hypot(x - s.x, z - s.z);
      if (d < s.r + 6) {
        const ck = SITE_COL[s.kind];
        if (ck) mix(tmp, C[ck], smoothstep(s.r * (s.kind === 'village' ? 0.72 : 0.8) + 4, s.r * 0.55, d + (n1 - 0.5) * 14) * 0.9);
      }
    }
    if (MAP.paint) for (const p of MAP.paint) {
      const d = Math.hypot(x - p.x, z - p.z);
      if (d < p.r && C[p.key]) mix(tmp, C[p.key], smoothstep(p.r, p.r * 0.55, d + (n1 - 0.5) * 8) * 0.95);
    }
    const track = this.roads, rk = k * 4;
    const width = track[rk+2]/30;
    const rd = width ? Math.hypot(track[rk], track[rk+1]) / 18 : 1e6;
    if (rd < width + 2) {
      const edge = rd + (vnoise(x * 0.4, z * 0.4, 3) - 0.5) * 1.4;
      const wear = smoothstep(width + 1.3, width - 0.84, edge);
      mix(tmp, C.dirt, wear);
      mix(tmp, C.rockHi, (track[rk+3] / 127) * wear * 0.7);
      mix(tmp, C.dirtDark, 0.3 * smoothstep(1.25, 0, Math.abs(edge - 1.55)));
    }
    // The old trading road has broken stone in dark mortar and green banks.
    // Bake the broad contrast into the terrain for presets without grass.
    if (MAP.id==='kingsfall' && x < -99 && x > -260 && z>0 && z<76) {
      const corridor = smoothstep(-260,-241,x)*smoothstep(-99,-120,x)*smoothstep(39,21,Math.abs(z-36));
      const moss = smoothstep(3.1,6.4,rd)*smoothstep(-160,-193,x)*corridor;
      mix(tmp, bankMoss, moss*.84);
      mix(tmp, shadeGrass, moss*(.24+.66*vnoise(x*.2,z*.24,28)));
      const worn = smoothstep(5.1,2.65,rd+.7*(n1-.5))*corridor;
      mix(tmp, roadClay, worn*.92);
      mix(tmp, oldMortar, worn*(.38+.52*smoothstep(-220,-157,x)));
    }
    if (survey || (Math.abs(x) < 170 && Math.abs(z) < 150)) {
      const td = trenchDist(x, z);
      if (td < 4.5) mix(tmp, C.trench, smoothstep(4.5, 2, td));
    }
    const cliff = smoothstep(0.38, 0.8, slope + .19*(n1-.5));
    mix(tmp, C.rock, cliff);
    if (cliff>0) {
      // Parallel beds run around a ridge. Use height rather than projected
      // ground distance so very steep mountain faces retain their layers.
      const seam=h*.23+1.61*n1+x*.012+z*.005;
      const bed=vnoise(seam,.04*x+.03*z,19);
      mix(tmp, C.rockHi, cliff*smoothstep(.34,.8,n1*.56+bed*.62));
      mix(tmp, C.rock, cliff*.12*smoothstep(.41,.15,bed));
    }
    if (dr < 19) mix(tmp, C.sand, smoothstep(19, 11, dr));
    if (MAP.terrain.coast || MAP.terrain.ponds) { if (h < 1.9) mix(tmp, C.sand, smoothstep(1.9, 0.7, h) * (seaAt(x, z) > 0.02 || h < 1.2 ? 1 : 0)); }
    if (h < WATER_Y + 0.25) mix(tmp, C.wet, smoothstep(0.25, -0.5, h));
    if (MAP.season==='Winter' && !MAP.terrain.coast && h<=.15) {
      tmp[0]=.39+.14*n1;tmp[1]=.62+.18*n1;tmp[2]=.76+.16*n1;
    }
    const pl = MAP.terrain.peakLine ?? 44;
    if (h > 24) mix(tmp, C.rock, smoothstep(24, 63, h) * (0.34 + cliff * 0.66));
    if (h > pl) mix(tmp, C.peak, smoothstep(pl, pl + 29, h) * (1 - cliff * 0.66));
    // Wind-scoured shoulders and damp hollows use only the baked vertex palette.
    const patch = vnoise(x*0.16,z*0.12,23);
    if (MAP.weather.precip==='snow') {
      const drift = 0.66*vnoise(x*0.04+z*0.08,z*0.17,81)+0.34*n1;
      mix(tmp,iceShadow,0.65*smoothstep(0.32,0.75,drift));
      mix(tmp,snowCrest,0.36*smoothstep(0.38,0.1,drift));
      mix(tmp,C.rock,0.74*smoothstep(0.38,0.76,slope+patch*0.23));
    } else {
      if (rd<6) mix(tmp,C.dirtDark,0.15*smoothstep(0.42,0.86,patch)*smoothstep(5,2,rd));
      else if (dr<18) mix(tmp,C.wet,0.56*smoothstep(0.32,0.73,patch)*smoothstep(18,10,dr));
      else if (h<22) mix(tmp,C.dry,0.33*smoothstep(0.47,0.84,patch));
    }
    if(this.meadowTint){
      // Match ForestFloor's light and growth patches while retaining the baked
      // relief and shade. Leave painted surfaces and the tactical map alone.
      const seed=MAP.terrain.seed;
      const light=vnoise(x*.19,z*.22,seed+401);
      const growth=vnoise(x*.097+z*.071,z*.161,seed+384);
      const turf=f>=0 ? 0 : smoothstep(4,8,rd)*smoothstep(16,23,dr)*
        smoothstep(.52,.26,slope)*smoothstep(39,24,h)*smoothstep(WATER_Y+.5,WATER_Y+2,h)*
        smoothstep(-.035,.048,tmp[1]-tmp[0]);
      const shade=1-.45*forest;
      const target=[(.105+.17*light)*shade,(.30+.09*growth+.055*light)*shade,
        (.064+.036*(1-light))*(1-.21*forest)];
      for(let channel=0;channel<3;channel++){
        this.meadowTint[k*3+channel]=turf*.74*(target[channel]/Math.max(.035,tmp[channel])-1);
      }
    }
  }

  /** A vertex contributes to six triangles. Test their combined footprint
   * against the building in both grid and local axes, including rotated corners. */
  private footprint(x:number, z:number, w:number, d:number, yaw:number, stride:number, visit:(k:number)=>void) {
    const c=Math.cos(yaw), s=Math.sin(yaw), step=G*stride;
    const ex=(Math.abs(c)*w+Math.abs(s)*d)/2, ez=(Math.abs(s)*w+Math.abs(c)*d)/2;
    const i0=Math.max(0,Math.floor((x-ex+this.half)/step));
    const j0=Math.max(0,Math.floor((z-ez+this.half)/step));
    const i1=Math.min((this.N-1)/stride,Math.ceil((x+ex+this.half)/step));
    const j1=Math.min((this.N-1)/stride,Math.ceil((z+ez+this.half)/step));
    const axis=Math.max(Math.abs(c),Math.abs(s));
    const u=w/2+step*Math.max(axis,Math.abs(c+s)), v=d/2+step*Math.max(axis,Math.abs(c-s));
    const diagonal=(Math.abs(c-s)*w+Math.abs(c+s)*d)/2+step;
    for(let j=j0;j<=j1;j++) for(let i=i0;i<=i1;i++) {
      const dx=i*step-this.half-x, dz=j*step-this.half-z;
      if(Math.abs(dx*c-dz*s)<=u && Math.abs(dx*s+dz*c)<=v && Math.abs(dx+dz)<=diagonal)
        visit((j*this.N+i)*stride);
    }
  }

  /** Cut the high side only. Preserve the downhill terrain, so foundations
   * and steps meet the original slope without filling valleys or waterways. */
  gradeBuilding(x:number,z:number,w:number,d:number,yaw:number,y:number) {
    this.footprint(x,z,w,d,yaw,1,k=>{ if(this.heights[k]>y)this.heights[k]=y; });
  }

  /** Bury a support below all terrain triangles it can touch, including
   * those in the reduced-detail mesh used at a distance. */
  footing(x:number,z:number,w:number,d:number,yaw:number) {
    let bottom=this.heightAt(x,z);
    const sample=(k:number)=>{ bottom=Math.min(bottom,this.heights[k]); };
    this.footprint(x,z,w,d,yaw,1,sample);
    if(this.half>400)this.footprint(x,z,w,d,yaw,2,sample);
    if(this.half>700)this.footprint(x,z,w,d,yaw,4,sample);
    return bottom-.15;
  }

  /** Exact height of the rendered triangle surface. */
  heightAt(x: number, z: number): number {
    let fx = (x + this.half) / G, fz = (z + this.half) / G;
    if (fx < 0) fx = 0; else if (fx > this.N - 1.001) fx = this.N - 1.001;
    if (fz < 0) fz = 0; else if (fz > this.N - 1.001) fz = this.N - 1.001;
    const i = fx | 0, j = fz | 0;
    fx -= i; fz -= j;
    const h = this.heights, k = j * this.N + i;
    const h00 = h[k], h10 = h[k + 1], h01 = h[k + this.N], h11 = h[k + this.N + 1];
    if (fx + fz <= 1) return h00 + (h10 - h00) * fx + (h01 - h00) * fz;
    return h11 + (h01 - h11) * (1 - fx) + (h10 - h11) * (1 - fz);
  }

  /** March a ray across the heightfield. Returns hit distance or maxDist. */
  raycast(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, step = 1.5): number {
    let t = 0, prev = 0;
    while (t < maxDist) {
      t = Math.min(maxDist, t + step);
      const y = oy + dy * t;
      if (y > (this.half>700 ? 420 : 80) && dy >= 0) return maxDist;
      if (y < this.heightAt(ox + dx * t, oz + dz * t)) {
        let a = prev, b = t;
        for (let i = 0; i < 6; i++) {
          const m = (a + b) * 0.5;
          if (oy + dy * m < this.heightAt(ox + dx * m, oz + dz * m)) b = m; else a = m;
        }
        return a;
      }
      prev = t;
      if (t > 40) step = Math.max(step, 2.5);
    }
    return maxDist;
  }

  dispose(scene: THREE.Scene) {
    for (const m of this.meshes) { scene.remove(m); m.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); release(m); }
    this.meshes.length = 0;
  }

  buildMeshes(scene: THREE.Scene) {
    LOOK.ground.value.set(...groundFinish(MAP));
    const chunks = Math.ceil((this.N - 1) / CHUNK_CELLS);
    for (let cj = 0; cj < chunks; cj++) for (let ci = 0; ci < chunks; ci++) { const mesh = this.buildChunk(ci, cj); scene.add(mesh); this.meshes.push(mesh); }
  }

  /**
   * Recompute heights, colours and meshes for one rectangle of the world. The editor calls this many times a second
   * while a brush stroke is in progress, instead of regenerating the whole battlefield.
   */
  patch(scene: THREE.Scene, x0: number, z0: number, x1: number, z1: number) {
    const cl = (v: number) => (v < 0 ? 0 : v > this.N - 1 ? this.N - 1 : v);
    const ia = cl(Math.floor((x0 + this.half) / G) - 1), ib = cl(Math.ceil((x1 + this.half) / G) + 1);
    const ja = cl(Math.floor((z0 + this.half) / G) - 1), jb = cl(Math.ceil((z1 + this.half) / G) + 1);
    const h = this.heights;
    for (let j = ja; j <= jb; j++) for (let i = ia; i <= ib; i++) h[j * this.N + i] = heightFn(-this.half + i * G, -this.half + j * G);
    for (let j = cl(ja - 2); j <= cl(jb + 2); j++) for (let i = cl(ia - 2); i <= cl(ib + 2); i++) {
      const k = j * this.N + i;
      const hx = h[j * this.N + Math.min(this.N - 1, i + 1)] - h[j * this.N + Math.max(0, i - 1)], hz = h[Math.min(this.N - 1, j + 1) * this.N + i] - h[Math.max(0, j - 1) * this.N + i];
      this.biome(-this.half + i * G, -this.half + j * G, h[k], Math.hypot(hx, hz) / (2 * G), k);
      this.colors[k * 3] = tmp[0]; this.colors[k * 3 + 1] = tmp[1]; this.colors[k * 3 + 2] = tmp[2];
    }
    const chunks = Math.ceil((this.N - 1) / CHUNK_CELLS), cc = (v: number) => Math.max(0, Math.min(chunks - 1, Math.floor(v / CHUNK_CELLS)));
    for (let cj = cc(ja - 3); cj <= cc(jb + 2); cj++) for (let ci = cc(ia - 3); ci <= cc(ib + 2); ci++) {
      const idx = cj * chunks + ci, old = this.meshes[idx];
      if (!old) continue;
      scene.remove(old); old.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); release(old);
      const mesh = this.buildChunk(ci, cj);
      scene.add(mesh); this.meshes[idx] = mesh;
    }
  }

  /** A chunk: on the standard and smaller battlefields one full-detail mesh; on larger ones a LOD with a half-detail copy. */
  private buildChunk(ci: number, cj: number): THREE.Object3D {
    if (this.half <= 400) return this.chunkMesh(ci,cj,1);
    const stream = this.half>700;
    // Preserve the cliff edges around the objective corridor in the low
    // mesh. Above the snow line the farther ridges need only a 10 m grid.
    const coarse=this.chunkMesh(ci,cj,stream && Math.abs((cj+.5)*G*CHUNK_CELLS-this.half)>200 ? 4 : 2);
    const lod=stream ? new StreamingChunk(coarse,this.detailDistance,()=>this.chunkMesh(ci,cj,1).geometry) :
      new THREE.LOD().addLevel(this.chunkMesh(ci,cj,1),0).addLevel(coarse,this.detailDistance);
    // LOD picks a level by its own position, so put it at the chunk's centre and the meshes back by the same amount
    const c = ((stream ? coarse : lod.levels[0].object) as THREE.Mesh).geometry.boundingSphere!.center;
    lod.position.copy(c);
    for (const l of lod.levels) { l.object.position.set(-c.x, -c.y, -c.z); l.object.updateMatrix(); }
    lod.updateMatrix(); lod.updateMatrixWorld(true);
    // The chunk centre stays fixed when the LOD switches geometry.
    lod.matrixAutoUpdate = false;
    return lod;
  }

  private chunkMesh(ci: number, cj: number, st: 1 | 2 | 4): THREE.Mesh {
    // Only the two chunks between the western camp and the orchard arch.
    const originX=ci*CHUNK_CELLS*G-this.half, originZ=cj*CHUNK_CELLS*G-this.half;
    const mat = MAP.id==='kingsfall' && originZ===0 && (originX===-300 || originX===-200)
      ? marketTerrain() : this.meadowTint ? meadowTerrain() : terrainMat;
    const cells = this.N - 1;
    const h = this.heights, c = this.colors;
    const a = new THREE.Vector3(), b = new THREE.Vector3(), nrm = new THREE.Vector3();
    {
      const i0 = ci * CHUNK_CELLS, j0 = cj * CHUNK_CELLS;
      const i1 = Math.min(cells, i0 + CHUNK_CELLS), j1 = Math.min(cells, j0 + CHUNK_CELLS);
      // Keep every perimeter sample even on the 10 m grid. A wall below the
      // coarse edge leaves a hole wherever the finer side rises above it.
      const edgeSegments = 2 * (i1 - i0 + j1 - j0) / st;
      const tris = ((i1 - i0) * (j1 - j0) * 2) / (st * st) + edgeSegments * (st - 1);
      const pos = new Float32Array(tris * 9), nor = new Float32Array(tris * 9), colr = new Float32Array(tris * 9);
      const tracks = new Int8Array(tris * 12);
      const tint=this.meadowTint ? new Float32Array(colr.length) : undefined;
      let p = 0;
      // Near tiles are assembled mid-frame as the camera moves. Reuse these
      // scratch arrays instead of allocating four arrays per triangle.
      const ids = [0,0,0], vx = [0,0,0], vy = [0,0,0], vz = [0,0,0];
      const tri = (ia: number, ib: number, ic: number, seed: number) => {
        ids[0]=ia; ids[1]=ib; ids[2]=ic;
        for (let q = 0; q < 3; q++) {
          const id = ids[q];
          vx[q]=-this.half + (id % this.N) * G; vz[q]=-this.half + Math.floor(id / this.N) * G; vy[q]=h[id];
        }
        a.set(vx[1] - vx[0], vy[1] - vy[0], vz[1] - vz[0]);
        b.set(vx[2] - vx[0], vy[2] - vy[0], vz[2] - vz[0]);
        nrm.crossVectors(a, b).normalize();
        const j = 0.94 + hash2(ia, seed, 77) * 0.12;
        const r = (c[ia * 3] + c[ib * 3] + c[ic * 3]) / 3 * j;
        const g = (c[ia * 3 + 1] + c[ib * 3 + 1] + c[ic * 3 + 1]) / 3 * j;
        const bl = (c[ia * 3 + 2] + c[ib * 3 + 2] + c[ic * 3 + 2]) / 3 * j;
        for (let q = 0; q < 3; q++) {
          pos[p] = vx[q]; pos[p + 1] = vy[q]; pos[p + 2] = vz[q];
          nor[p] = nrm.x; nor[p + 1] = nrm.y; nor[p + 2] = nrm.z;
          // blend the surface type across the face (soft road and field edges) but keep a little per-face tone
          const id = ids[q];
          if(tint && this.meadowTint){
            for(let channel=0;channel<3;channel++) tint[p+channel]=this.meadowTint[id*3+channel];
          }
          const dst = (p / 3) * 4, ptr = id * 4;
          tracks[dst] = this.roads[ptr]; tracks[dst+1] = this.roads[ptr+1];
          tracks[dst+2] = this.roads[ptr+2]; tracks[dst+3] = this.roads[ptr+3];
          colr[p] = (c[id * 3] * 0.7 + r * 0.3 / j) * j; colr[p + 1] = (c[id * 3 + 1] * 0.7 + g * 0.3 / j) * j; colr[p + 2] = (c[id * 3 + 2] * 0.7 + bl * 0.3 / j) * j;
          p += 3;
        }
      };
      const N = this.N, dj = N * st;
      // Split only the outer triangle of each edge cell. Where two edges
      // meet, join the two runs of perimeter samples one pair at a time.
      const border = (k:number, sign:number, alongZ:boolean, alongX:boolean, seed:number) => {
        const z=sign*N, x=sign;
        for (let d=1; d<=st; d++) {
          if (alongZ && alongX) {
            tri(k+(d-1)*z,k+d*z,k+d*x,seed);
            if (d>1) tri(k+(d-1)*z,k+d*x,k+(d-1)*x,seed);
          } else if (alongZ) tri(k+(d-1)*z,k+d*z,k+st*x,seed);
          else tri(k+(d-1)*x,k+st*z,k+d*x,seed);
        }
      };
      for (let j = j0; j < j1; j += st) for (let i = i0; i < i1; i += st) {
        const k = j * N + i;
        if (st>1 && (i===i0 || j===j0)) border(k,1,i===i0,j===j0,1);
        else tri(k, k + dj, k + st, 1);
        if (st>1 && (i+st===i1 || j+st===j1)) border(k+dj+st,-1,i+st===i1,j+st===j1,2);
        else tri(k + st, k + dj, k + dj + st, 2);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(colr, 3));
      if(tint) geo.setAttribute('meadowTint',new THREE.BufferAttribute(tint,3));
      geo.setAttribute('road', new THREE.BufferAttribute(tracks, 4, true));
      geo.computeBoundingSphere();
      geo.computeBoundingBox();
      const version=MAP.id==='warcamp'
        ? (import.meta.env.DEV&&typeof location!=='undefined'?new URLSearchParams(location.search).get('grove'):null)??'V3'
        :null;
      const study=version==='V3';
      const review=(study||version==='V2')&&originX<=-76&&originX+CHUNK_CELLS*G>=(study?-102:-94)
        &&originZ<(study?4:0)&&originZ+CHUNK_CELLS*G>=(study?-22:-18);
      const mesh = new THREE.Mesh(geo, review?woodlandGround(study):mat);
      mesh.receiveShadow = true;
      mesh.matrixAutoUpdate = false;
      return mesh;
    }
  }

  /** Top-down image of the playable area (1 px per metre before scaling) for tactical maps. */
  renderMap(size: number): HTMLCanvasElement {
    const cv = document.createElement('canvas');
    cv.width = cv.height = size;
    const ctx = cv.getContext('2d')!;
    const img = ctx.createImageData(size, size);
    const d = img.data;
    const toS = (v: number) => Math.round(255 * Math.pow(Math.min(1, Math.max(0, v)), 1 / 2.2));
    for (let py = 0; py < size; py++) {
      const z = -MAP_HALF + ((py + 0.5) / size) * MAP_HALF * 2;
      for (let px = 0; px < size; px++) {
        const x = -MAP_HALF + ((px + 0.5) / size) * MAP_HALF * 2;
        const fi = (x + this.half) / G, fj = (z + this.half) / G;
        const i = Math.min(this.N - 2, fi | 0), j = Math.min(this.N - 2, fj | 0);
        const tx = fi - i, tz = fj - j;
        const k = j * this.N + i;
        const s = (o: number) => lerp(lerp(this.colors[k * 3 + o], this.colors[(k + 1) * 3 + o], tx), lerp(this.colors[(k + this.N) * 3 + o], this.colors[(k + this.N + 1) * 3 + o], tx), tz);
        const hh = this.heightAt(x, z);
        const shade = 1 + (this.heightAt(x - 3, z - 3) - this.heightAt(x + 3, z + 3)) * 0.07;
        let r = s(0) * shade, g = s(1) * shade, b = s(2) * shade;
        // tactical tint: slightly desaturated and cooled
        const l = (r + g + b) / 3;
        r = lerp(r, l, 0.35) * 0.9; g = lerp(g, l, 0.3) * 0.95; b = lerp(b, l, 0.25);
        if (hh < WATER_Y) { r = 0.09; g = 0.2; b = 0.3; }
        else if (Math.abs((hh % 4) - 2) > 1.92) { r *= 0.86; g *= 0.86; b *= 0.86; }
        const o = (py * size + px) * 4;
        d[o] = toS(r); d[o + 1] = toS(g); d[o + 2] = toS(b); d[o + 3] = 255;
      }
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }

  /** True where scatter vegetation may grow. */
  isWild(x: number, z: number) {
    if (MAP.id==='titans-reach') {
      // A tree's entire root ball must fit on the shelf. Keep the bridge
      // shoes and the pickup apron clear even before the deck extends.
      if(Math.abs(x+205)<37 && Math.abs(z)<21 || Math.abs(x+610)<40 && Math.abs(z)<46 ||
          Math.abs(x-367)<49 && Math.abs(z)<26 || Math.abs(x-380)<10 && Math.abs(z)<69 ||
          Math.abs(x-609)<44 && Math.abs(z)<57) return false;
      if(Math.abs(this.heightAt(x+1.5,z)-this.heightAt(x-1.5,z))>1.9 ||
          Math.abs(this.heightAt(x,z+1.5)-this.heightAt(x,z-1.5))>1.9) return false;
    }
    return siteDist(x, z) > 8 && roadDist(x, z) > 6.5 && Math.abs(x - riverX(z)) > 15 && fieldAt(x, z) < 0;
  }

  /** Order-independent fingerprint of the generated heights, for reproducibility checks. */
  fingerprint() {
    let a = 2166136261;
    for (let i = 0; i < this.heights.length; i += 7) a = Math.imul(a ^ Math.round(this.heights[i] * 1000), 16777619);
    return a >>> 0;
  }
}
