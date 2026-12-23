import { afterEach, expect, test } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { drillById } from '../src/core/Training';
import { PlayerController } from '../src/player/PlayerController';
import type { Match } from '../src/sim/Match';
import { leaveRideDrill, stageRideDrill } from '../src/sim/RideDrill';
import { touchDrill } from '../src/ui/Touch';
import { match, seed, world } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

test.each([0, 1])('team %i starts with its squad aboard and can ride, look and exit', team => {
  seed(84);
  const m = active = match(world('valley'), {}, { team, training: true });
  const p = m.player;
  let key = '';
  const controls = {
    active: true, touchMode: !!team, keys: new Set(), buttons: [false, false, false],
    btnPressed: [false, false, false], mouseDX: 0, mouseDY: 0, moveX: 0, moveY: 0,
    wheel: 0, hit: (code: string) => code === key, down: () => false,
  };
  const pc = new PlayerController(m, controls as unknown as Input, new Settings(), new PerspectiveCamera());
  m.deployPlayer('hq');
  const v = stageRideDrill(m)!;
  function step(code = '') {
    key = code;
    pc.update(1 / 30);
    m.update(1 / 30);
  }
  expect(v.driver).toBe(p);
  expect(v.parked).toBe(true);
  expect([v.pos.x, v.pos.z]).toEqual([v.home.x, v.home.z]);
  for (let i = 0; i < 90; i++) step();
  expect(v.passengers).toBe(3);
  expect(m.squad.every(s => v.seats[s.seat] === s)).toBe(true);
  expect(v.seats[3]?.ai).toBeTruthy();
  step('KeyX');
  expect(p.seat).toBe(2);
  step('KeyC');
  expect(pc.cockpit).toBe(true);
  step('KeyE');
  expect(p.vehicle).toBeNull();
  leaveRideDrill(m);
  expect(v.occupied).toBe(false);
  stageRideDrill(m);
  stageRideDrill(m);
  expect(v.passengers).toBe(3);
  leaveRideDrill(m);
  expect(m.squad.every(s => !s.vehicle)).toBe(true);
});

test('the ride drill uses the three main touch controls in order', () => {
  const d = drillById('riders');
  expect(d.group).toBe('Vehicles');
  expect(d.steps.map(s => touchDrill(s.flag, s.text).split(' ')[1])).toEqual(['SEAT', 'CAMERA', 'EXIT']);
});

test('a live match cannot stage or dismiss the practice crew', () => {
  const m = active = match(world('valley'));
  m.deployPlayer('hq');
  const v = m.vehicles.find(q => q.type === 'truck' && q.home.team === m.player.team)!;
  m.enterVehicle(m.player, v);
  expect(stageRideDrill(m)).toBeUndefined();
  leaveRideDrill(m);
  expect(v.driver).toBe(m.player);
});
