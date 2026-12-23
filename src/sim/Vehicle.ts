import { Suspension } from './Suspension';
import { BUILD, type BattleConfig } from '../config';
import { Vector3 } from 'three/webgpu';
import type { Soldier } from './Soldier';
import type { VehicleSpawn } from '../world/WorldBuilder';
import { vehicleMounts, type VehicleMount } from './Mounts';
import type { MechLoadout } from '../core/Mechs';

/** Component thresholds: above `damaged` it works normally, below `disabled` it barely works or not at all. */
export const COMP = { damaged: 0.6, disabled: 0.25 };
export type CompState = 'ok' | 'damaged' | 'disabled';
export const compState = (x: number): CompState => (x > COMP.damaged ? 'ok' : x > COMP.disabled ? 'damaged' : 'disabled');
export const COMP_NAME: Record<CompState, string> = { ok: 'working', damaged: 'damaged', disabled: 'out of action' };
export interface VehicleSpec {
  name: string; hp: number; hx: number; hz: number; height: number; maxSpeed: number; accel: number; turn: number; seats: number; ammo: number; bulletFactor: number; cargo: number;
  /** Primary turret only. Independent crew positions are defined in Mounts. */ gun: 0 | 1 | 2;
  /** tickets the team loses with it, when that rule is on */ tickets: number;
  move: 'ground' | 'air' | 'water';
  /** health per second given to friendly soldiers close by */ heal: number;
  /** chase camera: distance behind, height above */ cam: [number, number];
  role: string;
}

export type VehicleType = 'rover' | 'apc' | 'truck' | 'atv' | 'medic' | 'tank' | 'heli' | 'boat';
const G = { gun: 0 as const, move: 'ground' as const, heal: 0, tickets: 2 };
export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  rover: { ...G, name: 'Lynx Light Transport', role: 'Fast four-seat transport', hp: 320, hx: 1.05, hz: 2.2, height: 1.7, maxSpeed: 21, accel: 13, turn: 1.55, seats: 4, ammo: 0, bulletFactor: 0.3, cargo: 0, cam: [7.8, 2.4] },
  apc: { ...G, tickets: 6, gun: 1, name: 'Warden Armored Vehicle', role: 'Armoured carrier with an autocannon', hp: 1100, hx: 1.5, hz: 3.1, height: 2.5, maxSpeed: 11.5, accel: 6.5, turn: 0.95, seats: 4, ammo: 60, bulletFactor: 0.03, cargo: 0, cam: [10.5, 3.4] },
  truck: { ...G, tickets: 3, name: 'Mule Supply Truck', role: 'Carries supplies for outposts', hp: 520, hx: 1.25, hz: 3.3, height: 2.7, maxSpeed: 15.5, accel: 7.5, turn: 1.15, seats: 6, ammo: 0, bulletFactor: 0.2, cargo: 300, cam: [9.5, 3.2] },
  atv: { ...G, tickets: 1, name: 'Dart Scout ATV', role: 'Very fast, two seats, no protection', hp: 170, hx: 0.7, hz: 1.25, height: 1.3, maxSpeed: 26, accel: 18, turn: 1.9, seats: 2, ammo: 0, bulletFactor: 0.45, cargo: 0, cam: [6.2, 2.0] },
  medic: { ...G, tickets: 3, heal: 9, name: 'Haven Medical Transport', role: 'Heals and revives soldiers around it when parked', hp: 460, hx: 1.2, hz: 2.9, height: 2.5, maxSpeed: 17, accel: 8.5, turn: 1.25, seats: 5, ammo: 0, bulletFactor: 0.2, cargo: 0, cam: [9, 3.1] },
  tank: { ...G, tickets: 10, gun: 2, name: 'Bastion Battle Tank', role: 'Heavy armour and a high-explosive cannon', hp: 2400, hx: 1.85, hz: 3.6, height: 2.6, maxSpeed: 9, accel: 4.6, turn: 0.8, seats: 3, ammo: 28, bulletFactor: 0, cargo: 0, cam: [12.5, 4.2] },
  heli: { ...G, tickets: 8, move: 'air', name: 'Kestrel Transport Helicopter', role: 'Flies six soldiers anywhere', hp: 620, hx: 1.5, hz: 4.2, height: 3.0, maxSpeed: 34, accel: 12, turn: 1.3, seats: 6, ammo: 0, bulletFactor: 0.28, cargo: 0, cam: [15, 4.5] },
  boat: { ...G, tickets: 4, gun: 1, move: 'water', name: 'Heron Patrol Boat', role: 'Armed boat for rivers and coasts', hp: 520, hx: 1.3, hz: 3.4, height: 2.0, maxSpeed: 17, accel: 7, turn: 1.1, seats: 4, ammo: 90, bulletFactor: 0.2, cargo: 0, cam: [11, 3.6] },
};

export type Transport = NonNullable<BattleConfig['transport']>;
const transports: Record<Transport,VehicleSpec> = {
  standard: VEHICLE_SPECS.rover,
  airship: { ...VEHICLE_SPECS.rover, ...VEHICLE_SPECS.heli, name:'Cloudberry Airship', role:'Slow eight-seat lift', hp:820, seats:8, maxSpeed:13, accel:4, turn:0.68, height:7.7, cam:[18,7.4] },
  train: { ...VEHICLE_SPECS.rover, name:'Ironwood Express', role:'Deliver the first shipment for 5 tickets', hp:940, seats:6, maxSpeed:14, accel:6, turn:0, hx:1.44, hz:4.2, height:3.7, cam:[12,4.9] },
  plane: { ...VEHICLE_SPECS.rover, ...VEHICLE_SPECS.heli, name:'Swift Biplane', role:'Assisted takeoff, glide at low speed', hp:375, hx:1.5, hz:3.3, seats:2, maxSpeed:42, cam:[11,4.5] },
  recovery: { ...VEHICLE_SPECS.rover, name:'Bison Recovery', role:'Tow empty friendly vehicles', hp:610, hx:1.28, hz:2.98, seats:3, maxSpeed:14, accel:7, cam:[10,3.6] },
  amphibian: { ...VEHICLE_SPECS.rover, name:'Otter Ferry', role:'Six seats, floats automatically', hp:430, hx:1.27, hz:2.63, seats:6, maxSpeed:16, cam:[7.5,2.65] },
  sidecar: { ...VEHICLE_SPECS.atv, name:'Pipit Motorcycle', role:'Two-seat motorcycle with sidecar', hx:1, hz:1.45, hp:190, seats:2, maxSpeed:28, cam:[5.2,2.1] },
};

export interface VehicleAI {
  navVersion?: number;
  wait: number; goal: number; dx: number; dz: number;
  path: number[]; pi: number; repathT: number;
  /** A short path through a local obstruction uses tighter turns than the road grid. */
  detour?: boolean;
  stuckT: number; sx: number; sz: number; backT: number; backDir: number; fails: number;
  scanT: number; target: Soldier | null; aimT: number; burst: number; pauseT: number; holdT: number;
  /** supply-truck errand */
  job?: 'fob' | 'supply'; tx?: number; tz?: number;
  /** helicopter on its way home for another load */
  ret?: boolean; waits?: number;
  /** driving to a repair station (x, z) to be mended */
  fix?: { x: number; z: number } | null;
}

export interface SquadPickup { squad: number; deadline: number; departAt?: number; }

export class Vehicle {
  mech?: MechLoadout;
  abilityUntil = 0;
  abilityReady = 0;
  freighter=false;
  deckBase?:number;
  promenade=false;
  walker:Soldier|null=null;
  pickup?: SquadPickup;
  pos = new Vector3();
  yaw = 0;
  pitch = 0;
  roll = 0;
  scanRecovery=0;
  requested=false;
  braking=false;
  parked=false;
  stopUntil=0;
  tow: Vehicle | null = null;
  railLength = 0;
  railDistance = 0;
  delivered = false;
  afloat = false;
  fuel = 100;
  lights: boolean | null = null;
  doorT = 0;
  hornT = 0;
  speed = 0;
  steer = 0;
  /** Time the player has held the throttle against an obstruction. */
  blockedT = 0;
  throttle = 0;
  steerIn = 0;
  hp: number;
  alive = true;
  respawnT = 0;
  seats: (Soldier | null)[];
  mounts: VehicleMount[] = [];
  turretYaw = 0;
  turretPitch = 0;
  ammo: number;
  cooldown = 0;
  wheelSpin = 0;
  spec: VehicleSpec;
  type: VehicleType;
  team: number;
  cargo = 0;
  /** component health, 1 sound to 0 wrecked: mobility (engine, wheels, tracks, rotor) and equipment (weapon, turret, medical or cargo gear) */
  mob = 1;
  eqp = 1;
  /** AI soldiers stay out until this time (the driver asked passengers to get out) */
  noBoardT = 0;
  /** ammunition supplies carried (supply trucks only) */
  ammoCargo = 0;
  /** battlegroup multiplier on cargo */
  cargoMul = 1;
  get cargoCap() { return this.spec.cargo * this.cargoMul; }
  /** seconds spent empty away from home; abandoned vehicles are recovered */
  idleT = 0;
  /** AI driver state */
  ai: VehicleAI | null = null;
  /** helicopters: climb input -1..1, height above ground, rotor phase */
  lift = 0; alt = 0; rotor = 0;
  /** medical transport: revive progress per soldier id */
  healT = 0;
  /** the escorted truck in Convoy mode: nobody drives it */
  convoy = false;
  /** kept free for the player */
  reserved = false;

  readonly suspension:Suspension;
  constructor(public id: number, public home: VehicleSpawn, public variant: Transport = 'standard') {
    this.type = home.type as VehicleType;
    this.team = home.team;
    if (this.type !== 'rover' || !Object.hasOwn(transports,variant)) this.variant = 'standard';
    this.spec = this.type === 'rover' ? transports[this.variant] : VEHICLE_SPECS[this.type];
    this.suspension=new Suspension(this.variant==='standard'?this.type:this.variant);
    this.hp = this.spec.hp;
    this.ammo = this.spec.ammo;
    this.seats = new Array(this.spec.seats).fill(null);
    this.reset();
  }

  reset() {
    this.suspension.reset();
    this.abilityUntil = this.abilityReady = 0;
    this.walker=null;
    this.pickup = undefined;
    this.lights = null;
    this.tow = null;
    this.braking=this.requested=false;
    this.parked=false;
    this.stopUntil=this.throttle=this.steerIn=0;
    this.scanRecovery=0;
    this.railDistance = 0;
    this.afloat = false;
    this.fuel = 100;
    this.hornT = this.doorT = 0;
    this.pos.set(this.home.x, 0, this.home.z);
    this.yaw = this.turretYaw = this.home.yaw;
    this.cooldown = 0;
    // Journey converts a patrol boat into the walkable ferry before resetting it.
    if (!this.mounts.length || this.convoy) this.mounts = vehicleMounts(this);
    for (const gun of this.mounts) {
      gun.yaw = this.yaw + gun.center;
      gun.pitch = gun.cooldown = gun.refill = 0;
      gun.ammo = gun.capacity;
      gun.side = 1;
    }
    this.pitch = this.roll = this.speed = this.steer = this.blockedT = this.turretPitch = 0;
    this.lift = this.alt = 0;
    this.hp = this.spec.hp * (this.convoy ? 3 : 1);
    this.ammo = this.spec.ammo;
    this.cargo = this.convoy ? 0 : this.cargoCap;
    this.mob = this.eqp = 1; this.noBoardT = 0;
    this.ammoCargo = this.spec.cargo > 0 && !this.convoy ? BUILD.truckAmmo : 0;
    this.idleT = 0;
    this.ai = null;
    this.alive = true;
    this.seats.fill(null);
  }

  get driver() { return this.seats[0]; }
  /** Shared primary turret on the Warden, Bastion and Heron. */
  get gunner() { return this.spec.gun ? this.seats[1] : null; }
  get operator() { return this.spec.gun ? this.gunner ?? this.driver : null; }
  /** How much of its top speed the vehicle still has. A helicopter with a damaged rotor stays flyable. */
  get mobF() {
    const movement=this.mob > COMP.damaged ? 1 : this.mob > COMP.disabled ? 0.6 : this.spec.move === 'air' ? 0.45 : 0.22;
    return movement*(this.driver?.loot?.vehicleSpeed(this)??1);
  }
  get gunOut() { return this.eqp <= COMP.disabled; }
  mountAt(seat: number) { return this.mounts.find(m => m.seat === seat); }
  /** Cycle through crew jobs first, even with a full set of AI riders. */
  nextSeat(from: number) {
    if (this.mech) return from;
    if (this.spec.gun) return from === 1 ? 0 : 1;
    if (this.mounts.length) {
      const index = this.mounts.findIndex(m => m.seat === from);
      for (let i = index + 1; i < this.mounts.length; i++) {
        if (this.mounts[i].seat !== 0) return this.mounts[i].seat;
      }
      return 0;
    }
    for (let i = 1; i < this.seats.length; i++) {
      const next = (from + i) % this.seats.length;
      if (!this.seats[next]) return next;
    }
    return from;
  }
  switchBlock(from: number) {
    const to = this.nextSeat(from), mate = this.seats[to];
    if (from === to || (mate && !mate.ai)) return 'Seat occupied';
    if (from !== 0 || mate?.ai && !mate.ai.passive) return '';
    if (this.spec.move === 'air' && this.alt > .5) {
      if (this.alt <= 3.5) return 'Climb higher or land before changing seats';
      return this.lift ? 'Release climb or descend to change seats' : '';
    }
    return Math.abs(this.speed) > 1.5 ? 'Stop before changing seats' : '';
  }
  seatRole(i: number) {
    if (this.mech) return 'Pilot';
    if (i === 1 && this.spec.gun) return 'Gunner';
    if (i !== 0) return this.mountAt(i)?.label ?? 'Passenger';
    const role = this.spec.move === 'air' ? 'Pilot' : this.spec.move === 'water' ? 'Helmsman' : 'Driver';
    return role + (this.spec.gun && !this.gunner ? ' and gunner' : '');
  }
  get passengers() { let n = 0; for (let i = 1; i < this.seats.length; i++) if (this.seats[i]) n++; return n; }
  get occupied() { return this.seats.some((s) => s); }
  freeSeat() { return this.seats.indexOf(null); }
}
