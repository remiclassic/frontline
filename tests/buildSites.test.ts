import { expect, it, onTestFinished, vi } from 'vitest';
import { cleanup, match, seed, world } from './harness';
import { CAMP } from '../src/sim/BuildSites';
import { HQ } from '../src/world/Layout';
import { BUILD, FOB_COST, FOB_SPAWN_COST, STRUCTS } from '../src/config';

function field(training = false) {
  seed(8);
  const w = world('valley'), m = match(w, { teamSize: 6 }, { training });
  onTestFinished(() => {
    vi.restoreAllMocks();
    cleanup(w, m);
  });
  const p = m.player, truck = m.vehicles.find(v => v.type === 'truck' && v.team === p.team)!;
  const x = HQ[p.team].x + 100, z = HQ[p.team].z;
  m.spawn(p, 'hq');
  p.pos.set(x, m.terrain.heightAt(x, z), z);
  p.yaw = 0;
  truck.pos.set(x + 6, m.terrain.heightAt(x + 6, z), z);
  return { m, p, truck };
}

it('previews the exact camp without spending, keeps the builder clear and cleans up the tent', () => {
  const { m, p, truck } = field(true);
  const before = m.col.count, cargo = truck.cargo;
  const plan = m.campPlan(p);
  expect(plan.err).toBe('');
  expect(plan.truck).toBe(truck);
  expect(plan.z).toBe(p.pos.z - CAMP.reach);
  expect(truck.cargo).toBe(cargo);
  expect(m.col.count).toBe(before);
  expect(m.buildFob(p)).toBe('');
  const f = m.fobs[0];
  expect(f).toMatchObject({ x: plan.x, z: plan.z, yaw: plan.yaw });
  expect(m.buildSite(p.team, f.x + BUILD.radius, f.z)).toBe(f);
  expect(m.buildSite(p.team, f.x + BUILD.radius + 0.1, f.z)).toBeNull();
  expect(m.col.resolveCircle(p.pos.clone(), 0.45, p.pos.y, p.bodyHeight)).toBe(false);
  expect(m.col.resolveCircle({ x: f.x, z: f.z + 3.6 }, 0.45, f.y, p.bodyHeight)).toBe(false);
  expect(m.col.resolveCircle({ x: f.x + 1.5, z: f.z + 3.6 }, 0.45, f.y, p.bodyHeight)).toBe(true);
  expect(m.nav.dynamicCount()).toBeGreaterThan(0);
  expect(m.buildFob(p)).toContain(String(CAMP.spacing));
  expect(truck.cargo).toBe(cargo - FOB_COST);
  m.destroyFob(f, null);
  expect(m.col.count).toBe(before);
  expect(m.nav.dynamicCount()).toBe(0);
});

it('can build right after exiting the truck by turning away from the cab', () => {
  const { m, p, truck } = field(true);
  truck.pos.copy(p.pos);
  truck.yaw = -Math.PI / 2;
  expect(m.enterVehicle(p, truck)).toBe(true);
  expect(m.buildFob(p)).toMatch(/on foot/);
  m.exitVehicle(p);
  p.yaw = Math.PI;
  expect(m.campPlan(p).err).toMatch(/in the way/);
  p.yaw = 0;
  expect(m.campPlan(p).err).toBe('');
  expect(m.buildFob(p)).toBe('');
  expect(m.unloadSupplies(p, m.fobs[0])).toBe('');
});

it('rechecks parking, cargo and the entire camp at confirmation, including the outer corners', () => {
  const { m, p, truck } = field();
  const { x, z } = m.campPlan(p), cargo = truck.cargo;
  const rejected = (pattern: RegExp) => {
    const { err } = m.campPlan(p);
    expect(err).toMatch(pattern);
    expect(m.buildFob(p)).toBe(err);
    expect(m.fobs).toHaveLength(0);
    expect(p.built).toBe(0);
  };
  truck.speed = -2;
  rejected(/Park/);
  truck.speed = 0;
  truck.cargo = FOB_COST - 1;
  rejected(/refill/);
  truck.cargo = cargo;
  truck.pos.x = p.pos.x + CAMP.truck + 0.01;
  rejected(/within 25 m/);
  truck.pos.x = p.pos.x + CAMP.truck;
  expect(m.campPlan(p).err).toBe('');
  const tree = m.col.addCyl(x + 4, z - 3, 0.3, p.pos.y - 1, p.pos.y + 5);
  try { rejected(/in the way/); } finally { m.col.remove(tree); }
  const terrain = m.terrain.heightAt.bind(m.terrain);
  vi.spyOn(m.terrain, 'heightAt').mockImplementation((u, v) => u > x + 4 && v < z - 3 ? -1 : terrain(u, v));
  rejected(/dry land/);
  expect(truck.cargo).toBe(cargo);
});

it('prefers a parked truck in range over a moving one and accepts deliveries at exactly 30 m', () => {
  const { m, p, truck } = field();
  const other = m.vehicles.find(v => v.type === 'truck' && v !== truck)!;
  other.team = p.team;
  other.pos.copy(p.pos); other.pos.z += 4; other.speed = 4;
  const saved = other.cargo;
  expect(m.campPlan(p).truck).toBe(truck);
  expect(m.buildFob(p)).toBe('');
  const f = m.fobs[0];
  truck.pos.set(f.x + CAMP.delivery, f.y, f.z);
  expect(m.deliveryTruck(f)).toBe(truck);
  expect(m.unloadSupplies(p, f, other)).toMatch(/Park/);
  expect(m.unloadSupplies(p, f)).toBe('');
  expect(other.cargo).toBe(saved);
  expect(truck.cargo).toBe(0);
});

it('uses rotated structure edges for people, vehicles, scenery and other structures', () => {
  const { m, p, truck } = field();
  expect(m.buildFob(p)).toBe('');
  const f = m.fobs[0], x = f.x + 12, z = f.z, y = m.terrain.heightAt(x, z);
  const clear = (angle: number) => m.canBuild(p.team, 'wall', x, z, angle);
  const right = Math.PI / 2;
  const fence = m.col.addBox(x + 1.9, z, 0.18, 1, 0.3, y - 1, y + 1);
  try {
    expect(clear(0)).toMatch(/in the way/);
    expect(clear(right)).toBe('');
    expect(m.placeStructure(p, 'wall', x, z, 0)).toBe(clear(0));
  } finally { m.col.remove(fence); }
  p.pos.set(x + 2.1, y, z);
  expect(clear(0)).toMatch(/Somebody/);
  expect(clear(right)).toBe('');
  p.pos.z += 8;
  truck.pos.set(x + 3, y, z); truck.yaw = 0;
  expect(clear(0)).toMatch(/vehicle/);
  expect(clear(right)).toBe('');
  truck.pos.z += 8;
  expect(m.placeStructure(p, 'wall', x, z, 0)).toBe('');
  expect(m.canBuild(p.team, 'wall', x + 3.8, z, 0)).toMatch(/another structure/);
  expect(m.canBuild(p.team, 'wall', x + 4.1, z, 0)).toBe('');
  expect(f.supplies).toBe(FOB_COST - STRUCTS.wall.cost);
});

it('charges only the nearest camp for building and spawning in overlapping zones and refunds once', () => {
  const { m, p } = field();
  const { x, z } = m.campPlan(p);
  const site = { team: p.team, y: p.pos.y, z, yaw: 0, supplies: 150, ammo: 60, hp: 600, capT: 0, cols: [] };
  const far = { ...site, id: 500, x: x - 51 }, near = { ...site, id: 501, x: x + 36 };
  m.fobs.push(far, near);
  expect(m.placeStructure(p, 'shelter', x, z, 0)).toBe('');
  const shelter = m.built[0];
  shelter.done = true; shelter.hp = shelter.maxHp;
  expect(m.structCount(far)).toBe(0);
  expect(m.structCount(near)).toBe(1);
  expect(m.spawn(p, 'st' + shelter.id)).toBe(true);
  expect(near.supplies).toBe(site.supplies - STRUCTS.shelter.cost - FOB_SPAWN_COST);
  expect(m.dismantle(p, shelter)).toBe('');
  const after = near.supplies;
  expect(m.dismantle(p, shelter)).not.toBe('');
  expect(near.supplies).toBe(after);
  expect(far.supplies).toBe(site.supplies);
});
