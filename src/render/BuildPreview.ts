import * as THREE from 'three/webgpu';
import { STRUCTS, type StructKind } from '../config';
import { CAMP_GROUNDS } from '../sim/BuildSites';
import { WATER_Y } from '../world/Layout';
import type { Terrain } from '../world/Terrain';
import { release } from '../world/Geo';

export type PreviewKind = StructKind | 'camp';

/** Each edge is sampled in local coordinates so the outline stays on the ground as the player turns. */
const segments = 16;

export class BuildPreview {
  readonly model: THREE.Mesh<THREE.BufferGeometry, THREE.MeshLambertMaterial>;
  private readonly boundary = new THREE.Mesh(new THREE.BufferGeometry(),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, transparent: true, opacity: .94, depthWrite: false }));
  private readonly points = new THREE.BufferAttribute(new Float32Array(4 * segments * 6 * 3), 3)
    .setUsage(THREE.DynamicDrawUsage);

  constructor(geometry: THREE.BufferGeometry) {
    this.model = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({
      transparent: true, opacity: .39, depthWrite: false, emissiveIntensity: .45,
    }));
    this.model.name = 'Build preview';
    this.model.renderOrder = 5;
    this.boundary.geometry.setAttribute('position', this.points);
    this.boundary.frustumCulled = false;
    this.boundary.renderOrder = 6;
    this.model.add(this.boundary);
  }

  place(terrain: Terrain, kind: PreviewKind, geometry: THREE.BufferGeometry,
      x: number, z: number, yaw: number, ok: boolean) {
    const y = Math.max(WATER_Y, terrain.heightAt(x, z)) - (kind === 'camp' ? .05 : .08);
    this.model.geometry = geometry;
    this.model.visible = true;
    this.model.position.set(x, y, z);
    this.model.rotation.y = yaw;
    const color = this.model.material.color.setHex(ok ? 0x50f9b0 : 0xff553d);
    this.model.material.emissive.copy(color);
    this.boundary.material.color.copy(color).multiplyScalar(1.5);

    const { hx, hz } = kind === 'camp' ? CAMP_GROUNDS : STRUCTS[kind];
    const offset = kind === 'camp' ? CAMP_GROUNDS.offset : 0;
    const front = offset - hz, back = offset + hz;
    const cos = Math.cos(yaw), sin = Math.sin(yaw);
    let count = 0;
    const point = (u: number, v: number) => {
      const h = terrain.heightAt(x + u*cos + v*sin, z + v*cos - u*sin);
      this.points.setXYZ(count++, u, Math.max(h, WATER_Y) - y + .07, v);
    };
    // A broken outline also distinguishes invalid placement without relying on colour.
    for (const side of [-1, 1]) {
      const end = side === 1 ? back : front;
      const width = (kind === 'camp' ? .12 : .065) * side;
      for (let i = 0; i < segments; i++) {
        const t = i / segments, next = (i + (ok ? 1 : .56)) / segments;
        const a = front + (back-front)*t, b = front + (back-front)*next;
        const u = hx*(2*t-1), v = hx*(2*next-1), edge = hx * side;
        point(edge, a); point(edge, b); point(edge + width, b);
        point(edge, a); point(edge + width, b); point(edge + width, a);
        point(u, end); point(v, end); point(v, end + width);
        point(u, end); point(v, end + width); point(u, end + width);
      }
    }
    this.points.needsUpdate = true;
  }

  dispose() {
    this.model.removeFromParent();
    release(this.model);
    // The model's geometry belongs to the shared cache of placed structures.
    this.model.material.dispose();
    this.boundary.geometry.dispose();
    this.boundary.material.dispose();
  }
}
