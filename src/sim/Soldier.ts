import type { Captain } from '../core/Captain';
import { Vector3 } from 'three/webgpu';
import type { LootEffects } from '../loot/Effects';
import { kitFor, kitSlots } from '../core/Kits';
import { Gait } from './Gait';
import { smoothstep } from '../core/math';
import { CLASSES, WEAPONS, type ClassId, type WeaponDef, MEDICAL } from '../config';
import type { AIBrain } from './AI';
import type { Vehicle } from './Vehicle';
import type { Ladder } from '../world/Dynamic';

export type SoldierState = 'alive' | 'down' | 'dead';
export type ZombieKind = 'husk' | 'runner' | 'howler' | 'brute' | 'skitter' | 'blight' | 'colossus';
export const LEAN_REACH = .5, LEAN_DROP = .07, PRONE_REACH = .55;
export interface Slot { def: WeaponDef; ammo: number; reserve: number; /** index into def.modes */ mode: number; refillAt?: number; }

/** Pure simulation state for one combatant (player or AI). No rendering concerns. */
export class Soldier {
  duty?:{key:import('../watch/Road').Move;progress:number;variant:'M'|'F';native:boolean};
  remoteUsing?:boolean;
  wardUntil=0;
  wardPoints=0;
  loot?:LootEffects;
  zombie: ZombieKind | null = null;
  zombieRise = 0;
  /** Keep hit volumes and the visible body together during emergence. */
  get bodyY() {
    if(this.zombieRise<=0)return this.pos.y;
    const depth=this.zombie==='colossus'?3.65:this.zombie==='skitter'?1.04:this.zombie==='blight'?2.13:1.65;
    return this.pos.y-depth*smoothstep(0,.42,this.zombieRise);
  }
  windup = 0;
  zombieStrike = 0;
  howling = 0;
  // Belongs to this body even after the local player switches seats.
  captain?:Captain;
  isPlayer = false;
  squad = 0;
  pos = new Vector3();
  yaw = 0;
  pitch = 0;
  hp = 100;
  state: SoldierState = 'dead';
  downT = 0;
  /** Brief stumble, distinct from a casualty awaiting a revive. */
  knockdownT = 0;
  lastKnockdown = -Infinity;
  get bodyHeight() {
    if (this.swimming) return 1.75;
    if (this.prone || this.knockdownT > 0) return 0.6;
    return this.crouch ? 1.2 : 1.75;
  }
  respawnT = 0;
  deadT = 99;
  spawnCount = 0;
  crouch = false;
  prone = false;
  /** -1 leaning left .. 1 leaning right */
  lean = 0;
  /** Shoulder contact with cover, and the wall direction along local right. */
  wallBrace = 0;
  wallSide = 0;
  /** Forward reach of the prone head, shortened by nearby obstacles. */
  proneReach = PRONE_REACH;

  clearLean() {
    this.lean = this.wallBrace = this.wallSide = 0;
    this.proneReach = PRONE_REACH;
  }

  get leanX() { return this.lean ? Math.cos(this.yaw) * this.lean * LEAN_REACH : 0; }
  get leanZ() { return this.lean ? -Math.sin(this.yaw) * this.lean * LEAN_REACH : 0; }
  get leanDrop() { return Math.abs(this.lean) * LEAN_DROP; }
  climbing = false;
  ladder?: Ladder;
  vaultPoint?: { x: number; y: number; z: number };
  airborne = false;
  vaulting = false;
  sprinting = false;
  speed = 0;
  walkPhase = 0;
  gait = new Gait();

  slots: Slot[] = [];
  cur = 0;
  /** Empty hands keep the last selected slot available for the next draw. */
  holstered = false;
  cooldown = 0;
  reloadT = 0;
  grenades = 1;
  smokes = 2;
  /** 1 fresh … 0 spent; sprinting, jumping and vaulting use it */
  stamina = 1;
  /** ran the tank dry: no sprinting until partly recovered */
  winded = false;
  staminaT = -99;
  /** 0 calm … 1 pinned down by near misses */
  suppress = 0;
  suppressT = -99;
  /** half of a larger squad: 0 = fireteam A, 1 = fireteam B */
  fireteam = 0;
  fireteamSet = false;
  /** rounds still to come from the current burst */
  burstLeft = 0;
  /** health lost per second to a wound that has not been dressed (0 = not bleeding) */
  bleed = 0;
  bleedT = 0;
  swimming = false;
  showBody = false;
  gesture: 'wave' | 'point' | 'cheer' | 'signal' | 'tag' | 'startle' = 'wave';
  tagReady = 0;
  taggedFor = 0;
  gestureUntil = 0;
  /** Full-body Warcamp performance, independent of field signals. */
  celebration = '';
  celebrationUntil = 0;
  preferredSlot = 0;
  kit = 'standard';
  bandages = 2;
  /** a medic's kit, 0…100 */
  medSupply = 100;
  /** progress of the dressing being applied, 0…1 */
  treatT = 0;
  /** casualty being pulled along / the soldier pulling this casualty */
  dragging: Soldier | null = null;
  carrying = false;
  draggedBy: Soldier | null = null;
  /** first aid given while down: the timer holds until this time */
  stabT = -99;

  lastShotT = -99;
  swordStep=0;
  swordId='';
  hauling=false;
  vaultPhase=0;
  chainSword(id:string,time:number,interval:number){
    const gap=time-this.lastShotT;
    this.swordStep=id==='sabre'||id==='winterblade'
      ? this.swordId===id&&gap>=interval-.035&&gap<interval+.42 ? this.swordStep%3+1 : 1
      : 0;
    this.swordId=id;
  }
  // Presentation events use simulation time, including during culling and replay.
  throwAt = -99;
  inspectAt = -99;
  aimWeight = 0;
  impactAt = -99;
  impactX = 0;
  impactZ = 0;
  blast = false;

  impact(time:number, x:number, z:number, amount:number, blast=false) {
    const dx=this.pos.x-x, dz=this.pos.z-z;
    const strength=Math.min(1,Math.max(0,amount)/(blast?75:55));
    const length=Math.hypot(dx,dz);
    this.impactAt=time;
    this.impactX=strength*(length>.001?dx/length:Math.sin(this.yaw));
    this.impactZ=strength*(length>.001?dz/length:Math.cos(this.yaw));
    this.blast=blast;
  }
  lastHurtT = -99;
  // Per-spawn totals let a replica recover hits even when several land between frames.
  wounds = 0;
  hpLost = 0;
  hurtX = 0;
  hurtZ = 0;
  lastAttacker: Soldier | null = null;
  spottedT = -99;
  aid = '';
  treatmentAt = -1;
  reviveProg = 0;
  reviver: Soldier | null = null;

  vehicle: Vehicle | null = null;
  seat = -1;

  kills = 0;
  deaths = 0;
  score = 0;
  revives = 0;
  morale = 70;
  companion?: {slot:number; bio:string; bond:number; history:number[]; rescues:number; banners:number; missions:number;badge?:string};
  captures = 0;
  /** supply points delivered / outposts built (teamwork XP) */
  logistics = 0;
  built = 0;
  eventsDone = 0;
  /** points earned through squad leadership */
  leadership = 0;
  /** Round honors stay with the soldier, independent of score and career XP. */
  objectiveSeconds = 0;
  regionsTaken = 0;
  enemyWrecks = 0;
  healing = 0;
  repair = 0;

  ai: AIBrain | null = null;

  constructor(public id: number, public name: string, public team: number, public cls: ClassId) {
    this.equip();
  }

  equip(hunting=false) {
    const c = CLASSES[this.cls];
    const kit=kitFor(this.cls,this.kit);
    this.kit=kit.id;
    const slots=kitSlots(kit,hunting);
    // A locker melee item is issued just after equip(), even on kits without a blade.
    const preferred=this.preferredSlot===c.slots.length ? this.loot?.gear.melee?.baseId??kit.melee : slots[this.preferredSlot];
    if(this.slots[this.preferredSlot]?.def.id!==preferred)this.preferredSlot=0;
    this.slots = slots.map((id) => {
      const def = WEAPONS[id];
      const old = this.slots.find((q) => q.def === def);
      return { def, ammo: def.kind === 'grenade' ? c.grenades : def.mag, reserve: def.reserve, mode: old ? old.mode : 0 };
    });
    this.cur = 0;
    this.holstered = false;
    this.grenades = c.grenades;
    this.smokes = kit.smoke;
    this.cooldown = 0;
    this.reloadT = 0;
    this.stamina = 1; this.winded = false; this.suppress = 0; this.burstLeft = 0;
    this.bleed = 0; this.treatT = 0; this.stabT = -99; this.medSupply = MEDICAL.supply;
    this.bandages = kit.dressings;
  }

  get slot() { return this.slots[this.cur]; }
  /** Fall below normal crouch height while tucked. Keep the full crouch
   * clearance for movement so a recovery never unfolds into a low roof. */
  get tuck() {
    return this.crouch ? Math.max(.24*this.gait.slide,.34*this.gait.roll,.57*this.gait.combatDive) : 0;
  }
  get eye() {
    if(this.zombie==='skitter')return .81;
    if(this.zombie==='blight')return 1.77;
    if(this.zombie==='colossus')return 2.54;
    return this.prone ? 0.34 : this.crouch ? 1.08-this.tuck : 1.62;
  }
  get classSpeed() { return CLASSES[this.cls].speed * (this.taggedFor > 0 ? 0.55 : 1) * (this.loot?.speed??1); }
  /** hurt badly enough to slow down */
  get injured() { return this.state === 'alive' && (this.hp < MEDICAL.injuredHp || this.bleed > 0 && this.hp < 60); }
  get maxBandages() { return kitFor(this.cls,this.kit).dressings; }
  get maxSmoke() { return kitFor(this.cls,this.kit).smoke; }
  get handling() { return this.loot?.grip??CLASSES[this.cls].handling; }
  get fireMode() { const sl = this.slot; return sl.def.modes[sl.mode % sl.def.modes.length]; }
  dist2(o: { pos: Vector3 }) { const dx = o.pos.x - this.pos.x, dz = o.pos.z - this.pos.z; return dx * dx + dz * dz; }
}
