import { expect, test } from 'vitest';
import { OBJ_DEFS, riverX } from '../src/world/Layout';
import { cleanup, match, pathLength, seed, world, type World } from './harness';

// Sample the route every 10 cm, allowing the usual 45 cm step up.
// A free cell on the 4 m navigation grid can still hold a prop.
function walk({ col, terrain }: World, points: number[]) {
  let feet = terrain.heightAt(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) {
    const ax = points[i-2], az = points[i-1];
    const dx = points[i]-ax, dz = points[i+1]-az;
    const steps = Math.ceil(Math.hypot(dx, dz) / .1);
    for (let j = 0; j <= steps; j++) {
      const x = ax + dx*j/steps, z = az + dz*j/steps;
      const p = { x, z };
      col.resolveCharacter(p, .4, feet, 1.82);
      expect(p, `obstruction at ${x}, ${z}`).toEqual({ x, z });
      const next = Math.max(terrain.heightAt(x,z), col.groundTop(x,z,feet));
      expect(Math.abs(next-feet)).toBeLessThanOrEqual(.45);
      feet = next;
    }
  }
}

test('Green Valley retains its five objectives and the well under the village marker', () => {
  const { col } = world('valley');
  expect(OBJ_DEFS.map(o => [o.id,o.x,o.z,o.r])).toEqual([
    ['A',-158,-45,22], ['B',-45,135,20], ['C',0,-10,27],
    ['D',riverX(-95),-95,24], ['E',172,40,24],
  ]);
  expect(col.all.some(c => c.kind === 1 && c.x === 0 && c.z === -10 && c.r === 1.5)).toBe(true);
});

test('the street, both sides of the well and the bend to the bridge have walkable routes', () => {
  const w = world('valley');
  const floor = w.terrain.heightAt(4.3,-12.6);
  const arch = w.col.ceiling(4.3,-12.6,.4,floor,floor+10) - floor;
  expect(arch).toBeGreaterThan(5);
  expect(arch).toBeLessThan(10);
  for (const [x,z,u,v] of [
    [-45,-18,12,-14], [12,-14,-45,-18],
    [-45,-18,-1,-7], [-1,-7,10,-9],
    [12,-14,21,-23], [21,-23,32,-48],
    [-45,-18,32,-48],
  ]) {
    const route = w.nav.walkingRoute(x,z,u,v);
    expect(route.slice(-2)).toEqual([u,v]);
    // The long leg turns north at the well. Compare with the road polyline
    // instead of the diagonal through the buildings.
    const length=x===-45&&u===32 ? pathLength([0,-10,32,-48],x,z) : Math.hypot(x-u,z-v);
    expect(pathLength(route,x,z)).toBeLessThan(length+5);
    walk(w,[x,z,...route]);
  }
});

test.each([
  { side: 'north', x: -23.64, z: -31.4, alley: [-18,-14,-18,-19,-17,-25,-18,-26.5] },
  { side: 'south', x: -26.05, z: 4.55, alley: [-16,-14,-16.6,-5,-17,1,-21,1] },
])('the $side alley leads through the working cottage door', ({ x,z,alley }) => {
  const w = world('valley'), { dyn } = w.builder;
  const cottage = dyn.shells.find(s => s.kind === 'house' && Math.hypot(s.x-x,s.z-z) < 1)!;
  expect(cottage).toBeDefined();
  expect(cottage.doors).toHaveLength(1);
  const d = cottage.doors[0], wasOpen = d.open;
  try {
    dyn.setDoor(w.col,d,false);
    expect(w.col.resolveCircle({ x: d.x, z: d.z },.4,d.y,1.82)).toBe(true);
    dyn.setDoor(w.col,d,true);
    walk(w,[...alley,d.x-2*Math.sin(d.yaw),d.z-2*Math.cos(d.yaw),d.x,d.z,cottage.x,cottage.z]);
  } finally {
    dyn.setDoor(w.col,d,wasOpen);
  }
});

test('the widest ground vehicle drives from the market entrance past the well and through the gate', () => {
  const w = world('valley');
  seed(477);
  const m = match(w,{ destruction: false },{ training: true });
  try {
    m.spawn(m.player,'hq');
    const v = m.vehicles.find(v => v.type === 'tank' && v.home.team === 0)!;
    expect(m.enterVehicle(m.player,v)).toBe(true);
    v.pos.set(-40,w.terrain.heightAt(-40,-14),-14);
    v.yaw = -Math.PI/2;
    v.throttle = 1;
    for (let i = 0; i < 150 && v.pos.x < 10; i++) {
      m.update(.05);
      expect(v.pos.z).toBeCloseTo(-14,4);
    }
    expect(v.pos.x).toBeGreaterThanOrEqual(10);
  } finally {
    cleanup(w,m);
  }
});
