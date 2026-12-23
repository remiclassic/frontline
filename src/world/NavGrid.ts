import type { Collider, ColliderWorld } from './Colliders';
import { MAP_HALF } from './Layout';

const CELL = 4;
const SQRT2 = Math.SQRT2;

/** Coarse grid + A* used by AI soldiers. Buildings are blocked as whole footprints. */
export class NavGrid {
  /** cells per side and half the side length; follow the active map's size at clear() */
  N = Math.round((MAP_HALF * 2) / CELL);
  half = MAP_HALF;
  blocked = new Uint8Array(this.N * this.N);
  /** obstacles grown by one cell, for vehicles; built on first use */
  private wideGrid: Uint8Array<ArrayBuffer> | null = null;
  private cur: Uint8Array<ArrayBuffer> = this.blocked;
  cost = new Float32Array(this.N * this.N).fill(1);
  private g = new Float32Array(this.N * this.N);
  private parent = new Int32Array(this.N * this.N);
  private mark = new Uint32Array(this.N * this.N);
  private closed = new Uint32Array(this.N * this.N);
  private run = 1;
  private heap: number[] = [];
  private f = new Float32Array(this.N * this.N);
  /** footprints kept for drawing on the tactical map: x, z, hx, hz, yaw */
  footprints: number[][] = [];

  /** cells blocked by the battlefield itself, kept once things start being built during a battle */
  private stat: Uint8Array | null = null;
  /** how many battle structures cover each cell */
  private dyn: Uint8Array | null = null;
  /** bumped on every change made during a battle, so AI can re-plan routes that crossed it */
  version = 0;
  /** Optional west-to-east passes on large linear battlefields. Each cut
   * lists the road first, then alternate saddles players can always use. */
  passes: {x:number; lanes:number[]}[] = [];
  private passRoutes = new Map<string,number[]>();
  private passVersion = -1;

  private dirty = new Set<number>();
  private nearby: Collider[] = [];
  recent: number[] = [];
  vehicleVersion = 0;
  private closedAt = new Uint32Array(this.N * this.N);
  /** A path crossing an old clearance margin needn't restart when a remote lane closes. */
  closedSince(x:number,z:number,version:number){
    const k=this.ci(z)*this.N+this.ci(x);
    return this.closedAt[k]>version && !!this.wide()[k];
  }
  invalidations = 0;
  get pending() { return this.dirty.size; }

  markObstacle(c: Collider) {
    for (let j=this.ci(c.bz0-1.3); j<=this.ci(c.bz1+1.3); j++)
      for (let i=this.ci(c.bx0-1.3); i<=this.ci(c.bx1+1.3); i++) this.dirty.add(j*this.N+i);
  }

  private markMargin(cells: number[]) {
    for (const k of cells) {
      const x=k%this.N, z=Math.floor(k/this.N);
      for (let j=Math.max(0,z-1); j<=Math.min(this.N-1,z+1); j++)
        for (let i=Math.max(0,x-1); i<=Math.min(this.N-1,x+1); i++) this.dirty.add(j*this.N+i);
    }
  }

  /** Same clearance as the initial bake, limited to cells touched by collider edits. */
  flush(world: ColliderWorld, height: (x:number,z:number)=>number, limit=64) {
    if (!this.pending) return 0;
    const wide = this.wide();
    let newlyBlocked=false;
    this.recent.length = 0;
    for (const k of this.dirty) {
      if (this.recent.length >= limit) break;
      this.dirty.delete(k); this.recent.push(k);
      const i=k%this.N, j=Math.floor(k/this.N), x=this.cx(i), z=this.cx(j);
      let block=0;
      for (let b=Math.max(0,j-1); !block && b<=Math.min(j+1,this.N-1); b++)
        for (let a=Math.max(0,i-1); a<=Math.min(i+1,this.N-1); a++)
          if (this.blocked[b*this.N+a]) { block=1; break; }
      if (!block) for (const c of world.near(x,z,CELL/2+1.31,this.nearby)) {
        if (i<this.ci(c.bx0-1.3) || i>this.ci(c.bx1+1.3) || j<this.ci(c.bz0-1.3) || j>this.ci(c.bz1+1.3)) continue;
        const y=height(c.x,c.z);
        if (c.y0<=y+0.5 && c.y1>=y+0.55) { block=1; break; }
      }
      if(block && !wide[k]){newlyBlocked=true;this.closedAt[k]=this.vehicleVersion+1;}
      wide[k]=block;
    }
    this.nearby.length=0;
    // Opening a lane cannot obstruct an active route. Rechecking all crews here
    // made unrelated demolitions trigger simultaneous searches from crowded parking.
    if(newlyBlocked)this.vehicleVersion++;
    return this.recent.length;
  }

  vehicleBlocked(x:number,z:number) { return !!this.wide()[this.ci(z)*this.N+this.ci(x)]; }

  clear() {
    this.passes=[];this.passRoutes.clear();
    this.dirty.clear(); this.recent.length=0; this.invalidations=0;
    if (this.half !== MAP_HALF) {
      this.half = MAP_HALF; this.N = Math.round((MAP_HALF * 2) / CELL);
      const n = this.N * this.N;
      this.closedAt=new Uint32Array(n);
      this.blocked = new Uint8Array(n); this.cur = this.blocked; this.cost = new Float32Array(n);
      this.g = new Float32Array(n); this.parent = new Int32Array(n); this.mark = new Uint32Array(n); this.closed = new Uint32Array(n); this.f = new Float32Array(n);
    }
    this.blocked.fill(0); this.cost.fill(1); this.footprints = []; this.wideGrid = null; this.stat = null; this.dyn = null; this.version++; }

  /** Block the footprint of something built during a battle. Returns the cells it covers, to hand back to removeDynamic. */
  addDynamic(x: number, z: number, hx: number, hz: number, yaw: number): number[] {
    if (!this.stat) { this.stat = this.blocked.slice(); this.dyn = new Uint8Array(this.N * this.N); }
    const c = Math.cos(yaw), s = Math.sin(yaw), out: number[] = [];
    const ex = Math.abs(hx * c) + Math.abs(hz * s) + 2, ez = Math.abs(hx * s) + Math.abs(hz * c) + 2;
    for (let j = this.ci(z - ez); j <= this.ci(z + ez); j++) for (let i = this.ci(x - ex); i <= this.ci(x + ex); i++) {
      const dx = this.cx(i) - x, dz = this.cx(j) - z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      // thin walls still close one full row of cells, so nothing is planned straight through them
      if (Math.abs(lx) < Math.max(hx + 0.6, CELL / 2 + 0.01) && Math.abs(lz) < Math.max(hz + 0.6, CELL / 2 + 0.01)) { const k = j * this.N + i; this.dyn![k] = Math.min(255, this.dyn![k] + 1); this.blocked[k] = 1; out.push(k); }
    }
    if (out.length) {
      this.version++;
      this.markMargin(out);
      this.vehicleVersion++;
      // grow into the vehicle grid at once; the battle re-bakes it properly a moment later
      const w = this.wideGrid;
      if(w)for(const k of out){
        const i=k%this.N,j=Math.floor(k/this.N);
        for(let y=Math.max(0,j-1);y<=Math.min(this.N-1,j+1);y++){
          for(let x=Math.max(0,i-1);x<=Math.min(this.N-1,i+1);x++){
            const index=y*this.N+x;
            this.closedAt[index]=this.vehicleVersion;
            w[index]=1;
          }
        }
      }
    }
    return out;
  }
  removeDynamic(cells: number[] | undefined) {
    if (!cells?.length || !this.dyn || !this.stat) return;
    this.markMargin(cells);
    for (const k of cells) { if (this.dyn[k]) this.dyn[k]--; if (!this.dyn[k]) this.blocked[k] = this.stat[k]; }
    this.version++;
  }
  /** Forget everything built in the last battle. */
  clearDynamic() {
    if (!this.stat) return;
    // The grown vehicle mask also contains dynamic cells, including expired route closures.
    this.blocked.set(this.stat); this.stat = null; this.dyn = null; this.version++;
    return true;
  }
  /** Cells currently closed by battle structures (for tests and the debug view). */
  dynamicCount() { let n = 0; if (this.dyn) for (let k = 0; k < this.dyn.length; k++) if (this.dyn[k]) n++; return n; }

  ci(x: number) { const i = Math.floor((x + this.half) / CELL); return i < 0 ? 0 : i >= this.N ? this.N - 1 : i; }
  cx(i: number) { return -this.half + (i + 0.5) * CELL; }

  blockRect(x: number, z: number, hx: number, hz: number, yaw: number, draw = true, cells?:number[]) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const ex = Math.abs(hx * c) + Math.abs(hz * s) + 2, ez = Math.abs(hx * s) + Math.abs(hz * c) + 2;
    const pad = 1.3;
    for (let j = this.ci(z - ez); j <= this.ci(z + ez); j++) for (let i = this.ci(x - ex); i <= this.ci(x + ex); i++) {
      const dx = this.cx(i) - x, dz = this.cx(j) - z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) < hx + pad && Math.abs(lz) < hz + pad) {
        const k = j * this.N + i;
        this.blocked[k] = Math.min(255,this.blocked[k]+1);
        cells?.push(k);
      }
    }
    if (draw) this.footprints.push([x, z, hx, hz, yaw]);
  }

  /** A building may overlap another building, a fixed obstacle and temporary
   * cover. Release only its own contribution to the original map mask. */
  setFootprint(cells:number[], standing:boolean) {
    const ground=this.stat??this.blocked;
    for(const k of cells) {
      ground[k]+=standing?1:-1;
      if (!this.dyn?.[k]) this.blocked[k]=ground[k];
    }
    this.markMargin(cells);
    this.version++;
  }

  /** Bake the vehicle grid: building footprints grown by a cell, plus every ground-level obstacle (trees, fences, sandbags). */
  bakeVehicleGrid(obstacles: { bx0: number; bx1: number; bz0: number; bz1: number; x: number; z: number; y0: number; y1: number }[], heightAt: (x: number, z: number) => number) {
    this.dirty.clear(); this.recent.length=0; this.vehicleVersion++;
    this.wideGrid = null;
    this.closedAt.fill(this.vehicleVersion);
    const w = this.wide();
    for (const c of obstacles) {
      const gy = heightAt(c.x, c.z);
      if (c.y0 > gy + 0.5 || c.y1 < gy + 0.55) continue; // floating decks and ankle-high kerbs do not stop a vehicle
      for (let j = this.ci(c.bz0 - 1.3); j <= this.ci(c.bz1 + 1.3); j++) for (let i = this.ci(c.bx0 - 1.3); i <= this.ci(c.bx1 + 1.3); i++) w[j * this.N + i] = 1;
    }
  }

  private wide() {
    if (this.wideGrid) return this.wideGrid;
    const w = new Uint8Array(this.N * this.N), b = this.blocked;
    this.wideGrid = w;
    for (let j = 0; j < this.N; j++) for (let i = 0; i < this.N; i++) {
      let hit = 0;
      for (let dj = -1; dj <= 1 && !hit; dj++) for (let di = -1; di <= 1; di++) {
        const ni = i + di, nj = j + dj;
        if (ni >= 0 && nj >= 0 && ni < this.N && nj < this.N && b[nj * this.N + ni]) { hit = 1; break; }
      }
      w[j * this.N + i] = hit;
    }
    return w;
  }

  setCost(x: number, z: number, c: number) { this.cost[this.ci(z) * this.N + this.ci(x)] = c; }
  isBlocked(x: number, z: number) { return !!this.blocked[this.ci(z) * this.N + this.ci(x)]; }

  /** Nearest unblocked cell centre to (x, z). */
  nearestFree(x: number, z: number): [number, number] {
    const ci = this.ci(x), cj = this.ci(z);
    if (!this.cur[cj * this.N + ci]) return [x, z];
    for (let r = 1; r < 12; r++) {
      for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || j < 0 || i >= this.N || j >= this.N) continue;
        if (Math.max(Math.abs(i - ci), Math.abs(j - cj)) !== r) continue;
        if (!this.cur[j * this.N + i]) return [this.cx(i), this.cx(j)];
      }
    }
    return [x, z];
  }

  private lineFree(ax: number, az: number, bx: number, bz: number) {
    const d = Math.hypot(bx - ax, bz - az);
    const steps = Math.ceil(d / 2);
    let wet = 0;
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const k = this.ci(az + (bz - az) * t) * this.N + this.ci(ax + (bx - ax) * t);
      if (this.cur[k]) return false;
      if (this.cost[k] > 1.5) wet++;
    }
    return wet < 2;
  }

  private push(k: number) {
    const h = this.heap, f = this.f;
    let i = h.length;
    h.push(k);
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (f[h[p]] <= f[k]) break;
      h[i] = h[p]; i = p;
    }
    h[i] = k;
  }
  private pop(): number {
    const h = this.heap, f = this.f;
    const top = h[0];
    const last = h.pop()!;
    const n = h.length;
    if (n > 0) {
      let i = 0;
      for (;;) {
        let c = i * 2 + 1;
        if (c >= n) break;
        if (c + 1 < n && f[h[c + 1]] < f[h[c]]) c++;
        if (f[h[c]] >= f[last]) break;
        h[i] = h[c]; i = c;
      }
      h[i] = last;
    }
    return top;
  }

  /** A* path as flat [x0, z0, x1, z1, ...] waypoints (excluding the start). */
  lastPartial = false;
  findPath(sx: number, sz: number, tx: number, tz: number, vehicle = false): number[] {
    this.cur = vehicle ? this.wide() : this.blocked;
    this.lastPartial=false;
    try {
      if (this.passes.length && Math.abs(tx-sx)>270 && Math.max(Math.abs(sz),Math.abs(tz))<150) {
        const path=this.crossPasses(sx,sz,tx,tz,vehicle);
        if(path)return path;
      }
      return this.search(sx, sz, tx, tz);
    } finally { this.cur = this.blocked; }
  }

  /** Plan across the surveyed passes before asking A* for the short legs.
   * Infantry share only the complete interior legs. An edit invalidates the
   * route cache, and a sealed pass falls back to the unrestricted search. */
  private crossPasses(sx:number,sz:number,tx:number,tz:number,vehicle:boolean):number[]|undefined {
    if(this.passVersion!==this.version) {
      this.passRoutes.clear(); this.passVersion=this.version;
    }
    const dir=Math.sign(tx-sx), out:number[]=[];
    for(let i=0;i<this.passes.length;i++) {
      const {x,lanes}=this.passes[dir>0?i:this.passes.length-1-i];
      if ((x-sx)*dir<36 || (tx-x)*dir<36) continue;
      // Prefer an open main road to a longer bend. If it is blocked,
      // choose the side closest to the current approach.
      let choice=Infinity,z=0;
      for(const lane of lanes) {
        if(this.cur[this.ci(lane)*this.N+this.ci(x)]) continue;
        const score=Math.abs(lane-sz)+Math.abs(lane-tz)+(lane===lanes[0]?0:28);
        if(score<choice) {z=lane;choice=score;}
      }
      if(!Number.isFinite(choice))return;
      const key=out.length && !vehicle ? sx+','+sz+'>'+x+','+z : '';
      let leg=key ? this.passRoutes.get(key) : undefined;
      if(!leg) {
        leg=this.search(sx,sz,x,z,true);
        if(!leg.length)return;
        if(key)this.passRoutes.set(key,leg);
      }
      out.push(...leg);
      sx=x;sz=z;
    }
    if(!out.length)return;
    return out.concat(this.search(sx,sz,tx,tz));
  }

  /** A map guide needs a complete route. It has no local AI steering to fill in gaps. */
  walkingRoute(sx: number, sz: number, tx: number, tz: number): number[] {
    return this.search(sx, sz, tx, tz, true);
  }

  private search(sx: number, sz: number, tx: number, tz: number, complete = false): number[] {
    [sx, sz] = this.nearestFree(sx, sz);
    [tx, tz] = this.nearestFree(tx, tz);
    const si = this.ci(sx), sj = this.ci(sz), ti = this.ci(tx), tj = this.ci(tz);
    const start = sj * this.N + si, goal = tj * this.N + ti;
    if (start === goal) return [tx, tz];
    const run = ++this.run;
    const { g, parent, mark, closed, f, cost } = this, blocked = this.cur;
    this.heap.length = 0;
    g[start] = 0; parent[start] = -1; mark[start] = run; f[start] = 0;
    this.push(start);
    let hitClosure=false;
    let found = false, expanded = 0, closest = start;
    let best = (si-ti)**2+(sj-tj)**2;
    const cap = !complete && this.cur === this.blocked ? Math.max(9000, (this.N * this.N) >> 3) : this.N * this.N;
    while (this.heap.length && expanded < cap) {
      const k = this.pop();
      if (closed[k] === run) continue;
      closed[k] = run;
      if (k === goal) { found = true; break; }
      expanded++;
      const ki = k % this.N, kj = (k / this.N) | 0;
      const remaining = (ki-ti)**2+(kj-tj)**2;
      if (remaining<best) { best=remaining; closest=k; }
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        if (!di && !dj) continue;
        const ni = ki + di, nj = kj + dj;
        if (ni < 0 || nj < 0 || ni >= this.N || nj >= this.N) continue;
        const nk = nj * this.N + ni;
        if (blocked[nk] || closed[nk] === run) {
          if (this.dyn?.[nk]) hitClosure=true;
          continue;
        }
        if (di && dj && (blocked[kj * this.N + ni] || blocked[nj * this.N + ki])) continue;
        const ng = g[k] + (di && dj ? SQRT2 : 1) * cost[nk];
        if (mark[nk] !== run || ng < g[nk]) {
          g[nk] = ng; parent[nk] = k; mark[nk] = run;
          const ax = Math.abs(ni - ti), az = Math.abs(nj - tj);
          f[nk] = ng + (Math.max(ax, az) + (SQRT2 - 1) * Math.min(ax, az)) * 0.8;
          this.push(nk);
        }
      }
    }
    // A search cut short by a closure or its node budget may only promise a reachable prefix.
    if (!found) {
      if (complete) return [];
      // Static footprints approximate passable doors and narrow streets. Keep their local steering fallback.
      if (!hitClosure) return [tx,tz];
      this.lastPartial=true;
      if (closest===start) return [sx,sz];
      tx=this.cx(closest%this.N); tz=this.cx((closest/this.N)|0);
    }
    const cells: number[] = [];
    for (let k = found ? goal : closest; k !== -1 && k !== start; k = parent[k]) cells.push(k);
    cells.reverse();
    // string-pull
    const out: number[] = [];
    let ax = sx, az = sz, i = 0;
    while (i < cells.length) {
      let far = i;
      for (let j = Math.min(cells.length - 1, i + 14); j > i; j--) {
        if (this.lineFree(ax, az, this.cx(cells[j] % this.N), this.cx((cells[j] / this.N) | 0))) { far = j; break; }
      }
      ax = this.cx(cells[far] % this.N); az = this.cx((cells[far] / this.N) | 0);
      out.push(ax, az);
      i = far + 1;
    }
    out[out.length - 2] = tx; out[out.length - 1] = tz;
    return out;
  }
}
