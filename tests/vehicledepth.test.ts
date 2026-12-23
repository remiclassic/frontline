import { describe, it, expect } from 'vitest';
import { world, match, seed, cleanup } from './harness';
import { COMP, compState } from '../src/sim/Vehicle';
import { HQ } from '../src/world/Layout';

describe('vehicle depth', () => {
  it('hits wear down mobility or equipment, which slow the vehicle and silence its weapon', () => {
    seed(11); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    m.spawn(p, 'hq');
    const tank = m.vehicles.find((v) => v.type === 'tank' && v.home.team === p.team)!;
    const seen: string[] = [];
    m.ev.on('vehicleComp', (e: any) => seen.push(e.part + ':' + e.state));
    // Three.js allocates random UUIDs during map setup. Seed the hit sequence
    // at its boundary so the component rolls are independent of visual detail.
    seed(11);
    for (let i = 0; i < 12; i++) m.damageVehicle(tank, tank.spec.hp * 0.06, null);
    expect(tank.alive).toBe(true);
    expect(tank.mob).toBeLessThan(1); expect(tank.eqp).toBeLessThan(1); expect(seen.length).toBeGreaterThan(0);
    tank.mob = 1; expect(tank.mobF).toBe(1);
    tank.mob = 0.5; expect(compState(tank.mob)).toBe('damaged'); expect(tank.mobF).toBe(0.6);
    tank.mob = 0.1; expect(compState(tank.mob)).toBe('disabled'); expect(tank.mobF).toBe(0.22);
    // the speed limit really applies
    expect(m.enterVehicle(p, tank)).toBe(true);
    tank.mob = 0.02;
    tank.hp = tank.spec.hp; tank.throttle = 1;
    // (at base the motor pool slowly mends components, so drive for only a few seconds)
    for (let i = 0; i < 180; i++) { tank.throttle = 1; (m as any).updateVehicle(tank, 1 / 60); }
    expect(tank.mob).toBeLessThan(0.25);
    expect(Math.abs(tank.speed)).toBeLessThanOrEqual(tank.spec.maxSpeed * 0.22 + 0.01);
    // weapon
    tank.eqp = 1; tank.cooldown = 0; expect(m.fireCannon(tank, p)).toBe(true); const normal = tank.cooldown;
    tank.eqp = 0.5; tank.cooldown = 0; m.fireCannon(tank, p); expect(tank.cooldown).toBeCloseTo(normal * 1.6, 5);
    tank.eqp = 0.1; tank.cooldown = 0; expect(tank.gunOut).toBe(true); expect(m.fireCannon(tank, p)).toBe(false);
    cleanup(w, m);
  });

  it('field repairs stop at three quarters of the hull, then fix components; a specialist or a station finishes the job', () => {
    seed(12); const w = world('valley'), m = match(w, { teamSize: 6 });
    const v = m.vehicles.find((q) => q.type === 'apc')!;
    v.hp = v.spec.hp * 0.3; v.mob = 0.2; v.eqp = 0.4;
    const parts = new Set<string>();
    for (let i = 0; i < 4000; i++) { const r = m.repairVehicle(v, 5, false); if (!r) break; parts.add(r); }
    expect(v.hp).toBe(v.spec.hp * 0.75); expect(v.mob).toBe(1); expect(v.eqp).toBe(1);
    expect([...parts]).toEqual(['hull', 'mobility', 'equipment']);
    expect(m.repairVehicle(v, 5, false)).toBe('');
    expect(m.repairVehicle(v, 5, true)).toBe('hull');
    for (let i = 0; i < 4000 && m.repairVehicle(v, 5, true); i++);
    expect(v.hp).toBe(v.spec.hp);
    cleanup(w, m);
  });

  it('respawn delay and ticket cost follow the battle settings', () => {
    seed(13); let w = world('valley'), m = match(w, { teamSize: 6 });
    let v = m.vehicles.find((q) => q.type === 'tank')!;
    let t0 = m.tickets[v.team];
    m.damageVehicle(v, 1e6, null);
    expect(v.respawnT).toBe(50); expect(m.tickets[v.team]).toBe(t0);
    cleanup(w, m);
    w = world('valley'); m = match(w, { teamSize: 6, vehicleRespawn: 2, vehicleTickets: true });
    v = m.vehicles.find((q) => q.type === 'tank')!; t0 = m.tickets[v.team];
    m.damageVehicle(v, 1e6, null);
    expect(v.respawnT).toBe(100); expect(m.tickets[v.team]).toBe(t0 - v.spec.tickets); expect(v.spec.tickets).toBe(10);
    (m as any).updateVehicle(v, 101);
    expect(v.alive).toBe(true); expect(v.mob).toBe(1); expect(v.eqp).toBe(1);
    cleanup(w, m);
  });

  it('seats have roles and the driver can clear the passengers out', () => {
    seed(14); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    for (const s of m.soldiers) { if (s.ai) s.ai.passive = true; if (s.state !== 'alive') m.spawn(s, 'hq'); }
    const v = m.vehicles.find((q) => q.type === 'apc' && q.home.team === p.team)!;
    expect(v.seatRole(0)).toBe('Driver and gunner'); expect(v.seatRole(1)).toBe('Gunner');
    expect(m.vehicles.find((q) => q.type === 'heli')!.seatRole(0)).toBe('Pilot');
    m.enterVehicle(p, v);
    const mates = m.teams[p.team].filter((s) => !s.isPlayer).slice(0, 2);
    for (const s of mates) expect(m.enterVehicle(s, v)).toBe(true);
    expect(v.passengers).toBe(2);
    expect(v.seatRole(0)).toBe('Driver');
    expect(v.operator).toBe(mates[0]);
    expect(m.dismountPassengers(v)).toBe(2);
    expect(v.operator).toBe(p);
    expect(v.passengers).toBe(0); expect(mates.every((s) => !s.vehicle)).toBe(true); expect(p.vehicle).toBe(v);
    expect(m.enterVehicle(mates[0], v)).toBe(false); // asked to stay out for a moment
    m.time += 16;
    expect(m.enterVehicle(mates[0], v)).toBe(true);
    expect(COMP.disabled).toBeLessThan(COMP.damaged);
    cleanup(w, m);
  });

  it('a badly damaged AI armoured vehicle heads for headquarters or a closer repair station, and stops once mended', () => {
    seed(13); const w = world('valley'), m = match(w, { teamSize: 6 });
    const t = 1 - m.player.team, v = m.vehicles.find((q) => q.type === 'tank' && q.home.team === t)!;
    const ai = (m as any).ai, a: any = { wait: 0, goal: 2, dx: 1e9, dz: 1e9, path: [], pi: 0, repathT: 0, stuckT: 0, sx: 0, sz: 0, backT: 0, backDir: 1, fails: 0, scanT: 0, target: null, aimT: 0, burst: 4, pauseT: 0, holdT: 0 };
    const x = m.objectives[2].def.x, z = m.objectives[2].def.z;
    v.pos.set(x, m.terrain.heightAt(x, z), z); v.team = t;
    expect(ai.repairRun(v, a, 0.1)).toBe(false); // healthy: carries on
    v.hp = v.spec.hp * 0.4;
    expect(ai.repairRun(v, a, 0.1)).toBe(true);
    expect(Math.hypot(a.fix.x - HQ[t].x, a.fix.z - HQ[t].z)).toBeLessThan(40);
    v.hp = v.spec.hp; v.mob = v.eqp = 1;
    expect(ai.repairRun(v, a, 0.1)).toBe(false); expect(a.fix).toBe(null);
    cleanup(w, m);
  });
});
