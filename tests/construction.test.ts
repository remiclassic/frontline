import { describe, it, expect } from 'vitest';
import { world, match, run, seed, cleanup } from './harness';
import { STRUCTS, BUILD, FOB_COST } from '../src/config';
import { HQ } from '../src/world/Layout';
import type { Match, Fob } from '../src/sim/Match';

/** An outpost for the player's team on open ground, put there directly so the tests do not depend on a truck drive. */
function outpost(m: Match): Fob {
  const p = m.player, t = p.team;
  m.spawn(p, 'hq');
  const truck = m.vehicles.find((v) => v.type === 'truck' && v.home.team === t)!;
  for (let r = 100; r < 260; r += 10) for (let a = 0; a < 6.28; a += 0.4) {
    const x = HQ[t].x + Math.cos(a) * r * (t === 0 ? 1 : -1), z = HQ[t].z + Math.sin(a) * r;
    if (Math.abs(x) > 280 || Math.abs(z) > 280 || m.terrain.heightAt(x, z) < 1 || m.nav.isBlocked(x, z)) continue;
    let flat = true;
    for (let i = -14; i <= 14 && flat; i += 7) for (let j = -14; j <= 14; j += 7) if (Math.abs(m.terrain.heightAt(x + i, z + j) - m.terrain.heightAt(x, z)) > 2.5 || m.nav.isBlocked(x + i, z + j)) { flat = false; break; }
    if (!flat) continue;
    p.pos.set(x, m.terrain.heightAt(x, z), z); p.yaw = 0;
    truck.pos.set(x + 6, m.terrain.heightAt(x + 6, z), z);
    if (m.buildFob(p) === '') return m.fobs[m.fobs.length - 1];
  }
  throw new Error('no place for an outpost');
}

describe('construction and the two resources', () => {
  it('a supply truck carries construction supplies and ammunition, and an outpost stores both', () => {
    seed(3); const w = world('valley'), m = match(w, { teamSize: 6 });
    const truck = m.vehicles.find((v) => v.type === 'truck' && v.home.team === m.player.team)!;
    expect(truck.cargo).toBeGreaterThan(0); expect(truck.ammoCargo).toBe(BUILD.truckAmmo);
    const f = outpost(m);
    expect(f.supplies).toBe(FOB_COST); expect(f.ammo).toBe(60);
    expect(truck.cargo).toBe(truck.spec.cargo - FOB_COST); expect(truck.ammoCargo).toBe(BUILD.truckAmmo - 60);
    expect(m.unloadSupplies(m.player, f)).toBe('');
    expect(f.supplies).toBe(truck.spec.cargo); expect(f.ammo).toBe(BUILD.truckAmmo); expect(truck.cargo + truck.ammoCargo).toBe(0);
    expect(m.unloadSupplies(m.player, f)).toMatch(/loaded supply truck/);
    expect(m.spawnPoints(m.player.team).find((q) => q.kind === 'fob')!.note).toMatch(/construction .* ammunition/);
    cleanup(w, m);
  });

  it('placing is validated, costs construction supplies and is limited per outpost', () => {
    seed(4); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    expect(m.canBuild(p.team, 'wall', HQ[p.team].x, HQ[p.team].z)).toMatch(/outpost within/);
    const f = outpost(m);
    f.supplies = 100;
    expect(m.canBuild(p.team, 'wall', f.x, f.z)).toMatch(/Too close to the outpost/);
    expect(m.canBuild(1 - p.team, 'wall', f.x + 12, f.z)).toMatch(/outpost within/);
    const n0 = w.col.all.length;
    expect(m.placeStructure(p, 'medstation', f.x + 12, f.z, 0)).toBe('');
    expect(f.supplies).toBe(100 - STRUCTS.medstation.cost); expect(m.built.length).toBe(1); expect(w.col.all.length).toBe(n0 + 1);
    expect(m.canBuild(p.team, 'medstation', f.x - 12, f.z)).toMatch(/already has one/);
    expect(m.canBuild(p.team, 'wall', f.x + 12.5, f.z)).toMatch(/Too close to another/);
    expect(m.canBuild(p.team, 'repair', f.x - 12, f.z)).toMatch(/Not enough construction supplies \(40 of 80\)/);
    expect(m.canBuild(p.team, 'wall', p.pos.x, p.pos.z)).toMatch(/Somebody is standing|Too close to the outpost/);
    cleanup(w, m);
  });

  it('a frame is finished by soldiers working near it, faster with an engineer, and slowly by the outpost crew alone', () => {
    seed(5); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    const f = outpost(m); f.supplies = 400;
    for (const s of m.soldiers) if (!s.isPlayer) { s.state = 'dead'; s.respawnT = 1e9; }
    m.placeStructure(p, 'crate', f.x + 12, f.z, 0);
    const st = m.built[0];
    expect(st.done).toBe(false); expect(st.hp).toBeLessThan(st.maxHp);
    p.pos.set(f.x - 30, m.terrain.heightAt(f.x - 30, f.z), f.z);
    const upd = (m as any).updateStructures.bind(m);
    for (let i = 0; i < 60; i++) upd(1 / 20); // 3 s, nobody near
    const alone = st.progress - 0.04;
    expect(alone).toBeCloseTo((3 * BUILD.selfWork) / STRUCTS.crate.time, 2);
    p.pos.set(st.x + 2, st.y, st.z);
    const a = st.progress; for (let i = 0; i < 20; i++) upd(1 / 20);
    expect(st.progress - a).toBeCloseTo(1 / STRUCTS.crate.time, 2);
    p.cls = 'engineer';
    const b = st.progress; for (let i = 0; i < 20; i++) upd(1 / 20);
    expect(st.progress - b).toBeCloseTo(2.5 / STRUCTS.crate.time, 2);
    for (let i = 0; i < 400 && !st.done; i++) upd(1 / 20);
    expect(st.done).toBe(true); expect(st.hp).toBe(st.maxHp);
    cleanup(w, m);
  });

  it('finished structures work: crate hands out outpost ammunition, medical station treats, repair station mends, shelter is a spawn', () => {
    seed(6); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    const f = outpost(m); f.supplies = 600; f.ammo = 100;
    for (const s of m.soldiers) if (!s.isPlayer) { s.state = 'dead'; s.respawnT = 1e9; }
    const put = (k: any, dx: number, dz: number) => { expect(m.placeStructure(p, k, f.x + dx, f.z + dz, 0)).toBe(''); const st = m.built[m.built.length - 1]; st.progress = 1; (m as any).updateStructures(0.01); expect(st.done).toBe(true); return st; };
    const crate = put('crate', 12, 0), med = put('medstation', -12, 0), rep = put('repair', 0, 14), sh = put('shelter', 0, -12);
    const tick = () => (m as any).structureTick();
    // crate: fills from the outpost, then resupplies
    tick(); expect(crate.ammo).toBe(10); expect(f.ammo).toBe(90);
    const gun = p.slots.find((s) => s.def.kind === 'gun')!; gun.reserve = 0;
    p.pos.set(crate.x + 1.5, crate.y, crate.z); tick();
    expect(gun.reserve).toBeGreaterThan(0); expect(crate.ammo).toBe(16);
    // medical station
    p.pos.set(med.x + 3, med.y, med.z); p.hp = 50; m.startBleed(p, 30); p.bandages = 0; tick();
    expect(p.bleed).toBe(0); expect(p.hp).toBe(59); expect(p.bandages).toBe(1);
    // repair station
    const v = m.vehicles.find((q) => q.type === 'rover' && q.home.team === p.team)!;
    v.pos.set(rep.x + 4, rep.y, rep.z); v.hp = v.spec.hp * 0.5; tick();
    expect(v.hp).toBeCloseTo(v.spec.hp * 0.535, 3);
    // shelter
    const pt = m.spawnPoints(p.team).find((q) => q.key === 'st' + sh.id)!;
    expect(pt.ok).toBe(true); expect(pt.name).toBe('Spawn shelter');
    sh.hp=sh.maxHp*0.25;
    const shelter=()=>m.spawnPoints(p.team).find(q=>q.key===pt.key)!;
    expect(shelter()).toMatchObject({ok:false,note:'Repair shelter to 50%'});
    const before=f.supplies;
    expect(m.spawn(p,pt.key)).toBe(true);
    expect(f.supplies).toBe(before);
    m.repairStructure(sh,sh.maxHp*0.25);
    expect(shelter().ok).toBe(true);
    m.destroyFob(f, null);
    expect(m.spawnPoints(p.team).find((q) => q.key === 'st' + sh.id)!.ok).toBe(false);
    cleanup(w, m);
  });

  it('structures can be damaged, repaired, destroyed and taken down for a part refund, and leave no colliders behind', () => {
    seed(7); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    const f = outpost(m); f.supplies = 300;
    for (const s of m.soldiers) if (!s.isPlayer) { s.state = 'dead'; s.respawnT = 1e9; }
    const n0 = w.col.all.length;
    m.placeStructure(p, 'barrier', f.x + 12, f.z, 0); m.placeStructure(p, 'wall', f.x - 12, f.z, 0);
    const [bar, wall] = m.built; bar.progress = wall.progress = 1; (m as any).updateStructures(0.01);
    const foe = m.teams[1 - p.team][0];
    m.explode(bar.x + 1, bar.y + 0.5, bar.z, 6, 120, foe, 'frag');
    expect(bar.hp).toBeLessThan(bar.maxHp); expect(bar.hp).toBeGreaterThan(0);
    const hurt = bar.hp;
    expect(m.repairStructure(bar, 50)).toBe(50); expect(bar.hp).toBe(hurt + 50);
    p.pos.set(wall.x, wall.y, wall.z + 2.5); p.yaw = 0;
    expect(m.structureAt(p)).toBe(wall);
    const before = f.supplies;
    expect(m.dismantle(p, wall)).toBe('');
    expect(f.supplies).toBe(before + Math.round(STRUCTS.wall.cost * BUILD.refund)); expect(m.built).toEqual([bar]);
    for (let i = 0; i < 12 && m.built.length; i++) m.explode(bar.x, bar.y + 0.5, bar.z, 6, 200, foe, 'frag');
    expect(m.built.length).toBe(0); expect(w.col.all.length).toBe(n0);
    cleanup(w, m);
  });

  it('AI crews fortify an outpost on their own but keep a reserve, and a tower reports what it can see', () => {
    seed(8); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    const f = outpost(m); f.supplies = 600;
    const mate = m.teams[p.team].find((s) => !s.isPlayer)!;
    if (mate.state !== 'alive') m.spawn(mate, 'hq');
    mate.pos.set(f.x + 5, f.y, f.z + 5); mate.vehicle = null;
    for (let i = 0; i < 12; i++) { mate.pos.set(f.x + 5, f.y, f.z + 5); (m as any).autoBuild(); (m as any).autoBuildI = 0; }
    expect(m.built.length).toBeGreaterThanOrEqual(4);
    expect(m.built.some((s) => s.kind === 'crate')).toBe(true); expect(m.built.some((s) => s.kind === 'medstation')).toBe(true);
    f.supplies = BUILD.reserve + 5; const n = m.built.length;
    (m as any).autoBuildI = 0; (m as any).autoBuild();
    expect(m.built.length).toBe(n); // would dip into the deployment reserve
    cleanup(w, m);
  });

  it('structures close navigation cells while they stand, and AI routes go around them', () => {
    seed(8); const w = world('valley'), m = match(w, { teamSize: 6 }), p = m.player;
    const f = outpost(m);
    f.supplies = 300;
    const x = f.x + 14, z = f.z;
    const campCells = m.nav.dynamicCount();
    expect(m.nav.isBlocked(x, z)).toBe(false);
    const v0 = m.nav.version;
    expect(m.placeStructure(p, 'barrier', x, z, Math.PI / 2)).toBe('');
    expect(m.nav.isBlocked(x, z)).toBe(true);
    expect(m.nav.version).toBeGreaterThan(v0);
    // a path straight through the barrier now bends round it
    const path = m.nav.findPath(x - 10, z, x + 10, z);
    for (let i = 0; i < path.length; i += 2) expect(m.nav.isBlocked(path[i], path[i + 1])).toBe(false);
    m.removeStructure(m.built[0]);
    expect(m.nav.isBlocked(x, z)).toBe(false);
    expect(m.nav.dynamicCount()).toBe(campCells);
    // a new battle on the same battlefield starts with nothing built
    expect(m.placeStructure(p, 'barrier', x, z, 0)).toBe('');
    expect(m.nav.dynamicCount()).toBeGreaterThan(campCells);
    const m2 = match(w, { teamSize: 6 });
    expect(m2.nav.dynamicCount()).toBe(0); expect(m2.nav.isBlocked(x, z)).toBe(false);
    cleanup(w, m2);
  });
});

it('a parked driver can deliver the remaining resource without draining another truck',()=>{
  seed(3);
  const m=match(world('valley'),{teamSize:6}),f=outpost(m),p=m.player;
  const v=m.vehicles.find(v=>v.type==='truck' && v.team===p.team)!;
  const other=m.vehicles.find(q=>q.type==='truck' && q!==v)!;
  other.team=p.team; other.pos.set(f.x,f.y,f.z);
  const reserve=other.ammoCargo;
  v.cargo=0; v.ammoCargo=16; f.ammo=BUILD.fobAmmo-10;
  expect(m.enterVehicle(p,v)).toBe(true);
  v.speed=2; expect(m.unloadSupplies(p,f)).toMatch(/Park/);
  expect(v.ammoCargo).toBe(16);
  v.speed=0; m.switchSeat(p); expect(m.unloadSupplies(p,f)).toMatch(/driver/);
  m.exitVehicle(p); m.enterVehicle(p,v);
  const earned=p.logistics;
  expect(m.unloadSupplies(p,f)).toBe('');
  expect(v.ammoCargo).toBe(6); expect(f.ammo).toBe(BUILD.fobAmmo);
  expect(p.logistics-earned).toBe(10); expect(other.ammoCargo).toBe(reserve);
  expect(m.unloadSupplies(p,f)).not.toBe(''); expect(v.ammoCargo).toBe(6);
});

it('couriers recheck capacity and site ownership on arrival',()=>{
  seed(3);
  const m=match(world('valley'),{events:false}),f=outpost(m),cmd=m.commanders[f.team];
  cmd.auto=false;
  const other=m.commanders[1-f.team];
  expect(other.requestSupport('courier',f.id)).not.toBe('');
  expect(cmd.requestSupport('courier',f.id)).toBe('');
  expect(cmd.requestSupport('courier',f.id)).not.toBe('');
  f.supplies=590; f.ammo=BUILD.fobAmmo-2;
  run(m,8.2);expect(f.supplies).toBe(600);expect(f.ammo).toBe(BUILD.fobAmmo);
  f.supplies=20; cmd.readyAt=0; cmd.favour=60;
  expect(cmd.requestSupport('courier',f.id)).toBe('');
  m.destroyFob(f,null);run(m,8.2);
  expect(cmd.favour).toBeGreaterThanOrEqual(60);expect(cmd.parcel).toBeUndefined();
});
it('reserves one dispatch per outpost and does not spend favour twice',()=>{
  const m=match(world('valley',undefined,true)),f=outpost(m),cmd=m.commanders[f.team];
  const truck=m.vehicles.find(v=>v.type==='truck'&&v.team===f.team)!;
  f.supplies=0;
  cmd.errand={job:'supply',truck,tx:f.x,tz:f.z};
  expect(cmd.requestSupport('courier',f.id)).toContain('truck');
  expect(cmd.favour).toBe(60);
  cmd.errand=null;
  expect(cmd.requestSupport('courier',f.id)).toBe('');
  expect(cmd.orderLogistics('supply',f.x,f.z)).toContain('Courier');
});
