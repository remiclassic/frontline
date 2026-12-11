import { Vector3 } from 'three/webgpu';
import type { Soldier } from './Soldier';
import type { VehicleSpawn } from '../world/WorldBuilder';

export interface VehicleSpec {
  name: string; hp: number; hx: number; hz: number; height: number; maxSpeed: number; accel: number; turn: number; seats: number; ammo: number; bulletFactor: number; cargo: number;
  /** 0 unarmed, 1 autocannon, 2 tank cannon */ gun: 0 | 1 | 2;
  move: 'ground' | 'air' | 'water';
  /** health per second given to friendly soldiers close by */ heal: number;
  /** chase camera: distance behind, height above */ cam: [number, number];
  role: string;
}

export type VehicleType = 'rover' | 'apc' | 'truck' | 'atv' | 'medic' | 'tank' | 'heli' | 'boat';
const G = { gun: 0 as const, move: 'ground' as const, heal: 0 };
export const VEHICLE_SPECS: Record<VehicleType, VehicleSpec> = {
  rover: { ...G, name: 'Lynx Light Transport', role: 'Fast four-seat transport', hp: 320, hx: 1.05, hz: 2.2, height: 1.7, maxSpeed: 21, accel: 13, turn: 1.55, seats: 4, ammo: 0, bulletFactor: 0.3, cargo: 0, cam: [7.8, 2.4] },
  apc: { ...G, gun: 1, name: 'Warden Armored Vehicle', role: 'Armoured carrier with an autocannon', hp: 1100, hx: 1.5, hz: 3.1, height: 2.5, maxSpeed: 11.5, accel: 6.5, turn: 0.95, seats: 4, ammo: 60, bulletFactor: 0.03, cargo: 0, cam: [10.5, 3.4] },
  truck: { ...G, name: 'Mule Supply Truck', role: 'Carries supplies for outposts', hp: 520, hx: 1.25, hz: 3.3, height: 2.7, maxSpeed: 15.5, accel: 7.5, turn: 1.15, seats: 6, ammo: 0, bulletFactor: 0.2, cargo: 300, cam: [9.5, 3.2] },
  atv: { ...G, name: 'Dart Scout ATV', role: 'Very fast, two seats, no protection', hp: 170, hx: 0.7, hz: 1.25, height: 1.3, maxSpeed: 26, accel: 18, turn: 1.9, seats: 2, ammo: 0, bulletFactor: 0.45, cargo: 0, cam: [6.2, 2.0] },
  medic: { ...G, heal: 9, name: 'Haven Medical Transport', role: 'Heals and revives soldiers around it when parked', hp: 460, hx: 1.2, hz: 2.9, height: 2.5, maxSpeed: 17, accel: 8.5, turn: 1.25, seats: 5, ammo: 0, bulletFactor: 0.2, cargo: 0, cam: [9, 3.1] },
  tank: { ...G, gun: 2, name: 'Bastion Battle Tank', role: 'Heavy armour and a high-explosive cannon', hp: 2400, hx: 1.85, hz: 3.6, height: 2.6, maxSpeed: 9, accel: 4.6, turn: 0.8, seats: 3, ammo: 28, bulletFactor: 0, cargo: 0, cam: [12.5, 4.2] },
  heli: { ...G, move: 'air', name: 'Kestrel Transport Helicopter', role: 'Flies six soldiers anywhere', hp: 620, hx: 1.5, hz: 4.2, height: 3.0, maxSpeed: 34, accel: 12, turn: 1.3, seats: 6, ammo: 0, bulletFactor: 0.28, cargo: 0, cam: [15, 4.5] },
  boat: { ...G, gun: 1, move: 'water', name: 'Heron Patrol Boat', role: 'Armed boat for rivers and coasts', hp: 520, hx: 1.3, hz: 3.4, height: 2.0, maxSpeed: 17, accel: 7, turn: 1.1, seats: 4, ammo: 90, bulletFactor: 0.2, cargo: 0, cam: [11, 3.6] },
};

export interface VehicleAI { wait: number; goal: number; dx: number; dz: number; path: number[]; pi: number; repathT: number; stuckT: number; sx: number; sz: number; backT: number; backDir: number; fails: number; scanT: number; target: Soldier | null; aimT: number; burst: number; pauseT: number; holdT: number; /** supply-truck errand */ job?: 'fob' | 'supply'; tx?: number; tz?: number; /** helicopter on its way home for another load */ ret?: boolean; waits?: number; }

export class Vehicle {
  pos = new Vector3();
  yaw = 0;
  pitch = 0;
  roll = 0;
  speed = 0;
  steer = 0;
  throttle = 0;
  steerIn = 0;
  hp: number;
  alive = true;
  respawnT = 0;
  seats: (Soldier | null)[];
  turretYaw = 0;
  turretPitch = 0;
  ammo: number;
  cooldown = 0;
  wheelSpin = 0;
  spec: VehicleSpec;
  type: VehicleType;
  team: number;
  cargo = 0;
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

  constructor(public id: number, public home: VehicleSpawn) {
    this.type = home.type as VehicleType;
    this.team = home.team;
    this.spec = VEHICLE_SPECS[this.type];
    this.hp = this.spec.hp;
    this.ammo = this.spec.ammo;
    this.seats = new Array(this.spec.seats).fill(null);
    this.reset();
  }

  reset() {
    this.pos.set(this.home.x, 0, this.home.z);
    this.yaw = this.turretYaw = this.home.yaw;
    this.pitch = this.roll = this.speed = this.steer = this.turretPitch = 0;
    this.lift = this.alt = 0;
    if (this.convoy) { this.hp = this.spec.hp * 3; this.cargo = 0; }
    this.hp = this.spec.hp;
    this.ammo = this.spec.ammo;
    this.cargo = this.spec.cargo;
    this.idleT = 0;
    this.ai = null;
    this.alive = true;
    this.seats.fill(null);
  }

  get driver() { return this.seats[0]; }
  get occupied() { return this.seats.some((s) => s); }
  freeSeat() { return this.seats.indexOf(null); }
}
