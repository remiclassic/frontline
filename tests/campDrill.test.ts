import { afterEach, expect, test, vi } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { BUILD, FOB_COST, STRUCTS } from '../src/config';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { stageCampDrill } from '../src/sim/CampDrill';
import type { Match } from '../src/sim/Match';
import { match, seed, world } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function practice(team: number, training = true) {
  seed(914);
  const m = active = match(world('valley'), {}, { team, training, cls: 'engineer' });
  const p = m.player;
  let key = '', held = '';
  const controls = {
    active: true, keys: new Set(), buttons: [false, false, false], btnPressed: [false, false, false],
    mouseDX: 0, mouseDY: 0, moveX: 0, moveY: 0, wheel: 0, padActive: false,
    down: (code: string) => code === held, hit: (code: string) => code === key,
  };
  const pc = new PlayerController(m, controls as unknown as Input, new Settings(), new PerspectiveCamera());
  m.deployPlayer('hq');
  const truck = m.vehicles.find(v => v.type === 'truck' && v.home.team === team)!;
  function travel() {
    stageCampDrill(m);
    // The normal truck arrival point and facing in Game.drillTravel.
    const reach = truck.spec.hx + 3.5;
    const [x, z] = m.nav.nearestFree(truck.pos.x + Math.cos(truck.yaw) * reach, truck.pos.z - Math.sin(truck.yaw) * reach);
    p.pos.set(x, m.groundAt(x, z, m.terrain.heightAt(x, z) + 1), z);
    pc.yaw = Math.atan2(x - truck.pos.x, z - truck.pos.z);
  }
  function step(press = '', move = '') {
    key = press;
    held = move;
    controls.btnPressed[0] = press === 'place';
    controls.btnPressed[2] = press === 'back';
    pc.update(1 / 30);
    m.update(1 / 30);
  }
  return { m, p, pc, truck, travel, step, controls };
}

test('canceling, reopening and confirming a blocked preview never spend or unload supplies', () => {
  const { m, p, pc, truck, travel, step, controls } = practice(0);
  travel();
  step('KeyE'); step('KeyE');
  step('KeyB'); step('back');
  expect(pc.build.open).toBe(false);
  expect(m.fobs).toHaveLength(0);
  expect(truck.cargo).toBe(truck.cargoCap);
  step('KeyB'); step('place');
  step('KeyB'); step('KeyB');
  expect(pc.build.open).toBe(true);
  const equipment = p.cur;
  controls.wheel = -1;
  step();
  controls.wheel = 0;
  expect(pc.build.kind).toBe('turret');
  step('back');
  expect(pc.build.kind).toBeNull();
  step('Digit1');
  const yaw = pc.build.yaw;
  step('KeyR');
  expect(pc.build.yaw).toBeCloseTo(yaw + Math.PI / 4);
  expect(pc.build.err).toMatch(/Too close/);
  step('place');
  expect(m.built).toHaveLength(0);
  expect(m.fobs[0].supplies).toBe(FOB_COST);
  expect(truck.cargo).toBe(truck.cargoCap - FOB_COST);
  expect(p.cur).toBe(equipment);
  expect(p.reloadT).toBeLessThanOrEqual(0);
});

test('controller D-pad cycles plans in both directions and RB unloads in Build', () => {
  const { m, pc, truck, travel, step, controls } = practice(1);
  travel();
  controls.padActive = true;
  step('KeyE'); step('KeyE');
  step('KeyB'); step('place'); step('KeyF');
  expect(m.fobs[0].supplies).toBe(truck.cargoCap);
  step('Digit1');
  expect(pc.build.kind).toBe('turret');
  step('Digit2');
  expect(pc.build.kind).toBe('wall');
  step('Digit2');
  expect(pc.build.kind).toBe('barrier');
  step('back'); step('back');
  expect(pc.build.open).toBe(false);
});

test.each([0, 1])('team %i can complete the camp drill from the parked truck without adjusting the camera', team => {
  const { m, p, pc, truck, travel, step } = practice(team);
  travel();
  for (let i = 0; i < 150; i++) step();
  step('KeyE');
  expect(p.vehicle === truck).toBe(true);
  step('KeyE');
  expect(p.vehicle).toBeNull();
  step('KeyB');
  expect(pc.build.kind).toBe('camp');
  expect(pc.build.err).toBe('');
  step('place');
  expect(m.fobs[0].supplies).toBe(FOB_COST);
  step('KeyF');
  expect([m.fobs[0].supplies, m.fobs[0].ammo]).toEqual([truck.cargoCap, BUILD.truckAmmo]);
  for (const [select, kind] of [['Digit1', 'wall'], ['Digit8', 'turret']] as const) {
    step(select);
    let i = 0;
    while (pc.build.err && i++ < 90) step('', 'KeyD');
    expect(pc.build.err).toBe('');
    step('place');
    expect(m.built.at(-1)?.kind).toBe(kind);
  }
  expect(m.fobs[0].supplies).toBe(truck.cargoCap - STRUCTS.wall.cost - STRUCTS.turret.cost);
  for (let i = 0; i < 160; i++) step();
  expect(m.built.every(st => st.done)).toBe(true);
  expect(m.wardStatus(m.built[1])).toBe('Guarding');
});

test('restaging clears old practice defenses and restores the truck without simulating a camp loss', () => {
  const { m, truck, travel, step } = practice(0);
  travel();
  step('KeyE'); step('KeyE'); step('KeyB'); step('place'); step('KeyF');
  step('Digit1');
  for (let i = 0; i < 60; i++) step('', 'KeyD');
  step('place'); step('KeyB');
  expect(m.built).toHaveLength(1);
  const explosion = vi.fn();
  m.ev.on('explosion', explosion);
  travel();
  expect(explosion).not.toHaveBeenCalled();
  expect(m.fobs).toHaveLength(0);
  expect(m.built).toHaveLength(0);
  expect([truck.cargo, truck.ammoCargo]).toEqual([truck.cargoCap, BUILD.truckAmmo]);
  step('KeyE'); step('KeyE'); step('KeyB');
  expect(m.campPlan(m.player).err).toBe('');
});

test('a live battle cannot stage the practice truck', () => {
  const { m, truck } = practice(0, false);
  const start = truck.pos.clone();
  truck.cargo = 4;
  stageCampDrill(m);
  expect(truck.pos).toEqual(start);
  expect(truck.cargo).toBe(4);
});

test('the drill recovers a wrecked truck and avoids a blocked clearing', () => {
  const { m, truck, travel, step } = practice(1);
  travel();
  m.damageVehicle(truck, 1e6, null);
  expect(m.dyn.wrecks.has(truck.id)).toBe(true);
  const parked = m.vehicles.find(v => v.type === 'rover')!;
  parked.pos.copy(truck.pos);
  travel();
  expect(m.dyn.wrecks.has(truck.id)).toBe(false);
  expect(parked.pos.distanceTo(truck.pos)).toBeGreaterThan(10);
  step('KeyE');
  expect(m.player.vehicle === truck).toBe(true);
  step('KeyE'); step('KeyB');
  expect(m.campPlan(m.player).err).toBe('');
});
