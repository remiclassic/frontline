import { Vector3 } from 'three/webgpu';
import { EventBus } from '../core/Events';
import { clamp, rand, pick, damp } from '../core/math';
import { CLASSES, SOLDIER_NAMES, RESPAWN_TIME, DOWN_TIME, RADIO, RADIO2, DIFFICULTY, visibility, RALLY_USES, RALLY_COOLDOWN, FOB_COST, FOB_MAX_SUPPLY, FOB_SPAWN_COST, FOB_MAX, type ClassId, type BattleConfig } from '../config';
import { Terrain } from '../world/Terrain';
import { ColliderWorld, rayBox, raySphere, MAT_SAND, MAT_WOOD, type Collider, type RayHit } from '../world/Colliders';
import { NavGrid } from '../world/NavGrid';
import { MAP, HQ, OBJ_DEFS, MAP_HALF, WATER_Y, type ObjectiveDef } from '../world/Layout';
import type { VehicleSpawn } from '../world/WorldBuilder';
import { Soldier } from './Soldier';
import { Vehicle } from './Vehicle';
import { AIBrain, AISystem, type OrderType } from './AI';
import { Commander } from './Commander';
import { RULES, standardVerdict, type ModeRules, type ConvoyState, type SurvivalState } from './Modes';
import { DynamicWorld, type Door, type Pane } from '../world/Dynamic';
import { BattleEvents } from './Events';

export interface MatchOpts { playerTeam: number; playerClass: ClassId; training: boolean; battle: BattleConfig; }
export interface Objective { idx: number; defIdx: number; def: ObjectiveDef; owner: number; control: number; n: number[]; contested: boolean; }
export interface TraceResult { t: number; type: 'none' | 'world' | 'ground' | 'water' | 'soldier' | 'vehicle'; soldier: Soldier | null; vehicle: Vehicle | null; head: boolean; mat: number; nx: number; ny: number; nz: number; }
export interface Grenade { id: number; pos: Vector3; vel: Vector3; fuse: number; owner: Soldier; rest: boolean; smoke: boolean; }
export interface SmokeCloud { id: number; x: number; y: number; z: number; r: number; life: number; }
export interface Rally { id: number; team: number; x: number; y: number; z: number; uses: number; }
export interface Fob { id: number; team: number; x: number; y: number; z: number; yaw: number; supplies: number; hp: number; capT: number; cols: Collider[]; }
export interface Sandbag { id: number; x: number; y: number; z: number; yaw: number; col: Collider; owner: Soldier; }
export interface AmmoBox { id: number; x: number; y: number; z: number; team: number; life: number; tick: number; }
export interface SpawnPoint { key: string; kind: 'hq' | 'obj' | 'rally' | 'fob'; name: string; note: string; x: number; z: number; ok: boolean; obj: number; }
export interface SquadOrder { type: OrderType; x: number; z: number; obj: number; }

const _hit: RayHit = { t: 0, nx: 0, ny: 1, nz: 0, mat: 0 };
const _box: Collider = { kind: 0, x: 0, z: 0, hx: 0, hz: 0, c: 1, s: 0, r: 0, y0: 0, y1: 0, mat: 2, stamp: 0, bx0: 0, bx1: 0, bz0: 0, bz1: 0 };
const _p = { x: 0, z: 0 };

/** Authoritative match simulation: rules, combat resolution, entities. Emits events; never touches the scene. */
export class Match {
  ev = new EventBus();
  time = 0;
  duration: number;
  tickets: number[];
  ticketsStart: number;
  battle: BattleConfig;
  /** AI sight multiplier from weather and time of day */
  vis = 1;
  smokes: SmokeCloud[] = [];
  rally: Rally | null = null;
  rallyCd = 0;
  fobs: Fob[] = [];
  private ffShooter: Soldier | null = null;
  over = false;
  commanders: Commander[] = [];
  /** the rules of the game mode being played */
  mode: ModeRules = RULES.conquest;
  /** objective indices ordered from the west headquarters to the east one */
  chain: number[] = [];
  /** teams whose reinforcements are not counted */
  unlimited = [false, false];
  endReason = '';
  convoy: ConvoyState | null = null;
  survival: SurvivalState | null = null;
  /** dynamic battlefield events (secondary objectives), when enabled */
  events: BattleEvents | null = null;
  /** time spent in the last AI update (ms), for the benchmark and debug overlay */
  aiMs = 0;
  winner = -1;
  soldiers: Soldier[] = [];
  teams: Soldier[][] = [[], []];
  player!: Soldier;
  squad: Soldier[] = [];
  vehicles: Vehicle[] = [];
  objectives: Objective[] = [];
  grenades: Grenade[] = [];
  sandbags: Sandbag[] = [];
  ammoBoxes: AmmoBox[] = [];
  order: SquadOrder = { type: 'none', x: 0, z: 0, obj: -1 };
  ai: AISystem;
  trace_ = {} as TraceResult;
  private nextId = 1;
  private auraT = 0;
  private radioT = [0, 0];

  constructor(public terrain: Terrain, public col: ColliderWorld, public nav: NavGrid, public opts: MatchOpts, spawns: VehicleSpawn[], public dyn: DynamicWorld = new DynamicWorld()) {
    if (dyn.reset(col)) nav.bakeVehicleGrid(col.all, (x, z) => terrain.heightAt(x, z));
    const bc = this.battle = opts.battle;
    this.duration = bc.minutes * 60;
    this.ticketsStart = bc.tickets;
    this.tickets = [bc.tickets, bc.tickets];
    this.vis = opts.training ? 1 : visibility(bc);
    const diff = DIFFICULTY[bc.difficulty];
    const names = [...SOLDIER_NAMES].sort(() => Math.random() - 0.5);
    let ni = 0;
    const squadPlan: ClassId[][] = [
      ['rifleman', 'medic', 'support', 'engineer'],
      ['rifleman', 'medic', 'support', 'rifleman'],
      ['rifleman', 'medic', 'support', 'engineer'],
    ];
    for (let team = 0; team < 2; team++) {
      const size = opts.training && team !== opts.playerTeam ? 8 : opts.training ? 4 : bc.teamSize;
      for (let i = 0; i < size; i++) {
        const sq = Math.floor(i / 4);
        let cls = squadPlan[sq % 3][i % 4];
        const isPlayer = team === opts.playerTeam && i === 0;
        if (team === opts.playerTeam && sq === 0) {
          const mates: ClassId[] = opts.playerClass === 'medic' ? ['rifleman', 'support', 'engineer'] : opts.playerClass === 'support' ? ['medic', 'rifleman', 'engineer'] : ['medic', 'support', opts.playerClass === 'rifleman' ? 'engineer' : 'rifleman'];
          cls = isPlayer ? opts.playerClass : mates[i - 1];
        }
        const s = new Soldier(this.nextId++, isPlayer ? 'You' : names[ni++ % names.length], team, cls);
        s.squad = sq;
        s.isPlayer = isPlayer;
        if (isPlayer) this.player = s;
        else {
          s.ai = new AIBrain();
          s.ai.passive = opts.training && team !== opts.playerTeam;
          if (team !== opts.playerTeam) { s.ai.aimMul = diff.aim; s.ai.reactMul = diff.react; }
          s.respawnT = rand(0, 1.5);
        }
        this.soldiers.push(s);
        this.teams[team].push(s);
      }
    }
    this.squad = this.teams[opts.playerTeam].filter((s) => s.squad === 0);
    const mode = opts.training ? 'conquest' : bc.mode;
    this.mode = RULES[mode] ?? RULES.conquest;
    for (const { defIdx, owner: own } of this.mode.objectives(this)) {
      const def = OBJ_DEFS[defIdx], owner = opts.training ? -1 : own;
      this.objectives.push({ idx: this.objectives.length, defIdx, def, owner, control: owner === 0 ? -1 : owner === 1 ? 1 : 0, n: [0, 0], contested: false });
    }
    this.chain = this.objectives.map((o) => o.idx).sort((a, b) => Math.hypot(this.objectives[a].def.x - HQ[0].x, this.objectives[a].def.z - HQ[0].z) - Math.hypot(this.objectives[b].def.x - HQ[0].x, this.objectives[b].def.z - HQ[0].z));
    for (const sp of spawns) {
      if (!opts.training && !bc.vehicles) break;
      const v = new Vehicle(this.nextId++, sp);
      v.pos.y = this.homeY(v);
      if (sp.team === opts.playerTeam && sp.type === 'rover' && !this.vehicles.some((q) => q.reserved)) v.reserved = true;
      this.vehicles.push(v);
    }
    if (!bc.respawn && !opts.training) this.ticketsStart = bc.teamSize;
    this.ai = new AISystem(this);
    if (!opts.training) this.commanders = [new Commander(this, 0), new Commander(this, 1)];
    if (!opts.training && bc.events) this.events = new BattleEvents(this);
    if (opts.training) { this.duration = Infinity; }
    else this.mode.setup?.(this);
    // squad follows the player by default
    for (const s of this.squad) if (s.ai) s.ai.order = 'follow';
    this.order.type = 'follow';
  }

  // ------------------------------------------------------------------ queries

  groundAt(x: number, z: number, feetY: number) {
    return Math.max(this.terrain.heightAt(x, z), this.col.groundTop(x, z, feetY));
  }

  enemiesOf(team: number) { return this.teams[1 - team]; }

  /** Extra points of interest for the HUD and the map: the convoy, the current battlefield event. */
  points(): { x: number; y: number; z: number; label: string; kind: 'event' | 'convoy' }[] {
    const out: { x: number; y: number; z: number; label: string; kind: 'event' | 'convoy' }[] = [];
    const e = this.events?.active;
    if (e) out.push({ x: e.x, y: this.terrain.heightAt(e.x, e.z) + 3.5, z: e.z, label: e.title, kind: 'event' });
    const c = this.convoy;
    if (c && c.truck) out.push({ x: c.truck.pos.x, y: c.truck.pos.y + 4.5, z: c.truck.pos.z, label: 'Convoy', kind: 'convoy' });
    return out;
  }

  spawnPoints(team: number): SpawnPoint[] {
    const out: SpawnPoint[] = [{ key: 'hq', kind: 'hq', name: 'Headquarters', note: 'Always available · vehicles', x: HQ[team].x, z: HQ[team].z, ok: true, obj: -1 }];
    for (const o of this.objectives) {
      if (o.owner === team) out.push({ key: 'o' + o.idx, kind: 'obj', name: o.def.name, note: 'Forward spawn', x: o.def.x, z: o.def.z, ok: !o.contested && o.n[1 - team] === 0, obj: o.idx });
    }
    for (const f of this.fobs) {
      if (f.team !== team) continue;
      out.push({ key: 'fob' + f.id, kind: 'fob', name: 'Outpost', note: `${Math.round(f.supplies)} supplies`, x: f.x, z: f.z, ok: f.supplies >= FOB_SPAWN_COST && !this.enemyNear(team, f.x, f.z, 30), obj: -1 });
    }
    const r = this.rally;
    if (r && r.team === team) out.push({ key: 'rally', kind: 'rally', name: 'Squad rally point', note: `${r.uses} deployments left`, x: r.x, z: r.z, ok: !this.enemyNear(team, r.x, r.z, 25), obj: -1 });
    return out;
  }

  enemyNear(team: number, x: number, z: number, r: number) {
    for (const s of this.teams[1 - team]) {
      if (s.state !== 'alive') continue;
      const dx = s.pos.x - x, dz = s.pos.z - z;
      if (dx * dx + dz * dz < r * r) return true;
    }
    return false;
  }

  /** Bearing word from a to b, e.g. "north-east". */
  bearing(ax: number, az: number, bx: number, bz: number) {
    const a = Math.atan2(bx - ax, -(bz - az));
    const names = ['north', 'north-east', 'east', 'south-east', 'south', 'south-west', 'west', 'north-west'];
    return names[((Math.round(a / (Math.PI / 4)) % 8) + 8) % 8];
  }

  radio(team: number, speaker: Soldier | null, bank: string[], vars: Record<string, string> = {}, force = false) {
    if (team !== this.player.team) return;
    if (!force && this.time < this.radioT[team]) return;
    this.radioT[team] = this.time + 5;
    let text = pick(bank);
    for (const k in vars) text = text.replace('{' + k + '}', vars[k]);
    this.ev.emit('radio', { name: speaker ? speaker.name : 'Command', text });
  }

  // ------------------------------------------------------------------ spawning

  spawn(s: Soldier, key: string) {
    const pts = this.spawnPoints(s.team);
    const pt = pts.find((p) => p.key === key && p.ok) ?? pts[0];
    let x = pt.x, z = pt.z;
    const sg = s.team === 0 ? 1 : -1;
    for (let i = 0; i < 12; i++) {
      if (pt.kind === 'hq') { x = pt.x + sg * rand(2, 12); z = pt.z + rand(-7, 7); }
      else { const a = rand(0, 6.28), r = pt.kind === 'obj' ? rand(4, 13) : rand(2.5, 6); x = pt.x + Math.cos(a) * r; z = pt.z + Math.sin(a) * r; }
      if (!this.nav.isBlocked(x, z)) break;
    }
    _p.x = x; _p.z = z;
    const y = this.terrain.heightAt(x, z);
    this.col.resolveCircle(_p, 0.45, y, 1.7);
    s.pos.set(_p.x, this.terrain.heightAt(_p.x, _p.z), _p.z);
    s.yaw = Math.atan2(-(0 - s.pos.x), -(0 - s.pos.z)) + rand(-0.3, 0.3);
    s.pitch = 0;
    s.hp = 100;
    s.state = 'alive';
    s.crouch = false; s.prone = false; s.lean = 0; s.climbing = false;
    s.vehicle = null; s.seat = -1;
    s.reviveProg = 0; s.reviver = null;
    s.lastHurtT = -99;
    s.equip();
    if (s.spawnCount > 0 && !this.opts.training && this.battle.respawn) this.tickets[s.team] = Math.max(0, this.tickets[s.team] - this.mode.spawnCost(this, s.team));
    if (pt.kind === 'rally' && this.rally) {
      this.rally.uses--;
      if (!s.isPlayer) this.lead(20, 'Squad deployed on rally');
      if (this.rally.uses <= 0) this.removeRally(false);
    } else if (pt.kind === 'fob') {
      const f = this.fobs.find((q) => 'fob' + q.id === pt.key);
      if (f) f.supplies = Math.max(0, f.supplies - FOB_SPAWN_COST);
    }
    s.spawnCount++;
    if (s.ai) s.ai.onSpawn(this.time);
    this.ev.emit('spawn', s);
  }

  // ------------------------------------------------------------------ combat

  /** Hitscan against world, terrain, water, enemy soldiers and vehicles. dir must be normalised. */
  trace(team: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, ignore: Vehicle | null): TraceResult {
    const r = this.trace_;
    r.t = maxDist; r.type = 'none'; r.soldier = null; r.vehicle = null; r.head = false; r.mat = 0; r.nx = 0; r.ny = 1; r.nz = 0;
    if (this.col.raycast(ox, oy, oz, dx, dy, dz, r.t, _hit)) { r.t = _hit.t; r.type = 'world'; r.mat = _hit.mat; r.nx = _hit.nx; r.ny = _hit.ny; r.nz = _hit.nz; }
    const tt = this.terrain.raycast(ox, oy, oz, dx, dy, dz, r.t);
    if (tt < r.t) { r.t = tt; r.type = 'ground'; r.nx = 0; r.ny = 1; r.nz = 0; }
    if (dy < -1e-4 && oy > WATER_Y) {
      const tw = (WATER_Y - oy) / dy;
      if (tw < r.t && this.terrain.heightAt(ox + dx * tw, oz + dz * tw) < WATER_Y) { r.t = tw; r.type = 'water'; r.nx = 0; r.ny = 1; r.nz = 0; }
    }
    const enemies = this.battle.friendlyFire && this.ffShooter ? this.soldiers : this.teams[1 - team];
    for (let i = 0; i < enemies.length; i++) {
      const s = enemies[i];
      if (s.state !== 'alive' || s.vehicle || s === this.ffShooter) continue;
      const vx = s.pos.x - ox, vy = s.pos.y + 0.9 - oy, vz = s.pos.z - oz;
      const proj = vx * dx + vy * dy + vz * dz;
      if (proj < -1 || proj > r.t + 1) continue;
      if (vx * vx + vy * vy + vz * vz - proj * proj > 2.2) continue;
      if (s.prone) {
        // lying down: a low, long target
        const hx = -Math.sin(s.yaw), hz = -Math.cos(s.yaw);
        let tp = raySphere(ox, oy, oz, dx, dy, dz, s.pos.x + hx * 0.55, s.pos.y + 0.3, s.pos.z + hz * 0.55, 0.19);
        const hd = tp < 1e29;
        const tb2 = Math.min(raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, s.pos.y + 0.24, s.pos.z, 0.28), raySphere(ox, oy, oz, dx, dy, dz, s.pos.x - hx * 0.6, s.pos.y + 0.2, s.pos.z - hz * 0.6, 0.26));
        let head2 = hd;
        if (tb2 < tp) { tp = tb2; head2 = false; }
        if (tp < r.t) { r.t = tp; r.type = 'soldier'; r.soldier = s; r.head = head2; r.vehicle = null; }
        continue;
      }
      const cr = s.crouch;
      let th = raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, s.pos.y + (cr ? 1.12 : 1.66), s.pos.z, 0.2);
      let head = th < 1e29;
      let tb = raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, s.pos.y + (cr ? 0.78 : 1.22), s.pos.z, 0.36);
      tb = Math.min(tb, raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, s.pos.y + (cr ? 0.4 : 0.78), s.pos.z, 0.34));
      if (!cr) tb = Math.min(tb, raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, s.pos.y + 0.32, s.pos.z, 0.3));
      if (tb < th) { th = tb; head = false; }
      if (th < r.t) { r.t = th; r.type = 'soldier'; r.soldier = s; r.head = head; r.vehicle = null; }
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === ignore) continue;
      const vx = v.pos.x - ox, vz = v.pos.z - oz;
      const proj = vx * dx + vz * dz;
      if (proj < -5 || proj > r.t + 5) continue;
      _box.x = v.pos.x; _box.z = v.pos.z; _box.hx = v.spec.hx; _box.hz = v.spec.hz;
      _box.c = Math.cos(v.yaw); _box.s = Math.sin(v.yaw); _box.y0 = v.pos.y + 0.3; _box.y1 = v.pos.y + v.spec.height;
      const tv = rayBox(_box, ox, oy, oz, dx, dy, dz, r.t, _hit);
      if (tv < r.t) { r.t = tv; r.type = 'vehicle'; r.vehicle = v; r.soldier = null; r.mat = 2; r.nx = _hit.nx; r.ny = _hit.ny; r.nz = _hit.nz; }
    }
    return r;
  }

  /** Fire the soldier's current gun along dir. Caller has verified readiness. */
  fireGun(s: Soldier, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) {
    const slot = s.slot, def = slot.def;
    slot.ammo--;
    s.cooldown = 60 / def.rpm;
    s.lastShotT = this.time;
    this.ffShooter = s;
    const r = this.trace(s.team, ox, oy, oz, dx, dy, dz, 450, s.vehicle);
    this.ffShooter = null;
    this.shatter(ox, oy, oz, dx, dy, dz, r.t);
    let dmg = def.dmg;
    if (r.t > def.range) dmg *= Math.max(0.45, 1 - (r.t - def.range) / 180);
    if (r.type === 'soldier') {
      const tg = r.soldier!;
      let mul = r.head ? 1.9 : 1;
      if (!s.isPlayer) mul *= tg.isPlayer ? 0.5 * DIFFICULTY[this.battle.difficulty].dmg : 0.75;
      if (tg.team === s.team) mul *= 0.4;
      const killed = this.damage(tg, dmg * mul, s, r.head, false, def.name);
      this.ev.emit('hit', { attacker: s, target: tg, head: r.head, killed });
    } else if (r.type === 'vehicle') {
      const v = r.vehicle!;
      if (v.alive && v.team !== s.team) { this.damageVehicle(v, dmg * v.spec.bulletFactor, s); this.ev.emit('hit', { attacker: s, vehicle: v, head: false, killed: false }); }
    }
    this.ev.emit('shot', { s, def, ox, oy, oz, ex: ox + dx * r.t, ey: oy + dy * r.t, ez: oz + dz * r.t, type: r.type, mat: r.mat, nx: r.nx, ny: r.ny, nz: r.nz, cannon: false });
  }

  fireCannon(v: Vehicle, shooter: Soldier) {
    if (v.cooldown > 0 || v.ammo <= 0 || !v.alive) return false;
    const big = v.spec.gun === 2;
    const len = big ? 4.9 : v.type === 'boat' ? 1.6 : 2.9, mh = big ? 1.95 : v.type === 'boat' ? 1.3 : 2.45, wname = big ? 'Tank Cannon' : 'Autocannon';
    v.cooldown = big ? 3.3 : 0.38;
    v.ammo--;
    const cp = Math.cos(v.turretPitch);
    const dx = -Math.sin(v.turretYaw) * cp, dy = Math.sin(v.turretPitch), dz = -Math.cos(v.turretYaw) * cp;
    const ox = v.pos.x + dx * len, oy = v.pos.y + mh + dy * len, oz = v.pos.z + dz * len;
    this.ffShooter = shooter;
    const r = this.trace(shooter.team, ox, oy, oz, dx, dy, dz, 420, v);
    this.ffShooter = null;
    const ex = ox + dx * r.t, ey = oy + dy * r.t, ez = oz + dz * r.t;
    shooter.lastShotT = this.time;
    this.ev.emit('shot', { s: shooter, def: null, ox, oy, oz, ex, ey, ez, type: r.type, mat: r.mat, nx: r.nx, ny: r.ny, nz: r.nz, cannon: true, big });
    if (r.type !== 'none') {
      if (r.type === 'soldier') this.damage(r.soldier!, big ? 400 : 160, shooter, false, true, wname);
      if (r.type === 'vehicle' && r.vehicle!.team !== shooter.team) this.damageVehicle(r.vehicle!, big ? 950 : 190, shooter);
      this.explode(ex - dx * 0.2, ey - dy * 0.2 + 0.1, ez - dz * 0.2, big ? 7.5 : 4.6, big ? 230 : 90, shooter, wname, false);
    }
    return true;
  }

  /** Apply damage. Returns true when the target went down or died. */
  damage(t: Soldier, amount: number, attacker: Soldier | null, head = false, explosive = false, weapon = ''): boolean {
    if (t.state !== 'alive') return false;
    t.hp -= amount;
    t.lastHurtT = this.time;
    if (attacker) { t.hurtX = attacker.pos.x; t.hurtZ = attacker.pos.z; t.lastAttacker = attacker; }
    this.ev.emit('hurt', { target: t, amount, attacker });
    if (t.hp > 0) return false;
    t.hp = 0;
    if (attacker && attacker !== t && attacker.team !== t.team) {
      attacker.kills++;
      attacker.score += head ? 125 : 100;
      if (attacker.ai && Math.random() < 0.25) this.radio(attacker.team, attacker, RADIO.kill);
      if (attacker.ai && attacker.team === this.player.team && attacker.squad === this.player.squad && this.order.type !== 'none' && this.player.state === 'alive') this.lead(10, '');
    } else if (attacker && attacker !== t && attacker.team === t.team) attacker.score -= 100;
    this.ev.emit('kill', { attacker, target: t, weapon, head });
    const instant = explosive || this.opts.training || (head && Math.random() < 0.55) || !!t.vehicle;
    if (instant) this.kill(t);
    else {
      t.state = 'down';
      t.downT = DOWN_TIME;
      t.reviveProg = 0;
      t.reviver = null;
      if (t.ai && Math.random() < 0.6) this.radio(t.team, t, RADIO.down);
      this.ev.emit('down', { target: t, attacker });
    }
    return true;
  }

  kill(t: Soldier) {
    if (t.state === 'dead') return;
    if (t.vehicle) this.exitVehicle(t, true);
    t.state = 'dead';
    t.deadT = 0;
    t.deaths++;
    t.hp = 0;
    t.respawnT = this.opts.training ? 4 : !this.battle.respawn ? Infinity : RESPAWN_TIME + (t.isPlayer ? 0 : rand(0, 5));
    this.ev.emit('dead', { target: t });
  }

  revive(t: Soldier, by: Soldier) {
    if (t.state !== 'down') return;
    t.state = 'alive';
    t.hp = by.cls === 'medic' ? 70 : 40;
    t.reviveProg = 0; t.reviver = null;
    t.lastHurtT = this.time;
    by.revives++;
    by.score += 75;
    if (t.ai) t.ai.onSpawn(this.time - 5);
    if (t.isPlayer) this.radio(t.team, by, RADIO.revived, {}, true);
    this.ev.emit('revive', { target: t, by });
  }

  damageVehicle(v: Vehicle, amount: number, attacker: Soldier | null) {
    if (!v.alive) return;
    v.hp -= amount;
    if (v.hp > 0) return;
    v.hp = 0;
    v.alive = false;
    v.respawnT = 50;
    v.speed = 0;
    for (const s of v.seats) {
      if (!s) continue;
      if (attacker && attacker.team !== s.team) { attacker.kills++; attacker.score += 100; }
      this.ev.emit('kill', { attacker, target: s, weapon: 'Vehicle destroyed', head: false });
      this.kill(s);
    }
    v.seats.fill(null);
    if (attacker) attacker.score += 150;
    this.ev.emit('vehicleDestroyed', v);
    this.ev.emit('explosion', { x: v.pos.x, y: v.pos.y + 1, z: v.pos.z, r: 7, big: true });
  }

  explode(x: number, y: number, z: number, radius: number, dmg: number, owner: Soldier | null, weapon: string, selfDamage = true) {
    this.ev.emit('explosion', { x, y, z, r: radius, big: radius > 6 });
    for (const s of this.soldiers) {
      if (s.state === 'dead' || s.vehicle) continue;
      const friendly = owner ? s.team === owner.team : false;
      if (friendly && !this.battle.friendlyFire && !(s === owner && selfDamage)) continue;
      if (s === owner && !selfDamage) continue;
      const dx = s.pos.x - x, dy = s.pos.y + 0.9 - y, dz = s.pos.z - z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      if (d > radius) continue;
      if (s.state === 'down') { if (d < radius * 0.5) this.kill(s); continue; }
      let k = 1 - d / radius;
      if (d > 1 && this.col.raycast(x, y + 0.3, z, dx / d, dy / d, dz / d, d - 0.4, _hit)) k *= 0.3;
      let amount = dmg * (0.25 + k);
      if (s === owner) amount *= 0.6;
      if (owner && owner.ai && s.isPlayer) amount *= 0.6;
      const killed = this.damage(s, amount, owner, false, amount > 130, weapon);
      if (owner && owner !== s) this.ev.emit('hit', { attacker: owner, target: s, head: false, killed });
    }
    for (const p of this.dyn.panes) if (!p.broken && Math.hypot(p.x - x, p.y - y, p.z - z) < radius * 1.6) this.breakPane(p);
    for (const b of this.dyn.breakables) if (b.alive && Math.hypot(b.x - x, b.y + 0.5 - y, b.z - z) < radius * 0.75 + b.len * 0.4) this.breakProp(b);
    for (const v of this.vehicles) {
      if (!v.alive || (owner && v.team === owner.team)) continue;
      const d = Math.hypot(v.pos.x - x, v.pos.y + 1 - y, v.pos.z - z);
      if (d < radius + 2) this.damageVehicle(v, dmg * 2.4 * (1 - d / (radius + 2.5)), owner);
    }
    for (let i = this.fobs.length - 1; i >= 0; i--) {
      const f = this.fobs[i];
      if (owner && f.team === owner.team) continue;
      const d = Math.hypot(f.x - x, f.z - z);
      if (d < radius + 1.5) { f.hp -= dmg * 1.6 * (1 - d / (radius + 2)); if (f.hp <= 0) this.destroyFob(f, owner); }
    }
  }

  // ------------------------------------------------------------------ doors, glass, breakable props

  private _panes: Pane[] = [];
  private shatter(ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, t: number) {
    if (!this.dyn.panes.length) return;
    this._panes.length = 0;
    this.dyn.shoot(ox, oy, oz, dx, dy, dz, t, this._panes);
    for (const p of this._panes) this.breakPane(p);
  }
  breakPane(p: Pane) {
    if (p.broken) return;
    p.broken = true;
    this.ev.emit('paneBreak', p);
  }
  breakProp(b: import('../world/Dynamic').Breakable) {
    if (!b.alive) return;
    this.dyn.destroy(this.col, b);
    this.ev.emit('propBreak', b);
  }
  doorNear(x: number, z: number, r: number): Door | null {
    let best: Door | null = null, bd = r;
    for (const d of this.dyn.doors) { const q = Math.hypot(d.x - x, d.z - z); if (q < bd) { bd = q; best = d; } }
    return best;
  }
  /** Open or close a door. A door will not close on somebody standing in the doorway. */
  toggleDoor(d: Door, by: Soldier | null): boolean {
    if (d.open) for (const s of this.soldiers) if (s.state !== 'dead' && !s.vehicle && Math.hypot(s.pos.x - d.x, s.pos.z - d.z) < 0.75) return false;
    this.dyn.setDoor(this.col, d, !d.open);
    d.autoT = 0;
    this.ev.emit('door', { d, by });
    return true;
  }
  private doorT = 0;
  private navT = 0;
  private updateDynamic(dt: number) {
    const dyn = this.dyn;
    for (const d of dyn.doors) d.swing += ((d.open ? 1 : 0) - d.swing) * Math.min(1, dt * 7);
    this.doorT -= dt;
    if (this.doorT <= 0 && dyn.doors.length) {
      this.doorT = 0.2;
      // AI soldiers push doors open as they reach them, and the door swings shut behind them a little later
      for (const d of dyn.doors) {
        let near = false;
        for (const s of this.soldiers) { if (!s.ai || s.state !== 'alive' || s.vehicle) continue; const q = (s.pos.x - d.x) ** 2 + (s.pos.z - d.z) ** 2; if (q < 2.9) { near = true; break; } }
        if (near && !d.open) { this.dyn.setDoor(this.col, d, true); d.autoT = this.time + 5; this.ev.emit('door', { d, by: null }); }
        else if (near && d.autoT) d.autoT = this.time + 5;
        else if (!near && d.open && d.autoT && this.time > d.autoT) { if (this.toggleDoor(d, null)) d.autoT = 0; else d.autoT = this.time + 2; }
      }
    }
    // vehicles flatten fences and knock barrels aside
    for (const v of this.vehicles) {
      if (!v.alive || Math.abs(v.speed) < 3) continue;
      const reach = v.spec.hz + 1.2;
      for (const b of dyn.breakables) {
        if (!b.alive) continue;
        const ex = b.x - v.pos.x, ez = b.z - v.pos.z;
        if (ex * ex + ez * ez > (reach + b.len) ** 2 || Math.abs(b.y - v.pos.y) > 2.5) continue;
        const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
        if (Math.abs(ex * fx + ez * fz) < v.spec.hz + 0.9 && Math.abs(ex * fz - ez * fx) < v.spec.hx + 0.4 + b.len * 0.5) { this.breakProp(b); v.speed *= b.kind === 'fence' ? 0.93 : 0.85; }
      }
    }
    // routes are re-planned shortly after the battlefield changes
    if (dyn.navDirty) { this.navT += dt; if (this.navT > 0.6) { this.navT = 0; dyn.navDirty = false; this.nav.bakeVehicleGrid(this.col.all, (x, z) => this.terrain.heightAt(x, z)); this.ev.emit('navChanged'); } }
  }

  throwGrenade(s: Soldier, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, speed: number, smoke = false) {
    this.grenades.push({ id: this.nextId++, pos: new Vector3(ox, oy, oz), vel: new Vector3(dx * speed, dy * speed, dz * speed), fuse: smoke ? 1.8 : 2.7, owner: s, rest: false, smoke });
    this.ev.emit('grenade', { s });
    if (s.ai && Math.random() < 0.5) this.radio(s.team, s, smoke ? RADIO2.smoke : RADIO.nade);
  }

  private updateGrenades(dt: number) {
    for (let i = this.grenades.length - 1; i >= 0; i--) {
      const g = this.grenades[i];
      g.fuse -= dt;
      if (g.fuse <= 0) {
        this.grenades.splice(i, 1);
        if (g.smoke) {
          const c: SmokeCloud = { id: this.nextId++, x: g.pos.x, y: g.pos.y + 1.4, z: g.pos.z, r: 8.5, life: 22 };
          this.smokes.push(c);
          this.ev.emit('smoke', c);
        } else this.explode(g.pos.x, g.pos.y + 0.2, g.pos.z, 9, 150, g.owner, 'Frag Grenade');
        continue;
      }
      if (g.rest) continue;
      g.vel.y -= 17 * dt;
      const sp = g.vel.length();
      const step = sp * dt;
      if (step > 1e-4) {
        const dx = g.vel.x / sp, dy = g.vel.y / sp, dz = g.vel.z / sp;
        if (this.col.raycast(g.pos.x, g.pos.y, g.pos.z, dx, dy, dz, step + 0.1, _hit)) {
          const vn = g.vel.x * _hit.nx + g.vel.y * _hit.ny + g.vel.z * _hit.nz;
          g.pos.x += dx * Math.max(0, _hit.t - 0.1); g.pos.y += dy * Math.max(0, _hit.t - 0.1); g.pos.z += dz * Math.max(0, _hit.t - 0.1);
          g.vel.x = (g.vel.x - 1.45 * vn * _hit.nx) * 0.7; g.vel.y = (g.vel.y - 1.45 * vn * _hit.ny) * 0.7; g.vel.z = (g.vel.z - 1.45 * vn * _hit.nz) * 0.7;
          this.ev.emit('bounce', g);
        } else g.pos.addScaledVector(g.vel, dt);
      }
      const gy = this.terrain.heightAt(g.pos.x, g.pos.z) + 0.08;
      if (g.pos.y < gy) {
        g.pos.y = gy;
        if (g.vel.y < -2) this.ev.emit('bounce', g);
        g.vel.y = g.vel.y < -1.5 ? -g.vel.y * 0.32 : 0;
        g.vel.x *= 0.62; g.vel.z *= 0.62;
        if (g.vel.lengthSq() < 0.3) g.rest = true;
      }
    }
  }

  // ------------------------------------------------------------------ deployables

  placeSandbag(s: Soldier, x: number, z: number, yaw: number) {
    const mine = this.sandbags.filter((b) => b.owner === s);
    if (mine.length >= 3) this.removeSandbag(mine[0]);
    const y = this.terrain.heightAt(x, z);
    const col = this.col.addBox(x, z, 1.5, 0.4, yaw, y - 0.3, y + 1.05, MAT_SAND);
    const b: Sandbag = { id: this.nextId++, x, y, z, yaw, col, owner: s };
    this.sandbags.push(b);
    this.ev.emit('sandbagAdd', b);
  }
  removeSandbag(b: Sandbag) {
    const i = this.sandbags.indexOf(b);
    if (i < 0) return;
    this.sandbags.splice(i, 1);
    this.col.remove(b.col);
    this.ev.emit('sandbagRemove', b);
  }
  dropAmmoBox(s: Soldier, x: number, z: number) {
    const b: AmmoBox = { id: this.nextId++, x, y: this.terrain.heightAt(x, z), z, team: s.team, life: 75, tick: 0.5 };
    this.ammoBoxes.push(b);
    this.ev.emit('ammoAdd', b);
  }
  /** Is the segment a→b obscured by a smoke cloud? */
  smoked(ax: number, ay: number, az: number, bx: number, by: number, bz: number) {
    for (const c of this.smokes) {
      if (c.life < 1.5) continue;
      const dx = bx - ax, dy = by - ay, dz = bz - az;
      const l2 = dx * dx + dy * dy + dz * dz || 1;
      const t = clamp(((c.x - ax) * dx + (c.y - ay) * dy + (c.z - az) * dz) / l2, 0, 1);
      const px = ax + dx * t - c.x, py = ay + dy * t - c.y, pz = az + dz * t - c.z;
      if (px * px + py * py + pz * pz < c.r * c.r * 0.72) return true;
    }
    return false;
  }

  /** Award squad-leadership points to the player. */
  lead(points: number, label: string) {
    const p = this.player;
    p.leadership += points; p.score += points;
    if (label) this.ev.emit('award', { points, label });
  }
  notice(text: string, good = false) { this.ev.emit('notice', { text, good }); }

  /** Squad leader places a rally point: a temporary spawn for the squad. Returns '' or the reason it failed. */
  placeRally(s: Soldier): string {
    if (this.rallyCd > 0) return `Rally point ready in ${Math.ceil(this.rallyCd)}s`;
    if (!this.battle.respawn && !this.opts.training) return 'No respawns in this battle';
    let mates = 0;
    for (const m of this.squad) if (m !== s && m.state === 'alive' && m.dist2(s) < 20 * 20) mates++;
    if (mates < 1) return 'Need a squadmate within 20 m';
    if (this.enemyNear(s.team, s.pos.x, s.pos.z, 40)) return 'Enemies too close';
    if (this.nav.isBlocked(s.pos.x, s.pos.z)) return 'No room here';
    if (this.rally) this.removeRally(false);
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    const x = s.pos.x + fx * 1.6, z = s.pos.z + fz * 1.6;
    this.rally = { id: this.nextId++, team: s.team, x, y: this.terrain.heightAt(x, z), z, uses: RALLY_USES };
    this.rallyCd = RALLY_COOLDOWN;
    this.lead(50, 'Rally point placed');
    const sp = this.squad.find((m) => m.ai && m.state === 'alive') ?? null;
    this.radio(s.team, sp, RADIO2.rally, {}, true);
    this.ev.emit('rallyAdd', this.rally);
    return '';
  }
  removeRally(overrun: boolean) {
    const r = this.rally;
    if (!r) return;
    this.rally = null;
    if (overrun) this.radio(r.team, null, RADIO2.rallyLost, {}, true);
    this.ev.emit('rallyRemove', r);
  }

  /** Nearest friendly supply truck carrying at least `need` supplies. */
  supplyTruck(team: number, x: number, z: number, need: number, range = 25): Vehicle | null {
    let best: Vehicle | null = null, bd = range * range;
    for (const v of this.vehicles) {
      if (!v.alive || v.team !== team || v.type !== 'truck' || v.convoy || v.cargo < need) continue;
      const d = (v.pos.x - x) ** 2 + (v.pos.z - z) ** 2;
      if (d < bd) { bd = d; best = v; }
    }
    return best;
  }
  fobNear(team: number, x: number, z: number, range: number): Fob | null {
    for (const f of this.fobs) if (f.team === team && Math.hypot(f.x - x, f.z - z) < range) return f;
    return null;
  }

  /** Build an outpost from a nearby supply truck. Returns '' or the reason it failed. */
  buildFob(s: Soldier): string {
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    const x = s.pos.x + fx * 4.5, z = s.pos.z + fz * 4.5;
    const truck = this.supplyTruck(s.team, s.pos.x, s.pos.z, FOB_COST);
    if (!truck) return `Need a supply truck with ${FOB_COST} supplies within 25 m`;
    if (Math.hypot(x - HQ[s.team].x, z - HQ[s.team].z) < 90) return 'Too close to headquarters';
    if (this.fobs.filter((f) => f.team === s.team).length >= FOB_MAX) return `Outpost limit reached (${FOB_MAX})`;
    if (this.fobNear(s.team, x, z, 80)) return 'Too close to another outpost';
    if (this.nav.isBlocked(x, z) || this.terrain.heightAt(x, z) < 0.2) return 'Cannot build here';
    if (this.enemyNear(s.team, x, z, 35)) return 'Enemies too close';
    truck.cargo -= FOB_COST;
    const y = this.terrain.heightAt(x, z), yaw = s.yaw;
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    const cols: Collider[] = [];
    const [cx, cz] = at(0, 0.6);
    cols.push(this.col.addBox(cx, cz, 1.0, 0.7, yaw, y - 0.3, y + 1.25, MAT_WOOD));
    for (const [lx, lz, ry] of [[-2.6, -2.4, 0.35], [2.6, -2.4, -0.35]]) {
      const [bx, bz] = at(lx, lz);
      cols.push(this.col.addBox(bx, bz, 1.5, 0.4, yaw + ry, y - 0.3, y + 1.05, MAT_SAND));
    }
    const f: Fob = { id: this.nextId++, team: s.team, x, y, z, yaw, supplies: FOB_COST, hp: 600, capT: 0, cols };
    this.fobs.push(f);
    s.built++; s.logistics += FOB_COST; s.score += 250;
    this.radio(s.team, null, RADIO2.fob, {}, true);
    this.ev.emit('fobAdd', f);
    if (s.isPlayer) this.ev.emit('award', { points: 250, label: 'Outpost established' });
    return '';
  }
  /** Move a nearby truck's cargo into an outpost. Returns '' or the reason it failed. */
  unloadSupplies(s: Soldier, f: Fob): string {
    const truck = this.supplyTruck(s.team, f.x, f.z, 1, 30);
    if (!truck) return 'Bring a loaded supply truck within 30 m';
    const n = Math.min(truck.cargo, FOB_MAX_SUPPLY - f.supplies);
    if (n <= 0) return 'Outpost is fully stocked';
    truck.cargo -= n; f.supplies += n;
    const pts = Math.round(n * 0.8);
    s.logistics += n; s.score += pts;
    this.radio(s.team, null, RADIO2.supplies, {}, true);
    if (s.isPlayer) this.ev.emit('award', { points: pts, label: `${Math.round(n)} supplies delivered` });
    return '';
  }
  destroyFob(f: Fob, by: Soldier | null) {
    const i = this.fobs.indexOf(f);
    if (i < 0) return;
    this.fobs.splice(i, 1);
    for (const c of f.cols) this.col.remove(c);
    if (by && by.team !== f.team) { by.score += 200; if (by.isPlayer) this.ev.emit('award', { points: 200, label: 'Enemy outpost destroyed' }); }
    if (!this.opts.training && this.battle.respawn) this.tickets[f.team] = Math.max(0, this.tickets[f.team] - 10);
    this.radio(f.team, null, RADIO2.fobLost, {}, true);
    this.ev.emit('explosion', { x: f.x, y: f.y + 0.8, z: f.z, r: 6, big: false });
    this.ev.emit('fobRemove', f);
  }

  /** Top up reserve ammo and grenades. Returns true if anything was given. */
  resupply(s: Soldier): boolean {
    let got = false;
    for (const sl of s.slots) {
      if (sl.def.kind === 'gun' && sl.reserve < sl.def.reserve) { sl.reserve = Math.min(sl.def.reserve, sl.reserve + sl.def.mag); got = true; }
      else if (sl.def.kind === 'sandbag' && sl.ammo < sl.def.mag) { sl.ammo++; got = true; }
    }
    const maxG = CLASSES[s.cls].grenades;
    if (s.grenades < maxG) { s.grenades++; got = true; for (const sl of s.slots) if (sl.def.kind === 'grenade') sl.ammo = s.grenades; }
    if (s.smokes < 2) { s.smokes++; got = true; }
    if (got && s.isPlayer) this.ev.emit('resupply', s);
    return got;
  }

  // ------------------------------------------------------------------ vehicles

  enterVehicle(s: Soldier, v: Vehicle): boolean {
    if (!v.alive || s.vehicle || v.convoy) return false;
    if (v.seats.some((o) => o && o.team !== s.team)) return false;
    const seat = v.freeSeat();
    if (seat < 0) return false;
    v.seats[seat] = s;
    v.team = s.team;
    s.vehicle = v; s.seat = seat;
    s.crouch = false;
    this.ev.emit('enterVehicle', { s, v });
    return true;
  }

  exitVehicle(s: Soldier, dying = false) {
    const v = s.vehicle;
    if (!v) return;
    v.seats[s.seat] = null;
    s.vehicle = null;
    const side = s.seat % 2 === 0 ? -1 : 1;
    s.seat = -1;
    if (dying) return;
    const c = Math.cos(v.yaw), sn = Math.sin(v.yaw);
    _p.x = v.pos.x + side * (v.spec.hx + 1.1) * c; _p.z = v.pos.z - side * (v.spec.hx + 1.1) * sn;
    if (v.spec.move === 'water') {
      // step ashore when land is within reach, otherwise over the side into the water
      search: for (let r = 2; r <= 12; r += 2) for (let a = 0; a < 6.28; a += 0.5) {
        const lx = v.pos.x + Math.cos(a) * (v.spec.hz + r), lz = v.pos.z + Math.sin(a) * (v.spec.hz + r);
        if (this.terrain.heightAt(lx, lz) > WATER_Y + 0.1 && !this.nav.isBlocked(lx, lz)) { _p.x = lx; _p.z = lz; break search; }
      }
    }
    const y = this.terrain.heightAt(_p.x, _p.z);
    this.col.resolveCircle(_p, 0.45, y, 1.7);
    s.pos.set(_p.x, this.groundAt(_p.x, _p.z, y + 0.5), _p.z);
    this.ev.emit('exitVehicle', { s, v });
  }

  switchSeat(s: Soldier) {
    const v = s.vehicle;
    if (!v) return;
    for (let i = 1; i < v.seats.length; i++) {
      const k = (s.seat + i) % v.seats.length;
      if (!v.seats[k]) { v.seats[s.seat] = null; v.seats[k] = s; s.seat = k; this.ev.emit('enterVehicle', { s, v }); return; }
    }
  }

  private updateVehicle(v: Vehicle, dt: number) {
    if (!v.alive) {
      v.respawnT -= dt;
      if (v.spec.move === 'air') { const g = Math.max(this.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.6), WATER_Y - 0.5); if (v.pos.y > g) { v.pos.y = Math.max(g, v.pos.y - 22 * dt); v.roll += dt * 0.8; } }
      if (v.respawnT <= 0) { v.reset(); v.team = v.home.team; v.pos.y = this.homeY(v); this.ev.emit('vehicleRespawn', v); }
      return;
    }
    // abandoned vehicles are recovered to base after a while
    if (!v.occupied && !v.convoy && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) > 30 && this.player.dist2(v) > 70 * 70 && !(v.type === 'truck' && v.cargo > 0 && this.player.team === v.team && this.fobNear(v.team, v.pos.x, v.pos.z, 35))) {
      v.idleT += dt;
      if (v.idleT > 120) { v.reset(); v.team = v.home.team; v.pos.y = this.homeY(v); this.ev.emit('vehicleRespawn', v); return; }
    } else v.idleT = 0;
    v.cooldown -= dt;
    const sp = v.spec;
    if (!v.driver) { v.throttle = 0; v.steerIn = 0; v.lift = 0; }
    if (sp.move === 'air') { this.updateHeli(v, dt); return; }
    const boat = sp.move === 'water';
    const wet = !boat && this.terrain.heightAt(v.pos.x, v.pos.z) < -0.5;
    const max = sp.maxSpeed * (wet ? 0.45 : 1);
    if (v.throttle > 0) v.speed += sp.accel * v.throttle * dt * (v.speed < 0 ? 2.2 : 1);
    else if (v.throttle < 0) v.speed += sp.accel * v.throttle * dt * (v.speed > 0 ? 2.4 : 0.7);
    else v.speed = damp(v.speed, 0, v.driver ? 0.9 : 3.5, dt);
    v.speed = clamp(v.speed, -max * 0.4, max);
    v.steer = damp(v.steer, v.steerIn, 6, dt);
    const grip = clamp(Math.abs(v.speed) / 4, 0, 1) * (v.speed < 0 ? -1 : 1);
    v.yaw += v.steer * sp.turn * grip * dt * (1 - 0.35 * Math.abs(v.speed) / sp.maxSpeed);
    if (Math.abs(v.speed) > 0.02) {
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      let nx = v.pos.x + fx * v.speed * dt, nz = v.pos.z + fz * v.speed * dt;
      // two collision circles: front and rear
      let pushed = 0;
      for (const o of [0.55, -0.55]) {
        _p.x = nx + fx * sp.hz * o; _p.z = nz + fz * sp.hz * o;
        const bx = _p.x, bz = _p.z;
        if (this.col.resolveCircle(_p, sp.hx + 0.15, v.pos.y, sp.height, 0.6)) {
          nx += _p.x - bx; nz += _p.z - bz;
          pushed += Math.hypot(_p.x - bx, _p.z - bz);
        }
      }
      if (pushed > 0.02) v.speed *= Math.max(0, 1 - pushed * 6);
      // boats stay in the water: the shore stops them
      if (boat) { const dir = v.speed > 0 ? 1 : -1; if (this.terrain.heightAt(nx + fx * sp.hz * 0.8 * dir, nz + fz * sp.hz * 0.8 * dir) > WATER_Y - 0.35) { nx = v.pos.x; nz = v.pos.z; v.speed *= 0.6; } }
      v.pos.x = clamp(nx, -MAP_HALF + 4, MAP_HALF - 4);
      v.pos.z = clamp(nz, -MAP_HALF + 4, MAP_HALF - 4);
      v.wheelSpin += v.speed * dt * 2;
      // run over enemies
      if (Math.abs(v.speed) > 5) {
        const dir = v.speed > 0 ? 1 : -1;
        const hxp = v.pos.x + fx * sp.hz * 0.7 * dir, hzp = v.pos.z + fz * sp.hz * 0.7 * dir;
        const foes = this.teams[1 - v.team];
        for (const s of foes) {
          if (s.state !== 'alive' || s.vehicle) continue;
          if (Math.abs(s.pos.x - hxp) < 1.7 && Math.abs(s.pos.z - hzp) < 1.7 && Math.abs(s.pos.y - v.pos.y) < 2) {
            this.damage(s, 300, v.driver, false, true, sp.name);
            if (v.driver) this.ev.emit('hit', { attacker: v.driver, target: s, head: false, killed: true });
          }
        }
      }
    }
    // settle on terrain
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw);
    const g = (lx: number, lz: number) => this.groundAt(v.pos.x + lx * c + lz * s, v.pos.z - lx * s + lz * c, v.pos.y + 0.6);
    const hf = (g(-sp.hx, -sp.hz) + g(sp.hx, -sp.hz)) / 2, hb = (g(-sp.hx, sp.hz) + g(sp.hx, sp.hz)) / 2;
    const hl = (g(-sp.hx, -sp.hz) + g(-sp.hx, sp.hz)) / 2, hr = (g(sp.hx, -sp.hz) + g(sp.hx, sp.hz)) / 2;
    if (boat) {
      v.pos.y = damp(v.pos.y, WATER_Y - 0.12 + Math.sin(this.time * 1.7 + v.id) * 0.05, 6, dt);
      v.pitch = damp(v.pitch, 0.02 + v.speed / sp.maxSpeed * 0.07 + Math.sin(this.time * 1.3 + v.id) * 0.015, 4, dt);
      v.roll = damp(v.roll, -v.steer * 0.12 * v.speed / sp.maxSpeed + Math.sin(this.time * 1.1 + v.id * 2) * 0.02, 4, dt);
    } else {
      v.pos.y = damp(v.pos.y, Math.max((hf + hb) / 2, WATER_Y - 0.9), 12, dt);
      v.pitch = damp(v.pitch, Math.atan2(hf - hb, sp.hz * 2), 8, dt);
      v.roll = damp(v.roll, Math.atan2(hr - hl, sp.hx * 2), 8, dt);
    }
    this.vehicleUpkeep(v, dt);
  }

  /** Height a vehicle rests at on its home bay. */
  homeY(v: Vehicle) { return v.spec.move === 'water' ? WATER_Y - 0.12 : this.terrain.heightAt(v.home.x, v.home.z); }

  /** Arcade helicopter: climb and descend freely, fly where the nose points, hover when the controls are released. */
  private updateHeli(v: Vehicle, dt: number) {
    const sp = v.spec;
    let ground = Math.max(this.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.6), WATER_Y - 0.4);
    const crewed = !!v.driver;
    v.pos.y = clamp(v.pos.y + (crewed ? v.lift * 9 : -4) * dt, ground, ground + 95);
    v.alt = v.pos.y - ground;
    const air = v.alt > 0.5;
    v.rotor += dt * (crewed ? 30 : air ? 18 : 0);
    if (air) {
      if (v.throttle !== 0) v.speed += sp.accel * v.throttle * dt; else v.speed = damp(v.speed, 0, 0.8, dt);
      v.speed = clamp(v.speed, -sp.maxSpeed * 0.35, sp.maxSpeed);
    } else v.speed = damp(v.speed, 0, 5, dt);
    v.steer = damp(v.steer, v.steerIn, 5, dt);
    v.yaw += v.steer * sp.turn * dt * (air ? 1 : 0.25);
    if (Math.abs(v.speed) > 0.02) {
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      _p.x = v.pos.x + fx * v.speed * dt; _p.z = v.pos.z + fz * v.speed * dt;
      const bx = _p.x, bz = _p.z;
      if (this.col.resolveCircle(_p, sp.hx + 0.8, v.pos.y, sp.height, 0.3)) {
        // flying into a building or a tree hurts
        const hit = Math.hypot(_p.x - bx, _p.z - bz);
        if (Math.abs(v.speed) > 9 && hit > 0.03) this.damageVehicle(v, Math.abs(v.speed) * 9, null);
        v.speed *= Math.max(0, 1 - hit * 5);
      }
      v.pos.x = clamp(_p.x, -MAP_HALF + 4, MAP_HALF - 4);
      v.pos.z = clamp(_p.z, -MAP_HALF + 4, MAP_HALF - 4);
      ground = Math.max(this.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.6), WATER_Y - 0.4);
      if (v.pos.y < ground) v.pos.y = ground;
    }
    const k = v.speed / sp.maxSpeed;
    v.pitch = damp(v.pitch, air ? -k * 0.26 : 0, 4, dt);
    v.roll = damp(v.roll, air ? -v.steer * 0.3 * Math.abs(k) : 0, 4, dt);
    this.vehicleUpkeep(v, dt);
  }

  private vehicleUpkeep(v: Vehicle, dt: number) {
    const sp = v.spec;
    // medical transport: parked, it patches up everyone around it and gets the wounded back on their feet
    if (sp.heal && Math.abs(v.speed) < 2) {
      for (const o of this.teams[v.team]) {
        if (o.state === 'dead' || (o.vehicle && o.vehicle !== v)) continue;
        const d2 = (o.pos.x - v.pos.x) ** 2 + (o.pos.z - v.pos.z) ** 2;
        if (d2 > 100) continue;
        if (o.state === 'alive') { if (o.hp < 100) o.hp = Math.min(100, o.hp + sp.heal * dt); }
        else if (d2 < 64 && !o.reviver) { o.reviveProg += dt / 5 + dt * 0.5; o.downT += dt; if (o.reviveProg >= 1) { this.revive(o, v.driver ?? o); if (v.driver) v.driver.score += 50; } }
      }
    }
    // rearm + field repair at a friendly HQ
    const hq = HQ[v.team];
    if (Math.hypot(v.pos.x - hq.x, v.pos.z - hq.z) < 110) {
      if (v.ammo < sp.ammo && Math.random() < dt * 1.2) v.ammo++;
      if (v.hp < sp.hp) v.hp = Math.min(sp.hp, v.hp + 12 * dt);
      if (v.cargo < sp.cargo && !v.convoy) v.cargo = Math.min(sp.cargo, v.cargo + 45 * dt);
    }
    for (const o of v.seats) if (o) { o.pos.copy(v.pos); o.yaw = v.yaw; }
  }

  // ------------------------------------------------------------------ orders

  giveOrder(type: OrderType, x = 0, z = 0, obj = -1) {
    const p = this.player;
    this.order = { type, x, z, obj };
    const mates = this.squad.filter((s) => s.ai && s.state !== 'dead');
    for (const s of this.squad) {
      if (!s.ai) continue;
      s.ai.order = type; s.ai.ox = x; s.ai.oz = z; s.ai.oObj = obj;
      s.ai.goal = -1; s.ai.holdT = 0; s.ai.wanderT = 0;
    }
    const sp = mates.length ? pick(mates) : null;
    const bank = type === 'follow' ? RADIO.ackFollow : type === 'attack' ? RADIO.ackAttack : type === 'defend' ? RADIO.ackDefend : type === 'hold' ? RADIO.ackHold : RADIO.ackRegroup;
    if (sp) this.radio(p.team, sp, bank, { obj: obj >= 0 ? this.objectives[obj].def.name : 'the objective' }, true);
    this.ev.emit('order', this.order);
  }

  /** Ask the nearest friendly medic / support gunner to come to the player. */
  request(kind: 'medic' | 'ammo') {
    const p = this.player;
    const cls: ClassId = kind === 'medic' ? 'medic' : 'support';
    let best: Soldier | null = null, bd = 220 * 220;
    for (const s of this.teams[p.team]) {
      if (!s.ai || s.state !== 'alive' || s.cls !== cls || s.vehicle) continue;
      const d = s.dist2(p) * (s.squad === p.squad ? 0.3 : 1);
      if (d < bd) { bd = d; best = s; }
    }
    if (!best) { this.radio(p.team, null, kind === 'medic' ? RADIO.noMedic : RADIO.noAmmo, {}, true); return; }
    best.ai!.assist = p; best.ai!.assistT = this.time + 40; best.ai!.assistDone = false;
    this.radio(p.team, best, kind === 'medic' ? RADIO.ackMedic : RADIO.ackAmmo, {}, true);
  }

  // ------------------------------------------------------------------ main update

  private updateObjectives(dt: number) {
    for (const o of this.objectives) {
      o.n[0] = o.n[1] = 0;
      const r2 = o.def.r * o.def.r;
      for (const s of this.soldiers) {
        if (s.state !== 'alive' || s.ai?.passive) continue;
        const dx = s.pos.x - o.def.x, dz = s.pos.z - o.def.z;
        if (dx * dx + dz * dz < r2) o.n[s.team]++;
      }
      o.contested = o.n[0] > 0 && o.n[1] > 0;
      let diff = clamp(o.n[1] - o.n[0], -3, 3);
      // some modes lock objectives: a team can always restore its own, but may only take the ones in play for it
      if (diff !== 0) { const tm = diff > 0 ? 1 : 0; if (o.owner !== tm && !this.mode.canCapture(this, o, tm)) diff = 0; }
      if (diff !== 0) o.control = clamp(o.control + diff * 0.085 * dt, -1, 1);
      else if (!o.contested) {
        const rest = o.owner === 0 ? -1 : o.owner === 1 ? 1 : o.control;
        o.control += clamp(rest - o.control, -0.03 * dt, 0.03 * dt);
      }
      const prev = o.owner;
      if (o.control <= -1) o.owner = 0;
      else if (o.control >= 1) o.owner = 1;
      else if ((o.owner === 0 && o.control > 0) || (o.owner === 1 && o.control < 0)) o.owner = -1;
      if (o.owner !== prev) {
        const gain = o.owner >= 0;
        const team = gain ? o.owner : 1 - prev;
        for (const s of this.teams[team]) {
          if (s.state !== 'alive') continue;
          const dx = s.pos.x - o.def.x, dz = s.pos.z - o.def.z;
          if (dx * dx + dz * dz < r2) {
            s.score += gain ? 200 : 75; if (gain) s.captures++;
            if (gain && s.ai && team === this.player.team && s.squad === this.player.squad && this.player.state !== 'dead') this.lead(60, 'Squad captured ' + o.def.name);
          }
        }
        this.ev.emit('capture', { obj: o, team: o.owner, prev });
        if (gain) {
          const sp = this.teams[o.owner].find((s) => s.ai && s.state === 'alive') ?? null;
          this.radio(o.owner, sp, RADIO.captured, { obj: o.def.name }, true);
        } else this.radio(prev, null, RADIO.lost, { obj: o.def.name }, true);
      }
    }
  }

  /** Smoke, rally point and outpost upkeep. */
  private updateField(dt: number) {
    for (let i = this.smokes.length - 1; i >= 0; i--) { this.smokes[i].life -= dt; if (this.smokes[i].life <= 0) this.smokes.splice(i, 1); }
    if (this.rallyCd > 0) this.rallyCd -= dt;
    const r = this.rally;
    if (r && this.enemyNear(r.team, r.x, r.z, 9)) this.removeRally(true);
    for (let i = this.fobs.length - 1; i >= 0; i--) {
      const f = this.fobs[i];
      let foe: Soldier | null = null;
      for (const s of this.teams[1 - f.team]) if (s.state === 'alive' && !s.vehicle && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < 7) { foe = s; break; }
      if (foe && !this.enemyNear(1 - f.team, f.x, f.z, 7)) { f.capT += dt; if (f.capT > 6) this.destroyFob(f, foe); }
      else f.capT = Math.max(0, f.capT - dt);
    }
  }

  update(dt: number) {
    if (this.over) return;
    this.time += dt;
    const t = this.time;
    for (const s of this.soldiers) {
      if (s.cooldown > 0) s.cooldown -= dt;
      if (s.reloadT > 0) {
        s.reloadT -= dt;
        if (s.reloadT <= 0) {
          const sl = s.slot;
          if (sl.def.kind === 'gun') {
            const n = s.ai ? sl.def.mag - sl.ammo : Math.min(sl.def.mag - sl.ammo, sl.reserve);
            sl.ammo += n;
            if (!s.ai) sl.reserve -= n;
          }
        }
      }
      if (s.state === 'alive') {
        if (s.hp < 100 && t - s.lastHurtT > 7) s.hp = Math.min(100, s.hp + 6 * dt);
      } else if (s.state === 'down') {
        s.downT -= dt;
        if (s.reviver && (s.reviver.state !== 'alive' || s.reviver.dist2(s) > 9)) { s.reviver = null; }
        if (!s.reviver) s.reviveProg = Math.max(0, s.reviveProg - dt * 0.5);
        if (s.downT <= 0) this.kill(s);
      } else {
        s.deadT += dt;
        s.respawnT -= dt;
      }
    }
    const a0 = performance.now();
    for (const c of this.commanders) c.update(dt);
    this.ai.update(dt);
    this.aiMs = performance.now() - a0;
    this.updateObjectives(dt);
    if (!this.opts.training) {
      if (!this.battle.respawn) {
        // last team standing: "tickets" are the soldiers still in the fight
        if (t > 3) for (let k = 0; k < 2; k++) {
          let n = 0;
          for (const s of this.teams[k]) if (s.state !== 'dead' || s.spawnCount === 0) n++;
          this.tickets[k] = n;
        }
      } else {
        this.mode.tick(this, dt);
      }
    }
    this.events?.update(dt);
    this.updateDynamic(dt);
    this.updateField(dt);
    this.updateGrenades(dt);
    for (const v of this.vehicles) this.updateVehicle(v, dt);
    for (let i = this.ammoBoxes.length - 1; i >= 0; i--) {
      const b = this.ammoBoxes[i];
      b.life -= dt; b.tick -= dt;
      if (b.tick <= 0) {
        b.tick = 1.6;
        for (const s of this.teams[b.team]) {
          if (s.state === 'alive' && !s.vehicle && Math.hypot(s.pos.x - b.x, s.pos.z - b.z) < 4.5) this.resupply(s);
        }
      }
      if (b.life <= 0) { this.ammoBoxes.splice(i, 1); this.ev.emit('ammoRemove', b); }
    }
    this.auraT -= dt;
    if (this.auraT <= 0) {
      this.auraT = 1;
      for (const s of this.soldiers) {
        if (!s.ai || s.state !== 'alive' || s.vehicle) continue;
        if (s.cls === 'medic') {
          for (const m of this.teams[s.team]) if (m !== s && m.state === 'alive' && m.hp < 100 && m.dist2(s) < 20) { m.hp = Math.min(100, m.hp + 14); s.score += 2; }
        } else if (s.cls === 'support') {
          for (const m of this.teams[s.team]) if (m.isPlayer && m.state === 'alive' && m.dist2(s) < 16 && Math.random() < 0.35) this.resupply(m);
        }
      }
      for (const f of this.fobs) {
        if (f.supplies < 4) continue;
        for (const s of this.teams[f.team]) {
          if (s.state !== 'alive' || s.vehicle || Math.hypot(s.pos.x - f.x, s.pos.z - f.z) > 8) continue;
          if (s.ai) { if (s.hp < 100) s.hp = Math.min(100, s.hp + 10); continue; }
          if (f.supplies >= 4 && this.resupply(s)) f.supplies -= 4;
        }
      }
    }
    if (!this.opts.training) {
      for (let k = 0; k < 2; k++) if (this.unlimited[k]) this.tickets[k] = Math.max(this.tickets[k], 1);
      const v = this.battle.respawn ? this.mode.verdict(this) : standardVerdict(this);
      if (v) {
        this.tickets[0] = Math.max(0, this.tickets[0]); this.tickets[1] = Math.max(0, this.tickets[1]);
        this.over = true;
        this.winner = v.winner; this.endReason = v.reason;
        this.ev.emit('matchEnd', this.winner);
      }
    }
  }
}
