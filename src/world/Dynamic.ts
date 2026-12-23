import { Indoor, type Room } from './Indoor';
import type { NavGrid } from './NavGrid';
import type { ReachWorks } from './ReachWorks';
import { MAT_METAL, MAT_WOOD, type Collider, type ColliderWorld } from './Colliders';

export interface Drawbridge {
  x:number; y:number; z:number; yaw:number;
  gate?:Section; down:boolean; col?:Collider;
}

export interface Fixture {
  kind:'map'|'cabinet'|'lamp';
  x:number; y:number; z:number; yaw:number;
  lit:boolean; stock:number;
}

export interface Door { broken?: boolean; id: number; x: number; y: number; z: number; yaw: number; w: number; h: number; open: boolean; /** 0 closed .. 1 open, for drawing */ swing: number; autoT: number; col: Collider | null; }
export interface Pane { id: number; x: number; y: number; z: number; yaw: number; w: number; h: number; broken: boolean; }
/** yaw is the direction the climber faces. */
export interface Ladder { x: number; z: number; yaw: number; y0: number; y1: number; roof?:{x:number;z:number;yaw:number}; }
export interface Impact { vx:number; vz:number; }
export interface PropMotion extends Impact {
  origin: { x:number; y:number; z:number; yaw:number };
  spin:number; tip:number;
}
export interface Breakable {
  id:number; kind:'fence'|'barrel'|'hay';
  x:number; y:number; z:number; yaw:number; len:number; color:number;
  alive:boolean; col:Collider|null; motion?:PropMotion; impact?:Impact;
}

/** Upper structure only. Footings and approach steps stay walkable after a collapse. */
export interface Shell {
  id:number; kind:'house'|'tower'; stage:number; material:number;
  x:number; y:number; z:number; yaw:number; w:number; h:number; d:number;
  wall:number; roof:number;
  /** Tower legs may sit at different heights on a hillside. */
  ground?:(x:number,z:number)=>number;
  nav:number[]; solids:Collider[]; sections:Section[]; doors:Door[]; panes:Pane[];
  ladders:Ladder[]; ladderIndex:number; room?:Room;
}

/** The parts of a battlefield that change during a match. Built with the map, reset at the start of every match. */
export interface Section {
  /** Part of a continuous gatehouse line on a fortress battlefield. */
  curtain?: boolean;
  /** Terrain under the left and right rubble piles, above the buried footing. */
  rubbleY?: [number,number];
  /** The last roof bay rests on this wall. Keep it out of the ground navigation grid. */
  gable?: {x:number;y:number;z:number;w:number;h:number;d:number;color:number;col:Collider|null};
  id: number; kind: 'wall' | 'house' | 'crate' | 'gate' | 'rampart' | 'span' | 'pine' | 'parapet';
  material?:number;
  impact?:Impact; fallYaw?:number;
  x:number; y:number; z:number; yaw:number; w:number; h:number; d:number; color:number;
  rails?: Collider[];
  initial?:number; raised?:boolean; savedStage?:number; reopenAt?:number; moveUntil?:number; stage:number; col:Collider|null; nav?:number[];
}

export function sectionHeight(b: Section) {
  if (b.kind==='span') return b.h;
  if (b.curtain && b.kind==='rampart') return b.h*(b.stage===2 ? .8 : b.stage===1 ? .92 : 1);
  return b.h*(b.stage===2 ? .42 : b.stage===1 ? .85 : 1);
}

export class DynamicWorld {
  constructor(private readonly nav?:NavGrid) {}
  reach?:ReachWorks;
  indoor=new Indoor();
  bridges: Drawbridge[]=[];
  fixtures: Fixture[]=[];
  shells:Shell[]=[];
  readonly shellByCollider=new WeakMap<Collider,Shell>();
  readonly shellByPart=new WeakMap<Section|Door,Shell>();

  /** Doors and breachable panels rebuild their own colliders as they move.
   * Keep those out of the fixed list so reset never restores them twice. */
  addShell(b:Shell) {
    this.shells.push(b);
    for(const c of b.solids) this.shellByCollider.set(c,b);
    const dynamic=new Set<Collider>();
    for(const part of [...b.sections,...b.doors]) {
      this.shellByPart.set(part,b);
      if(part.col) dynamic.add(part.col);
      if('gable' in part && part.gable?.col) dynamic.add(part.gable.col);
    }
    b.solids=b.solids.filter(c=>!dynamic.has(c));
  }

  setShellStage(world:ColliderWorld,b:Shell,stage:number) {
    if (stage===b.stage) return;
    const gone=stage===3, changed=gone!==(b.stage===3);
    b.stage=stage;
    if(stage>=2) for(const pane of b.panes) pane.broken=true;
    if(!changed) return;
    for(const c of b.solids) {
      if(gone) world.remove(c);
      else world.restore(c);
    }
    if(b.room) b.room.demolished=gone;
    for(const part of b.sections) {
      const target=gone?3:part.initial??0;
      if(part.stage!==target) this.setStage(world,part,target);
    }
    for(const d of b.doors) {
      d.broken=gone;
      this.setDoor(world,d,gone);
      d.autoT=0;
    }
    if (gone) {
      for(const ladder of b.ladders) {
        const i=this.ladders.indexOf(ladder);
        if(i>=0) this.ladders.splice(i,1);
      }
    } else if(b.ladders.length) {
      this.ladders.splice(b.ladderIndex,0,...b.ladders);
    }
    this.nav?.setFootprint(b.nav,!gone);
    this.navDirty=true;
  }

  /** One collider per deck. Gameplay transitions at the gate event, animation follows. */
  setDeck(world:ColliderWorld, deck:Drawbridge, down:boolean) {
    if (deck.col && deck.down===down) return;
    if (deck.col) world.remove(deck.col);
    deck.down=down;
    const offset=down?0:3.78;
    deck.col=world.addBox(deck.x+Math.sin(deck.yaw)*offset,deck.z+Math.cos(deck.yaw)*offset,
      3.75,down?3.78:0.14,deck.yaw,deck.y-0.25,deck.y+(down?0.19:7.58),MAT_WOOD);
  }
  readonly pedestals=new Set<Collider>();
  readonly wrecks=new Map<number,{col:Collider;nav:number[]}>();
  sections: Section[] = [];
  /** Only loose props, crates and fellable trees participate in vehicle impacts. */
  readonly props = new WeakMap<Collider, Breakable | Section>();
  section(col: ColliderWorld, kind: Section['kind'], x:number, y:number, z:number, yaw:number, w:number,h:number,d:number,color:number,material?:number) {
    const part: Section = {id:this.sections.length,kind,x,y,z,yaw,w,h,d,color,material,stage:0,col:null};
    this.sections.push(part);
    this.setStage(col, part, 0);
    return part;
  }
  setStage(world: ColliderWorld, b: Section, stage: number) {
    if (b.col) world.remove(b.col);
    const r=b.gable;
    if (r && stage===3 && r.col) {
      world.remove(r.col);
      r.col=null;
    } else if (r && stage!==3 && !r.col) {
      r.col=world.addBox(r.x,r.z,r.w/2,r.d/2,b.yaw,r.y,r.y+r.h*.6,b.material??0);
    }
    if (b.kind==='span') {
      for(const rail of b.rails??[]) world.remove(rail);
      b.rails=stage===3 ? [] : [-1,1].map(side=>world.addBox(b.x,b.z+side*(b.d/2-0.12),b.w/2,0.12,0,b.y+b.h,b.y+b.h+0.95,0));
    }
    if (b.kind==='gate') for (const deck of this.bridges)
      if (deck.gate===b) this.setDeck(world,deck,stage===3);
    b.stage = stage;
    if (b.kind==='pine') {
      b.col=stage===3 ? null : world.addCyl(b.x,b.z,b.w/2,b.y,b.y+b.h,MAT_WOOD);
      if(b.col)b.col.trunk=true;
      if (b.col) this.props.set(b.col,b);
      return;
    }
    b.col = stage === 3 ? null : world.addBox(b.x,b.z,b.w/2,b.d/2,b.yaw,b.y,b.y+sectionHeight(b),b.material??(b.kind==='crate'||b.kind==='gate'?MAT_WOOD:0));
    if (b.col && b.kind==='crate') this.props.set(b.col,b);
    const owner=this.shellByPart.get(b);
    if(owner && b.col) {
      this.shellByCollider.set(b.col,owner);
      if(r?.col) this.shellByCollider.set(r.col,owner);
    }
  }
  doors: Door[] = [];
  panes: Pane[] = [];
  ladders: Ladder[] = [];
  breakables: Breakable[] = [];
  /** bumped whenever something changes that vehicles need to route around */
  navDirty = false;

  clear() { this.reach=undefined; this.indoor=new Indoor(); this.bridges=[]; this.fixtures=[]; this.shells=[]; this.sections = []; this.doors = []; this.panes = []; this.ladders = []; this.breakables = []; this.navDirty = false; }

  private doorCol(col: ColliderWorld, d: Door) { return col.addBox(d.x, d.z, d.w / 2, 0.07, d.yaw, d.y, d.y + d.h, MAT_WOOD); }
  private breakCol(col: ColliderWorld, b: Breakable) {
    const c = b.kind === 'fence' ? col.addBox(b.x, b.z, b.len / 2, 0.08, b.yaw, b.y, b.y + 1.05, MAT_WOOD)
      : b.kind === 'hay' ? col.addCyl(b.x,b.z,Math.max(.7,b.len/2),b.y-.2,b.y+1.4,MAT_WOOD)
      : col.addCyl(b.x,b.z,.38,b.y,b.y+1.15,MAT_METAL);
    this.props.set(c,b);
    return c;
  }

  addDoor(col: ColliderWorld, x: number, y: number, z: number, yaw: number, w: number, h: number, open: boolean) {
    const d: Door = { id: this.doors.length, x, y, z, yaw, w, h, open, swing: open ? 1 : 0, autoT: 0, col: null };
    if (!open) d.col = this.doorCol(col, d);
    this.doors.push(d);
  }
  addPane(x: number, y: number, z: number, yaw: number, w: number, h: number) { this.panes.push({ id: this.panes.length, x, y, z, yaw, w, h, broken: false }); }
  addBreakable(col: ColliderWorld, kind: Breakable['kind'], x: number, y: number, z: number, yaw: number, len: number, color: number) {
    const b: Breakable = { id: this.breakables.length, kind, x, y, z, yaw, len, color, alive: true, col: null };
    b.col = this.breakCol(col, b);
    this.breakables.push(b);
    return b;
  }

  setDoor(col: ColliderWorld, d: Door, open: boolean) {
    if (d.open === open) return;
    d.open = open;
    if (open) { if (d.col) col.remove(d.col); d.col = null; } else d.col = this.doorCol(col, d);
    const owner=this.shellByPart.get(d);
    if(owner && d.col) this.shellByCollider.set(d.col,owner);
  }
  destroy(col: ColliderWorld, b: Breakable) {
    if (!b.alive) return;
    b.alive = false;
    if (b.col) col.remove(b.col);
    b.col = null;
    this.navDirty = true;
  }

  /** Put everything back the way the map was built. Returns true when anything had changed. */
  reset(col: ColliderWorld): boolean {
    this.reach?.reset();
    for (const f of this.fixtures) { f.lit=true; f.stock=3; }
    let changed = this.wrecks.size>0 || this.pedestals.size>0;
    for(const c of this.pedestals) col.remove(c);
    this.pedestals.clear();
    for (const wreck of this.wrecks.values()) col.remove(wreck.col);
    this.wrecks.clear();
    for(const b of this.shells) if(b.stage) { this.setShellStage(col,b,0); changed=true; }
    for (const b of this.sections) {
      b.impact=undefined; b.fallYaw=undefined;
      b.raised=false; b.savedStage=b.reopenAt=b.moveUntil=undefined; b.nav = undefined;
      if (b.stage!==(b.initial??0)) { this.setStage(col,b,b.initial??0); changed=true; }
    }
    for (const d of this.doors) d.broken=false;
    for (const p of this.panes) p.broken = false;
    for (const b of this.breakables) if (!b.alive || b.motion) {
      if (b.col) col.remove(b.col);
      if (b.motion) Object.assign(b,b.motion.origin);
      b.motion=undefined; b.impact=undefined;
      b.alive = true; b.col = this.breakCol(col, b); changed = true;
    }
    for (const d of this.doors) { const open = ((d.id * 7) % 10) < 4; this.setDoor(col, d, open); d.swing = open ? 1 : 0; d.autoT = 0; }
    this.navDirty = false;
    return changed;
  }

  /** Does a shot from o along d (unit) pass through an unbroken pane before travelling t? */
  shoot(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, t: number, out: Pane[]) {
    for (const p of this.panes) {
      if (p.broken) continue;
      const vx = p.x - ox, vz = p.z - oz;
      const along = vx * dx + vz * dz;
      if (along < -2 || along > t + 2) continue;
      // pane lies in the plane through (x,z) whose normal is (cos yaw, sin yaw) rotated: width runs along (cos yaw, -sin yaw)
      const wx = Math.cos(p.yaw), wz = -Math.sin(p.yaw), nx = -wz, nz = wx;
      const den = dx * nx + dz * nz;
      if (Math.abs(den) < 1e-5) continue;
      const tt = (vx * nx + vz * nz) / den;
      if (tt < 0 || tt > t) continue;
      const hx = ox + dx * tt - p.x, hy = oy + dy * tt, hz = oz + dz * tt - p.z;
      if (Math.abs(hx * wx + hz * wz) > p.w / 2 || hy < p.y || hy > p.y + p.h) continue;
      out.push(p);
    }
  }
}
