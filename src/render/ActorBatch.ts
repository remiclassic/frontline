import * as THREE from 'three/webgpu';
import { lab } from './LivingWorld';
import { sharedMat, release } from '../world/Geo';

/**
 * Draw shared rigid parts through two batched meshes, grouped by shadow settings.
 *
 * The existing meshes stay in the scene graph as transform carriers only (moved to a layer no camera renders), so all
 * the posing code is unchanged. Once a frame their world matrices and visibility are copied into the batch, which the
 * renderer then submits as a single object per pass. Geometry is shared: 40 soldiers with the same leg use one copy.
 */
type PartGroup = {count:number; mesh?:THREE.InstancedMesh};
interface Proxy { ally?:boolean; group?:PartGroup; visible?:boolean; mesh: THREE.Mesh; batch: THREE.BatchedMesh; id: number; vis: boolean; tint: number; geo: THREE.BufferGeometry }

const HIDDEN_LAYER = 5;
const marker = new THREE.Vector4();
const _white = new THREE.Color(1, 1, 1), _c = new THREE.Color();

/** Once a batch has copied the world transforms, the renderer can reuse them
 * for the remaining meshes (cloth, skin, lights) in every pass. Still allow
 * forced updates and the normal traversal before first sync or without a batch. */
export class ActorLayer extends THREE.Group {
  synced = false;
  override updateMatrixWorld(force?: boolean) {
    if (force || !this.synced) super.updateMatrixWorld(force);
  }
}

class Pool {
  mesh: THREE.BatchedMesh;
  geo = new Map<THREE.BufferGeometry, number>();
  verts = 0; maxVerts: number; maxInst: number; inst = 0;
  constructor(scene: THREE.Scene, receive: boolean, maxInst: number, maxVerts: number) {
    this.maxInst = maxInst; this.maxVerts = maxVerts;
    this.mesh = new THREE.BatchedMesh(maxInst, maxVerts, 0, sharedMat);
    // With no vehicles at startup, compiling this batch before it has a
    // vertex layout can leave every structure added later invisible.
    this.mesh.visible = false;
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = receive;
    // parts are culled one by one against each camera; the batch as a whole is always considered
    this.mesh.frustumCulled = false;
    this.mesh.perObjectFrustumCulled = true;
    this.mesh.sortObjects = false;
    scene.add(this.mesh);
  }
  geometry(g: THREE.BufferGeometry) {
    let id = this.geo.get(g);
    if (id !== undefined) return id;
    const n = g.getAttribute('position').count;
    // The non-receiving pool shares one vertex layout between the rigged
    // cast and ordinary props. Zero selects the original material response.
    if (!this.mesh.receiveShadow && !g.hasAttribute('finish')) {
      g.setAttribute('finish',new THREE.BufferAttribute(new Float32Array(n*2),2));
    }
    if (this.verts + n > this.maxVerts) {
      this.maxVerts = Math.max(this.maxVerts * 2, this.verts + n);
      release(this.mesh);
      this.mesh.setGeometrySize(this.maxVerts, 0);
    }
    if (!g.boundingSphere) g.computeBoundingSphere();
    if (!g.boundingBox) g.computeBoundingBox();
    id = this.mesh.addGeometry(g);
    this.mesh.visible = true;
    this.verts += n;
    this.geo.set(g, id);
    return id;
  }
  instance(g: THREE.BufferGeometry) {
    const gid = this.geometry(g);
    if (this.inst + 1 > this.maxInst) {
      this.maxInst *= 2;
      // setInstanceCount replaces the matrix, colour and draw-order textures.
      // Drop the render records for this batch before those textures go away.
      // Otherwise compiled passes keep sampling the original poses while the
      // separately drawn capes continue to follow the soldiers.
      release(this.mesh);
      this.mesh.setInstanceCount(this.maxInst);
    }
    this.inst++;
    return this.mesh.addInstance(gid);
  }
}

export class ActorBatch {
  private proxies = new Map<THREE.Mesh, Proxy>();
  private list: Proxy[] = [];
  /** [0] characters, [1] shadow receivers in battle or non-casters in camp */
  pools: Pool[];
  /** parts drawn last frame / parts known */
  shown = 0;
  // WebGL has multi-draw. WebGPU currently issues one draw per BatchedMesh
  // subrange. Promote repeated rigid parts only while a crowd is on screen.
  instanceCrowds=false;
  readonly groups=new Map<THREE.BufferGeometry,PartGroup>();
  // Separate shared-material props from the cast in the silhouette mask.
  private propPools?: Map<number, Pool>;
  private facePools?: Map<THREE.Material, Pool>;
  private warmInstance?: THREE.InstancedMesh;

  private crowdMesh(geo: THREE.BufferGeometry, capacity: number) {
    const mesh = new THREE.InstancedMesh(geo, sharedMat, capacity);
    mesh.userData.inkActor = true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    mesh.castShadow = true;
    return mesh;
  }

  /** The first six repeated parts switch from batched to instanced draws.
   * Exercise that vertex layout and its shadow pass before the crowd moves. */
  prepareCrowd() {
    if (!this.instanceCrowds) return;
    const part = this.list.find(p => p.batch === this.pools[0].mesh);
    if (!part) return;
    // Disposing the last render object also evicts its pipelines from Three.
    // Detach the sample after the hidden draw but keep it until a real group
    // takes ownership, or until the batch is destroyed.
    const sample = this.warmInstance ??= this.crowdMesh(part.geo, 8);
    sample.frustumCulled = false;
    sample.count = 1;
    this.scene.add(sample);
    return () => {
      this.scene.remove(sample);
      sample.frustumCulled = true;
      sample.count = 0;
    };
  }

  private pack() {
    for(const [geo,group] of this.groups){
      const count=group.count;
      const prev=group.mesh;
      if(prev){prev.visible=count>=6;prev.count=0;}
      if(count<6)continue;
      if(prev&&prev.instanceMatrix.count>=count)continue;
      if(prev){this.scene.remove(prev);prev.dispose();}
      const capacity=2**Math.ceil(Math.log2(count));
      const warm = this.warmInstance;
      if (warm && warm.geometry === geo && warm.instanceMatrix.count >= count) {
        group.mesh = warm;
        this.warmInstance = undefined;
      } else {
        group.mesh = this.crowdMesh(geo, capacity);
      }
      const mesh = group.mesh;
      mesh.count = 0;
      this.scene.add(mesh);
    }
  }
  constructor(private scene: THREE.Scene, private root: THREE.Object3D, soldierCount=0,
              private readonly mode: 'battle' | 'camp' = 'battle') {
    // Close rigs are added lazily alongside the four retained distant parts.
    // Allow 28 slots per soldier and room for shared field props at full LOD.
    const capacity=Math.max(1024,soldierCount*28+256);
    // Camp has more distinct costumes, but no vehicles in the actor layer.
    // Keep the distant silhouettes and hand props out of the shadow pass.
    if (mode === 'camp') {
      this.pools = [new Pool(scene, false, capacity, 320000), new Pool(scene, false, 512, 48000)];
      this.pools[1].mesh.castShadow = false;
    } else {
      this.pools = [new Pool(scene, false, capacity, 160000), new Pool(scene, true, 512, 260000)];
    }
    for (const pool of this.pools) pool.mesh.userData.inkActor = true;
  }
  get count() { return this.list.length; }

  /** Hand every shared-material mesh under `o` to the batch. Safe to call again for the same object. */
  adopt(o: THREE.Object3D) {
    o.traverse((c) => {
      const m = c as THREE.Mesh;
      // Per-actor cloth updates its own vertex buffer after adoption.
      if (m.userData.rivetPart || !m.isMesh || (m as THREE.SkinnedMesh).isSkinnedMesh || m.userData.dynamicCloth || this.proxies.has(m) || !m.geometry.getAttribute('position')) return;
      // Rigid ears and ornaments share the face shader. Animated heads
      // retain individual morph targets and the original drawing path.
      const face=this.mode==='camp' && m.castShadow && !Array.isArray(m.material)
        && m.material.userData.campPaint==='face' ? m.material : undefined;
      if(m.material!==sharedMat && !face)return;
      if (this.mode === 'camp' && (m.receiveShadow || m.geometry.index || m.morphTargetInfluences)) return;
      const secondary = this.mode === 'camp' ? !m.castShadow : m.receiveShadow;
      const index = secondary ? 1 : 0;
      let pool = this.pools[index];
      if(face){
        const faces=this.facePools??=new Map();
        let batch=faces.get(face);
        if(!batch){
          batch=new Pool(this.scene,false,256,32000);
          batch.mesh.material=face;
          batch.mesh.userData.inkActor=true;
          faces.set(face,batch);
          this.pools.push(batch);
        }
        pool=batch;
      }
      if (this.mode === 'battle') {
        let parent: THREE.Object3D | null = m;
        while (parent && !parent.userData.celActor && !parent.userData.inkActor) parent = parent.parent;
        if (!parent) {
          const propPools = this.propPools ??= new Map<number, Pool>();
          let props = propPools.get(index);
          if (!props) {
            props = new Pool(this.scene, secondary, 128, 32000);
            props.mesh.userData.inkProp = .45;
            propPools.set(index, props);
            this.pools.push(props);
          }
          pool = props;
        }
      }
      const p: Proxy = { mesh: m, batch: pool.mesh, id: pool.instance(m.geometry), vis: false, tint: 0xffffff, geo: m.geometry };
      pool.mesh.setVisibleAt(p.id, false);
      pool.mesh.setColorAt(p.id, lab ? marker.set(1,1,1,1) : _white);
      m.layers.set(HIDDEN_LAYER);
      this.proxies.set(m, p);
      this.list.push(p);
    });
  }
  /** Stop drawing everything under `o` (a structure that was removed). */
  release(o: THREE.Object3D) {
    o.traverse((c) => {
      const p = this.proxies.get(c as THREE.Mesh);
      if (!p) return;
      p.batch.deleteInstance(p.id);
      const pool = this.pools.find((q) => q.mesh === p.batch)!; pool.inst--;
      this.proxies.delete(p.mesh);
      const i = this.list.indexOf(p);
      if (i >= 0) { this.list[i] = this.list[this.list.length - 1]; this.list.pop(); }
    });
  }
  /** Multiply a part's colours (burnt-out vehicles). */
  tint(m: THREE.Mesh, color: number) {
    const p = this.proxies.get(m);
    if (!p || p.tint === color) return;
    p.tint = color;
    p.batch.setColorAt(p.id, _c.setHex(color));
  }
  /** Copy this frame's poses into the batch. Call after everything has been posed. */
  sync() {
    this.root.updateMatrixWorld(true);
    if (this.root instanceof ActorLayer) this.root.synced = true;
    let shown = 0;
    const root = this.root;
    const crowd=this.instanceCrowds && this.list.length>=500;
    const regroup = crowd || this.groups.size > 0;
    for(const group of this.groups.values())group.count=0;
    for (let i = 0; i < this.list.length; i++) {
      const p = this.list[i];
      let o: THREE.Object3D | null = p.mesh, vis = true;
      let ally = false;
      while (o && o !== root) {
        if (!o.visible) { vis = false; break; }
        if (lab && o.userData.closeAlly) ally = true;
        o = o.parent;
      }
      // Use the unused alpha lane of the existing batch colour. Only the
      // near ally changes on entry/exit, with no extra per-part draw calls.
      if (lab && !!p.ally !== ally) {
        p.ally = ally;
        _c.setHex(p.tint);
        p.batch.setColorAt(p.id,marker.set(_c.r,_c.g,_c.b,ally ? .5 : 1));
      }
      if (!o) vis = false; // detached
      if (!regroup) {
        this.syncPart(p, vis);
        if (vis) shown++;
        continue;
      }
      p.visible=vis;p.group=undefined;
      if(crowd&&vis&&!ally&&p.tint===0xffffff&&p.batch===this.pools[0].mesh){
        const geo=p.mesh.geometry;
        let group=this.groups.get(geo);
        if(!group){group={count:0};this.groups.set(geo,group)}
        p.group=group;group.count++;
      }
    }
    if (!regroup) { this.shown = shown; return; }
    this.pack();
    for(const p of this.list){
      const group=p.group?.mesh;
      const vis=!!p.visible&&!group?.visible;
      if(group?.visible){
        group.setMatrixAt(group.count++,p.mesh.matrixWorld);shown++;
      }
      this.syncPart(p, vis);
      if (vis) shown++;
    }
    for(const g of this.groups.values())if(g.mesh?.visible){
      g.mesh.instanceMatrix.needsUpdate=true;
      g.mesh.boundingSphere=null;
    }
    this.shown = shown;
  }
  private syncPart(p: Proxy, vis: boolean) {
    if (vis !== p.vis) { p.vis = vis; p.batch.setVisibleAt(p.id, vis); }
    if (!vis) return;
    if (p.geo !== p.mesh.geometry) {
      // A change of detail reuses the instance with a different geometry.
      const pool = this.pools.find((q) => q.mesh === p.batch)!;
      p.geo = p.mesh.geometry;
      p.batch.setGeometryIdAt(p.id, pool.geometry(p.geo));
    }
    p.batch.setMatrixAt(p.id, p.mesh.matrixWorld);
  }
  dispose() {
    if (this.root instanceof ActorLayer) this.root.synced = false;
    for(const g of this.groups.values())if(g.mesh){this.scene.remove(g.mesh);g.mesh.dispose();}
    this.groups.clear();
    this.warmInstance?.dispose();
    this.warmInstance = undefined;
    for (const pool of this.pools) { this.scene.remove(pool.mesh); pool.mesh.dispose(); release(pool.mesh); }
    for (const p of this.list) p.mesh.layers.set(0);
    this.proxies.clear(); this.list.length = 0;
  }
}
