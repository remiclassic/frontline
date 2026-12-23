import { expect, onTestFinished, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { Settings } from '../src/core/Settings';
import type { Input } from '../src/core/Input';
import { PlayerController } from '../src/player/PlayerController';
import { roomPoint } from '../src/world/Indoor';
import { cleanup, match, seed, world } from './harness';

function training(map: string, hz: number) {
  seed(221);
  const w = world(map), m = match(w, { teamSize: 6, vehicles: false }, { training: true });
  onTestFinished(() => cleanup(w, m));
  const p = m.player, keys = new Set<string>(), hits = new Set<string>();
  const input = {
    active: true, buttons: [], btnPressed: [], mouseDX: 0, mouseDY: 0, moveX: 0, moveY: 0,
    down: (k: string) => keys.has(k), hit: (k: string) => hits.has(k),
  };
  const pc = new PlayerController(m, input as unknown as Input, new Settings(), new PerspectiveCamera());
  m.spawn(p, 'hq');
  const frame = () => { pc.update(1/hz); hits.clear(); m.time += 1/hz; };
  return { m, p, pc, keys, hits, frame };
}

test.each([20,60,120])('reach the Oakheart gallery and stop on the landing at %i Hz', hz => {
  const { m, p, pc, keys, frame } = training('oakheart', hz);
  const r = m.dyn.indoor.rooms.find(q => q.gallery)!;
  const start = roomPoint(r,-2.32,1.72);
  p.pos.set(start.x,r.y,start.z);
  pc.yaw = r.yaw;
  keys.add('KeyW');
  for (let i=0;i<hz*1.5 && p.pos.y < r.y+2.7;i++) frame();
  keys.clear();
  for (let i=0;i<hz/2;i++) frame();
  expect(p.pos.y-r.y).toBeCloseTo(2.88);
  expect(pc.onGround).toBe(true);
});

test.each([20,60,120])('Frostwatch lookout drill goes from the approach up and back to the ground at %i Hz', hz => {
  const { m, p, pc, keys, hits, frame } = training('frostwatch', hz);
  const l = m.dyn.ladders.find(q => q.roof)!;
  const x = l.x + 3*Math.sin(l.yaw), z = l.z + 3*Math.cos(l.yaw);
  p.pos.set(x,m.groundAt(x,z,m.terrain.heightAt(x,z)+1),z);
  pc.yaw = l.yaw;
  pc.pitch = 0.22;
  keys.add('KeyW');
  for (let i=0;i<hz*5.5 && (p.climbing || p.pos.y < l.y1);i++) frame();
  keys.clear();
  for (let i=0;i<4;i++) frame();
  expect(p.pos.y).toBeCloseTo(l.y1);
  expect(p.climbing).toBe(false);
  hits.add('KeyE');
  frame(); frame();
  expect(p.ladder).toBe(l);
  keys.add('KeyS');
  let counted = false;
  for (let i=0;i<hz*5 && p.climbing;i++) {
    frame();
    if (p.climbing && p.pos.y < l.y0+0.5) counted = true;
  }
  keys.clear();
  for (let i=0;i<hz/2;i++) frame();
  expect(counted).toBe(true);
  expect(p.climbing).toBe(false);
  expect(p.ladder).toBeUndefined();
  expect(pc.onGround).toBe(true);
  expect(Math.abs(p.pos.y-l.y0)).toBeLessThan(.5);
});
