import * as THREE from 'three/webgpu';
import { Terrain } from '../src/world/Terrain';
import { ColliderWorld } from '../src/world/Colliders';
import { NavGrid } from '../src/world/NavGrid';
import { WorldBuilder } from '../src/world/WorldBuilder';
import { setActiveMap, WORLD_HALF } from '../src/world/Layout';
import { MAPS } from '../src/world/maps';
import type { MapDef } from '../src/world/MapDef';
import { Match } from '../src/sim/Match';
import { DEFAULT_BATTLE, type BattleConfig, type ClassId } from '../src/config';
import { mulberry32 } from '../src/core/math';

export interface World { def: MapDef; terrain: Terrain; col: ColliderWorld; nav: NavGrid; builder: WorldBuilder; }

/** Unobstructed east-west strip through the south meadow, x = -120 to -60. */
export const valleyMeadowZ = 205;

const cache = new Map<string, World>();
let active = '';

/**
 * Build (or reuse) a battlefield without a renderer. Only one map is active at a time.
 * fresh: build it again, for runs that must not inherit anything (damaged cover, wrecks) from earlier matches.
 */
export function world(id: string, def: MapDef = MAPS[id], fresh = false): World {
  if (fresh) cache.delete(id);
  let w = cache.get(id);
  if (active !== id) { setActiveMap(def); active = id; }
  if (!w) {
    const terrain = new Terrain(); terrain.generate();
    const col = new ColliderWorld(), nav = new NavGrid();
    const builder = new WorldBuilder(new THREE.Scene(), terrain, col, nav, def.terrain.seed * 7 + 1260);
    builder.build();
    nav.bakeVehicleGrid(col.all, (x, z) => terrain.heightAt(x, z));
    cache.set(id, (w = { def, terrain, col, nav, builder }));
  }
  return w;
}

/** Replace Math.random with a seeded generator so a simulation can be replayed exactly. */
export function seed(n: number) { Math.random = mulberry32(n); }

export function match(w: World, battle: Partial<BattleConfig> = {}, opts: { team?: number; cls?: ClassId; training?: boolean } = {}) {
  return new Match(w.terrain, w.col, w.nav, { playerTeam: opts.team ?? 0, playerClass: opts.cls ?? 'rifleman', training: !!opts.training, battle: { ...DEFAULT_BATTLE, map: w.def.id, ...battle } }, w.builder.vehicleSpawns, w.builder.dyn);
}

/** Remove colliders a match added (sandbags, outposts, structures) so the cached world stays clean. */
export function cleanup(_w: World, m: Match) {
  m.disposeBattleObjects();
}

export function run(m: Match, seconds: number, dt = 0.05) {
  for (let i = 0; i < seconds / dt && !m.over; i++) m.update(dt);
}

export function pathLength(p: number[], x: number, z: number) {
  let l = 0;
  for (let i = 0; i < p.length; i += 2) { l += Math.hypot(p[i] - x, p[i + 1] - z); x = p[i]; z = p[i + 1]; }
  return l;
}

/** Every number on every soldier and vehicle must stay finite and inside the world. */
export function sane(m: Match) {
  for (const s of m.soldiers) if (!(Math.abs(s.pos.x) <= WORLD_HALF && Math.abs(s.pos.z) <= WORLD_HALF && Number.isFinite(s.pos.y) && Number.isFinite(s.hp))) return `soldier ${s.name} ${s.pos.x},${s.pos.y},${s.pos.z} hp ${s.hp}`;
  for (const v of m.vehicles) if (!(Math.abs(v.pos.x) <= WORLD_HALF && Math.abs(v.pos.z) <= WORLD_HALF && Number.isFinite(v.pos.y) && Number.isFinite(v.speed))) return `vehicle ${v.type} ${v.pos.x},${v.pos.y},${v.pos.z}`;
  return '';
}
