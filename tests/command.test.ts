import { describe, test, expect } from 'vitest';
import { world, match, run, seed, cleanup } from './harness';
import { gridRef } from '../src/sim/Match';
import { ORDER_LIFE } from '../src/sim/Commander';
import { MAX_SQUAD_SIZE, MAX_SQUADS } from '../src/config';

describe('squad management', () => {
  test('every battle size has named squads with a leader and a summary', () => {
    for (const size of [6, 12, 20, 32, 50]) {
      const w = world('valley'); seed(3);
      const m = match(w, { teamSize: size });
      for (const team of [0, 1]) {
        const list = m.squads[team];
        expect(list.length).toBeGreaterThan(1);
        expect(new Set(list.map((q) => q.name)).size).toBe(list.length);
        let total = 0;
        for (const q of list) {
          const sum = m.squadSummary(team, q.idx);
          expect(q.leader && q.leader.squad === q.idx).toBe(true);
          expect(sum.size).toBeGreaterThan(0);
          total += sum.size;
        }
        expect(total).toBe(size);
      }
      cleanup(w, m);
    }
  });

  test('a custom squad size is honoured', () => {
    const w = world('valley'); seed(3);
    const m = match(w, { teamSize: 20, squadSize: 5 });
    expect(m.squads[1].length).toBe(4);
    for (const q of m.squads[1]) expect(m.squadMembers(1, q.idx).length).toBe(5);
    cleanup(w, m);
  });

  test('create, rename, set a purpose, reassign soldiers and choose a leader', () => {
    const w = world('valley'); seed(3);
    const m = match(w, { teamSize: 12 });
    const t = m.player.team, n = m.squads[t].length;
    const sq = m.createSquad(t, '  Recon <b>One</b>!!  ', 'recon')!;
    expect(sq.idx).toBe(n);
    expect(sq.name).toBe('Recon bOneb'); // markup stripped, trimmed, capped
    expect(sq.kind).toBe('recon');
    expect(m.renameSquad(t, sq.idx, 'Pathfinders')).toBe(true);
    expect(m.renameSquad(t, sq.idx, '   ')).toBe(false);
    expect(m.squadName(t, sq.idx)).toBe('Pathfinders');
    const a = m.squadMembers(t, 1)[0], b = m.squadMembers(t, 2)[0];
    expect(m.moveSoldier(a, sq.idx)).toBe('');
    expect(m.moveSoldier(b, sq.idx)).toBe('');
    expect(m.squadMembers(t, sq.idx)).toEqual([a, b]);
    expect(m.squads[t][sq.idx].leader).toBe(a);
    expect(m.setSquadLeader(t, sq.idx, b)).toBe(true);
    expect(m.setSquadLeader(t, sq.idx, m.squadMembers(t, 1)[0])).toBe(false); // not a member
    expect(m.squads[t][sq.idx].leader).toBe(b);
    // the squad they left chose a new leader if it had to
    for (const q of m.squads[t]) { const mem = m.squadMembers(t, q.idx); if (mem.length) expect(mem).toContain(q.leader); }
    // limits
    for (const s of m.teams[t]) if (s.squad !== 0 && m.squadMembers(t, 0).length < MAX_SQUAD_SIZE) m.moveSoldier(s, 0);
    const out = m.teams[t].find((s) => s.squad !== 0);
    if (out) expect(m.moveSoldier(out, 0)).toMatch(/full/);
    while (m.squads[t].length < MAX_SQUADS) expect(m.createSquad(t)).toBeTruthy();
    expect(m.createSquad(t)).toBeNull();
    expect(m.moveSoldier(a, 99)).toMatch(/No such/);
    cleanup(w, m);
  });

  test('the player can change squad: the new squad follows, the old one goes back to the commander', () => {
    const w = world('valley'); seed(3);
    const m = match(w, { teamSize: 12 });
    const p = m.player, old = m.squad.filter((s) => s !== p);
    expect(old.every((s) => s.ai!.order === 'follow')).toBe(true);
    expect(m.moveSoldier(p, 1)).toBe('');
    expect(m.squad).toContain(p);
    expect(m.squad.length).toBe(5);
    expect(m.squad.filter((s) => s !== p).every((s) => s.ai!.order === 'follow')).toBe(true);
    expect(old.every((s) => s.ai!.order === 'none')).toBe(true);
    run(m, 20);
    cleanup(w, m);
  });

  test('larger squads split into two fireteams that can be ordered separately', () => {
    const w = world('valley'); seed(3);
    const m = match(w, { teamSize: 20, squadSize: 6 });
    const mates = m.squad.filter((s) => s.ai);
    expect(new Set(m.squad.map((s) => s.fireteam)).size).toBe(2);
    m.giveOrder('hold', 10, 20, -1, 1);
    for (const s of mates) expect(s.ai!.order).toBe(s.fireteam === 1 ? 'hold' : 'follow');
    expect(m.order.type).toBe('follow'); // the squad's standing order is unchanged
    m.setFireteam(mates[0], 1);
    m.refreshSquads();
    expect(mates[0].fireteam).toBe(1);
    cleanup(w, m);
  });

  test('captures are credited to the squads that made them', () => {
    const w = world('valley'); seed(5);
    const m = match(w, { teamSize: 12 });
    run(m, 200);
    for (const team of [0, 1]) {
      const caps = m.squads[team].reduce((a, q) => a + q.captures, 0);
      const owned = m.objectives.filter((o) => o.owner === team).length;
      if (owned) expect(caps).toBeGreaterThan(0);
    }
    cleanup(w, m);
  });
});

describe('commander orders', () => {
  test('grid references', () => {
    expect(gridRef(-299, -299)).toBe('A1-7');
    expect(gridRef(299, 299)).toBe('F6-3');
    expect(gridRef(0.1, 0.1)).toBe('D4-7');
    expect(gridRef(-1e6, 1e6)).toBe('A6-1');
  });

  test('an attack order overrides the planner, is acknowledged, and completes when the objective falls', () => {
    const w = world('valley'); seed(7);
    const m = match(w, { teamSize: 12 });
    const cmd = m.commanders[m.player.team];
    run(m, 8);
    const target = m.objectives.find((o) => o.owner !== m.player.team)!;
    const ord = cmd.orderSquad(1, 'attack', target.idx)!;
    expect(ord.state).toBe('sent');
    expect(cmd.history[0]).toBe(ord);
    run(m, 4);
    expect(ord.state).toBe('acknowledged');
    // the planner keeps the squad on it for as long as the order stands
    for (let i = 0; i < 6; i++) { run(m, 6); if (ord.state === 'acknowledged') expect(cmd.plan[1].obj).toBe(target.idx); }
    const goers = m.squadMembers(m.player.team, 1).filter((s) => s.ai && s.state === 'alive' && (s.vehicle?.ai ? s.vehicle.ai.goal === target.idx : s.ai.goal === target.idx)).length;
    if (ord.state === 'acknowledged') expect(goers).toBeGreaterThan(0);
    // force the result rather than wait for the fight
    target.owner = m.player.team;
    run(m, 1);
    expect(ord.state).toBe('complete');
    expect(cmd.orders[1]).toBeNull();
    cleanup(w, m);
  });

  test('a new order replaces the old one; orders expire; handing back clears everything', () => {
    const w = world('valley'); seed(7);
    const m = match(w, { teamSize: 12 });
    const cmd = m.commanders[m.player.team];
    const far = m.objectives.filter((o) => o.owner !== m.player.team);
    const a = cmd.orderSquad(2, 'attack', far[0].idx)!;
    const b = cmd.orderSquad(2, 'move', -1, -150, -100)!;
    expect(a.state).toBe('cancelled');
    expect(b.kind).toBe('move');
    expect(b.text).toMatch(/move to [A-F][1-6]-[1-9]/);
    for (const s of m.squadMembers(m.player.team, 2)) expect(s.ai!.order).toBe('hold');
    const c = cmd.orderSquad(1, 'defend', m.objectives[0].idx)!;
    cmd.auto = false;
    cmd.handBack();
    expect(b.state).toBe('cancelled'); expect(c.state).toBe('cancelled');
    expect(cmd.auto).toBe(true);
    expect(cmd.orders.every((o) => !o)).toBe(true);
    for (const s of m.squadMembers(m.player.team, 2)) expect(s.ai!.order).toBe('none');
    // expiry
    const d = cmd.orderSquad(1, 'attack', far[far.length - 1].idx)!;
    m.time += ORDER_LIFE + 1;
    run(m, 0.2);
    expect(['expired', 'complete']).toContain(d.state);
    expect(cmd.orderSquad(77, 'attack', 0)).toBeNull();
    cleanup(w, m);
  });

  test('without auto-assist, squads with no order keep their last job', () => {
    const w = world('valley'); seed(7);
    const m = match(w, { teamSize: 12 });
    const cmd = m.commanders[m.player.team];
    run(m, 10);
    const before = cmd.plan.map((p) => p?.obj);
    cmd.auto = false;
    run(m, 60);
    expect(cmd.plan.map((p) => p?.obj)).toEqual(before);
    cleanup(w, m);
  });

  test('vehicle crews and supply trucks take orders', () => {
    const w = world('valley'); seed(7);
    const m = match(w, { teamSize: 12 });
    const t = m.player.team, cmd = m.commanders[t];
    run(m, 12);
    const apc = m.vehicles.find((v) => v.home.team === t && v.type !== 'truck' && v.alive && (!v.driver || v.driver.ai))!;
    const obj = m.objectives.find((o) => o.owner !== t)!;
    const r = cmd.orderVehicle(apc, obj.idx);
    expect(typeof r, String(r)).toBe('object');
    // crewed at once if somebody is near, otherwise by the next soldier to deploy at base
    for (let i = 0; i < 40 && !apc.driver; i++) run(m, 2);
    expect(apc.driver).toBeTruthy();
    expect(apc.ai!.goal).toBe(obj.idx);
    const truck = m.vehicles.find((v) => v.home.team === t && v.type === 'truck')!;
    expect(cmd.orderVehicle(truck, obj.idx)).toMatch(/Supply trucks/);
    expect(cmd.orderLogistics('build', 9999, 9999)).toBeTypeOf('string'); // off the map: refused or snapped somewhere invalid
    const hq = m.spawnPoints(t)[0];
    expect(cmd.orderLogistics('build', hq.x + 10, hq.z)).toMatch(/Too close to headquarters/);
    expect(cmd.orderLogistics('supply', 0, 0)).toMatch(/no outpost/);
    const ok = cmd.orderLogistics('build', hq.x * 0.35, hq.z * 0.35);
    if (typeof ok === 'object') { expect(ok.kind).toBe('build'); expect(truck.occupied || cmd.errand).toBeTruthy(); }
    cleanup(w, m);
  });

  test('the player can run the battle from the command post and come back', () => {
    const w = world('valley'); seed(7);
    const m = match(w, { teamSize: 12 });
    const p = m.player;
    m.spawn(p, 'hq');
    const deaths = p.deaths, tickets = m.tickets[p.team];
    p.lastHurtT = m.time;
    expect(m.withdraw(p)).toMatch(/under fire/);
    p.lastHurtT = -99;
    expect(m.withdraw(p)).toBe('');
    expect(m.commanding).toBe(true);
    expect(p.state).toBe('dead'); expect(p.deaths).toBe(deaths); expect(m.tickets[p.team]).toBe(tickets);
    // the player's own squad now answers to the commander like any other
    for (const s of m.squad) if (s.ai) expect(s.ai.order).toBe('none');
    const cmd = m.commanders[p.team];
    const ord = cmd.orderSquad(p.squad, 'attack', m.objectives.find((o) => o.owner !== p.team)!.idx)!;
    run(m, 30);
    expect(m.squad.filter((s) => s.ai && s.state === 'alive').some((s) => (s.vehicle?.ai ? s.vehicle.ai.goal : s.ai!.goal) === ord.obj || s.ai!.target)).toBe(true);
    expect(p.state).toBe('dead'); // nobody respawns the player behind their back
    // back to the field: orders are dropped and the squad follows again
    m.setCommanding(false);
    expect(ord.state).toBe('cancelled');
    m.spawn(p, 'hq');
    for (const s of m.squad) if (s.ai) expect(s.ai.order).toBe('follow');
    cleanup(w, m);
  });

  test('a whole battle can be played from the command post', () => {
    const w = world('valley'); seed(9);
    const m = match(w, { teamSize: 12, minutes: 5 });
    const p = m.player, cmd = m.commanders[p.team];
    m.withdraw(p);
    let given = 0;
    for (let t = 0; t < 400 && !m.over; t += 10) {
      run(m, 10);
      // every so often send each squad at the nearest objective we do not hold
      if (t % 60 === 0) for (const q of m.squads[p.team]) {
        const sum = m.squadSummary(p.team, q.idx);
        const tg = m.objectives.filter((o) => o.owner !== p.team).sort((a, b) => Math.hypot(a.def.x - sum.x, a.def.z - sum.z) - Math.hypot(b.def.x - sum.x, b.def.z - sum.z))[0];
        if (tg && sum.size && cmd.orderSquad(q.idx, 'attack', tg.idx)) given++;
      }
    }
    expect(given).toBeGreaterThan(3);
    expect(cmd.history.some((o) => o.state === 'complete' || o.state === 'acknowledged')).toBe(true);
    expect(m.objectives.some((o) => o.owner === p.team)).toBe(true);
    expect(p.state).toBe('dead');
    cleanup(w, m);
  });
});
