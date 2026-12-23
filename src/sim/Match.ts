import { traceCrew } from './CrewTrace';
import { Assignments } from './Assignments';
import type { LootEffects } from '../loot/Effects';
import type { Fleet } from '../loot/Fleet';
import { CAMP, siteObstacle } from './BuildSites';
import { arsenalItem } from '../core/Arsenal';
import type { BeastId } from '../core/Hunts';
import { BeastEncounter, huntRules } from './BeastEncounter';
import { updateTide } from '../world/Layout';
import { expeditions as atlasExpeditions } from '../world/atlas/Activities';
import { hearPlace } from '../world/atlas/Memory';
import { soundingRules } from '../world/atlas/Sounding';
import { whirlpoolRules } from '../world/atlas/Whirlpool';
import { lanternRules } from '../world/atlas/FarLantern';
import { stepWindlass } from '../world/atlas/Windlass';
import { stepFleet } from '../world/atlas/Fleet';
import { stepUnderstep } from '../world/atlas/Understep';
import { stepExchange } from '../world/atlas/Exchange';
import { glacierRules } from '../world/atlas/Glacier';
import { cairnRules } from '../world/atlas/Cairns';
import { cinderRules } from '../world/atlas/Cinder';
import { ledgerRules } from '../world/atlas/Vale';
import { reedRules } from '../world/atlas/Reedlight';
import { ZombieSurvival, zombieRules, type NightDifficulty } from './ZombieSurvival';
import { Frontier } from './Frontier';
import { Frostfall, frostRoster, frostRules, type FrostOrder } from './Frostfall';
import { FieldShop } from './FieldShop';
import { clearFieldSlot, isFieldWeapon, placeFieldCaches, type FieldCache } from './FieldCaches';
import { Destruction } from './Destruction';
import { SectorRewards } from './SectorRewards';
import { activeSignature, inRallyRange, type SignatureUse } from './Signatures';
import { absorbBramble, absorbBulwark, updatePowers, type PowerId, type PowerUse } from './Powers';
import { Skydrop } from './Skydrop';
import { Colossus } from './Colossus';
import { colossusMode, mechMode } from '../config';
import { MECH_FRAMES, type MechLoadout } from '../core/Mechs';
import { MechBay } from './MechBay';
import { CANNON_RANGE, GUN_RANGE, cannonRay } from './Aim';
import { ironTarget } from './Modes';
import { frontierRules, type FrontierOrder } from './FrontierRules';
import type { Upgrades } from '../core/FrontierLedger';
import { FieldCommand } from './FieldCommand';
import { ScenarioRunner, type Scenario } from './Scenario';
import { bgFor, battlegroupSpawns, type Battlegroup } from './Battlegroups';
import { pickLayer, layerSpawns, type MapLayer } from '../world/Layers';
import { frostbiteRail } from '../world/maps/highlands';
import { Vector3 } from 'three/webgpu';
import { EventBus } from '../core/Events';
import { clamp, rand, pick, damp } from '../core/math';
import { infantryPace, STRUCTS, STRUCT_IDS, BUILD, WARD, type StructKind, SQUAD_NAMES, MAX_SQUADS, MAX_SQUAD_SIZE, type SquadKind, MEDICAL, SQUAD_TEMPLATES, squadAround, STAMINA, SUPPRESS, SPOT_LIFE, CLASSES, SOLDIER_NAMES, RESPAWN_TIME, DOWN_TIME, RADIO, RADIO2, DIFFICULTY, visibility, RALLY_USES, RALLY_COOLDOWN, FOB_COST, FOB_HP, FOB_MAX_SUPPLY, FOB_SPAWN_COST, FOB_MAX, type ClassId, type BattleConfig, setFactions, TEAMS } from '../config';
import { Terrain } from '../world/Terrain';
import { ColliderWorld, rayBox, raySphere, resolveCircleBox, MAT_SAND, MAT_STONE, MAT_WOOD, type Collider, type RayHit } from '../world/Colliders';
import { NavGrid } from '../world/NavGrid';
import { MAP, HQ, OBJ_DEFS, MAP_HALF, WATER_Y, type ObjectiveDef, SIDES_SWAPPED, sideSign } from '../world/Layout';
import { Curtains } from './Curtains';
import type { VehicleSpawn } from '../world/WorldBuilder';
import { Soldier } from './Soldier';
import { activeCelebration, stopCelebration } from './FieldCelebration';
import { AiCelebrations } from './AiCelebrations';
import { Gait } from './Gait';
import { Vehicle, COMP, compState, type VehicleType } from './Vehicle';
import { mountRay, setMountAim } from './Mounts';
import { moveAgainstPlayer } from './VehicleContact';
import { PropPhysics } from './PropPhysics';
import { maritime, hasJourney, port, pier, buoy } from './Journey';
import { AIBrain, AISystem, type OrderType } from './AI';
import { Commander } from './Commander';
import { RULES, standardVerdict, type ModeRules, type ConvoyState, type SurvivalState, type TerritoryState } from './Modes';
import { DynamicWorld, type Breakable, type Door, type Impact, type Pane, type Section } from '../world/Dynamic';
import { BattleEvents } from './Events';
import { scaleFor, scaleVehicles, type ScalePlan } from './Scale';

export interface MatchOpts { liveStory?:boolean; playerTeam: number; playerClass: ClassId; training: boolean; battle: BattleConfig; dungeon?: boolean; mech?: MechLoadout; hunt?: BeastId; frontier?:FrontierOrder; frostfall?:FrostOrder; zombies?:NightDifficulty; bonus?:Upgrades; /** a scenario sets the forces, goals, events and victory */ scenario?: Scenario | null; }
export interface Objective {
  search?:[number,number];
  crown?:{x:number;y:number;z:number;col?:Collider;nav:number[];broken?:boolean};
  idx: number; defIdx: number; def: ObjectiveDef; owner: number; control: number; n: number[]; contested: boolean; }
export interface TraceResult { t: number; type: 'none' | 'world' | 'ground' | 'water' | 'soldier' | 'vehicle' | 'beast' | 'colossus' | 'chain' | 'propane'; collider?:Collider; part: number; soldier: Soldier | null; vehicle: Vehicle | null; head: boolean; mat: number; nx: number; ny: number; nz: number; }
export interface Grenade { id: number; pos: Vector3; vel: Vector3; fuse: number; owner: Soldier; rest: boolean; smoke: boolean; }
interface Missile { pos: Vector3; dir: Vector3; range: number; owner: Soldier; aircraft: Vehicle; speed?:number }
const muzzle = new Vector3(), shotDir = new Vector3();
export interface SmokeCloud { closure?:number[]; id: number; x: number; y: number; z: number; r: number; life: number; }
export interface Rally { id: number; team: number; x: number; y: number; z: number; uses: number; }
/** An outpost. `supplies` are construction supplies (the name is kept for older code); `ammo` is ammunition. */
export interface Fob { id: number; team: number; x: number; y: number; z: number; yaw: number; supplies: number; ammo: number; hp: number; capT: number; cols: Collider[]; nav?: number[]; manualUntil?: number; }
/** Something built in the field. It stands as soon as it is placed, and works once `progress` reaches 1. */
export interface Structure { id: number; kind: StructKind; team: number; x: number; y: number; z: number; yaw: number; hp: number; maxHp: number; progress: number; done: boolean; col: Collider; ammo: number; scanT: number; label: string; builder?: Soldier; /** navigation cells it closes */ nav?: number[]; }
export interface Sandbag { id: number; x: number; y: number; z: number; yaw: number; col: Collider; owner: Soldier; nav?: number[]; }
export type Supply = 'bandage' | 'smoke' | 'reserve';
export interface AmmoBox { parcel?: Supply; id: number; x: number; y: number; z: number; team: number; life: number; tick: number; }
export interface SpawnPoint { key: string; kind: 'hq' | 'obj' | 'rally' | 'fob'; name: string; note: string; x: number; z: number; ok: boolean; obj: number; }
/** A squad as the team sees it. Soldiers carry the squad's number; everything else about the squad lives here. */
/** The map is a 6 × 6 grid of 100 m squares, A–F west to east and 1–6 north to south; each square has a 3 × 3 keypad. */
export const GRID_N = 6;
export function gridRef(x: number, z: number): string {
  const size = (MAP_HALF * 2) / GRID_N;
  const fx = clamp((x + MAP_HALF) / size, 0, GRID_N - 1e-6), fz = clamp((z + MAP_HALF) / size, 0, GRID_N - 1e-6);
  const cx = Math.floor(fx), cz = Math.floor(fz), kx = Math.min(2, Math.floor((fx - cx) * 3)), kz = Math.min(2, Math.floor((fz - cz) * 3));
  return 'ABCDEF'[cx] + (cz + 1) + '-' + ((2 - kz) * 3 + kx + 1);
}
export interface SquadInfo { idx: number; name: string; kind: SquadKind; leader: Soldier | null; captures: number; }
export interface SquadSummary { idx: number; name: string; kind: SquadKind; leader: string; size: number; alive: number; down: number; kills: number; deaths: number; score: number; revives: number; captures: number; x: number; z: number; }
export interface SquadOrder { type: OrderType; x: number; z: number; obj: number; }
/** Something a team has reported: shown on the HUD and every map until it expires. Marks never reveal anything by themselves. */
export interface Mark { id: number; team: number; kind: 'infantry' | 'vehicle' | 'outpost' | 'ping' | 'order' | 'note'; x: number; y: number; z: number; t0: number; life: number; by: string; label: string; soldier: Soldier | null; vehicle: Vehicle | null; }

const _hit: RayHit = { t: 0, nx: 0, ny: 1, nz: 0, mat: 0 };
const scatterPattern = [[0,0],[-1,0],[1,0],[0,-1],[0,1]] as const;
const flamePattern = [[0,0],[-.055,0],[.055,0],[-.105,-.03],[.105,-.03],[0,.06],[0,-.06],[-.072,.052],[.072,.052]] as const;
const pulseRadius = 3.8;
const _box: Collider = { kind: 0, x: 0, z: 0, hx: 0, hz: 0, c: 1, s: 0, r: 0, y0: 0, y1: 0, mat: 2, stamp: 0, bx0: 0, bx1: 0, bz0: 0, bz1: 0 };
const _p = { x: 0, z: 0 };

/** Authoritative match simulation: rules, combat resolution, entities. Emits events; never touches the scene. */
const expeditionRules:Partial<Record<string,typeof glacierRules>>={
  glacier:glacierRules,cairns:cairnRules,ledger:ledgerRules,
  farlantern:lanternRules,whirlpool:whirlpoolRules,sounding:soundingRules,
};

export class Match {
  readonly botBlades=new Map<Soldier,import('./FieldMelee').FieldMelee>();
  readonly meleeStun=new WeakMap<Soldier,number>();
  reducedFinishers=false;
  readonly playerBlades=new Map<Soldier,import('./FieldMelee').FieldMelee>();
  get blades(){return this.playerBlades.get(this.player);}
  set blades(value:import('./FieldMelee').FieldMelee|undefined){
    if(value)this.playerBlades.set(value.owner,value);
    else this.playerBlades.delete(this.player);
  }
  bladeOf(s:Soldier){return this.playerBlades.get(s)??this.botBlades.get(s);}
  executionAgainst(s:Soldier){
    for(const blade of this.playerBlades.values())if(blade.victim===s&&blade.finishing)return blade;
    for(const blade of this.botBlades.values())if(blade.victim===s&&blade.finishing)return blade;
  }
  allowBotBlades=false;
  private tidalBand=-1;
  private meridianWeather?:BattleConfig['weather'];
  loot?:LootEffects;
  // A dungeon owns its creatures' shapes, armor, phases and death rewards.
  // The player still uses normal match weapons, powers and damage handling.
  expeditionTrace?: (r: TraceResult, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) => void;
  expeditionHit?: (target: Soldier, amount: number, attacker: Soldier | null, head: boolean, explosive: boolean, weapon: string) => boolean;
  fleet?:Fleet;
  readonly shop: FieldShop;
  readonly caches: FieldCache[];
  readonly destruction = new Destruction(this);
  readonly rewards?: SectorRewards;
  private soloSignature?:SignatureUse;
  liveSkills?:Map<Soldier,{signature?:SignatureUse,gear?:Partial<Record<ClassId,BeastId>>,powers:Partial<Record<PowerId,PowerUse>>}>;
  get signature(){return this.liveSkills?this.liveSkills.get(this.player)?.signature:this.soloSignature;}
  set signature(value:SignatureUse|undefined){
    const live=this.liveSkills?.get(this.player);
    if(live)live.signature=value;
    else this.soloSignature=value;
  }
  private soloPowers: Partial<Record<PowerId, PowerUse>> = {};
  get powers(){return this.liveSkills?.get(this.player)?.powers??this.soloPowers;}
  signatureGear: Partial<Record<ClassId, BeastId>> = {};
  readonly drop?: Skydrop;
  readonly colossus?: Colossus;
  readonly mechs?: MechBay;
  shopping = false;
  ev = new EventBus();
  /** squad layout, budgets and rules for this battle's size */
  scale: ScalePlan = scaleFor(12);
  time = 0;
  duration: number;
  tickets: number[];
  ticketsStart: number;
  battle: BattleConfig;
  /** AI sight multiplier from weather and time of day */
  vis = 1;
  smokes: SmokeCloud[] = [];
  marks: Mark[] = [];
  private localRally:{point:Rally|null,cd:number}={point:null,cd:0};
  liveRallies?:{point:Rally|null,cd:number}[];
  // Large matches reuse the native squad indices on each side.
  liveRallyTeamStride=0;
  private get rallyState(){return this.liveRallies?.[this.player.squad+this.player.team*this.liveRallyTeamStride]??this.localRally;}
  get rally(){return this.rallyState.point;}
  set rally(value:Rally|null){this.rallyState.point=value;}
  get rallyCd(){return this.rallyState.cd;}
  set rallyCd(value:number){this.rallyState.cd=value;}
  fobs: Fob[] = [];
  /** each side's battlegroup and the map layer in use (null in training) */
  bgs: Battlegroup[] = [];
  layer: MapLayer | null = null;
  built: Structure[] = [];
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
  territory: TerritoryState | null = null;
  /** the scenario being played, if any */
  scenario: ScenarioRunner | null = null;
  arenaWild?:import('./WildDirector').WildDirector;
  get roamingBeasts(){return this.frontier?.wild??this.frostfall?.wild??this.arenaWild;}
  hunt: BeastEncounter | null = null;
  /** The range uses one infantry match. Only Trailseeker needs a hunt encounter. */
  resetTrialActors(tracking:boolean){
    this.soloPowers={};
    this.marks.length=this.missiles.length=this.grenades.length=this.smokes.length=this.ammoBoxes.length=0;
    this.hunt=tracking?new BeastEncounter(this,'thornback'):null;
    this.mode={...(tracking?huntRules:RULES.tdm),verdict:()=>null};
    this.duration=this.time+this.battle.minutes*60;
    this.unlimited[0]=this.unlimited[1]=true;
    const tickets=[...this.tickets];
    for(const s of this.soldiers){
      if(s.dragging)this.dropCasualty(s);
      if(s.vehicle)this.exitVehicle(s);
      if(tracking&&s.team!==this.player.team){
        s.state='dead';s.hp=0;s.respawnT=Infinity;
        continue;
      }
      s.respawnT=0;s.preferredSlot=0;
      this.spawn(s,'hq');
    }
    this.tickets[0]=tickets[0];this.tickets[1]=tickets[1];
  }
  readonly frontier: Frontier | null = null;
  readonly frostfall: Frostfall | null = null;
  readonly zombies: ZombieSurvival | null = null;
  /** Set only by the player's local Beast Hunt session. */
  provisions?: {armor:boolean;meal:string|null};
  /** route seed (Random Advance and Secure) */
  seed = 0;
  /** objectives each side has seen (Random Advance and Secure) */
  revealed: [Set<number>, Set<number>] = [new Set(), new Set()];
  /** dynamic battlefield events (secondary objectives), when enabled */
  events: BattleEvents | null = null;
  /** time spent in the last AI update (ms), for the benchmark and debug overlay */
  aiMs = 0;
  vehicleMs = 0;
  navMs = 0;
  winner = -1;
  soldiers: Soldier[] = [];
  teams: Soldier[][] = [[], []];
  player!: Soldier;
  readonly control = new FieldCommand(this);
  playerSummary() { return this.control.summary(); }
  squad: Soldier[] = [];
  squads: SquadInfo[][] = [[], []];
  /** the player is running the battle from the command post, not from the field */
  commanding = false;
  vehicles: Vehicle[] = [];
  readonly props = new PropPhysics(this);
  readonly curtains:Curtains;
  objectives: Objective[] = [];
  grenades: Grenade[] = [];
  missiles: Missile[] = [];
  sandbags: Sandbag[] = [];
  ammoBoxes: AmmoBox[] = [];
  order: SquadOrder = { type: 'none', x: 0, z: 0, obj: -1 };
  readonly tasks = new Assignments();
  ai: AISystem;
  readonly celebrations: AiCelebrations;
  trace_ = {} as TraceResult;
  private nextId = 1;
  private stations: typeof MAP.props;
  private auraT = 0;
  readonly pace:ReturnType<typeof infantryPace>;
  private radioT = [0, 0];

  constructor(public terrain: Terrain, public col: ColliderWorld, public nav: NavGrid, public opts: MatchOpts, spawns: VehicleSpawn[], public dyn: DynamicWorld = new DynamicWorld()) {
    col.onChange = c => nav.markObstacle(c);
    const hadDynamic=nav.clearDynamic();
    const changed=dyn.reset(col);
    this.curtains=new Curtains(dyn);
    col.stabilizeContacts();
    for (const b of dyn.sections) if (b.stage<3 && (b.kind==='gate' || b.kind==='rampart'))
      b.nav=nav.addDynamic(b.x,b.z,b.w/2,b.d/2,b.yaw);
    // Bake once at setup, after all closed routes have registered their cells.
    if(changed||hadDynamic||nav.pending)nav.bakeVehicleGrid(col.all,(x,z)=>terrain.heightAt(x,z));
    const bc = this.battle = opts.battle;
    // Indoor expeditions have their own floor and must not mutate the active outdoor map.
    const fieldId = opts.dungeon ? undefined : MAP.id;
    if (!opts.dungeon) updateTide(0);
    if(fieldId==='lanternfleet')stepFleet(this.col,0);
    if(fieldId==='understep')stepUnderstep(this.col,0);
    if(fieldId==='exchange')stepExchange(this.col,0);
    if(fieldId==='windlass')stepWindlass(this.col,0);
    const journey=fieldId && !opts.training && !opts.scenario && bc.mode==='survival'
      ? expeditionRules[fieldId] : undefined;
    if(journey){
      const trip=atlasExpeditions[fieldId!];
      Object.assign(bc,{teamSize:clamp(bc.teamSize,1,trip.crew),events:false,vehicles:!!trip.boats,layer:'standard',respawn:true});
    }
    if(mechMode(bc.mode)){
      if(opts.training || opts.hunt || opts.frontier || opts.scenario || !MAP.modes.includes(bc.mode)) bc.mode='conquest';
      else Object.assign(bc,{teamSize:clamp(Math.round(bc.teamSize),2,8),layer:'standard',respawn:true,
        vehicles:false,events:false,vehicleTickets:false,switching:'off',roleLimits:false});
    }
    if (colossusMode(bc.mode) && !opts.training) {
      if(fieldId !== 'titans-reach' || opts.frontier || opts.hunt) bc.mode='conquest';
      else {
        bc.teamSize=clamp(bc.teamSize,12,50);
        bc.layer='standard';
        bc.respawn=true;
        bc.destruction=true;
      }
    }
    if (bc.mode === 'skyfall' && !opts.training && !opts.scenario) {
      bc.teamSize=Math.max(4,Math.min(12,bc.teamSize));
      bc.vehicles=false;
      bc.squadSize=4;
    }
    this.pace=infantryPace(bc.pace);
    // which faction each side fights as: appearance and radio voice only, the simulation is the same for all
    setFactions(bc.factions);
    const plan = this.scale = scaleFor(opts.training ? 8 : bc.teamSize);
    this.duration = bc.minutes * 60;
    this.ticketsStart = Math.round(bc.tickets * plan.ticketMul);
    this.tickets = [this.ticketsStart, this.ticketsStart];
    this.vis = opts.training ? 1 : visibility(bc);
    const diff = DIFFICULTY[bc.difficulty];
    const names = [...SOLDIER_NAMES].sort(() => Math.random() - 0.5);
    let ni = 0;
    const bgs = this.bgs = [bgFor(bc.battlegroups?.[0], TEAMS[0].faction), bgFor(bc.battlegroups?.[1], TEAMS[1].faction)];
    const layer = this.layer = opts.training || opts.dungeon ? null : pickLayer(MAP, bc.layer, bc.mode);
    if (layer?.tickets) { this.ticketsStart = Math.max(10, Math.round(this.ticketsStart * layer.tickets)); }
    this.tickets = opts.training ? [this.ticketsStart, this.ticketsStart] : [Math.round(this.ticketsStart * bgs[0].tickets), Math.round(this.ticketsStart * bgs[1].tickets)];
    const hunt = opts.training || opts.scenario ? undefined : opts.hunt;
    const night = opts.training || opts.scenario || hunt || opts.frontier ? undefined : opts.zombies;
    const frost = !opts.training && !opts.dungeon && !opts.scenario && !hunt && !night && !opts.frontier && fieldId==='frostfall' ? opts.frostfall : undefined;
    const per = opts.training || hunt || night ? 4 : bc.squadSize && bc.squadSize >= 2 ? Math.min(MAX_SQUAD_SIZE, bc.squadSize) : plan.squadSize;
    const sc = opts.training ? null : opts.scenario ?? null;
    if (sc) { this.tickets = [...sc.tickets]; this.ticketsStart = Math.max(...sc.tickets); }
    for (let team = 0; team < 2; team++) {
      if (opts.dungeon && team !== opts.playerTeam) continue;
      // a scenario lists every squad and role; otherwise squads are cut from the battlegroup templates
      const plan2 = frost ? frostRoster(frost,team===opts.playerTeam,opts.playerClass)
        : sc && sc.squads[team].length ? sc.squads[team].flatMap((q, k) => q.roles.map((r) => ({ sq: k, cls: r }))) : null;
      const size = journey && team!==opts.playerTeam ? 0 : night && team === opts.playerTeam ? per : hunt ? (team === opts.playerTeam ? (opts.liveStory?8:per) : 0) : opts.training && team !== opts.playerTeam ? 8 : opts.training ? 4 : plan2 ? plan2.length : bc.teamSize;
      for (let i = 0; i < size; i++) {
        const sq = plan2 ? plan2[i].sq : Math.floor(i / per);
        let cls = plan2 ? plan2[i].cls : opts.training ? (['rifleman', 'medic', 'support', 'engineer'] as ClassId[])[i % per] : (bgs[team].templates[sq % 3] ?? SQUAD_TEMPLATES[sq % 3])[i % per] ?? 'rifleman';
        const isPlayer = team === opts.playerTeam && i === 0;
        if (team === opts.playerTeam && sq === 0 && plan2) { if (i === 0) cls = opts.playerClass; }
        else if (team === opts.playerTeam && sq === 0) {
          const mates: ClassId[] = opts.training || hunt || night ? (opts.playerClass === 'medic' ? ['rifleman', 'support', 'engineer'] : opts.playerClass === 'support' ? ['medic', 'rifleman', 'engineer'] : ['medic', 'support', opts.playerClass === 'rifleman' ? 'engineer' : 'rifleman']) : squadAround(opts.playerClass, bgs[team].templates[0], per);
          cls = isPlayer ? opts.playerClass : mates[i - 1] ?? 'rifleman';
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
    for (let team = 0; team < 2; team++) {
      const n = this.teams[team].reduce((a, s) => Math.max(a, s.squad + 1), 0);
      for (let i = 0; i < n; i++) this.squads[team].push({ idx: i, name: SQUAD_NAMES[i % SQUAD_NAMES.length], kind: 'infantry', leader: null, captures: 0 });
    }
    if (sc) for (let team = 0; team < 2; team++) sc.squads[team].forEach((q, k) => { const info = this.squads[team][k]; if (info) { info.kind = q.kind; if (q.name) info.name = q.name; } });
    this.refreshSquads();
    // only a random route draws a number, so other modes keep the same random stream as before
    this.seed = bc.seed && bc.seed > 0 ? Math.floor(bc.seed) : (bc.mode === 'raas' || bc.mode==='caches') ? 1 + Math.floor(Math.random() * 99999) : 0;
    const mode = opts.training ? 'conquest' : bc.mode;
    const frontier = hunt || opts.training || sc ? undefined : opts.frontier;
    this.shop = new FieldShop(this.player, !!hunt || !!frontier, this.ev);
    this.mode = frost ? frostRules : night ? zombieRules : hunt ? huntRules : frontier ? frontierRules :
      journey ?? (fieldId==='cinder' && mode==='convoy' ? cinderRules : fieldId==='reedlight' && mode==='survival' ? reedRules : RULES[mode]) ?? RULES.conquest;
    let objList = this.mode.objectives(this);
    if (layer?.objectives && !journey && this.mode!==reedRules && !opts.training && !colossusMode(mode) && !mechMode(mode)) {
      const keep = objList.filter((o) => layer.objectives!.includes(o.defIdx));
      if (keep.length) objList = keep;
      // starting owners are given by side (west, east); with the sides swapped the east side is team 0
      if (layer.owners && !['invasion', 'siege', 'koth', 'tdm', 'survival','caches','crowns','skirmish','skyfall'].includes(bc.mode)) for (const o of objList) { const k = layer.objectives.indexOf(o.defIdx), side = layer.owners[k]; if (side === 0 || side === 1) o.owner = SIDES_SWAPPED ? 1 - side : side; else if (side === -1) o.owner = -1; }
    }
    // a scenario can say who holds an objective at the start (by letter; team numbers, so no swap applies)
    if (sc?.owners && !opts.training && !['invasion', 'siege', 'koth', 'tdm', 'survival','caches','crowns','skirmish','skyfall'].includes(bc.mode)) for (const o of objList) { const v = sc.owners[OBJ_DEFS[o.defIdx].id]; if (v === 0 || v === 1 || v === -1) o.owner = v; }
    for (const { defIdx, owner: own } of objList) {
      const def = OBJ_DEFS[defIdx], owner = opts.training ? -1 : own;
      this.objectives.push({ idx: this.objectives.length, defIdx, def, owner, control: owner === 0 ? -1 : owner === 1 ? 1 : 0, n: [0, 0], contested: false });
    }
    if (fieldId==='meridian' && mode==='koth' && this.objectives.length) {
      const hill=this.objectives[0];
      hill.def={...hill.def,x:0,z:21};
    }
    this.chain = this.objectives.map((o) => o.idx).sort((a, b) => Math.hypot(this.objectives[a].def.x - HQ[0].x, this.objectives[a].def.z - HQ[0].z) - Math.hypot(this.objectives[b].def.x - HQ[0].x, this.objectives[b].def.z - HQ[0].z));
    if (layer?.order && !opts.training) {
      const ord = (SIDES_SWAPPED ? [...layer.order].reverse() : layer.order).map((d) => this.objectives.find((o) => o.defIdx === d)?.idx ?? -1).filter((i) => i >= 0);
      this.chain = [...ord, ...this.chain.filter((i) => !ord.includes(i))];
    }
    let pool = opts.training ? spawns : battlegroupSpawns(layer ? layerSpawns(spawns, layer) : spawns, bgs as [Battlegroup, Battlegroup]);
    if (sc?.vehicles) pool = pool.filter((sp) => sc.vehicles!.includes(sp.type as VehicleType));
    for (const sp of opts.training ? spawns : scaleVehicles(pool, plan, (x, z) => nav.isBlocked(x, z))) {
      if (hunt || !opts.training && (!bc.vehicles || mode==='skirmish' || mode==='skyfall')) break;
      let variant=bc.transport;
      if(fieldId==='chainhaven' && sp.type==='rover' && variant==='standard')variant='airship';
      if (variant==='train' && ((fieldId!=='valley' && fieldId!=='frostbite') || this.vehicles.some(q=>q.variant==='train' && q.team===sp.team))) variant='standard';
      const v = new Vehicle(this.nextId++, sp, variant);
      if (v.variant==='train') {
        const west=HQ[sp.team].x<0;
        const [x,z,dx,dz]=fieldId==='frostbite' ? frostbiteRail[west?0:1] : west ? [-218,-19,61,-26] : [218,20,-46,20];
        v.home={...sp,x,z,yaw:Math.atan2(-dx,-dz)};
        v.railLength=Math.hypot(dx,dz);
        v.reset();
      }
      if (!opts.training && bgs[sp.team].cargo !== 1) { v.cargoMul = bgs[sp.team].cargo; v.cargo = v.cargoCap; }
      if (sc && v.type === 'truck' && sc.supplies[sp.team]) { v.cargoMul *= 1 + sc.supplies[sp.team] / Math.max(1, v.spec.cargo); v.cargo = v.cargoCap; }
      v.pos.y = this.homeY(v);
      if (sp.team === opts.playerTeam && sp.type === 'rover' && !this.vehicles.some((q) => q.reserved)) v.reserved = true;
      this.vehicles.push(v);
    }
    if(fieldId==='ebbgate' && bc.vehicles && !opts.training){
      for(const team of [0,1] as const)for(const z of [-46,46]){
        const boat=new Vehicle(this.nextId++,{type:'boat',team,x:team?165:-165,z,yaw:team?Math.PI/2:-Math.PI/2});
        boat.pos.y=this.homeY(boat);
        this.vehicles.push(boat);
      }
    }
    // The escort objective needs a visible truck even when a battlegroup
    // trades all its trucks away or the rest of the vehicle pool is off.
    if (!opts.training && mode === 'convoy' && !this.vehicles.some(v=>v.team===0 && v.type==='truck')) {
      const truck = new Vehicle(this.nextId++, { type:'truck', team:0, ...HQ[0], yaw:0 });
      truck.pos.y=this.homeY(truck);
      this.vehicles.push(truck);
    }
    // The airlift uses a clear apron south of the western camp. Keep the ordinary
    // Greywatch vehicle pool and all other missions on this field unchanged.
    if (sc?.openingRide==='heli' && fieldId==='greywatch' && !this.vehicles.some(v=>v.team===0&&v.type==='heli')) {
      const heli=new Vehicle(this.nextId++,{team:0,type:'heli',x:HQ[0].x+20,z:HQ[0].z+46,yaw:-Math.PI/2});
      heli.pos.y=this.homeY(heli);
      this.vehicles.push(heli);
    }
    if (sc && hasJourney(sc)) {
      const add=(type:VehicleType,x:number,z:number,variant:Vehicle['variant']='standard')=>{
        const v=new Vehicle(this.nextId++,{type,team:0,x,z,yaw:-Math.PI/2},variant);
        v.pos.y=this.homeY(v);
        this.vehicles.push(v);
        return v;
      };
      if(maritime(sc)){
        if(!this.vehicles.some(v=>v.team===0&&v.type==='boat'))add('boat',-146,209.4);
        add('rover',-176,220,'airship').deckBase=port.y;
        add('boat',-149,231);
      }else if(sc.id==='crown-winter'&&!this.vehicles.some(v=>v.team===0&&v.type==='truck')){
        add('truck',HQ[0].x+4,HQ[0].z+14);
      }
    }
    if (!bc.respawn && !opts.training) this.ticketsStart = bc.teamSize;
    if (!opts.training && !hunt && !frontier && !frost && !sc && (mechMode(mode) ||
        opts.mech && bc.vehicles && layer?.vehicles!=='none' && mode!=='skyfall' && mode!=='skirmish')) {
      this.mechs=new MechBay(this,mechMode(mode),()=>this.nextId++);
    }
    this.ai = new AISystem(this);
    if (frost) {
      this.frostfall=new Frostfall(this,frost);
      // Do not hand out an extra squad supply pulse on every reconnect.
      if(frost.resume)this.auraT=1;
    } else if (night) {
      this.zombies = new ZombieSurvival(this, night);
    } else if (hunt) {
      this.hunt = new BeastEncounter(this, hunt);
      this.unlimited[opts.playerTeam] = true;
    } else if (!opts.training && !opts.dungeon) {
      this.commanders = [new Commander(this, 0), new Commander(this, 1)];
      if (frontier) this.frontier = new Frontier(this,frontier,opts.bonus);
      else if (colossusMode(mode)) this.colossus = new Colossus(this,mode==='duel');
      else if (mode!=='skyfall' && bc.events && layer?.events !== false) this.events = new BattleEvents(this);
    }
    if (opts.training) { this.duration = Infinity; }
    else this.mode.setup?.(this);
    if (this.colossus?.assault) this.rewards = new SectorRewards(this);
    if (sc) {
      this.scenario = new ScenarioRunner(this, sc);
      for (const s of this.soldiers) if (this.scenario.held(s)) s.respawnT = Infinity;
    }
    this.ev.on('weatherChange', () => { this.vis = visibility(this.battle); });
    this.celebrations = new AiCelebrations(this);
    if (mode==='skyfall' && !hunt && !frontier && !sc) this.drop = new Skydrop(this);
    this.caches=opts.dungeon ? [] : placeFieldCaches(this);
    this.stations = opts.dungeon ? [] : MAP.props.filter(p=>p.k==='aidpost' || p.k==='depotcrate').slice(0,32);
    // squad follows the player by default
    for (const s of this.squad) if (s.ai) s.ai.order = 'follow';
    this.order.type = 'follow';
  }

  // ------------------------------------------------------------------ queries

  groundAt(x: number, z: number, feetY: number) {
    return Math.max(this.terrain.heightAt(x, z), this.col.groundTop(x, z, feetY),
      this.colossus?.groundAt(x,z,feetY) ?? -Infinity);
  }

  /** Keep a swimmer's eyes above the waves, but never pull a jumper down or float through a bridge. */
  infantryFloor(s: Soldier, swimStep = 0) {
    const platform=this.colossus?.platforms.floor(s);
    if(platform!==undefined)return platform;
    let floor = this.groundAt(s.pos.x, s.pos.z, s.pos.y);
    if(s.isPlayer && this.scenario?.journey){
      const craft=this.vehicles.find(v=>v.walker===s&&v.alive);
      if(craft)return craft.pos.y+1.28;
    }
    if(this.scenario?.journey?.carrier)for(const v of this.vehicles){
      if(!v.freighter||!v.alive||s.pos.y<v.pos.y+v.spec.height-.22)continue;
      const dx=s.pos.x-v.pos.x,dz=s.pos.z-v.pos.z,c=Math.cos(v.yaw),sn=Math.sin(v.yaw);
      if(Math.abs(dx*c-dz*sn)<v.spec.hx+.12&&Math.abs(dx*sn+dz*c)<v.spec.hz+.12)
        floor=Math.max(floor,v.pos.y+v.spec.height);
    }
    // Heavy diving suits stay on the ocean floor along the regulator route.
    const surface = this.opts.dungeon || MAP.id==='sounding' ? -Infinity : WATER_Y - 1.14;
    const swimming = floor < surface && s.pos.y < surface + 0.18 && !s.vehicle && !s.climbing;
    const wasSwimming = s.swimming;
    if (swimming !== s.swimming && s.isPlayer) this.ev.emit('step', { sprint: true, wet: true, surface: 'water', quiet: false });
    s.swimming = swimming;
    if (swimming) { s.crouch = s.prone = false; }
    // Use actual depth so a shoal or a low ceiling cannot store up vertical motion.
    if (swimming && wasSwimming && s.isPlayer && s.state==='alive') {
      return Math.max(floor, Math.min(surface, s.pos.y + swimStep));
    }
    return Math.max(surface, floor);
  }

  enemiesOf(team: number) { return this.teams[1 - team]; }

  /** Extra points of interest for the HUD and the map: the convoy, the current battlefield event. */
  points(): { x: number; y: number; z: number; label: string; kind: 'event' | 'convoy' }[] {
    const out: { x: number; y: number; z: number; label: string; kind: 'event' | 'convoy' }[] = [];
    if (this.hunt && this.hunt.hp && !this.player.slots[0].reserve) {
      const { x,y,z } = this.hunt.supply;
      const label=this.hunt.guard?'Supplies':'Trailhead supplies';
      out.push({ x,y:y+2,z,label,kind:'event' });
    }
    const point=this.scenario?.marker();
    if(point)out.push({...point,kind:'event'});
    const e = this.events?.active;
    if (e) out.push({ x: e.x, y: this.terrain.heightAt(e.x, e.z) + 3.5, z: e.z, label: e.title, kind: 'event' });
    const c = this.convoy;
    if (c && c.truck) out.push({ x: c.truck.pos.x, y: c.truck.pos.y + 4.5, z: c.truck.pos.z, label: 'Convoy', kind: 'convoy' });
    return out;
  }

  private battleObjectsDisposed=false;
  /** Release transient colliders on quit as well as on replay. Authored
   * scenery is restored separately by DynamicWorld.reset on the next load. */
  disposeBattleObjects(){
    if(this.battleObjectsDisposed)return;
    this.battleObjectsDisposed=true;
    this.zombies?.forts.dispose();
    this.hunt?.valley?.dispose();
    this.scenario?.journey?.dispose();
    for(const b of this.sandbags)this.col.remove(b.col);
    for(const f of this.fobs)for(const c of f.cols)this.col.remove(c);
    for(const st of this.built)this.col.remove(st.col);
    for(const wreck of this.dyn.wrecks.values())this.col.remove(wreck.col);
    this.dyn.wrecks.clear();
    for(const c of this.dyn.pedestals)this.col.remove(c);
    this.dyn.pedestals.clear();
    // Remove transient routing masks too. A fresh match will register its gates.
    if(this.nav.clearDynamic() && !this.opts.dungeon)this.nav.bakeVehicleGrid(this.col.all,(x,z)=>this.terrain.heightAt(x,z));
  }

  spawnPoints(team: number, preview=false): SpawnPoint[] {
    // The ambient map's HQ is outside the dungeon, including for Hearth recall.
    if (this.opts.dungeon) return [];
    if (this.frostfall) {
      const {x,z}=this.frostfall.order.entry;
      return [{key:'hq',kind:'hq',x,z,ok:true,obj:-1,name:this.frostfall.entryName,note:'Frostfall'}];
    }
    if (this.zombies) {
      const {x,z}=this.zombies.start;
      return [{key:'hq',kind:'hq',x,z,ok:true,obj:-1,name:'Printer Street',note:'Hollow Night'}];
    }
    if (this.drop) {
      const {x,z}=this.drop.base(team);
      return [{ key:'hq',kind:'hq',x,z,ok:true,obj:-1,
        name:this.drop.active?'Skyship deck':'Forward camp',
        note:this.drop.active?'Jump with your squad':'Return to the landing zone' }];
    }
    if (this.hunt) return [{ key: 'hq', kind: 'hq', name: 'Hunting party', note: 'Regroup at the trailhead', x: this.hunt.camp.x, z: this.hunt.camp.z, ok: true, obj: -1 }];
    const out: SpawnPoint[] = [{ key: 'hq', kind: 'hq', name: 'Headquarters', note: 'Always available · vehicles', x: HQ[team].x, z: HQ[team].z, ok: true, obj: -1 }];
    if (this.survival && this.curtains.lines.length && team===this.opts.playerTeam) {
      const {x,z,name}=this.objectives[0].def;
      Object.assign(out[0],{x:x-sideSign(team)*9,z,name:name+' guard',note:'Inside the defences'});
    }
    if(this.colossus){
      // Move the protected reinforcement line up behind the active sector. Never
      // spawn attackers across the chasm, on a blockaded street or past the gate.
      const idx=ironTarget(this,team), defending=team===1&&this.battle.mode==='breakthrough';
      const anchor=this.objectives[idx+(team?1:-1)]?.def;
      const target=this.objectives[idx]?.def;
      if(target && (anchor || defending)){
        const base=defending ? {x:target.x+116,z:target.z} : anchor!;
        let x=base.x, z=base.z;
        if(!defending) x+=(team?-1:1)*22;
        // Keep the initial formation clear of the two machines' footpaths.
        if(this.colossus.symmetric && target.id==='D') z+=team?-22:22;
        const escort=this.colossus.unit(team);
        if(escort && !this.colossus.symmetric && (Math.abs(escort.pos.x-target.x)<90 ||
            this.colossus.assault && (this.colossus.ready(team,idx) ||
              target.id==='C' && this.colossus.assault.chains.stage==='C'))){
          // The escort sets up an intermediate aid post once it has reached
          // the approach. Leave room for the entire formation on the near bank.
          x=target.id==='C'?-260:target.id==='E'?166:target.x-88;
          z=target.z;
        }
        if (!team && this.colossus.assault?.post) ({x,z}=this.colossus.assault.post);
        [x,z]=this.nav.nearestFree(x,z);
        Object.assign(out[0],{name:defending?'Reserve line':'Escort camp',note:'Reinforce sector '+target.id,x,z});
      } else out[0].note='Rally beneath the Colossus';
    }
    if(team===0&&this.scenario?.journey?.carrier){
      out[0].name='Flight deck';out[0].note='Flagship · ferry and airship';
      if(preview){out[0].x=port.x;out[0].z=port.z;}
      if(this.scenario.journey.built)out.push({key:'pier',kind:'hq',name:'Pearl Landing',note:'Western beach',...pier,ok:true,obj:-1});
    }
    for (const o of this.objectives) {
      if(this.colossus && o.idx===ironTarget(this,1-team))continue;
      if (o.owner === team) out.push({ key: 'o' + o.idx, kind: 'obj', name: o.def.name, note: 'Forward spawn', x: o.def.x, z: o.def.z, ok: !o.contested && o.n[1 - team] === 0, obj: o.idx });
    }
    for (const f of this.fobs) {
      if (f.team !== team) continue;
      out.push({ key: 'fob' + f.id, kind: 'fob', name: 'Forward camp · ' + this.gridRef(f.x, f.z), note: `${Math.floor(f.supplies)} construction · ${Math.floor(f.ammo)} ammunition`, x: f.x, z: f.z, ok: f.supplies >= FOB_SPAWN_COST && !this.enemyNear(team, f.x, f.z, 30), obj: -1 });
    }
    for (const st of this.built) {
      if (st.team !== team || st.kind !== 'shelter' || !st.done) continue;
      const f = this.buildSite(team, st.x, st.z);
      const damaged=st.hp<st.maxHp*0.5;
      const note=!f?'Its outpost is gone':damaged?'Repair shelter to 50%':f.supplies<FOB_SPAWN_COST?
        'Needs '+Math.ceil(FOB_SPAWN_COST-f.supplies)+' more construction':this.enemyNear(team,st.x,st.z,25)?'Area contested':'Built by your team';
      out.push({ key: 'st' + st.id, kind: 'fob', name: 'Spawn shelter', note, x: st.x, z: st.z, ok: !!f && !damaged && f.supplies >= FOB_SPAWN_COST && !this.enemyNear(team, st.x, st.z, 25), obj: -1 });
    }
    const r = this.rally;
    if (r && r.team === team) out.push({ key: 'rally', kind: 'rally', name: 'Squad rally point', note: `${r.uses} deployments left`, x: r.x, z: r.z, ok: !this.enemyNear(team, r.x, r.z, 25), obj: -1 });
    for(const point of out) if(!point.ok && point.kind==='fob' && !point.key.startsWith('st')) {
      const site=this.fobs.find(f=>'fob'+f.id===point.key);
      if(site) point.note=site.supplies<FOB_SPAWN_COST?'Needs '+Math.ceil(FOB_SPAWN_COST-site.supplies)+' more construction':'Area contested';
    }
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
  /** Map reference of a place: column letter, row number and a keypad digit inside the square (7 top-left … 3 bottom-right), e.g. "C4-7". */
  gridRef(x: number, z: number) { return gridRef(x, z); }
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
    this.ev.emit('radio', { name: speaker ? speaker.name : 'Command', text, team });
  }

  // ------------------------------------------------------------------ spawning

  private vehicleAtSpawn(x:number,y:number,z:number) {
    return this.vehicles.some(v=>{
      if(!v.alive || y>v.pos.y+v.spec.height+0.5 || y+2<v.pos.y)return false;
      const dx=x-v.pos.x,dz=z-v.pos.z,c=Math.cos(v.yaw),sin=Math.sin(v.yaw);
      // Sweep the oriented footprint through the next 350 ms, including reverse.
      const along=dx*sin+dz*c, half=v.spec.hz+0.9, travel=v.speed*0.35;
      return Math.abs(dx*c-dz*sin)<v.spec.hx+0.9 &&
        along> -half-Math.max(0,travel) && along<half-Math.min(0,travel);
    });
  }

  /** Pick an unobstructed first HQ view before emitting any spawn events. */
  deployPlayer(key: string) {
    const p = this.player;
    if (this.drop || this.mechs?.arena) return this.spawn(p,'hq');
    if (this.hunt || this.zombies || this.frostfall) {
      if (!this.spawn(p, 'hq')) return false;
      for (const s of this.squad) if (s.ai && !s.spawnCount) this.spawn(s, 'hq');
      return true;
    }
    if (key !== 'hq' || p.spawnCount || this.opts.training || this.scenario || (this.survival && this.curtains.lines.length) ||
        this.commanding || this.time > 1.5 || this.tickets[p.team] <= 0) return this.spawn(p,key);
    const mates = this.squad.filter(s => s.ai?.order === 'follow' && !s.spawnCount);
    if (!mates.length) return this.spawn(p,key);

    const hq = this.colossus ? this.spawnPoints(p.team)[0] : HQ[p.team];
    const yaw = this.colossus ? (p.team?1:-1)*Math.PI/2 : Math.atan2(hq.x,hq.z);
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const slots = [[-2.95,4.5], [-1.15,5.6], [2.65,4.4], [1.15,6.1],
      [-2.4,7.4], [3.2,7.1], [-4.85,7.3], [5.1,7.4]];
    const clear = (x:number, z:number, y:number) =>
      Math.abs(x)<MAP_HALF-1 && Math.abs(z)<MAP_HALF-1 && y>WATER_Y &&
      !this.nav.isBlocked(x,z) && !this.vehicleAtSpawn(x,y,z) &&
      !this.col.resolveCircle({x,z},.55,y,1.9,0) &&
      !this.soldiers.some(q => q.spawnCount && (q.pos.x-x)**2+(q.pos.z-z)**2 < 1.65**2);

    // At the repair camp the Colossus straddles the left lane. Put the
    // squad on the open side of the road, clear of its heels and the lamps.
    const apron = !!this.colossus?.assault && p.team === 0;
    const depths = apron ? [3,6,1,10,13] : [10,13,7,16,4];
    const lanes = apron ? [6,5,7,4,9,3,0] : [0,-3,3,-6,6,-9,9];
    for (const depth of depths) for (const side of lanes) {
      const x = hq.x + side*c - depth*sn, z = hq.z - side*sn - depth*c;
      const y = this.terrain.heightAt(x,z);
      if (!clear(x,z,y)) continue;
      const points = [];
      for (let i=0; i<mates.length && i<slots.length; i++) {
        const [lateral,forward] = slots[i];
        const dx = lateral*c - forward*sn, dz = -lateral*sn - forward*c;
        const dy = this.terrain.heightAt(x+dx,z+dz)-y;
        const dist = Math.hypot(dx,dy,dz);
        if (Math.abs(dy)>1.2 || !clear(x+dx,z+dz,y+dy) ||
            this.col.raycast(x,y+1.35,z,dx/dist,dy/dist,dz/dist,dist,_hit)) break;
        if ([.25,.5,.75].some(k => this.vehicleAtSpawn(x+dx*k,y+dy*k,z+dz*k))) break;
        points.push({x:x+dx,z:z+dz,yaw,dx:dx-3.5*sn,dz:dz-3.5*c});
      }
      if (points.length !== mates.length) continue;
      if (!this.spawnAt(p,key,{x,z,yaw})) return false;
      points.forEach((point,i) => {
        const mate = mates[i];
        if (!this.spawnAt(mate,key,point)) return;
        mate.ai!.opening = {dx:point.dx,dz:point.dz,until:this.time+4};
        mate.ai!.idleT = this.time + i*.08;
      });
      return true;
    }
    // A confined or obstructed HQ keeps the regular staggered spawn rules.
    return this.spawn(p,key);
  }

  spawn(s: Soldier, key: string, point?: {x:number;z:number;yaw:number}) {
    if(this.frostfall) {
      if(s.isPlayer && s.spawnCount)return false;
      const at=this.frostfall.opening(s);
      return !!at && this.spawnAt(s,'hq',at);
    }
    if (this.zombies) return this.spawnAt(s,key,point ?? this.zombies.opening(s));
    if(this.mechs?.arena){
      const home=HQ[s.team],slot=this.teams[s.team].indexOf(s);
      const yaw=Math.atan2(home.x,home.z);
      const point=this.mechs.landing(s,home.x-Math.sin(yaw)*(9-8*Math.floor(slot/3)),home.z+[0,-8,8][slot%3],yaw);
      if(!point){s.respawnT=.5;return false;}
      return this.spawnAt(s,'hq',point);
    }
    if (this.drop && !this.drop.active) {
      const {x,z} = this.drop.spawn(s);
      return this.spawnAt(s,'hq',{x,z,yaw:this.drop.yaw(s.team)});
    }
    const opening = s.ai && !s.spawnCount && this.scenario?.sc.squads[s.team][s.squad]?.opening;
    if (opening) {
      const slot = this.squadMembers(s.team,s.squad).indexOf(s);
      return this.spawnAt(s,'hq',{...opening,z:opening.z+2*slot});
    }
    return this.spawnAt(s,key,this.hunt?.opening(s));
  }

  private spawnAt(s: Soldier, key: string, opening?: { x:number; y?:number; z:number; yaw:number }) {
    const pts = this.spawnPoints(s.team);
    let pt = pts.find((p) => p.key === key && p.ok) ?? pts[0];
    let x = opening?.x ?? pt.x, z = opening?.z ?? pt.z;
    const sg = sideSign(s.team);
    for (let i = 0; !opening && i < 12; i++) {
      const wide = this.scale.spawnSpread;
      if (pt.kind === 'hq') { x = pt.x + sg * rand(2, 12 * wide); z = pt.z + rand(-7, 7) * wide; }
      else { const a = rand(0, 6.28), r = pt.kind === 'obj' ? rand(4, 13 * Math.min(1.4, wide)) : rand(2.5, 6 * Math.min(1.4, wide)); x = pt.x + Math.cos(a) * r; z = pt.z + Math.sin(a) * r; }
      if (!this.nav.isBlocked(x, z)) break;
    }
    _p.x = x; _p.z = z;
    // A saved room may be over a blocked street cell. Validate the actual
    // standing volume and support at the saved floor before trying street level.
    const resumeY=opening?.y;
    const floor=this.frostfall && resumeY!==undefined && Number.isFinite(resumeY)
      ?this.groundAt(x,z,resumeY):undefined;
    const restored=floor!==undefined && Math.abs(floor-resumeY!)<.7 &&
      !this.col.resolveCircle({x,z},.4,floor,1.75);
    const y = restored ? floor : this.terrain.heightAt(x, z);
    this.col.resolveCircle(_p, 0.45, y, 1.7);
    // Parked vehicles aren't part of the static nav grid. Walk outward without consuming extra RNG.
    const clear=()=>Math.abs(_p.x)<MAP_HALF-1 && Math.abs(_p.z)<MAP_HALF-1 &&
      !this.nav.isBlocked(_p.x,_p.z) && !this.vehicleAtSpawn(_p.x,this.terrain.heightAt(_p.x,_p.z),_p.z);
    if(!restored && !clear()){
      const search=(ox:number,oz:number,count:number)=>{
        for(let i=0;i<count;i++){
          const a=i*2.399963,r=1.5+Math.floor(i/8)*1.5;
          x=ox+r*Math.cos(a);z=oz+r*Math.sin(a);
          if(this.nav.isBlocked(x,z))continue;
          _p.x=x;_p.z=z;
          this.col.resolveCircle(_p,0.45,this.terrain.heightAt(x,z),1.7);
          if(clear())return true;
        }
        return false;
      };
      if(!search(_p.x,_p.z,64)){
        pt=pts[0];
        if(!search(pt.x,pt.z,160)){
          if(s.ai)s.respawnT=1;
          return false;
        }
      }
    }
    s.pos.set(_p.x, restored ? floor : this.terrain.heightAt(_p.x, _p.z), _p.z);
    s.yaw = opening?.yaw ?? (Math.atan2(-(0 - s.pos.x), -(0 - s.pos.z)) + rand(-0.3, 0.3));
    s.pitch = 0;
    if(this.colossus){
      const target=this.objectives[ironTarget(this,s.team)]?.def;
      const unit=this.colossus.unit(s.team);
      const firstLook=s.isPlayer && unit && !s.spawnCount;
      const look=firstLook && !this.colossus.assault ? unit.pos : target;
      if(look) s.yaw=Math.atan2(s.pos.x-look.x,s.pos.z-look.z);
      if(firstLook)s.pitch=this.colossus.assault ? .065 : .25;
    }
    s.hp = 100;
    s.state = 'alive';
    s.knockdownT = 0; s.lastKnockdown = -Infinity;
    s.crouch = false; s.prone = false; s.clearLean(); s.climbing = false;
    s.vehicle = null; s.seat = -1;
    s.reviveProg = 0; s.reviver = null; s.aid=''; s.treatmentAt=-1; this.tasks.release(s,this.time);
    s.dragging = null; s.carrying = false; s.draggedBy = null;
    s.lastHurtT = -99;
    s.wounds = s.hpLost = 0;
    s.equip(!!this.hunt || !!this.frontier || !!this.frostfall);
    s.loot?.spawn(s);
    s.swimming = s.showBody = s.airborne = s.vaulting = false;
    s.gestureUntil = s.tagReady = s.taggedFor = s.speed = s.walkPhase = 0;
    stopCelebration(s);
    s.gait = new Gait();
    s.impactAt=s.throwAt=s.inspectAt=-99;
    s.impactX=s.impactZ=s.aimWeight=0;
    s.blast=false;
    if (s.preferredSlot < s.slots.length) s.cur = s.preferredSlot;
    if (s===this.player) this.shop.spawn();
    if (s.spawnCount > 0 && !this.opts.training && this.battle.respawn) this.tickets[s.team] = Math.max(0, this.tickets[s.team] - this.mode.spawnCost(this, s.team));
    if (pt.kind === 'rally' && this.rally) {
      this.rally.uses--;
      if (!s.isPlayer) this.lead(20, 'Squad deployed on rally');
      if (this.rally.uses <= 0) this.removeRally(false);
    } else if (pt.kind === 'fob') {
      const f = pt.key.startsWith('st') ? this.buildSite(s.team, pt.x, pt.z) : this.fobs.find((q) => 'fob' + q.id === pt.key);
      if (f) f.supplies = Math.max(0, f.supplies - FOB_SPAWN_COST);
    }
    s.duty=undefined;s.wardUntil=s.wardPoints=0;
    s.spawnCount++;
    if (s === this.player) this.control.deployed();
    if (this.hunt && s.isPlayer && s.spawnCount === 1) {
      // A visible fallback if the supply specialist is separated or down.
      this.dropAmmoBox(s,s.pos.x-2.5*Math.cos(s.yaw),s.pos.z+2.5*Math.sin(s.yaw),this.duration);
    }
    this.scenario?.deploy(s,pt.key);
    if (s.ai) s.ai.onSpawn(this.time);
    this.frostfall?.onSpawn(s);
    this.ev.emit('spawn', s);
    if(this.mechs?.arena) this.mechs.deploy(s,{x:s.pos.x,z:s.pos.z,yaw:s.yaw});
    return true;
  }

  // ------------------------------------------------------------------ combat

  /** Use a normalised direction. Pass the shooter for shots and their previews
   * so both respect friendly fire. Other queries only test opposing soldiers. */
  trace(team: number, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, maxDist: number, ignore: Vehicle | null, shooter?: Soldier): TraceResult {
    const r = this.trace_;
    r.t = maxDist; r.type = 'none'; r.part = -1; r.soldier = null; r.vehicle = null; r.head = false; r.mat = 0; r.nx = 0; r.ny = 1; r.nz = 0;
    r.collider=undefined;
    if (this.col.raycast(ox, oy, oz, dx, dy, dz, r.t, _hit)) { r.t = _hit.t; r.type = 'world'; r.collider=_hit.collider; r.mat = _hit.mat; r.nx = _hit.nx; r.ny = _hit.ny; r.nz = _hit.nz; }
    const tt = this.terrain.raycast(ox, oy, oz, dx, dy, dz, r.t);
    if (tt < r.t) { r.t = tt; r.type = 'ground'; r.nx = 0; r.ny = 1; r.nz = 0; }
    if (dy < -1e-4 && oy > WATER_Y) {
      const tw = (WATER_Y - oy) / dy;
      if (tw < r.t && this.terrain.heightAt(ox + dx * tw, oz + dz * tw) < WATER_Y) { r.t = tw; r.type = 'water'; r.nx = 0; r.ny = 1; r.nz = 0; }
    }
    const customTrace = shooter === this.player ? this.expeditionTrace : undefined;
    const enemies = this.frostfall && shooter ? this.frostfall.foes(shooter)
      : this.battle.friendlyFire && shooter ? this.soldiers : this.teams[1 - team];
    for (let i = 0; i < enemies.length; i++) {
      const s = enemies[i];
      if (s.state !== 'alive' || s.vehicle || s === shooter || (customTrace && s.team !== team)) continue;
      const y=s.bodyY;
      // Fit the short and towering silhouettes before the infantry broad
      // phase. The champion's eclipse and the Goliath's stone are scenery.
      if(s.zombie && (s===this.zombies?.boss?.actor || s.zombie==='colossus' ||
          s.zombie==='blight' || s.zombie==='skitter')){
        const x=s.pos.x,z=s.pos.z;
        const tiny=s.zombie==='skitter',rot=s.zombie==='blight',giant=s.zombie==='colossus';
        const skull=raySphere(ox,oy,oz,dx,dy,dz,x,y+(tiny?.81:rot?1.77:2.54),z,tiny?.21:rot?.29:giant?.43:.38);
        const armour=tiny?Math.min(raySphere(ox,oy,oz,dx,dy,dz,x,y+.51,z,.31),raySphere(ox,oy,oz,dx,dy,dz,x,y+.23,z,.23)):
          Math.min(raySphere(ox,oy,oz,dx,dy,dz,x,y+(rot?1.27:1.94),z,giant?.69:.5),
            raySphere(ox,oy,oz,dx,dy,dz,x,y+(rot?.86:1.26),z,giant?.64:rot?.48:.51),
            raySphere(ox,oy,oz,dx,dy,dz,x,y+(rot?.38:.55),z,giant?.49:rot?.35:.45));
        const hit=Math.min(skull,armour);
        if(hit<r.t){r.t=hit;r.type='soldier';r.soldier=s;r.head=skull<armour;r.vehicle=null;}
        continue;
      }
      const vx = s.pos.x - ox, vy = y + 0.9 - oy, vz = s.pos.z - oz;
      const proj = vx * dx + vy * dy + vz * dz;
      if (proj < -1 || proj > r.t + 1) continue;
      if (vx * vx + vy * vy + vz * vz - proj * proj > 2.2) continue;
      if (s.prone) {
        // lying down: a low, long target
        const hx = -Math.sin(s.yaw), hz = -Math.cos(s.yaw);
        let tp = raySphere(ox, oy, oz, dx, dy, dz, s.pos.x + hx * s.proneReach, s.pos.y + 0.3, s.pos.z + hz * s.proneReach, 0.19);
        const hd = tp < 1e29;
        const tb2 = Math.min(raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, s.pos.y + 0.24, s.pos.z, 0.28), raySphere(ox, oy, oz, dx, dy, dz, s.pos.x - hx * 0.6, s.pos.y + 0.2, s.pos.z - hz * 0.6, 0.26));
        let head2 = hd;
        if (tb2 < tp) { tp = tb2; head2 = false; }
        if (tp < r.t) { r.t = tp; r.type = 'soldier'; r.soldier = s; r.head = head2; r.vehicle = null; }
        continue;
      }
      // The head follows the sight around cover. The chest follows partway
      // while hips and feet remain at the movement column.
      const cr = s.crouch, lx = s.leanX, lz = s.leanZ, drop = s.leanDrop+s.tuck;
      let th = raySphere(ox, oy, oz, dx, dy, dz, s.pos.x + lx, y + (cr ? 1.12 : 1.66) - drop, s.pos.z + lz, 0.2);
      let head = th < 1e29;
      let tb = raySphere(ox, oy, oz, dx, dy, dz, s.pos.x + lx*.6, y + (cr ? 0.78 : 1.22) - drop*.6, s.pos.z + lz*.6, 0.36);
      tb = Math.min(tb, raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, y + (cr ? 0.4 : 0.78), s.pos.z, 0.34));
      if (!cr) tb = Math.min(tb, raySphere(ox, oy, oz, dx, dy, dz, s.pos.x, y + 0.32, s.pos.z, 0.3));
      if (tb < th) { th = tb; head = false; }
      if (th < r.t) { r.t = th; r.type = 'soldier'; r.soldier = s; r.head = head; r.vehicle = null; }
    }
    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      if (v === ignore || (v.mech && !v.alive)) continue;
      const vx = v.pos.x - ox, vz = v.pos.z - oz;
      const proj = vx * dx + vz * dz;
      const margin=Math.max(5,v.spec.hz+1);
      if (proj < -margin || proj > r.t + margin) continue;
      if (Math.abs(vx*dz-vz*dx)>margin+v.spec.hx) continue;
      if(v.alive&&!v.mech&&v.occupied&&v!==shooter?.vehicle){
        const crew=traceCrew(v,enemies,shooter,ox,oy,oz,dx,dy,dz,r.t,!!customTrace);
        if(crew){
          r.type='soldier';r.t=crew.t;r.soldier=crew.soldier;r.head=crew.head;r.vehicle=null;
          continue;
        }
      }
      _box.x = v.pos.x; _box.z = v.pos.z; _box.hx = v.spec.hx; _box.hz = v.spec.hz;
      _box.c = Math.cos(v.yaw); _box.s = Math.sin(v.yaw); _box.y0 = v.pos.y + 0.3; _box.y1 = v.pos.y + v.spec.height;
      const tv = rayBox(_box, ox, oy, oz, dx, dy, dz, r.t, _hit);
      if (tv < r.t) { r.t = tv; r.type = 'vehicle'; r.head=false; r.vehicle = v; r.soldier = null; r.mat = 2; r.nx = _hit.nx; r.ny = _hit.ny; r.nz = _hit.nz; }
    }
    this.hunt?.trace(r,ox,oy,oz,dx,dy,dz);
    this.roamingBeasts?.trace(r,ox,oy,oz,dx,dy,dz);
    this.colossus?.trace(r,team,ox,oy,oz,dx,dy,dz);
    // Only the player can break a glowing lock. Both the preview and the
    // actual hit use the same nearest visible surface, including scenery.
    const chains=shooter?.isPlayer && team===0 ? this.colossus?.assault?.chains : undefined;
    if(chains)for(const side of [0,1] as const) {
      const link=chains.sides[side];
      if(!link.active)continue;
      const {x,y,z}=link.lock, radius=chains.lockRadius;
      const t=raySphere(ox,oy,oz,dx,dy,dz,x,y,z,radius);
      if(t>=r.t || t<.01)continue;
      r.t=t;r.type='chain';r.part=side;r.soldier=r.vehicle=null;r.head=false;r.mat=2;
      r.nx=(ox+t*dx-x)/radius;r.ny=(oy+t*dy-y)/radius;r.nz=(oz+t*dz-z)/radius;
    }
    if(shooter?.isPlayer)this.zombies?.field.trace(r,ox,oy,oz,dx,dy,dz);
    customTrace?.(r, ox, oy, oz, dx, dy, dz);
    if(r.type!=='world')r.collider=undefined;
    return r;
  }

  /** What an outpost holds, for map labels. */
  /** Whether a side knows where an objective is. Only Random Advance and Secure hides any. */
  known(o: Objective, team: number) { return !this.mode.known || this.mode.known(this, o, team); }
  supplyLabel(f: Fob) { return `${Math.round(f.supplies)} BUILD · ${Math.round(f.ammo)} AMMO`; }
  /** Things the teams have built, for the maps. */
  structures(): Structure[] { return this.built; }

  // ------------------------------------------------------------------ squads

  squadMembers(team: number, idx: number) { return this.teams[team].filter((s) => s.squad === idx); }
  squadName(team: number, idx: number) { return this.squads[team][idx]?.name ?? SQUAD_NAMES[idx % SQUAD_NAMES.length]; }
  /** Bring the derived squad data back in line after anyone changes squad: the player's squad list, leaders and fireteams. */
  refreshSquads() {
    if (this.player) this.squad = this.teams[this.player.team].filter((s) => s.squad === this.player.squad);
    for (let team = 0; team < 2; team++) for (const info of this.squads[team]) {
      const mem = this.squadMembers(team, info.idx);
      if (!info.leader || info.leader.squad !== info.idx || info.leader.team !== team) info.leader = mem.find((s) => s.cls === 'leader') ?? mem.find((s) => s.isPlayer) ?? mem[0] ?? null;
      // squads of five or more work as two fireteams unless somebody has arranged them by hand
      const auto = mem.filter((s) => !s.fireteamSet);
      auto.forEach((s, i) => { s.fireteam = mem.length >= 5 && i >= Math.ceil(auto.length / 2) ? 1 : 0; });
    }
    this.ev.emit('squads', null);
  }
  createSquad(team: number, name = '', kind: SquadKind = 'infantry'): SquadInfo | null {
    const list = this.squads[team];
    if (list.length >= MAX_SQUADS) return null;
    const used = new Set(list.map((q) => q.name));
    const info: SquadInfo = { idx: list.length, name: this.cleanName(name) || SQUAD_NAMES.find((n) => !used.has(n)) || 'Squad ' + (list.length + 1), kind, leader: null, captures: 0 };
    list.push(info);
    this.ev.emit('squads', null);
    return info;
  }
  private cleanName(name: string) { return name.replace(/[^\p{L}\p{N} '\-]/gu, '').trim().slice(0, 16); }
  renameSquad(team: number, idx: number, name: string) { const info = this.squads[team][idx], n = this.cleanName(name); if (info && n) { info.name = n; this.ev.emit('squads', null); } return !!info && !!n; }
  setSquadKind(team: number, idx: number, kind: SquadKind) { const info = this.squads[team][idx]; if (info) { info.kind = kind; this.ev.emit('squads', null); } }
  setSquadLeader(team: number, idx: number, s: Soldier) { const info = this.squads[team][idx]; if (!info || s.squad !== idx || s.team !== team) return false; info.leader = s; this.ev.emit('squads', null); return true; }
  setFireteam(s: Soldier, ft: number) { s.fireteam = ft ? 1 : 0; s.fireteamSet = true; this.ev.emit('squads', null); }
  /** Move a soldier (the player included) to another squad of their team. Returns '' or the reason it cannot be done. */
  moveSoldier(s: Soldier, to: number): string {
    if (this.frostfall) return 'The expedition roster is fixed';
    const info = this.squads[s.team][to];
    if (!info) return 'No such squad';
    if (s.squad === to) return '';
    if (this.squadMembers(s.team, to).length >= MAX_SQUAD_SIZE) return `${info.name} is full`;
    if (s.dragging) this.dropCasualty(s);
    s.squad = to; s.fireteamSet = false;
    const p = this.player;
    // the player's own squad follows the player's standing order; everybody else answers to the commander
    for (const q of this.teams[s.team]) {
      if (!q.ai || !(q === s || s.isPlayer)) continue;
      const mine = q.team === p.team && q.squad === p.squad && !this.commanding;
      q.ai.order = mine ? this.order.type : 'none'; q.ai.ox = this.order.x; q.ai.oz = this.order.z; q.ai.oObj = this.order.obj;
      q.ai.goal = -1; q.ai.holdT = 0;
    }
    if (this.rally && s.isPlayer) { /* the old squad keeps nothing: a rally point belongs to the player's squad */ }
    this.refreshSquads();
    return '';
  }
  squadSummary(team: number, idx: number): SquadSummary {
    const info = this.squads[team][idx], mem = this.squadMembers(team, idx);
    const up = mem.filter((s) => s.state === 'alive');
    const sum = (f: (s: Soldier) => number) => mem.reduce((a, s) => a + f(s), 0);
    const at = up.length ? up : mem;
    return {
      idx, name: info?.name ?? '', kind: info?.kind ?? 'infantry', leader: info?.leader?.isPlayer ? 'You' : info?.leader?.name ?? '—', size: mem.length, alive: up.length, down: mem.filter((s) => s.state === 'down').length,
      kills: sum((s) => s.kills), deaths: sum((s) => s.deaths), score: Math.round(sum((s) => s.score)), revives: sum((s) => s.revives), captures: info?.captures ?? 0,
      x: at.length ? at.reduce((a, s) => a + s.pos.x, 0) / at.length : HQ[team].x, z: at.length ? at.reduce((a, s) => a + s.pos.z, 0) / at.length : HQ[team].z,
    };
  }
  /** The player leaves the field for the command post: no death, no ticket, and the squad goes back under the commander. */
  withdraw(p: Soldier): string {
    if (this.frostfall) return 'Reach an extraction point to leave Frostfall';
    if (this.zombies) return 'Stay with your survivors';
    if (this.hunt) return 'Stay with your hunting party';
    if (this.frontier) return 'Use the tactical map to give orders while in the field';
    if (p.state === 'down') return 'You cannot take command while incapacitated';
    if (p.state === 'alive') {
      if (this.time - p.lastHurtT < 5) return 'You cannot take command while under fire';
      if (p.vehicle) this.exitVehicle(p, true);
      this.dropCasualty(p);
      stopCelebration(p);
      p.state = 'dead'; p.deadT = 99; p.hp = 0; p.bleed = 0; p.respawnT = 0;
      this.ev.emit('withdraw', p);
    }
    this.setCommanding(true);
    return '';
  }
  setCommanding(on: boolean, keepOrders = false) {
    if (this.commanding === on) return;
    this.commanding = on;
    for (const s of this.squad) if (s.ai) { s.ai.order = on ? 'none' : this.order.type; s.ai.goal = -1; }
    if (!on && !keepOrders) this.commanders[this.player.team]?.handBack();
    if (keepOrders) this.control.syncSquad(this.player.squad, true);
    this.ev.emit('commanding', on);
  }

  // ------------------------------------------------------------------ wounds and first aid

  startBleed(t: Soldier, forSeconds = MEDICAL.selfStop) {
    if (t.state !== 'alive') return;
    const was = t.bleed > 0;
    t.bleed = MEDICAL.rate; t.bleedT = this.time + forSeconds - MEDICAL.selfStop; t.treatT = 0;
    if (!was) this.ev.emit('bleed', t);
  }
  /** Dress a wound: one bandage from `by`, or a little of a medic's kit when the bandages are gone. */
  bandage(by: Soldier, t: Soldier): boolean {
    if (t.state !== 'alive' || !t.bleed) return false;
    if (by.bandages > 0) by.bandages--;
    else if (by.cls === 'medic' && by.medSupply >= 5) by.medSupply -= 5;
    else return false;
    t.bleed = 0; t.treatT = 0;
    t.hp = Math.min(100, t.hp + MEDICAL.bandageHeal * (by.loot?.healing??1));
    if (by !== t) by.score += 20;
    if (t.ai && t.team === this.player.team && t.squad === this.player.squad && Math.random() < 0.5) this.radio(t.team, t, RADIO2.patched);
    this.ev.emit('bandaged', { target: t, by });
    return true;
  }
  /** Only applied allied support from the active player can earn service
   * credit. Callers exclude self-care, passive regeneration and building. */
  fieldSupport(by:Soldier,kind:'healing'|'repair',amount:number) {
    if (!(amount>0) || this.over) return;
    by[kind]+=amount;
    if (by===this.player) this.ev.emit('fieldSupport',{kind,amount});
  }
  /** Healing from a medical kit. Returns the health actually given; it costs supplies and closes any wound. */
  kitHeal(by: Soldier, t: Soldier, amount: number): number {
    if (t.state !== 'alive') return 0;
    const can = Math.min(amount * (by.loot?.healing??1), 100 - t.hp, by.medSupply / MEDICAL.healCost);
    if (t.bleed && by.medSupply > 0) {
      // The medic can finish before a squadmate's own dressing does.
      t.bleed = 0;
      t.treatT = 0;
      this.ev.emit('bandaged', { target: t, by });
    }
    if (can <= 0) return 0;
    t.hp += can; by.medSupply = Math.max(0, by.medSupply - can * MEDICAL.healCost);
    if (by!==t && t.team===by.team) this.fieldSupport(by,'healing',can);
    return can;
  }
  /** First aid for a downed soldier by someone who cannot revive: the timer holds for a while. Once per casualty. */
  stabilise(by: Soldier, t: Soldier): boolean {
    if (t.state !== 'down' || t.stabT > 0 || by.bandages <= 0) return false;
    by.bandages--;
    t.stabT = this.time + MEDICAL.stabilise;
    by.score += 25;
    this.ev.emit('stabilised', { target: t, by });
    return true;
  }
  startDrag(by: Soldier, t: Soldier): boolean {
    if (t.state !== 'down' || by.state !== 'alive' || by.vehicle || by.dragging || t.draggedBy || t.vehicle || by.team !== t.team) return false;
    if (this.reachableSupply(by,t.pos.x,t.pos.y,t.pos.z,3)===Infinity) return false;
    stopCelebration(by);
    by.dragging = t; t.draggedBy = by; t.reviver = null; by.carrying = false;
    this.ev.emit('drag', { target: t, by });
    return true;
  }
  /** Let go of the casualty this soldier is pulling, if any. */
  dropCasualty(by: Soldier) {
    const t = by.dragging;
    if (!t) return;
    if (by.carrying) {
      t.pos.copy(by.pos);
      t.pos.y = this.groundAt(by.pos.x, by.pos.z, by.pos.y + 0.4);
    }
    by.carrying = false;
    by.dragging = null; t.draggedBy = null;
    this.ev.emit('dragEnd', { target: t, by });
  }
  /** Patients use a passenger seat. Never leave a downed driver in control. */
  haven(s:Soldier,range=0) {
    let best=Infinity, haven:Vehicle|undefined;
    for (const v of this.vehicles) {
      if (!v.spec.heal || v.team!==s.team || !v.alive || Math.abs(v.speed)>=2 || v.eqp<=COMP.disabled ||
          !v.seats.some((p,i)=>i>0 && !p)) continue;
      const d=this.reachableSupply(s,v.pos.x,v.pos.y,v.pos.z,range || v.spec.hz+2.3);
      if(d<best) {best=d; haven=v;}
    }
    return haven;
  }

  careDestination(v:Vehicle) {
    let dest:{x:number;z:number}=HQ[v.team];
    const distance=(p:typeof dest)=>Math.hypot(v.pos.x-p.x,v.pos.z-p.z);
    for(const p of this.stations)if(p.k==='aidpost'&&distance(p)<distance(dest))dest=p;
    for(const p of this.built)if(p.kind==='medstation'&&p.done&&p.hp>0&&p.team===v.team&&distance(p)<distance(dest))dest=p;
    return dest;
  }

  collectPatient(driver:Soldier,t:Soldier,v:Vehicle){
    if(driver!==v.driver || t.state!=='down'||t.vehicle||t.draggedBy||t.reviver||t.team!==driver.team||
      !v.alive||!v.spec.heal||v.gunOut||Math.abs(v.speed)>=1||!this.canReachPatient(driver,t)||this.tasks.owner(t)!==driver)return false;
    return this.seatPatient(driver,t,v);
  }

  loadCasualty(by: Soldier, v: Vehicle) {
    const t = by.dragging;
    if (!t || t.state !== 'down' || by.state !== 'alive' || !v.alive || !v.spec.heal ||
        v.team !== by.team || v.eqp<=COMP.disabled || Math.abs(v.speed) >= 2 || by.pos.distanceTo(v.pos) > v.spec.hz + 2.3) return false;
    return this.seatPatient(by,t,v);
  }

  private seatPatient(by:Soldier,t:Soldier,v:Vehicle) {
    const seat = v.seats.findIndex((o, i) => i > 0 && !o);
    if (seat < 0) return false;
    if(by.dragging===t){
      this.dropCasualty(by);
      this.tasks.release(by,this.time,'complete','patient handed to medical transport');
    }
    v.doorT=1.2;
    v.seats[seat] = t; t.vehicle = v; t.seat = seat; t.pos.copy(v.pos); t.reviver = null;
    this.ev.emit('enterVehicle', { s:t, v });
    if (by.isPlayer) this.notice(t.name + ' aboard · park to provide care', true);
    return true;
  }

  private updateCasualty(s: Soldier, dt: number) {
    const by = s.draggedBy;
    if (!by) return;
    if (by.state !== 'alive' || by.vehicle || by.dist2(s) > 5 * 5) { this.dropCasualty(by); return; }
    if (by.swimming || by.climbing) { this.dropCasualty(by); return; }
    if (by.carrying) {
      s.pos.copy(by.pos);
      s.pos.y += by.crouch ? 0.92 : 1.32;
      s.yaw = by.yaw + Math.PI / 2;
      return;
    }
    // the casualty trails just behind whoever is pulling
    const tx = by.pos.x + Math.sin(by.yaw) * 1.15, tz = by.pos.z + Math.cos(by.yaw) * 1.15, k = -Math.expm1(-dt * 9);
    const nx = s.pos.x + (tx - s.pos.x) * k, nz = s.pos.z + (tz - s.pos.z) * k;
    if (!this.nav.isBlocked(nx, nz)) { s.pos.x = nx; s.pos.z = nz; s.pos.y = this.groundAt(nx, nz, by.pos.y + 1); }
  }

  // ------------------------------------------------------------------ suppression, stamina, spotting

  suppressSoldier(s: Soldier, amount: number) {
    if (amount <= 0 || s.state !== 'alive' || s.vehicle || s.zombie) return;
    const before = s.suppress;
    if(this.liveSkills){
      for(const leader of this.liveSkills.keys()){
        if(activeSignature(this,leader)==='leader'&&inRallyRange(leader,s)){amount*=.5;break;}
      }
    }else if (activeSignature(this,this.player)==='leader' && inRallyRange(this.player,s)) amount*=.5;
    s.suppress = Math.min(1, s.suppress + amount);
    s.suppressT = this.time;
    if (s.isPlayer && before < 0.25 && s.suppress >= 0.25) this.ev.emit('suppressed', s);
  }
  /** Rounds passing close to enemy soldiers pin them down. The soldier who was actually hit is hurt, not suppressed again. */
  private suppressAlong(shooter: Soldier, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, len: number, amount: number, hit: Soldier | null) {
    if (amount <= 0) return;
    const foes = this.teams[1 - shooter.team], R = SUPPRESS.radius;
    for (let i = 0; i < foes.length; i++) {
      const s = foes[i];
      if (s === hit || s.state !== 'alive' || s.vehicle) continue;
      const vx = s.pos.x - ox, vy = s.pos.y + 1.1 - oy, vz = s.pos.z - oz;
      const proj = vx * dx + vy * dy + vz * dz;
      if (proj < 7 || proj > len + 1.5) continue; // not from point-blank, and not beyond where the round stopped
      const miss2 = vx * vx + vy * vy + vz * vz - proj * proj;
      if (miss2 > R * R) continue;
      this.suppressSoldier(s, amount * (1 - Math.sqrt(Math.max(0, miss2)) / R * 0.6) * (s.prone ? 0.6 : 1));
    }
  }
  fixtureNear(s: Soldier) {
    if (s.vehicle || s.dragging || s.state!=='alive') return;
    let best, range=2.15;
    for (const f of this.dyn.fixtures) {
      const x=f.x-s.pos.x, z=f.z-s.pos.z, y=f.y-s.pos.y-1.2;
      if (Math.abs(x)>range || Math.abs(z)>range || Math.abs(y)>1.5) continue;
      const d=Math.hypot(x,y,z);
      if (d<0.01 || d>=range || -Math.sin(s.yaw)*x-Math.cos(s.yaw)*z<0.35*d) continue;
      if (this.col.raycast(s.pos.x,s.pos.y+1.2,s.pos.z,x/d,y/d,z/d,d-0.12,_hit)) continue;
      best=f; range=d;
    }
    return best;
  }

  useFixture(s: Soldier) {
    const f=this.fixtureNear(s);
    if (!f) return;
    if (f.kind==='map') {
      if (s.isPlayer) this.ev.emit('chart');
    } else if (f.kind==='lamp') {
      f.lit=!f.lit;
      this.ev.emit('lantern');
    } else if (f.stock>0 && this.resupply(s)) {
      f.stock--;
      if (s.isPlayer) this.notice('Restocked · '+f.stock+' left');
    } else if (s.isPlayer) this.notice(f.stock?'Pack full':'Cabinet empty');
  }

  /** A paw tap briefly slows a rival. No health loss, stacking or forced camera motion. */
  canTag(s: Soldier, o: Soldier) {
    if(this.frostfall && (this.frostfall.safe(s.pos)||this.frostfall.safe(o.pos)))return false;
    if (s.team===o.team || s.vehicle || o.vehicle || s.dragging || s.swimming ||
        s.state!=='alive' || o.state!=='alive' || o.taggedFor>0 || s.taggedFor>0) return false;
    const x=o.pos.x-s.pos.x, z=o.pos.z-s.pos.z, y=o.pos.y-s.pos.y;
    const d=Math.hypot(x,y,z);
    return d>0 && d<=1.75 && (-Math.sin(s.yaw)*x-Math.cos(s.yaw)*z)>0.55*d &&
      !this.col.raycast(s.pos.x,s.pos.y+0.8,s.pos.z,x/d,y/d,z/d,d,_hit);
  }

  tag(s: Soldier, o: Soldier) {
    if (this.time<s.tagReady || !this.canTag(s,o)) return false;
    stopCelebration(s); stopCelebration(o);
    s.tagReady=this.time+2;
    s.gesture='tag'; s.gestureUntil=this.time+0.38;
    o.taggedFor=0.65; o.gesture='startle'; o.gestureUntil=this.time+0.55;
    if (s.isPlayer) this.notice('Tagged '+o.name+' · slowed');
    if (o.isPlayer) this.notice('Tagged · briefly slowed');
    return true;
  }

  private updateCondition(s: Soldier, dt: number) {
    if (s.taggedFor>0) s.taggedFor=Math.max(0,s.taggedFor-dt);
    const t = this.time;
    if (s.suppress > 0 && t - s.suppressT > SUPPRESS.hold) s.suppress = Math.max(0, s.suppress - SUPPRESS.decay * dt * (this.ledNear(s) ? 1.7 : 1));
    if (s.bleed > 0) {
      if (t - s.bleedT > MEDICAL.selfStop) { s.bleed = 0; s.treatT = 0; this.ev.emit('bleedStop', s); }
      else {
        if (s.hp > MEDICAL.floor) s.hp = Math.max(MEDICAL.floor, s.hp - s.bleed * dt);
        // AI soldiers dress their own wounds once nobody has hit them for a moment; without a bandage they call for a medic
        if (s.ai && t - s.lastHurtT > 2) {
          if (s.bandages > 0) { s.treatT += dt / MEDICAL.bandageTime; if (s.treatT >= 1) this.bandage(s, s); }
          else if (s.treatT === 0) { s.treatT = 0.001; if (s.team === this.player.team) this.radio(s.team, s, RADIO2.bleeding, {}, s.squad === this.player.squad); }
        }
      }
    }
    if (s.sprinting && !s.vehicle) {
      const effort=s.isPlayer&&this.hunt&&this.provisions?.meal==='stew' ? .7 : 1;
      s.stamina = Math.max(0, s.stamina - dt * s.handling.stamina * this.pace.exertion * effort / STAMINA.sprint);
      s.staminaT = t;
      if (s.stamina <= 0) s.winded = true;
    } else if (t - s.staminaT > STAMINA.delay) {
      const rest = (s.vehicle ? 1.5 : s.speed < 0.5 ? (s.prone || s.crouch ? 1.5 : 1.25) : 1) * (s.bleed ? 0.5 : 1);
      const recovery = s === this.player && this.rewards && s.team === 0 ? 1 + this.rewards.recovery / 100
        : s.isPlayer && this.hunt && this.provisions?.meal === 'energy' ? 1.5 : 1;
      s.stamina = Math.min(1, s.stamina + dt * rest * this.pace.recovery * recovery / STAMINA.recover);
      if (s.winded && s.stamina >= STAMINA.again) s.winded = false;
    }
  }
  /** A living squad leader of the soldier's own squad within 18 m (the leader counts for themself). */
  ledNear(s: Soldier) {
    if (s.cls === 'leader') return true;
    const mates = this.teams[s.team];
    for (let i = 0; i < mates.length; i++) { const q = mates[i]; if (q.cls === 'leader' && q.squad === s.squad && q.state === 'alive' && q.dist2(s) < 18 * 18) return true; }
    return false;
  }
  /** How many soldiers of a class a squad has, not counting `except`. */
  classCount(team: number, squad: number, cls: ClassId, except: Soldier | null = null) {
    let n = 0;
    for (const q of this.teams[team]) if (q !== except && q.squad === squad && q.cls === cls) n++;
    return n;
  }
  /** With role limits on, a specialist role is closed once the squad has its share. Returns who holds it, or null when it is free. */
  roleTaken(s: Soldier, cls: ClassId): Soldier | null {
    const lim = CLASSES[cls].limit;
    if (!this.battle.roleLimits || !lim || this.opts.training) return null;
    const holders = this.teams[s.team].filter((q) => q !== s && q.squad === s.squad && q.cls === cls);
    return holders.length >= lim ? holders[0] : null;
  }
  /** Effort that is not sprinting: a jump or a vault. */
  exert(s: Soldier, cost: number) { s.stamina = Math.max(0, s.stamina - cost*this.pace.exertion*(s.loot?.exertion??1)); s.staminaT = this.time; if (s.stamina <= 0) s.winded = true; }

  addMark(team: number, kind: Mark['kind'], x: number, y: number, z: number, by: string, label = '', life = SPOT_LIFE.ping, soldier: Soldier | null = null, vehicle: Vehicle | null = null): Mark {
    // re-reporting the same contact refreshes its mark instead of stacking a second one
    const old = this.marks.find((q) => q.team === team && q.kind === kind && ((soldier && q.soldier === soldier) || (vehicle && q.vehicle === vehicle) || (!soldier && !vehicle && Math.hypot(q.x - x, q.z - z) < 6)));
    if (old) { old.x = x; old.y = y; old.z = z; old.t0 = this.time; old.life = life; old.by = by; return old; }
    const mk: Mark = { id: this.nextId++, team, kind, x, y, z, t0: this.time, life, by, label, soldier, vehicle };
    this.marks.push(mk);
    if (this.marks.length > 60) this.marks.shift();
    this.ev.emit('mark', mk);
    return mk;
  }
  removeMark(mk: Mark) { const i = this.marks.indexOf(mk); if (i >= 0) { this.marks.splice(i, 1); this.ev.emit('markRemove', mk); } }
  /**
   * Report whatever the soldier is looking at: an enemy soldier, vehicle or outpost in view, otherwise a plain map ping
   * on the ground. `reach` multiplies range and mark lifetime (scouts with optics see further and mark for longer).
   */
  spot(s: Soldier, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, reach = 1): Mark | null {
    const range = Math.min(650, 320 * reach) * Math.max(0.5, this.vis), cone = 0.035 / Math.sqrt(reach);
    // optics and recon training keep a report on the map for longer
    reach = Math.min(2, reach) * (s.cls === 'scout' || s.cls === 'leader' ? 1.5 : 1);
    let best: Soldier | null = null, bestV: Vehicle | null = null, bd = 1e9;
    for (const e of this.teams[1 - s.team]) {
      if (e.state !== 'alive' || e.vehicle) continue;
      const vx = e.pos.x - ox, vy = e.pos.y + 1.1 - oy, vz = e.pos.z - oz, d = Math.hypot(vx, vy, vz);
      if (d > range || d < 1) continue;
      const off = Math.acos(Math.min(1, (vx * dx + vy * dy + vz * dz) / d));
      if (off > cone + 1.2 / d) continue;
      if (this.col.raycast(ox, oy, oz, vx / d, vy / d, vz / d, d - 0.5, _hit) || this.terrain.raycast(ox, oy, oz, vx / d, vy / d, vz / d, d - 0.5) < d - 0.5 || this.smoked(ox, oy, oz, e.pos.x, e.pos.y + 1.1, e.pos.z)) continue;
      if (d < bd) { bd = d; best = e; }
    }
    for (const v of this.vehicles) {
      if (!v.alive || v.team === s.team || !v.occupied) continue;
      const vx = v.pos.x - ox, vy = v.pos.y + 1.2 - oy, vz = v.pos.z - oz, d = Math.hypot(vx, vy, vz);
      if (d > range * 1.3 || d < 1) continue;
      const off = Math.acos(Math.min(1, (vx * dx + vy * dy + vz * dz) / d));
      if (off > cone + 3 / d) continue;
      if (this.col.raycast(ox, oy, oz, vx / d, vy / d, vz / d, d - 4, _hit) || this.terrain.raycast(ox, oy, oz, vx / d, vy / d, vz / d, d - 4) < d - 4) continue;
      if (d < bd) { bd = d; bestV = v; best = null; }
    }
    const who = s.isPlayer ? 'You' : s.name;
    if (bestV) {
      s.score += 15;
      this.radio(s.team, s.ai ? s : null, RADIO2.armor, { dir: this.bearing(s.pos.x, s.pos.z, bestV.pos.x, bestV.pos.z) });
      return this.addMark(s.team, 'vehicle', bestV.pos.x, bestV.pos.y + 2.6, bestV.pos.z, who, bestV.spec.name, SPOT_LIFE.vehicle * reach, null, bestV);
    }
    if (best) {
      best.spottedT = this.time;
      s.score += 10;
      if (s.ai) this.radio(s.team, s, RADIO.contact, { dir: this.bearing(s.pos.x, s.pos.z, best.pos.x, best.pos.z) });
      return this.addMark(s.team, 'infantry', best.pos.x, best.pos.y + 2.1, best.pos.z, who, CLASSES[best.cls].name, SPOT_LIFE.infantry * reach, best);
    }
    for (const f of this.fobs) {
      if (f.team === s.team) continue;
      const vx = f.x - ox, vy = f.y + 1 - oy, vz = f.z - oz, d = Math.hypot(vx, vy, vz);
      if (d < range && Math.acos(Math.min(1, (vx * dx + vy * dy + vz * dz) / d)) < cone + 4 / d) { s.score += 25; return this.addMark(s.team, 'outpost', f.x, f.y + 3, f.z, who, 'Enemy outpost', SPOT_LIFE.outpost); }
    }
    // nothing hostile in view: mark the ground under the crosshair
    const r = this.trace(s.team, ox, oy, oz, dx, dy, dz, 400, s.vehicle);
    if (r.type === 'none') return null;
    return this.addMark(s.team, 'ping', ox + dx * r.t, oy + dy * r.t + 0.6, oz + dz * r.t, who, 'Marked position', SPOT_LIFE.ping);
  }
  private updateMarks() {
    for (let i = this.marks.length - 1; i >= 0; i--) {
      const mk = this.marks[i], age = this.time - mk.t0;
      const gone = (mk.soldier && mk.soldier.state !== 'alive') || (mk.vehicle && !mk.vehicle.alive);
      if (age > mk.life || gone) { this.marks.splice(i, 1); this.ev.emit('markRemove', mk); continue; }
      // a mark follows its contact only while somebody on the team can still see it (recently spotted); otherwise it stays where it was last seen
      if (mk.soldier && this.time - mk.soldier.spottedT < 2.5) { mk.x = mk.soldier.pos.x; mk.y = mk.soldier.pos.y + 2.1; mk.z = mk.soldier.pos.z; }
      if (mk.vehicle && age < 6) { mk.x = mk.vehicle.pos.x; mk.y = mk.vehicle.pos.y + (mk.vehicle.mech ? mk.vehicle.spec.height+1 : 2.6); mk.z = mk.vehicle.pos.z; }
    }
  }

  /** Resolve a single attack. Each swing or volley incurs one cooldown. */
  fireGun(s: Soldier, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) {
    if(s.holstered||this.frostfall?.quiet(s))return;
    const slot = s.slot, def = slot.def, item = arsenalItem(def.id);
    const melee = item?.family === 'melee';
    if(isFieldWeapon(def.id) && (slot.ammo<=0 || s.vehicle || s.state!=='alive' || s.swimming))return;
    if (!melee) slot.ammo--;
    s.cooldown = 60 / def.rpm;
    s.chainSword(def.id,this.time,s.cooldown);
    if(s.swordStep===3)s.cooldown*=1.25;
    s.lastShotT = this.time;
    stopCelebration(s);
    if(def.id==='emberwake'){
      this.flameFan(s,ox,oy,oz,dx,dy,dz);
      return;
    }
    if (item?.family === 'shotgun') {
      this.scatter(s, ox, oy, oz, dx, dy, dz);
      return;
    }
    const siege=def.id==='shatterbell', launcher=siege || item?.family==='launcher';
    let r = this.trace(s.team, ox, oy, oz, dx, dy, dz, melee || siege ? def.range : GUN_RANGE, s.vehicle, s);
    // Sweep to either side on a miss, stopping at the first contact. trace reuses its result.
    if (melee && r.type === 'none') {
      r = { ...r };
      for (const side of [-.27, .27]) {
        const x = dx * Math.cos(side) - dz * Math.sin(side), z = dz * Math.cos(side) + dx * Math.sin(side);
        const edge = this.trace(s.team, ox, oy, oz, x, dy, z, def.range, s.vehicle, s);
        if (edge.type === 'soldier' || edge.type === 'beast') { r = edge; dx = x; dz = z; break; }
      }
    }
    this.shatter(ox, oy, oz, dx, dy, dz, r.t);
    if (!melee) this.suppressAlong(s, ox, oy, oz, dx, dy, dz, r.t, def.suppress, r.soldier);
    const ex = ox + dx * r.t, ey = oy + dy * r.t, ez = oz + dz * r.t;
    let dmg = def.dmg*(s.swordStep===3&&r.soldier?1.25:1);
    if (r.t > def.range) dmg *= Math.max(0.45, 1 - (r.t - def.range) / 180);
    if (r.type === 'beast' && item?.family === 'hunt' && !this.over) {
      const gift = item.variant % 3;
      const oldDmg=dmg,oldHp=s.hp,oldStamina=s.stamina;
      if (gift === 0 && (this.hunt ? this.hunt.armor[r.part] > 0 : this.roamingBeasts?.plated(r.part))) dmg *= 1.3;
      if (gift === 1) s.hp = Math.min(100, s.hp + 3);
      if (gift === 2) {
        s.stamina = Math.min(1, s.stamina + .12);
        if (s.stamina >= STAMINA.again) s.winded = false;
      }
      if(s===this.player&&(oldDmg!==dmg||s.hp!==oldHp||s.stamina!==oldStamina))
        this.ev.emit('huntGift',item.id);
    }
    // A pulse damages the building once through its blast, even on a direct hit.
    if (!(melee && r.type==='vehicle') && !(launcher && r.type==='world'))
      this.impact(s, r, dmg, !melee && r.head);
    if (launcher && r.type !== 'none') {
      this.pulse(s, r, ex - .06 * dx, ey - .06 * dy, ez - .06 * dz, dmg * .6);
      this.destruction.blast(ex,ey,ez,pulseRadius,siege?165:65,s,false);
      if(siege && this.battle.destruction!==false){
        // A siege pulse opens local breaches without the blast of a grenade.
        for(const b of this.dyn.sections){
          if(b.stage===3 || b.kind==='span')continue;
          if(b.col===r.collider || Math.hypot(b.x-ex,b.y+b.h/2-ey,b.z-ez)<2.3)this.damageSection(b,1);
        }
        const st=this.built.find(b=>b.col===r.collider);
        if(st && (st.team!==s.team || this.battle.friendlyFire))this.damageStructure(st,180,s);
      }
    }
    this.ev.emit(melee ? 'swing' : 'shot', { s, def, ox, oy, oz, ex, ey, ez, type: r.type, collider:r.collider, mat: r.mat, nx: r.nx, ny: r.ny, nz: r.nz,
      cannon: false, pulseRadius: launcher ? pulseRadius : 0 });
  }

  /** Sample a widening fan against the ordinary shot trace, so cover stops
   * each tongue separately. Resolve the fan before removing any scenery. */
  private flameFan(s:Soldier,ox:number,oy:number,oz:number,dx:number,dy:number,dz:number){
    const def=s.slot.def, dir=new Vector3(), forward=new Vector3(dx,dy,dz);
    const right=Math.abs(dy)>.999?new Vector3(1,0,0):new Vector3(-dz,0,dx).normalize();
    const up=new Vector3().crossVectors(right,forward);
    const rays:{ray:TraceResult;end:Vector3}[]=[];
    for(const [x,y] of flamePattern){
      dir.copy(forward).addScaledVector(right,x).addScaledVector(up,y).normalize();
      const ray={...this.trace(s.team,ox,oy,oz,dir.x,dir.y,dir.z,def.range,null,s)};
      this.shatter(ox,oy,oz,dir.x,dir.y,dir.z,ray.t);
      rays.push({ray,end:new Vector3(ox,oy,oz).addScaledVector(dir,ray.t)});
    }
    const struck=new Set<object>();
    for(const {ray:r,end:p} of rays){
      if(r.collider){
        const target=this.destruction.fuel(r.collider);
        if(!target || struck.has(target))continue;
        struck.add(target);
        this.destruction.flame(target,p.x,p.y,p.z,s);
      }else if(r.type==='soldier' || r.type==='vehicle' || r.type==='colossus'|| r.type==='chain'){
        const target=r.soldier??r.vehicle??this.colossus;
        if(!target)continue;
        if(struck.has(target))continue;
        struck.add(target);
        this.impact(s,r,def.dmg,false);
      }
    }
    const {ray:r,end:p}=rays[0];
    this.ev.emit('shot',{s,def,ox,oy,oz,ex:p.x,ey:p.y,ez:p.z,type:r.type,collider:r.collider,mat:r.mat,nx:r.nx,ny:r.ny,nz:r.nz,
      cannon:false,ends:rays.slice(1).map(h=>h.end)});
  }

  // Soldier hits use the swept blade. Keep a single aimed strike for scenery and beasts.
  strikeScenery(s:Soldier,reach:number){
    const {x,z}=s.pos,y=s.pos.y+s.eye,c=Math.cos(s.pitch);
    const dx=-Math.sin(s.yaw)*c,dy=Math.sin(s.pitch),dz=-Math.cos(s.yaw)*c;
    const r=this.trace(s.team,x,y,z,dx,dy,dz,reach,null,s);
    this.shatter(x,y,z,dx,dy,dz,r.t);
    if(r.type!=='soldier'&&r.type!=='vehicle')this.impact(s,r,s.slot.def.dmg,false);
  }

  private impact(s: Soldier, r: TraceResult, dmg: number, head: boolean, weapon?: string) {
    if (r.type==='world' && r.collider) this.destruction.shot(r.collider,dmg,s);
    else if (r.type === 'beast') (this.hunt ?? this.roamingBeasts)?.hit(s, dmg, r.part);
    else if(r.type==='colossus') this.colossus?.hit(r.part,dmg,s);
    else if(r.type==='chain' && s.isPlayer && (r.part===0 || r.part===1))
      this.colossus?.assault?.chains.release(r.part,'hit');
    else if(r.type==='propane')this.zombies?.field.ignite(r.part);
    else if (r.type === 'soldier') this.hitSoldier(s, r.soldier!, dmg, head, weapon);
    else if (r.type === 'vehicle') {
      const v = r.vehicle!;
      if (v.alive && v.team !== s.team) {
        const hp=v.hp;
        this.damageVehicle(v, dmg * v.spec.bulletFactor * (!s.vehicle && s.loot ? s.loot.plating() : 1), s);
        this.ev.emit('hit', { attacker: s, vehicle: v, head: false, killed: false, damaging:v.hp<hp });
      }
    }
  }

  hitSoldier(s: Soldier, target: Soldier, dmg: number, head: boolean, weapon = s.slot.def.name, execution=false) {
    const guard=this.bladeOf(target);
    if(guard&&(execution||s.slot.def.kind==='gun'||this.bladeOf(s)?.active))
      dmg=guard.block(this,s,dmg);
    if(dmg<=0)return false;
    let mul = head ? 1.9 : 1;
    if (!s.isPlayer) mul *= target.isPlayer ? 0.5 * DIFFICULTY[this.battle.difficulty].dmg : 0.75;
    if (s.loot && !s.vehicle && s.team!==target.team) mul*=s.loot.strike(head,false,target);
    if (target.team === s.team && !this.frostfall) mul *= 0.4;
    const hp=target.hp, killed = this.damage(target, dmg * mul, s, head, false, weapon,undefined,execution);
    this.ev.emit('hit', { attacker: s, target, head, killed, damaging:target.hp<hp });
    return killed;
  }

  /** Resolve the whole fan before damage so a fallen actor cannot expose a second one mid-volley. */
  private scatter(s: Soldier, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number) {
    const def = s.slot.def, forward = new Vector3(dx, dy, dz);
    const right = Math.abs(dy) > .999 ? new Vector3(1,0,0) : new Vector3(-dz,0,dx).normalize();
    const up = new Vector3().crossVectors(right, forward).normalize(), dir = new Vector3();
    const hits: { ray: TraceResult, dmg: number }[] = [], ends: Vector3[] = [];
    const pellets:Pick<TraceResult,'type'|'mat'|'collider'|'nx'|'ny'|'nz'>[]=[];
    let center!: TraceResult;
    for (const [x, y] of scatterPattern) {
      dir.copy(forward).addScaledVector(right, x * .042).addScaledVector(up, y * .042).normalize();
      const ray = { ...this.trace(s.team, ox, oy, oz, dir.x, dir.y, dir.z, GUN_RANGE, s.vehicle, s) };
      this.shatter(ox, oy, oz, dir.x, dir.y, dir.z, ray.t);
      if (!x && !y) center = ray;
      else {
        ends.push(new Vector3(ox, oy, oz).addScaledVector(dir, ray.t));
        const {type,mat,collider,nx,ny,nz}=ray;
        pellets.push({type,mat,collider,nx,ny,nz});
      }
      if (!ray.collider && ray.type !== 'soldier' && ray.type !== 'beast' && ray.type !== 'vehicle' && ray.type !== 'colossus' && ray.type!=='chain' && ray.type!=='propane') continue;
      const dmg = def.dmg / scatterPattern.length * Math.min(1, def.range / Math.max(.01, ray.t));
      const same = hits.find(({ray: h}) => h.type === ray.type && h.collider===ray.collider && h.soldier === ray.soldier && h.vehicle === ray.vehicle && h.part === ray.part);
      if (same) same.dmg += dmg;
      else hits.push({ ray, dmg });
    }
    this.suppressAlong(s, ox, oy, oz, dx, dy, dz, center.t, def.suppress, center.soldier);
    for (const {ray, dmg} of hits) this.impact(s, ray, dmg, false);
    this.ev.emit('shot', { s, def, ox, oy, oz, ex: ox + dx * center.t, ey: oy + dy * center.t, ez: oz + dz * center.t,
      type: center.type, collider:center.collider, pellets, mat: center.mat, nx: center.nx, ny: center.ny, nz: center.nz, cannon: false, ends });
  }

  /** A pulse ripples to nearby characters once. It never stacks with the direct hit. */
  private pulse(s: Soldier, direct: TraceResult, x: number, y: number, z: number, dmg: number) {
    if (direct.type !== 'beast') this.hunt?.blast(s, x, y, z, pulseRadius, dmg);
    this.roamingBeasts?.blast(s,x,y,z,pulseRadius,dmg,direct.type==='beast'?direct.part:undefined);
    for (const target of this.soldiers) {
      if (target === s || target === direct.soldier || target.state !== 'alive' || target.vehicle ||
          (s.team === target.team && !this.battle.friendlyFire)) continue;
      const dx = target.pos.x - x, dy = target.pos.y + 1 - y, dz = target.pos.z - z;
      const d = Math.hypot(dx, dy, dz);
      if (d >= pulseRadius) continue;
      if (d > .01 && (this.col.raycast(x, y, z, dx / d, dy / d, dz / d, d, _hit) ||
          this.terrain.raycast(x, y, z, dx / d, dy / d, dz / d, d, .5) < d)) continue;
      this.hitSoldier(s, target, dmg * (1 - d / pulseRadius), false);
    }
  }

  fireMount(v: Vehicle, shooter: Soldier) {
    const gun = v.mountAt(shooter.seat);
    if (!gun || !v.alive || v.gunOut || gun.cooldown > 0 || gun.ammo <= 0 ||
        v.seats[gun.seat] !== shooter || shooter.state !== 'alive' || shooter.vehicle !== v) return false;
    setMountAim(v, gun, gun.yaw, gun.pitch);
    mountRay(v, gun, muzzle, shotDir);
    const { x: ox, y: oy, z: oz } = muzzle, { x: dx, y: dy, z: dz } = shotDir;
    const missile = gun.kind === 'missile';
    gun.cooldown = (missile ? .85 : .105) * (v.eqp <= COMP.damaged ? 1.6 : 1);
    gun.ammo--;
    shooter.lastShotT = this.time;
    if (missile) {
      this.missiles.push({ pos: muzzle.clone(), dir: shotDir.clone(), range: gun.range, owner: shooter, aircraft: v,
        speed:125*(shooter.loot?.flightSpeed(v)??1) });
      gun.side *= -1;
      this.ev.emit('shot', { s: shooter, def: null, mounted: true, missile: true, cannon: true,
        ox, oy, oz, ex: ox + dx * 6, ey: oy + dy * 6, ez: oz + dz * 6, type: 'none' });
    } else {
      const r = this.trace(shooter.team, ox, oy, oz, dx, dy, dz, gun.range, v, shooter);
      this.ev.emit('shot', { s: shooter, def: null, mounted: true, cannon: false,
        ox, oy, oz, ex: ox + dx * r.t, ey: oy + dy * r.t, ez: oz + dz * r.t,
        type: r.type, collider:r.collider, mat: r.mat, nx: r.nx, ny: r.ny, nz: r.nz });
      this.suppressAlong(shooter, ox, oy, oz, dx, dy, dz, r.t, .16, r.soldier);
      this.impact(shooter, r, 32*(shooter.loot?.vehiclePower(v)??1), r.head, 'Mounted gun');
    }
    return true;
  }

  /** Sweep the distance travelled this tick so moving targets and cover can intercept a launch. */
  private updateMissiles(dt: number) {
    for (let i = this.missiles.length - 1; i >= 0; i--) {
      const missile = this.missiles[i], { pos, dir, owner, aircraft } = missile;
      const r = this.trace(owner.team, pos.x, pos.y, pos.z, dir.x, dir.y, dir.z, Math.min((missile.speed??125) * dt, missile.range), aircraft, owner);
      pos.addScaledVector(dir, r.t);
      missile.range -= r.t;
      if (r.type === 'none' && missile.range > 0) continue;
      this.missiles.splice(i, 1);
      if (r.type === 'none') continue;
      const power=owner.loot?.vehiclePower(aircraft)??1;
      if (r.vehicle?.alive && r.vehicle.team !== owner.team) {
        this.damageVehicle(r.vehicle, 215*power, owner);
        this.ev.emit('hit', { attacker: owner, vehicle: r.vehicle, head: false, killed: !r.vehicle.alive });
      }
      pos.addScaledVector(dir, -.15);
      this.explode(pos.x, pos.y + .12, pos.z, 6.6, 140*power, owner, 'Air missile', false);
    }
  }

  fireCannon(v: Vehicle, shooter: Soldier) {
    if (v.operator !== shooter || shooter.vehicle !== v || shooter.state !== 'alive') return false;
    if (v.cooldown > 0 || v.ammo <= 0 || !v.alive || v.gunOut) return false;
    const frame=v.mech && MECH_FRAMES[v.mech.frame];
    const big = v.spec.gun === 2 || v.mech?.frame==='siege';
    const wname = frame ? v.spec.name : big ? 'Tank Cannon' : 'Autocannon';
    v.cooldown = frame ? (v.ammo===1?2.4:frame.cycle*(v.abilityUntil>this.time && v.mech?.frame==='assault'?.67:1)) :
      (big ? 3.3 : 0.38) * (v.seats.some((q) => q && q.cls === 'crewman') ? 0.8 : 1) * (v.eqp <= COMP.damaged ? 1.6 : 1);
    v.ammo--;
    const len = cannonRay(v, muzzle, shotDir);
    const { x, y, z } = muzzle, { x: dx, y: dy, z: dz } = shotDir;
    const r = {...this.trace(shooter.team, x, y, z, dx, dy, dz, CANNON_RANGE + len, v, shooter)};
    const ex = x + dx * r.t, ey = y + dy * r.t, ez = z + dz * r.t;
    const flash = Math.min(len, r.t * .95);
    let ox = x + dx * flash, oy = y + dy * flash, oz = z + dz * flash;
    shooter.lastShotT = this.time;
    // Converge the animated arm on the same hit point as the pilot's sight.
    // Keep the flash and exhaust out of the first-person camera.
    if(frame){
      const forward=Math.min(2.2,r.t*.6), arm=v.spec.hx*.85;
      ox+=dx*forward+Math.cos(v.turretYaw)*arm;
      oz+=dz*forward-Math.sin(v.turretYaw)*arm;
      oy+=dy*forward-v.spec.height*.3;
    }
    this.ev.emit('shot', { s: shooter, def: null, ox, oy, oz, ex, ey, ez, type: r.type, collider:r.collider, mat: r.mat, nx: r.nx, ny: r.ny, nz: r.nz, cannon: true, big });
    this.suppressAlong(shooter, x, y, z, dx, dy, dz, r.t, big ? 0.5 : 0.25, r.soldier);
    if (r.type !== 'none') {
      const target = r.soldier, vehicle = r.vehicle;
      const hp = target?.hp ?? vehicle?.hp ?? 0;
      const power=shooter.loot?.vehiclePower(v)??1;
      if (target) this.damage(target, power*(frame?.power ?? (big ? 400 : 160)), shooter, false, true, wname);
      if (vehicle?.alive && vehicle.team !== shooter.team) this.damageVehicle(vehicle, power*(frame?.power ?? (big ? 950 : 190)), shooter);
      if(!frame || big)this.explode(ex - dx * 0.2, ey - dy * 0.2 + 0.1, ez - dz * 0.2, frame ? 4.2 : big ? 7.5 : 4.6, power*(frame ? 65 : big ? 230 : 90), shooter, wname, false);
      else if (r.type === 'colossus') this.colossus?.hit(r.part, frame.power*power, shooter);
      // The blast can finish the direct target. Confirm it last so splash
      // damage on a bystander doesn't replace the player's hit marker.
      if (target && target.hp < hp) this.ev.emit('hit', { attacker: shooter, target, head: false, killed: target.state !== 'alive' });
      if (vehicle && vehicle.hp < hp) this.ev.emit('hit', { attacker: shooter, vehicle, head: false, killed: !vehicle.alive });
    }
    return true;
  }

  /** Apply damage. Returns true when the target went down or died. */
  damage(t: Soldier, amount: number, attacker: Soldier | null, head = false, explosive = false, weapon = '', source?: Structure, execution=false): boolean {
    if (t.state !== 'alive') return false;
    if (this.expeditionHit && t.team !== this.player.team) return this.expeditionHit(t, amount, attacker, head, explosive, weapon);
    if(this.colossus?.assault?.complete)return false;
    if(this.frostfall && (this.frostfall.safe(t.pos) || attacker && this.frostfall.safe(attacker.pos)))return false;
    if (this.zombies) {
      amount = this.zombies.damage(t,attacker,amount,head);
      if (amount <= 0) return false;
    }
    if(this.hunt&&this.provisions&&t.team===this.player.team){
      const {armor,meal}=this.provisions;
      if(t===this.player&&armor)amount*=.9;
      if(t===this.player&&meal==='elixir'||t!==this.player&&meal==='feast')amount*=.8;
    }
    if(this.colossus) amount*=this.colossus.protect(t);
    if (this.rewards && t === this.player && t.team === 0) amount *= 1 - this.rewards.protection / 100;
    if(activeSignature(this,t)==='rifleman') amount*=.85;
    if(this.liveSkills||this.powers.bulwark){
      amount=absorbBulwark(this,t,amount);
      if(amount<=0)return false;
    }
    if (t===this.player ? this.powers.bramble : this.liveSkills?.get(t)?.powers.bramble) {
      const lead=this.player;
      try{this.player=t;amount=absorbBramble(this,amount);}finally{this.player=lead;}
      if (amount<=0) return false;
    }
    if (this.loot && t.team===this.player.team) {
      amount=this.loot.absorb(t,amount,attacker===null&&!source);
      if (amount<=0) return false;
    }
    if(amount>0&&t.wardUntil>this.time&&t.wardPoints>0&&attacker&&attacker.team!==t.team){
      const absorbed=Math.min(t.wardPoints,amount);
      t.wardPoints-=absorbed;
      amount-=absorbed;
      if(amount<=0)return false;
    }
    if(amount>=t.hp && this.zombies?.saveHeart(t))return false;
    const loss = Math.max(0, Math.min(t.hp, amount));
    if (loss > 0) { t.wounds++; t.hpLost += loss; }
    t.hp -= amount;
    t.lastHurtT = this.time;
    stopCelebration(t);
    // Credit the builder without disclosing their location to the HUD or AI.
    if (source) { t.hurtX = source.x; t.hurtZ = source.z; t.lastAttacker = null; }
    else if (attacker) { t.hurtX = attacker.pos.x; t.hurtZ = attacker.pos.z; t.lastAttacker = attacker; }
    const origin=source??attacker?.pos;
    if(origin||explosive)t.impact(this.time,origin?.x??t.pos.x,origin?.z??t.pos.z,amount,explosive);
    this.ev.emit('hurt', { target: t, amount, attacker, loss, directional: !!source || !!attacker && attacker !== t });
    if (t.hp > 0) {
      if (amount >= MEDICAL.bleedMin && !this.opts.training && !this.zombies && !t.zombie && !t.vehicle && Math.random() < MEDICAL.bleedChance) this.startBleed(t);
      return false;
    }
    t.hp = 0;
    if (attacker && attacker !== t && (attacker.team !== t.team || this.frostfall?.foes(attacker).includes(t))) {
      attacker.kills++;
      attacker.score += head ? 125 : 100;
      if (attacker.ai && !this.zombies && !this.frostfall && Math.random() < 0.25) this.radio(attacker.team, attacker, RADIO.kill);
      if (attacker.ai && attacker.team === this.player.team && attacker.squad === this.player.squad && this.order.type !== 'none' && this.player.state === 'alive') this.lead(10, '');
    } else if (attacker && attacker !== t && attacker.team === t.team) attacker.score -= 100;
    this.ev.emit('kill', { attacker, target: t, weapon, head });
    const instant = this.zombies ? !!t.zombie : execution || explosive || this.opts.training || (head && Math.random() < 0.55) || !!t.vehicle;
    if (instant || this.frostfall) this.kill(t);
    else {
      this.dropCasualty(t);
      t.bleed = 0; t.treatT = 0; t.stabT = -99;
      t.state = 'down';
      t.downT = DOWN_TIME;
      t.reviveProg = 0;
      t.reviver = null; t.aid=''; t.treatmentAt=-1;
      if (t.ai && Math.random() < 0.6) this.radio(t.team, t, RADIO.down);
      this.ev.emit('down', { target: t, attacker });
    }
    return true;
  }

  kill(t: Soldier) {
    if (t.state === 'dead') return;
    stopCelebration(t);
    if (t.vehicle) this.exitVehicle(t, true);
    this.dropCasualty(t);
    if (t.draggedBy) this.dropCasualty(t.draggedBy);
    t.bleed = 0;
    t.state = 'dead';
    t.deadT = 0;
    t.deaths++;
    if (this.battle.morale) for (const q of this.teams[t.team]) {
      if (q.ai && q.squad===t.squad && q.state==='alive') q.morale=Math.max(0,q.morale-24);
    }
    t.hp = 0;
    const wave=this.battle.waves;
    const wait=wave===15 || wave===30 ? Math.ceil((this.time+4)/wave)*wave-this.time :
      (this.battle.mode==='skirmish'||this.drop)?3:RESPAWN_TIME + (t.isPlayer ? 0 : rand(0,5));
    t.respawnT=this.frostfall?this.frostfall.delay(t):this.zombies?Infinity:this.mechs?.arena?4:this.opts.training?4:!this.battle.respawn?Infinity:wait;
    if (t === this.player && Number.isFinite(t.respawnT) && !this.mechs?.arena) this.control.playerLost();
    this.ev.emit('dead', { target: t });
  }

  /** One source of assisted care per tick. A full seat, height difference or wall cannot confer remote care. */
  private aidSource(s:Soldier) {
    if (s.reviver || s.draggedBy) return;
    for (const v of this.vehicles) {
      if (!v.spec.heal || !v.alive || v.team!==s.team || v.eqp<=COMP.disabled || Math.abs(v.speed)>=2) continue;
      if (s.vehicle===v || (!s.vehicle && s.dist2(v)<64 && this.reachableSupply(s,v.pos.x,v.pos.y,v.pos.z,8)<Infinity)) return v;
    }
    if (s.vehicle) return;
    for(const point of this.stations) if (point.k==='aidpost' &&
      Math.hypot(s.pos.x-point.x,s.pos.z-point.z)<5 &&
      Math.abs(s.pos.y-this.terrain.heightAt(point.x,point.z))<1.7) return point;
    for(const point of this.built) if (point.kind==='medstation' && point.done && point.team===s.team &&
      Math.hypot(s.pos.x-point.x,s.pos.z-point.z)<5 && Math.abs(s.pos.y-point.y)<1.7) return point;
  }

  private updatePatient(s:Soldier,dt:number) {
    // Casualties no longer run infantry movement. Keep their treatment point
    // outside trunks, closed doors and new obstacles just as for walking AI.
    if(!s.vehicle && !s.draggedBy)this.col.resolveCircle(s.pos,0.4,s.pos.y,0.9);
    if (s.reviver && (s.reviver.state!=='alive' || s.reviver.vehicle || s.reviver.pos.distanceToSquared(s.pos)>9 ||
        this.time-s.treatmentAt>0.2)) s.reviver=null;
    if (s.reviver?.celebration) stopCelebration(s.reviver);
    const source=this.aidSource(s);
    s.aid=source ? ('seats' in source ? 'Medical transport':'Aid station') : '';
    if (source) {
      s.reviveProg+=dt/5;
      if (s.reviveProg>=1) {
        const driver='seats' in source?source.driver:null;
        this.revive(s,driver??s);
        if (driver) driver.score+=50;
        if (s.vehicle && s.ai) this.exitVehicle(s);
      }
    } else {
      if (this.time>s.stabT && !s.vehicle?.spec.heal) s.downT-=dt;
      if (!s.reviver) s.reviveProg=Math.max(0,s.reviveProg-dt*0.5);
      if (s.downT<=0) this.kill(s);
    }
  }

  revive(t: Soldier, by: Soldier) {
    if (t.state !== 'down') return;
    t.state = 'alive';
    // a medic with supplies left brings a soldier back in good shape; anyone else, or an empty kit, only just
    const kit = by!==t && by.cls === 'medic' && by.medSupply >= MEDICAL.reviveCost;
    if (kit) by.medSupply -= MEDICAL.reviveCost;
    t.hp = kit ? 70 : 40;
    t.bleed = 0;
    if (t.draggedBy) this.dropCasualty(t.draggedBy);
    t.reviveProg = 0; t.reviver = null;
    t.lastHurtT = this.time;
    t.aid='';
    const assigned=this.tasks.owner(t);
    if (assigned) {
      if(assigned.vehicle?.spec.heal&&this.tasks.jobs.get(assigned)?.duty==='transport')assigned.vehicle.braking=false;
      this.tasks.release(assigned,this.time,assigned===by?'complete':'cancel',assigned===by?'revived':'treated by another');
    }
    if (by!==t) by.revives++;
    if (this.battle.morale) {
      t.morale=Math.max(60,t.morale);
      if(by!==t) by.morale=Math.min(100,by.morale+22);
      if (t!==by && t.companion && by.isPlayer) {
        t.gesture='wave'; t.gestureUntil=this.time+1;
        this.notice(t.name+' · Thanks for coming back!');
      }
    }
    if (by!==t) by.score += 75;
    if (t.ai) t.ai.onSpawn(this.time - 5);
    if (t.isPlayer && t!==by) this.radio(t.team, by, RADIO.revived, {}, true);
    this.ev.emit('revive', { target: t, by });
  }

  damageVehicle(v: Vehicle, amount: number, attacker: Soldier | null) {
    if (!v.alive) return;
    if(v.mech?.frame==='siege' && v.abilityUntil>this.time)amount*=.5;
    if (v.driver?.loot) amount*=v.driver.loot.vehicleArmor(v);
    if(this.fleet)amount=this.fleet.absorb(v,amount);
    if(amount<=0)return;
    if(v.mech && v.driver?.isPlayer && amount>0)this.ev.emit('mechImpact',{v,amount,attacker});
    v.hp -= amount;
    // a solid hit can also damage what makes the vehicle move or what it carries
    const f = amount / v.spec.hp;
    if (f > 0.03 && v.hp > 0 && !v.convoy && !v.mech) {
      const mob = Math.random() < 0.5, was = compState(mob ? v.mob : v.eqp), loss = f * 1.7 * (0.5 + Math.random());
      if (mob) v.mob = Math.max(0, v.mob - loss); else v.eqp = Math.max(0, v.eqp - loss);
      const now = compState(mob ? v.mob : v.eqp);
      if (now !== was) this.ev.emit('vehicleComp', { v, part: mob ? 'mobility' : 'equipment', state: now });
    }
    if (v.hp > 0) return;
    v.hp = 0;
    v.alive = false;
    v.respawnT = 50 * (this.battle.vehicleRespawn && this.battle.vehicleRespawn > 0 ? this.battle.vehicleRespawn : 1);
    if (this.battle.vehicleTickets && this.battle.respawn && !this.opts.training && !v.convoy) this.tickets[v.team] = Math.max(0, this.tickets[v.team] - v.spec.tickets);
    v.speed = 0;
    for (const s of v.seats) {
      if (!s) continue;
      if (attacker && attacker.team !== s.team) { attacker.kills++; attacker.score += 100; }
      this.ev.emit('kill', { attacker, target: s, weapon: 'Vehicle destroyed', head: false });
      this.kill(s);
    }
    v.seats.fill(null);
    if (attacker) attacker.score += 150;
    if (attacker && attacker.team===1-v.team && !this.over) attacker.enemyWrecks++;
    v.tow=null; v.requested=false;
    for (const rig of this.vehicles) if (rig.tow===v) rig.tow=null;
    const assigned=this.tasks.owner(v);
    if (assigned) this.tasks.release(assigned,this.time,'cancel','vehicle destroyed');
    if (v.spec.move==='ground' && !v.afloat && !v.mech) {
      const {x,y,z}=v.pos, {hx,hz,height}=v.spec;
      this.dyn.wrecks.set(v.id,{
        col:this.col.addBox(x,z,hx,hz,v.yaw,y-0.2,y+height*0.8,MAT_STONE),
        nav:this.nav.addDynamic(x,z,hx,hz,v.yaw)
      });
      this.dyn.navDirty=true;
    }
    this.ev.emit('vehicleDestroyed', v);
    this.ev.emit('explosion', { x: v.pos.x, y: v.pos.y + 1, z: v.pos.z, r: 7, big: true });
  }

  explode(x: number, y: number, z: number, radius: number, dmg: number, owner: Soldier | null, weapon: string, selfDamage = true) {
    if (owner) (this.hunt ?? this.roamingBeasts)?.blast(owner,x,y,z,radius,dmg);
    this.colossus?.blast(x,y,z,dmg,owner,radius);
    this.ev.emit('explosion', { x, y, z, r: radius, big: radius > 6 });
    for (const s of this.soldiers) {
      if (s.state === 'dead' || s.vehicle) continue;
      const friendly = owner ? s.team === owner.team : false;
      if (friendly && !this.battle.friendlyFire && !(s === owner && selfDamage)) continue;
      if (s === owner && !selfDamage) continue;
      const dx = s.pos.x - x, dy = s.pos.y + 0.9 - y, dz = s.pos.z - z;
      const d = Math.sqrt(dx * dx + dy * dy + dz * dz);
      // close blasts pin soldiers down even when they do no harm
      if (d < radius * 2.2 && s.state === 'alive' && !(friendly && !this.battle.friendlyFire)) this.suppressSoldier(s, 0.75 * (1 - d / (radius * 2.2)));
      if (d > radius) continue;
      if (s.state === 'down') { if (d < radius * 0.5) this.kill(s); continue; }
      let k = 1 - d / radius;
      if (d > 1 && this.col.raycast(x, y + 0.3, z, dx / d, dy / d, dz / d, d - 0.4, _hit)) k *= 0.3;
      let amount = dmg * (0.25 + k);
      if (s === owner) amount *= 0.6;
      if (owner && owner.ai && s.isPlayer) amount *= 0.6;
      const killed = this.damage(s, amount, owner, false, amount > 130, weapon);
      // Body response follows the blast centre. HUD and AI attribution stay separate.
      s.impact(this.time,x,z,amount,true);
      if (owner && owner !== s) this.ev.emit('hit', { attacker: owner, target: s, head: false, killed });
    }
    for (const p of this.dyn.panes) if (!p.broken && Math.hypot(p.x - x, p.y - y, p.z - z) < radius * 1.6) this.breakPane(p);
    if (this.battle.destruction !== false) {
      this.destruction.blast(x,y,z,radius,dmg,owner);
      for (const b of this.dyn.sections) {
        const distance = Math.hypot(b.x-x,b.y+b.h/2-y,b.z-z);
        if (distance < radius + b.w*0.25) this.damageSection(b, distance < radius*0.45 ? 3 : 1);
      }
      for (const d of this.dyn.doors) if (!d.broken && Math.hypot(d.x-x,d.y-y,d.z-z)<radius*0.6) {
        this.dyn.setDoor(this.col,d,true); d.broken=true; d.autoT=0; this.ev.emit('door',{d,by:null});
      }
    }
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
    for (let i = this.built.length - 1; i >= 0; i--) {
      const st = this.built[i];
      if (owner && st.team === owner.team && this.battle.friendlyFire === false) continue;
      const d = Math.hypot(st.x - x, st.z - z);
      if (d < radius + 1.5) this.damageStructure(st, dmg * 1.5 * (1 - d / (radius + 2)), owner);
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
    if (this.battle.destruction===false || p.broken) return;
    p.broken = true;
    this.ev.emit('paneBreak', p);
  }
  gateNear(s:Soldier) {
    for (const deck of this.dyn.bridges) {
      const b=deck.gate;
      if (!b || Math.abs(s.pos.y-b.y)>3 || (b.stage===3 && !b.raised)) continue;
      const dx=s.pos.x-b.x,dz=s.pos.z-b.z;
      const side=Math.abs(dx*Math.cos(b.yaw)-dz*Math.sin(b.yaw));
      if (side>b.w/2+2 || side<b.w/2-1.3 || Math.abs(dx*Math.sin(b.yaw)+dz*Math.cos(b.yaw))>3) continue;
      return b;
    }
  }

  gateLocked(b:Section) {
    return b.savedStage===undefined && (this.mode===RULES.siege ||
      (b.curtain && this.scenario?.sc.id==='bell-01' && this.battle.destruction!==false));
  }

  operateGate(s:Soldier) {
    const b=this.gateNear(s);
    if (!b || s.vehicle || s.state!=='alive' || this.gateLocked(b) || this.time<(b.moveUntil??0)) return false;
    if (!b.raised) { this.raiseGate(b); return true; }
    const deck=this.dyn.bridges.find(d=>d.gate===b)!;
    const occupied=(p:{x:number;z:number},radius:number)=>{
      const dx=p.x-deck.x,dz=p.z-deck.z,c=Math.cos(deck.yaw),sin=Math.sin(deck.yaw);
      return Math.abs(dx*c-dz*sin)<3.75+radius && Math.abs(dx*sin+dz*c)<5.8+radius;
    };
    if (this.soldiers.some(q=>q.state!=='dead' && !q.vehicle && occupied(q.pos,0.43)) ||
        this.vehicles.some(v=>occupied(v.pos,Math.hypot(v.spec.hx,v.spec.hz)))) {
      this.notice('Clear the bridge and gateway first'); return false;
    }
    b.raised=false;
    b.moveUntil=this.time+0.75;
    b.reopenAt=this.time+9;
    this.dyn.setStage(this.col,b,b.savedStage??0);
    b.nav=this.nav.addDynamic(b.x,b.z,b.w/2,b.d/2,b.yaw);
    this.dyn.navDirty=true;
    this.ev.emit('gateRaised',b);
    this.notice('Raising bridge · reopens in 9 s');
    return true;
  }

  raiseGate(b:Section) {
    if (b.kind!=='gate' || b.stage===3) return;
    b.savedStage=b.stage;
    b.reopenAt=undefined;
    b.moveUntil=this.time+0.75;
    b.raised=true;
    this.dyn.setStage(this.col,b,3);
    this.nav.removeDynamic(b.nav); b.nav=undefined;
    this.dyn.navDirty=true;
    this.ev.emit('gateRaised',b);
    this.notice('Opening gate · lowering bridge',true);
  }
  damageSection(b:Section, levels=1, impact?:Impact) {
    if (this.battle.destruction === false || b.stage===3 || !Number.isFinite(levels) || levels<1) return;
    b.impact=impact;
    this.dyn.setStage(this.col,b,Math.min(3,b.stage+Math.floor(levels)));
    if (b.stage===3) b.reopenAt=undefined;
    if (b.stage===3 && b.nav) { this.nav.removeDynamic(b.nav); b.nav=undefined; }
    this.dyn.navDirty=true;
    if (b.kind==='span' && b.stage===3) {
      b.nav=this.nav.addDynamic(b.x,b.z,b.w/2,b.d/2+1,0);
      this.notice('Bridge closed · crossing marked on map');
    } else if (!impact && !b.curtain && this.battle.hazards && b.stage===3 && b.kind!=='gate' && this.smokes.length<8 &&
        !this.smokes.some(c=>c.closure && Math.hypot(c.x-b.x,c.z-b.z)<9)) {
      const closure=this.nav.addDynamic(b.x,b.z,3,3,0);
      this.smokes.push({id:this.nextId++,x:b.x,y:b.y+1.2,z:b.z,r:3.4,life:this.battle.weather==='rain'?5:12,closure});
      if(Math.hypot(this.player.pos.x-b.x,this.player.pos.z-b.z)<15) this.notice('Fire · route temporarily closed');
    }
    this.ev.emit('section',b);
  }
  breakProp(b:Breakable, impact?:Impact) {
    if (this.battle.destruction===false || !b.alive) return;
    b.impact=impact;
    this.dyn.destroy(this.col, b);
    this.ev.emit('propBreak', b);
  }
  doorNear(x: number, z: number, r: number): Door | null {
    let best: Door | null = null, bd = r;
    for (const d of this.dyn.doors) { if(d.broken) continue; const q = Math.hypot(d.x - x, d.z - z); if (q < bd) { bd = q; best = d; } }
    return best;
  }
  /** Open or close a door. A door will not close on somebody standing in the doorway. */
  toggleDoor(d: Door, by: Soldier | null): boolean {
    if (d.broken) return false;
    if (d.open) {
      // Test the full closed collider, including the ends of a wide doorway.
      const closed = { x: d.x, z: d.z, hx: d.w / 2, hz: 0.07, c: Math.cos(d.yaw), s: Math.sin(d.yaw), y0: d.y, y1: d.y + d.h };
      for (const s of this.soldiers) {
        if (s.state === 'dead' || s.vehicle || s.pos.y >= closed.y1 || s.pos.y + s.bodyHeight <= closed.y0) continue;
        _p.x = s.pos.x; _p.z = s.pos.z;
        if (resolveCircleBox(_p, 0.4, closed)) return false;
      }
    }
    this.dyn.setDoor(this.col, d, !d.open);
    d.autoT = 0;
    this.ev.emit('door', { d, by });
    return true;
  }
  private doorT = 0;
  private navHeight = (x:number,z:number) => this.terrain.heightAt(x,z);
  private updateDynamic(dt: number) {
    const dyn = this.dyn;
    for (const d of dyn.doors) d.swing += ((d.open ? 1 : 0) - d.swing) * Math.min(1, dt * 7);
    this.doorT -= dt;
    if (this.doorT <= 0 && (dyn.doors.length || dyn.bridges.length)) {
      for (const deck of dyn.bridges) {
        const b=deck.gate;
        if (!b?.reopenAt) continue;
        if (this.time>=b.reopenAt || (this.time>=(b.moveUntil??0) && this.soldiers.some(s=>
          s.ai && s.state==='alive' && Math.hypot(s.pos.x-deck.x,s.pos.z-deck.z)<10))) this.raiseGate(b);
      }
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
    this.props.update(dt);
    // routes are re-planned shortly after the battlefield changes
    this.navMs=0;
    if (this.nav.pending) {
      const start=performance.now();
      this.nav.flush(this.col,this.navHeight);
      this.navMs=performance.now()-start;
    }
    if (dyn.navDirty && !this.nav.pending) { dyn.navDirty = false; this.ev.emit('navChanged'); }
  }

  throwGrenade(s: Soldier, ox: number, oy: number, oz: number, dx: number, dy: number, dz: number, speed: number, smoke = false) {
    if(this.frostfall?.quiet(s))return;
    s.throwAt=this.time;
    stopCelebration(s);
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
    const b: Sandbag = { id: this.nextId++, x, y, z, yaw, col, owner: s, nav: this.nav.addDynamic(x, z, 1.5, 0.4, yaw) };
    this.dyn.navDirty = true;
    this.sandbags.push(b);
    this.ev.emit('sandbagAdd', b);
  }
  removeSandbag(b: Sandbag) {
    const i = this.sandbags.indexOf(b);
    if (i < 0) return;
    this.sandbags.splice(i, 1);
    this.col.remove(b.col);
    this.nav.removeDynamic(b.nav); this.dyn.navDirty = true;
    this.ev.emit('sandbagRemove', b);
  }
  stock(s: Soldier, item: Supply) {
    return item === 'bandage' ? s.bandages : item === 'smoke' ? s.smokes : s.slots[0].reserve;
  }

  private changeStock(s: Soldier, item: Supply, amount: number) {
    const cap = item === 'bandage' ? s.maxBandages : item === 'smoke' ? s.maxSmoke : s.slots[0].def.reserve;
    const next = this.stock(s, item) + amount;
    if (next < 0 || next > cap) return false;
    if (item === 'bandage') s.bandages = next;
    else if (item === 'smoke') s.smokes = next;
    else s.slots[0].reserve = next;
    return true;
  }

  canReachPatient(s:Soldier,t:Soldier) {
    return s===t || this.reachableSupply(s,t.pos.x,t.pos.y,t.pos.z,4.5)<Infinity;
  }

  reachableSupply(s: Soldier, x:number, y:number, z:number, limit:number) {
    const dx=x-s.pos.x, dy=y-s.pos.y, dz=z-s.pos.z;
    const d=Math.hypot(dx,dy,dz);
    if (d>limit || Math.abs(dy)>1.5) return Infinity;
    return d>0.05 && this.col.raycast(s.pos.x,s.pos.y+0.75,s.pos.z,dx/d,dy/d,dz/d,d,_hit) ? Infinity : d;
  }

  parcel(s: Soldier, item?:Supply) {
    let nearest: AmmoBox | undefined, best=Infinity;
    for (const b of this.ammoBoxes) {
      if (!b.parcel || (item && b.parcel!==item) || b.team!==s.team || b.life<=0) continue;
      const d=this.reachableSupply(s,b.x,b.y,b.z,2.5);
      if (d<best) { best=d; nearest=b; }
    }
    return nearest;
  }

  transfer(s: Soldier, item: Supply, action: 'drop' | 'share' | 'take') {
    if (s.state !== 'alive' || s.vehicle || s.swimming || s.climbing) return 'Stand on dry ground first';
    const amount = item === 'reserve' ? 10 : 1;
    if (action === 'take') {
      const box = this.parcel(s,item);
      if (!box || box.parcel !== item) return 'No parcel nearby';
      if (!this.changeStock(s, item, amount)) return 'Pack full';
      this.ammoBoxes.splice(this.ammoBoxes.indexOf(box), 1);
      this.ev.emit('ammoRemove', box);
      return 'Collected';
    }
    if (this.stock(s, item) < amount) return 'Not enough supplies';
    if (action === 'share') {
      let mate: Soldier | undefined, best=Infinity;
      for (const t of this.teams[s.team]) {
        if (t===s || t.state!=='alive' || t.vehicle || t.dist2(s)>16) continue;
        const cap=item==='bandage'?t.maxBandages:item==='smoke'?t.maxSmoke:t.slots[0].def.reserve;
        if (this.stock(t,item)+amount>cap) continue;
        const d=this.reachableSupply(s,t.pos.x,t.pos.y,t.pos.z,4);
        if (d<best) { best=d; mate=t; }
      }
      if (mate && !this.changeStock(mate,item,amount)) return 'Pack full';
      if (!mate) return 'No nearby teammate needs this';
      this.changeStock(s, item, -amount);
      return 'Shared with ' + mate.name;
    }
    if (this.ammoBoxes.filter(b => b.parcel).length >= 24) return 'Too many parcels on the field';
    const b: AmmoBox = { id:this.nextId++, team:s.team, parcel:item, x:s.pos.x, y:s.pos.y, z:s.pos.z, life:120, tick:0 };
    this.changeStock(s, item, -amount);
    this.ammoBoxes.push(b); this.ev.emit('ammoAdd', b);
    return 'Dropped';
  }

  dropAmmoBox(s: Soldier, x: number, z: number, life=75) {
    const b: AmmoBox = { id: this.nextId++, x, y: this.terrain.heightAt(x, z), z, team: s.team, life, tick: 0.5 };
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
    if (this.frostfall) return 'Frostfall · One life per expedition';
    if (this.zombies) return 'Regroup after the wave';
    if (this.hunt) return 'Hunting parties regroup at the trailhead';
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
    this.rally = { id: this.nextId++, team: s.team, x, y: this.terrain.heightAt(x, z), z, uses: Math.round(RALLY_USES * (s.cls === 'leader' ? 1.5 : 1)) };
    this.rallyCd = RALLY_COOLDOWN;
    this.lead(50, 'Rally point placed');
    const sp = this.squad.find((m) => m.ai && m.state === 'alive') ?? null;
    this.radio(s.team, sp, RADIO2.rally, {}, true);
    this.ev.emit('rallyAdd', this.rally);
    return '';
  }
  removeRally(overrun: boolean,state=this.rallyState) {
    const r = state.point;
    if (!r) return;
    state.point = null;
    if (overrun) this.radio(r.team, null, RADIO2.rallyLost, {}, true);
    this.ev.emit('rallyRemove', r);
  }

  /** Prefer a parked truck. A moving one can still be shown with a prompt to stop. */
  private nearbyTruck(team: number, x: number, z: number, range: number, accepts: (v: Vehicle) => boolean): Vehicle | null {
    let best: Vehicle | null = null, bd = Infinity;
    for (const v of this.vehicles) {
      if (!v.alive || v.team !== team || v.type !== 'truck' || v.convoy || !accepts(v)) continue;
      const d = (v.pos.x - x) ** 2 + (v.pos.z - z) ** 2;
      if (d > range * range) continue;
      const score = d + (Math.abs(v.speed) >= 1 ? range * range + 1 : 0);
      if (score < bd) { bd = score; best = v; }
    }
    return best;
  }
  supplyTruck(team: number, x: number, z: number, need: number, range = CAMP.truck): Vehicle | null {
    return this.nearbyTruck(team, x, z, range, v => v.cargo >= need);
  }
  fobNear(team: number, x: number, z: number, range: number): Fob | null {
    for (const f of this.fobs) if (f.team === team && Math.hypot(f.x - x, f.z - z) < range) return f;
    return null;
  }

  // ------------------------------------------------------------------ construction

  /** The outpost a structure at this place would belong to and be paid for by. */
  buildSite(team: number, x: number, z: number): Fob | null {
    let best: Fob | null = null, bd = Infinity;
    for (const f of this.fobs) {
      if (f.team !== team) continue;
      const d = Math.hypot(f.x - x, f.z - z);
      if (d <= BUILD.radius && d < bd) { bd = d; best = f; }
    }
    return best;
  }
  /** How many of a kind stand around an outpost. */
  structCount(f: Fob, kind?: StructKind) {
    let n = 0;
    for (const st of this.built) if (st.team === f.team && (!kind || st.kind === kind) && this.buildSite(st.team, st.x, st.z) === f) n++;
    return n;
  }
  /** Why this cannot be built here, or '' when it can. The placement preview and the placing itself use the same answer. */
  canBuild(team: number, kind: StructKind, x: number, z: number, yaw = 0): string {
    const def = STRUCTS[kind], f = this.buildSite(team, x, z);
    if (!f) return `Needs a friendly outpost within ${BUILD.radius} m`;
    if (this.structCount(f, kind) >= def.limit) return `This outpost already has ${def.limit === 1 ? 'one' : def.limit} of these`;
    if (f.supplies < def.cost) return `Not enough construction supplies (${Math.floor(f.supplies)} of ${def.cost})`;
    if (this.structCount(f) >= BUILD.max) return 'This outpost cannot support more structures';
    const clearance = 6 + Math.max(def.hx, def.hz);
    if (Math.hypot(f.x - x, f.z - z) < clearance) return 'Too close to the outpost · step sideways or turn away';
    if (this.enemyNear(team, x, z, 20)) return 'Enemies within 20 m';
    return siteObstacle(this, x, z, yaw, def);
  }
  /** Put up a structure. The cost is paid at once; it starts as a frame and is finished by soldiers working near it. */
  placeStructure(s: Soldier, kind: StructKind, x: number, z: number, yaw: number): string {
    if (s.state !== 'alive' || s.vehicle) return 'You cannot build from here';
    const err = this.canBuild(s.team, kind, x, z, yaw);
    if (err) return err;
    const def = STRUCTS[kind], f = this.buildSite(s.team, x, z)!;
    f.supplies -= def.cost;
    const st=this.installStructure(s.team,kind,x,z,yaw);
    if (kind === 'turret') st.builder = s;
    s.built++; s.score += 20;
    return '';
  }
  installStructure(team:number,kind:StructKind,x:number,z:number,yaw:number,id=this.nextId++){
    const def=STRUCTS[kind];
    const y = this.terrain.heightAt(x, z);
    const col = this.col.addBox(x, z, def.hx, def.hz, yaw, y - 0.4, y + def.h, kind === 'wall' ? MAT_SAND : kind === 'barrier' ? MAT_STONE : MAT_WOOD);
    const st: Structure = { id, kind, team, x, y, z, yaw, hp: def.hp * 0.3, maxHp: def.hp, progress: 0.04, done: false, col, ammo: 0, scanT: 0, label: def.name, nav: this.nav.addDynamic(x, z, def.hx, def.hz, yaw) };
    this.dyn.navDirty = true;
    this.built.push(st);
    this.ev.emit('structAdd', st);
    return st;
  }
  damageStructure(st: Structure, dmg: number, by: Soldier | null) {
    st.hp -= dmg;
    this.ev.emit('structHit', st);
    if (st.hp > 0) return;
    if (by && by.team !== st.team) { by.score += 40; if (by.isPlayer) this.ev.emit('award', { points: 40, label: st.label + ' destroyed' }); }
    this.removeStructure(st);
  }
  removeStructure(st: Structure) {
    const i = this.built.indexOf(st);
    if (i < 0) return;
    this.built.splice(i, 1);
    this.col.remove(st.col);
    this.nav.removeDynamic(st.nav); this.dyn.navDirty = true;
    this.ev.emit('structRemove', st);
  }
  /** Take a friendly structure down and hand part of its cost back to the outpost. Returns '' or the reason it failed. */
  dismantle(s: Soldier, st: Structure): string {
    if (st.team !== s.team) return 'That is not yours to take down';
    if (!this.built.includes(st)) return 'That structure is already gone';
    if (s.state !== 'alive' || s.vehicle) return 'Dismount to remove structures';
    const f = this.buildSite(st.team, st.x, st.z);
    const refund = Math.round(STRUCTS[st.kind].cost * BUILD.refund * clamp(st.hp / st.maxHp, 0, 1));
    const back = f ? Math.max(0, Math.min(FOB_MAX_SUPPLY - f.supplies, refund)) : 0;
    if (f) f.supplies += back;
    this.removeStructure(st);
    if (s.isPlayer) this.notice(f && back > 0 ? `${st.label} removed · ${back} construction supplies returned` : `${st.label} removed`);
    return '';
  }
  /** Mend a friendly structure (repair tool, or engineers standing by). Returns the health given. */
  repairStructure(st: Structure, amount: number, by?:Soldier) {
    if (by?.loot) amount*=by.loot.repair;
    if (!st.done) { st.progress = Math.min(1, st.progress + amount / (STRUCTS[st.kind].time * 45)); return amount; }
    const n = Math.min(amount, st.maxHp - st.hp);
    st.hp += n;
    if (by && by.team===st.team) this.fieldSupport(by,'repair',n);
    return n;
  }
  /** The friendly structure a soldier is looking at from close by. */
  structureAt(s: Soldier, reach = 4.5): Structure | null {
    const fx = -Math.sin(s.yaw), fz = -Math.cos(s.yaw);
    let best: Structure | null = null, bd = 0.55;
    for (const st of this.built) {
      if (st.team !== s.team) continue;
      const dx = st.x - s.pos.x, dz = st.z - s.pos.z, d = Math.hypot(dx, dz);
      if (d > reach + Math.max(STRUCTS[st.kind].hx, STRUCTS[st.kind].hz)) continue;
      const dot = d < 1.2 ? 1 : (dx * fx + dz * fz) / d;
      if (dot > bd) { bd = dot; best = st; }
    }
    return best;
  }
  /** Work on unfinished structures. Soldiers near a frame build it; an outpost's own crew keeps things moving slowly when nobody is there. */
  private updateStructures(dt: number) {
    for (const st of this.built) {
      if (st.done && st.hp >= st.maxHp) continue;
      let work = 0;
      for (const s of this.teams[st.team]) {
        if (s.state !== 'alive' || s.vehicle || (s.pos.x - st.x) ** 2 + (s.pos.z - st.z) ** 2 > 7 ** 2) continue;
        work += s.cls === 'engineer' ? 2.5 : st.done ? 0 : 1;
        if (work >= 5) break;
      }
      if (!st.done) {
        if (work === 0 && this.buildSite(st.team, st.x, st.z) && !this.enemyNear(st.team, st.x, st.z, 25)) work = BUILD.selfWork;
        st.progress = Math.min(1, st.progress + (work * dt) / STRUCTS[st.kind].time);
        st.hp = Math.max(st.hp, st.maxHp * (0.3 + 0.7 * st.progress));
        if (st.progress >= 1) { st.done = true; st.hp = st.maxHp; if (st.kind === 'crate') st.ammo = 0; this.ev.emit('structDone', st); if (st.team === this.player.team) this.notice(`${st.label} finished at ${this.gridRef(st.x, st.z)}`); }
      } else if (work > 0) st.hp = Math.min(st.maxHp, st.hp + work * 9 * dt);
    }
    this.autoBuildT -= dt;
    if (this.autoBuildT <= 0) { this.autoBuildT = 9; this.autoBuild(); }
  }
  private autoBuildT = 12;
  private autoBuildI = 0;
  /** AI engineers and outpost crews fortify their outposts a piece at a time, always leaving a reserve for deployments. */
  private autoBuild() {
    if (this.opts.training || !this.fobs.length) return;
    const f = this.fobs[this.autoBuildI++ % this.fobs.length];
    if ((f.manualUntil ?? 0) > this.time) return;
    let who: Soldier | null = null;
    for (const s of this.teams[f.team]) if (s.ai && s.state === 'alive' && !s.vehicle && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < 45 && (!who || s.cls === 'engineer')) who = s;
    if (!who) return;
    const want: StructKind[] = ['crate', 'wall', 'medstation', 'wall', 'turret', 'tower', 'repair', 'barrier', 'wall'];
    const have: Partial<Record<StructKind, number>> = {};
    let kind: StructKind | null = null;
    for (const k of want) { have[k] = (have[k] ?? 0) + 1; if (this.structCount(f, k) < have[k]!) { kind = k; break; } }
    if (!kind || f.supplies < STRUCTS[kind].cost + BUILD.reserve) return;
    // walls and barriers face the enemy; the rest goes behind the outpost
    const e = HQ[1 - f.team], toE = Math.atan2(e.x - f.x, e.z - f.z), front = kind === 'wall' || kind === 'barrier' || kind === 'tower' || kind === 'turret';
    for (let i = 0; i < 10; i++) {
      const a = (front ? toE : toE + Math.PI) + (((i + 1) >> 1) * (i & 1 ? 1 : -1)) * 0.42, r = (front ? 13 : 10) + (i % 3) * 2.5;
      const x = f.x + Math.sin(a) * r, z = f.z + Math.cos(a) * r;
      const err = this.placeStructureAt(who, kind, x, z, a + Math.PI);
      if (!err) return;
    }
  }
  /** Placing for AI: the builder does not have to stand at the spot. */
  private placeStructureAt(s: Soldier, kind: StructKind, x: number, z: number, yaw: number) { return this.placeStructure(s, kind, x, z, yaw); }
  /** Return a store to draw from, or the reason the ward is offline. */
  private wardSupply(st: Structure, f: Fob | null) {
    if (!st.done) return 'Building';
    if (!f || f.hp <= 0) return 'Needs outpost';
    if (st.hp < st.maxHp / 2) return 'Repair to 50%';
    if (f.ammo >= 1) return f;
    // Crates automatically draw from the outpost. Moving its last charge into a crate
    // must not disable a ward while that charge is still available in the same camp.
    return this.built.find(c => c.kind === 'crate' && c.done && c.team === st.team && c.ammo >= 1 &&
      this.buildSite(c.team, c.x, c.z) === f) ?? 'Needs ammo';
  }

  wardStatus(st: Structure) {
    const supply = this.wardSupply(st, this.buildSite(st.team, st.x, st.z));
    return typeof supply === 'string' ? supply : 'Guarding';
  }

  /** One magical pulse per tick, spent only on a visible opponent. */
  private wardTick(st: Structure, f: Fob) {
    const supply = this.wardSupply(st, f);
    if (typeof supply === 'string') return;
    let target: Soldier | undefined, best = WARD.range;
    // Trace from the top face of the ward's collider, so it never blocks its own view.
    const oy = st.y + WARD.height;
    for (const e of this.teams[1 - st.team]) {
      if (e.state !== 'alive' || e.vehicle) continue;
      const y = e.pos.y + e.eye * 0.75;
      const dx = e.pos.x - st.x, dy = y - oy, dz = e.pos.z - st.z;
      const d = Math.hypot(dx, dy, dz);
      if (d > best || d < 0.01 || this.smoked(st.x, oy, st.z, e.pos.x, y, e.pos.z)) continue;
      // The ordinary trace includes terrain, cover, vehicles and the character's current stance.
      if (this.trace(st.team, st.x, oy, st.z, dx / d, dy / d, dz / d, d, null).soldier !== e) continue;
      target = e;
      best = d;
    }
    if (!target) return;
    supply.ammo--;
    this.ev.emit('wardPulse', { st, x: target.pos.x, y: target.pos.y + target.eye * 0.75, z: target.pos.z });
    this.damage(target, WARD.damage, st.builder ?? null, false, false, st.label, st);
  }

  /** Once a second: what finished structures do for the soldiers and vehicles around them. */
  private structureTick() {
    for (const st of this.built) {
      if (!st.done) continue;
      const f = this.buildSite(st.team, st.x, st.z);
      if (st.kind === 'crate') {
        if (f && st.ammo < BUILD.crateAmmo && f.ammo > 0) { const n = Math.min(10, BUILD.crateAmmo - st.ammo, f.ammo); st.ammo += n; f.ammo -= n; }
        for (const s of this.teams[st.team]) { if (st.ammo < 4) break; if (s.state === 'alive' && !s.vehicle && Math.hypot(s.pos.x - st.x, s.pos.z - st.z) < 5 && this.resupply(s)) st.ammo -= 4; }
      } else if (st.kind === 'medstation') {
        for (const s of this.teams[st.team]) {
          if (s.state !== 'alive' || s.vehicle || Math.hypot(s.pos.x - st.x, s.pos.z - st.z) > 8) continue;
          if (s.bleed) { s.bleed = 0; if (s.isPlayer) this.ev.emit('bleedStop', {}); }
          if (s.hp < 100) s.hp = Math.min(100, s.hp + 9);
          if (s.bandages < s.maxBandages) s.bandages++;
          if (s.cls === 'medic' && s.medSupply < MEDICAL.supply) s.medSupply = Math.min(MEDICAL.supply, s.medSupply + 20);
        }
      } else if (st.kind === 'repair') {
        for (const v of this.vehicles) if (v.alive && v.team === st.team && (v.hp < v.spec.hp || v.mob < 1 || v.eqp < 1) && Math.abs(v.speed) < 1.5 && Math.hypot(v.pos.x - st.x, v.pos.z - st.z) < 11) { this.repairVehicle(v, v.spec.hp * 0.035, true); this.ev.emit('repairSpark', { x: v.pos.x, y: v.pos.y + 1.2, z: v.pos.z }); }
      } else if (st.kind === 'turret') {
        if (f) this.wardTick(st, f);
      } else if (st.kind === 'tower') {
        if (this.time < st.scanT) continue;
        st.scanT = this.time + 4;
        const oy = st.y + STRUCTS.tower.h + 0.3;
        for (const e of this.teams[1 - st.team]) {
          if (e.state !== 'alive' || this.time - e.spottedT < 6) continue;
          let dx = e.pos.x - st.x, dy = e.pos.y + 1.3 - oy, dz = e.pos.z - st.z;
          const d = Math.hypot(dx, dy, dz);
          if (d > 130 || d < 2) continue;
          dx /= d; dy /= d; dz /= d;
          if (this.smokes.length && this.smoked(st.x, oy, st.z, e.pos.x, e.pos.y + 1.3, e.pos.z)) continue;
          if (this.col.raycast(st.x + dx * 1.6, oy, st.z + dz * 1.6, dx, dy, dz, d - 2.2, _hit)) continue;
          if (this.terrain.raycast(st.x, oy, st.z, dx, dy, dz, d - 0.6, 2.5) < d - 0.7) continue;
          e.spottedT = this.time;
          this.addMark(st.team, e.vehicle ? 'vehicle' : 'infantry', e.pos.x, e.pos.y + 2.1, e.pos.z, 'Lookout', e.vehicle ? e.vehicle.spec.name : CLASSES[e.cls].name, SPOT_LIFE.infantry, e);
          break;
        }
      }
    }
  }

  private campAt(s: Soldier, yaw: number, reach: number) {
    const x = s.pos.x - Math.sin(yaw) * reach, z = s.pos.z - Math.cos(yaw) * reach;
    const truck = this.supplyTruck(s.team, s.pos.x, s.pos.z, FOB_COST) ?? this.supplyTruck(s.team, s.pos.x, s.pos.z, 0);
    const hq = HQ[s.team], dist = Math.hypot(x - hq.x, z - hq.z);
    let err: string;
    if (s.state !== 'alive' || s.vehicle || s.climbing || s.swimming || s.vaulting) err = 'Build on foot on dry land';
    else if (!truck) err = `Park a friendly supply truck within ${CAMP.truck} m`;
    else if (truck.cargo < FOB_COST) err = `Need ${FOB_COST} construction · refill the truck at HQ`;
    else if (Math.abs(truck.speed) >= 1) err = 'Park the supply truck before building';
    else if (this.fobs.filter(f => f.team === s.team).length >= FOB_MAX) err = `Outpost limit reached (${FOB_MAX})`;
    else if (dist < CAMP.hq) err = `Move ${Math.ceil(CAMP.hq - dist)} m farther from HQ`;
    else if (this.fobNear(s.team, x, z, CAMP.spacing)) err = `Stay ${CAMP.spacing} m from other friendly outposts`;
    else if (this.enemyNear(s.team, x, z, CAMP.enemy)) err = `Enemies within ${CAMP.enemy} m · find a safer site`;
    else err = siteObstacle(this, x, z, yaw);
    return { x, z, yaw, truck, err };
  }

  /** Preview a camp without spending cargo. The builder stands behind the tent. */
  campPlan(s: Soldier) {
    const plan = this.campAt(s, s.yaw, CAMP.reach);
    if (!s.ai || !plan.err) return plan;
    // A blocked road can leave a builder just short of a flat site.
    // Try both sides of the truck, keeping the camp within delivery range.
    for (const reach of [CAMP.reach, 16, 18]) for (const turn of [0, 1, -1, 2, -2, 3, -3, 4]) {
      if (turn === 0 && reach === CAMP.reach) continue;
      const candidate = this.campAt(s, s.yaw + turn * Math.PI / 4, reach);
      if (!candidate.err) return candidate;
    }
    return plan;
  }

  /** Build an outpost from a nearby supply truck. Returns '' or the reason it failed. */
  buildFob(s: Soldier): string {
    const { x, z, yaw, truck, err } = this.campPlan(s);
    if (err || !truck) return err;
    truck.cargo -= FOB_COST;
    const ammo0 = Math.min(truck.ammoCargo, 60); truck.ammoCargo -= ammo0;
    this.installFob(s.team,x,z,yaw,FOB_COST + (this.opts.training ? 0 : this.bgs[s.team].fobBonus),ammo0);
    s.built++; s.logistics += FOB_COST; s.score += 250;
    this.radio(s.team, null, RADIO2.fob, {}, true);
    if (s.isPlayer) this.ev.emit('award', { points: 250, label: 'Outpost established' });
    return '';
  }
  installFob(team:number,x:number,z:number,yaw:number,supplies:number,ammo:number,id=this.nextId++){
    const y = this.terrain.heightAt(x, z);
    const c = Math.cos(yaw), sn = Math.sin(yaw);
    const at = (lx: number, lz: number): [number, number] => [x + lx * c + lz * sn, z - lx * sn + lz * c];
    const cols: Collider[] = [];
    const [cx, cz] = at(0, 0.6);
    cols.push(this.col.addBox(cx, cz, 1.0, 0.7, yaw, y - 0.3, y + 1.25, MAT_WOOD));
    // Leave the entrance usable. The two canvas sides flank an open aisle to the stores.
    for (const side of [-1, 1]) {
      const [tx, tz] = at(side * 1.55, 3.6);
      cols.push(this.col.addBox(tx, tz, .1, 1.6, yaw, y - .35, y + 1.6, MAT_WOOD));
    }
    for (const [lx, lz, ry] of [[-2.6, -2.4, 0.35], [2.6, -2.4, -0.35]]) {
      const [bx, bz] = at(lx, lz);
      cols.push(this.col.addBox(bx, bz, 1.5, 0.4, yaw + ry, y - 0.3, y + 1.05, MAT_SAND));
    }
    const f: Fob = { id, team, x, y, z, yaw, supplies, ammo, hp: FOB_HP, capT: 0, cols };
    f.nav = cols.flatMap(col => this.nav.addDynamic(col.x, col.z, col.hx, col.hz, Math.atan2(col.s, col.c)));
    this.dyn.navDirty = true;
    const [tx, tz] = at(0, 3.6);
    cols.push(this.col.addBox(tx, tz, 1.5, 1.6, yaw, y + 2.15, y + 2.4, MAT_WOOD));
    this.fobs.push(f);
    this.ev.emit('fobAdd', f);
    return f;
  }
  deliveryTruck(f: Fob, selected?: Vehicle) {
    return this.nearbyTruck(f.team, f.x, f.z, CAMP.delivery, v =>
      (!selected || v === selected) && (v.cargo > 0 && f.supplies < FOB_MAX_SUPPLY || v.ammoCargo > 0 && f.ammo < BUILD.fobAmmo)
    ) ?? undefined;
  }

  /** Move a nearby truck's cargo into an outpost. Returns '' or the reason it failed. */
  unloadSupplies(s: Soldier, f: Fob, selected?:Vehicle): string {
    if (f.team!==s.team || !this.fobs.includes(f)) return 'Outpost unavailable';
    if (s.vehicle && s.vehicle.driver!==s) return 'Ask the driver to unload';
    if (f.supplies>=FOB_MAX_SUPPLY && f.ammo>=BUILD.fobAmmo) return 'Outpost is fully stocked';
    const truck = this.deliveryTruck(f,s.vehicle??selected);
    if (truck && Math.abs(truck.speed)>=1) return 'Park to unload';
    if (!truck) return `Bring a loaded supply truck within ${CAMP.delivery} m`;
    const nc = Math.max(0, Math.min(truck.cargo, FOB_MAX_SUPPLY - f.supplies)), na = Math.max(0, Math.min(truck.ammoCargo, BUILD.fobAmmo - f.ammo)), n = nc + na;
    if (n <= 0) return truck.cargo + truck.ammoCargo <= 0 ? 'The truck is empty' : 'Outpost is fully stocked';
    truck.doorT=1.2;
    truck.cargo -= nc; f.supplies += nc; truck.ammoCargo -= na; f.ammo += na;
    const pts = Math.round(n * 0.8);
    s.logistics += n; s.score += pts;
    this.ev.emit('suppliesDelivered', { s, f, construction: nc, ammo: na });
    this.radio(s.team, null, RADIO2.supplies, {}, true);
    if (s.isPlayer) this.ev.emit('award', { points: pts, label: `${Math.round(n)} supplies delivered` });
    return '';
  }
  removeFob(f:Fob) {
    const i = this.fobs.indexOf(f);
    if (i < 0) return;
    this.fobs.splice(i, 1);
    for (const c of f.cols) this.col.remove(c);
    this.nav.removeDynamic(f.nav);
    this.dyn.navDirty = true;
    this.ev.emit('fobRemove', f);
    return true;
  }
  destroyFob(f: Fob, by: Soldier | null, silent = false) {
    if(!this.removeFob(f))return;
    if (by && by.team !== f.team) { by.score += 200; if (by.isPlayer) this.ev.emit('award', { points: 200, label: 'Enemy outpost destroyed' }); }
    if (!this.opts.training && this.battle.respawn) this.tickets[f.team] = Math.max(0, this.tickets[f.team] - 10);
    if (!silent) {
      this.radio(f.team, null, RADIO2.fobLost, {}, true);
      this.ev.emit('explosion', { x: f.x, y: f.y + 0.8, z: f.z, r: 6, big: false });
    }
  }

  /** Top up reserve ammo and grenades. Returns true if anything was given. */
  resupply(s: Soldier): boolean {
    let got = false;
    for (const sl of s.slots) {
      if (sl.def.kind === 'gun' && sl.reserve < sl.def.reserve) { sl.reserve = Math.min(sl.def.reserve, sl.reserve + sl.def.mag); got = true; }
      else if (sl.def.kind === 'sandbag' && sl.ammo < sl.def.mag) { sl.ammo++; got = true; }
    }
    if (s.bandages < s.maxBandages) { s.bandages++; got = true; }
    if (s.cls === 'medic' && s.medSupply < MEDICAL.supply) { s.medSupply = Math.min(MEDICAL.supply, s.medSupply + 35); got = true; }
    const maxG = CLASSES[s.cls].grenades;
    if (s.grenades < maxG) { s.grenades++; got = true; for (const sl of s.slots) if (sl.def.kind === 'grenade') sl.ammo = s.grenades; }
    if (s.smokes < s.maxSmoke) { s.smokes++; got = true; }
    if (got && s.isPlayer) this.ev.emit('resupply', s);
    return got;
  }

  // ------------------------------------------------------------------ vehicles

  canBoard(s:Soldier,v:Vehicle) {
    if(v.mech && (!s.isPlayer || this.mechs?.arena || this.mechs?.arriving))return false;
    if(v.walker)return v.walker===s&&v.alive;
    if(v.freighter&&s.isPlayer&&s.knockdownT<=0&&v.alive&&v.team===s.team&&v.freeSeat()>=0) {
      const dx=s.pos.x-v.pos.x,dz=s.pos.z-v.pos.z,c=Math.cos(v.yaw),sn=Math.sin(v.yaw);
      return Math.abs(s.pos.y-v.pos.y)<3.4&&Math.abs(dx*c-dz*sn)<v.spec.hx+2.4&&Math.abs(dx*sn+dz*c)<v.spec.hz+1.6;
    }
    return s.knockdownT <= 0 && !v.convoy && v.alive && v.freeSeat()>=0 && !v.seats.some(o=>o && o.team!==s.team) &&
      this.reachableSupply(s,v.pos.x,v.pos.y,v.pos.z,v.spec.hz+2.3)<Infinity;
  }

  /** Fill the helm and open guns first. Staged drills and story decks have assigned boarding orders. */
  boardingSeat(v: Vehicle) {
    const seat = v.freeSeat();
    if (seat <= 0 || this.opts.training || v.promenade || v.freighter) return seat;
    return v.mounts.find(g => !v.seats[g.seat])?.seat ?? seat;
  }

  enterVehicle(s: Soldier, v: Vehicle): boolean {
    if(v.mech && !this.mechs?.arena && (!s.isPlayer || this.mechs?.arriving))return false;
    if(v.walker&&s!==v.walker)return false;
    if (!v.alive || s.vehicle || s.dragging || s.state !== 'alive' || s.knockdownT > 0 || v.convoy) return false;
    if (s.ai && this.time < v.noBoardT) return false;
    if (v.seats.some((o) => o && o.team !== s.team)) return false;
    const seat = this.boardingSeat(v);
    if (seat < 0) return false;
    if (!v.occupied) {
      if (s.ai && (this.tasks.owner(v) || this.vehicles.some(other=>other.tow===v))) return false;
      for (const other of this.vehicles) if (other.tow===v) other.tow=null;
      v.requested=false;
    }
    v.doorT = 1.2;
    v.walker=null;
    v.seats[seat] = s;
    v.team = s.team;
    s.vehicle = v; s.seat = seat;
    stopCelebration(s);
    s.crouch = s.prone = false;
    s.clearLean();
    if (seat === 0 && s.ai && (v.gunner?.isPlayer || v.mounts.some(g => v.seats[g.seat]?.isPlayer))) this.takeWheel(s, v);
    this.ev.emit('enterVehicle', { s, v });
    return true;
  }

  exitVehicle(s: Soldier, dying = false, walkDeck=false) {
    const v = s.vehicle;
    if (!v || v.mech && !dying && this.mechs?.arena) return;
    const seat=s.seat;
    if (s===v.driver) this.leaveControls(s,v);
    v.seats[s.seat] = null;
    s.vehicle = null;
    const side = s.seat % 2 === 0 ? -1 : 1;
    s.seat = -1;
    if (dying) return;
    v.doorT = 1.2;
    const c = Math.cos(v.yaw), sn = Math.sin(v.yaw);
    if(s.isPlayer&&v.alive&&v.promenade&&walkDeck){
      v.walker=s;
      s.pos.set(v.pos.x+2.23*c,v.pos.y+1.28,v.pos.z-2.23*sn);
      this.ev.emit('exitVehicle',{s,v});
      return;
    }
    if(s.isPlayer&&v.alive&&v.freighter){
      s.pos.set(v.pos.x-2*sn,v.pos.y+v.spec.height,v.pos.z-2*c);
      this.ev.emit('exitVehicle',{s,v});
      return;
    }
    if(v.freighter&&v.alive&&this.scenario?.journey?.built&&
        Math.hypot(v.pos.x-buoy.x,v.pos.z-buoy.z)<2){
      s.pos.set(v.pos.x+seat*.82,1.3,pier.z+(seat%2?.57:-.57));
      this.ev.emit('exitVehicle',{s,v});
      return;
    }
    _p.x = v.pos.x + side * (v.spec.hx + 1.1) * c; _p.z = v.pos.z - side * (v.spec.hx + 1.1) * sn;
    if (v.spec.move === 'water' || v.afloat) {
      // step ashore when land is within reach, otherwise over the side into the water
      search: for (let r = 2; r <= 12; r += 2) for (let a = 0; a < 6.28; a += 0.5) {
        const lx = v.pos.x + Math.cos(a) * (v.spec.hz + r), lz = v.pos.z + Math.sin(a) * (v.spec.hz + r);
        if (this.terrain.heightAt(lx, lz) > WATER_Y + 0.1 && !this.nav.isBlocked(lx, lz)) { _p.x = lx; _p.z = lz; break search; }
      }
    }
    const y = v.deckBase!==undefined||v.variant==='airship'?this.groundAt(_p.x,_p.z,v.pos.y+.5):this.terrain.heightAt(_p.x, _p.z);
    this.col.resolveCircle(_p, 0.45, y, 1.7);
    s.pos.set(_p.x, this.groundAt(_p.x, _p.z, y + 0.5), _p.z);
    this.ev.emit('exitVehicle', { s, v });
  }

  /** The driver asks everybody else to get out. AI soldiers stay out for a short while afterwards. Returns how many left. */
  dismountPassengers(v: Vehicle): number {
    if (v.spec.move === 'air' && v.alt > 3.5) return 0;
    let n = 0;
    for (let i = 1; i < v.seats.length; i++) { const o = v.seats[i]; if (o && o.ai && o.state === 'alive') { this.exitVehicle(o); n++; } }
    if (n) v.noBoardT = this.time + 15;
    return n;
  }
  /**
   * Mend a vehicle. Field repairs take the hull to three quarters (a vehicle specialist, a repair station or the base
   * take it all the way), then restore mobility, then equipment. Returns what was worked on, or '' when nothing needed it.
   */
  repairVehicle(v: Vehicle, amount: number, full: boolean, by?:Soldier): '' | 'hull' | 'mobility' | 'equipment' {
    if (by?.loot) amount*=by.loot.repair;
    const cap = v.spec.hp * (full ? 1 : 0.75), c = (amount / v.spec.hp) * 1.6;
    if (by && by.team===v.team && v.alive) {
      const missing=v.hp<cap?cap-v.hp:(1-(v.mob<1?v.mob:v.eqp))*v.spec.hp/1.6;
      this.fieldSupport(by,'repair',Math.min(missing,amount));
    }
    if (v.hp < cap) { v.hp = Math.min(cap, v.hp + amount); return 'hull'; }
    if (v.mob < 1) { v.mob = Math.min(1, v.mob + c); return 'mobility'; }
    if (v.eqp < 1) { v.eqp = Math.min(1, v.eqp + c); return 'equipment'; }
    return '';
  }

  needsRecovery(q:Vehicle){
    return q.mob<=0.65 || q.eqp<=0.5 || q.hp<=q.spec.hp*0.7;
  }

  recoverable(v:Vehicle,q:Vehicle) {
    return v!==q && v.alive && v.variant==='recovery' && !q.railLength && !q.mech && q.alive && !q.occupied &&
      !q.convoy && q.team===v.team && q.spec.move==='ground' && !q.tow &&
      !this.vehicles.some(t=>t!==v && t.tow===q);
  }

  private leaveControls(s:Soldier,v:Vehicle) {
    v.braking=false;
    v.parked=false;
    v.blockedT=0;
    v.stopUntil=0;
    v.tow=null;
    const task=this.tasks.jobs.get(s);
    if(task && !(task.duty==='fob' && task.stage==='assist'))
      this.tasks.release(s,this.time,'cancel',v.alive?'driver left controls':'vehicle destroyed');
  }

  clearTowLine(v: Vehicle, q: Vehicle) {
    const d = q.pos.distanceTo(v.pos);
    return d >= .1 && !this.col.raycast(v.pos.x, v.pos.y + .8, v.pos.z,
      (q.pos.x-v.pos.x)/d, (q.pos.y-v.pos.y)/d, (q.pos.z-v.pos.z)/d, d, _hit);
  }

  toggleTow(v: Vehicle, preferred?:Vehicle) {
    if (v.tow) { v.tow=null; return 'Tow released'; }
    if (!v.alive || !v.driver || v.variant !== 'recovery' || Math.abs(v.speed)>1 || v.gunOut) return 'Park with working equipment';
    let best=13;
    for (const q of this.vehicles) {
      if ((preferred && preferred!==q) || !this.recoverable(v,q)) continue;
      const owner=this.tasks.owner(q);
      if (owner && owner!==v.driver) continue;
      const d=q.pos.distanceTo(v.pos);
      if (d>=best || !this.clearTowLine(v,q)) continue;
      best=d; v.tow=q;
    }
    return v.tow ? 'Attached · park to repair' : 'No empty friendly ground vehicle within 13 m';
  }

  private pullTow(v:Vehicle, dt:number) {
    const q=v.tow!;
    const d=q.pos.distanceTo(v.pos);
    if (!v.alive || !v.driver || !q.alive || q.occupied || q.team!==v.team || d>17 || v.gunOut) {
      v.tow=null;
      return;
    }
    q.idleT=0;
    if (Math.abs(v.speed)<1) this.repairVehicle(q,32*dt,true,v.driver);
    const slack=v.spec.hz+q.spec.hz+1;
    if (d<=slack) return;
    // Use normal vehicle motion and collision for the follower.
    q.yaw=Math.atan2(q.pos.x-v.pos.x,q.pos.z-v.pos.z);
    q.speed=Math.min(11,(d-slack)*3);
    q.steer=0;
  }

  /** A squadmate taking the wheel stays at the practice ground during training. */
  private takeWheel(s: Soldier, v: Vehicle) {
    if (this.opts.training || !s.ai || s.ai.passive) return;
    const goal = this.commanders[s.team]?.plan[s.squad]?.obj ?? Math.max(0, s.ai.goal);
    this.ai.resumeDriver(s, v, goal, 2);
  }

  switchSeat(s: Soldier) {
    const v = s.vehicle;
    if (!v?.alive || s.state!=='alive' || v.seats[s.seat]!==s) return;
    // The player can always return to the controls, including in a full crew.
    if (s.isPlayer) {
      const blocked = v.switchBlock(s.seat);
      if (blocked) { this.notice(blocked); return; }
      const from = s.seat, to = v.nextSeat(from), mate = v.seats[to];
      if (from === 0 || to === 0) {
        if (v.driver) this.leaveControls(v.driver, v);
        if (v.ai) {
          const cmd = this.commanders[v.team];
          if (cmd) for (const o of [...cmd.unitOrders]) if (o.vehicle === v) cmd.cancel(o);
          v.ai = null;
        }
        v.throttle = v.steerIn = v.lift = 0;
      }
      v.seats[from] = mate;
      v.seats[to] = s;
      s.seat = to;
      if (mate) {
        mate.seat = from;
        if (from === 0) this.takeWheel(mate, v);
      }
      this.ev.emit('enterVehicle', { s, v, switched:true });
      return;
    }
    if (s === v.driver && (v.alt > .5 || Math.abs(v.speed) > 1.5)) return;
    for (let i = 1; i < v.seats.length; i++) {
      const k = (s.seat + i) % v.seats.length;
      if (!v.seats[k]) { if (s===v.driver) this.leaveControls(s,v); v.seats[s.seat] = null; v.seats[k] = s; s.seat = k; this.ev.emit('enterVehicle', { s, v }); return; }
    }
  }

  private readonly tyreGround=(x:number,z:number,y:number)=>this.groundAt(x,z,y);
  private updateVehicle(v: Vehicle, dt: number) {
    if(v.mech){this.mechs!.walk(v,dt);return;}
    if (!v.alive) {
      v.respawnT -= dt;
      if (v.spec.move === 'air') { const g = Math.max(this.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.6), WATER_Y - 0.5); if (v.pos.y > g) { v.pos.y = Math.max(g, v.pos.y - 22 * dt); v.roll += dt * 0.8; } }
      if (v.respawnT <= 0) {
        const wreck=this.dyn.wrecks.get(v.id);
        if (wreck) {
          this.col.remove(wreck.col); this.nav.removeDynamic(wreck.nav);
          this.dyn.wrecks.delete(v.id); this.dyn.navDirty=true;
        }
        v.reset(); v.team = v.home.team; v.pos.y = this.homeY(v); this.ev.emit('vehicleRespawn', v); }
      return;
    }
    // abandoned vehicles are recovered to base after a while
    if (!v.occupied && !v.walker && !v.convoy && Math.hypot(v.pos.x - v.home.x, v.pos.z - v.home.z) > 30 &&
        !v.tow && !this.tasks.owner(v) && this.player.dist2(v) > 70 * 70 && !this.vehicles.some(rig=>rig.tow===v) && !(v.type === 'truck' && v.cargo > 0 && this.player.team === v.team && this.fobNear(v.team, v.pos.x, v.pos.z, 35))) {
      v.idleT += dt;
      if (v.idleT > 120) { this.frontier?.spill(v); v.reset(); v.team = v.home.team; v.pos.y = this.homeY(v); this.ev.emit('vehicleRespawn', v); return; }
    } else v.idleT = 0;
    v.doorT = Math.max(0, v.doorT - dt);
    v.hornT = Math.max(0, v.hornT - dt);
    if (this.battle.fuel && v.spec.move === 'ground' && !v.convoy) {
      const home = HQ[v.team];
      if (Math.hypot(v.pos.x-home.x, v.pos.z-home.z) < 110) v.fuel = Math.min(100,v.fuel+dt*12);
      else v.fuel = Math.max(0,v.fuel-Math.abs(v.speed)*dt/36);
      // Let an empty vehicle limp back to base, including autonomous drivers.
      if (!v.fuel) v.throttle = clamp(v.throttle,-0.18,0.18);
    }
    v.cooldown -= dt;
    const sp = v.spec;
    if (!v.driver) { v.braking=false; v.throttle = 0; v.steerIn = 0; v.lift = 0; }
    if (v.stopUntil && v.stopUntil<=this.time) { v.stopUntil=0; v.braking=false; }
    if (v.parked || v.stopUntil>this.time) { v.braking=true; v.throttle=v.steerIn=v.lift=0; }
    if (sp.move === 'air') { this.updateFlight(v, dt); return; }
    if (v.railLength) {
      const target=v.braking?0:v.throttle*sp.maxSpeed*v.mobF;
      v.speed+=clamp(target-v.speed,-sp.accel*dt,sp.accel*dt);
      v.railDistance=clamp(v.railDistance+v.speed*dt,0,v.railLength);
      if (v.railDistance===0 || v.railDistance===v.railLength) v.speed=0;
      const fx=-Math.sin(v.yaw), fz=-Math.cos(v.yaw);
      const x=v.home.x+fx*v.railDistance,z=v.home.z+fz*v.railDistance;
      const height=(d:number)=>this.terrain.heightAt(x+fx*d,z+fz*d);
      v.pos.set(x,height(0)+0.09,z);
      if (v.speed && this.battle.destruction!==false) {
        // Only the leading end clears loose props. The track fixes the train's path.
        const lead=Math.sign(v.speed)*(sp.hz-sp.hx);
        _p.x=x+fx*lead; _p.z=z+fz*lead;
        this.props.resolve(v,_p,sp.hx,.6,fx*v.speed,fz*v.speed);
      }
      v.pitch=Math.atan2(height(3)-height(-3),6);
      v.wheelSpin+=v.speed*dt/0.61;
      if (!v.delivered && v.railDistance===v.railLength && v.driver) {
        v.delivered=true;
        if (this.battle.respawn && !this.opts.training) this.tickets[v.team]+=5;
        if (v.team===this.player.team) this.notice('Rail shipment delivered');
      }
      this.vehicleUpkeep(v,dt);
      return;
    }
    const boat = sp.move === 'water';
    const wet = !boat && this.terrain.heightAt(v.pos.x, v.pos.z) < -0.5;
    const max = (v.tow ? 5 : sp.maxSpeed) * (wet ? 0.45 : 1) * v.mobF * (v.fuel ? 1 : 0.2);
    if (v.braking) v.speed-=clamp(v.speed,-sp.accel*2.4*dt,sp.accel*2.4*dt);
    else if (v.throttle > 0) v.speed += sp.accel * v.throttle * dt * (v.speed < 0 ? 2.2 : 1);
    else if (v.throttle < 0) v.speed += sp.accel * v.throttle * dt * (v.speed > 0 ? 2.4 : 0.7);
    else v.speed = damp(v.speed, 0, v.driver ? 0.9 : 3.5, dt);
    v.speed = clamp(v.speed, -max * 0.4, max);
    v.steer = damp(v.steer, v.steerIn, 6, dt);
    // A pinned vehicle loses most of its steering with its speed. Restore
    // leverage gradually, only in the direction the driver is still steering.
    const pushing = v.driver === this.player && !boat && !v.afloat && !v.braking &&
      v.throttle * v.speed > 0 && Math.abs(v.speed) > .02;
    if (!pushing) v.blockedT = 0;
    const assist = v.steerIn * v.steer > 0 ? clamp((v.blockedT - .35) * 2, 0, 1) : 0;
    const grip = clamp(Math.abs(v.speed) / 4, assist, 1) * (v.speed < 0 ? -1 : 1);
    v.yaw += v.steer * sp.turn * (v.mob <= COMP.damaged ? 0.75 : 1) * grip * dt * (1 - 0.35 * Math.abs(v.speed) / sp.maxSpeed);
    if (Math.abs(v.speed) > 0.02) {
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      let nx=v.pos.x, nz=v.pos.z;
      // Visit the leading circle first in either gear. Even at top speed a
      // small vehicle must meet a thin rail before passing its centre line.
      const radius=sp.hx+.15, lead=Math.sign(v.speed)*sp.hz*.55;
      const travel=Math.abs(v.speed)*dt;
      const steps=Math.max(1,Math.ceil(travel/radius));
      let pushed = 0;
      for (let i=0;i<steps;i++) {
        nx+=fx*v.speed*dt/steps; nz+=fz*v.speed*dt/steps;
        for (const o of [lead,-lead]) {
          _p.x=nx+fx*o; _p.z=nz+fz*o;
          const bx = _p.x, bz = _p.z;
          if (this.props.resolve(v,_p,radius,.6,fx*v.speed,fz*v.speed)) {
            nx += _p.x - bx; nz += _p.z - bz;
            pushed += Math.hypot(_p.x - bx, _p.z - bz);
          }
        }
      }
      if (pushed > 0.02) v.speed *= Math.max(0, 1 - pushed * 6);
      // boats stay in the water: the shore stops them
      if (boat) { const dir = v.speed > 0 ? 1 : -1; if (this.terrain.heightAt(nx + fx * sp.hz * 0.8 * dir, nz + fz * sp.hz * 0.8 * dir) > WATER_Y - 0.35) { nx = v.pos.x; nz = v.pos.z; v.speed *= 0.6; } }
      const x = clamp(nx, -MAP_HALF + 4, MAP_HALF - 4), z = clamp(nz, -MAP_HALF + 4, MAP_HALF - 4);
      if (pushing) {
        // Ignore glancing scrapes and slow driving that still covers the requested distance.
        const contact = pushed > 1e-6 || x !== nx || z !== nz;
        const blocked = contact && Math.hypot(x - v.pos.x, z - v.pos.z) < Math.min(1.1 * dt, .85 * travel);
        v.blockedT = blocked ? v.blockedT + dt : 0;
      }
      v.pos.x = x;
      v.pos.z = z;
      v.wheelSpin += v.speed * dt * 2;
      // AI casualties only. The player uses the swept hull contact below.
      if (Math.abs(v.speed) > 5) {
        const dir = v.speed > 0 ? 1 : -1;
        const hxp = v.pos.x + fx * sp.hz * 0.7 * dir, hzp = v.pos.z + fz * sp.hz * 0.7 * dir;
        const foes = this.teams[1 - v.team];
        for (const s of foes) {
          if (s.isPlayer || s.state !== 'alive' || s.vehicle) continue;
          if (Math.abs(s.pos.x - hxp) < 1.7 && Math.abs(s.pos.z - hzp) < 1.7 && Math.abs(s.pos.y - v.pos.y) < 2) {
            this.damage(s, 300, v.driver, false, true, sp.name);
            if (v.driver) this.ev.emit('hit', { attacker: v.driver, target: s, head: false, killed: true });
          }
        }
      }
    }
    // settle on terrain
    v.afloat = v.variant === 'amphibian' && wet && this.groundAt(v.pos.x,v.pos.z,v.pos.y+1) < WATER_Y - 0.45;
    if (boat || v.afloat) {
      v.suspension.reset();
      v.pos.y = damp(v.pos.y, WATER_Y - (v.afloat ? 0.54 : 0.12) + Math.sin(this.time * 1.7 + v.id) * 0.05, 6, dt);
      v.pitch = damp(v.pitch, 0.02 + v.speed / sp.maxSpeed * 0.07 + Math.sin(this.time * 1.3 + v.id) * 0.015, 4, dt);
      v.roll = damp(v.roll, -v.steer * 0.12 * v.speed / sp.maxSpeed + Math.sin(this.time * 1.1 + v.id * 2) * 0.02, 4, dt);
    } else {
      v.suspension.step(v,dt,this.tyreGround,WATER_Y-.9);
    }
    this.vehicleUpkeep(v, dt);
  }

  /** Height a vehicle rests at on its home bay. */
  homeY(v: Vehicle) { return v.deckBase??(v.spec.move === 'water' ? WATER_Y - 0.12 : this.terrain.heightAt(v.home.x, v.home.z)); }

  /** Shared arcade flight, with assisted takeoff for short HQ clearings. */
  private updateFlight(v: Vehicle, dt: number) {
    const sp = v.spec;
    let ground = Math.max(this.groundAt(v.pos.x, v.pos.z, v.pos.y + 0.6), WATER_Y - 0.4);
    if(v.walker&&(v.walker.state!=='alive'||v.walker!==this.player))v.walker=null;
    // Solo door gunners hold altitude. The Swift continues to glide while the pilot is aft.
    const assist = !v.driver && this.player.vehicle === v && v.mountAt(this.player.seat)?.kind === 'gun';
    const crewed = (!!v.driver || !!v.walker || assist) && !v.parked;
    const plane=v.variant==='plane';
    const lift=v.walker?0:crewed ? (v.variant==='airship' ? 0.56 : 1)*v.lift*(v.lift>0 && v.mob<=COMP.disabled ? 4 : 9) : -4;
    const sink=plane && !assist && v.lift<=0 ? Math.max(0,1-v.speed/10)*3 : 0;
    v.pos.y = clamp(v.pos.y + (lift-sink)*dt, ground, ground + 95);
    v.alt = v.pos.y - ground;
    const air = v.alt > 0.5;
    v.rotor += dt * (crewed ? 30 : air ? 18 : 0);
    if (v.variant==='airship' && !air) v.speed=damp(v.speed,0,4,dt);
    else if (plane && (air || v.throttle>0)) {
      const target=v.throttle>0 ? sp.maxSpeed*v.mobF : v.throttle<0 || v.lift<0 ? 0 : 13;
      v.speed += clamp(target-v.speed,-dt*17,dt*sp.accel);
    } else if (air) {
      if (v.throttle !== 0) v.speed += sp.accel * v.throttle * dt; else v.speed = damp(v.speed, 0, 0.8, dt);
      v.speed = clamp(v.speed, -sp.maxSpeed * 0.35, sp.maxSpeed * v.mobF);
    } else v.speed = damp(v.speed, 0, 5, dt);
    v.steer = damp(v.steer, v.steerIn, 5, dt);
    v.yaw += v.steer * sp.turn * dt * (air ? 1 : 0.25);
    if (Math.abs(v.speed) > 0.02) {
      const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
      _p.x = v.pos.x + fx * v.speed * dt; _p.z = v.pos.z + fz * v.speed * dt;
      const bx = _p.x, bz = _p.z;
      if (this.props.resolve(v,_p,sp.hx+.8,.3,fx*v.speed,fz*v.speed)) {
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
    v.pitch = damp(v.pitch, air ? (plane ? (lift-sink)*0.024 : -k * 0.26) : 0, 4, dt);
    v.roll = damp(v.roll, air ? -v.steer * 0.3 * Math.abs(k) : 0, 4, dt);
    this.vehicleUpkeep(v, dt);
  }

  private vehicleUpkeep(v: Vehicle, dt: number) {
    const sp = v.spec;
    // medical transport: parked, it patches up everyone around it and gets the wounded back on their feet
    if (sp.heal && Math.abs(v.speed) < 2 && v.eqp > COMP.disabled) {
      for (const o of this.teams[v.team]) {
        if (o.state === 'dead' || (o.vehicle && o.vehicle !== v)) continue;
        const d2 = (o.pos.x - v.pos.x) ** 2 + (o.pos.z - v.pos.z) ** 2;
        if (d2 > 100) continue;
        if (o.state === 'alive') { if (o.hp < 100) o.hp = Math.min(100, o.hp + sp.heal * dt); if (o.bleed) { o.bleed = 0; this.ev.emit('bandaged', { target: o, by: o }); } if (o.cls === 'medic' && o.medSupply < MEDICAL.supply) o.medSupply = Math.min(MEDICAL.supply, o.medSupply + 12 * dt); if (o.bandages < o.maxBandages && Math.random() < dt * 0.4) o.bandages++; }

      }
    }
    // a vehicle specialist aboard patches the vehicle up when it is halted: enough to keep it moving, not a full repair
    if (Math.abs(v.speed) < 1 && v.seats.some((q) => q && q.cls === 'crewman')) {
      if (v.hp < sp.hp * 0.6) v.hp = Math.min(sp.hp * 0.6, v.hp + 9 * dt);
      // a crew can get a wrecked component limping again, not fix it properly
      else if (v.mob < 0.32) v.mob = Math.min(0.32, v.mob + 0.03 * dt); else if (v.eqp < 0.32) v.eqp = Math.min(0.32, v.eqp + 0.03 * dt);
    }
    // rearm + field repair at a friendly HQ
    const hq = HQ[v.team];
    if (Math.hypot(v.pos.x - hq.x, v.pos.z - hq.z) < 110) {
      if (v.ammo < sp.ammo && Math.random() < dt * 1.2) v.ammo++;
      for (const gun of v.mounts) {
        if (gun.ammo === gun.capacity || gun.cooldown > 0) continue;
        gun.refill += dt * (gun.kind === 'missile' ? .8 : 24);
        const n = Math.floor(gun.refill);
        gun.ammo = Math.min(gun.capacity, gun.ammo + n);
        gun.refill -= n;
      }
      if (v.hp < sp.hp) v.hp = Math.min(sp.hp, v.hp + 12 * dt);
      if (v.mob < 1) v.mob = Math.min(1, v.mob + 0.06 * dt);
      if (v.eqp < 1) v.eqp = Math.min(1, v.eqp + 0.06 * dt);
      if (v.cargo < v.cargoCap && !v.convoy) v.cargo = Math.min(v.cargoCap, v.cargo + 45 * dt);
      if (sp.cargo > 0 && !v.convoy && v.ammoCargo < BUILD.truckAmmo) v.ammoCargo = Math.min(BUILD.truckAmmo, v.ammoCargo + 30 * dt);
    }
    for (const o of v.seats) if (o) { o.pos.copy(v.pos); o.yaw = v.yaw; }
  }

  // ------------------------------------------------------------------ orders

  /** Order the player's squad, or with `fireteam` 0 / 1 only that half of it (the squad's standing order is unchanged). */
  giveOrder(type: OrderType, x = 0, z = 0, obj = -1, fireteam = -1, fromCommand = false) {
    const p = this.player;
    const standing = this.commanders[p.team]?.orders[p.squad];
    if (standing && fireteam < 0 && !fromCommand) this.commanders[p.team].cancel(standing);
    const order = { type, x, z, obj };
    if (fireteam < 0) {
      this.order = order;
      if (type === 'follow' || type === 'regroup') this.control.recalled();
    }
    const mates = this.squad.filter((s) => s.ai && s.state !== 'dead' && (fireteam < 0 || s.fireteam === fireteam));
    for (const s of this.squad) {
      if (!s.ai || (fireteam >= 0 && s.fireteam !== fireteam)) continue;
      s.ai.setOrder(order);
    }
    const sp = mates.length ? pick(mates) : null;
    const bank = type === 'follow' ? RADIO.ackFollow : type === 'attack' ? RADIO.ackAttack : type === 'defend' ? RADIO.ackDefend : type === 'hold' ? RADIO.ackHold : RADIO.ackRegroup;
    if (sp) this.radio(p.team, sp, bank, { obj: obj >= 0 ? this.objectives[obj].def.name : 'the objective' }, true);
    this.ev.emit('order', fireteam < 0 ? this.order : { type, x, z, obj, fireteam });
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

  placeCrown(o:Objective) {
    // Only reserve open ground. Destroying a pedestal returns its exact nav cells.
    const {x,z}=o.def;
    for(let k=0;k<20;k++){
      const a=k*2.4,r=3+0.35*k,cx=x+Math.cos(a)*r,cz=z+Math.sin(a)*r;
      const y=this.terrain.heightAt(cx,cz);
      if(y<0 || this.nav.isBlocked(cx,cz) || this.groundAt(cx,cz,y+3)>y+0.4) continue;
      const col=this.col.addBox(cx,cz,0.83,0.83,0,y-0.3,y+2.6,MAT_STONE);
      const nav=this.nav.addDynamic(cx,cz,0.83,0.83,0);
      this.dyn.pedestals.add(col);
      o.crown={x:cx,y,z:cz,col,nav};
      this.dyn.navDirty=true;
      return;
    }
    // A dense layer can use the original objective pole.
    o.crown={x,z,y:this.terrain.heightAt(x,z),nav:[]};
  }

  breakCrown(o:Objective) {
    const b=o.crown;
    if(!b || b.broken) return;
    b.broken=true;
    if(b.col) {
      this.col.remove(b.col); this.dyn.pedestals.delete(b.col);
      this.nav.removeDynamic(b.nav); this.dyn.navDirty=true;
    }
    this.ev.emit('crownLost',b);
    this.notice(o.def.name+' · Beacon shattered');
  }

  private updateObjectives(dt: number) {
    for (const o of this.objectives) {
      o.n[0] = o.n[1] = 0;
      const r2 = o.def.r * o.def.r;
      for (const s of this.soldiers) {
        if (s.state !== 'alive' || s.ai?.passive) continue;
        if((this.scenario?.journey || this.scenario?.sc.openingRide) && ((s.vehicle?.alt??0)>3.5 ||
            s.isPlayer && this.scenario.journey?.ride?.walker===s))continue;
        const dx = s.pos.x - o.def.x, dz = s.pos.z - o.def.z;
        if (dx * dx + dz * dz < r2) {
          o.n[s.team]++;
          if (this.objectives.length===1 && o.owner===s.team) s.objectiveSeconds+=dt;
        }
      }
      o.contested = o.n[0] > 0 && o.n[1] > 0;
      // bigger battles need a proportionally bigger advantage for the same capture speed
      let diff = clamp((o.n[1] - o.n[0]) / this.scale.capDivisor, -3, 3);
      // some modes lock objectives: a team can always restore its own, but may only take the ones in play for it
      if (diff !== 0) { const tm = diff > 0 ? 1 : 0; if (o.owner !== tm && !this.mode.canCapture(this, o, tm)) diff = 0; }
      // Scouts can still climb the towers, but the column needs a ground
      // route before it can claim the next courtyard.
      if (diff<0 && this.mode===RULES.siege && this.curtains.blocking(HQ[0].x,o.def.x)) diff=0;
      if (o.search && diff && !this.known(o,diff<0?0:1)) diff=0;
      if (o.crown?.broken) continue;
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
        const credited = new Set<number>();
        for (const s of this.teams[team]) {
          if (s.state !== 'alive') continue;
          const dx = s.pos.x - o.def.x, dz = s.pos.z - o.def.z;
          if (dx * dx + dz * dz < r2) {
            s.score += gain ? 200 : 75; if (gain) { if (this.battle.morale) s.morale=Math.min(100,s.morale+18); s.captures++; credited.add(s.squad); }
            if (gain && s.ai && team === this.player.team && s.squad === this.player.squad && this.player.state !== 'dead') this.lead(60, 'Squad captured ' + o.def.name);
          }
        }
        for (const q of credited) { const info = this.squads[team][q]; if (info) info.captures++; }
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
    this.destruction.update(dt);
    const p=this.player, field=p.slots.at(-1)!;
    if(isFieldWeapon(field.def.id) && field.ammo<=0 && p.cooldown<=0){
      const held=p.slot===field;
      clearFieldSlot(p);
      if(held){
        p.cooldown=.32;
        this.ev.emit('switch');
        this.notice(field.def.name+' empty · '+p.slot.def.name+' ready');
      }
    }
    for (let i=this.smokes.length-1; i>=0; i--) {
      const c=this.smokes[i];
      c.life-=dt;
      if(c.life<=0) {
        if(c.closure) {this.nav.removeDynamic(c.closure); this.dyn.navDirty=true;}
        this.smokes.splice(i,1);
      }
    }
    for(const state of this.liveRallies??[this.localRally]){
      state.cd=Math.max(0,state.cd-dt);
      const r=state.point;
      if(r&&this.enemyNear(r.team,r.x,r.z,9))this.removeRally(true,state);
    }
    this.updateStructures(dt);

    for (let i = this.fobs.length - 1; i >= 0; i--) {
      const f = this.fobs[i];
      let foe: Soldier | null = null;
      for (const s of this.teams[1 - f.team]) if (s.state === 'alive' && !s.vehicle && Math.hypot(s.pos.x - f.x, s.pos.z - f.z) < 7) { foe = s; break; }
      if (foe && !this.enemyNear(1 - f.team, f.x, f.z, 7)) { f.capT += dt; if (f.capT > 6) this.destroyFob(f, foe); }
      else f.capT = Math.max(0, f.capT - dt);
    }
  }

  private advanceField() {
    hearPlace(this);
    this.syncFieldTime();
  }

  /** Moving level geometry is driven by the authoritative match clock. */
  syncFieldTime(){
    if(MAP.id==='lanternfleet')stepFleet(this.col,this.time);
    if(MAP.id==='understep')stepUnderstep(this.col,this.time);
    if(MAP.id==='exchange')stepExchange(this.col,this.time);
    if(MAP.id==='windlass')stepWindlass(this.col,this.time);
    if(MAP.id==='ledger'||MAP.id==='ebbgate')updateTide(this.time);
    if(MAP.id==='ebbgate'){
      const band=WATER_Y>2.15?2:WATER_Y>1.15?1:0;
      if(band!==this.tidalBand){
        if(this.tidalBand>=0)this.notice(['The avenue is open again.','Tide turning at the market.','High water · use the raised walks or take a boat.'][band]);
        this.tidalBand=band;
        // Prefer the two stair routes while the centre of the avenue is underwater.
        for(let x=-262;x<264;x+=4)for(let z=-34;z<36;z+=4){
          const raised=(Math.abs(Math.abs(z)-11)<=2 && [-124,0,124].some(u=>Math.abs(u-x)<=24))
            ||(Math.abs(Math.abs(z)-30)<=3 && [-198,-69,69,171].some(u=>Math.abs(u-x)<=22));
          const bed=this.terrain.heightAt(x,z);
          this.nav.setCost(x,z,raised?1:bed<0?5:bed<2?1+band*1.5:1);
        }
        this.nav.version++;
      }
    }
    if(MAP.id==='meridian' && !this.opts.training){
      const storm=this.time%165>=127;
      if(storm && this.meridianWeather===undefined){
        this.meridianWeather=this.battle.weather;
        this.battle.weather='fog';
        this.ev.emit('weatherChange','fog');
        this.notice('Sandstorm · follow the turquoise hour marks.');
      }else if(!storm && this.meridianWeather!==undefined){
        this.battle.weather=this.meridianWeather;
        this.meridianWeather=undefined;
        this.ev.emit('weatherChange',this.battle.weather);
      }
    }
    if (MAP.id==='meridian' && this.battle.mode==='koth' && !this.opts.training && this.objectives.length) {
      // The HUD, bots, floor marker and capture rules share the live point.
      const hill=this.objectives[0].def, angle=this.time*Math.PI/90;
      hill.x=21*Math.sin(angle);
      hill.z=21*Math.cos(angle);
    }
  }

  private advanceInfantry(dt: number) {
    this.shop.tick(dt);
    this.rewards?.tick(dt);
    updatePowers(this,dt);
    if(this.liveSkills){
      const lead=this.player;
      try{
        for(const s of this.liveSkills.keys())if(s!==lead){this.player=s;updatePowers(this,dt);}
      }finally{this.player=lead;}
    }
    this.time += dt;
    if (!this.opts.dungeon) this.advanceField();
    this.player.knockdownT = Math.max(0, this.player.knockdownT - dt);
    const t = this.time;
    for (const s of this.soldiers) {
      if (s.ai) s.gait.begin(s);
      // Cancel once on interruption. Returning to idle must not resurrect
      // the tail of a signal. Tag and startle are gameplay events.
      if(s.celebration&&!activeCelebration(s,t))stopCelebration(s);
      if(s.gestureUntil>t&&s.gesture!=='tag'&&s.gesture!=='startle'&&
        (s.state!=='alive'||s.vehicle||s.dragging||s.climbing||s.swimming||s.airborne||s.sprinting||
        s.reloadT>0||s.treatT>0||s.aimWeight>.2||s.gait.speed>.55||
        t-Math.max(s.lastShotT,s.lastHurtT,s.throwAt,s.inspectAt)<.12))s.gestureUntil=0;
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
        if (s.zombie) {
          s.zombieRise=Math.max(0,s.zombieRise-dt);
          continue;
        }
        this.updateCondition(s, dt);
        if (s.hp < 100 && t - s.lastHurtT > 7 && !s.bleed && (!this.opts.dungeon || s.isPlayer)) s.hp = Math.min(100, s.hp + 6 * dt);
        if (s.dragging && s.dragging.state !== 'down') this.dropCasualty(s);
      } else if (s.state === 'down') {
        this.updateCasualty(s,dt);
        this.updatePatient(s,dt);
      } else {
        s.deadT += dt;
        s.respawnT -= dt;
      }
    }
  }

  private updateAmmoBoxes(dt: number) {
    for (let i = this.ammoBoxes.length - 1; i >= 0; i--) {
      const b = this.ammoBoxes[i];
      b.life -= dt; b.tick -= dt;
      if (!b.parcel && b.tick <= 0) {
        b.tick = 1.6;
        for (const s of this.teams[b.team]) {
          if (s.state === 'alive' && !s.vehicle && Math.hypot(s.pos.x - b.x, s.pos.z - b.z) < 4.5) this.resupply(s);
        }
      }
      if (b.life <= 0) { this.ammoBoxes.splice(i, 1); this.ev.emit('ammoRemove', b); }
    }
  }

  // Quest scripts advance encounters and decide the outcome. Keep the same
  // actor, ability, projectile and deployable clocks as the battlefield.
  updateExpedition(dt: number) {
    if (this.over || dt <= 0 || this.shopping) return;
    this.advanceInfantry(dt);
    this.updateMarks();
    this.updateField(dt);
    this.updateGrenades(dt);
    this.updateMissiles(dt);
    this.updateAmmoBoxes(dt);
    this.auraT -= dt;
    if (this.auraT <= 0) {
      this.auraT = 1;
      this.structureTick();
    }
  }

  update(dt: number) {
    if (this.over || dt <= 0 || this.shopping) return;
    if (this.drop?.active) { this.drop.update(dt); return; }
    this.advanceInfantry(dt);
    const t = this.time;
    const a0 = performance.now();
    this.colossus?.update(dt);
    this.mechs?.update(dt);
    if(!this.mechs?.arena){
      for (const c of this.commanders) c.update(dt);
      this.ai.update(dt);
    }
    this.aiMs = performance.now() - a0;
    this.updateObjectives(dt);
    if (!this.opts.training) {
      if (!this.battle.respawn) {
        // Keep the objective running even when there are no reinforcements.
        if(['caches','convoy','territory','survival','raas'].includes(this.battle.mode)) this.mode.tick(this,dt);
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
    this.updateMarks();
    this.updateField(dt);
    this.updateGrenades(dt);
    this.updateMissiles(dt);
    const vehicleStart=performance.now();
    this.fleet?.tick(this,dt);
    for (const v of this.vehicles) if (v.tow) this.pullTow(v,dt);
    for (const v of this.vehicles) {
      const { x, y, z } = v.pos, { yaw, railDistance, alive } = v;
      this.updateVehicle(v, dt);
      if (alive) moveAgainstPlayer(this, v, dt, x, y, z, yaw, railDistance);
      if (alive && v.alive) for (const gun of v.mounts) {
        gun.cooldown = Math.max(0, gun.cooldown - dt);
        gun.yaw = v.seats[gun.seat] ? gun.yaw + v.yaw - yaw : v.yaw + gun.center;
        if (!v.seats[gun.seat]) gun.pitch = 0;
      }
    }
    this.vehicleMs=performance.now()-vehicleStart;
    for (const s of this.soldiers) if (s.ai) s.gait.finish(s,dt);
    this.celebrations.update();
    this.updateAmmoBoxes(dt);
    this.auraT -= dt;
    if (this.auraT <= 0) {
      this.auraT = 1;
      for (const s of this.soldiers) {
        if (!s.ai || s.zombie || s.state !== 'alive' || s.vehicle) continue;
        if (this.battle.morale) {
          const together=this.teams[s.team].some(q=>q!==s && q.squad===s.squad && q.state==='alive' && q.dist2(s)<400);
          const losing=this.tickets[s.team]<this.tickets[1-s.team]*0.5;
          const target=together ? 85 : losing ? 48 : 60;
          s.morale+=clamp(target-s.morale,-1,together ? 4 : 2);
        }
        if (s.cls === 'medic') {
          s.medSupply = Math.min(MEDICAL.supply, s.medSupply + 1.2); // AI medics restock a little as they go, so they never need managing
          for (const m of this.teams[s.team]) if (m !== s && m.state === 'alive' && (m.hp < 100 || m.bleed) && m.dist2(s) < 20 && this.canReachPatient(s,m)) { if (this.kitHeal(s, m, 14) > 0) s.score += 2; }
        } else if (s.cls === 'support') {
          if (s.bandages>1 && !s.swimming && !s.climbing) {
            const mate=this.teams[s.team].find(q=>q.squad===s.squad && q.state==='alive' && !q.vehicle && !q.bandages && q.pos.distanceToSquared(s.pos)<16);
            if (mate && this.changeStock(mate,'bandage',1)) {
              s.bandages--;
              if (mate.isPlayer) this.notice(s.name+' shared a bandage');
            }
          }
          for (const m of this.teams[s.team]) if (m.isPlayer && m.state === 'alive' && m.dist2(s) < 16 && Math.random() < 0.35) this.resupply(m);
        }
      }
      for (const f of this.fobs) {
        for (const s of this.teams[f.team]) {
          if (s.state !== 'alive' || s.vehicle || Math.hypot(s.pos.x - f.x, s.pos.z - f.z) > 8) continue;
          if (s.ai) { if (s.hp < 100) s.hp = Math.min(100, s.hp + 10); continue; }
          if (f.ammo >= 4 && this.resupply(s)) f.ammo -= 4;
        }
      }
      for (const point of this.stations) {
        for(const s of this.soldiers) {
          if (s.zombie || s.state!=='alive' || s.vehicle || (s.pos.x-point.x)**2+(s.pos.z-point.z)**2>25) continue;
          if (point.k==='depotcrate') this.resupply(s);
          else {
            s.hp=Math.min(100,s.hp+9);
            if (s.bleed && s.isPlayer) this.ev.emit('bleedStop',{});
            s.bleed=0;
            if (s.bandages<s.maxBandages) s.bandages++;
          }
        }
      }
      this.structureTick();
    }
    if (!this.opts.training) {
      for (let k = 0; k < 2; k++) if (this.unlimited[k]) this.tickets[k] = Math.max(this.tickets[k], 1);
      if (this.scenario) this.scenario.tick(dt);
      const v = this.scenario ? this.scenario.verdict() : this.battle.respawn ? this.mode.verdict(this) : this.battle.mode==='crowns' ? this.mode.verdict(this) ?? standardVerdict(this) : standardVerdict(this);
      if (v) {
        this.tickets[0] = Math.max(0, this.tickets[0]); this.tickets[1] = Math.max(0, this.tickets[1]);
        this.over = true;
        this.winner = v.winner; this.endReason = v.reason;
        this.ev.emit('matchEnd', this.winner);
      }
    }
  }
}
