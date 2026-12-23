import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { cleanup, match, world, valleyMeadowZ } from './harness';

const dt = 0.05;

function setup(team = 0, type: 'rover' | 'heli' = 'rover') {
  const w = world('valley');
  const m = match(w, {}, { training: true });
  onTestFinished(() => cleanup(w, m));
  for (const s of m.soldiers) if (s.ai) s.respawnT = Infinity;
  const p = m.player;
  const v = m.vehicles.find(q => q.type === type && q.team === team)!;
  v.pos.set(-120, w.terrain.heightAt(-120, valleyMeadowZ), valleyMeadowZ);
  v.yaw = 0;
  const keys = new Set<string>();
  const input = {
    active: true, buttons: [], btnPressed: [], mouseDX: 0, mouseDY: 0, moveX: 0, moveY: 0,
    keys, down: (key: string) => keys.has(key), hit: (key: string) => keys.has(key) && key === 'KeyE',
  };
  const settings = new Settings();
  const pc = new PlayerController(m, input as unknown as Input, settings, new PerspectiveCamera());
  m.spawn(p, 'hq');
  pc.yaw = 0;
  function stand(dx: number, dz: number) {
    const x = v.pos.x + dx, z = v.pos.z + dz;
    p.pos.set(x, w.terrain.heightAt(x, z), z);
  }
  function frames(count: number, ...held: string[]) {
    keys.clear();
    for (const key of held) keys.add(key);
    for (let i = 0; i < count; i++) {
      m.update(dt);
      pc.update(dt);
    }
  }
  return { m, p, v, pc, settings, stand, frames };
}

test.each([
  { team: 0, yaw: 0 },
  { team: 1, yaw: Math.PI / 4 },
])('held forward stops against a parked vehicle on team $team at yaw $yaw', ({ team, yaw }) => {
  const { p, v, pc, stand, frames } = setup(team);
  v.yaw = pc.yaw = yaw;
  const x = Math.sin(yaw), z = Math.cos(yaw);
  stand(x * (v.spec.hz + 1.5), z * (v.spec.hz + 1.5));
  frames(35, 'KeyW');
  const distance = (p.pos.x - v.pos.x) * x + (p.pos.z - v.pos.z) * z;
  expect(distance).toBeCloseTo(v.spec.hz + 0.4, 2);
  expect(p.speed).toBeLessThan(0.05);
  expect(p.knockdownT).toBe(0);
});

test('diagonal input slides along the side of a sideways vehicle', () => {
  const { p, v, stand, frames } = setup();
  v.yaw = Math.PI / 2;
  stand(-1, v.spec.hx + 0.5);
  const start = p.pos.x;
  frames(10, 'KeyW', 'KeyD');
  expect(p.pos.x - start).toBeGreaterThan(1);
  expect(p.pos.z - v.pos.z).toBeCloseTo(v.spec.hx + 0.4, 2);
});

test('sprinting stops at the hull and looking away keeps the third-person camera outside', () => {
  const { p, v, pc, stand, frames } = setup();
  stand(0, v.spec.hz + 2);
  frames(20, 'KeyW', 'ShiftLeft');
  expect(p.pos.z - v.pos.z).toBeCloseTo(v.spec.hz + 0.4, 3);
  pc.thirdPerson = true;
  pc.yaw = Math.PI;
  frames(5);
  expect(pc.camera.position.z - v.pos.z).toBeGreaterThan(v.spec.hz + 0.2);
});

test('lean cannot put the first-person camera inside a vehicle', () => {
  const { v, pc, stand, frames } = setup();
  stand(v.spec.hx + 0.4, 0);
  frames(15, 'KeyZ', 'ControlLeft');
  expect(pc.camera.position.x - v.pos.x).toBeGreaterThan(v.spec.hx + 0.2);
});

test('reduced motion keeps the horizon level and boarding waits for recovery', () => {
  const { p, v, pc, settings, stand, frames } = setup();
  settings.data.reducedMotion = true;
  stand(0, -v.spec.hz - 0.5);
  v.speed = 8;
  frames(1);
  v.speed = 0;
  frames(5, 'KeyE');
  expect(p.vehicle).toBeNull();
  expect(p.hp).toBe(100);
  expect(pc.camera.position.y - p.pos.y).toBeLessThan(1);
  expect(pc.camera.rotation.z).toBeCloseTo(0);
  frames(20);
  expect(p.knockdownT).toBe(0);
});

test.each([
  { team: 1, direction: 1 },
  { team: 0, direction: -1 },
])('a moving vehicle knocks over a stationary player and they recover (direction $direction)', ({ team, direction }) => {
  const { m, p, v, pc, stand, frames } = setup(team);
  stand(0, -direction * (v.spec.hz + 0.5));
  v.speed = direction * 8;
  m.update(dt);
  expect(p.state).toBe('alive');
  expect(p.knockdownT).toBeGreaterThan(0);
  expect(direction * (v.pos.z - p.pos.z)).toBeGreaterThanOrEqual(v.spec.hz + 0.399);
  pc.update(dt);
  v.speed = 0;
  frames(5);
  expect(pc.camera.position.y - p.pos.y).toBeLessThan(1);
  frames(25);
  expect(p.state).toBe('alive');
  expect(p.knockdownT).toBe(0);
  expect(pc.camera.position.y - p.pos.y).toBeGreaterThan(1.45);
  const start = p.pos.x;
  frames(6, 'KeyD');
  expect(p.pos.x - start).toBeGreaterThan(0.5);
});

test('a close pass beside the player is not an impact', () => {
  const { p, v, stand, frames } = setup(1);
  stand(v.spec.hx + 0.5, -v.spec.hz);
  const start = p.pos.clone();
  v.speed = 12;
  frames(5);
  expect(p.state).toBe('alive');
  expect(p.knockdownT).toBe(0);
  expect(p.pos.x).toBeCloseTo(start.x);
  expect(p.pos.z).toBeCloseTo(start.z);
});

test('a rover creeping forward nudges the player clear without knocking them down', () => {
  const { p, v, stand, frames } = setup();
  stand(0, -v.spec.hz - 0.43);
  const start = p.pos.z;
  v.speed = 1.5;
  frames(2);
  expect(p.pos.z).toBeLessThan(start - 0.03);
  expect(v.pos.z - p.pos.z).toBeGreaterThanOrEqual(v.spec.hz + 0.399);
  expect(p.knockdownT).toBe(0);
});

test('a continuing vehicle passes the fallen player without pinning them or restarting the knockdown', () => {
  const { p, v, stand, frames } = setup();
  stand(0, -v.spec.hz - 0.5);
  for (let i = 0; i < 30; i++) {
    // Maintain speed despite unoccupied vehicle drag.
    v.speed = 10;
    frames(1);
    if (i === 0) expect(p.knockdownT).toBeGreaterThan(0);
    const dx = Math.max(0, Math.abs(p.pos.x - v.pos.x) - v.spec.hx);
    const dz = Math.max(0, Math.abs(p.pos.z - v.pos.z) - v.spec.hz);
    expect(Math.hypot(dx, dz)).toBeGreaterThanOrEqual(0.399);
  }
  expect(p.pos.z - v.pos.z).toBeGreaterThan(v.spec.hz);
  expect(p.state).toBe('alive');
  expect(p.knockdownT).toBe(0);
});

test('a collision cannot push infantry through a thin wall directly behind them', () => {
  const { m, p, v, stand, frames } = setup();
  stand(0, -v.spec.hz - 0.5);
  const wall = m.col.addBox(p.pos.x, p.pos.z - 0.7, 6, 0.1, 0, p.pos.y - 2, p.pos.y + 4);
  onTestFinished(() => m.col.remove(wall));
  v.speed = 12;
  for (let i = 0; i < 8; i++) {
    frames(1);
    if (i === 0) expect(p.knockdownT).toBeGreaterThan(0);
    expect(p.pos.z).toBeGreaterThanOrEqual(wall.z + wall.hz + 0.399);
  }
  expect(p.state).toBe('alive');
});

test('infantry can walk beneath a helicopter in flight', () => {
  const { p, v, stand, frames } = setup(0, 'heli');
  stand(0, v.spec.hz + 1);
  v.alt = 30;
  v.pos.y += v.alt;
  frames(45, 'KeyW');
  expect(p.pos.z).toBeLessThan(v.pos.z - v.spec.hz);
  expect(p.knockdownT).toBe(0);
});

test('interact at the hull boards, keeps the player seated, then exits clear of the vehicle', () => {
  const { p, v, stand, frames } = setup();
  stand(0, v.spec.hz + 1);
  frames(8, 'KeyW');
  frames(1, 'KeyE');
  expect(v.driver).toBe(p);
  frames(4);
  expect(p.vehicle).toBe(v);
  expect(p.knockdownT).toBe(0);
  frames(1, 'KeyE');
  expect(p.vehicle).toBeNull();
  expect(Math.abs(p.pos.x - v.pos.x)).toBeGreaterThanOrEqual(v.spec.hx + 0.4);
});
