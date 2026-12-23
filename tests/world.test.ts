import { describe, test, expect } from 'vitest';
import { world, match, run, seed, cleanup } from './harness';

describe('changing battlefield', () => {
  test('doors open and close, block movement when shut, and refuse to shut on a soldier', () => {
    const w = world('valley'); seed(2);
    const m = match(w, {}, { training: true });
    const d = m.dyn.doors.find((q) => !q.open)!;
    expect(d).toBeTruthy();
    const n = w.col.all.length;
    expect(m.toggleDoor(d, null)).toBe(true);
    expect(d.open).toBe(true);
    expect(w.col.all.length).toBe(n - 1);
    const p = m.player; m.spawn(p, 'hq');
    p.pos.set(d.x, d.y, d.z);
    expect(m.toggleDoor(d, null)).toBe(false);
    p.pos.x += 30;
    expect(m.toggleDoor(d, null)).toBe(true);
    expect(w.col.all.length).toBe(n);
    cleanup(w, m);
  });

  test('a wide angled door stays open at either jamb and closes once the doorway is clear', () => {
    const w = world('iron'); seed(2);
    const m = match(w, {}, { training: true });
    const d = m.dyn.doors.find(q => q.w === 2.2 && Math.abs(Math.sin(2 * q.yaw)) > 0.5)!;
    const p = m.player; m.spawn(p, 'hq');
    const c = Math.cos(d.yaw), s = Math.sin(d.yaw);
    m.dyn.setDoor(m.col, d, true);
    for (const sign of [-1, 1]) {
      const u = sign * (d.w / 2 - 0.42), v = sign * 0.44;
      p.pos.set(d.x + c * u + s * v, d.y, d.z - s * u + c * v);
      const before = p.pos.clone();
      expect(m.toggleDoor(d, null)).toBe(false);
      expect(d.col).toBeNull();
      expect(p.pos).toEqual(before);
    }
    p.pos.set(d.x + s * 0.5, d.y, d.z + c * 0.5);
    expect(m.toggleDoor(d, null)).toBe(true);
    m.dyn.setDoor(m.col, d, true);
    p.pos.set(d.x, d.y + d.h + 0.1, d.z);
    expect(m.toggleDoor(d, null)).toBe(true);
    cleanup(w, m);
  });

  test('a bullet breaks glass and keeps going; an explosion breaks glass and fences; routes update; the next match starts repaired', () => {
    const w = world('valley'); seed(3);
    const m = match(w, {}, { training: true });
    const pane = m.dyn.panes[0];
    expect(pane).toBeTruthy();
    const nx = Math.sin(pane.yaw), nz = Math.cos(pane.yaw); // pane normal
    const p = m.player; m.spawn(p, 'hq');
    let broke = 0; m.ev.on('paneBreak', () => broke++);
    m.fireGun(p, pane.x + nx * 3, pane.y + 0.5, pane.z + nz * 3, -nx, 0, -nz);
    expect(pane.broken).toBe(true);
    expect(broke).toBe(1);
    const f = m.dyn.breakables.find((b) => b.kind === 'fence')!;
    expect(f).toBeTruthy();
    const n = w.col.all.length;
    m.explode(f.x, f.y + 0.5, f.z, 6, 100, null, 'test');
    expect(f.alive).toBe(false);
    expect(w.col.all.length).toBeLessThan(n);
    expect(m.dyn.navDirty).toBe(true);
    run(m, 1);
    expect(m.dyn.navDirty).toBe(false);
    cleanup(w, m);
    const m2 = match(w, {}, { training: true });
    expect(f.alive).toBe(true);
    expect(pane.broken).toBe(false);
    expect(m2.dyn.breakables.every((b) => b.alive && b.col)).toBe(true);
    cleanup(w, m2);
  });

  test('a vehicle drives through a fence', () => {
    const w = world('valley'); seed(4);
    const m = match(w);
    const f = m.dyn.breakables.find((b) => b.kind === 'fence')!;
    const v = m.vehicles.find((q) => q.type === 'rover')!;
    v.pos.x = f.x + Math.sin(f.yaw) * 5; v.pos.z = f.z + Math.cos(f.yaw) * 5; v.pos.y = w.terrain.heightAt(v.pos.x, v.pos.z);
    v.yaw = f.yaw; v.speed = 9;
    for (let i = 0; i < 30 && f.alive; i++) { v.speed = 9; m.update(0.05); }
    expect(f.alive).toBe(false);
    cleanup(w, m);
  });

  test('prone soldiers are a much smaller target', () => {
    const w = world('valley'); seed(5);
    const m = match(w, {}, { training: true });
    const e = m.teams[1][0];
    m.spawn(e, 'hq');
    e.pos.x = 0; e.pos.z = 0; e.pos.y = w.terrain.heightAt(0, 0) + 30; // in the open air, nothing else to hit
    const y = e.pos.y;
    const chest = () => m.trace(0, -20, y + 1.2, 0, 1, 0, 0, 100, null).soldier === e;
    expect(chest()).toBe(true);
    e.prone = true;
    expect(chest()).toBe(false);
    expect(m.trace(0, -20, y + 0.24, 0, 1, 0, 0, 100, null).soldier).toBe(e);
    e.prone = false;
    cleanup(w, m);
  });

  test('every tower has a ladder that reaches its platform', () => {
    const w = world('valley');
    expect(w.builder.dyn.ladders.length).toBeGreaterThan(0);
    for (const L of w.builder.dyn.ladders) {
      const fx = -Math.sin(L.yaw), fz = -Math.cos(L.yaw);
      const top = w.col.groundTop(L.x + fx * 1.15, L.z + fz * 1.15, L.y1 + 0.3);
      expect(Math.abs(top - L.y1)).toBeLessThan(0.7); // two towers overlap at the radio site
    }
  });
});
