import { Vector3 } from 'three/webgpu';
import { CLASSES, WEAPONS, type ClassId, type WeaponDef } from '../config';
import type { AIBrain } from './AI';
import type { Vehicle } from './Vehicle';

export type SoldierState = 'alive' | 'down' | 'dead';
export interface Slot { def: WeaponDef; ammo: number; reserve: number; }

/** Pure simulation state for one combatant (player or AI). No rendering concerns. */
export class Soldier {
  isPlayer = false;
  squad = 0;
  pos = new Vector3();
  yaw = 0;
  pitch = 0;
  hp = 100;
  state: SoldierState = 'dead';
  downT = 0;
  respawnT = 0;
  deadT = 99;
  spawnCount = 0;
  crouch = false;
  prone = false;
  /** -1 leaning left .. 1 leaning right */
  lean = 0;
  climbing = false;
  sprinting = false;
  speed = 0;
  walkPhase = 0;

  slots: Slot[] = [];
  cur = 0;
  cooldown = 0;
  reloadT = 0;
  grenades = 1;
  smokes = 2;

  lastShotT = -99;
  lastHurtT = -99;
  hurtX = 0;
  hurtZ = 0;
  lastAttacker: Soldier | null = null;
  spottedT = -99;
  reviveProg = 0;
  reviver: Soldier | null = null;

  vehicle: Vehicle | null = null;
  seat = -1;

  kills = 0;
  deaths = 0;
  score = 0;
  revives = 0;
  captures = 0;
  /** supply points delivered / outposts built (teamwork XP) */
  logistics = 0;
  built = 0;
  eventsDone = 0;
  /** points earned through squad leadership */
  leadership = 0;

  ai: AIBrain | null = null;

  constructor(public id: number, public name: string, public team: number, public cls: ClassId) {
    this.equip();
  }

  equip() {
    const c = CLASSES[this.cls];
    this.slots = c.slots.map((id) => {
      const def = WEAPONS[id];
      return { def, ammo: def.kind === 'grenade' ? c.grenades : def.mag, reserve: def.reserve };
    });
    this.cur = 0;
    this.grenades = c.grenades;
    this.smokes = 2;
    this.cooldown = 0;
    this.reloadT = 0;
  }

  get slot() { return this.slots[this.cur]; }
  get eye() { return this.prone ? 0.34 : this.crouch ? 1.08 : 1.62; }
  get classSpeed() { return CLASSES[this.cls].speed; }
  dist2(o: { pos: Vector3 }) { const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z; return dx * dx + dz * dz; }
}
