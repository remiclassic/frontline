import { describe, it, expect } from 'vitest';
import * as THREE from 'three/webgpu';
import { VegLod, type VegLevels } from '../src/render/VegLod';
import { GeoAcc } from '../src/world/Geo';
import { pine, pineLow, grassTuft, grassThin } from '../src/render/creatures/Woodland';

/** Woodland vegetation levels of detail (Phase 7B §9; docs/ART_DIRECTION.md §11). */
const build = (f: (a: GeoAcc) => void) => { const a = new GeoAcc(); f(a); return a.build(); };
const tris = (g: THREE.BufferGeometry) => g.getAttribute('position').count / 3;

function field(n: number, spacing: number, levels: VegLevels) {
  const mats = new Float32Array(n * 16), cols = new Float32Array(n * 3).fill(1), m = new THREE.Matrix4();
  for (let i = 0; i < n; i++) m.makeTranslation(i * spacing, 0, 0).toArray(mats, i * 16);
  const v = new VegLod();
  const meshes = v.add(levels, mats, cols, new THREE.MeshBasicMaterial(), false);
  return { v, meshes };
}

describe('vegetation levels of detail', () => {
  const near = build((a) => pine(a, 0, 0, 6.8, 3, true)), mid = build((a) => pineLow(a, 6.8, 3, 1)), far = build((a) => pineLow(a, 6.8, 3, 2));
  const trees: VegLevels = { geos: [near, mid, far], shadow: [true, true, false], grass: false };

  it('keeps larger crowns detailed in both mixed and single-level sectors', () => {
    const {v,meshes}=field(2,35,{...trees,rangeScale:1.65});
    v.update(0,new THREE.Vector3(-50,0,0),true);
    expect(meshes.map(m=>m.count)).toEqual([1,1,0]);
    v.update(0,new THREE.Vector3(-148,0,0),true);
    expect(meshes.map(m=>m.count)).toEqual([0,2,0]);
    v.update(0,new THREE.Vector3(-220,0,0),true);
    expect(meshes.map(m=>m.count)).toEqual([0,0,2]);
  });

  it('keeps empty levels out of render passes without hiding the sector from future updates', () => {
    const { v, meshes } = field(3, 1, trees);
    const frustum = new THREE.Frustum();
    const drawn = () => meshes.map(mesh => mesh.intersectsFrustum(frustum));
    v.update(0, new THREE.Vector3(200, 0, 0));
    expect(drawn()).toEqual([false, false, true]);
    expect(meshes[0].visible).toBe(true);
    v.update(.01, new THREE.Vector3());
    expect(drawn()).toEqual([true, false, false]);
    expect(meshes[0].count).toBe(3);
  });

  it('makes each pine level much lighter than the one before', () => {
    expect(tris(mid)).toBeLessThan(tris(near) * 0.5);
    expect(tris(far)).toBeLessThanOrEqual(30);
    expect(tris(build((a) => grassThin(a, 4)))).toBeLessThan(tris(build((a) => grassTuft(a, 0, 0, 2))) / 4);
  });

  it('puts every tree in exactly one level, by distance, and keeps the far level out of the shadow pass', () => {
    const { v, meshes } = field(30, 10, trees); // trees at 0, 10, ... 290 m
    v.r = { near: 40, mid: 120, grassNear: 25, grassKeep: 0.4 };
    v.update(0, new THREE.Vector3(0, 2, 0), true);
    expect(meshes.map((m) => m.count)).toEqual([4, 8, 18]);
    expect(meshes[2].castShadow).toBe(false);
    // walking to the far end swaps the levels round
    v.update(0, new THREE.Vector3(290, 2, 0), true);
    expect(meshes.map((m) => m.count)).toEqual([4, 8, 18]);
    expect(meshes[0].instanceMatrix.array[12]).toBeGreaterThanOrEqual(260);
  });

  it('thins ground cover past the near ring, the same clumps every time', () => {
    const g = build((a) => grassTuft(a, 0, 0, 2));
    const { v, meshes } = field(400, 0.5, { geos: [g, g], shadow: [false, false], grass: true });
    v.r = { near: 40, mid: 120, grassNear: 25, grassKeep: 0.4 };
    v.update(0, new THREE.Vector3(0, 1, 0), true);
    expect(meshes[0].count).toBe(50);
    const kept = meshes[1].count;
    expect(kept / 350).toBeGreaterThan(0.25);
    expect(kept / 350).toBeLessThan(0.55);
    const first = Array.from(meshes[1].instanceMatrix.array.slice(0, kept * 16));
    v.update(0, new THREE.Vector3(150, 1, 0), true);
    v.update(0, new THREE.Vector3(0, 1, 0), true);
    expect(meshes[1].count).toBe(kept);
    expect(Array.from(meshes[1].instanceMatrix.array.slice(0, kept * 16))).toEqual(first);
  });

  it('shortens the distances on touch devices', () => {
    const v = new VegLod();
    v.setRanges({ near: 40, mid: 120, grassNear: 25, grassKeep: 0.4 }, true);
    expect(v.r.near).toBeCloseTo(28);
    expect(v.r.grassKeep).toBeCloseTo(0.24);
  });

  it('updates visible instances immediately even when the camera is stationary', () => {
    const { v, meshes } = field(30, 10, trees);
    const base = { near: 40, mid: 120, grassNear: 25, grassKeep: 0.4 };
    const cam = new THREE.Vector3();
    for (const [scale, expected] of [[2, [8, 16, 6]], [Infinity, [30, 0, 0]], [1, [4, 8, 18]]] as const) {
      v.setRanges(base, false, scale);
      v.update(.01, cam);
      expect(meshes.map(m => m.count)).toEqual(expected);
      expect(v.r.grassNear).toBeLessThanOrEqual(60);
    }
  });
});
