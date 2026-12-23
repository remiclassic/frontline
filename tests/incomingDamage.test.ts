import { expect, test, vi } from 'vitest';
import { ActionSession } from '../server/live/ActionSession';
import { IncomingDamage, receivedDamage } from '../src/ui/IncomingDamage';
import { cleanup, match, world } from './harness';

test('Conquest reports grouped hits, clips overkill, and clears damage at respawn', () => {
  const field = world('valley'), m = match(field, { mode: 'conquest', teamSize: 4 });
  try {
    const p = m.player, enemy = m.teams[1][0], session = new ActionSession();
    m.spawn(p, 'hq');
    enemy.pos.copy(p.pos);
    enemy.pos.x += 5;
    const losses: number[] = [];
    m.ev.on('hurt', e => losses.push(e.loss));
    const before = session.view(p, m.time, false);
    // A ward absorbs the first round. Two hits then arrive in the same frame.
    p.wardUntil = m.time + 2;
    p.wardPoints = 20;
    m.damage(p, 20, enemy);
    expect(receivedDamage(before, session.view(p, m.time, false), 100, 100)).toBeUndefined();
    m.damage(p, 19, enemy);
    m.damage(p, 14, enemy);
    const after = session.view(p, m.time, false);
    expect(receivedDamage(before, after, 100, 67)).toEqual({ loss: 33, hits: 2, bearing: -Math.PI / 2 });
    expect(receivedDamage(after, after, 67, 67)).toBeUndefined();
    m.damage(p, 500, enemy, false, true);
    const fatal = session.view(p, m.time, false);
    expect(receivedDamage(before, fatal, 100, 0)).toMatchObject({ loss: 100, hits: 3 });
    expect(losses).toEqual([19, 14, 67]);
    expect(p.state).toBe('dead');
    m.spawn(p, 'hq');
    expect(session.view(p, m.time, false)).toMatchObject({ wounds: 0, hpLost: 0 });
  } finally { cleanup(field, m); }
});

test('passive health changes and old impact bearings are not replayed as new shots', () => {
  const prev = { impactAt: 4, impactX: .5, impactZ: 0, hpLost: 10, wounds: 1 };
  expect(receivedDamage(prev, prev, 90, 87)).toBeUndefined();
  expect(receivedDamage(prev, { ...prev, hpLost: 15, wounds: 2 }, 90, 93))
    .toEqual({ loss: 5, hits: 1, bearing: undefined });
  expect(receivedDamage(undefined, undefined, 45, 23)).toEqual({ loss: 22, hits: 0, bearing: undefined });
  expect(receivedDamage(undefined, undefined, 1, 0)).toMatchObject({ loss: 1 });
});

test('incoming bearing follows the view and rapid hits stay readable through incapacitation', () => {
  const element = () => ({
    classList: { add() {} }, style: {}, hidden: false, textContent: '',
    children: [] as HTMLElement[], appendChild(el: HTMLElement) { this.children.push(el); }
  }) as unknown as HTMLElement;
  vi.stubGlobal('document', { createElement: element });
  try {
    const root = element(), vignette = element(), incoming = new IncomingDamage(root, vignette);
    incoming.hit(22, 2, -Math.PI / 2);
    incoming.update(.05, 0, 78, true);
    const arc = Array.from(root.children).find(el => (el as HTMLElement).style.transform) as HTMLElement;
    expect(arc.style.transform).toBe('rotate(' + Math.PI / 2 + 'rad)');
    incoming.update(.15, -Math.PI / 2, 78, true);
    expect(arc.style.transform).toBe('rotate(0rad)');
    incoming.hit(78);
    expect(incoming.finish('Rifle')).toBe('Rifle · −100 HP · 3 hits');
    incoming.reset();
    expect(arc.style.opacity).toBe('0');
    expect(vignette.style.opacity).toBe('0');
    incoming.hit(12);
    incoming.update(2, 0, 88, true);
    incoming.hit(14);
    expect(incoming.finish('')).toBe('−14 HP');
  } finally { vi.unstubAllGlobals(); }
});
