import { describe, test, expect, afterEach } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import { cleanup, match, run, sane, seed, world } from './harness';
import { applyPreset, DEFAULT_BATTLE, type BattleConfig } from '../src/config';
import { PlayerController } from '../src/player/PlayerController';
import { ROUTE_LIMIT } from '../src/sim/Commander';
import { Match } from '../src/sim/Match';
import { LEGENDS } from '../src/core/Legends';
import { pearlSound } from '../src/sim/Journey';
import { scenarioBattle } from '../src/sim/Scenario';
import { MAPS } from '../src/world/maps';
import type { Input } from '../src/core/Input';
import type { Settings } from '../src/core/Settings';

let active: Match | undefined;
function battle(opts: Partial<BattleConfig> = {}, team = 0, training = false) {
  seed(38);
  const m = active = match(world('valley'), { teamSize: 12, events: false, ...opts }, { team, training });
  for (const q of m.teams[team]) expect(m.spawn(q,'hq')).toBe(true);
  return m;
}
afterEach(() => { if (active) cleanup(world('valley'),active); active = undefined; });

describe('field control', () => {
  test('keeps the exact soldier, supplies, health and companion identity and excludes AI contribution from career totals', () => {
    const m = battle({},1), [captain, medic] = m.squad;
    const pc = new PlayerController(m, {} as Input, {} as Settings, new PerspectiveCamera());
    const tickets = [...m.tickets];
    const companion = medic.companion = {slot:1,bio:'A volunteer',bond:56,history:[2],rescues:3,banners:0,missions:3};
    medic.name = 'Clover'; medic.hp = 54; medic.stamina = 0.3; medic.yaw = 1.7;
    medic.slot.ammo = 8; medic.ai!.trait = 'cautious';
    captain.kills = 2; captain.score = 210;
    medic.score = 525; medic.kills = 4; medic.revives = 2;
    const pos = medic.pos.clone();
    pc.ads = 1; pc.aimOn = true; pc.velY = 5; pc.giveUp = 0.8;
    expect(m.control.take(medic)).toBe('');
    expect(m.player).toBe(medic);
    expect(m.player.pos.equals(pos)).toBe(true);
    expect(m.player.hp).toBe(54); expect(m.player.stamina).toBe(0.3); expect(m.player.slot.ammo).toBe(8);
    expect(captain.ai?.order).toBe('follow');
    expect(m.player.ai).toBeNull();
    expect(pc.yaw).toBe(1.7); expect(pc.ads + pc.velY + pc.giveUp).toBe(0);
    expect(pc.aimOn).toBe(false);
    medic.score += 75; medic.revives++;
    captain.score += 500; captain.kills += 5;
    expect(m.playerSummary()).toMatchObject({ score:285, kills:2, revives:1 });
    expect(m.control.take(captain)).toBe('');
    captain.score += 100;
    expect(m.playerSummary()).toMatchObject({ score:385, kills:2, revives:1 });
    expect(medic.ai?.trait).toBe('cautious'); expect(medic.companion).toBe(companion);
    expect(medic.name).toBe('Clover'); expect(m.tickets).toEqual(tickets);
    expect(m.soldiers.filter(q=>q.isPlayer)).toEqual([captain]);
  });

  test('handover can leave a casualty under treatment without reviving or killing anyone', () => {
    const m = battle({respawn:false}), [p, ally, medic] = m.squad;
    m.damage(p,150,null);
    p.reviver = medic; p.reviveProg = .45;
    m.tasks.reserve(medic,p,'rescue',100,m.time);
    expect(m.control.take(ally)).toBe('');
    expect(p.state).toBe('down'); expect(p.reviver).toBe(medic);
    expect(m.tasks.owner(p)).toBe(medic); expect(p.reviveProg).toBe(.45);
    expect(m.control.take(p)).not.toBe('');
    m.kill(ally);
    expect(m.control.take(medic)).toBe('');
    expect(m.tasks.owner(p)).toBeUndefined(); expect(p.reviver).toBeNull();
    expect(ally.respawnT).toBe(Infinity);
    run(m,1); expect(ally.state).toBe('dead'); expect(sane(m)).toBe('');
    expect(m.playerSummary().deaths).toBe(1);
  });

  test('transferring squads keeps separate routes and gives the old body back to the planner', () => {
    const m = battle(), old = m.player, cmd = m.commanders[0], ally = m.squadMembers(0,1)[0];
    cmd.orderSquad(1,'move',-1,70,75);
    expect(cmd.queueSquad(1,'move',-1,95,100)).toBe('');
    expect(m.control.take(ally)).toBe('');
    expect(m.squad.every(q=>q.squad===1)).toBe(true);
    expect(m.order.type).toBe('hold'); expect(old.ai?.order).toBe('none');
    expect(m.control.take(old)).toBe('');
    expect(ally.ai?.order).toBe('hold'); expect(cmd.queues[1]).toHaveLength(1);
    expect(m.order.type).toBe('follow');
    run(m,3); expect(sane(m)).toBe('');
  });

  test('preserves vehicle seats and returns a live driver to the AI', () => {
    const m = battle(), [old,passenger] = m.squad, driver = m.squadMembers(0,1)[0];
    const v = m.vehicles.find(q => q.team === 0 && q.type === 'rover')!;
    expect(m.ai.crew(driver,v,2)).toBe(true);
    expect(m.enterVehicle(passenger,v)).toBe(true);
    expect(m.control.take(driver)).toBe('');
    expect(v.driver).toBe(driver); expect(v.ai).toBeNull();
    expect(m.control.take(passenger)).toBe('');
    expect(v.driver).toBe(driver); expect(v.ai).not.toBeNull();
    expect(v.seats[passenger.seat]).toBe(passenger);
    expect(m.control.take(old)).toBe('');
    run(m,3); expect(sane(m)).toBe('');
  });

  test.each(['pearl-flight','pearl-harbour'])('%s keeps the pilot and passengers aboard through both handovers', id => {
    seed(23);
    const scenario = LEGENDS.flatMap(op=>op.missions).find(c=>c.scenario.id===id)!.scenario;
    const w = world('pearl',pearlSound(MAPS.coast));
    const m = active = new Match(w.terrain,w.col,w.nav,{ battle:scenarioBattle(scenario), scenario, training:false,
      playerTeam:0, playerClass:'leader' },w.builder.vehicleSpawns,w.builder.dyn);
    const [pilot, passenger] = m.squad, v = m.scenario!.journey!.ride!;
    expect(m.deployPlayer('hq')).toBe(true);
    expect(m.spawn(passenger,'hq')).toBe(true);
    expect(m.enterVehicle(pilot,v)).toBe(true);
    expect(m.enterVehicle(passenger,v)).toBe(true);
    if (v.promenade) { v.alt=17; v.pos.y+=17; }
    m.exitVehicle(pilot,false,true);
    v.noBoardT=m.time+10;
    m.update(.05);
    expect(m.control.onDeck(v)).toBe(true);
    expect(v.walker).toBe(v.promenade ? pilot : null);
    expect(v.seats[1]).toBe(passenger);
    expect(m.control.take(passenger)).toBe('');
    expect(v.walker).toBeNull();
    expect(v.driver).toBe(pilot);
    expect(v.ai).not.toBeNull();
    run(m,1);
    expect(v.driver).toBe(pilot);
    expect(v.seats[1]).toBe(passenger);
    expect(m.control.take(pilot)).toBe('');
    expect(v.ai).toBeNull();
    expect(v.driver).toBe(m.player);
    expect(v.seats[1]).toBe(passenger);
    expect(sane(m)).toBe('');
  });

  test('rejects enemies, invalid soldiers, traversal and optional rule restrictions without mutations', () => {
    const m = battle({switching:'squad'}), p = m.player, [ally] = m.squadMembers(0,1);
    expect(m.control.take(ally)).toMatch(/squad/);
    expect(m.control.take(m.teams[1][0])).not.toBe('');
    expect(m.control.take(p)).not.toBe('');
    m.battle.switching = 'team';
    ally.climbing = true;
    expect(m.control.take(ally)).not.toBe('');
    ally.climbing = false;
    m.battle.switching = applyPreset({...DEFAULT_BATTLE},'simlite').switching;
    expect(m.control.take(ally)).not.toBe('');
    expect(m.player).toBe(p);
    m.battle.switching = 'team'; m.over = true;
    expect(m.control.take(ally)).not.toBe('');
  });
  test('training orders keep working with no commanders and no body switching', () => {
    const m = battle({},0,true);
    m.giveOrder('hold',40,80);
    expect(m.squad[1].ai?.order).toBe('hold');
    expect(m.control.take(m.squad[1])).not.toBe('');
  });
});

describe('tactical clock and routes', () => {
  test('a pause leaves simulation state unchanged, but time always progresses into results', () => {
    const m = battle(), c = m.control, cmd = m.commanders[0];
    c.tactical = true; c.speed = 0;
    const position = m.squad[1].pos.clone();
    for (let i=0;i<30;i++) m.update(c.step(.04));
    expect(m.time).toBe(0); expect(m.squad[1].pos.equals(position)).toBe(true);
    expect(cmd.favour).toBe(60); expect(m.player.state).toBe('alive');
    c.speed = .25; m.update(c.step(.04)); expect(m.time).toBeCloseTo(.01);
    c.speed = .5; m.update(c.step(.04)); expect(m.time).toBeCloseTo(.03);
    c.close(); expect(c.step(.04)).toBe(.04);
    c.tactical = true; c.speed = 0; m.over = true; expect(c.step(.04)).toBe(.04);
  });
  test('starts each leg once on arrival, takes a banner, and clears stale orders on field command', () => {
    const m = battle(), cmd = m.commanders[0], o = m.objectives[2];
    expect(cmd.queueSquad(0,'move',-1,20,20)).toBe('');
    const first = cmd.orders[0]!;
    expect(cmd.queueSquad(0,'attack',o.idx)).toBe('');
    expect(cmd.queueSquad(0,'move',-1,25,25)).toBe('');
    for (const q of m.squad) q.pos.set(first.x,0,first.z);
    m.time = 50; cmd.update(.05);
    expect(first.state).toBe('complete');
    expect(cmd.orders[0]?.kind).toBe('attack'); expect(cmd.orders[0]?.t0).toBe(50);
    expect(cmd.queues[0]).toHaveLength(1);
    o.owner = 0; cmd.update(.05);
    expect(cmd.orders[0]?.kind).toBe('move');
    expect(cmd.queues[0]).toHaveLength(0);
    cmd.queueSquad(0,'move',-1,80,40);
    m.giveOrder('follow');
    expect(cmd.orders[0]).toBeNull(); expect(cmd.queues[0]).toHaveLength(0);
    expect(m.squad[1].ai?.order).toBe('follow');
  });
  test('bounds route length, skips a leg and honours cancellation after history overflow', () => {
    const m = battle(), cmd = m.commanders[0];
    cmd.orderSquad(1,'move',-1,50,50);
    for (let i=0;i<ROUTE_LIMIT;i++) expect(cmd.queueSquad(1,'move',-1,100+i*10,100)).toBe('');
    expect(cmd.queueSquad(1,'move',-1,60,60)).not.toBe('');
    cmd.skipToNext(1);
    expect(cmd.queues[1]).toHaveLength(ROUTE_LIMIT-1);
    for(let i=0;i<46;i++) cmd.orderSquad(2,'move',-1,10+i,30);
    expect(cmd.history).toHaveLength(40);
    m.time += 5; cmd.update(.05);
    expect(cmd.orders[1]?.state).toBe('acknowledged');
    cmd.handBack();
    expect(cmd.queues[1]).toHaveLength(0);
    expect(cmd.orders.every(o=>!o)).toBe(true);
  });
  test('a requested pickup costs favour once, boards a waiting squad and releases the order on manual control', () => {
    const m = battle(), cmd = m.commanders[0], [driver] = m.squadMembers(0,1);
    const v = m.vehicles.find(q => q.team === 0 && q.type === 'rover')!;
    for (const vehicle of m.vehicles) if (vehicle !== v) vehicle.mob = 0;
    m.ai.crew(driver,v,2);
    for (const q of m.squad) q.pos.copy(v.pos).x += 4;
    expect(cmd.requestRide(0,2)).toBe('');
    expect(cmd.requestRide(0,2)).not.toBe('');
    expect(cmd.favour).toBe(40); expect(v.pickup?.squad).toBe(0);
    m.update(.05);
    expect(v.passengers).toBeGreaterThan(0);
    expect(m.player.vehicle).toBeNull(); expect(v.freeSeat()).toBeGreaterThan(0);
    expect(m.enterVehicle(m.player,v)).toBe(true);
    m.update(.05); expect(v.pickup).toBeUndefined();
    expect(m.control.take(driver)).toBe('');
    expect(v.ai).toBeNull(); expect(cmd.unitOrders).toHaveLength(0);
    expect(sane(m)).toBe('');
  });
});
