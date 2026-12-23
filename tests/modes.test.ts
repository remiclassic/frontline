import { describe, test, expect } from 'vitest';
import { world, match, run, seed, sane, cleanup } from './harness';
import { front } from '../src/sim/Modes';
import { MECH_MODE_IDS, MODE_IDS, MODES } from '../src/config';
import { MAP_IDS } from '../src/world/maps';

const stand = (m: ReturnType<typeof match>, team: number, o: { def: { x: number; z: number } }, n = 4) => {
  let k = 0;
  for (const s of m.teams[team]) { if (s.isPlayer) continue; if (k++ >= n) break; if (s.state !== 'alive') m.spawn(s, 'hq'); s.pos.x = o.def.x + k; s.pos.z = o.def.z; s.pos.y = m.terrain.heightAt(s.pos.x, s.pos.z); s.hp = 100; if (s.ai) s.ai.passive = false; }
};
/** Park one team on an objective and step only the objective rules, so the AI cannot interfere. */
const hold = (m: ReturnType<typeof match>, team: number, idx: number, seconds: number) => {
  for (let i = 0; i < seconds * 20; i++) { stand(m, team, m.objectives[idx]); (m as unknown as { updateObjectives(dt: number): void }).updateObjectives(0.05); }
};

describe('game modes', () => {
  test('every mode has a name, a description and rules', () => {
    const modes=[...MODE_IDS,...MECH_MODE_IDS];
    expect(modes.length).toBe(20);
    expect(new Set(modes)).toEqual(new Set(Object.keys(MODES)));
    for (const id of modes) { expect(MODES[id].name.length).toBeGreaterThan(3); expect(MODES[id].desc.length).toBeGreaterThan(20); }
  });

  test.each(MODE_IDS)('%s runs for five minutes with AI on both sides and stays sane', (mode) => {
    const w = world(mode==='breakthrough'||mode==='duel'?'titans-reach':'valley'); seed(8);
    const m = match(w, { mode, minutes: 20, tickets: 400 });
    if (mode==='skyfall') expect(m.deployPlayer('hq')).toBe(true);
    for (let t = 0; t < 300 && !m.over; t += 20) { run(m, 20); expect(sane(m)).toBe(''); }
    expect(m.mode.status(m, 0).length).toBeGreaterThan(0);
    if (mode === 'tdm' || mode === 'convoy') expect(m.objectives.length).toBe(0);
    if (mode === 'koth' || mode === 'survival' || mode === 'skyfall') expect(m.objectives.length).toBe(1);
    cleanup(w, m);
  });

  test('advance and secure: only the next objective in the chain can be taken', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'aas' });
    const f0 = front(m, 0), far = m.chain[m.chain.length - 2];
    expect(f0).toBe(m.chain[1]);
    expect(m.objectives[far].owner).toBe(-1);
    hold(m, 0, far, 30);
    expect(m.objectives[far].owner).toBe(-1); // locked: not our next objective
    expect(m.objectives[far].control).toBe(0);
    hold(m, 0, f0, 30);
    expect(m.objectives[f0].owner).toBe(0);
    expect(front(m, 0)).toBe(m.chain[2]);
    cleanup(w, m);
  });

  test('invasion: attackers win by taking every sector in order, defenders cannot retake, defenders have unlimited tickets', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'invasion', tickets: 100 });
    expect(m.objectives.every((o) => o.owner === 1)).toBe(true);
    expect(m.unlimited[1]).toBe(true);
    const first = m.chain[0];
    hold(m, 0, m.chain[2], 30);
    expect(m.objectives[m.chain[2]].owner).toBe(1);
    hold(m, 0, first, 40);
    expect(m.objectives[first].owner).toBe(0);
    for (const s of m.teams[0]) if (!s.isPlayer) { s.pos.x = -280; s.pos.z = 250; }
    hold(m, 1, first, 40);
    expect(m.objectives[first].owner).toBe(0); // no recapture
    for (const i of m.chain) { for (const s of m.teams[1]) { s.pos.x = 280; s.pos.z = 250; } hold(m, 0, i, 40); }
    m.update(0.05);
    expect(m.over).toBe(true);
    expect(m.winner).toBe(0);
    expect(m.endReason).toMatch(/sector/i);
    cleanup(w, m);
  });

  test('invasion: attackers lose when their tickets run out', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'invasion', tickets: 100 });
    m.tickets[0] = 0; m.update(0.05);
    expect(m.over).toBe(true); expect(m.winner).toBe(1);
    cleanup(w, m);
  });

  test('frontlines: starts split, and breaking through to the last objective wins at once', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'frontlines' });
    const n = m.objectives.length, h = Math.floor(n / 2);
    expect(m.objectives.filter((o) => o.owner === 0).length).toBe(h);
    expect(m.objectives.filter((o) => o.owner === 1).length).toBe(h);
    const t0 = m.tickets[1];
    run(m, 5);
    expect(m.tickets[1]).toBe(t0); // holding ground does not drain tickets
    for (const s of m.teams[1]) { s.pos.x = 280; s.pos.z = 250; if (s.ai) s.ai.passive = true; }
    for (let k = 0; k < n; k++) { const f = front(m, 0); if (f < 0) break; hold(m, 0, f, 60); }
    m.update(0.05);
    expect(m.over).toBe(true); expect(m.winner).toBe(0); expect(m.endReason).toBe('Front line broken');
    cleanup(w, m);
  });

  test('convoy: rolls only when escorted and unopposed, cannot be boarded, delivery wins, the clock favours the defenders', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'convoy', minutes: 10 });
    const c = m.convoy!;
    expect(c.total).toBeGreaterThan(250);
    expect(c.truck).toBeTruthy();
    const p = m.player; m.spawn(p, 'hq');
    expect(m.enterVehicle(p, c.truck!)).toBe(false);
    const others = m.soldiers.filter((s) => !s.isPlayer);
    const park = () => { for (const s of others) { if (s.state !== 'alive') continue; s.pos.x = 0; s.pos.z = -290; } };
    const tick = (n: number) => { for (let i = 0; i < n; i++) { park(); p.hp = 100; m.mode.tick(m, 0.05); } };
    p.pos.x = 0; p.pos.z = 290; tick(40);
    expect(c.state).toBe('waiting'); expect(c.dist).toBe(0);
    p.pos.x = c.truck!.pos.x + 3; p.pos.z = c.truck!.pos.z; tick(40);
    expect(c.state).toBe('moving'); expect(c.dist).toBeGreaterThan(5);
    const e = m.teams[1][0]; m.spawn(e, 'hq'); const d0 = c.dist;
    const tick2 = (n: number) => { for (let i = 0; i < n; i++) { park(); e.pos.x = c.truck!.pos.x + 4; e.pos.z = c.truck!.pos.z + 2; e.state = 'alive'; e.hp = 100; p.pos.x = c.truck!.pos.x + 3; p.pos.z = c.truck!.pos.z; m.mode.tick(m, 0.05); } };
    tick2(20);
    expect(c.state).toBe('blocked'); expect(c.dist).toBeCloseTo(d0, 1);
    expect(m.mode.verdict(m)).toBeNull();
    c.dist = c.total;
    expect(m.mode.verdict(m)).toEqual({ winner: 0, reason: 'Convoy delivered' });
    c.dist = 10; m.time = m.duration + 1;
    expect(m.mode.verdict(m)!.winner).toBe(1);
    cleanup(w, m);
  });

  test('convoy: a destroyed truck costs the escort tickets and ground, then comes back', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'convoy' });
    const c = m.convoy!; c.dist = 100;
    const t0 = m.tickets[0];
    m.damageVehicle(c.truck!, 1e6, null);
    m.mode.tick(m, 0.05);
    expect(c.state).toBe('destroyed'); expect(c.dist).toBe(55); expect(m.tickets[0]).toBe(t0 - 25);
    run(m, 20);
    expect(c.truck!.alive).toBe(true);
    expect(c.truck!.convoy).toBe(true);
    cleanup(w, m);
  });

  test('survival releases the last grounded driver without changing tickets or awarding a kill',()=>{
    const w=world('valley',undefined,true);seed(124);
    const m=match(w,{mode:'survival',teamSize:6,vehicles:true});
    const s=m.teams[1][0],v=m.vehicles.find(q=>q.team===1&&q.type==='apc')!;
    const before=m.tickets[0];m.spawn(s,'hq');
    expect(m.ai.crew(s,v,0)).toBe(true);
    v.ai!.wait=0;run(m,0.5);
    expect(s.state).toBe('alive');expect(v.occupied).toBe(false);
    expect(m.tickets[0]).toBe(before);expect(m.survival!.left).toBe(1);
    expect(m.survival!.footlessSince).toBeUndefined();
    cleanup(w,m);
  });

  test('survival: waves grow, enemies do not respawn inside a wave, clearing every wave wins, losing the position loses', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'survival', minutes: 8, tickets: 50 }, { team: 0 });
    const sv = m.survival!;
    expect(sv.waves).toBe(4);
    expect(m.objectives[0].owner).toBe(0);
    run(m, 13);
    expect(sv.wave).toBe(1);
    run(m, 6);
    const alive1 = m.teams[1].filter((s) => s.state !== 'dead');
    expect(alive1.length).toBe(5);
    const sizes: number[] = [];
    for (let k = 0; k < 6 && !m.over; k++) {
      sizes.push(m.teams[1].filter((s) => s.state !== 'dead').length + sv.pending.size);
      for (let i = 0; i < 60 && sv.pending.size; i++) run(m, 0.5); // let the whole wave deploy
      for (const s of m.teams[1]) if (s.state !== 'dead') m.kill(s);
      run(m, 2);
      expect(m.teams[1].every((s) => s.state === 'dead')).toBe(true); // nobody trickles back mid-wave
      run(m, 20);
    }
    expect(sizes[1]).toBeGreaterThan(sizes[0]);
    expect(m.over).toBe(true); expect(m.winner).toBe(0); expect(m.endReason).toBe('Every wave repelled');
    cleanup(w, m);
    const m2 = match(w, { mode: 'survival' }, { team: 0 });
    m2.objectives[0].owner = 1; m2.objectives[0].control = 1; m2.update(0.05);
    expect(m2.over).toBe(true); expect(m2.winner).toBe(1); expect(m2.endReason).toBe('Position overrun');
    cleanup(w, m2);
  });

  test('sandbox never ends and costs no tickets', () => {
    const w = world('valley'); seed(1);
    const m = match(w, { mode: 'sandbox', minutes: 1, tickets: 5 });
    run(m, 150);
    expect(m.over).toBe(false);
    expect(m.tickets[0]).toBe(5); expect(m.tickets[1]).toBe(5);
    cleanup(w, m);
  });

  test.each(MAP_IDS)('chain modes and convoy can be set up on %s', (id) => {
    const w = world(id); seed(1);
    for (const mode of ['aas', 'frontlines', 'invasion', 'convoy'] as const) {
      const m = match(w, { mode });
      if (mode === 'convoy') { expect(m.convoy!.path.length).toBeGreaterThanOrEqual(4); expect(m.convoy!.total).toBeGreaterThan(200); }
      else { expect(m.chain.length).toBe(m.objectives.length); expect(front(m, 0)).toBeGreaterThanOrEqual(0); if (mode !== 'invasion') expect(front(m, 1)).toBeGreaterThanOrEqual(0); }
      cleanup(w, m);
    }
  });
});
