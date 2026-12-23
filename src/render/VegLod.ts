import { campCoverVisible } from './CampSubmission';
import { VegetationView } from './VegetationView';
import * as THREE from 'three/webgpu';
import type { CoverField } from './CoverField';

/**
 * Per-instance levels of detail for the woodland vegetation (Phase 7B §9).
 *
 * Each tree sector keeps its instances (matrix, colour, position) once, and one InstancedMesh per level.
 * As the camera moves, every instance is written into the mesh of the level its distance calls for:
 *  - trees: full model near, a simpler model at mid range, a silhouette in the distance; the distant level casts no
 *    shadow (it lies outside the shadow map's reach anyway, and skipping it keeps it out of the shadow pass's work);
 *  - ground cover: the full clump near, then only a share of the clumps (a fixed, random-looking subset, so nothing
 *    flickers) as a lighter clump, out to the culler's ground-cover range.
 * The distance culler caches one sphere per sector. Frustum culling uses each level's current occupants.
 * Re-sorting happens when the camera has moved 4 m, or when a sector the culler had hidden comes back.
 */
export interface VegLevels {
  /** geometry per level: trees 5 (hero through horizon) or 3 for legacy callers, ground cover 2 (near, thinned) */
  geos: THREE.BufferGeometry[];
  shadow: boolean[];
  grass: boolean;
  /** Offset the switch distances per tree so a grove never changes as a unit. */
  stagger?: boolean;
  /** Large crowns occupy more screen space at the same distance. */
  rangeScale?: number;
  hysteresis?: number;
  fadeShadows?:(group:Group,cam:THREE.Vector3,range:number)=>void;
  oakView?:(index:number,band:number,slot:number,matrix:ArrayLike<number>)=>void;
}
interface Group {
  levels: VegLevels; n: number;
  mats: Float32Array; cols: Float32Array; xz: Float32Array; keep: Float32Array;
  meshes: VegetationMesh[];
  padding: number;
  sphere: THREE.Sphere;
  /** Common LOD, -1 for mixed batches, -2 on invalidation, -3 past the horizon. */
  uniform: number;
  counts: Uint32Array;
  membership: Int8Array;
  distanceFactor: Float32Array;
  minFactor: number;
  maxFactor: number;
  stale: boolean;
  bounds?: Float32Array;
  hidden?: Uint8Array;
  slots?: Uint32Array;
  front: Uint32Array;
}

/** distances in metres; the quality preset sets them, touch devices take 70 % */
export interface VegRanges { near: number; mid: number; grassNear: number; grassKeep: number; sparse?: boolean }

/** A sector can have several empty detail levels. Exclude them before Three
 * sorts and prepares materials for each pass. Keep visible for the distance
 * culler and the next re-sort. Shader warm-up disables frustum culling. */
export class VegetationMesh extends THREE.InstancedMesh {
  // The distance culler caches the permanent sector sphere. Frustum tests
  // can use a tighter bound around just this level's current occupants.
  // Casting meshes keep the complete batch for the sun. Only the main
  // perspective pass draws the compact visible prefix.
  mainCamera?: THREE.Camera;
  campCover=false;
  forestBatch=false;
  private forestLayers=false;
  enableForestBatch(){
    this.forestBatch=true;
    if(this.forestLayers || !this.castShadow)return;
    this.forestLayers=true;
    // A zero-length visible prefix previously reached onBeforeRender only
    // to draw zero instances. Shadow cameras still need the entire suffix.
    const test=this.layers.test;
    this.layers.test=layers=>{
      if(this.forestBatch && !this.prefix && this.mainCamera?.layers===layers)return false;
      return test.call(this.layers,layers);
    };
  }
  prefix=0;
  total=0;
  override onBeforeRender(_renderer: unknown, _scene: THREE.Scene, camera: THREE.Camera) {
    if(this.mainCamera) this.count=camera===this.mainCamera?this.prefix:this.total;
  }
  override onAfterRender() {
    if(this.mainCamera) this.count=this.total;
  }
  readonly occupied=new THREE.Box3();
  readonly local=new THREE.Sphere();
  // Bounds follow packed slots, including the shadow-only suffix.
  // Gaps between crowns must not submit an entire sector.
  crowns?: Float32Array;
  private readonly transformed=new THREE.Sphere();
  private readonly box=new THREE.Box3();
  override intersectsFrustum(frustum: Parameters<THREE.InstancedMesh['intersectsFrustum']>[0]) {
    if(!this.count)return false;
    if(this.campCover)return campCoverVisible(this,frustum,this.transformed);
    if(this.local.isEmpty())return super.intersectsFrustum(frustum);
    // Packed trees normally use world coordinates. Preserve the transformed
    // path for moved parents, rotations and nonuniform scale.
    if(this.forestBatch && this.matrixWorld.equals(forestIdentity)){
      if(!frustum.intersectsSphere(this.local)||!frustum.intersectsBox(this.occupied))return false;
      if(!this.crowns)return true;
      for(let i=0;i<this.count*4;i+=4){
        this.transformed.center.fromArray(this.crowns,i);
        this.transformed.radius=this.crowns[i+3];
        if(frustum.intersectsSphere(this.transformed))return true;
      }
      return false;
    }
    if(!frustum.intersectsSphere(this.transformed.copy(this.local).applyMatrix4(this.matrixWorld))
      || !frustum.intersectsBox(this.box.copy(this.occupied).applyMatrix4(this.matrixWorld)))return false;
    if(!this.crowns)return true;
    // The sphere and box above reject whole sectors first. Stop on the
    // first visible crown. Reuse the scratch sphere across camera passes.
    for(let i=0;i<this.count*4;i+=4){
      this.transformed.center.fromArray(this.crowns,i);
      this.transformed.radius=this.crowns[i+3];
      if(frustum.intersectsSphere(this.transformed.applyMatrix4(this.matrixWorld)))return true;
    }
    return false;
  }
}

export class VegLod {
  campSubmission=false;
  forestSubmission=false;
  constructor(public viewCulling = false) {}
  private view = new VegetationView();
  groups: Group[] = [];
  private fading: Group[] = [];
  cover: CoverField[] = [];
  /** every mesh made here that holds ground cover (the quality's ground-cover switch and range apply to them) */
  grassMeshes: THREE.InstancedMesh[] = [];
  r: VegRanges = { near: 40, mid: 120, grassNear: 25, grassKeep: 0.4 };
  private point=new THREE.Vector3();
  private pose=new THREE.Matrix4();
  private crown=new THREE.Sphere();
  private last = new THREE.Vector3(1e9, 0, 1e9);
  private t = 0;
  private projection = 1;
  private compact = false;
  private resetBands=false;
  private horizon = Infinity;

  /** Quantize projected size so a scope animation does not sort on every frame. */
  setProjection(camera: THREE.PerspectiveCamera, pixels: number, fogFar=Infinity) {
    const focal=camera.projectionMatrix.elements[5]*Math.sqrt(pixels/900);
    const next=Math.max(.75,Math.min(1.5,Math.round(focal*.7*4)/4));
    // The fog shader uses radial distance. Round outward to avoid rebuilding
    // far batches every frame as weather changes. Include camera motion.
    const horizon=this.compact ? Math.ceil(fogFar*1.08/16)*16+4 : Infinity;
    if(next===this.projection && horizon===this.horizon)return;
    this.horizon=horizon;
    this.projection=next;
    this.t=0;
    for(const g of this.groups) g.stale=true;
  }
  /** instances written at the last re-sort, for the stats */
  written = 0;

  add(levels: VegLevels, mats: Float32Array, cols: Float32Array, mat: THREE.Material, receive: boolean): THREE.InstancedMesh[] {
    const n = mats.length / 16, xz = new Float32Array(n * 2), keep = new Float32Array(n);
    const c = new THREE.Vector3(), box = new THREE.Box3();
    const distanceFactor=new Float32Array(n);
    let minFactor=Infinity, maxFactor=0;
    let maxS = 1, radius = 0;
    for (const g of levels.geos) {
      if (!g.boundingSphere) g.computeBoundingSphere();
      radius=Math.max(radius,g.boundingSphere!.radius+g.boundingSphere!.center.length());
    }
    for (let i = 0; i < n; i++) {
      const x = mats[i * 16 + 12], y = mats[i * 16 + 13], z = mats[i * 16 + 14];
      xz[i * 2] = x; xz[i * 2 + 1] = z;
      box.expandByPoint(c.set(x, y, z));
      for(let j=i*16;j<i*16+12;j+=4) maxS=Math.max(maxS,Math.hypot(mats[j],mats[j+1],mats[j+2]));
      // a stable share for thinning: a hash of the position, not the order instances were placed in
      const h = Math.sin(x * 12.9898 + z * 78.233) * 43758.5453;
      keep[i] = h - Math.floor(h);
      const size=levels.geos.length===5 ? Math.min(1.35,Math.max(.8,Math.sqrt(Math.abs(mats[i*16+5])))) : 1;
      distanceFactor[i]=(levels.stagger?.93+keep[i]*.14:1)/size;
      minFactor=Math.min(minFactor,distanceFactor[i]);
      maxFactor=Math.max(maxFactor,distanceFactor[i]);
    }
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    sphere.radius += maxS * radius + 0.6; // include branch sway
    const meshes = levels.geos.map((g, l) => {
      const m = new VegetationMesh(g, mat, n);
      m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
      m.count = 0;
      m.castShadow = levels.shadow[l];
      m.receiveShadow = receive && l<2;
      m.matrixAutoUpdate = false;
      m.boundingSphere = sphere.clone();
      m.userData.vegLevel = l;
      if(l>=3 && levels.geos.length===5)m.crowns=new Float32Array(n*4);
      if (levels.grass) this.grassMeshes.push(m);
      return m;
    });
    this.groups.push({ levels, n, mats, cols, xz, keep, meshes, sphere, padding:maxS*radius+.6, distanceFactor, minFactor, maxFactor, front:new Uint32Array(meshes.length), membership:new Int8Array(n).fill(-2), counts:new Uint32Array(meshes.length), uniform: -2, stale: true });
    if(levels.fadeShadows)this.fading.push(this.groups[this.groups.length-1]);
    return meshes;
  }

  setRanges(r: VegRanges, touch: boolean, scale = 1) {
    const k = touch ? 0.7 : 1;
    const nr = {
      near: r.near * k * scale, mid: r.mid * k * scale,
      grassNear: Math.min(60, r.grassNear * scale) * k,
      grassKeep: Math.min(1, r.grassKeep * scale) * (touch ? 0.6 : 1),
      sparse: r.sparse,
    };
    const compact=touch||!!r.sparse;
    if (compact===this.compact && nr.near === this.r.near && nr.mid === this.r.mid && nr.grassNear === this.r.grassNear && nr.grassKeep === this.r.grassKeep && nr.sparse===this.r.sparse) return;
    this.resetBands=true;
    this.compact=compact;
    this.r = nr;
    this.t = 0;
    for (const field of this.cover) field.invalidate();
    for (const g of this.groups) { g.uniform = -2; g.stale = true; }
  }

  private band(g:Group, d:number) {
    const scale=g.levels.rangeScale??1;
    if(g.meshes.length!==5) return d<this.r.near*scale?0:d<this.r.mid*scale?1:2;
    const projected=d/(scale*this.projection);
    if(!this.compact && projected<this.r.near*.55) return 0;
    if(projected<this.r.near*1.06) return 1;
    if(projected<this.r.mid*.92) return 2;
    return projected<this.r.mid*1.96?3:4;
  }

  private level(g: Group, i: number, cx: number, cz: number, continuous:boolean): number {
    const d = g.levels.stagger ?
      Math.sqrt((g.xz[i*2]-cx)**2+(g.xz[i*2+1]-cz)**2+(g.mats[i*16+13]+4-this.last.y)**2) :
      Math.hypot(g.xz[i * 2] - cx, g.xz[i * 2 + 1] - cz);
    if (g.levels.grass) return d < this.r.grassNear ? 0 : g.keep[i] < this.r.grassKeep ? 1 : -1;
    if(g.meshes.length===5 && d>this.horizon+g.padding+4)return -1;
    const distance=d*g.distanceFactor[i], next=this.band(g,distance)
    const margin=g.levels.hysteresis,prev=g.membership[i]
    if(continuous && margin && prev>=0 && next!==prev && this.band(g,distance+(next>prev?-margin:margin))===prev)return prev
    return next;
  }

  /** Re-sort instances between levels. Cheap when the camera has not moved: only sectors that came back into view. */
  update(dt: number, cam: THREE.Vector3, force = false, camera?: THREE.PerspectiveCamera, peripheral = 0) {
    const turned = this.view.changed(this.viewCulling ? camera : undefined, peripheral);
    this.sortBands(dt,cam,force,turned,this.viewCulling?camera:undefined);
    for(const g of this.fading)if(!g.stale && (!this.viewCulling || g.counts[0] || g.counts[1]))g.levels.fadeShadows!(g,cam,this.r.near*this.projection);
  }
  private sortBands(dt:number,cam:THREE.Vector3,force:boolean,turned:boolean,camera?:THREE.Camera){
    this.t -= dt;
    // A jump across sectors has no continuous approach to preserve.
    const step2=cam.distanceToSquared(this.last);
    const moved = step2 > 16;
    const continuous=!this.resetBands && step2<32*32;
    this.resetBands=false;
    if(camera && !turned && !moved && !force){
      for(const field of this.cover)field.prepare(cam,this.last);
    }
    if (!turned && !force && !moved && this.t > 0) return;
    this.t = 0.25;
    if (moved || force) this.last.copy(cam);
    const cx = this.last.x, cz = this.last.z;
    this.written = 0;
    for (const field of this.cover) this.written+=field.update(this.last,this.r,moved||force||turned,this.view,!!camera,this.campSubmission);
    for (const g of this.groups) {
      const shown = g.meshes[0].visible;
      if (!shown && !force) { g.stale = true; continue; }
      if (!turned && !moved && !g.stale && !force) continue;
      const repack = !!camera || turned || !!g.hidden && g.stale;
      const restore = !camera && !!g.hidden;
      if(restore){
        g.hidden=undefined;
        g.bounds=undefined;
        g.slots=undefined;
      }
      const initial = camera && !g.hidden;
      if(initial){
        g.bounds=new Float32Array(g.n*4);
        g.hidden=new Uint8Array(g.n);
        g.slots=new Uint32Array(g.n);
      }
      g.stale = false;
      // the whole sector at one level? (its nearest and farthest points fall in the same band)
      const dc = g.levels.stagger ? this.last.distanceTo(g.sphere.center) : Math.hypot(g.sphere.center.x - cx, g.sphere.center.z - cz);
      const lo=Math.max(0,dc-g.sphere.radius)*g.minFactor, hi=(dc+g.sphere.radius)*g.maxFactor;
      // A sector entirely beyond the last transition cannot change LOD
      // or visible prefix, including the hysteresis margin.
      const first=this.band(g,lo);
      const beyond=g.meshes.length===5 && dc-g.sphere.radius>this.horizon+4;
      const inside=g.meshes.length!==5 || dc+g.sphere.radius<this.horizon;
      const distant=camera && inside && g.meshes.length===5 &&
        this.band(g,lo-(g.levels.hysteresis??0))===4;
      const uni=beyond?-3:distant?4:g.levels.hysteresis?-1:inside && !g.levels.grass && first===this.band(g,hi)?first:-1;
      const portraits=g.meshes[2]?.geometry.userData.oakPortrait===true
      if (!portraits && uni !== -1 && g.uniform === uni && (!repack || uni>=3 || beyond)) continue;
      g.uniform = uni;
      // Static transforms never change within a sector. Only rebuild the
      // source and destination batches of trees that crossed a boundary.
      let dirty=initial || restore ? 7 : 0;
      // Only the V4 review oaks use a single upright distant portrait.
      // Refresh occupied portrait bands on camera movement, leaving the
      // original transforms available when a tree returns to 3D.
      if(portraits&&(moved||force))for(let l=2;l<g.meshes.length;l++){
        if(g.counts[l])dirty|=1<<l
      }
      for(let i=0;i<g.n;i++){
        const prev=g.membership[i], next=beyond?-1:uni>=0?uni:this.level(g,i,cx,cz,continuous);
        // Keep hysteresis independent of orientation. The two cheapest
        // bands already have fine-grained crown tests at draw time.
        if(repack && g.hidden && next>=0 && next<3){
          // Use each sculpted crown's transformed sphere rather than the
          // largest tree in its sector. Upright portraits rotate with the eye.
          const b=g.bounds!, j=4*i;
          if(initial || prev!==next){
            if(portraits && next===2){
              b[j]=g.xz[2*i]; b[j+1]=g.mats[i*16+13]; b[j+2]=g.xz[2*i+1]; b[j+3]=g.padding;
            }else{
              this.crown.copy(g.meshes[next].geometry.boundingSphere!).applyMatrix4(this.pose.fromArray(g.mats,i*16));
              this.crown.center.toArray(b,j);
              b[j+3]=this.crown.radius+.6;
            }
          }
          const hidden=Number(this.view.outside(b[j]-cx,b[j+1]-this.last.y,b[j+2]-cz,b[j+3]));
          if(g.hidden[i]!==hidden) dirty|=1<<next;
          g.hidden[i]=hidden;
        }
        if(prev===next)continue;
        if(prev>=0)dirty|=1<<prev;
        if(next>=0)dirty|=1<<next;
        g.membership[i]=next;
      }
      if(!dirty)continue;
      const counts = g.counts;
      for(let l=0;l<g.meshes.length;l++)if(dirty&(1<<l)){
        if(restore && l<3)g.meshes[l].crowns=undefined;
        g.meshes[l].occupied.makeEmpty();
        counts[l]=0;
        g.front[l]=0;
      }
      // Reserve the visible prefix first. Shadow-only slots follow in
      // source order, sharing the same matrix and color buffers.
      if(g.hidden)for(let i=0;i<g.n;i++){
        const l=g.membership[i];
        if(l>=0 && l<3 && (dirty&(1<<l)) && !g.hidden[i])counts[l]++;
      }
      for (let i = 0; i < g.n; i++) {
        const l=g.membership[i];
        if (l<0 || !(dirty&(1<<l))) continue;
        const m = g.meshes[l];
        this.point.fromArray(g.mats,i*16+12);
        const split=g.hidden && l<3;
        if(split && g.hidden![i] && !g.levels.shadow[l])continue;
        const j=split && !g.hidden![i]?g.front[l]++:counts[l]++;
        if(g.slots)g.slots[i]=j;
        m.occupied.expandByPoint(this.point);
        if(split){
          // Reuse the wind-padded bounds already calculated for side planes.
          // Allocate only for populated bands and grow geometrically.
          if(!m.crowns || m.crowns.length<4*(j+1)){
            const larger=new Float32Array(Math.min(g.n*4,Math.max(32,(m.crowns?.length??0)*2)));
            if(m.crowns)larger.set(m.crowns);
            m.crowns=larger;
          }
          for(let k=0;k<4;k++)m.crowns[4*j+k]=g.bounds![4*i+k];
        }else if(m.crowns && l>=3){
          this.crown.copy(m.geometry.boundingSphere!).applyMatrix4(this.pose.fromArray(g.mats,i*16));
          this.crown.center.toArray(m.crowns,j*4);
          m.crowns[j*4+3]=this.crown.radius+.6;
        }
        const matrix=m.instanceMatrix.array, color=m.instanceColor!.array;
        for(let k=0;k<16;k++) matrix[j*16+k]=g.mats[i*16+k];
        if(portraits&&l>=2){
          const dx=cx-this.point.x,dz=cz-this.point.z,offset=j*16
          const d=Math.hypot(dx,dz)||1
          const w=Math.hypot(matrix[offset],matrix[offset+1],matrix[offset+2])
          matrix[offset]=w*dz/d;matrix[offset+1]=0;matrix[offset+2]=-w*dx/d
          matrix[offset+8]=dx/d;matrix[offset+9]=0;matrix[offset+10]=dz/d
          g.levels.oakView?.(i,l,j,matrix)
        }
        for(let k=0;k<3;k++) color[j*3+k]=g.cols[i*3+k];
      }
      g.meshes.forEach((m, l) => {
        if(!(dirty&(1<<l)))return;
        if(this.forestSubmission)m.enableForestBatch();
        else m.forestBatch=false;
        m.count = m.total = counts[l];
        m.prefix=g.front[l];
        m.mainCamera=g.levels.shadow[l] && m.prefix<m.total && l<3 ? camera : undefined;
        if (counts[l]) {
          m.occupied.getBoundingSphere(m.local);
          m.occupied.expandByScalar(g.padding);
          m.local.radius+=g.padding;
          if(g.levels.oakView && l>=2)m.geometry.attributes.oakTile.needsUpdate=true;
          for(const attr of [m.instanceMatrix,m.instanceColor!]){
            attr.clearUpdateRanges();
            if(camera && counts[l]<g.n)attr.addUpdateRange(0,counts[l]*attr.itemSize);
            attr.needsUpdate=true;
          }
        }
        this.written += counts[l];
      });
    }
  }
}

const forestIdentity = new THREE.Matrix4();
