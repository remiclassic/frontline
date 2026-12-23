import { afterEach, describe, expect, test, vi } from 'vitest';
import { PerspectiveCamera } from 'three/webgpu';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { acquire, applyAction, roll } from '../src/loot/Economy';
import { newProfile } from '../src/loot/Store';
import { DungeonPlayer } from '../src/player/DungeonPlayer';
import { BlackwakeRun, type WakeOptions, type WakeSave } from '../src/sim/Blackwake';
import { activatePower } from '../src/sim/Powers';
import { CAMP_MAP } from '../src/warcamp/Settlement';
import { setActiveMap } from '../src/world/Layout';

let active: DungeonPlayer | undefined;
afterEach(() => {
  active?.dispose();
  active = undefined;
  vi.restoreAllMocks();
});

function enter(opts: Partial<WakeOptions> = {}, save?: WakeSave, profile = newProfile('field')) {
  setActiveMap(CAMP_MAP);
  const r = new BlackwakeRun({ cls: 'rifleman', difficulty: 'normal', assist: false, medic: false, ...opts }, save);
  const held = new Set<string>();
  let press = '';
  const input = {
    active: true, keys: held, buttons: [false,false,false], btnPressed: [false,false,false],
    mouseDX: 0, mouseDY: 0, moveX: 0, moveY: 0, wheel: 0, padActive: false, touchMode: false,
    down: (code: string) => held.has(code), hit: (code: string) => code === press,
  };
  const settings = new Settings();
  settings.data.thirdPerson = settings.data.toggleAim = false;
  const field = active = new DungeonPlayer(r, input as unknown as Input, settings, new PerspectiveCamera(78, 16/9), profile);
  const { match: m, pc, crew } = field, p = m.player;
  function step(count = 1, key = '') {
    press = key;
    for (let i = 0; i < count; i++) {
      field.step(1/60);
      press = '';
      input.btnPressed.fill(false);
    }
  }
  function move(x: number, z: number) {
    r.hero.x = x;
    r.hero.z = z;
    p.pos.set(x, r.floorAt(x,z), z);
  }
  return { field, r, m, pc, crew, p, input, held, step, move };
}

describe('Blackwake through PlayerController', () => {
  test('movement, jumping, sprint stamina, perspective and equipment switches use the match controls', () => {
    const { r, p, pc, step, held } = enter();
    r.foes = [];
    const spawn = p.pos.z;
    held.add('KeyW');
    held.add('ShiftLeft');
    step(48);
    expect(p.sprinting).toBe(true);
    expect(p.stamina).toBeLessThan(1);
    expect(p.pos.z).toBeLessThan(spawn - 2);
    expect(r.hero.z).toBeCloseTo(p.pos.z);
    step(5, 'Space');
    expect(p.airborne).toBe(true);
    expect(r.lift).toBeGreaterThan(0);
    held.clear();
    step(65);
    expect(p.airborne).toBe(false);
    step(1, 'KeyV');
    expect(pc.thirdPerson).toBe(true);
    step(1, 'Digit2');
    expect(p.cur).toBe(1);
    step(30);
    step(1, 'Digit1');
    expect(p.cur).toBe(0);
  });

  test('touch stance toggles, movement stick and evade feed the same active soldier', () => {
    const { r, p, step, input } = enter();
    r.foes = [];
    input.touchMode = true;
    step(1, 'KeyC');
    expect(p.crouch).toBe(true);
    step(1, 'KeyC');
    expect(p.crouch).toBe(false);
    step(1, 'KeyH');
    expect(p.prone).toBe(true);
    step(1, 'KeyH');
    const x = p.pos.x;
    input.moveX = 1;
    step(6, 'Backslash');
    expect(p.gait.dodge).toBeGreaterThan(.2);
    expect(r.hero.invulnerable).toBeGreaterThan(0);
    expect(r.hero.x).toBeGreaterThan(x);
    expect(r.hero.x).toBeCloseTo(p.pos.x);
  });

  test('the equipped melee slot breaks a guard on contact without consuming the primary', () => {
    const profile = newProfile('field');
    const item = roll(profile, 'Field test', 'blade', {kind: 'weapon', baseId: 'sabre', rarity: 2, seed: 310});
    acquire(profile, item);
    applyAction(profile, {type:'equip',id:item.id});
    const { r, p, step, input } = enter({}, undefined, profile);
    const guard = r.foes[0];
    Object.assign(guard, {kind:'warden', x:0, z:20, armor:1, stun:5});
    r.foes = [guard];
    const ammo = r.ammo;
    const blade = p.slots.findIndex(s=>s.def.id==='sabre');
    step(45, 'Digit'+(blade+1));
    expect(p.slot.def.id).toBe('sabre');
    input.btnPressed[0] = true;
    step();
    expect(guard.armor).toBe(0);
    expect(r.meleeCd).toBeGreaterThan(0);
    expect(r.ammo).toBe(ammo);
  });

  test('Veteran aim, spot, fire and reload reach the live encounter with a locker primary', () => {
    const profile = newProfile('field');
    const item = roll(profile, 'Field test', 'dungeon', { kind: 'weapon', baseId: 'carbine', rarity: 2, seed: 123 });
    acquire(profile, item);
    applyAction(profile, { type: 'equip', id: item.id });
    const { p, pc, m, r, step, input } = enter({ difficulty: 'veteran' }, undefined, profile);
    const target = r.foes.find(a => a.kind === 'watch')!;
    r.foes = [target];
    target.x = 0; target.z = 9; target.stun = 6;
    r.ally.hp = 0;
    const mark = vi.spyOn(r, 'markEnemy');
    const hp = target.hp;
    expect(m.loot!.gear.primary!.id).toBe(item.id);
    expect(p.slot.def.id).toBe('carbine');
    const ammo = p.slot.ammo, reserve = p.slot.reserve;
    input.buttons[2] = true;
    step(50);
    expect(pc.ads).toBeGreaterThan(.97);
    step(1, 'KeyY');
    expect(mark).toHaveBeenCalledWith(target, expect.any(Number));
    input.btnPressed[0] = true;
    step();
    expect(target.hp).toBeLessThan(hp);
    expect(r.shotId).toBe(1);
    expect(r.ammo).toBe(ammo - 1);
    input.buttons[2] = false;
    step(1, 'KeyR');
    expect(p.reloadT).toBeGreaterThan(0);
    step(Math.ceil(p.slot.def.reload * 60) + 2);
    expect(r.ammo).toBe(ammo);
    expect(r.reserve).toBe(reserve - 1);
    target.hp=1;
    r.reserve=p.slot.reserve=0;
    input.buttons[2] = true;
    pc.yaw=pc.pitch=0;
    step(35);
    input.btnPressed[0] = true;
    step();
    expect(target.hp).toBe(0);
    expect(p.kills).toBe(1);
    expect(r.reserve).toBeGreaterThan(0);
    expect(p.slot.reserve).toBe(r.reserve);
  });

  test('revive uses a held action, with the match drag and recovery states', () => {
    const { r, crew, p, step, held } = enter();
    r.foes = [];
    r.ally.hp = 0;
    step(1, 'KeyE');
    expect(crew.state).toBe('down');
    expect(r.ally.hp).toBe(0);
    step(1, 'KeyJ');
    expect(p.dragging).toBe(crew);
    step(1, 'KeyJ');
    expect(p.dragging).toBeNull();
    held.add('KeyF');
    step(45);
    expect(crew.reviveProg).toBeGreaterThan(0);
    expect(r.ally.hp).toBe(0);
    step(52);
    expect(crew.state).toBe('alive');
    expect(r.ally.hp).toBeGreaterThan(0);
    expect(r.ally.invulnerable).toBeGreaterThan(0);
    expect(p.revives).toBe(1);
  });

  test('equipped abilities use their normal slot, resource, duration and cooldown', () => {
    const profile = newProfile('field');
    const item = profile.items.find(i => i.baseId === 'mending')!;
    applyAction(profile, {type:'equip',id:item.id});
    const { r, m, p, step } = enter({}, undefined, profile);
    r.foes = [];
    r.hero.hp = 25;
    p.lastHurtT = m.time;
    step(1, 'Minus');
    const mist = m.powers.mending!;
    expect(mist.owner).toBe(p);
    expect(mist.readyAt).toBeGreaterThan(mist.until);
    const hp=r.hero.hp;
    step(30);
    expect(r.hero.hp).toBeGreaterThan(hp);
    expect(p.hp).toBeCloseTo(r.hero.hp);
    step(1, 'Minus');
    expect(m.powers.mending).toBe(mist);
  });

  test('using the chapel cage releases the companion and its collision without a checkpoint change', () => {
    const { r, m, p, pc, step, move } = enter({}, {room: 2, clues: 1, shortcut: false, secret: false});
    move(0, 6.4);
    step();
    const cage = () => m.trace(0, 0, 1.2, 6.4, 0, 0, -1, 4, null, p).type;
    expect(cage()).toBe('world');
    expect(pc.prompt).toContain('Release');
    const revision = r.revision;
    step(2, 'KeyE');
    expect(r.captive).toBe(false);
    expect(r.revision).toBe(revision);
    expect(cage()).toBe('none');
  });

  test('smoke and veil affect enemy sight, and checkpoint restarts provision and clear the room', () => {
    const { r, m, p, step } = enter();
    const distant = r.foes[0];
    r.foes = [];
    step(25);
    expect(activatePower(m, 'veil')).toBe(true);
    expect(r.obscured!(distant, r.hero)).toBe(true);
    const stock = p.smokes;
    step(1, 'KeyT');
    expect(p.smokes).toBe(stock - 1);
    expect(m.grenades[0].smoke).toBe(true);
    expect(r.obscured!(distant, r.hero)).toBe(false);
    step(112);
    expect(m.smokes).toHaveLength(1);
    const smoke = m.smokes[0];
    expect(r.obscured!({...distant, x: smoke.x, z: smoke.z - 3}, {...r.hero, x: smoke.x, z: smoke.z + 3})).toBe(true);
    const supply = r.reserve;
    p.slot.ammo = p.slot.reserve = r.ammo = r.reserve = 0;
    m.placeSandbag(p, 0, 14, 0);
    r.restart();
    step();
    expect(m.sandbags).toHaveLength(0);
    expect(m.smokes).toHaveLength(0);
    expect(r.reserve).toBe(supply);
    expect(r.ammo).toBe(p.slot.def.mag);
  });
});
