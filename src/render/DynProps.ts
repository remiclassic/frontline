import * as THREE from 'three/webgpu';
import { UNIT, release } from '../world/Geo';

const solid = new THREE.MeshLambertMaterial();
import type { DynamicWorld, Breakable, Pane } from '../world/Dynamic';

const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const WOOD_D = 0x5a4632;

/** Draws the changeable parts of the map: doors that swing, glass that breaks, fences and barrels that can be flattened. */
export class DynProps {
  private group = new THREE.Group();
  private boxes: THREE.InstancedMesh | null = null;
  private cyls: THREE.InstancedMesh | null = null;
  private glass: THREE.InstancedMesh | null = null;
  private doors: THREE.InstancedMesh | null = null;
  private slot = new Map<number, number>();
  private m4 = new THREE.Matrix4(); private q = new THREE.Quaternion(); private e = new THREE.Euler();
  private p = new THREE.Vector3(); private s = new THREE.Vector3(); private c = new THREE.Color();
  private doorSwing: Float32Array;

  constructor(scene: THREE.Scene, private dyn: DynamicWorld) {
    scene.add(this.group);
    const fences = dyn.breakables.filter((b) => b.kind === 'fence'), barrels = dyn.breakables.filter((b) => b.kind === 'barrel');
    if (fences.length) {
      this.boxes = new THREE.InstancedMesh(UNIT.box, solid, fences.length * 3);
      this.boxes.castShadow = true; this.boxes.receiveShadow = true;
      this.group.add(this.boxes);
    }
    if (barrels.length) { this.cyls = new THREE.InstancedMesh(UNIT.cyl, solid, barrels.length); this.cyls.castShadow = true; this.group.add(this.cyls); }
    if (dyn.panes.length) {
      this.glass = new THREE.InstancedMesh(UNIT.box, new THREE.MeshBasicMaterial({ color: 0xa9d4e4, transparent: true, opacity: 0.32, depthWrite: false }), dyn.panes.length);
      this.group.add(this.glass);
    }
    if (dyn.doors.length) { this.doors = new THREE.InstancedMesh(UNIT.box, solid, dyn.doors.length); this.doors.castShadow = true; this.group.add(this.doors); }
    this.doorSwing = new Float32Array(dyn.doors.length).fill(-1);
    this.sync();
  }

  private set(mesh: THREE.InstancedMesh, i: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, color: number) {
    this.m4.compose(this.p.set(x, y, z), this.q.setFromEuler(this.e.set(0, yaw, 0)), this.s.set(sx, sy, sz));
    mesh.setMatrixAt(i, this.m4);
    mesh.setColorAt(i, this.c.set(color));
  }

  /** Redraw everything from the current state (start of a match). */
  sync() {
    const dyn = this.dyn;
    let fi = 0, bi = 0;
    this.slot.clear();
    for (const b of dyn.breakables) {
      if (b.kind === 'fence' && this.boxes) {
        this.slot.set(b.id, fi);
        if (b.alive) {
          this.set(this.boxes, fi * 3, b.x, b.y + 0.575, b.z, 0.13, 1.15, 0.13, b.yaw, WOOD_D);
          this.set(this.boxes, fi * 3 + 1, b.x, b.y + 0.5, b.z, b.len, 0.1, 0.06, b.yaw, b.color);
          this.set(this.boxes, fi * 3 + 2, b.x, b.y + 0.95, b.z, b.len, 0.1, 0.06, b.yaw, b.color);
        } else for (let k = 0; k < 3; k++) this.boxes.setMatrixAt(fi * 3 + k, ZERO);
        fi++;
      } else if (b.kind === 'barrel' && this.cyls) {
        this.slot.set(b.id, bi);
        if (b.alive) this.set(this.cyls, bi, b.x, b.y + 0.575, b.z, 0.76, 1.15, 0.76, 0, b.color); else this.cyls.setMatrixAt(bi, ZERO);
        bi++;
      }
    }
    if (this.glass) dyn.panes.forEach((p, i) => { if (p.broken) this.glass!.setMatrixAt(i, ZERO); else this.set(this.glass!, i, p.x, p.y + p.h / 2, p.z, p.w, p.h, 0.04, p.yaw, 0xffffff); });
    this.doorSwing.fill(-1);
    for (const m of [this.boxes, this.cyls, this.glass]) if (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    this.update();
  }

  breakProp(b: Breakable) {
    const i = this.slot.get(b.id);
    if (i === undefined) return;
    if (b.kind === 'fence' && this.boxes) { for (let k = 0; k < 3; k++) this.boxes.setMatrixAt(i * 3 + k, ZERO); this.boxes.instanceMatrix.needsUpdate = true; }
    else if (this.cyls) { this.cyls.setMatrixAt(i, ZERO); this.cyls.instanceMatrix.needsUpdate = true; }
  }
  breakPane(p: Pane) { if (this.glass) { this.glass.setMatrixAt(p.id, ZERO); this.glass.instanceMatrix.needsUpdate = true; } }

  /** Doors swing on their hinge; only the ones that moved are rewritten. */
  update() {
    const mesh = this.doors;
    if (!mesh) return;
    let dirty = false;
    for (const d of this.dyn.doors) {
      if (Math.abs(this.doorSwing[d.id] - d.swing) < 0.002) continue;
      this.doorSwing[d.id] = d.swing;
      const hx = d.x - Math.cos(d.yaw) * d.w / 2, hz = d.z + Math.sin(d.yaw) * d.w / 2;
      const a = d.yaw + d.swing * 1.45;
      this.set(mesh, d.id, hx + Math.cos(a) * d.w / 2, d.y + d.h / 2, hz - Math.sin(a) * d.w / 2, d.w - 0.06, d.h - 0.04, 0.07, a, 0x6b4f35);
      dirty = true;
    }
    if (dirty) { mesh.instanceMatrix.needsUpdate = true; if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true; }
  }

  dispose() {
    this.group.removeFromParent();
    release(this.group);
    this.glass?.material && (this.glass.material as THREE.Material).dispose();
    for (const m of [this.boxes, this.cyls, this.glass, this.doors]) m?.dispose();
  }
}
