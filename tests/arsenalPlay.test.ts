import { afterEach, describe, expect, test } from 'vitest';
import { PerspectiveCamera, Vector3 } from 'three/webgpu';
import { DEFAULT_BATTLE, WEAPONS } from '../src/config';
import type { Input } from '../src/core/Input';
import { Settings } from '../src/core/Settings';
import { PlayerController } from '../src/player/PlayerController';
import { Match } from '../src/sim/Match';
import type { Soldier } from '../src/sim/Soldier';
import { MAT_STONE } from '../src/world/Colliders';
import { match, seed, world } from './harness';

let active: Match;
afterEach(() => active?.disposeBattleObjects());

function equip(s: Soldier, id: string) {
  const def = WEAPONS[id];
  s.slots[s.cur] = { def, ammo: def.mag, reserve: def.reserve, mode: 0 };
  return def;
}

function arena(id: string) {
  const w = world('valley');
  seed(931);
  const m = active = match(w, { teamSize: 6, friendlyFire: false });
  m.deployPlayer('hq');
  const player = m.player, def = equip(player, id);
  // Move the participants above the map for a flat, empty test scene.
  const place = (s: Soldier, x: number, z = 0) => {
    s.pos.set(x, 130, z);
    s.state = 'alive';
    s.vehicle = null;
  };
  place(player, 0);
  const fire = () => m.fireGun(player, 0, 131.22, 0, 1, 0, 0);
  return { m, player, def, place, fire, foes: m.teams[1] };
}

describe('Woodland arsenal attacks', () => {
  test('D-pad right reaches the pistol and then melee, while number keys keep their own slots', () => {
    const {m,player}=arena('rifle');
    player.cls='engineer';
    player.kit='standard.carbine.silverclaw..sabre';
    player.equip();
    let key='Digit2';
    const input={active:true,padActive:true,buttons:[],btnPressed:[],mouseDX:0,mouseDY:0,
      moveX:0,moveY:0,keys:new Set(),hit:(code:string)=>code===key,down:()=>false};
    const pc=new PlayerController(m,input as unknown as Input,new Settings(),new PerspectiveCamera());
    const step=(code:string)=>{key=code;pc.update(.016);return player.slot.def.id;};
    expect([step('Digit2'),step('Digit2'),step('Digit1')]).toEqual(['silverclaw','sabre','carbine']);
    input.padActive=false;
    expect([2,2,3,4,5].map(i=>step('Digit'+i))).toEqual(['silverclaw','silverclaw','repair','sandbag','sabre']);
  });

  test('knife input accepts taps and repeated holds, respecting the cooldown without zoom or reload', () => {
    const { m, player } = arena('briar');
    const input = {
      active:true, buttons:[false,false,true], btnPressed:[true,false,true], touchMode:true,
      mouseDX:0, mouseDY:0, moveX:0, moveY:0, keys:new Set(),
      hit:(key:string) => key === 'KeyR', down:() => false,
    };
    const pc = new PlayerController(m, input as unknown as Input, new Settings(), new PerspectiveCamera());
    let swings = 0;
    m.ev.on('swing', () => swings++);
    pc.update(.016);
    expect(swings).toBe(1);
    input.btnPressed.fill(false);
    input.buttons[0] = true;
    pc.update(.016);
    expect(swings).toBe(1);
    player.cooldown = 0;
    pc.update(.016);
    expect(swings).toBe(2);
    expect([pc.ads, player.reloadT, pc.bloom, pc.recoilP]).toEqual([0,0,0,0]);
  });

  test('a swing is limited by reach and cover, uses no ammunition and never emits a gunshot', () => {
    const { m, player, def, place, fire, foes: [foe] } = arena('briar');
    let swings = 0, shots = 0;
    m.ev.on('swing', () => swings++);
    m.ev.on('shot', () => shots++);
    place(foe, def.range + 1);
    fire();
    expect(foe.hp).toBe(100);
    place(foe, 1.7);
    const cover = m.col.addBox(.9, 0, .1, 1, 0, 130, 132, MAT_STONE);
    try { fire(); expect(foe.hp).toBe(100); }
    finally { m.col.remove(cover); }
    place(foe, 1.7, .46);
    fire();
    expect(foe.hp).toBe(100 - def.dmg);
    expect(player.cooldown).toBeCloseTo(60 / def.rpm);
    expect(player.slot.ammo).toBe(def.mag);
    expect([swings, shots]).toEqual([3, 0]);
  });

  test('one scatter attack distributes its power and consumes one charge', () => {
    const { m, player, def, place, fire, foes: [a, b] } = arena('downpour');
    let shots = 0, hits = 0;
    m.ev.on('shot', e => { shots++; expect(e.ends).toHaveLength(4); });
    m.ev.on('hit', () => hits++);
    place(a, 3);
    fire();
    expect(a.hp).toBeCloseTo(100 - def.dmg);
    expect([shots, hits, player.slot.ammo]).toEqual([1, 1, def.mag - 1]);
    place(a, 12);
    place(b, 12, .5);
    a.hp = 100;
    fire();
    expect(a.hp).toBeLessThan(100);
    expect(b.hp).toBeLessThan(100);
    expect(200 - a.hp - b.hp).toBeLessThanOrEqual(def.dmg);
    expect([shots, hits]).toEqual([2, 3]);
  });

  test('a pulse respects cover and team settings and excludes the direct target', () => {
    const { m, player, def, place, fire, foes: [a, b, c, far] } = arena('kingsguard');
    const friend = m.teams[0].find(s => s !== player)!;
    place(a, 2);
    place(b, 2, -1.4);
    place(c, 2, 1.4);
    place(friend, 3);
    place(far, 10);
    const cover = m.col.addBox(2, .7, 1, .1, 0, 130, 132, MAT_STONE);
    try { fire(); }
    finally { m.col.remove(cover); }
    expect(a.hp).toBeCloseTo(100 - def.dmg);
    expect(b.hp).toBeLessThan(100);
    expect([c.hp, far.hp, friend.hp, player.hp]).toEqual([100, 100, 100, 100]);
  });

  test('hunt gifts require a beast hit and restore bounded health or stamina', () => {
    const w = world('valley');
    seed(4137);
    const m = active = new Match(w.terrain, w.col, w.nav, {
      hunt:'thornback', playerTeam:0, playerClass:'rifleman', training:false,
      battle:{ ...DEFAULT_BATTLE, map:w.def.id, mode:'tdm', teamSize:4 },
    }, w.builder.vehicleSpawns, w.builder.dyn);
    m.deployPlayer('hq');
    const b = m.hunt!, p = m.player;
    const o = p.pos.clone().setY(p.pos.y + p.eye);
    const d = new Vector3(0,3.8,-3).applyAxisAngle(new Vector3(0,1,0), b.yaw).add(b.pos).sub(o).normalize();
    const fire = () => m.fireGun(p, o.x, o.y, o.z, d.x, d.y, d.z);
    const breaker = equip(p, 'beastbreaker');
    fire();
    expect(b.maxHp - b.hp).toBeCloseTo(breaker.dmg * 1.3 * .55);
    equip(p, 'frostfang');
    p.hp = 96;
    m.fireGun(p, o.x, o.y, o.z, 0, 1, 0);
    expect(p.hp).toBe(96);
    fire();
    expect(p.hp).toBe(99);
    fire();
    expect(p.hp).toBe(100);
    equip(p, 'stormwing');
    p.stamina = .2;
    p.winded = true;
    fire();
    expect(p.stamina).toBeCloseTo(.32);
    expect(p.winded).toBe(false);
    p.stamina = .99;
    fire();
    expect(p.stamina).toBe(1);
  });
});
