import { afterEach, expect, test } from 'vitest';
import { InstancedMesh, PerspectiveCamera, Scene } from 'three/webgpu';
import { Effects } from '../src/render/Effects';
import type { GameRenderer } from '../src/render/Renderer';
import type { Match } from '../src/sim/Match';
import { Vehicle, type Transport, type VehicleType } from '../src/sim/Vehicle';
import { stageAircrew, leaveRideDrill } from '../src/sim/RideDrill';
import { match, run, seed, world } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function setup(training = false) {
  seed(584);
  const m = active = match(world('valley'), { teamSize: 8, events: false }, { training });
  for (const s of m.soldiers) s.respawnT = Infinity;
  const p = m.player;
  m.spawn(p, 'hq');
  const v = m.vehicles.find(q => q.team === p.team && q.type === 'heli')!;
  return { m, p, v };
}

const rides: [VehicleType, Transport][] = [
  ['rover','standard'], ['truck','standard'], ['atv','standard'], ['medic','standard'], ['heli','standard'],
  ['rover','plane'], ['rover','airship'], ['rover','train'], ['rover','recovery'], ['rover','sidecar'], ['rover','amphibian'],
];
test.each(rides)('%s %s can cycle every mounted position with a full crew', (type, variant) => {
  const { m, p } = setup();
  const v = new Vehicle(-2, {type, team:p.team, x:0, z:0, yaw:1}, variant);
  v.pos.y = 70;
  for (const s of m.teams[p.team].slice(0, v.seats.length)) {
    if (s !== p) m.spawn(s, 'hq');
    expect(m.enterVehicle(s,v)).toBe(true);
  }
  expect(v.freeSeat()).toBe(-1);
  const guns = v.mounts.filter(g => g.kind === 'gun');
  expect(guns.length).toBeGreaterThan(0);
  v.speed = 7;
  for (const gun of guns) {
    m.switchSeat(p);
    expect(v.driver?.ai).toBeTruthy();
    expect(v.mountAt(p.seat)).toBe(gun);
    expect(m.fireMount(v,p)).toBe(true);
    expect(m.fireMount(v,p)).toBe(false);
    expect(gun.ammo).toBe(gun.capacity - 1);
    expect(v.seats.every((s,i) => s?.seat === i && s.vehicle === v)).toBe(true);
  }
  m.switchSeat(p);
  expect(v.driver).toBe(p);
  expect(v.ai).toBeNull();
  expect(m.fireMount(v,p)).toBe(v.spec.move === 'air' && variant !== 'airship');
});

test('a solo Kestrel holds altitude during handoffs and independent guns rearm at HQ', () => {
  const {m,p,v} = setup(true);
  m.enterVehicle(p,v);
  v.alt = 25;
  v.pos.y += v.alt;
  const y = v.pos.y;
  v.lift = 1;
  m.switchSeat(p);
  expect(v.driver).toBe(p);
  v.lift = 0;
  for (const i of [2,3]) {
    m.switchSeat(p);
    expect(p.seat).toBe(i);
    expect(m.fireMount(v,p)).toBe(true);
  }
  expect(v.mounts.map(g=>g.ammo)).toEqual([12,239,239]);
  run(m,2);
  expect(v.pos.y).toBeCloseTo(y);
  expect(v.mounts.every(g=>g.ammo===g.capacity)).toBe(true);
  m.switchSeat(p);
  expect(v.driver).toBe(p);
});

test('missiles travel until collision, credit the pilot after switching and clear the renderer', () => {
  const {m,p,v} = setup(true);
  const scene = new Scene(), camera = new PerspectiveCamera();
  const effects = new Effects(scene,{particleScale:1, ambientK:1} as GameRenderer,[]);
  effects.bind(m);
  const mesh = scene.getObjectByName('Airborne missiles') as InstancedMesh;
  v.pos.set(0,80,0);
  v.yaw = 0;
  v.alt = 68;
  const pilot = v.mountAt(0)!;
  pilot.yaw = 0;
  m.enterVehicle(p,v);
  const target = m.vehicles.find(q => q.team !== p.team && q.type === 'heli')!;
  target.pos.set(0,80,-95);
  const damage = target.hp;
  const hits: number[] = [];
  m.ev.on('hit', e => { if (e.vehicle === target) hits.push(e.attacker.id); });
  expect(m.fireMount(v,p)).toBe(true);
  m.switchSeat(p);
  m.update(.05);
  effects.update(.05,camera,m);
  expect(mesh.count).toBe(1);
  expect(target.hp).toBe(damage);
  // Keep the target airborne over the same patch of ground.
  for (let i=0;i<16;i++) { target.pos.y = 80; m.update(.05); }
  expect(target.hp).toBeLessThan(damage);
  expect(v.hp).toBe(v.spec.hp);
  expect(hits).toEqual([p.id]);
  expect(m.missiles).toHaveLength(0);
  effects.update(.05,camera,m);
  expect(mesh.count).toBe(0);
});

test('training crew resets, rejects passenger fire and respects equipment and ammo limits', () => {
  const { m, p, v } = setup(true);
  expect(stageAircrew(m)).toBe(v);
  expect(m.fireMount(v,v.seats[1]!)).toBe(false);
  v.eqp = 0;
  expect(m.fireMount(v,p)).toBe(false);
  v.eqp = 1;
  v.mountAt(0)!.ammo = 0;
  expect(m.fireMount(v,p)).toBe(false);
  m.switchSeat(p);
  expect(m.fireMount(v,p)).toBe(true);
  stageAircrew(m);
  expect(v.driver).toBe(p);
  expect(v.mounts.every(g=>g.ammo === g.capacity && !g.cooldown)).toBe(true);
  leaveRideDrill(m);
  expect(v.occupied).toBe(false);
  expect(m.fireMount(v,p)).toBe(false);
});
