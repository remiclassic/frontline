import { afterEach, expect, test, vi } from 'vitest';
import { PerspectiveCamera, Raycaster, Vector3 } from 'three/webgpu';
import { VehicleView } from '../src/render/Views';
import { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { seatAction, touchDrill } from '../src/ui/Touch';
import { fieldKeys } from '../src/ui/CampPanel';
import type { Match } from '../src/sim/Match';
import type { Game } from '../src/Game';
import { match, seed, world } from './harness';

let active: Match | undefined;
afterEach(() => {
  active?.disposeBattleObjects();
  active = undefined;
  vi.unstubAllGlobals();
});

function crew(plane = false) {
  seed(84);
  const m = active = match(world('valley'), { teamSize: 6, transport: plane ? 'plane' : 'standard', events: false });
  const p = m.player, camera = new PerspectiveCamera(78, 16 / 9), settings = new Settings();
  settings.data.reducedMotion = true;
  const v = m.vehicles.find(q => q.team === p.team && (plane ? q.variant === 'plane' : q.type === 'heli'))!;
  const input = {
    active: true, touchMode: true, keys: new Set<string>(), buttons: [false, false, false],
    btnPressed: [false, false, false], mouseDX: 0, mouseDY: 0, moveX: 0, moveY: 0,
    hit: (key: string) => input.keys.has(key), down: (key: string) => input.keys.has(key),
  };
  const pc = new PlayerController(m, input as unknown as Input, settings, camera);
  const tick = (key = '') => {
    if (key) input.keys.add(key);
    pc.update(1 / 60);
    camera.updateMatrixWorld();
    input.keys.clear();
    input.btnPressed.fill(false);
    input.mouseDX = input.mouseDY = 0;
  };
  m.spawn(p, 'hq');
  v.pos.set(0, 80, 0);
  v.alt = 75;
  v.yaw = 0;
  for (const gun of v.mounts) gun.yaw = gun.center;
  m.enterVehicle(p, v);
  return { m, p, v, pc, input, camera, tick };
}

test.each([false, true])('pilot reticle tracks both missile pods and the pilot retains steering (plane %s)', plane => {
  const { m, v, pc, input, camera, tick } = crew(plane);
  const wall = m.col.addBox(0, -55, 16, .1, 0, 65, 95);
  try {
    const pilot = v.mountAt(0)!;
    for (const mode of ['', 'KeyC']) {
      tick(mode);
      const point = pc.projectFocus(new Vector3()).unproject(camera);
      expect(point.z).toBeCloseTo(-54.9);
      input.btnPressed[0] = true;
      tick('KeyW');
      expect(v.throttle).toBe(1);
      expect(pc.prompt).toContain('Launch missile');
      const shot = m.missiles.at(-1)!;
      expect(point.sub(shot.pos).normalize().distanceTo(shot.dir)).toBeLessThan(1e-6);
      pilot.cooldown = 0;
    }
    expect(m.missiles[0].pos.x * m.missiles[1].pos.x).toBeLessThan(0);
    tick('KeyX');
    expect(seatAction(v, 0)).toBe(plane ? 'REAR GUN' : 'LEFT GUN');
    expect(pc.yaw).toBeCloseTo(plane ? Math.PI : Math.PI / 2);
  } finally { m.col.remove(wall); }
});

test('both door positions keep their aim in cockpit and chase views, follow the hull and never steer', () => {
  const { m, v, p, pc, input, camera, tick } = crew();
  const impact = new Vector3();
  m.ev.on('shot', e => impact.set(e.ex, e.ey, e.ez));
  for (const [index, sign] of [[2, -1], [3, 1]]) {
    const wall = m.col.addBox(sign * 22, 0, .1, 8, 0, 65, 95);
    try {
      tick('KeyX');
      expect(p.seat).toBe(index);
      expect(seatAction(v, index)).toBe(index === 2 ? 'RIGHT GUN' : 'PILOT');
      const mount = v.mountAt(index)!;
      expect(pc.yaw).toBeCloseTo(-sign * Math.PI / 2);
      input.moveX = input.moveY = 1;
      v.throttle = .35;
      for (const mode of ['', 'KeyC']) {
        tick(mode);
        const point = pc.projectFocus(new Vector3()).unproject(camera);
        expect(point.x).toBeCloseTo(sign * 21.9);
        input.btnPressed[0] = true;
        tick();
        expect(impact.distanceTo(point)).toBeLessThan(1e-5);
        expect(v.throttle).toBe(.35);
        expect(v.steerIn).toBe(0);
        mount.cooldown = 0;
      }
      expect(mount.ammo).toBe(mount.capacity - 2);
      input.mouseDX = 1100;
      input.mouseDY = 960;
      tick();
      expect(mount.yaw).toBeCloseTo(mount.center - mount.arc);
      expect(mount.pitch).toBe(mount.minPitch);
      v.yaw = .3;
      tick();
      expect(pc.yaw).toBeCloseTo(mount.center - mount.arc + .3);
      v.yaw = 0;
    } finally { m.col.remove(wall); }
  }
  tick('KeyX');
  expect(v.driver).toBe(p);
  expect(touchDrill('leftBurst', '')).toContain(seatAction(v, 0));
});

test.each([false, true])('aircraft sights can see past the fuselage (plane %s)', plane => {
  const { v, pc, p, camera, tick } = crew(plane);
  const view = new VehicleView(v);
  view.root.position.copy(v.pos);
  view.root.updateMatrixWorld();
  for (const mount of v.mounts) {
    if (mount.seat !== p.seat) tick('KeyX');
    for (const cockpit of [false, true]) for (const angle of [-.9, 0, .9]) for (const pitch of [mount.minPitch, -.4, 0, mount.maxPitch]) {
      pc.cockpit = cockpit;
      pc.yaw = mount.center + angle * mount.arc;
      pc.pitch = pitch;
      tick();
      const mark = pc.projectFocus(new Vector3()).unproject(camera);
      const cast = new Raycaster(camera.position, mark.sub(camera.position).normalize());
      const label = `${mount.label} · ${cockpit ? 'cockpit' : 'chase'} · yaw ${pc.yaw} · pitch ${pitch}`;
      // Rotating blades can cross the reticle briefly. Fixed parts of the
      // fuselage and wings may never block the player's view.
      expect(cast.intersectObject(view.body).length, label).toBe(0);
    }
  }
});

test('gamepad crew buttons match hints and holding descend through an exit cannot throw a grenade', () => {
  vi.stubGlobal('window', new EventTarget());
  vi.stubGlobal('document', new EventTarget());
  const buttons = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 }));
  vi.stubGlobal('navigator', { getGamepads: () => [{ axes: [], buttons, mapping: 'standard', connected: true }] });
  const input = new Input({} as HTMLElement);
  input.fakeLock = true;
  buttons[4].pressed = buttons[5].pressed = true;
  buttons[7].value = 1;
  input.pollPad(.02, true);
  expect(input.hit('KeyX')).toBe(true);
  expect(input.down('ControlLeft')).toBe(true);
  expect(input.btnPressed[0]).toBe(true);
  expect(fieldKeys('[X] [Ctrl] [LMB] [C]', { input } as Game)).toBe('[RB] [LB] [RT] [B]');
  input.endFrame();
  input.pollPad(.02, false);
  expect(input.hit('KeyG')).toBe(false);
  expect(input.hit('KeyX')).toBe(false);
  buttons[4].pressed = false;
  input.pollPad(.02, false);
  buttons[4].pressed = true;
  input.pollPad(.02, false);
  expect(input.hit('KeyG')).toBe(true);
});
