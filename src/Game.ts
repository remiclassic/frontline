import {frontierRelease,frontierVisit} from './living/Traits';
import { ForestFrameQueue } from './render/ForestFrameQueue';
import { CampFrameQueue } from './render/CampFrameQueue';
import {Fieldwork} from './ui/Fieldwork';
import {regional} from './living/Trails';
import { loadCampPrograms, primeCampPrograms } from './render/CampPrograms';
import {equippedFinds,quartermaster} from './core/CampDiscoveries';
import { loadIdentity, saveIdentity, type Identity } from './core/Captain';
import { isCaptainEntry } from './core/CaptainRoster';
import { BIG_VALLEY } from './world/BigValley';
import { EMBER_PASS, SHATTERPEAKS } from './world/MountainMaps';
import { rotate,saveRound, type Rotation } from './core/Rotation';
import { StoryRun, chapter } from './core/StoryRun';
import type { StoryPhase } from './core/StoryChapters';
import { SkyfallSession } from './SkyfallSession';
import { ColossusView } from './render/ColossusView';
import { ReachBoundary } from './render/ReachBoundary';
import { IronHUD } from './ui/IronHUD';
import { SectorChoice } from './ui/SectorChoice';
import { fieldBattle, fieldModes, flagshipBattle, suggestedSettings } from './core/Battlefields';
import { PhotoMode } from './ui/PhotoMode';
import { BattleFilm } from './core/BattleFilm';
import { maritime, pearlSound } from './sim/Journey';
import { Cinema } from './ui/Cinema';
import { RoundCeremony } from './ui/RoundCeremony';
import { savedKit } from './core/Kits';
import { applyReinforcements, resolveTurn, saveRealm, seasonalMap, restoreRegion, type Expedition } from './core/Realm';
import { SettlementVisit } from './ui/SettlementVisit';
import { assignCompany, companions, settleCompany } from './core/Companions';
import { loyalty } from './core/Loyalty';
import { recordMission } from './core/Operations';
import { CLASS_CHARACTER } from './render/creatures/Species';
import { scenarioBattle, checkAgainstMap, type Scenario } from './sim/Scenario';
import { bgOf } from './sim/Battlegroups';
import { pickLayer } from './world/Layers';
import * as THREE from 'three/webgpu';
import { DRILLS, DRILL_IDS, drillById, TrainingProgress, DrillRun, type Drill } from './core/Training';
import { Settings } from './core/Settings';
import { stageCampDrill } from './sim/CampDrill';
import { ParkourCourse } from './render/ParkourCourse';
import { leaveRideDrill, stageAircrew, stageRideDrill } from './sim/RideDrill';
import { Input } from './core/Input';
import {visitField,finishField} from './core/WorldProgress';
import type {Journey} from './ui/ascendant/Travel';
import { WorldMap } from './ui/ascendant/WorldMap';
import { clamp, damp, distToSegment } from './core/math';
import { factionPair } from './sim/Factions';
import { MODE_IDS, DIFFICULTY_IDS, WEATHER_IDS, TIME_IDS, TEAM_SIZES, DEFAULT_BATTLE, setFactions, factionKey, type BattleConfig, type ClassId, type WeaponDef, visibility, CLASSES, CLASS_IDS } from './config';
import { Career, type MatchSummary } from './core/Career';
import { STITCH_FEAT_EVENT } from './core/StitchFeats';
import { stitchNotice, syncStitches } from './core/StitchWardrobe';
import { adjustDetail } from './render/SceneryBatch';
import { WorldCues } from './core/WorldCues';
import { Wildlife } from './render/Wildlife';
import { bakeField, findLamps } from './render/LightField';
import { startHour, dayMinutes } from './render/Daylight';
import { expeditions as atlasExpeditions } from './world/atlas/Activities';
import { LOOK } from './render/Look';
import { WORLD_HALF, WATER_Y, sideSign } from './world/Layout';
import { Terrain } from './world/Terrain';
import { ColliderWorld } from './world/Colliders';
import { NavGrid } from './world/NavGrid';
import { sculptedFields } from './world/BotanicalProfiles';
import { WorldBuilder } from './world/WorldBuilder';
import { OBJ_DEFS, HQ, MAP, BRIDGE, riverX, setActiveMap } from './world/Layout';
import { MAPS, MECH_MAP_IDS } from './world/maps';
import { loadMech } from './core/Mechs';
import { RiverClub } from './warcamp/RiverClub';
import { keyName } from './core/Bindings';
import { MODES, MECH_WRECKS, TEAMS } from './config';
import { Locker } from './ui/Locker';
import { LootView } from './render/LootView';
import { readProfile, withLockerLock } from './loot/Store';
import { weeklyOperation, type OperationRun } from './loot/Operations';
import { legendaryMission } from './loot/Legendary';
import { MagicTrial, type TrialCatalog, type TrialId } from './warcamp/MagicTrial';
import { equipLoot } from './loot/Effects';
import { Fleet } from './loot/Fleet';
import { grantReward } from './loot/Rewards';
import type { MapDef } from './world/MapDef';
import { loadCustomMaps } from './world/MapStore';
import { Match } from './sim/Match';
import type { Soldier } from './sim/Soldier';
import type { Vehicle } from './sim/Vehicle';
import { PlayerController } from './player/PlayerController';
import { FieldDialogue } from './core/FieldDialogue';
import { GameRenderer } from './render/Renderer';
import { EntityViews } from './render/Views';
import { playFieldCelebrations } from './render/FieldCelebrationAudio';
import { Effects } from './render/Effects';
import { FieldCacheView } from './render/FieldCacheView';
import { ActionEffects } from './render/ActionEffects';
import { GroundTrails, sampleGround } from './render/GroundTrails';
import { Culler } from './render/Culler';
import { ViewModel } from './render/ViewModel';
import { AudioManager } from './audio/Audio';
import type { VehicleScene } from './audio/VehicleMotion';
import { MusicDirector } from './audio/MusicDirector';
import { UI } from './ui/UI';
import { SpeedEffects } from './ui/SpeedEffects';
import { buildMapBase, buildElevation } from './ui/MapView';
import { Bench, SUITE_MAPS, SUITE_SIZES, saveSuite, type BenchResult, type BenchSuite } from './core/Bench';
import { VERSION } from './version';
import { assess, probe, type Compat } from './core/Compat';
import { DebugOverlay } from './ui/DebugOverlay';
import { BattleClock } from './sim/BattleClock';
import { DynProps } from './render/DynProps';
import { Access } from './ui/Access';
import { TouchControls, touchWanted } from './ui/Touch';
import type { Editor } from './editor/Editor';
import type { Breakable, Impact, Pane, Door, Section, Shell } from './world/Dynamic';
import type { ImpactKind } from './sim/PropPhysics';
import { mulberry32 } from './core/math';
import { CAMP_MAP } from './warcamp/Settlement';
import type { Warcamp } from './warcamp/Warcamp';
import { available, hunterLook, loadHunter, type BeastId } from './core/Hunts';
import { equipSignatures } from './sim/Signatures';
import { type Commission } from './core/Migration';
import { HuntSession, huntingGround, type HuntOrder } from './HuntSession';
import { FrontierSession } from './FrontierSession';
import { frontierBattle, type FrontierOrder } from './sim/FrontierRules';
import { frontierBonus } from './core/FrontierSave';
import { nightBattle, type NightDifficulty } from './sim/ZombieSurvival';
import { ZombieSession } from './ZombieSession';
import { FROSTFALL, frostEntries } from './world/Frostfall';
import { frostBattle } from './sim/Frostfall';
import {afterDark,frostHour} from './sim/FrostTime';
import {rescueFor} from './sim/FrostRescue';
import { Frostfall } from './core/Frostfall';
import { FrostfallSession } from './FrostfallSession';
import { HollowNight } from './core/HollowNight';
import type { HuntTab } from './ui/HuntsUI';

export type GameState = 'loading' | 'menu' | 'deploy' | 'command' | 'playing' | 'paused' | 'results' | 'editor';
// rAF is throttled or paused in background tabs: race it against a timer so loading still completes.
const BATTLE_KEY = 'frontline.battle.v1';
function loadBattle(): BattleConfig {
  try {
    const raw = localStorage.getItem(BATTLE_KEY);
    if (raw) {
      const b: BattleConfig = { ...DEFAULT_BATTLE, ...JSON.parse(raw) };
      if(!MODE_IDS.includes(b.mode))b.mode=DEFAULT_BATTLE.mode;
      const crew=b.mode==='survival' && atlasExpeditions[b.map];
      if(crew && Number.isInteger(b.teamSize))b.teamSize=Math.max(1,Math.min(crew.crew,b.teamSize));
      else if(!TEAM_SIZES.includes(b.teamSize))b.teamSize=DEFAULT_BATTLE.teamSize;
      if(!DIFFICULTY_IDS.includes(b.difficulty))b.difficulty=DEFAULT_BATTLE.difficulty;
      if(!TIME_IDS.includes(b.time))b.time=DEFAULT_BATTLE.time;
      if(!WEATHER_IDS.includes(b.weather))b.weather=DEFAULT_BATTLE.weather;
      if(typeof b.map!=='string'||MECH_MAP_IDS.includes(b.map))b.map=DEFAULT_BATTLE.map;
      if(![0,15,30].includes(b.waves??0))b.waves=0;
      if(!['team','squad','off'].includes(b.switching ?? '')) b.switching = 'team';
      if(!Number.isFinite(b.tickets)||b.tickets<=0)b.tickets=DEFAULT_BATTLE.tickets;
      if(!Number.isFinite(b.minutes)||b.minutes<=0)b.minutes=DEFAULT_BATTLE.minutes;
      // settings saved by 0.4 have no layer or battlegroups; anything unknown falls back to the standard ones
      if (typeof b.layer !== 'string') b.layer = '';
      if (!Array.isArray(b.battlegroups) || b.battlegroups.length !== 2) b.battlegroups = ['combined', 'combined'];
      b.battlegroups = [bgOf(b.battlegroups[0]).id, bgOf(b.battlegroups[1]).id];
      // settings saved before 0.6 have no factions: the original two
      b.factions = factionPair(Array.isArray(b.factions) ? b.factions : null);
      return b;
    }
  } catch { /* storage unavailable */ }
  return { ...DEFAULT_BATTLE };
}
const nextFrame = () => new Promise<void>((r) => { requestAnimationFrame(() => r()); setTimeout(r, 60); });

/** Composition root: owns every system and the top-level state machine + frame loop. */
import { SceneContrast } from './ui/SceneContrast';
export class Game {
  private readonly contrast = new SceneContrast();
  readonly fieldwork=new Fieldwork(this);
  mech = loadMech();
  settings = new Settings();
  input: Input;
  readonly worldMap: WorldMap;
  gr: GameRenderer;
  audio: AudioManager;
  private readonly music = new MusicDirector();
  ui!: UI;
  terrain = new Terrain();
  col = new ColliderWorld();
  nav = new NavGrid();
  /** distance culling of static scenery (not in the menu or editor, which look from far away) */
  culler = new Culler();
  private cullOn = false;
  private fishing?:RiverClub;
  world!: WorldBuilder;
  readonly cues=new WorldCues();
  private wildlife?: Wildlife;
  mapBase!: HTMLCanvasElement;
  effects!: Effects;
  groundTrails!: GroundTrails;
  // Resolve the tire spray's material even with visual effects disabled.
  private tireSurface = (v:Vehicle) => {
    const {x,y,z} = v.pos;
    return sampleGround(this.terrain,this.col,x,z,y,false).kind;
  };
  actionEffects!: ActionEffects;
  private speedEffects!: SpeedEffects;
  match: Match | null = null;
  pc: PlayerController | null = null;
  private skyfall?: SkyfallSession;
  private ironView?: ColossusView;
  private reachBoundary?: ReachBoundary;
  private ironHud?: IronHUD;
  private sectorChoice?: SectorChoice;
  views: EntityViews | null = null;
  /** last frame's CPU time by part, in milliseconds (profiling) */
  simMs = 0; uiMs = 0; renderMs = 0; frameMs = 0;
  vm: ViewModel | null = null;
  state: GameState = 'loading';
  camp?: Warcamp;
  visit?: SettlementVisit;
  film?: BattleFilm;
  cinema?: Cinema;
  readonly honors=new RoundCeremony(this);
  watchFilm(){
    if(this.state==='results' && this.film && !this.cinema && !this.honors.stage){
      this.groundTrails?.clear();
      this.cinema=new Cinema(this,this.film);
    }
  }
  private createCamp?: () => Warcamp;
  get returnsToCamp() { return !!this.createCamp; }
  readonly story=new StoryRun();
  readonly locker=new Locker(legendary=>this.startWeekly(legendary));
  weekly?:OperationRun;
  lootView?:LootView;
  readonly hollow=new HollowNight();
  storyField?:StoryPhase;
  choice = { team: 0, cls: 'rifleman' as ClassId, spawn: 'hq' };
  identity=loadIdentity();
  creatingCaptain=false;
  get activeCaptain(){return this.identity?.main==='captain'?this.identity.captain:undefined;}
  setIdentity(next:Identity){
    this.identity=next;
    return saveIdentity(next);
  }
  career = new Career();
  /** training facility: saved completion, the drill in progress and its bookkeeping */
  trainProg = new TrainingProgress();
  drill: DrillRun | null = null;
  parkour: ParkourCourse | null = null;
  private trainMap = 'valley';
  private pendingDrill = '';
  private drillNextT = 0;
  private dr = { x: 0, z: 0, dist: 0, yaw: 0, turn: 0, flown: false, firstOrder: '' };
  /** the custom battle being edited in the menu (persisted) */
  battle: BattleConfig = loadBattle();
  /** the configuration of the running match */
  active: BattleConfig = { ...DEFAULT_BATTLE };
  spectate = false;
  specTarget: Soldier | null = null;
  private specSnap = false;
  private custom = false;
  mapId = '';
  /** the battlefield was built with the sides at each other's headquarters (for the current layer) */
  mapSwapped = false;
  bench: Bench | null = null;
  dbg = new DebugOverlay();
  dynProps: DynProps | null = null;
  private fieldCases?:FieldCacheView;
  access!: Access;
  /** on-screen controls on phones and tablets */
  touch: TouchControls | null = null;
  editor: Editor | null = null;
  /** the battlefield being playtested from the editor, if any */
  testing: MapDef | null = null;
  private testMode = 'conquest';
  private cpuAvg = 0;
  /** render-side scene update of the last frame (animation, effects), ms */
  animMs = 0;
  /** the benchmark battle draws from its own random stream so rendering cannot change the fight */
  private simRng: (() => number) | null = null;
  benchResult: BenchResult | null = null;
  private training = false;
  private last = 0;
  private readonly battleClock=new BattleClock();
  private orbit = 0.6;
  private deathT = 0;
  private endT = 0;
  private hintT = 0;

  constructor(private canvas: HTMLCanvasElement) {
    this.input = new Input(canvas);
    this.fieldwork.install();
    this.gr = new GameRenderer(canvas, this.settings);
    this.worldMap = new WorldMap(this.input,()=>this.state!=='loading'&&!this.building,this.gr,()=>this.settings.data.reducedMotion,j=>this.travel(j),()=>this.match?this.mapId:'');
    this.audio = new AudioManager(this.settings);
    if (new URLSearchParams(location.search).has('debug')) this.input.fakeLock = true;
    this.input.touchMode = touchWanted();
    if (new URLSearchParams(location.search).has('ai')) this.dbg.toggle(true);
  }

  async boot(entry:'normal'|'legacy'|'create'|'captain'='normal') {
    // UI needs the map base, which needs terrain: show a bare loading screen first.
    const tmp = document.getElementById('ui')!;
    tmp.innerHTML = '<div id="loading" class="screen show"><h1>FRONTLINE</h1><div class="sub">ASCENDANT</div><div class="loadbar"><i id="loadBar"></i></div><div id="loadText">Initialising renderer</div></div>';
    const prog = (f: number, t: string) => { (document.getElementById('loadBar') as HTMLElement).style.width = f * 100 + '%'; document.getElementById('loadText')!.textContent = t; };
    await nextFrame();
    const qs = new URLSearchParams(location.search);
    // Reviews, benchmarks and direct map links never visit Warcamp.
    const wantsCamp = !document.getElementById('review') &&
      !['map','profile','selftest','bench','benchsuite','classic'].some(k=>qs.has(k));
    // Begin fetching beside renderer init, never delaying an offline or slow
    // connection. WebGPU and the shader capture tool skip the pack.
    const regionalHigh=regional() &&
      this.settings.data.quality==='high' && !this.settings.data.autoQuality;
    // Link the Low Valley field programs while the map is built.
    // The existing cache hands over only byte-identical shader pairs.
    const fieldPost=!wantsCamp && qs.get('map')==='valley' && this.settings.data.quality==='low'
    const programs = (wantsCamp||fieldPost) && !qs.has('nowarm') && !qs.has('noProgramCache') &&
      (qs.has('webgl') || !('gpu' in navigator)) ? loadCampPrograms(regionalHigh,fieldPost) : undefined;
    const renderer = this.gr.init().catch(err => {
      tmp.innerHTML = `<div id="loading" class="screen show"><h1>FRONTLINE</h1><div class="sub">CANNOT START</div><div id="loadText" style="max-width:520px;text-align:center;line-height:1.6;text-transform:none;letter-spacing:0.04em">This browser could not create a WebGPU or WebGL 2 renderer. Update your browser and graphics driver, or turn on hardware acceleration in the browser settings, then reload.<br><br><small>${String(err).replace(/</g, '&lt;')}</small></div></div>`;
      throw err;
    });
    // Fetch the camp in parallel with renderer setup. A return from a match stays synchronous.
    // Fixed presets and touch know their mesh budget before device detection.
    const compact=()=>this.input.touchMode || ['low','medium'].includes(this.settings.data.quality);
    const maples=wantsCamp && (this.input.touchMode || !this.settings.data.autoQuality)
      ? WorldBuilder.prepareMaples(compact()) : undefined;
    const [, camp] = await Promise.all([renderer, wantsCamp ? import('./warcamp/Warcamp').catch(err => {
      console.warn('Warcamp unavailable, opening the main menu', err);
      return undefined;
    }) : undefined, wantsCamp ? WorldBuilder.prepareOak(this.input.touchMode) : undefined]);
    if (camp) {
      this.worldMap.preload();
      this.createCamp = () => new camp.Warcamp(this);
    }
    // Explicit activity links, reviews and test harnesses keep their own entry points.
    if(entry==='captain'&&this.identity?.main==='roster')this.setIdentity({...this.identity,main:'captain'});
    const startRegister=camp && entry!=='legacy' && !this.identity && isCaptainEntry(qs);
    let signed=false;
    if(startRegister){
      const {prologue}=await import('./warcamp/Prologue');
      await prologue(this);
      const {createCaptain}=await import('./warcamp/CaptainCreator');
      signed=await createCaptain(this,false,entry==='create');
      if(!signed&&entry==='create'){location.reload();return;}
    }
    prog(0.2, 'Sculpting terrain'); await nextFrame();
    this.effects = new Effects(this.gr.scene, this.gr, [], () => this.settings.data.reducedMotion);
    this.groundTrails = new GroundTrails(this.gr.scene, () => this.settings.data.reducedMotion
      ? Math.min(.36,this.gr.particleScale) : this.gr.particleScale);
    this.actionEffects = new ActionEffects(this.effects, () => this.gr.particleScale);
    this.speedEffects = new SpeedEffects(this.canvas);
    // Re-evaluate the active device on every launch. Fixed presets survive hardware changes.
    try {
      const dev = probe(this.gr.backend, this.gr.gpuName, new URLSearchParams(location.search).has('webgl'));
      if (this.input.touchMode) dev.touchOnly = true;
      this.compat = assess(dev);
      this.settings.detectQuality(this.compat.quality);
    } catch (err) { console.warn('Compatibility check failed', err); }
    this.compactPlants=compact();
    if(this.createCamp){
      await (maples ?? WorldBuilder.prepareMaples(this.compactPlants));
    }else if(sculptedFields)await WorldBuilder.prepareFields(this.input.touchMode,this.compactPlants);
    let releasePrograms: (() => void) | undefined;
    if (programs && (this.createCamp||fieldPost) && this.gr.backend === 'WebGL 2' &&
        (this.settings.data.quality === 'low' || regionalHigh) && !document.hidden) {
      const sources = await Promise.race([programs, nextFrame()]);
      if (sources) releasePrograms = primeCampPrograms(this.gr.renderer.backend, sources);
    }
    if (this.createCamp) {
      setFactions();
      this.loadMap(CAMP_MAP.id, CAMP_MAP);
    } else this.loadMap(qs.get('map') ?? this.battle.map);
    prog(0.8, 'Drawing tactical map'); await nextFrame();
    prog(0.92, 'Compiling shaders'); await nextFrame();
    this.ui = new UI(this);
    this.access = new Access(this);
    if (this.input.touchMode) {
      this.touch = new TouchControls(this);
      this.access.apply();
    }
    this.ui.setLoading(0.95, 'Compiling shaders');
    if (this.createCamp) this.camp = this.createCamp();
    else this.setMenuCamera(0);
    // Wait until the reporting mode has finished its own save. Battles
    // settle on the results screen, after the hunter and career are final.
    if(this.returnsToCamp)window.addEventListener(STITCH_FEAT_EVENT,()=>queueMicrotask(()=>{
      if(this.testing||!(this.camp||this.training||this.storyField))return;
      const message=stitchNotice(syncStitches());
      if(!message)return;
      if(this.camp)this.camp.message(message);
      else this.ui.note(message);
    }));
    // Precompiling relies on animation-frame callbacks, and a tab opened in the background gets none: shaders
    // started that way would stay half-built until the tab is shown. In that case skip it and compile on first draw.
    const rafFires = await new Promise<boolean>((res) => { let hit = false; requestAnimationFrame(() => { hit = true; res(true); }); setTimeout(() => res(hit), 300); });
    const warm = rafFires && !qs.has('nowarm');
    if (this.camp) this.worldMap.prepareCamp();
    let drawn = false;
    if (warm) {
      try {
        if (this.camp) {
          this.ui.setLoading(.97, 'Preparing Warcamp');
          await nextFrame();
        }
        const start = performance.now();
        const progress = window.setInterval(() => {
          this.ui.setLoading(.98, 'Preparing shaders · ' + Math.floor((performance.now() - start) / 1000) + ' s');
        }, 1000);
        const prepareInput = !!this.camp;
        let finishFootfall: (() => void) | undefined;
        try {
          if (prepareInput) {
            finishFootfall = this.groundTrails.prepareFootfall();
            // The first movement key also unlocks the procedural audio bank.
            if (this.gr.backend === 'WebGL 2') this.audio.init(true);
          }
          // Warm both ends of the arrival shot behind the loading UI.
          this.prepareOpeningView();
          await this.gr.prepareView();
          const trailWarm = regional();
          if (this.camp && (this.gr.backend === 'WebGPU'||trailWarm)) await this.prepareCampApproach(trailWarm);
          this.camp?.walker.previewLanding(() => {
            this.prepareOpeningView();
            this.gr.warmView();
          });
          if (this.camp) this.prepareOpeningView();
          this.gr.warmView();
          drawn = true;
          await this.gr.settleView();
        } finally { finishFootfall?.(); clearInterval(progress); }
      } catch (err) { console.warn('Shader warm-up skipped', err); }
    }
    // A third-person start does not draw the weapon layer until first aim.
    // Keep only exact matches available for a bounded window after boot.
    if (import.meta.env.PROD && fieldPost && releasePrograms) window.setTimeout(releasePrograms, 45000);
    else releasePrograms?.();
    if (!drawn) this.gr.render();
    await nextFrame();
    this.state = 'menu';
    if (drawn && !document.hidden) {
      // Initialise the HUD, opener and adaptive plate sampler at rest. The
      // first UI raster can hold the compositor even after the 3D draw is
      // ready. Keep that work out of the simulation clock.
      this.last = performance.now();
      this.frame(this.last);
      await Promise.all([this.settleShaders(), this.contrast.settleOpening()]);
      if (this.camp && this.gr.backend === 'WebGPU') {
        // Exercise the real HUD, actor batches and submission path at zero
        // simulation time. Stop as soon as frame pacing has settled.
        if (this.camp.walker.intro && !this.touch) {
          const loader = document.getElementById('loading');
          const opacity = loader?.style.opacity;
          try {
            // A fully opaque overlay allows Chrome to skip the HUD raster.
            if (loader) loader.style.opacity = '0.998';
            this.camp.prepareLandingHud();
            for (let i = 0; i < 4; i++) await nextFrame();
          } finally {
            if (loader) loader.style.opacity = opacity ?? '';
          }
        }
        let ready = 0;
        const deadline = performance.now() + 1600;
        for (let i = 0; i < 56 && (i < 32 || ready < 5) && !document.hidden && performance.now() < deadline; i++) {
          const start = performance.now();
          this.last = start;
          this.frame(start);
          await this.settleShaders(120);
          await nextFrame();
          ready = performance.now() - start <= 1000 / 60 ? ready + 1 : 0;
        }
      }
    }
    // Warm the actual opaque HUD paint path. A nearly transparent button
    // uses a different compositor path and leaves long labels cold.
    if(drawn&&(frontierVisit()||import.meta.env.DEV&&qs.has('prepareHud'))&&camp&&!document.hidden){
      const button=document.querySelector<HTMLButtonElement>('#wc-use[hidden]');
      const loader=document.getElementById('loading');
      if(button&&loader){
        const {className,textContent,inert}=button,opacity=loader.style.opacity;
        try{
          loader.style.opacity='.998';
          button.inert=true;
          button.classList.add('wc-collect','wc-find-use');
          button.textContent='E   Inspect the stalled clockwork stag';
          button.hidden=false;
          for(let i=0;i<3;i++)await nextFrame();
        }finally{
          button.hidden=true;button.inert=inert;button.className=className;button.textContent=textContent;
          loader.style.opacity=opacity;
        }
      }
    }
    this.bindInput();
    this.ui.screen(this.camp ? 'none' : 'menu');
    this.ui.menuNotes();
    if (drawn && !document.hidden) {
      // Exercise the actual gradient, rim and text raster path in the existing
      // startup frames. Only touch the dormant prompt and restore it before input.
      const prompt=(frontierVisit()||import.meta.env.DEV&&qs.has('prepareHud'))&&camp
        ?document.querySelector<HTMLButtonElement>('#wc-use[hidden]'):null;
      const saved=prompt&&{style:prompt.style.cssText,text:prompt.textContent,classes:prompt.className,inert:prompt.inert};
      if(prompt){
        prompt.inert=true;
        prompt.style.opacity='.004';
        prompt.classList.add('wc-collect','wc-find-use');
        prompt.textContent='Crown Gate';
        prompt.hidden=false;
      }
      // Let the browser present the HUD that was occluded by the loader.
      // A timeout also covers the tab being backgrounded between callbacks.
      await new Promise<void>(resolve => {
        const timer = setTimeout(resolve, 1000);
        requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(() => {
          clearTimeout(timer);
          resolve();
        })));
      });
      if(prompt&&saved){
        prompt.hidden=true;prompt.inert=saved.inert;prompt.textContent=saved.text;
        prompt.style.cssText=saved.style;prompt.className=saved.classes;
      }
      await this.settleShaders(500);
    }
    this.last = performance.now();
    const campFrames = new CampFrameQueue();
    let clock:import('./living/VisibleFrameClock').VisibleFrameClock|undefined;
    if(import.meta.env.DEV&&camp&&regional()&&qs.has('frameGuard')){
      const {VisibleFrameClock}=await import('./living/VisibleFrameClock');
      clock=new VisibleFrameClock(()=>!document.hidden&&!!this.camp?.roaming&&this.state==='menu'&&
        !this.bench&&!this.cinema&&!this.still&&!this.building,(time,render)=>this.frame(time,render));
      this.last=performance.now();
    }
    this.gr.renderer.setAnimationLoop((t: number) => {
      const device = this.state === 'menu' && this.camp && this.gr.backend === 'WebGPU'
        ? (this.gr.renderer.backend as {device?: GPUDevice}).device : undefined;
      campFrames.run(device?.queue,t,()=>clock?clock.present():this.frame(t));
    });
    this.bootMs = Math.round(performance.now());
    if (wantsCamp && !camp) this.ui.note('Warcamp could not load. Reload to try again.');
    // Open shared fields in setup. A link alone should never overwrite saved custom settings.
    const skyfall=qs.has('skyfall');
    const field=qs.get('field') || (skyfall?'ravenspike':null);
    if(import.meta.env.DEV&&qs.has('lootLab'))void import('./dev/LootLab').then(mod=>mod.installLootLab());
    if(qs.has('locker')) this.locker.open();
    else if(this.camp&&qs.has('skins'))this.camp.visitSkins(qs.get('skins')??'',qs.get('item')??'');
    else if(this.camp&&qs.has('dyes'))this.camp.visitStitches('dyes.'+(qs.get('dyes')||''));
    else if(this.camp&&qs.has('armour'))this.camp.visitStitches(qs.get('armour')||undefined);
    else if(qs.has('frostfall')) this.ui.openModal('frostfall');
    else if(qs.has('story')) this.ui.openModal('story');
    else if(qs.has('zombies')) this.ui.openModal('zombies');
    else if(qs.has('parkour')) this.startTraining('parkour');
    else if(qs.has('training')) this.ui.openModal('training');
    else if(this.camp&&qs.has('blackwake'))this.camp.open('blackwake');
    else if(this.camp&&qs.has('bank'))this.camp.open('bank');
    else if(this.camp&&qs.has('quay'))this.camp.open('quay-first');
    else if(this.camp&&qs.has('armory'))this.camp.open('armory');
    else if(this.camp&&qs.has('arena'))this.camp.open('arena');
    else if(this.camp&&qs.has('tavern'))this.camp.open('tavern');
    else if(this.camp&&qs.has('housing'))this.camp.visitInn();
    else if(this.camp&&qs.has('gym'))this.camp.open('gym');
    else if(qs.has('foundry')) this.ui.mech.open(this);
    else if(field && MECH_MAP_IDS.includes(field)) this.ui.mechBattles.open(this,field);
    else if(qs.has('mechs')) this.ui.mechBattles.open(this);
    else if(qs.has('colossus')) this.ui.iron.open(this,qs.get('colossus')==='duel');
    else if (this.returnsToCamp && field && Object.hasOwn(MAPS, field)) {
      Object.assign(this.battle,{map:field},suggestedSettings(field,skyfall?'skyfall':fieldModes(MAPS[field])[0],this.settings.data.quality==='low'));
      this.ui.openModal('battle');
    } else if(this.returnsToCamp && qs.has('tour')) this.ui.openModal('lists');
    else if (this.returnsToCamp && qs.has('aircrew')) this.startTraining('aircrew');
    else if (this.camp && startRegister) this.camp.welcomeCaptain(signed);
    else if (this.camp && entry==='normal' && !qs.has('camp')) this.camp.open('march');
    if(qs.has('world'))this.worldMap.open();
    if (qs.has('profile')) void import('./dev/Profiler').then((m) => m.runProfile(this, Number(qs.get('size')) || 12)).then((r) => { (window as any).__profile = r; });
    else if (qs.has('selftest')) void import('./dev/SelfTest').then((m) => m.runSelfTest(this)).then((r) => { (window as any).__selftest = r; });
    else if (qs.has('benchsuite')) this.startSuite(Number(qs.get('frames')) || 900);
    else if (qs.has('bench')) this.startBench(Number(qs.get('size')) || 12, Number(qs.get('frames')) || 1800);
    window.addEventListener('beforeunload', (e) => {
      if (this.bench || this.input.fakeLock) return;
      if (this.state === 'playing' || this.state === 'paused' || this.state === 'deploy') { e.preventDefault(); e.returnValue = ''; }
    });
  }

  // ---------------------------------------------------------------- flow

  private compactPlants=false;

  /** Built-in map by id, or a saved editor map as 'custom:<name>'. */
  resolveMap(id: string): MapDef | null {
    if (id === FROSTFALL.id && this.frostOrder) return FROSTFALL;
    if (id === BIG_VALLEY.id) return BIG_VALLEY;
    if (id === EMBER_PASS.id) return EMBER_PASS;
    if (id === SHATTERPEAKS.id) return SHATTERPEAKS;
    if (id === 'editor') return this.testing ?? this.editor?.def ?? null;
    if (MAPS[id]) return MAPS[id];
    if (id.startsWith('custom:')) return loadCustomMaps()[id.slice(7)] ?? null;
    return null;
  }

  /** Tear down the current battlefield and build another from its definition. Synchronous; takes a moment. */
  /** Build a battlefield in one go (editor, self-test, first start). */
  loadMap(id: string, def: MapDef | null = null, swapped = false) {
    for (const _ of this.mapSteps(id, def, swapped)) { /* every stage, without pausing */ }
  }
  /**
   * Build a battlefield in stages, letting the page draw the loading bar between them, so a long build shows real
   * progress instead of a frozen screen. Same work and result as loadMap.
   */
  async loadMapStaged(id: string, def: MapDef | null = null, swapped = false) {
    const name = (def ?? this.resolveMap(id))?.name ?? 'battlefield';
    this.building = true;
    this.audio.stopVehicles();
    try {
      for (const [f, label] of this.mapSteps(id, def, swapped)) {
        this.ui.setLoading(f, `${name}: ${label}`);
        await new Promise<void>((r) => setTimeout(r, 0));
      }
    } finally { this.building = false; }
  }
  private building = false;
  /** The stages of building a battlefield; each yields how far along it is and what comes next. */
  private *mapSteps(id: string, def: MapDef | null, swapped: boolean): Generator<[number, string]> {
    def = def ?? this.resolveMap(id);
    if (!def) { id = 'valley'; def = MAPS.valley; }
    if (this.expedition && id === this.active.map) def = seasonalMap(def, this.expedition);
    if(id==='coast' && maritime(this.scenario) && this.active.map===id) def=pearlSound(def);
    // headquarters are dressed in their faction's colours, so a new pairing rebuilds the battlefield too
    if (def === MAP && id === this.mapId && swapped === this.mapSwapped && factionKey() === this.mapFactions && !id.startsWith('custom:') && id !== 'editor') return;
    this.mapSwapped = swapped;
    this.mapFactions = factionKey();
    const t0 = performance.now();
    this.disposeMatch();
    setActiveMap(def, swapped);
    this.effects.setCombatLights(id !== CAMP_MAP.id);
    const scene = this.gr.scene;
    this.terrain.dispose(scene);
    this.wildlife?.dispose();
    this.cues.reset();
    this.world?.dispose();
    this.col.clear();
    this.nav.clear();
    yield [0.1, 'shaping the ground'];
    this.terrain.generate();
    yield [0.3, 'building towns, cover and vegetation'];
    this.world = new WorldBuilder(scene, this.terrain, this.col, this.nav, def.terrain.seed * 7 + 1260, this.input.touchMode, this.compactPlants);
    this.world.build();
    // Houses cut uphill ground out of their interiors before the mesh is baked.
    this.terrain.buildMeshes(scene);
    const lamps=[...this.world.pendants, ...findLamps(this.world.scenery)];
    if (id !== CAMP_MAP.id) HQ.forEach((base,team)=>{
      const x=base.x-13*sideSign(team), z=base.z+.6;
      lamps.push({x,y:this.terrain.heightAt(x,z)+.63,z,fire:true});
    });
    this.gr.look.worldSpan.value=2*WORLD_HALF;
    this.gr.setLandscape(def, this.terrain,this.world.veg);
    bakeField(WORLD_HALF,this.col.all,lamps,(x,z)=>this.terrain.heightAt(x,z),this.world.glowSites);
    this.world.glowSites.length=0;
    this.wildlife=new Wildlife(scene,this.world.scenery,this.terrain,lamps,this.world.veg);
    this.dynProps?.dispose();
    this.dynProps = new DynProps(scene, this.world.dyn);
    yield [0.7, 'working out routes for vehicles'];
    this.nav.bakeVehicleGrid(this.col.all, (x, z) => this.terrain.heightAt(x, z));
    this.gr.grass = this.world.grass;
    this.gr.applyQuality();
    yield [0.85, 'drawing the map'];
    this.mapBase = buildMapBase(this.terrain, this.nav);
    this.effects.smokers = this.world.smokers;
    this.audio.ambience = def.audio.ambience;
    this.audio.setLandscape(def,this.world.scenery,def===FROSTFALL?[]:this.gr.isles.centers,this.world.veg);
    this.mapId = id;
    this.loadMs = performance.now() - t0;
    this.ui?.mapChanged();
    this.applyEnv(def.weather.time, def.weather.default);
    yield [0.95, 'deploying forces'];
  }
  loadMs = 0;
  private mapFactions = '';
  /** weather currently shown, and seconds until it may drift */
  wx: BattleConfig['weather'] = 'clear';
  private wxTime: BattleConfig['time'] = 'afternoon';
  private wxT = 200;
  private hour = 16.5;
  private skyVisibility = 1;
  private advanceSun(dt:number) {
    const m=this.match;
    if(m?.frontier?.order.mode==='night'||m?.zombies)return;
    if(!m || m.over || this.training || this.bench || m.scenario || !this.settings.data.dayCycle) return;
    this.hour=(this.hour+dt*24/(dayMinutes*60))%24;
    this.gr.setEnvironment(this.wxTime,this.wx,MAP.lighting,MAP.weather.precip,true,this.hour);
    const night=this.gr.look.night.value;
    m.vis=this.skyVisibility*(1-.45*night);
  }
  /** Let the weather drift to a neighbouring state the map allows; sky, fog, rain and AI sight follow smoothly. */
  private driftWeather(dt: number) {
    const m = this.match;
    if (!m || m.over || this.training || this.bench || m.scenario || m.zombies || m.frostfall || !this.settings.data.dynWeather) return;
    if ((this.wxT -= dt) > 0) return;
    this.wxT = 150 + Math.random() * 120;
    const next: Record<string, BattleConfig['weather'][]> = { clear: ['overcast'], overcast: ['clear', 'rain', 'clear'], rain: ['overcast'], fog: ['overcast'] };
    const opts = next[this.wx].filter((w) => MAP.weather.allowed.includes(w));
    if (!opts.length) return;
    this.shiftWeather(opts[Math.floor(Math.random() * opts.length)]);
  }
  shiftWeather(w: BattleConfig['weather']) {
    this.wx = w;
    this.gr.setEnvironment(this.wxTime, w, MAP.lighting, MAP.weather.precip, true,this.hour);
    this.audio.setRain(this.gr.raining && !this.gr.snowing && !this.gr.dusty);
    this.skyVisibility=visibility({time:'afternoon',weather:w});
    if (this.match) this.match.vis = this.skyVisibility*(1-.45*this.gr.look.night.value);
  }
  private applyEnv(time: BattleConfig['time'], weather: BattleConfig['weather']) {
    this.hour=startHour[time];
    this.skyVisibility=visibility({time:'afternoon',weather});
    this.wx = weather; this.wxTime = time; this.wxT = 150 + Math.random() * 120;
    this.gr.setEnvironment(time, weather, MAP.lighting, MAP.weather.precip);
    this.audio.setRain(this.gr.raining && !this.gr.snowing && !this.gr.dusty);
  }

  /** what this device can do; filled in once the renderer is up */
  compat: Compat = { level: 'good', quality: 'high', notes: [], summary: '' };
  /** Development helper: frame soldier `id` from any angle for screenshots (yaw 0 = behind, π = in front). */
  photo: { id: number; yaw: number; dist: number; up: number; look: number } | null = null;
  /** dev only: a fixed camera pose for repeatable measurements */
  fixedCam: { x: number; y: number; z: number; yaw: number; pitch: number; fov?:number } | null = null;
  flyCamera?: (dt:number)=>void;
  reviewRanges?: import('./render/VegLod').VegRanges;
  /** Development helper: save the current picture to public/shots/<name>.jpg through the dev server (see vite.config.ts). */
  async shot(name: string, width = 1280): Promise<string> {
    if (!import.meta.env.DEV) return 'only in development';
    (this.gr.renderer as any)._nodes?.nodeFrame?.update?.();
    this.gr.render();
    const c = document.createElement('canvas');
    c.width = width; c.height = Math.round((width * this.canvas.height) / this.canvas.width);
    c.getContext('2d')!.drawImage(this.canvas, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/jpeg', 0.84));
    if (!blob) return 'no picture';
    const res = await fetch('/__shot?name=' + encodeURIComponent(name), { method: 'POST', body: blob });
    return `${res.status} ${await res.text()} ${Math.round(blob.size / 1024)} kB`;
  }
  /** time from page navigation to the menu being ready, ms */
  bootMs = 0;
  /** full benchmark suite in progress: every built-in battlefield at 12 v 12, then at 20 v 20 */
  suite: { queue: { map: string; size: number }[]; frames: number; runs: BenchResult[]; total: number } | null = null;
  startSuite(frames = 600) {
    const queue: { map: string; size: number }[] = [];
    for (const size of SUITE_SIZES) for (const map of SUITE_MAPS) queue.push({ map, size });
    this.suite = { queue, frames, runs: [], total: queue.length };
    this.nextSuiteRun();
  }
  private nextSuiteRun() {
    const s = this.suite!, q = s.queue.shift();
    if (!q) {
      this.suite = null;
      const done: BenchSuite = { version: VERSION, backend: this.gr.backend, quality: this.settings.data.quality, resolution: `${this.canvas.width}x${this.canvas.height}`, when: new Date().toISOString(), userAgent: navigator.userAgent, bootMs: this.bootMs, runs: s.runs };
      saveSuite(done);
      this.suiteResult = done;
      this.ui.showSuite(done);
      return;
    }
    this.startBench(q.size, s.frames, q.map);
    this.ui.busyNote(`Benchmark ${s.total - s.queue.length} of ${s.total} · ${q.map} · ${q.size} v ${q.size} · keep this tab visible`);
  }
  suiteResult: BenchSuite | null = null;

  /** Seeded AI-only battle watched through the spectator camera, measured over a fixed number of fixed-step frames. */
  startBench(teamSize = 12, frames = 1800, map = this.camp ? this.battle.map : this.mapId) {
    this.simRng = mulberry32(20260);
    const sys = Math.random;
    Math.random = this.simRng;
    this.benchResult = null;
    this.input.fakeLock = true;
    const keep = this.battle;
    this.battle = { ...DEFAULT_BATTLE, map, teamSize, minutes: 30, tickets: 600 };
    this.startMatch(false, true);
    this.battle = keep; // a benchmark never changes the player's saved battle setup
    for (let i = 0; i < 20 * 45; i++) this.match!.update(0.05); // skip to contact
    Math.random = sys;
    this.setSpectate(true);
    this.bench = new Bench(frames);
    this.gr.gpuSamples.length = 0;
    this.ui.busyNote(`Benchmark running · ${teamSize} v ${teamSize} · ${frames} frames`);
  }
  private endBench() {
    const b = this.bench!, m = this.match!, i = this.gr.renderer.info;
    this.bench = null;
    this.simRng = null;
    this.benchResult = b.result({ map: this.mapId, teamSize: this.active.teamSize, quality: this.settings.data.quality, backend: this.gr.backend, resolution: `${this.canvas.width}x${this.canvas.height}`, geometries: i.memory.geometries, textures: i.memory.textures, loadMs: Math.round(this.loadMs), kills: m.soldiers.reduce((a, s) => a + s.kills, 0) }, this.gr.gpuTiming ? this.gr.gpuSamples : null);
    this.quit();
    if (this.suite) { this.suite.runs.push(this.benchResult); this.nextSuiteRun(); return; }
    this.ui.showBench(this.benchResult);
  }

  saveBattle() { try { localStorage.setItem(BATTLE_KEY, JSON.stringify(this.battle)); } catch { /* ignore */ } }

  /** The battle Quick Play would start right now: a different map each time, sized for this machine, gentle for newcomers. */
  recommended(): BattleConfig {
    const st = this.settings.stats, n = st.matches;
    const low = this.settings.data.quality === 'low';
    const maps = low ? ['blackhammer','valley','ashwick','iron','twinfang','emberfall','frost','dreadmarsh'] :
      ['ironwood','blackhammer','ashwick','valley','shattered','twinfang','frostbite','kingsfall','hollowlands','dreadmarsh','emberfall','coast','dust','iron','frost'];
    return { ...fieldBattle(maps[n % maps.length], undefined, low), difficulty: n < 3 ? 'casual' : 'normal' };
  }
  private preset: BattleConfig | null = null;
  private autoDeploy = false;

  // ------------------------------------------------------------------ training facility
  /** Start (or continue) training at a drill. Without an id: the first drill not yet completed. */
  private magicTrial?:MagicTrial;
  startMagicTrial(id:TrialId,title:string,hint:string,catalog:TrialCatalog){
    this.magicTrial=new MagicTrial(id,title,hint,this.magicTrial?.previous??this.choice,catalog);
    this.choice={team:0,cls:'rifleman',spawn:'hq'};
    this.trainMap='valley';
    this.pendingDrill='';
    this.drill=null;
    this.autoDeploy=true;
    this.startMatch(true);
  }
  switchMagicTrial(id:TrialId){
    const trial=this.magicTrial,m=this.match,pc=this.pc;
    if(!trial||!m||!pc||!trial.ids.includes(id))return;
    this.huntSession?.dispose();
    this.huntSession=undefined;
    this.deathT=0;
    this.effects.clearFilm();
    trial.select(id,m,pc);
    if(m.hunt)this.huntSession=new HuntSession(this,m,{id:m.hunt.id},true);
    trial.show(this);
    if(this.state==='deploy'){
      this.ui.screen('none');this.ui.hud(true);this.state='playing';this.lock();
    }
  }
  startTraining(id?: string) {
    if(this.magicTrial)this.quit();
    const d = id ? drillById(id) : this.trainProg.next() ?? DRILLS[0];
    if (d.offline) { this.drill = new DrillRun(d, this.trainProg); return; }
    this.trainMap = d.map ?? 'valley';
    this.pendingDrill = d.id;
    this.autoDeploy = true;
    this.startMatch(true);
  }
  /** Switch to a drill inside a running training session: re-equip, set the scene, move the player there. */
  beginDrill(d: Drill) {
    const m = this.match;
    if (this.magicTrial || !m || !this.training || d.offline) return;
    if ((d.map ?? 'valley') !== this.trainMap || (d.transport??'standard')!==(this.active.transport??'standard')) { this.startTraining(d.id); return; }
    const p = m.player;
    if (p.dragging) m.dropCasualty(p);
    if (this.parkour && d.id!=='parkour') {
      this.parkour.dispose();
      this.parkour=null;
      this.pc?.resetForDrill();
    }
    if (this.drill?.drill.id === 'riders' || d.id === 'riders' || this.drill?.drill.id === 'aircrew' || d.id === 'aircrew') {
      leaveRideDrill(m);
      if (this.pc) this.pc.cockpit = false;
    }
    this.drill = new DrillRun(d, this.trainProg);
    this.drillNextT = 0;
    if (p.vehicle) m.exitVehicle(p);
    if (p.state !== 'alive' || (d.cls && p.cls !== d.cls)) { if (d.cls) { this.choice.cls = d.cls; p.cls = d.cls; } p.respawnT = 0; m.spawn(p, 'hq'); }
    p.hp = 100;
    const mates = m.squad.filter((s) => s !== p);
    for (const s of mates) { if (s.state !== 'alive') { s.respawnT = 0; m.spawn(s, 'hq'); } s.hp = 100; }
    if (d.id === 'firstaid') {
      // the player and one squad mate are wounded; nobody else treats them, and the wounds wait for the player
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), w = mates[0];
      if (w) { const x = p.pos.x + fx * 2.2, z = p.pos.z + fz * 2.2; w.pos.set(x, m.groundAt(x, z, p.pos.y + 1), z); if (w.ai) { w.ai.order = 'hold'; w.ai.ox = x; w.ai.oz = z; w.ai.passive = true; } w.hp = 70; w.bandages = 0; m.startBleed(w, 600); }
      p.hp = 70; p.bandages = 2; m.startBleed(p, 600);
      for (const s of mates) if (s.cls === 'medic' && s.ai) s.ai.passive = true;
    }
    if (d.id === 'casualty' || d.id==='haven') {
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw), w = mates[0];
      if (w) { const x = p.pos.x + fx * 2, z = p.pos.z + fz * 2; w.pos.set(x, m.groundAt(x, z, p.pos.y + 1), z); m.opts.training = false; m.damage(w, 500, null); m.opts.training = true; if (w.state === 'down') w.downT = 600; }
      for (const s of mates) if (s.cls === 'medic' && s.ai) s.ai.passive = true;
      p.bandages = 2;
    }
    if (d.id === 'medic') {
      // one wounded, one down, both right beside the player
      const fx = -Math.sin(p.yaw), fz = -Math.cos(p.yaw);
      mates.slice(0, 2).forEach((s, i) => { const x = p.pos.x + fx * 4 + (i ? 2.5 : -2.5) * fz, z = p.pos.z + fz * 4 - (i ? 2.5 : -2.5) * fx; s.pos.set(x, m.groundAt(x, z, p.pos.y + 1), z); });
      for (const s of mates.slice(0, 2)) if (s.ai) { s.ai.order = 'hold'; s.ai.ox = s.pos.x; s.ai.oz = s.pos.z; }
      if (mates[0]) mates[0].hp = 35;
      // a real wound, not the instant removal the training ground normally uses; and no bleeding out while the player learns
      if (mates[1]) { m.opts.training = false; m.damage(mates[1], 500, null); m.opts.training = true; if (mates[1].state === 'down') mates[1].downT = 600; }
    }
    if (d.id === 'crew') { const v = m.vehicles.find((q) => q.alive && q.type === 'rover' && q.home.team === p.team); if (v) { v.hp = v.spec.hp * 0.2; const hq = HQ[p.team]; if (Math.hypot(v.pos.x - hq.x, v.pos.z - hq.z) < 115) { const ax = v.pos.x - hq.x, az = v.pos.z - hq.z, l = Math.hypot(ax, az) || 1; const x = hq.x + ax / l * 125, z = hq.z + az / l * 125; if (!m.nav.isBlocked(x, z)) { v.pos.x = x; v.pos.z = z; v.pos.y = m.terrain.heightAt(x, z); } } } }
    if (d.id === 'engineer') { const v = m.vehicles.find((q) => q.alive && q.type === 'rover' && q.home.team === p.team); if (v) v.hp = v.spec.hp * 0.45; }
    this.dr = { x: p.pos.x, z: p.pos.z, dist: 0, yaw: 0, turn: 0, flown: false, firstOrder: '' };
    this.pc?.build.close();
    if (d.id === 'outposts') stageCampDrill(m);
    this.drillTravel();
    if (!this.parkour && !this.touch) this.ui.toast(d.title, 'Drill started', 'f');
  }
  /** Put the player where the current drill takes place. */
  drillTravel() {
    const m = this.match, d = this.drill?.drill;
    if (!m || !d || !this.pc) return;
    const p = m.player;
    if (p.state !== 'alive') return;
    if (p.vehicle) m.exitVehicle(p);
    if (d.id==='parkour') {
      this.parkour??=new ParkourCourse(m,this.gr.scene);
      this.drill=new DrillRun(d,this.trainProg);
      this.parkour.restart(this.pc,this.trainProg.parkourBest);
      return;
    }
    const hq = m.spawnPoints(p.team)[0];
    let x = hq.x, z = hq.z, face: { x: number; z: number } | null = null;
    const veh = (type: string) => m.vehicles.find((q) => q.alive && q.type === type && q.home.team === p.team && !q.occupied);
    if (d.id === 'aircrew') {
      stageAircrew(m);
      this.pc.cockpit = false;
      return;
    }
    if (d.id === 'riders') {
      const truck = stageRideDrill(m);
      if (!truck) return;
      this.pc.cockpit = false;
      this.pc.yaw = truck.yaw - 1.28;
      this.pc.pitch = -.16;
      this.dr.x = truck.pos.x; this.dr.z = truck.pos.z; this.dr.dist = 0;
      return;
    }
    if (d.transport) {
      const ride=m.vehicles.find(q=>q.variant===d.transport && q.team===p.team && q.alive);
      if (!ride) return;
      for (const rider of [...ride.seats]) if (rider) m.exitVehicle(rider);
      ride.reset(); ride.pos.y=m.homeY(ride);
      if (d.transport==='amphibian') {
        z=BRIDGE.z+45; ride.pos.set(riverX(z),-0.54,z); ride.yaw=-Math.PI/2;
      } else if (d.transport==='recovery') {
        const truck=veh('truck');
        if(truck) { truck.pos.copy(ride.pos); truck.pos.x+=9; truck.hp=truck.spec.hp*0.5; }
      }
      m.enterVehicle(p,ride); this.pc.yaw=ride.yaw; this.dr.dist=0;
      this.dr.x=ride.pos.x; this.dr.z=ride.pos.z;
      return;
    }
    if(d.id==='haven') {
      const van=m.vehicles.find(v=>v.spec.heal && v.team===p.team && v.alive);
      const patient=m.squad.find(o=>o!==p);
      if (!van || !patient) return;
      if (p.dragging) m.dropCasualty(p);
      if (patient.vehicle) m.exitVehicle(patient);
      if (patient.state!=='down') { patient.state='down'; patient.hp=0; patient.downT=600; patient.reviveProg=0; }
      const dx=Math.cos(van.yaw),dz=-Math.sin(van.yaw);
      x=van.pos.x+12*dx; z=van.pos.z+12*dz;
      patient.pos.set(x-1.7*dx,m.groundAt(x-1.7*dx,z-1.7*dz,van.pos.y+2),z-1.7*dz);
      face=van.pos;
    } else if(d.id==='roof') {
      const l=m.dyn.ladders.find(q=>q.roof)!;
      x=l.x+3*Math.sin(l.yaw); z=l.z+3*Math.cos(l.yaw); face=l;
    } else if(d.id==='river') {
      z=BRIDGE.z+45; x=riverX(z); face={x:x+25,z};
    } else if(d.id==='banners') {
      const gate=m.dyn.sections.find(q=>q.kind==='gate')!;
      const c=Math.cos(gate.yaw),sn=Math.sin(gate.yaw);
      x=gate.x+4.55*c-2.3*sn; z=gate.z-4.55*sn-2.3*c;
      face={x:x+sn,z:z+c};
    } else if (d.area === 'objective') {
      let bd = 1e9, bo = m.objectives[0];
      for (const o of m.objectives) { const dd = Math.hypot(o.def.x - hq.x, o.def.z - hq.z); if (dd < bd) { bd = dd; bo = o; } }
      const l = bd || 1;
      [x, z] = this.nav.nearestFree(bo.def.x + ((hq.x - bo.def.x) / l) * (bo.def.r + 7), bo.def.z + ((hq.z - bo.def.z) / l) * (bo.def.r + 7));
      face = { x: bo.def.x, z: bo.def.z };
    } else if (d.area === 'range') {
      const tg = m.teams[1 - p.team].find((s) => s.ai?.passive && s.state === 'alive');
      if (tg) { const dx = tg.pos.x - hq.x, dz = tg.pos.z - hq.z, l = Math.hypot(dx, dz) || 1, back = Math.min(l - 4, 24); [x, z] = this.nav.nearestFree(tg.pos.x - (dx / l) * back, tg.pos.z - (dz / l) * back); face = { x: tg.pos.x, z: tg.pos.z }; }
    } else if (d.area === 'rover' || d.area === 'truck' || d.area === 'heli' || d.area === 'boat') {
      const v = veh(d.area);
      if (v) {
        if (d.area === 'boat') { m.enterVehicle(p, v); return; }
        const sx = Math.cos(v.yaw), sz = -Math.sin(v.yaw);
        [x, z] = this.nav.nearestFree(v.pos.x + sx * (v.spec.hx + 3.5), v.pos.z + sz * (v.spec.hx + 3.5));
        face = { x: v.pos.x, z: v.pos.z };
      }
    }
    p.pos.set(x, m.groundAt(x, z, this.terrain.heightAt(x, z) + 1), z);
    if (face) { this.pc.yaw = Math.atan2(-(face.x - x), -(face.z - z)); this.pc.pitch = d.id==='haven' ? -0.44 : d.id==='roof' ? 0.22 : 0; }
    this.dr.x = x; this.dr.z = z; this.dr.dist = 0;
  }
  /** Something a drill is watching for has happened. */
  drillFlag(flag: string) {
    const progress = this.trainProg;
    const before = progress.count, seen = progress.seen.size;
    // The editor records its steps even outside a training session.
    progress.note(flag);
    if (progress.seen.size !== seen) {
      this.ui.trainingReward('Tools');
      this.audio.award();
      return;
    }
    const run = this.drill;
    if (!run || run.drill.offline || !this.training) return;
    const r = run.mark(flag);
    if (!r) return;
    if (r === 'done') {
      if (progress.count > before) this.ui.trainingReward(run.drill.group);
      else this.ui.toast('Drill replayed', run.drill.title, 'f');
      this.audio.capture(true);
      // Keep the last time and splits visible until the runner retries or leaves.
      this.drillNextT = this.parkour ? 0 : 4.5;
    } else this.audio.award();
  }
  /** Step to the next or previous drill; `auto` skips those already completed. */
  drillStep(dir: number, auto = false) {
    if (this.magicTrial || !this.training || !this.match) return;
    const cur = this.drill?.drill.id ?? DRILLS[0].id;
    let nd: Drill | null = null;
    if (auto) nd = this.trainProg.next(cur, drillById(cur).group) ?? this.trainProg.next(cur);
    else { let i = DRILL_IDS.indexOf(cur); for (let k = 0; k < DRILLS.length; k++) { i = (i + dir + DRILLS.length) % DRILLS.length; if (!DRILLS[i].offline) { nd = DRILLS[i]; break; } } }
    if (!nd) {
      this.drillNextT = 0;
      this.ui.toast('Free practice', this.trainProg.count === DRILLS.length
        ? 'Every drill is done.' : 'Finish Tools in the battlefield editor.', 'f');
      return;
    }
    this.beginDrill(nd);
  }
  /** The things a drill needs that no event announces: stances, distances, altitude. */
  private updateDrill(dt: number) {
    const m = this.match, run = this.drill, pc = this.pc;
    if (!m || !run || !pc || this.state !== 'playing') return;
    if (this.drillNextT > 0) { this.drillNextT -= dt; if (this.drillNextT <= 0) this.drillStep(1, true); return; }
    const p = m.player, id = run.drill.id, f = (k: string) => this.drillFlag(k), v = p.vehicle;
    if (this.parkour) {
      const trial=this.parkour.run;
      if (trial.stopped && this.input.hit('KeyE')) { this.drillTravel(); return; }
      const gate=trial.tick(dt,p);
      if (gate) {
        f(gate);
        if (trial.state==='finished') this.trainProg.recordParkour(trial.splits);
      }
      return;
    }
    const step = Math.hypot(p.pos.x - this.dr.x, p.pos.z - this.dr.z);
    if (step < 30) this.dr.dist += step;
    this.dr.x = p.pos.x; this.dr.z = p.pos.z;
    if (id === 'aircrew') {
      if (v?.type === 'heli' && v.driver === p && run.has('leftBurst') && run.has('rightBurst')) f('returnPilot');
    } else if (id === 'riders') {
      if (v?.type === 'truck' && p.seat >= 2) {
        f('rearSeat');
        if (pc.cockpit) f('riderView');
      }
      if (!v && p.state === 'alive' && run.has('riderView')) f('rideExit');
    } else if (run.drill.transport && v && v.variant===run.drill.transport && v.driver===p) {
      if (!run.has('pilot')) f('pilot');
      if (v.afloat) this.dr.flown=true;
      if (v.variant==='train' ? v.delivered : v.variant==='recovery' ? v.tow && v.tow.hp>v.tow.spec.hp*0.75 :
          v.variant==='amphibian' ? this.dr.flown && !v.afloat : v.spec.move==='air' ? v.alt>15 : this.dr.dist>30) f('trial');
    } else if(id==='river') {
      if(p.swimming) f('float');
      else if(run.has('float') && this.terrain.heightAt(p.pos.x,p.pos.z)>0) f('ashore');
    } else if(id==='fieldpack') {
      if (pc.thirdPerson) f('view');
      if (p.gestureUntil>m.time||p.celebrationUntil>m.time) f('signal');
    } else if(id==='haven') {
      const patient=m.squad.find(o=>o!==p);
      if (p.carrying) f('lift');
      if (patient?.vehicle?.spec.heal) f('aboard');
      if (run.has('aboard') && patient?.state==='alive' && !patient.vehicle) f('treated');
    } else if(id==='roof') {
      const l=m.dyn.ladders.find(q=>q.roof)!;
      if (p.pos.y>=l.y1 && !p.climbing) f('summit');
      if (run.has('summit') && p.climbing && p.pos.y<l.y0+0.5) f('backDown');
    } else if(id==='banners') {
      const gate=m.dyn.sections.find(q=>q.kind==='gate')!;
      if (gate.raised) f('openGate');
      if (run.has('openGate') && p.pos.x>gate.x+2) f('crossGate');
    } else if (id === 'movement') {
      if (!v && p.speed > 2 && !p.sprinting) f('move');
      if (p.sprinting) f('sprint');
      if (p.crouch) f('crouch');
      if (p.prone) f('prone');
      if (Math.abs(p.lean) > 0.5) f('lean');
    } else if (id === 'weapons') { if (pc.ads > 0.8) f('ads'); }
    else if (id === 'capture') { if (m.objectives.some((o) => Math.hypot(o.def.x - p.pos.x, o.def.z - p.pos.z) < o.def.r)) f('inZone'); if (m.objectives.some((o) => o.owner === p.team)) f('capture'); }
    else if (id === 'map') { if (this.ui.mapOpen) f('map'); }
    else if (id === 'medic') {
      if (pc.using && pc.prompt.startsWith('Healing')) f('heal');
      // the casualties wait for the player: nobody else treats them
      const w = m.squad.filter((s) => s !== p)[0];
      if (w && !run.has('heal') && w.state === 'alive' && w.hp > 45) w.hp = 45;
    }
    else if (id === 'engineer') { if (pc.using && p.slot.def.kind === 'repair') f('repair'); }
    else if (id === 'casualty') { if (p.dragging && this.dr.dist > 8) f('drag'); }
    else if (id === 'firstaid') { const w = m.squad.filter((s) => s !== p)[0]; if (w && !run.has('bandageMate') && w.state === 'alive' && !w.bleed) m.startBleed(w, 600); if (!run.has('bandage') && !p.bleed) m.startBleed(p, 600); }
    else if (id === 'handling') { if (pc.freeLook && Math.abs(pc.freeYaw) > 0.4) f('freeLook'); if (p.stamina < 0.5) f('tired'); if (this.input.wheel) f('wheel'); }
    else if (id === 'recon') { if (pc.scoped && p.slot.def.kind === 'optic') f('optic'); }
    else if (id === 'marksman') { if (pc.scoped) f('scope'); }
    else if (id === 'crew') { if (v) { f('enter'); if (v.hp > v.spec.hp * 0.5) f('crewFix'); } }
    else if (id === 'driving') {
      if (v && v.driver === p && v.spec.move === 'ground') { if (!run.has('enter')) { f('enter'); this.dr.dist = 0; } if (this.dr.dist > 100) f('drive'); if (pc.cockpit) f('seat'); }
      else if (!v && run.has('drive')) f('exit');
    } else if (id === 'helicopter') {
      if (v && v.spec.move === 'air' && v.driver === p) {
        if (!run.has('enterHeli')) { f('enterHeli'); this.dr.dist = 0; }
        if (v.alt > 15) { f('climb'); this.dr.flown = true; }
        if (this.dr.dist > 150 && v.alt > 4) f('fly');
        if (this.dr.flown && run.has('fly') && v.alt < 0.6 && Math.abs(v.speed) < 2 && v.alive) f('land');
      }
    } else if (id === 'boat') {
      if (v && v.spec.move === 'water') {
        if (Math.abs(v.speed) > 2) { if (!run.has('enterBoat')) { f('enterBoat'); this.dr.dist = 0; this.dr.yaw = v.yaw; this.dr.turn = 0; } }
        if (this.dr.dist > 120) f('sail');
        let dy = v.yaw - this.dr.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        this.dr.turn += Math.abs(dy); this.dr.yaw = v.yaw;
        if (this.dr.turn > Math.PI) f('boatTurn');
      }
    }
  }
  /** Events that tick drill steps. Registered for every training match. */
  private bindDrills(m: Match) {
    const p = m.player, f = (k: string) => this.drillFlag(k);
    m.ev.on('jump', () => f('jump'));
    m.ev.on('playerFire', () => f('fire'));
    m.ev.on('shot', ({ s, mounted }) => {
      if (mounted && s === p && p.vehicle?.type === 'heli' && this.drill?.drill.id === 'aircrew')
        f(p.seat === 0 ? 'pilotLaunch' : p.seat === 2 ? 'leftBurst' : 'rightBurst');
    });
    m.ev.on('hit', (e: { attacker: Soldier; target?: Soldier }) => { if (e.attacker === p && e.target) f('hit'); });
    m.ev.on('reload', () => f('reload'));
    m.ev.on('bandaged', (e: { target: Soldier; by: Soldier }) => { if (e.by === p) f(e.target === p ? 'bandage' : 'bandageMate'); });
    m.ev.on('stabilised', (e: { by: Soldier }) => { if (e.by === p) f('stabilise'); });
    m.ev.on('drag', (e: { by: Soldier }) => { if (e.by === p) { f('dragStart'); this.dr.dist = 0; } });
    m.ev.on('resupply', () => f('medResupply'));
    m.ev.on('fireMode', () => f('fireMode'));
    m.ev.on('spotted', (mk: { kind: string } | null) => { if (mk) f(mk.kind === 'ping' ? 'ping' : 'spot'); });
    m.ev.on('hit', (e: { attacker: Soldier; target?: Soldier }) => { if (e.attacker === p && e.target && e.target.dist2(p) > 60 * 60) f('longHit'); });
    m.ev.on('switch', () => f('switch'));
    m.ev.on('inspect', e => { if (!e?.automatic) f('inspect'); });
    m.ev.on('throw', () => f('grenade'));
    m.ev.on('smoke', () => f('smoke'));
    m.ev.on('order', (o: { type: string }) => { if (this.ui.mapOpen) f('mapOrder'); if (!this.dr.firstOrder) { this.dr.firstOrder = o.type; f('order'); } else if (o.type !== this.dr.firstOrder) f('order2'); });
    m.ev.on('rallyAdd', () => f('rally'));
    m.ev.on('revive', (e: { by: Soldier | null }) => { if (e.by === p) f('revive'); });
    m.ev.on('sandbagAdd', () => f('sandbag'));
    m.ev.on('ammoAdd', () => f('ammoBox'));
    m.ev.on('resupply', () => f('resupply'));
    m.ev.on('fobAdd', site => { if (site.team === p.team) f('fob'); });
    m.ev.on('suppliesDelivered', e => { if (e.s === p) f('supply'); });
    m.ev.on('structAdd', st => { if (st.team === p.team && st.kind === 'wall') f('campWall'); });
    m.ev.on('structDone', st => { if (st.team === p.team && st.kind === 'turret') f('campWard'); });
    m.ev.on('enterVehicle', (e: { s: Soldier; v: { type: string } }) => { if (e.s === p && e.v.type === 'truck') f('enterTruck'); });
  }
  /** Recommended battle, no questions: straight past the deployment screen into the field as the current class. */
  private travel(j:Journey){
    if(this.testing||this.state==='editor'||this.creatingCaptain||this.bench){
      this.ui.toast('World map','Finish the current session before travelling.','f');return;
    }
    if(this.match&&!this.match.over&&!window.confirm('Leave the current session and travel? Unfinished objectives will be lost.')){
      if(this.state==='playing')this.pause();
      return;
    }
    if(this.match)this.quit();
    this.ui.closeModal();
    if(j.action==='story'){this.ui.openModal('story');return}
    if(j.action==='realm'){this.ui.openModal('realm');return}
    if(j.action==='quest'&&j.key){
      void import('./ui/ascendant/WorldQuests').then(q=>q.launchWorldQuest(this,j.key!));
      return;
    }
    if(j.id==='frostfall'){
      if(j.action==='custom'){this.ui.openModal('frostfall');return}
      const order=new Frostfall();
      if(!order.run&&!order.start('watch',false,frostEntries[0].name,true,this.choice.cls).ok){
        this.ui.openModal('frostfall');return;
      }
      this.startFrostfall(order);return;
    }
    const hunt=({'big-valley':'thornback','ember-pass':'frostfang',shatterpeaks:'stonemaw'} as const)[j.id as 'big-valley'|'ember-pass'|'shatterpeaks'];
    if(hunt){this.startHunt(hunt,undefined,true);return}
    if(!MAPS[j.id]||!fieldModes(MAPS[j.id]).includes(j.mode))return;
    const setup=fieldBattle(j.id,j.mode,this.settings.data.quality==='low'||!!this.touch);
    if(j.action==='custom'){
      if(MECH_MAP_IDS.includes(j.id)){this.ui.mechBattles.open(this,j.id);return}
      this.battle=setup;this.ui.openModal('battle');return;
    }
    if(j.action==='solo'&&atlasExpeditions[j.id])setup.teamSize=1;
    this.autoDeploy=true;
    this.startMatch(false,false,setup);
  }
  quickPlay(battle = this.recommended()) { this.autoDeploy = true; this.startMatch(false, false, battle); }
  startWeekly(legendary=false){
    const p=readProfile(),low=!!this.touch||this.settings.data.quality==='low';
    const op=legendary?legendaryMission(p,low):weeklyOperation(p,low);
    if(!op.battle){this.ui.note('Operation complete · New route on Monday');return;}
    if(this.state==='results')this.quit();
    if(this.state!=='menu')return;
    this.choice.team=0;
    this.startMatch(false,false,op.battle,null,null,null,undefined,undefined,undefined,
      'run' in op?op.run:{week:op.week,stage:op.stage});
  }
  startMarch(cls: ClassId) {
    this.choice = { team: 0, cls, spawn: 'hq' };
    this.autoDeploy = true;
    this.startMatch(false, false, flagshipBattle(this.settings.data.quality === 'low' || !!this.touch));
  }

  /** the scenario being played (also kept for restarts), and the operation mission it belongs to */
  scenario: Scenario | null = null;
  operation: { op: string; mission: number } | null = null;
  rotation:Rotation|null=null;
  playRotation(rotation:Rotation){
    const battle=rotate(this.battle,rotation,this.settings.data.quality==='low');
    if(!saveRound(rotation))this.ui.note('Playing without a saved rotation');
    this.choice.team=0;
    this.startMatch(false,false,battle,null,null,rotation);
  }
  expedition:Expedition|null=null;
  private dialogue?:FieldDialogue;
  openWorkshop(tab='craft'){
    if(this.state==='menu')this.ui.workshop.open(this,tab);
  }
  private huntSession?:HuntSession;
  private huntOrder?:HuntOrder;
  private beforeHunt?:Game['choice'];
  private frontierSession?:FrontierSession;
  private frontierOrder?:FrontierOrder;
  private zombieSession?:ZombieSession;
  frost?:FrostfallSession;
  private frostOrder?:Frostfall;
  startFrostfall(order:Frostfall) {
    if(this.state!=='menu'||!order.run)return;
    this.ui.closeModal();
    this.beforeHunt={...this.choice};
    this.choice={team:0,cls:order.run.cls??this.choice.cls,spawn:'hq'};
    this.frostOrder=order;
    this.autoDeploy=true;
    this.startMatch(false,false,frostBattle());
  }
  private night?:NightDifficulty;
  private borrowCrown=true;
  startZombies(difficulty:NightDifficulty,borrow=true) {
    if (this.state!=='menu' && this.state!=='results' && !(this.state==='paused' && this.match?.zombies)) return;
    this.borrowCrown=borrow;
    this.ui.setPause(false);
    this.beforeHunt??={...this.choice};
    this.choice={team:0,cls:this.choice.cls,spawn:'hq'};
    this.autoDeploy=true;
    this.startMatch(false,false,nightBattle(),null,null,null,undefined,undefined,difficulty);
  }
  startFrontier(order:FrontierOrder,cls=this.choice.cls){
    if(this.state!=='menu'&&this.state!=='results')return;
    this.ui.closeModal();
    this.beforeHunt??={...this.choice};
    this.choice={team:order.team,cls,spawn:'hq'};
    this.autoDeploy=true;
    this.startMatch(false,false,frontierBattle(order),null,null,null,undefined,{...order});
  }
  openHunts(tab:HuntTab='contracts',commission?:Commission,id?:BeastId) {
    if(this.state!=='menu')return;
    this.ui.hunts.open(this,tab,commission,id);
  }
  startHunt(id:BeastId,commission?:Commission,freeVisit=false) {
    if(this.state!=='menu'&&this.state!=='results'||((!freeVisit||commission)&&!available(loadHunter(),id)))return;
    this.ui.closeModal();
    this.beforeHunt??={...this.choice};
    this.choice={team:0,cls:this.choice.cls,spawn:'hq'};
    this.autoDeploy=true;
    this.startMatch(false,false,huntingGround(id),null,null,null,{id,commission});
  }
  realmSaved=false;
  startStoryBattle(){
    if(this.state!=='menu'||this.storyField)return;
    const phase=this.story.beginBattle();
    if(!phase)return;
    this.storyField=phase;
    this.ui.closeModal();
    this.beforeHunt={...this.choice};
    this.choice={team:0,cls:this.choice.cls,spawn:'hq'};
    this.operation=null;
    this.autoDeploy=!!(phase.hunt||phase.frontier);
    this.startMatch(false,false,phase.battle,phase.scenario??null,null,null,phase.hunt,phase.frontier);
  }
  startMatch(training: boolean, custom = false, preset: BattleConfig | null = null, scenario: Scenario | null = null, expedition:Expedition|null=null,rotation:Rotation|null=null,hunt?:HuntOrder,frontier?:FrontierOrder,night?:NightDifficulty,weekly?:OperationRun) {
    const selected=custom?this.battle:preset;
    if(!training && !scenario && !night && selected?.map==='hollow' && selected.mode==='survival'){
      this.beforeHunt??={...this.choice};
      this.choice={team:0,cls:this.choice.cls,spawn:'hq'};
      this.autoDeploy=true;
      night='normal';
      preset={...nightBattle(),map:'hollow'};
      custom=false;
    }
    if(this.magicTrial&&!training){
      this.magicTrial.dispose();
      this.choice=this.magicTrial.previous;
      this.magicTrial=undefined;
    }
    this.leaveCamp();
    this.weekly=weekly;
    this.night=night;
    this.frontierOrder=frontier;
    this.huntOrder=hunt;
    this.rotation=rotation;
    this.expedition=expedition;
    this.realmSaved=false;
    this.scenario = training ? null : scenario;
    if (!scenario) this.operation = null;
    else this.choice.team = scenario.playerTeam;
    this.training = training;
    this.custom = custom && !training;
    this.preset = training || custom ? null : preset;
    this.active = this.preset ? { ...this.preset } : this.custom ? { ...this.battle } : { ...DEFAULT_BATTLE };
    this.spectate = false; this.specTarget = null;
    this.choice.spawn = 'hq';
    if(this.magicTrial)Object.assign(this.active,{mode:'tdm',map:'valley',teamSize:4,vehicles:false,events:false,switching:'off',roleLimits:false});
    if (training && this.pendingDrill) this.active.transport=drillById(this.pendingDrill).transport??'standard';
    const want = training ? this.trainMap : hunt?.id==='thornback' ? BIG_VALLEY.id :
      hunt?.id==='frostfang' ? EMBER_PASS.id : hunt?.id==='stonemaw' ? SHATTERPEAKS.id : this.active.map;
    if (!training) this.drill = null;
    const pair = setFactions(this.active.factions);
    this.active.factions = [pair[0], pair[1]];
    // the layer is settled before the battlefield is built: it can swap the sides, and it sets the light and weather
    let swap = false;
    if (!training) {
      const def = this.resolveMap(want);
      if (def) {
        const l = pickLayer(def, this.active.layer, this.active.mode);
        this.active.layer = l.id; swap = !!l.swap;
        // Custom Battle applies a named layer when the player picks it.
        // Keep any weather or time changes made after that selection.
        if ((!custom || this.battle.layer==='random') && !expedition && !hunt && !frontier && !night && !this.storyField && !weekly) {
          if (l.time) this.active.time = l.time;
          if (l.weather && def.weather.allowed.includes(l.weather)) this.active.weather = l.weather;
        }
      }
    }
    const go = async (staged: boolean) => {
      if (staged) await this.loadMapStaged(want, null, swap); else this.loadMap(want, null, swap);
      const params=new URLSearchParams(location.search)
      const warmEngineer=this.choice.cls==='engineer' && !(import.meta.env.DEV && params.has('r07native'))
      const probe=import.meta.env.DEV&&params.has('r07test')?params.get('headWarm'):null
      const parallel = (probe==='full'||(!probe&&(staged||warmEngineer))) && !params.has('nowarm');
      this.createMatch(parallel||probe==='asset');
      if (parallel) {
        // The staged transition already owns the loading screen. Keep the
        // live frame loop out of the temporary, fully visible warm-up scene.
        this.building=true;
        try {
          this.ui.setLoading(.97,'Preparing battle shaders');
          if(warmEngineer)await this.views?.prepareRivet();
          await this.gr.prewarm(true);
          await this.settleShaders();
        } finally { this.building=false; }
      }
      if(!training&&!this.testing&&!this.bench&&(MAPS[want]||hunt||this.frostOrder))visitField(want,this.active.mode);
      this.state = 'deploy';
      this.ui.screen('deploy');
      this.ui.hud(false);
      if (this.autoDeploy || this.match?.mechs?.arena) {
        this.autoDeploy=false;
        this.deploy();
        if(this.magicTrial&&this.match&&this.pc){
          this.switchMagicTrial(this.magicTrial.id);
        }
        if(this.training && this.pendingDrill){const d=this.pendingDrill;this.pendingDrill='';this.beginDrill(drillById(d));}
        if(this.match?.mechs?.arena)this.ui.toast(MODES[this.active.mode].name,this.active.mode==='mechclash'?'Destroy '+MECH_WRECKS+' rival mechs':'Hold two relays to drain enemy power','f');
        else if(this.frost)this.frost.arrive();
        else if(frontier)this.ui.toast('Wild Frontiers','Collect gold diamonds · Return to a green pad','f');
        else if(!this.active.flagship&&!hunt&&!night&&!this.training&&!this.input.windowed&&(this.state as string)==='playing'){
          if(this.active.mode==='conquest')this.ui.toast('Conquest','Capture flags by standing inside the circle.','f');
          else this.ui.toast('Quick Play',this.touch?'Follow the objective markers.':'Follow the objective markers. Esc pauses.','f');
        }
      }
    };
    // switching battlefield takes a moment: show the loading screen for one frame first
    if ((expedition || want !== this.mapId || swap !== this.mapSwapped || factionKey() !== this.mapFactions) && !this.input.fakeLock) { this.state = 'loading'; this.ui.busy('Preparing ' + (this.resolveMap(want)?.name ?? 'battlefield')); setTimeout(() => void go(true), 40); }
    else void go(false);
  }

  private disposeMatch() {
    this.honors.dispose();
    this.frost?.dispose();
    this.frost=undefined;
    this.lootView?.dispose();
    this.lootView=undefined;
    this.parkour?.dispose();
    this.parkour=null;
    this.zombieSession?.dispose();
    this.zombieSession=undefined;
    this.ironView?.dispose();
    this.ironView=undefined;
    this.reachBoundary?.dispose();
    this.reachBoundary=undefined;
    this.ironHud?.dispose();
    this.sectorChoice?.dispose();
    this.sectorChoice = undefined;
    this.ironHud=undefined;
    this.skyfall?.dispose();
    this.skyfall=undefined;
    this.frontierSession?.dispose();
    this.frontierSession=undefined;
    this.huntSession?.dispose();
    this.huntSession=undefined;
    this.cinema?.close();
    this.film=undefined;
    this.dialogue=undefined;
    if (this.match) {
      this.ui.unbindMatch();
      this.match.disposeBattleObjects();
    }
    this.views?.dispose();
    this.fieldCases?.dispose();
    this.fieldCases=undefined;
    this.vm?.dispose();
    this.gr.removeViewmodel();
    this.fishing?.stop();this.fishing=undefined;
    this.match = null; this.pc = null; this.views = null; this.vm = null;
    this.groundTrails?.clear();
    this.actionEffects?.clear();
    this.effects?.clearFilm();
    this.speedEffects?.update(0);
  }

  private createMatch(deferWarmup=false) {
    this.disposeMatch();
    const run=this.frostOrder?.run;
    const departure=run?frostHour(run,this.settings.data.dayCycle):undefined;
    const m = new Match(this.terrain, this.col, this.nav, { playerTeam: this.choice.team, playerClass: this.choice.cls, training: this.training&&!this.magicTrial, battle: this.active, scenario: this.scenario, hunt:this.huntOrder?.id,
      frostfall:run?{entry:run.checkpoint??frostEntries.find(e=>e.name===run.entry)??frostEntries[0],squad:run.squad,resume:run.checkpoint?.resume,
        night:afterDark(departure!),rescue:rescueFor(run.mission),recruited:run.stage===1,
        run:this.frostOrder!.state.runs,city:this.frostOrder!.state.city?.politics,dynamicWeather:this.settings.data.dynWeather}:undefined,
      mech:this.testing || this.simRng || this.expedition ? undefined : this.mech,
      frontier:this.frontierOrder,zombies:this.night,bonus:this.frontierOrder&&!this.storyField?frontierBonus():undefined }, this.world.vehicleSpawns, this.world.dyn);
    if(this.activeCaptain){
      m.player.captain=this.activeCaptain;
      m.player.name=this.activeCaptain.name;
    }
    if(this.expedition){
      const e=this.expedition;
      applyReinforcements(m,e);
      restoreRegion(m,e);
      if(this.settings.data.companions) companions(m,'realm-'+e.realm.id,e.realm.turn);
    }
    if (this.operation && this.settings.data.companions) {
      m.battle.morale=true;
      companions(m,this.operation.op,this.operation.mission);
    }
    if (this.settings.data.companions && !this.testing && !this.training && !this.simRng && !m.frostfall) assignCompany(m);
    this.applyEnv(this.training ? 'afternoon' : this.active.time, this.training ? 'clear' : this.active.weather);
    if(departure!==undefined){
      this.hour=departure;
      this.wxTime=this.active.time=afterDark(departure)?'night':'morning';
      this.gr.setEnvironment(this.wxTime,this.wx,MAP.lighting,MAP.weather.precip,false,this.hour);
      m.vis=this.skyVisibility*(1-.45*this.gr.look.night.value);
    }
    this.match = m;
    this.battleClock.reset();
    if(!this.testing&&!this.training&&!this.simRng&&!this.bench&&!this.storyField){
      const profile=readProfile();
      equipLoot(m,profile,!!(m.mechs?.arena||m.drop||m.colossus?.symmetric));
      m.fleet=new Fleet(profile,!!m.loot?.competitive);
      // The city has its own chain of custody, including the loss of unbanked items.
      if(!m.frostfall){
        this.lootView=new LootView(this,m,profile,!!(this.operation||this.expedition||this.scenario||this.weekly));
        this.lootView.field.operation=this.weekly;
      }
    }
    if(this.magicTrial)equipLoot(m,this.magicTrial.loaner(readProfile()),false);
    this.pc = new PlayerController(m, this.input, this.settings, this.gr.camera);
    // Resolve one snapshot per character, shared by the body and first-person hands.
    const hunter=loadHunter(),career=this.career.data;
    if (!this.magicTrial && !this.storyField && (m.hunt || m.frontier || m.frostfall)) equipSignatures(m,hunter);
    const outfits=new Map(CLASS_IDS.map(cls=>[cls,hunterLook(career.look,hunter,career.regalia.equipped,cls)]));
    this.views = new EntityViews(this.gr.scene, m, this.world.flags, outfits, this.hollow.skin, equippedFinds());
    this.views.sounds=this.audio.cues;
    if(m.drop)this.skyfall=new SkyfallSession(this,m.drop);
    if(m.colossus){
      this.ironView=new ColossusView(this,m);
      if(m.colossus.assault)this.reachBoundary=new ReachBoundary(this.gr.scene,m);
      this.ironHud=new IronHUD(this,m);
      if (m.rewards && !this.bench) this.sectorChoice = new SectorChoice(this, m, m.rewards);
    }
    if(m.hunt&&(this.huntOrder||this.magicTrial))this.huntSession=new HuntSession(this,m,this.huntOrder??{id:m.hunt.id},!!this.magicTrial);
    if(m.frontier)this.frontierSession=new FrontierSession(this,m);
    if(m.frostfall&&this.frostOrder)this.frost=new FrostfallSession(this,m,this.frostOrder);
    if(m.zombies){
      this.hollow.bind(m,this.borrowCrown);
      this.zombieSession=new ZombieSession(this,m);
    }
    this.dynProps?.sync();
    if(m.caches.length)this.fieldCases=new FieldCacheView(this.gr.scene,m.caches);
    if (!new URLSearchParams(location.search).has('nowarm')) {
      if (this.gr.backend === 'WebGL 2') this.views.prepareCloseActor();
      if(!deferWarmup)void this.gr.prewarm();
    }
    m.ev.on('chart',()=>{ if (!this.ui.mapOpen) this.toggleMap(); });
    m.ev.on('lantern',()=>this.dynProps?.syncLamps());
    m.ev.on('crownLost',(b:{x:number;y:number;z:number})=>{
      this.effects.debris(b.x,b.y+1.5,b.z,0xeab756,this.input.touchMode?4:10);
      this.audio.smash(b.x,b.y,b.z,false);
    });
    const opening=(b:Section)=>{
      this.effects.fortressOpening(b);
      this.audio.fortressOpening(b);
    };
    m.ev.on('gateRaised', (b: Section) => {
      this.dynProps?.section(b);
      this.audio.gate(b.x,b.y,b.z);
      if (b.curtain && b.raised) opening(b);
    });
    const propImpact=(kind:ImpactKind, {x,y,z}:{x:number;y:number;z:number}, {vx,vz}:Impact, broken:boolean)=>{
      if (Math.hypot(x-this.gr.camera.position.x,z-this.gr.camera.position.z)>90) return;
      this.effects.propImpact(kind,x,y,z,vx,vz,broken);
      this.audio.propImpact(kind,x,y,z,Math.hypot(vx,vz),broken);
    };
    m.ev.on('propMove', (b:Breakable) => this.dynProps?.moveProp(b));
    m.ev.on('propBump', (b:Breakable) => propImpact(b.kind,b,b.motion!,false));
    let breachNoteUntil=0;
    m.ev.on('ignite',({x,y,z}:{x:number;y:number;z:number})=>{
      this.audio.play('wood','sfx',.46,.65,x,y,z,7,50);
      this.audio.play('wood','sfx',.21,1.36,x,y,z,7,42,.42);
    });
    m.ev.on('shell',(b:Shell)=>{
      this.dynProps?.shell(b);
      if(Math.hypot(b.x-this.gr.camera.position.x,b.z-this.gr.camera.position.z)>135)return;
      this.audio.smash(b.x,b.y+1,b.z,false);
      if(b.stage===3){
        this.audio.play('thud','sfx',1.2,.42,b.x,b.y,b.z,24,150,.2);
        this.audio.play('wood','sfx',.78,.62,b.x,b.y,b.z,16,120,.38);
        breachNoteUntil=m.time+1.4;
      }
    });
    m.ev.on('section', (b: Section) => {
      this.dynProps?.section(b);
      if (b.impact && (b.kind==='crate'||b.kind==='pine')) {
        propImpact(b.kind,b,b.impact,true);
        return;
      }
      const dist=Math.hypot(b.x-this.gr.camera.position.x,b.z-this.gr.camera.position.z);
      if (b.curtain && b.stage===3) {
        opening(b);
        // A single blast can hit several panels. Keep the opening visible over lesser damage.
        if (b.kind==='gate' || (dist<90 && m.time>=breachNoteUntil)) {
          this.ui.note(b.kind==='gate' ? 'Gate broken · bridge down' : 'Wall breached · passage open');
          breachNoteUntil=m.time+1.5;
        }
        return;
      }
      if (dist<80) {
        this.effects.debris(b.x,b.y+b.h/2,b.z,b.color,this.input.touchMode ? 3 : 7);
        this.audio.smash(b.x,b.y,b.z,false);
      }
      if (dist<10 && m.time>=breachNoteUntil) this.ui.note(['','Structure damaged','Partial collapse','Section cleared'][b.stage]);
    });
    m.ev.on('propBreak', (b: Breakable) => {
      this.dynProps?.breakProp(b);
      if (b.impact || b.kind==='hay') propImpact(b.kind,b,b.impact??{vx:0,vz:0},true);
      else {
        this.effects.debris(b.x,b.y+.6,b.z,b.kind==='fence'?0x8a6b45:b.color,7);
        this.audio.smash(b.x,b.y,b.z,b.kind==='barrel');
      }
    });
    m.ev.on('paneBreak', (p: Pane) => { this.dynProps?.breakPane(p); this.effects.debris(p.x, p.y + p.h / 2, p.z, 0xcfe8f2, 9, 0.07); this.audio.glass(p.x, p.y, p.z); });
    m.ev.on('door', (e: { d: Door }) => this.audio.door(e.d.x, e.d.y + 1, e.d.z));
    this.access.bind(m);
    m.ev.on('battleEvent', (e: { event: { title: string; desc: string; reward: number }; state: string }) => {
      if (e.state === 'start') this.ui.toast('Optional objective', e.event.title, 'n');
      else if (e.state === 'done') this.ui.toast('Objective complete', `${e.event.title} · +${e.event.reward}`, 'f');
      else this.ui.toast('Objective missed', e.event.title, 'e');
    });
    this.dialogue=this.settings.data.companions?new FieldDialogue(m):undefined;
    this.vm = new ViewModel(this.gr.camera, this.choice.team, this.views.lookFor(m.player.cls), this.settings,quartermaster().cosmetic);
    this.gr.viewmodel = this.vm;
    this.vm.bind(m);
    this.effects.bind(m);
    this.effects.playerMuzzle = (o) => m.player.showBody
      ? this.views?.actor(m.player)?.rig?.muzzleWorld(o) ?? false
      : this.vm?.muzzleWorld(o) ?? false;
    this.ui.bindMatch(m);
    if(!m.colossus&&!m.hunt&&!m.frontier&&!m.zombies&&!m.frostfall&&!this.training&&!this.testing&&!this.simRng)this.film=new BattleFilm(m,this.hour);
    this.bindAudio(m);
    m.reducedFinishers=this.settings.data.reducedMotion;
    this.deathT = 0; this.endT = 0;
    m.ev.on('dead', (e: { target: Soldier }) => { if (e.target.isPlayer) {
      this.deathT = m.mechs?.arena ? 4 : 1.6;
      if(m.mechs?.arena)this.ui.toast('Mech lost','Fresh frame in 4 seconds','e');
    } });
    m.ev.on('matchEnd', () => {
      if(this.storyField&&m===this.match){
        const chapterId=this.story.id,index=this.story.progress.battles;
        this.story.settle(m);
        if(!this.story.replay&&(this.story.data.progress[chapterId]?.battles??0)>index){
          const map=this.mapId,faction=TEAMS[m.player.team].faction;
          void withLockerLock(()=>grantReward({id:'story-'+chapterId+'-'+index,source:'campaign',map,risk:1,
            complete:true,won:m.winner===m.player.team,faction}));
        }
      }
      const won=m.winner===m.player.team;
      if(!this.training&&!this.testing&&!this.bench&&(MAPS[this.mapId]||m.hunt||m.frostfall))finishField(this.mapId,m.battle.mode,won,m.time);
      this.endT=m.hunt||m.frontier||m.zombies||m.frostfall?1.5:3;
      if(m.colossus?.assault?.revealing && this.state==='deploy'){
        this.setSpectate(false);
        this.state='playing';
        this.ui.screen('none');
        this.ui.hud(true);
      }
      if(m.frostfall)this.ui.toast(won?'Extracted':'Expedition lost',m.endReason,won?'f':'e');
      else if(m.zombies)this.ui.toast(won?'Dawn breaks':'Hollow Night',m.endReason,won?'f':'e');
      else if(m.hunt)this.ui.toast('Beast Hunt', won?'Harvest secured':'Time expired',won?'f':'e');
      else if(m.frontier)this.ui.toast(m.endReason,'Extracted value · '+m.frontier.scores[m.player.team],m.frontier.extracted?'f':'e');
      else if(m.colossus?.assault)this.ui.toast(won?'Valley saved':'Assault failed',m.endReason,won?'f':'e');
      else this.ui.toast('Match over', won?'Victory':m.winner<0?'Draw':'Defeat',won?'f':'e');
      this.audio.matchEnd(won);
    });
  }

  get teamLocked() {
    return !!(this.frostOrder || this.weekly || this.storyField || this.huntOrder || this.frontierOrder || this.night || this.expedition || this.operation || this.match?.player.spawnCount ||
      this.match?.scenario?.journey || this.scenario && loyalty.includes(this.scenario));
  }
  setTeam(t: number) {
    if (this.teamLocked || !this.match || t === this.choice.team) return;
    this.choice.team = t;
    this.choice.spawn = 'hq';
    this.createMatch();
  }

  deploy() {
    const m = this.match;
    if (!m || this.state !== 'deploy' || m.player.respawnT > 0 || m.over) return;
    const p = m.player;
    this.setSpectate(false);
    // a specialist role that the squad already has goes to whoever holds it; the player deploys as a rifleman instead
    const holder = m.roleTaken(p, this.choice.cls);
    if (holder) { this.ui.note(`${CLASSES[this.choice.cls].name} is taken by ${holder.name}: deploying as Rifleman`); this.choice.cls = 'rifleman'; }
    p.cls = this.choice.cls;
    p.kit = this.training || this.testing ? 'standard' : savedKit(p.cls).id;
    if(!(this.testing ? m.spawn(p,this.choice.spawn) : m.deployPlayer(this.choice.spawn))){
      this.ui.note('Deployment area blocked. Choose another spawn or try again.');
      return;
    }
    this.state = 'playing';
    this.ui.screen('none');
    this.ui.hud(true);
    if (m.drop?.launch()) this.skyfall?.board();
    this.audio.deploy();
    if(this.storyField&&p.spawnCount===1)this.ui.toast(chapter(this.ui.story.selected).title,this.storyField.objective,'f');
    // A shared drill link opens without a gesture. Wait for a click before capturing the mouse.
    if ((this.pendingDrill === 'aircrew'||this.pendingDrill==='parkour') && !this.input.touchMode && !navigator.userActivation?.hasBeenActive) this.hintT = .1;
    else this.lock();
  }

  private lock() {
    this.input.lock();
    this.hintT = 0.5;
  }

  pause(showMenu = true) {
    if (this.state !== 'playing') return;
    this.frost?.save();
    this.state = 'paused';
    this.ironHud?.update(0);
    if (this.ui.mapOpen) this.ui.setMap(false);
    this.ui.setRadial(false);
    this.ui.setScoreboard(false);
    this.ui.clickHint(false);
    if (showMenu) this.ui.setPause(true);
    this.touch?.update();
    this.input.unlock();
  }
  private still:PhotoMode|null=null;
  private framedPhoto=false;
  openPhoto(){
    if(!this.still&&this.state==='paused'&&this.match){
      this.framedPhoto=false;
      this.still=new PhotoMode(this,this.wxTime,t=>this.gr.setEnvironment(t,this.wx,MAP.lighting,MAP.weather.precip));
      if(this.drill?.drill.id==='photo')this.drillFlag('openPhoto');
    }
  }
  framePhoto(){
    if(this.drill?.drill.id==='photo'&&!this.framedPhoto){
      this.framedPhoto=true;this.drillFlag('framePhoto');
    }
  }
  closePhoto(){
    if(!this.still)return;
    this.still.close(); this.still=null;
    this.gr.setEnvironment(this.wxTime,this.wx,MAP.lighting,MAP.weather.precip,false,this.hour);
  }
  resume() {
    this.closePhoto();
    if (this.state !== 'paused') return;
    if(this.drill?.drill.id==='photo'&&this.framedPhoto)this.drillFlag('returnPhoto');
    this.ui.setPause(false);
    this.state = 'playing';
    this.lock();
  }
  setSpectate(on: boolean) {
    if (this.state !== 'deploy' || !this.match) on = false;
    if (on === this.spectate) return;
    this.spectate = on;
    this.specSnap = true;
    if (on && !this.specTarget) this.spectateNext(1);
    this.ui.screen(on || this.state !== 'deploy' ? 'none' : 'deploy');
    this.ui.setSpectate(on);
  }
  spectateNext(dir: number) {
    const m = this.match;
    if (!m) return;
    let list = m.teams[m.player.team].filter((s) => !s.isPlayer && s.state === 'alive');
    if (!list.length) list = m.soldiers.filter((s) => !s.isPlayer && s.state === 'alive');
    if (!list.length) { this.specTarget = null; return; }
    const i = this.specTarget ? list.indexOf(this.specTarget) : -1;
    this.specTarget = list[(i + dir + list.length) % list.length];
    this.specSnap = true;
  }
  private updateSpectate(dt: number) {
    const m = this.match!;
    if (!this.specTarget || this.specTarget.state === 'dead') this.spectateNext(1);
    const t = this.specTarget;
    if (!t) { this.setMenuCamera(dt); return; }
    const cam = this.gr.camera, veh = t.vehicle;
    const yaw = veh ? veh.yaw : t.yaw, dist = veh ? 10 : 4.4, up = veh ? 3.6 : 2.3;
    const tx = t.pos.x + Math.sin(yaw) * dist, tz = t.pos.z + Math.cos(yaw) * dist;
    const ty = Math.max(t.pos.y + up, this.terrain.heightAt(tx, tz) + 0.8);
    const k = this.specSnap ? 1e6 : 5;
    this.specSnap = false;
    cam.position.set(damp(cam.position.x, tx, k, dt), damp(cam.position.y, ty, k, dt), damp(cam.position.z, tz, k, dt));
    cam.rotation.order = 'YXZ';
    cam.lookAt(t.pos.x, t.pos.y + 1.5, t.pos.z);
    if (cam.fov !== 65) { cam.fov = 65; cam.updateProjectionMatrix(); }
    void m;
  }

  // ---------------------------------------------------------------- battlefield editor

  /** The editor is loaded the first time it is opened: most sessions never need its code. */
  async openEditor() {
    if (!this.editor) {
      this.ui.note('Loading the editor…');
      try { const { Editor } = await import('./editor/Editor'); this.editor ??= new Editor(this); }
      catch { this.ui.note('The editor could not be loaded. Check the connection and try again.'); return; }
    }
    this.drillFlag('editorOpen');
    this.leaveCamp();
    this.disposeMatch();
    this.testing = null;
    this.input.unlock();
    this.ui.hud(false); this.ui.clickHint(false); this.ui.setPause(false);
    this.ui.screen('none');
    this.state = 'editor';
    this.editor.show();
  }
  closeEditor() {
    this.testing = null;
    this.applyEnv(MAP.weather.time, MAP.weather.default);
    this.returnHome();
  }
  leaveCamp() {
    this.visit?.dispose();
    this.visit = undefined;
    this.camp?.dispose();
    this.worldMap.leaveCamp();
    this.camp = undefined;
  }
  returnHome() {
    this.state = 'menu';
    if (!this.createCamp || this.suite?.queue.length) {
      this.ui.screen('menu');
      return;
    }
    this.training = false;
    setFactions();
    this.loadMap(CAMP_MAP.id, CAMP_MAP);
    this.camp ??= this.createCamp();
    this.ui.screen('none');
  }
  /** Play a battlefield straight from the editor. Quitting the match returns to the editor. Nothing is recorded to the career. */
  playtest(def: MapDef, mode: string, layer = '') {
    this.drillFlag('editorTest');
    this.testing = def;
    this.testMode = mode;
    const keep = this.battle;
    this.battle = { ...DEFAULT_BATTLE, map: 'editor', mode: mode as BattleConfig['mode'], teamSize: 8, time: def.weather.time, weather: def.weather.default, layer };
    this.startMatch(false, true);
    this.battle = keep;
  }

  quit() {
    const trial=this.magicTrial;
    if(trial){trial.dispose();this.choice=trial.previous;this.magicTrial=undefined;}
    this.frost?.save();
    this.frostOrder=undefined;
    this.weekly=undefined;
    const wasStory=!!this.storyField;
    if(wasStory)this.story.cancel();
    this.closePhoto();
    if(this.beforeHunt)this.choice=this.beforeHunt;
    this.beforeHunt=this.huntOrder=undefined;
    this.frontierOrder=undefined;
    this.night=undefined;
    this.rotation=null;
    this.expedition=null;
    this.scenario=null;
    this.operation=null;
    if (this.testing && this.editor) {
      this.spectate = false; this.specTarget = null;
      this.ui.setSpectate(false);
      void this.openEditor();
      return;
    }
    this.spectate = false; this.specTarget = null;
    this.ui.setSpectate(false);
    this.applyEnv(MAP.weather.time, MAP.weather.default);
    this.disposeMatch();
    this.storyField=undefined;
    this.input.unlock();
    this.ui.setPause(false);
    this.ui.setMap(false);
    this.ui.hud(false);
    this.ui.clickHint(false);
    this.returnHome();
    if(trial)this.camp?.open('training');
    if(wasStory)this.ui.openModal('story');
  }
  restart() {
    if(this.magicTrial){this.switchMagicTrial(this.magicTrial.id);if(this.state==='paused')this.resume();return;}
    if(this.frostOrder){this.quit();this.ui.openModal('frostfall');return;}
    if(this.weekly){const legendary=!!this.weekly.legendary;this.quit();return this.startWeekly(legendary);}
    if(this.parkour) return this.startTraining('parkour');
    if (this.preset?.flagship) return this.startMarch(this.choice.cls);
    if(this.storyField){this.quit();return}
    if(this.night && this.mapId==='hollow')return this.startMatch(false,false,{...nightBattle(),map:'hollow'},null,null,null,undefined,undefined,this.night);
    if(this.night)return this.startZombies(this.night,this.borrowCrown);
    if(this.frontierOrder)return this.startFrontier(this.frontierOrder);
    if(this.huntOrder)return this.startHunt(this.huntOrder.id,this.huntSession?.report?.won?undefined:this.huntOrder.commission);
    this.ui.setSpectate(false);
    if(this.testing)this.playtest(this.testing,this.testMode);
    else { const op = this.operation; this.startMatch(this.training, this.custom, this.preset, this.scenario,this.expedition,this.rotation); this.operation = op; }
  }
  /** Play a scenario. Its settings come from the scenario, not from Custom Battle. */
  startScenario(sc: Scenario, operation: { op: string; mission: number } | null = null) {
    const issues = checkAgainstMap(sc, (this.resolveMap(sc.map)?.objectives ?? []).map((o) => o.id));
    if (!this.resolveMap(sc.map)) { this.ui.note('This scenario needs a battlefield that is not available here'); return false; }
    if (issues.length) this.ui.note(issues[0]);
    this.operation = operation;
    this.startMatch(false, false, scenarioBattle(sc), sc);
    return true;
  }

  private elev: HTMLCanvasElement | null = null;
  private elevFor = '';
  /** The height picture for the maps, made the first time it is asked for on each battlefield. */
  elevation(): HTMLCanvasElement | null {
    if (this.elevFor !== this.mapId || !this.elev) { this.elev = buildElevation(this.terrain); this.elevFor = this.mapId; }
    return this.elev;
  }

  /** Tactical pause leaves the body on the battlefield. The traditional
   * command post withdraws it and returns to deployment afterwards. */
  enterCommand(tactical = false) {
    const m = this.match;
    if(m?.mechs?.arena)return;
    if (!m || m.drop?.active || m.hunt || m.zombies || m.frostfall || m.over || m.opts.training || this.bench || this.ui.modalOpen || this.still ||
        (this.state !== 'deploy' && this.state !== 'playing' && !(tactical && this.state === 'paused'))) return;
    if (tactical) {
      if (!m.player.spawnCount) return;
      m.control.tactical = true;
      m.control.speed = 0;
      this.ui.setPause(false);
    } else {
      const err = m.withdraw(m.player);
      if (err) { this.ui.note(err); this.audio.deny(); return; }
    }
    this.deathT = 0;
    if (this.ui.mapOpen) this.ui.setMap(false);
    this.ui.setScoreboard(false);
    this.ui.setRadial(false);
    this.setSpectate(false);
    this.ui.command.selSquad = m.player.squad;
    this.state = 'command';
    this.ui.hud(false); this.ui.clickHint(false);
    this.ui.screen('command');
    this.input.unlock();
  }
  /** In-place handover from the roster or the ally currently in the spectator camera. */
  assume(s: Soldier | null) {
    const m = this.match;
    if (!s || !m || this.bench || this.ui.modalOpen ||
        !(this.state === 'command' || this.state === 'deploy' && this.spectate)) return;
    const reason = m.control.take(s);
    if (reason) { this.ui.note(reason); this.audio.deny(); return; }
    this.choice.cls = s.cls;
    this.ui.command.selSquad = s.squad;
    this.setSpectate(false);
    this.specTarget = null;
    this.returnToBody(m);
    this.ui.toast(s.name, `${CLASSES[s.cls].name} · ${s.vehicle?.spec.name ?? m.squadName(s.team, s.squad)}`, 'f');
  }
  private returnToBody(m: Match) {
    this.deathT = 0;
    m.control.close();
    this.state = 'playing';
    this.ui.screen('none');
    this.ui.hud(true);
    this.input.endFrame();
    this.input.buttons.fill(false);
    this.lock();
  }
  exitCommand() {
    const m = this.match;
    if (!m || this.state !== 'command') return;
    if (m.control.tactical && m.player.state !== 'dead') { this.returnToBody(m); return; }
    m.control.close();
    m.setCommanding(false);
    this.state = 'deploy';
    this.ui.screen('deploy');
    if (!Number.isFinite(m.player.respawnT)) this.setSpectate(true);
  }

  private toggleMap() {
    if (this.state !== 'playing' || this.match?.drop?.active) return;
    if(this.frost&&!this.match?.over){this.pause();this.ui.openModal('frostChart');return;}
    if (this.ui.mapOpen) { this.ui.setMap(false); this.lock(); }
    else { this.ui.setRadial(false); this.ui.setMap(true); this.input.unlock(); this.ui.clickHint(false); }
  }

  orderObjective(idx: number) {
    const m = this.match;
    if (!m || !m.objectives[idx]) return;
    const o = m.objectives[idx];
    const defend = o.owner === m.player.team;
    m.giveOrder(defend ? 'defend' : 'attack', o.def.x, o.def.z, idx);
    this.ui.toast(defend ? 'Defend ' + o.def.name : 'Attack ' + o.def.name, 'Squad order issued', 'f');
  }

  private radialPick(i: number) {
    const m = this.match, pc = this.pc;
    if (!m || !pc || i < 0 || m.player.state !== 'alive') return;
    const p = m.player;
    if (i === 0) m.giveOrder('follow');
    else if (i === 1) {
      const fx = -Math.sin(pc.yaw), fz = -Math.cos(pc.yaw);
      let best = -1, bs = -1e9;
      for (const o of m.objectives) {
        const dx = o.def.x - p.pos.x, dz = o.def.z - p.pos.z, d = Math.hypot(dx, dz) || 1;
        const sc = (dx * fx + dz * fz) / d - d / 900 - (o.owner === p.team ? 0.25 : 0);
        if (sc > bs) { bs = sc; best = o.idx; }
      }
      this.orderObjective(best);
    } else if (i === 2) m.giveOrder('defend', p.pos.x, p.pos.z);
    else if (i === 3) m.giveOrder('hold', p.pos.x, p.pos.z);
    else if (i === 4) m.giveOrder('regroup');
    else if (i === 5) m.request('medic');
    else if (i === 6) m.request('ammo');
  }

  private bindInput() {
    const inp = this.input;
    inp.onLockChange = (locked) => {
      if(this.worldMap.active)return;
      if(this.camp?.arena && !locked)this.camp.arena.captureLost();
      const quest=this.camp?.quay;
      if(!locked&&quest&&'captureLost' in quest)quest.captureLost();
      if (locked) { this.ui.clickHint(false); return; }
      if (this.state === 'playing' && !this.ui.mapOpen && !inp.fakeLock) this.pause();
    };
    inp.onLockError = () => {
      if (this.state !== 'playing' || this.ui.mapOpen) return;
      this.ui.clickHint(false);
      this.ui.toast('Window controls', 'Mouse or arrow keys to look · Esc pauses', 'f');
    };
    inp.onKey = (code) => {
      if(this.magicTrial&&(this.state==='playing'||this.state==='deploy')&&!this.ui.modalOpen){
        if(code==='End')return this.quit();
        if(code==='Home')return this.restart();
        if(code==='Insert')return this.magicTrial.choose(this);
        if(code==='PageDown'||code==='PageUp')return this.magicTrial.cycle(this,code==='PageDown'?1:-1);
      }
      if(this.state==='menu'&&this.camp?.quay){this.camp.quay.key(code);return;}
      if(this.locker.active)return;
      if(this.honors.stage){this.honors.key(code);return;}
      if(this.ui.emoteInput(code))return;
      if(this.ui.frostKey(code))return;
      if(code==='KeyL'&&this.frost&&this.state==='playing'&&!this.ui.modalOpen){
        this.frost.light();return;
      }
      if(code==='KeyL'&&this.state==='menu'&&!this.ui.modalOpen&&!this.ui.story.film&&!this.camp){
        this.locker.open();return;
      }
      if(this.state==='playing'&&(code==='Semicolon'||inp.padActive&&code==='KeyE')&&this.lootView?.take()){
        inp.pressed.delete(code);return;
      }
      if(this.state==='menu'&&this.camp?.arena){this.camp.arena.key(code);return;}
      if (this.sectorChoice?.key(code)) return;
      if(this.dbg.on&&code==='F4'){
        if(this.state==='playing')this.pause();
        window.open('./motion.html','_blank','noopener');
        return;
      }
      if(this.ui.story.film){this.ui.story.film.key(code);return}
      if(this.still){if(code==='Escape')this.closePhoto();return;}
      if(this.cinema){this.cinema.key(code);return;}
      if(this.visit){this.visit.key(code);return;}
      if (this.ui.journal) { this.ui.journal.key(code); return; }
      if (code === 'F1' && !this.ui.modalOpen && !this.ui.shop.open && !this.bench && !this.spectate &&
          (this.state === 'playing' || this.state === 'paused' || this.state === 'deploy' ||
           (this.state === 'menu' && (!this.camp || this.camp.browsing || this.camp.canBrowse)))) {
        if (this.state === 'playing') this.pause();
        this.ui.openModal('journal');
        return;
      }
      if (this.camp && this.state === 'menu' && this.camp.key(code)) return;
      if (this.ui.shop.key(code)) return;
      if (this.ui.packInput(code)) return;
      if(code==='F2'&&this.state==='playing'&&!this.ui.modalOpen&&!this.ui.mapOpen&&
          this.match?.player.state==='alive'&&!this.match.drop?.active&&!this.match.over){
        this.pause(false);
        this.ui.openModal('field-emotes');
        return;
      }
      if (code === 'Backspace' && this.state === 'playing' && this.match?.player.state === 'alive') {
        this.pause(); this.ui.openModal('pack'); return;
      }
      if (code === 'Escape') {
        if (this.ui.modalOpen) this.ui.closeModal();
        else if (this.state === 'command') {
          if (this.ui.command.hasOverlay) { this.ui.command.watch.close(); this.ui.command.closeMenu(); }
          else this.exitCommand();
        }
        else if (this.ui.mapOpen) this.toggleMap();
        else if (this.state === 'paused') this.resume();
        else if (this.spectate) this.setSpectate(false);
        else if (this.state === 'playing' && (inp.fakeLock || inp.windowed || this.touch)) this.pause();
      } else if (code === 'KeyM') this.toggleMap();
      else if ((code === 'Backquote' || code === 'KeyP') && !this.ui.modalOpen) {
        if (this.state === 'command') this.exitCommand();
        else this.enterCommand(true);
      }
      else if (code === 'KeyO' && this.state === 'playing' && !this.ui.modalOpen) this.enterCommand();
      else if (code === 'KeyO' && this.state === 'command' && !this.ui.modalOpen && !(document.activeElement instanceof HTMLInputElement)) this.exitCommand();
      else if (this.training && this.state === 'playing' && code === 'PageDown') this.drillStep(1);
      else if (this.training && this.state === 'playing' && code === 'PageUp') this.drillStep(-1);
      else if (this.training && this.state === 'playing' && code === 'Home') this.drillTravel();
      else if (code === 'F3') this.dbg.toggle();
      else if (this.spectate && (code === 'Space' || code === 'Enter')) this.setSpectate(false);
      else if (this.spectate && code === 'ArrowLeft') this.spectateNext(-1);
      else if (this.spectate && code === 'ArrowRight') this.spectateNext(1);
    };
    document.addEventListener('mousedown', (e) => {
      if(this.worldMap.active)return;
      if (this.state === 'playing' && !inp.active && !this.ui.mapOpen) this.lock();
      else if (this.spectate && !(e.target as HTMLElement).closest('button')) this.spectateNext(e.button === 2 ? -1 : 1);
    });
  }

  bindAudio(m: Match, cam=this.gr.camera.position) {
    if(!m.opts.dungeon)this.music.bind(m);
    const a = this.audio;
    m.ev.on('shieldContact',({s,blocked})=>{
      a.play(blocked?'steel':'wood','sfx',.65,blocked?1.12:.65,s.pos.x,s.pos.y+1,s.pos.z,6,30);
    });
    m.ev.on('swing', (e: { type:string; ox:number; oy:number; oz:number; ex:number; ey:number; ez:number }) => {
      a.play('cloth', 'sfx', .48, 1.35, e.ox, e.oy, e.oz, 5, 18);
      if (e.type !== 'none') a.play('thud', 'sfx', .48, 1.15, e.ex, e.ey, e.ez, 5, 18);
    });
    m.ev.on('shot', (e: any) => {
      const s: Soldier = e.s;
      this.cues.noise(e.ox,e.oz,18);
      if(e.def?.id==='emberwake'){
        a.emberwake(e.ox,e.oy,e.oz);
        return;
      }
      if (e.missile) {
        a.play('whiz', 'sfx', 1.1, .48, e.ox, e.oy, e.oz, 18, 160);
        a.play('thud', 'sfx', .9, .7, e.ox, e.oy, e.oz, 18, 160);
        return;
      }
      if (e.pulseRadius) {
        if(e.def?.id==='shatterbell')a.play('bronze','sfx',.75,.59,e.ox,e.oy,e.oz,14,115);
        a.play('whiz', 'sfx', .8, .58, e.ox, e.oy, e.oz, 12, 90);
        if (e.type !== 'none') a.play('thud', 'sfx', .9, .62, e.ex, e.ey, e.ez, 18, 90);
        return;
      }
      const snd = e.def ? (e.def as WeaponDef).snd : 0;
      if (s.isPlayer) { a.shot(snd, s.pos.x, s.pos.y, s.pos.z, true, e.cannon); return; }
      a.shot(snd, e.ox, e.oy, e.oz, false, e.cannon);
      if (s.team !== m.player.team && m.player.state === 'alive') {
        const d = distToSegment(cam.x, cam.z, e.ox, e.oz, e.ex, e.ez);
        if (d < 3 && Math.hypot(e.ox - cam.x, e.oz - cam.z) > 12 && Math.random() < 0.5) a.whiz(cam.x + (Math.random() - 0.5) * 4, cam.y, cam.z + (Math.random() - 0.5) * 4);
      }
    });
    m.ev.on('explosion', (e: { x: number; y: number; z: number; big: boolean }) => { this.cues.noise(e.x,e.z,36); a.explosion(e.x, e.y, e.z, e.big); });
    m.ev.on('step', (e: { sprint: boolean; wet: boolean; surface?: string; quiet?: boolean }) => {
      a.step(e.sprint,e.wet,e.surface,e.quiet,m.player.pos);
      if(!m.opts.dungeon&&(e.surface==='wall'||e.surface==='wallKick'))
        this.actionEffects?.wallContact(m.player,e.surface==='wallKick',this.settings.data.reducedMotion);
    });
    m.ev.on('land', (e?:{heavy?:boolean}) => a.land(e?.heavy,m.player.pos));
    m.ev.on('jump',()=>a.play('cloth','sfx',.21,.82));
    m.ev.on('hitch',(attached:boolean)=>a.hitch(attached));
    m.ev.on('reload', (d: { reload?: number }) => a.reload(d?.reload ?? 2.2));
    m.ev.on('horn', () => a.horn(m.player.vehicle));
    m.ev.on('mechReady',v=>{
      const key=keyName(this.settings.data.binds.Enter??'Enter');
      this.ui.toast(v.spec.name+' ready',this.touch?'Tap Call mech on foot':'Press '+(this.input.padActive?'LT + Y':key)+' on foot to deploy','f');
      a.resupply();
    });
    m.ev.on('mechInbound',site=>{
      this.ui.toast('Mech inbound','Stay nearby to board','f',1.05);
      a.mechInbound(site);
    });
    m.ev.on('mechBrake',site=>a.mechBrake(site));
    m.ev.on('mechDrop',v=>a.mechLand(v.pos));
    m.ev.on('mechOnline',v=>{
      this.ui.toast(v.spec.name+' deployed',v.driver?v.spec.role:'Approach your mech to board','f');
      if(v.driver)a.hitch(true);
    });
    m.ev.on('mechPulse',v=>{ if(v.driver?.isPlayer)a.hitch(true); });
    m.ev.on('mechStep',v=>{
      if(import.meta.env.DEV&&this.cues.mechSteps)this.cues.noise(v.pos.x,v.pos.z,19);
      if(v.driver?.isPlayer)a.mechStep();
      else if(m.player.dist2(v)<35*35)a.play('clack','sfx',.35,.54,v.pos.x,v.pos.y,v.pos.z,6,35);
    });
    m.ev.on('mechImpact',()=>a.hurt());
    m.ev.on('inspect', () => {
      const player = m.player, at = m.time;
      a.inspect(() => m.player === player && player.inspectAt === at);
    });
    m.ev.on('vault', () => a.vault());
    m.ev.on('dry', () => a.dry());
    m.ev.on('switch', () => a.switchWeapon());
    if (this.training&&!this.magicTrial) this.bindDrills(m);
    m.ev.on('throw', () => a.switchWeapon());
    m.ev.on('place', () => a.build());
    m.ev.on('exitVehicle',(e:{s:Soldier; v:Vehicle})=>{if(e.s.isPlayer)a.vehicleDoor(e.v,false)});
    m.ev.on('courier', (f:{team:number})=>{if(f.team===m.player.team) a.resupply();});
    m.ev.on('hit', (e: { attacker: Soldier; killed: boolean; head: boolean; damaging?:boolean }) => {
      if (e.attacker.isPlayer && (!m.opts.dungeon||e.damaging!==false)) a.hit(e.killed, e.head);
    });
    m.ev.on('hurt', (e: { target: Soldier }) => { if (e.target.isPlayer) a.hurt(); });
    m.ev.on('capture', (e: { team: number; prev: number }) => a.capture(e.team === m.player.team || (e.team < 0 && e.prev !== m.player.team)));
    m.ev.on('radio', (e: { text: string; name?: string; team?: number }) => {
      if(!this.ironHud?.report(e.text))a.radio(e.text.length, (e.name ?? '').length, e.team ?? 0);
    });
    m.ev.on('resupply', () => a.resupply());
    m.ev.on('revive', (e: { target: Soldier; by: Soldier }) => { if (e.target.isPlayer || e.by?.isPlayer) a.revive(); });
    m.ev.on('enterVehicle', (e: {s:Soldier; v:Vehicle; switched?:boolean}) => {
      if (!e.s.isPlayer) return;
      if (e.switched) a.play('cloth','sfx',.16,.98);
      else a.vehicleDoor(e.v,true);
    });
    m.ev.on('smoke', (e: { x: number; y: number; z: number }) => a.smoke(e.x, e.y, e.z));
    m.ev.on('fobAdd', (e: { team: number }) => { if (e.team === m.player.team) a.build(); });
    m.ev.on('rallyAdd', () => a.build());
    // The expedition supplies its own notices, event score and weather.
    if(m.opts.dungeon){
      m.ev.on('fireMode',()=>a.switchWeapon());
      m.ev.on('spotted',mark=>mark?a.switchWeapon():a.deny());
      m.ev.on('bandaged',()=>a.switchWeapon());
      return;
    }
    m.ev.on('notice', (e: { text: string; good: boolean }) => { if (!e.good) a.deny(); this.ui.note(e.text); });
    m.ev.on('vehicleComp', (e: { v: import('./sim/Vehicle').Vehicle; part: string; state: string }) => { if (m.player.vehicle === e.v) this.ui.note(e.state === 'disabled' ? `${e.part === 'mobility' ? 'Mobility' : e.v.spec.gun ? 'Weapon' : 'Equipment'} out of action` : `${e.part === 'mobility' ? 'Mobility' : e.v.spec.gun ? 'Weapon' : 'Equipment'} damaged`); });
    m.ev.on('weatherChange', (w: BattleConfig['weather']) => this.shiftWeather(w));
    m.ev.on('archiveBell',(index:number)=>a.archiveBell(index));
    m.ev.on('nightfall',()=>{
      this.hour=startHour.night;
      this.wxTime='night';
      this.shiftWeather(this.wx);
    });
    m.ev.on('nightEscape',()=>{
      this.hour=5.8;
      this.wxTime='morning';
      this.shiftWeather('clear');
    });
    m.ev.on('bleed', (s: Soldier) => {
      if (!s.isPlayer) return;
      a.deny();
      // The contextual prompt already shows the bound control. Keep hunt alerts clear for the charge.
      if (!m.hunt?.guard) this.ui.note(s.bandages > 0 ? 'You are bleeding: hold K to bandage' : 'You are bleeding and out of bandages: ask for a medic');
    });
    m.ev.on('bandaged', (e: { target: Soldier; by: Soldier }) => { if (e.target.isPlayer || e.by.isPlayer) { a.switchWeapon(); this.ui.note(e.target.isPlayer ? (e.by.isPlayer ? 'Wound dressed' : `${e.by.name} dressed your wound`) : `You dressed ${e.target.name}'s wound`); } });
    m.ev.on('bleedStop', (s: Soldier) => { if (s.isPlayer) this.ui.note('The bleeding has stopped'); });
    m.ev.on('stabilised', (e: { target: Soldier; by: Soldier }) => { if (e.by.isPlayer) { a.switchWeapon(); this.ui.note(`${e.target.name} is stable for now: get a medic to them`); } else if (e.target.isPlayer) this.ui.note(`${e.by.name} gave you first aid`); });
    m.ev.on('fireMode', (mode: string) => { a.switchWeapon(); this.ui.note('Fire mode: ' + (mode === 'auto' ? 'automatic' : mode === 'burst' ? 'three-round burst' : 'single shot')); });
    m.ev.on('spotted', (mk: { kind: string; label: string } | null) => { if (!mk) { a.deny(); this.ui.note('Nothing to mark there'); } else { a.switchWeapon(); this.ui.note(mk.kind === 'ping' ? 'Position marked for the team' : `Spotted: ${mk.label}`); } });
    m.ev.on('award', (e: { points: number; label: string }) => { a.award(); this.ui.scorePop(`+${e.points} ${e.label.toUpperCase()}`); });
  }

  // ---------------------------------------------------------------- frame

  private setMenuCamera(dt: number, tx = OBJ_DEFS[Math.min(MAP.koth, OBJ_DEFS.length - 1)]?.x ?? 0, tz = OBJ_DEFS[Math.min(MAP.koth, OBJ_DEFS.length - 1)]?.z ?? 0, rad = 125, hgt = 46) {
    this.orbit += dt * 0.045;
    const cam = this.gr.camera;
    const ty = this.terrain.heightAt(tx, tz);
    cam.position.set(tx + Math.sin(this.orbit) * rad, ty + hgt, tz + Math.cos(this.orbit) * rad);
    const gy = this.terrain.heightAt(cam.position.x, cam.position.z) + 6;
    if (cam.position.y < gy) cam.position.y = gy;
    cam.rotation.order = 'YXZ';
    cam.lookAt(tx, ty + 6, tz);
    if (cam.fov !== 55) { cam.fov = 55; cam.updateProjectionMatrix(); }
  }

  private updateSpeedEffects(dt:number) {
    const {ui,pc}=this;
    const camp=this.state==='menu'&&this.input.exploring?this.camp:undefined;
    const player=this.state==='playing'?this.match?.player:camp?.walker.actor.soldier;
    if(!player || player.state!=='alive' || this.cinema || this.visit || this.photo ||
      ui.modalOpen || ui.mapOpen || ui.scoreOpen || ui.radialOpen || pc?.scoped || camp?.practice.aiming || camp?.walker.looking) {
      this.speedEffects.update(dt);
      return;
    }
    const ride=camp?.motor.vehicle??player.vehicle, gait=player.gait;
    const medium=player.swimming||ride?.afloat||ride?.spec.move==='water'?'water':ride?.spec.move==='air'||player.airborne?'air':'ground';
    const diveSpeed=player.airborne&&gait.dive>.05?Math.abs(gait.vy)*.74:0;
    this.speedEffects.update(dt,{
      speed:ride?.speed??Math.max(player.speed,diveSpeed), vehicleMaxSpeed:ride?.spec.maxSpeed, medium,
      turn:clamp(ride?.steer??gait.turnRate/5,-1,1), lateral:ride?0:gait.lateral,
      surge:Math.max(gait.dodge,gait.slide,gait.kick,gait.dive), intensity:this.settings.data.motionIntensity,
      reducedMotion:this.settings.data.reducedMotion, detail:this.gr.fx.detail,
    });
  }

  private async settleShaders(limit?: number) {
    try { await this.gr.settleView(limit); }
    catch (err) { console.warn('Continuing without the GPU readiness check', err); }
  }

  /** Include both sides of the avenue in the pipeline cache. Never move the
   * walker or advance the arrival animation during these hidden draws. */
  private async prepareCampApproach(trails=false) {
    const { camera } = this.gr;
    const position = camera.position.clone(), rotation = camera.quaternion.clone();
    const finishMount=(import.meta.env.DEV||frontierRelease)&&trails?await this.camp?.prepareMount():undefined;
    const finishCrowd = this.camp?.prepareCrowd();
    try {
      for (const side of trails?[1,-1,0]:[1,-1]) {
        camera.position.set(side * 1.65, this.terrain.heightAt(side * 1.65, 27.25) + 1.62, 27.25);
        camera.rotation.set(side?-.53:-.125, side?-side * Math.PI / 2:Math.PI, 0, 'YXZ');
        camera.updateMatrixWorld();
        this.prepareOpeningView();
        // Compile only the three visible approaches before the matching draw.
        // The backend polls parallel completion, preserving the loading animation.
        if(trails&&this.gr.backend==='WebGL 2')await this.gr.prepareView();
        this.gr.warmView();
      }
    } finally {
      finishMount?.();
      finishCrowd?.();
      camera.position.copy(position);
      camera.quaternion.copy(rotation);
      camera.updateMatrixWorld();
      this.prepareOpeningView();
    }
  }

  private prepareOpeningView() {
    const gr = this.gr;
    this.dynProps?.update(0);
    this.effects.update(0, gr.camera, null);
    this.wildlife?.update(0, gr.camera, gr.fx.detail, gr.particleScale, true, gr.hour, this.settings.data.reducedMotion);
    this.updateScenery(0, gr.lodScale);
    gr.update(0, 0, false);
  }

  /** Initial vegetation buffers start empty. Choose the same detail levels
   * before the first draw as on subsequent frames, including on touch. */
  private updateScenery(raw: number, lodScale: number) {
    const { camera, q, scene } = this.gr;
    const { scenery, grass, veg, districts } = this.world;
    if (this.state === 'editor' || (this.state === 'menu' && !this.camp)) {
      if (this.culler.hidden || this.cullOn) {
        this.culler.showAll(scenery, grass, q.grass);
        this.cullOn = false;
      }
    } else {
      this.cullOn = true;
      this.culler.update(raw, camera.position, scenery, grass, q.grass, (scene.fog as THREE.Fog).far);
    }
    veg.setRanges(this.reviewRanges ?? q.veg, this.input.touchMode, lodScale);
    veg.setProjection(camera,this.gr.renderer.domElement.height,(scene.fog as THREE.Fog).far);
    veg.update(raw, camera.position, false, camera, this.settings.data.fov);
    // Camp trim is much smaller than a tree crown. Restore distant detail
    // when the player narrows the field of view with the binoculars.
    const reach = this.camp ? veg.r.near * Math.max(1, camera.projectionMatrix.elements[5]) : veg.r.mid;
    for (const geo of districts) adjustDetail(geo, camera.position, reach, !!q.veg.sparse);
  }

  submissions=0;
  private readonly forestFrames = new ForestFrameQueue();
  private frame(now: number,render=true) {
    // a battlefield is being built in stages: the world is half made, so draw nothing until it is done
    if (this.building) { this.last = now; return; }
    const raw = clamp((now - this.last) / 1000, 0, 0.25);
    this.last = now;
    // Suspend the calling scene without changing its state or settling a mission.
    if(this.creatingCaptain||this.worldMap.active){this.input.endFrame();return;}
    const f0 = performance.now();
    let simMs = 0, viewMs = 0;
    const baseDt = this.bench ? 1 / 60 : Math.min(raw, 0.05);
    const dt = this.state === 'command' && this.match ? this.match.control.step(baseDt) : baseDt;
    const m = this.match, inp = this.input, ui = this.ui;
    this.fieldwork.tick(dt);
    const beforeBattle=m?.time??0;
    if(this.locker.active){inp.endFrame();return;}
    const lodScale = this.gr.lodScale;
    if (this.views) {
      this.views.lodScale = lodScale;
      this.views.particleScale = this.gr.particleScale;
      this.views.reducedMotion = this.settings.data.reducedMotion;
      this.views.showCarriedWeapons = this.settings.data.showCarriedWeapons;
    }
    this.terrain.setDetailScale(lodScale);
    if(this.state==='menu'&&this.camp?.peerWake){this.camp.peerWake.frame(raw);inp.endFrame();return;}
    const questInput=this.state==='menu'?this.camp?.quay:undefined;
    inp.pollPad(raw, !!m?.player.vehicle, !m?.player.vehicle && !!m?.mechs?.ready,
      questInput&&'canDive' in questInput?questInput.canDive:!!this.pc?.canDive);
    if(this.state==='menu'&&this.camp?.quay){
      const quest=this.camp.quay;
      this.audio.update(dt,undefined,false,quest.score);
      quest.frame(raw);
      inp.endFrame();
      return;
    }
    if(this.honors.stage){
      this.touch?.update();
      this.access.update(raw,m,false);
      this.audio.update(dt,undefined,false,this.camp?.arena?.resultCue??this.music.cue(this));
      this.honors.tick(raw);
      if(this.honors.stage)this.gr.render(undefined,this.honors.stage);
      inp.endFrame();
      return;
    }
    if(this.state==='menu'&&this.camp?.arena){
      const arena=this.camp.arena;
      arena.tick(dt);
      this.gr.render(undefined,this.honors.stage??arena.stage);
      inp.endFrame();
      return;
    }
    this.touch?.update();
    if (this.state === 'menu' && ui.trainingMap?.frame(raw)) {
      this.audio.update(dt, undefined, false, this.music.cue(this));
      inp.endFrame();
      return;
    }
    if(this.state==='menu'&&ui.story.film){
      this.audio.update(dt,undefined,false,ui.story.film.score);
      ui.story.film.frame(raw);
      inp.endFrame();
      return;
    }
    let vehicles: VehicleScene | undefined;

    if (this.cinema) this.cinema.update(raw);
    else if (this.visit) this.visit.tick(dt);
    else if (this.state === 'menu' && this.camp) {
      this.camp.tick(dt);
      const vehicle=this.camp.motor.vehicle;
      if(vehicle){
        vehicles={ride:vehicle,surface:'stone'};
        this.groundTrails.vehicle(vehicle,this.terrain,this.col,true);
        this.actionEffects.ride(vehicle,vehicle.pos.y,this.settings.data.reducedMotion);
      }
    } else if (this.state === 'menu' || this.state === 'results' || this.state === 'loading') {
      this.setMenuCamera(dt);
    } else if (this.state === 'editor' && this.editor) {
      this.editor.update(raw);
    } else if (this.state === 'command' && m) {
      const s0 = performance.now();
      if (dt > 0) {
        this.battleClock.advance(dt,h=>m.update(h));
        if (m.control.tactical && m.player.state !== 'dead') inp.withoutControls(() => this.pc?.update(dt));
      }
      simMs = performance.now() - s0;
      this.ui.command.update(raw);
      if(!this.ui.command.watch.update())this.setMenuCamera(dt, 0, 0, 150, 120);
      if (this.endT > 0) { this.endT -= dt; if (this.endT <= 0) this.finishMatch(m); }
    } else if (this.state === 'deploy' && m) {
      const s0 = performance.now(), sys = Math.random;
      if (this.bench && this.simRng) Math.random = this.simRng;
      // Keep the initial wake-up playable even after a long visit to the kit screen.
      if(!m.colossus || m.player.spawnCount || m.time || this.spectate || this.bench)
        this.battleClock.advance(dt,h=>m.update(h));
      Math.random = sys;
      simMs = performance.now() - s0;
      const pts = m.spawnPoints(m.player.team,true);
      const sp = pts.find((q) => q.key === this.choice.spawn) ?? pts[0];
      if (this.spectate) this.updateSpectate(dt);
      else this.setMenuCamera(dt, sp.x, sp.z, 62, 40);
    } else if (this.state === 'playing' && m?.drop?.active && this.skyfall) {
      this.skyfall.frame(dt);
      if (m.drop.phase==='aboard') vehicles={ride:'airship'};
    } else if (this.state === 'playing' && m && this.pc) {
      const pc = this.pc, p = m.player;
      // overlays driven by held keys
      const canUi = inp.active && p.state === 'alive';
      const issuing=this.ironHud?.input()??false;
      const wantRadial = canUi && !m.zombies && !issuing && inp.down('KeyQ') && !p.vehicle && !m.colossus?.assault?.turrets.seated;
      if (wantRadial && !ui.radialOpen) ui.setRadial(true);
      else if (!wantRadial && ui.radialOpen) this.radialPick(ui.setRadial(false));
      if (ui.radialOpen) ui.radialMove(inp.mouseDX, inp.mouseDY);
      pc.lookFrozen = ui.radialOpen || ui.mapOpen || issuing;
      const wantScore = !m.frostfall && (inp.down('Tab') || !!this.touch?.scoreVisible);
      if (wantScore !== ui.scoreOpen) ui.setScoreboard(wantScore);
      const s0=performance.now();
      this.battleClock.advance(dt,h=>{
        const before=m.time;
        pc.ride.capture(p.vehicle);
        m.update(h);
        if(before===m.time)return;
        this.frost?.step(h);
        // Contact is an edge, valid only until the next simulation tick.
        // A slow frame can include several ticks and a fast frame none.
        for(const s of m.soldiers){
          if(!s.ai||s.dist2(p)>=22*22)continue;
          if(s.team===p.team&&s.dist2(p)<18*18)this.groundTrails.track(s,this.terrain,this.col);
          if(s.swimming&&s.gait.stroke>=0){
            this.effects.stroke(s,s.gait.stroke);
            this.audio.stepAt(s.pos.x,s.pos.y,s.pos.z,'water',true);
          }
          if(s.gait.contact>=0)this.audio.stepAt(s.pos.x,s.pos.y,s.pos.z,pc.surface(s,s.pos.y<-.45),s.prone||s.crouch);
        }
      });
      pc.ride.sample(p.vehicle,this.battleClock.alpha);
      simMs=performance.now()-s0;
      if(issuing || m.colossus?.assault?.revealing)inp.withoutControls(()=>pc.update(dt));
      else pc.update(dt);
      if(this.world.updateRiver && this.state==='playing' && !issuing && !m.over){
        (this.fishing??=new RiverClub(this)).field(dt,inp.active&&inp.hit('KeyE'));
      }else this.fishing?.stop();
      p.aimWeight=pc.ads;
      if(this.views)this.views.playerUsing=pc.using||pc.treatProg>0;
      if (p.vehicle && p.state === 'alive') {
        const vehicle=p.vehicle;
        vehicles={ride:vehicle,cockpit:pc.cockpit && !this.photo};
        if(!vehicle.mech){
          this.groundTrails.vehicle(vehicle,this.terrain,this.col);
          this.actionEffects.ride(vehicle,vehicle.pos.y,this.settings.data.reducedMotion);
        }
      }
      this.groundTrails.track(p,this.terrain,this.col);
      this.actionEffects.track(p,this.settings.data.reducedMotion);
      if(p.swimming&&p.gait.stroke>=0){
        this.effects.stroke(p,p.gait.stroke);
        if(p.pos.y+1.3>=WATER_Y)this.audio.step(false,true,undefined,false,p.pos);
      }
      if (this.deathT > 0) {
        if (!this.touch && ui.mapOpen) ui.setMap(false);
        if(!m.executionAgainst(p))this.deathT -= dt;
        else this.deathT=Math.max(.12,this.deathT-dt);
        if (this.deathT <= 0 && !m.over && m.mechs?.arena) {
          if(p.respawnT>0 || !m.deployPlayer('hq'))this.deathT=.1;
          else this.audio.deploy();
        } else if (this.deathT <= 0 && !m.over) {
          this.state = 'deploy';
          if (ui.mapOpen) ui.setMap(false);
          ui.hud(false); ui.clickHint(false);
          ui.screen('deploy');
          inp.unlock();
          if (!m.battle.respawn && !m.opts.training) this.setSpectate(true);
        }
      }
      if (this.endT > 0) {
        this.endT -= dt;
        if (this.endT <= 0) this.finishMatch(m);
      }
      if (this.hintT > 0) { this.hintT -= dt; if (this.hintT <= 0 && !inp.active && !ui.mapOpen && this.state === 'playing') ui.clickHint(true); }
      if (this.state === 'playing' && !this.ironHud?.open && !pc.build?.open) this.sectorChoice?.update(dt);
    }
    if (this.state === 'deploy' && m && this.endT > 0) { this.endT -= dt; if (this.endT <= 0) this.finishMatch(m); }

    if(this.film && m && this.state!=='results')this.film.record(this.hour,this.wx);
    const cam = this.gr.camera;
    const assault=m?.colossus?.assault;
    const reveal=assault?.revealing && this.state==='playing' && !this.photo;
    // The deck can obscure the spillway and the view straight down into the
    // gorge. Cut to a wide view only after the outcome is irreversible.
    if(reveal){
      const t=this.settings.data.reducedMotion?0:Math.min(6,assault.celebration);
      if(assault.complete){
        cam.position.set(538+t,106+t*.35,54-t);
        cam.lookAt(592,91,-1);
      }else{
        cam.position.set(-173,73,73);
        cam.lookAt(-228,46,-10);
      }
      const fov=cam.aspect<1?78:54;
      if(cam.fov!==fov){cam.fov=fov;cam.updateProjectionMatrix();}
      if(ui.mapOpen)ui.setMap(false);
      if(ui.scoreOpen)ui.setScoreboard(false);
      if(ui.radialOpen)ui.setRadial(false);
      if(this.ironHud?.open)this.ironHud.close();
    }
    if (this.photo && m && import.meta.env.DEV) {
      const P = this.photo, t = m.soldiers.find((q) => q.id === P.id);
      if (t) {
        const a = t.yaw + P.yaw;
        cam.position.set(t.pos.x + Math.sin(a) * P.dist, t.pos.y + P.up, t.pos.z + Math.cos(a) * P.dist);
        cam.rotation.order = 'YXZ';
        cam.lookAt(t.pos.x, t.pos.y + P.look, t.pos.z);
      }
    }
    if (this.fixedCam && (import.meta.env.DEV || this.reviewRanges)) {
      // measurement camera: a fixed pose so before/after figures compare like with like
      this.flyCamera?.(dt);
      const F = this.fixedCam;
      if(F.fov && cam.fov!==F.fov){cam.fov=F.fov;cam.updateProjectionMatrix()}
      cam.position.set(F.x, F.y, F.z); cam.rotation.order = 'YXZ'; cam.rotation.set(F.pitch, F.yaw, 0);
    }
    if (this.state !== 'paused') {
      const v0 = performance.now();
      if (m && this.views && !this.cinema) {
        this.views.cockpitRider = this.state === 'playing' && !this.photo && this.pc?.cockpit ? m.player : null;
        this.views.ride = this.state === 'playing' ? this.pc?.ride : undefined;
        this.views.update(dt, cam, undefined, false, this.battleClock.alpha * BattleClock.step);
        const b = this.pc?.build;
        this.views.setGhost(b && b.open && this.state === 'playing' ? b.kind : null, b?.x, b?.z, b?.yaw, !b?.err);
      }
      if(!this.cinema)this.dynProps?.update(dt);
      this.parkour?.updateBeam(cam.position.z,!this.fixedCam&&!this.cinema&&!this.photo);
      if(m)this.fieldCases?.update(m.time,this.settings.data.reducedMotion);
      if(m?.hunt)this.huntSession?.update(m.over?0:dt);
      if(m?.frontier)this.frontierSession?.update(dt);
      if(m?.frostfall)this.frost?.draw(dt);
      if(m?.zombies)this.zombieSession?.update();
      if(m?.colossus){
        this.ironView?.update(m.over && m.colossus.assault?.chains.phase!=='lost'?0:dt);
        this.reachBoundary?.update(cam.position,this.settings.data.reducedMotion);
        this.ironHud?.update(dt);
      }
      viewMs = performance.now() - v0;
      this.access.update(raw, m, this.state === 'playing');
      if (m && this.vm && this.pc) {
        this.vm.setCharacter(m.player.captain?.species??CLASS_CHARACTER[m.player.cls] ?? 'fox',this.views?.lookFor(m.player.cls),m.player.captain);
        this.vm.update(dt, this.pc, m, this.views?.driverControl);
      }
      if (this.vm && (this.fishing?.active || reveal || assault?.turrets.seated || this.state !== 'playing' || this.photo || m?.player.showBody || this.pc?.build.open)) this.vm.root.visible = false;
      if(!this.cinema){
        this.groundTrails.update(baseDt);
        this.effects.update(dt, cam, m);
      }
    }
    this.lootView?.update();
    if(this.state==='playing'&&this.settings.data.companions)this.dialogue?.update(this.gr.snowing||this.mapId.startsWith('frost'));
    // March disables ground wildlife for the assault. The distant shoal
    // belongs to the landscape and has no interaction with the simulation.
    const wildlife=m?.battle.wildlife!==false, skyRays=wildlife || !!m?.battle.flagship;
    // During a celebration the camera orbits independently of the player.
    const earYaw=this.pc&&this.state==='playing'&&!m?.player.celebration?this.pc.yaw:cam.rotation.y;
    this.audio.setListener(cam.position.x,cam.position.y,cam.position.z,earYaw);
    {
      const p = this.match?.player, inside = !!p && this.state === 'playing' && !p.vehicle && !!this.match?.dyn.indoor.at(p.pos.x,p.pos.z,p.pos.y);
      const indoors = (this.frost?this.frost.sheltered:inside) || this.camp?.interior || this.camp?.residence.view.inside;
      const cockpit = p?.vehicle && this.pc?.cockpit;
      if (this.state !== 'paused' || this.still) {
        this.gr.weatherField.sheltered = !!(indoors || cockpit) && !(this.still || this.cinema || this.photo || this.fixedCam);
      }
      this.audio.setIndoor(indoors ? 1 : cockpit ? .55 : 0);
      this.audio.setWind(m?.drop?.phase==='gliding' || this.frost?.grounded ? 1 : this.wx === 'rain' ? 1 : this.wx === 'overcast' ? 0.55 : this.wx === 'fog' ? 0.1 : 0.3);
      this.audio.night = this.gr.look.night.value>.55;
      const landscapeDt=this.state==='paused'?0:dt;
      const feet=this.camp?.walker ?? (this.state==='playing'&&!p?.vehicle?p?.pos:undefined);
      const contact=this.cues.mechSteps&&p?.vehicle?.mech?p.vehicle.pos:feet;
      if(contact&&!this.settings.data.reducedMotion)this.gr.look.walker.value.set(contact.x,contact.y,contact.z);
      else this.gr.look.walker.value.set(0,-999,0);
      const lookingAtWorld=!!this.fixedCam || (!ui.modalOpen && !ui.mapOpen &&
        (this.state==='playing' || (this.state==='menu' && !!this.camp && !this.camp.browsing)));
      this.gr.phenomena.update(landscapeDt,cam,!m?.frostfall&&this.gr.fx.detail&&!this.settings.data.reducedMotion,
        skyRays,this.gr.weatherField.sheltered || !lookingAtWorld,this.gr.isles);
      this.audio.landscape(landscapeDt,this.gr.look.crossing.value,this.gr.look.gust.value,
        this.wildlife?.skyRayPosition,this.gr.phenomena.kind);
    }
    const cue = this.music.cue(this);
    const inBattle = !m?.over && (this.state==='playing'||this.state==='deploy'||this.state==='command');
    if (m && inBattle && dt>0 && !this.cinema && !m.drop?.active && (this.state!=='deploy' || this.spectate)) {
      if(!document.hidden&&m===this.match)playFieldCelebrations(this.audio,m.soldiers,beforeBattle,m.time);
      (vehicles ??= {}).nearby=m.vehicles;
      vehicles.surfaceAt=this.tireSurface;
    }
    this.audio.update(dt,vehicles,inBattle,cue,m?.battle.mode==='siege',this.gr.snowing);
    if (this.world.blink) this.world.blink.visible = Math.sin(now * 0.004) > 0.2;
    if(this.state!=='paused' && !this.settings.data.reducedMotion && !(assault?.holding && assault.chains.blocked))
      this.world.animateLandmarks?.(dt);
    if(m && this.state!=='paused'){
      this.world.atlasMotion?.(m.time,m);
      this.world.furnace?.(m.time);
      this.world.irrigate?.(dt,m);
      this.world.dial?.(m.battle.mode==='koth' ? m.objectives[0]?.def : undefined,m.time);
    }
    if(MAP.id==='sounding')this.world.water.visible=cam.position.y>=0;
    this.world.updateRiver?.update(cam.position,now*.001);
    this.world.water.position.y = WATER_Y + Math.sin(now * 0.0007) * 0.04;
    LOOK.submerged.value = m?.player.swimming && MAP.id!=='sounding'
      ? clamp((this.world.water.position.y-cam.position.y)*6,0,1) : 0;
    this.still?.update(dt);
    if(this.state!=='paused'||this.still) {
      const wildlifeDt=this.state==='paused'?0:dt;
      const feet=this.camp?.walker ?? (this.state==='playing'&&!m?.player.vehicle?m?.player.pos:undefined);
      this.cues.time+=wildlifeDt;
      this.wildlife?.update(wildlifeDt,cam,this.gr.fx.detail,this.gr.particleScale,
        wildlife,this.gr.hour,this.settings.data.reducedMotion,skyRays,this.cues,feet);
    }
    if(this.state!=='paused'){
      this.advanceSun(dt);
      this.driftWeather(dt);
      if(this.training)this.updateDrill(dt);
    }
    const u0 = performance.now();
    this.updateScenery(raw, lodScale);
    const active = this.state === 'playing' || this.state === 'command' || (this.state === 'menu' && !!this.camp);
    this.updateSpeedEffects(baseDt);
    this.gr.update(dt, raw, active && !this.bench && !this.testing && !this.cinema && !ui.modalOpen && !document.hidden);
    this.animMs = performance.now() - u0 + viewMs;
    const h0 = performance.now();
    ui.frame(dt);
    this.uiMs = performance.now() - h0;
    this.simMs = simMs;
    if (this.dbg.on) {
      const i = this.gr.renderer.info;
      const lines = [`AI DEBUG (F3) · ${this.gr.backend} · ${this.mapId} · CPU ${this.cpuAvg.toFixed(1)} ms · sim ${simMs.toFixed(2)} ms · AI ${(m?.aiMs ?? 0).toFixed(2)} ms`, `geometries ${i.memory.geometries} · textures ${i.memory.textures} · colliders ${this.col.all.length}`];
      if (m) {
        m.commanders.forEach((c, t) => lines.push(`${t === m.player.team ? 'OURS ' : 'ENEMY'} ${c.log}`));
        lines.push(`alive ${m.teams.map((t) => t.filter((s) => s.state === 'alive').length).join(' v ')} · vehicles driven by AI ${m.vehicles.filter((v) => v.ai).length} · outposts ${m.fobs.length} · event ${m.events?.active ? m.events.active.title : 'none'}`);
      }
      this.dbg.draw(m, cam, lines);
    }
    if(import.meta.env.DEV&&!render){inp.endFrame();return;}
    const r0 = performance.now();
    this.still?.render();
    const glass=!reveal && this.state==='playing' && this.pc?.scoped && m?.player.slot.def.kind==='optic'
      && !m.player.vehicle && !this.input.touchMode && !this.ui.mapOpen &&
      this.gr.q.post >= 2;
    this.ui.mech.tick(dt);
    if(this.camp)this.worldMap.prepareCamp();
    this.gr.artAim = this.state === 'playing' ? this.pc?.ads ?? 0 : Number(!!this.camp?.practice?.aiming);
    // Limit outstanding world draws, never the simulation or input loop.
    // Captures, scoped views and benchmark playback require every frame.
    const paceForest = this.state==='playing' && !this.bench && !this.still && !this.cinema &&
      !glass && !this.honors.stage && !this.camp && this.world.veg.forestSubmission && this.gr.backend==='WebGPU';
    const queue = paceForest ? (this.gr.renderer.backend as {device?: GPUDevice}).device?.queue : undefined;
    this.forestFrames.run(queue, now, () => {
      this.gr.render(glass?this.settings.data.fov:undefined,this.honors.stage??this.camp?.interior);
      if(import.meta.env.DEV)this.submissions++;
    });
    this.contrast.update(this.canvas, !this.settings.data.fixedPlates && this.settings.data.palette!=='contrast' &&
      ((this.state==='playing'&&!this.ui.modalOpen&&!this.ui.mapOpen)||!!this.camp&&!this.camp.browsing));
    this.still?.export(this.canvas);
    this.cinema?.export(this.canvas);
    this.renderMs = performance.now() - r0;
    this.frameMs = performance.now() - f0;
    this.cpuAvg += (this.frameMs - this.cpuAvg) * 0.05;
    inp.endFrame();
    if (this.bench && m) {
      const t1 = performance.now();
      if (this.bench.tick(now, t1 - f0, simMs, m.aiMs, t1 - r0, this.gr.frameCalls, this.gr.frameTris, this.animMs, document.hidden)) this.endBench();
    }
  }

  private readonly settled = new WeakSet<Match>();
  private finishMatch(m: Match) {
    if(this.settled.has(m))return;
    this.settled.add(m);
    this.spectate=false;
    this.ui.setSpectate(false);
    this.state='results';
    this.input.unlock();
    this.ui.setMap(false);
    this.ui.hud(false);
    this.ui.clickHint(false);
    this.ui.screen('none');
    this.touch?.update();
    // Story progress was settled at matchEnd. Its next screen is the journal.
    if(!this.storyField){
      if(m.frostfall&&this.frost)this.ui.frostResults();
      else if(m.zombies)this.ui.zombieResults(this,m);
      else if(m.frontier&&this.frontierSession)this.ui.frontiers.results(this,m,this.frontierSession.saved,this.frontierSession.campaign);
      else if(m.hunt&&this.huntSession?.report)this.ui.hunts.results(this,this.huntSession.report);
      else this.battleReport(m);
      if(this.returnsToCamp&&!this.testing)this.ui.armourReport();
      const results=document.getElementById('results');
      const actions=results?.querySelector('.replayActions,[data-act="again"]')?.closest('.replayActions')??results?.querySelector('[data-act="again"]')?.parentElement;
      if(actions&&!actions.querySelector('[data-act="world-map"]'))actions.insertAdjacentHTML('beforeend','<button class="btn" data-act="world-map">World map</button>');
    }
    this.honors.battle(m);
  }

  private battleReport(m:Match) {
    if(this.rotation)saveRound(this.rotation,true);
    if(this.expedition){
      const e=this.expedition;
      this.realmSaved=saveRealm(e.slot,resolveTurn(e,m.winner===e.team?1:m.winner<0?0:-1,m),e.realm);
      if(this.realmSaved&&this.settings.data.companions) companions(m,'realm-'+e.realm.id,e.realm.turn,true);
    }
    const accepted=!this.testing&&(!this.expedition||this.realmSaved);
    const p = m.playerSummary(), st = this.settings.stats;
    if (accepted) {
      st.matches++;
      if (m.winner === p.team) st.wins++; else if (m.winner >= 0) st.losses++;
      st.kills += p.kills; st.deaths += p.deaths; st.revives += p.revives; st.captures += p.captures;
      st.bestScore = Math.max(st.bestScore, Math.round(p.score));
      st.playSeconds += Math.round(m.time);
      this.settings.saveStats();
    }
    let earned: ReturnType<Career['record']> | null = null;
    if (!this.training && !m.opts.training && accepted && p.spawnCount > 0) {
      const top = m.teams[p.team].every((s) => s.score <= p.score);
      const sum: MatchSummary = { mode: m.battle.mode, result: m.winner === p.team ? 'win' : m.winner < 0 ? 'draw' : 'loss', cls: p.cls, score: p.score, kills: p.kills, deaths: p.deaths, revives: p.revives, captures: p.captures, logistics: p.logistics, built: p.built, leadership: p.leadership, topOfTeam: top, seconds: m.time, map: this.mapId, events: p.eventsDone, faction:this.active.factions?.[p.team], campaign:!!(this.expedition||this.operation) };
      earned = this.career.record(sum);
    }
    // an operation mission moves the operation on, whether or not it was won
    this.ui.ops.last = null;
    if (this.operation && !this.testing) {
      const o = this.operation, pt = p.team;
      if (this.settings.data.companions) companions(m,o.op,o.mission,true);
      const prog = recordMission(o.op, o.mission, { outcome: m.winner === pt ? 'win' : m.winner < 0 ? 'draw' : 'loss', score: Math.round(p.score), kills: p.kills, tickets: Math.ceil(Math.max(0, m.tickets[pt])), reason: m.endReason || '', ...(m.scenario ? { goals: m.scenario.tally(pt)[0], optional: m.scenario.tally(pt)[1] } : {}) });
      this.ui.ops.last = { op: o.op, mission: o.mission, p: prog };
    }
    if (earned) settleCompany(m);
    this.ui.showResults(m, earned);
  }

  /** Debug helpers for automated testing (window.__game.debug). */
  debug = {
    hq: HQ,
    skip: (seconds: number) => { const m = this.match; if (!m) return; for (let i = 0; i < seconds * 20 && !m.over; i++) m.update(0.05); },
  };
}
