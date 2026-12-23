import { DEFAULT_BATTLE, TEAMS, type ClassId } from '../config';
import { savedKit } from '../core/Kits';
import { equipLoot } from '../loot/Effects';
import type { Profile } from '../loot/Types';
import { ColliderWorld, type Collider } from '../world/Colliders';
import { NavGrid } from '../world/NavGrid';
import { Terrain } from '../world/Terrain';
import type { BlackwakeRun, WakeFixture } from './Blackwake';
import { wakeHeight } from './BlackwakeAim';
import { Match } from './Match';

type Obstacle = { box: Collider, cells: number[] };
type Room = { fixtures: WakeFixture[], edges: Obstacle[], props: Map<WakeFixture, Obstacle> };
const rooms = new WeakMap<Match, Room>();

function add(m: Match, x: number, z: number, hx: number, hz: number, bottom: number, top: number): Obstacle {
  return {
    box: m.col.addBox(x, z, hx, hz, 0, bottom, top),
    cells: m.nav.addDynamic(x, z, hx, hz, 0)
  };
}

function remove(m: Match, obstacle: Obstacle) {
  m.col.remove(obstacle.box);
  m.nav.removeDynamic(obstacle.cells);
}

/** Coordinates repeat in separate rooms. Don't bring a planted device, cover
 * or an in-flight projectile through a portal. Keep cooldowns and personal buffs. */
function leaveRoom(m: Match) {
  for (const bag of m.sandbags.slice()) m.removeSandbag(bag);
  for (const structure of m.built.slice()) m.removeStructure(structure);
  for (const fob of m.fobs.slice()) m.destroyFob(fob, null, true);
  for (const box of m.ammoBoxes.splice(0)) m.ev.emit('ammoRemove', box);
  for (const marker of m.marks.slice()) m.removeMark(marker);
  m.removeRally(false);
  m.smokes.length = m.grenades.length = m.missiles.length = 0;
  if (m.powers.grapple) m.powers.grapple.anchor = undefined;
  for (const id of ['sentry','bulwark','jammer','roots','cache','rally','tracker','mending','echo'] as const) {
    const use = m.powers[id];
    if (!use) continue;
    if (use.device && (id === 'cache' || id === 'rally' || id === 'tracker' || id === 'mending' || id === 'echo')) continue;
    use.targets = undefined;
    use.until = Math.min(use.until, m.time);
  }
}

/** The authored room supplies both movement surfaces and shot occlusion. Only
 * replace changed props so opened shortcuts work without resetting the kit. */
export function syncDungeonFloor(m: Match, r: BlackwakeRun) {
  let room = rooms.get(m);
  if (!room || room.fixtures !== r.fixtures) {
    if (room) {
      leaveRoom(m);
      for (const edge of room.edges) remove(m, edge);
      for (const prop of room.props.values()) remove(m, prop);
    }
    m.terrain.heightAt = r.floorAt;
    room = { fixtures: r.fixtures, props: new Map(), edges: [] };
    rooms.set(m, room);
    // Thick edges also catch fast movement and extend above the highest ramp.
    const x = r.width / 2, z = r.depth / 2;
    for (const sign of [-1, 1]) {
      room.edges.push(add(m, sign * (x + 3), 0, 3, z + 6, -3, 28));
      room.edges.push(add(m, 0, sign * (z + 3), x + 6, 3, -3, 28));
    }
  }
  for (const f of room.fixtures) {
    const old = room.props.get(f);
    const height = f.solid ? wakeHeight(f) : 0;
    if (old) {
      if (height && old.box.y1 === f.y + height) continue;
      remove(m, old);
      room.props.delete(f);
    }
    if (height) room.props.set(f, add(m, f.x, f.z, f.w / 2, f.d / 2, f.y - .5, f.y + height));
  }
}

/** A single deployed player. Blackwake owns all other actors and objectives. */
export function createDungeonMatch(r: BlackwakeRun, cls: ClassId, profile: Profile): Match {
  const m = new Match(new Terrain(), new ColliderWorld(), new NavGrid(), {
    dungeon: true, playerTeam: 0, playerClass: cls, training: false,
    battle: {
      ...DEFAULT_BATTLE, mode: 'tdm', teamSize: 1, vehicles: false, events: false, wildlife: false,
      respawn: false, switching: 'off', destruction: false,
      difficulty: r.options.difficulty === 'story' ? 'casual' : r.options.difficulty,
      factions: [TEAMS[0].faction, TEAMS[1].faction]
    }
  }, []);
  syncDungeonFloor(m, r);
  const p = m.player;
  p.pos.set(r.hero.x, r.hero.y, r.hero.z);
  p.yaw = r.hero.z < 0 ? Math.PI : 0;
  p.kit = savedKit(cls).id;
  p.state = 'alive';
  equipLoot(m, profile, false);
  p.equip();
  p.loot?.spawn(p);
  m.shop.spawn();
  p.spawnCount++;
  m.control.deployed();
  m.ev.emit('spawn', p);
  return m;
}
