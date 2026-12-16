import { campfire } from '../core/Companions';
import { StoryPanel } from './StoryPanel';
import { HuntsUI } from './HuntsUI';
import { stitchById } from '../core/Stitches';
import { stitchNotice, syncStitches } from '../core/StitchWardrobe';
import { stitchRequirements } from '../core/StitchCraft';
import { WorkshopUI, forgeSeal } from './WorkshopUI';
import { HuntHUD, huntPin, valleyPins, mountainPins } from './HuntHUD';
import { FrontierPanel } from './FrontierPanel';
import { FrontierLodge } from './FrontierLodge';
import { FrontierHUD, frontierPins } from './FrontierHUD';
import { FrostfallPanel } from './FrostfallPanel';
import { withLockerLock } from '../loot/Store';
import { RARITIES as lootTiers } from '../loot/Definitions';
import { ZombieHUD, dawnGatePin, nightTrialPin, zombieBoard, zombieReport } from './ZombieHUD';
import { nightReward } from './NightRewards';
import { OPERATIONS, THREATS } from '../sim/FrontierRules';
import { BEASTS } from '../core/Hunts';
import { classKits, savedKit, saveKit, kitFor, kitSlots, stockKit } from '../core/Kits';
import { arsenal, arsenalItem } from '../core/Arsenal';
import { ArsenalPicker } from './ArsenalPicker';
import { AbilityPicker } from './AbilityPicker';
import { AbilityHUD } from './AbilityHUD';
import type { PlayerController } from '../player/PlayerController';
import './expeditionControls.css';
import { SquadHUD } from './SquadHUD';
import { HudMarker, NearbyReports } from './HudMarkers';
import { Highlights } from './Highlights';
import { playlists } from './Playlists';
import { tourIndex, trenchIndex, skyfallIndex, skyfallFields } from '../core/Rotation';
import { BattlefieldPicker } from './BattlefieldPicker';
import { WalkingTrail, drawTrail, nextLandmark } from './Trail';
import { MatchShop } from './MatchShop';
import { equippedMove, fieldWheel, fieldWheelKey, performEquipped } from './FieldEmotes';
import { activeCelebration, stopCelebration } from '../sim/FieldCelebration';
import { skyfallPreset, dropSizes, checkLayout, fieldModes, fitsMode, railAvailable, selectField, suggestedSettings } from '../core/Battlefields';
import { IronBrief, ironSizes } from './IronBrief';
import { NightBrief } from './NightBrief';
import { hollowMark } from './HollowMark';
import { ironTarget } from '../sim/Modes';
import { colossusMode } from '../config';
import { ironPins } from './IronHUD';
import { RealmUI } from './RealmUI';
import type { MapDef } from '../world/MapDef';
import { PackagesUI } from './Packages';
import { ContentBrowser } from './Browser';
import { goalText, type ScenarioGoal } from '../sim/Scenario';
import { CLASS_CHARACTER, movementFor } from '../sim/CreatureMovement';
import { loadSuites, compareRun } from '../core/Bench';
import { scaleFor, sizeAdvice } from '../sim/Scale';
import { PALETTES } from './Access';
import { ACTIONS, keyName, rebind } from '../core/Bindings';
import { MechFitting } from './MechFitting';
import { MechBattles } from './MechBattles';
import { MECH_COST, MECH_FRAMES } from '../core/Mechs';
import type { mountJournal } from './journal/Journal';
import { checkCompat } from '../core/Compat';
import * as THREE from 'three/webgpu';
import './style.css';
import './mobile.css';
import './woodland.css';
import './royal.css';
import './royalModes.css';
import './royalMatch.css';
import './training.css';
import './landscape.css';
import { mountTraining, showTrainingReward, trainingRecord } from './TrainingMap';
import { parkourPanel } from './ParkourPanel';
import type { TrainingGroup } from './TrainingMedals';
import { warIcon } from './WarTableIcons';
import { panelHeading } from './PanelHeading';
import { ICON, EMBLEM } from './Icons';
import { VERSION, VERSION_NAME } from '../version';
import { DRILLS, DRILL_IDS } from '../core/Training';
import { listSaves, exportSaves, importSaves, clearSaves } from '../core/SaveData';
import { FIRE_MODE_NAMES, CLASSES, CLASS_IDS, TEAMS, WEAPONS, SQUAD_NAMES, MODES, MODE_IDS, DIFFICULTY, DIFFICULTY_IDS, WEATHER_IDS, TIME_IDS, TEAM_SIZES, MINUTE_OPTS, TICKET_OPTS, DEFAULT_BATTLE, type BattleConfig, type ClassId , PRESETS, PRESET_IDS, presetOf, applyPreset, type PresetId } from '../config';
import { LAURELS } from '../core/Regalia';
import { MEDALS, RANKS, rankOf, masteryOf, ACHIEVEMENTS, COSMETICS, DAILY_XP, needText, celebrationName, type Career } from '../core/Career';
import { MAPS, MAP_IDS } from '../world/maps';
import { loadCustomMaps } from '../world/MapStore';
import { mapPreview } from './MapPreview';
import { clamp, angleDiff } from '../core/math';
import { QUALITIES, type SettingsData, type Quality, type LodMode } from '../core/Settings';
import { MAP_HALF, HQ, MAP } from '../world/Layout';
import { AI_STATE_NAMES } from '../sim/AI';
import type { Match } from '../sim/Match';
import type { Soldier } from '../sim/Soldier';
import { BUILD, WARD } from '../config';
import { campPanel, fieldKeys } from './CampPanel';
import { layersFor, layerFits, layerPreview, layerSpawns, previewLayout, type MapLayer } from '../world/Layers';
import { BATTLEGROUPS, bgOf, bgFor, battlegroupsFor, battlegroupSpawns, forceValue, type Battlegroup } from '../sim/Battlegroups';
import { compState, COMP_NAME } from '../sim/Vehicle';
import { MapView, COL, drawMark, MARK_GLYPH, drawTerritory, drawCurtains, drawCaches } from './MapView';
import { fieldColor, fieldRole, isFieldWeapon } from '../sim/FieldCaches';
import { TERR_CELL } from '../sim/Modes';
import { OpsUI } from './OpsUI';
import { FACTIONS, FACTION_IDS, factionPair, insigniaSvg, type FactionId } from '../sim/Factions';
import { WOODLAND, CULTURE } from '../render/creatures/Culture';
import { characterLabel } from '../render/creatures/Species';
import { classPortrait, fillPortraits } from './Portraits';
const factionName = (id: FactionId) => WOODLAND ? CULTURE[id].name : FACTIONS[id].name;
import { CommandUI, mapToolsHTML } from './CommandUI';
import type { Game } from '../Game';
import { touchWords, touchDrill } from './Touch';

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '\u0022':'&quot;', '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]!));
function weatherName(m:MapDef, w:BattleConfig['weather']) {
  if (w==='rain' && m.weather.precip==='snow') return 'Snow';
  if (w==='rain' && m.weather.precip==='dust') return m.id==='emberfall' ? 'Ash storm' : 'Dust storm';
  return w[0].toUpperCase()+w.slice(1);
}
function classMovement(cls: ClassId) {
  const actor = characterLabel(CLASS_CHARACTER[cls]), move = movementFor(cls);
  return `<div class="classMove"><strong>${esc(actor.name)} · ${esc(move.name)}</strong> ${esc(move.hint)}</div>`;
}
const fmtTime = (s: number) => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
function setText(el: HTMLElement, v: string) { if ((el as any)._t !== v) { (el as any)._t = v; el.textContent = v; } }
function setHTML(el: HTMLElement, v: string, after?: (root: HTMLElement) => void) {
  if ((el as any)._h === v) return;
  (el as any)._h = v;
  el.innerHTML = v;
  after?.(el);
}
function setClass(el: HTMLElement, c: string) { if ((el as any)._c !== c) { (el as any)._c = c; el.className = c; } }

export const RADIAL = [
  { label: 'Follow me', icon: '➤' }, { label: 'Attack objective', icon: '✦' }, { label: 'Defend position', icon: '⛨' }, { label: 'Hold position', icon: '■' },
  { label: 'Regroup', icon: '↺' }, { label: 'Need medic', icon: '✚' }, { label: 'Need ammo', icon: '▤' },
];

const TEMPLATE = `
<div id="hud">
  <div id="vig"></div>
  <div id="markers"></div>
  <div class="hud-top">
    <div class="tick-row">
      <div class="tick f"><span id="tkF">250</span><div class="bar"><i id="tkFb"></i></div></div>
      <div class="objs" id="objs"></div>
      <div class="tick e"><div class="bar"><i id="tkEb"></i></div><span id="tkE">250</span></div>
    </div>
    <div id="timer">15:00</div>
  </div>
  <div id="compass"><div id="compassStrip"></div><div class="needle"></div><div id="cpips"></div></div>
  <div id="capture" class="hidden"><span id="capLabel"></span><div class="bar"><i id="capF"></i><i id="capE"></i><i class="mid"></i></div></div>
  <canvas id="minimap" width="192" height="192"></canvas>
  <div id="fps" class="hidden"></div>
  <div id="killfeed"></div>
  <div id="radio"></div>
  <div id="fieldStatus">
    <div id="squad"></div>
    <div id="vitals"><div class="row"><span class="hpn" id="hpn">100</span><span style="color:var(--dim);font-size:11px;letter-spacing:.2em">HEALTH</span><span class="cls" id="clsName"></span></div><div class="bar"><i id="hpb"></i></div><div class="bar stam" title="Stamina"><i id="stb"></i></div><div id="medline"></div></div>
  </div>
  <div id="weapon"><div id="shopBalance"></div><div class="ammo" id="ammo"></div><div class="nm" id="wname"></div><div id="slots"></div></div>
  <div id="integrity" class="hidden"><span></span><i></i></div>
  <div id="vehHud" class="hidden"><div class="vn" id="vehName"></div><div class="bar"><i id="vehHp"></i></div><div class="vi" id="vehInfo"></div><div id="vehAction"></div></div>
  <div id="mechCall" hidden></div>
  <div id="crosshair"><i class="l"></i><i class="r"></i><i class="u"></i><i class="d"></i><i class="dot"></i></div>
  <div id="hitmarker"></div>
  <div id="dmg"></div>
  <div id="supp"></div>
  <div id="scope" class="hidden"><i class="h"></i><i class="v"></i><span id="scopeR"></span></div>
  <div id="focus" class="hidden"><b id="focusK"></b></div>
  <div id="buildMenu" class="panel hidden"></div>
  <div id="prompt" class="hidden"><span id="promptT"></span><div class="pb" id="promptB"></div></div>
  <div id="toast"><b></b><i></i></div>
  <div id="score"></div>
  <div id="train" class="hidden"></div>
  <div id="note"></div>
</div>
<div id="spectate"><div class="sp-top">SPECTATING</div><div class="sp-name" id="specName"></div><div class="sp-sub" id="specSub"></div><div class="sp-acts"><button class="ghost" data-act="spec-prev">◀ PREVIOUS</button><button class="ghost" data-act="spec-back">DEPLOYMENT</button><button class="btn primary hidden" id="specAssume" data-cmd="spec-assume">TAKE CONTROL</button><button class="ghost" data-act="spec-next">NEXT ▶</button></div><small>CLICK TO CYCLE · <kbd>SPACE</kbd> TO RETURN</small></div>
<div id="downed"><h2>INCAPACITATED</h2><p id="downMsg"></p><div class="bar"><i id="downBar"></i></div><div class="bar r hidden" id="revWrap"><i id="revBar"></i></div><small>HOLD <kbd>SPACE</kbd> TO GIVE UP AND REDEPLOY</small><div class="bar g"><i id="giveBar"></i></div><small class="hidden" id="downSwitch"></small></div>
<div id="radial"><div class="ring"></div><div id="radItems"></div><div class="ctr" id="radCtr">SQUAD ORDERS</div><div class="cur" id="radCur"></div></div>
<div id="scoreboard"></div>
<div id="clickhint">CLICK TO RESUME CONTROL</div>
<div id="loading" class="screen show">
  <div class="load-crest" aria-hidden="true">${warIcon('laurel')}${EMBLEM}${warIcon('laurel')}</div>
  <h1>Frontline</h1><div class="sub">Woodland Realms</div>
  <div class="loadbar"><i id="loadBar"></i></div><div id="loadText" role="status">Initialising</div>
</div>
<div id="menu" class="screen"><div class="menu-col">
  <div class="logo">${EMBLEM}<div><h1>FRONTLINE</h1><p>WOODLAND REALMS</p></div></div>
  <button class="mobile-expand ghost" data-act="fullscreen">⛶ Fullscreen</button>
  <nav>
    <button class="mbtn primary" data-act="play">${warIcon('quick')}<span><b>Quick Play</b><i id="quickSub">Straight into a recommended battle</i></span></button>
    <div class="mgrid">
      <button class="mtile" data-act="locker">${warIcon('inventory')}<span><b>Field locker</b><i>Gear, builds and crafting · L</i></span></button>
      <button class="mtile" data-act="story">${warIcon('campaign')}<span><b>Story Mode</b><i data-story-label>Start · 0/16 chapters</i></span></button>
      <button class="mtile" data-act="night-open">${hollowMark}<span><b>Zombie Survival</b><i>Hollow Night · Earn an undead skin</i></span></button>
      <button class="mtile" data-act="frost-open">${warIcon('map')}<span><b>Frostfall</b><i>City extraction · Offline PvE</i></span></button>
      <button class="mtile" data-act="iron-open">${warIcon('iron')}<span><b>Iron Colossus</b><i>Titan’s Reach · Two modes</i></span></button>
      <button class="mtile" data-act="mech-battles">${warIcon('iron')}<span><b>Mech Battles</b><i>Clash & Relay Control</i></span></button>
      <button class="mtile" data-act="mech-fit">${warIcon('customize')}<span><b>Mech Foundry</b><i>Frame, colours & cockpit</i></span></button>
      <button class="mtile" data-act="frontier-open">${warIcon('frontier')}<span><b>Wild Frontiers</b><i>Resource Wars · Extract cargo</i></span></button>
      <button class="mtile" data-act="browse">${warIcon('map')}<span><b>Browse</b><i>Search and favourites</i></span></button>
      <button class="mtile" data-act="battle">${warIcon('custom')}<span><b>Custom Battle</b><i>Playlists, maps & rules</i></span></button>
      <button class="mtile" data-act="ops">${warIcon('campaign')}<span><b>Campaigns</b><i>Kingdoms and missions</i></span></button>
      <button class="mtile" data-act="hunt-open">${warIcon('hunts')}<span><b>Beast Hunts</b><i>Contracts and crafting</i></span></button>
      <button class="mtile" data-act="work-open">${forgeSeal}<span><b>Crafting</b><i>Materials and workshops</i></span></button>
      <button class="mtile" data-act="scen">${warIcon('missions')}<span><b>Scenarios</b><i>Play or share missions</i></span></button>
      <button class="mtile" data-act="training">${warIcon('training')}<span><b>Training</b><i>Guided drills, no pressure</i></span></button>
      <button class="mtile" data-act="editor">${ICON.editor}<span><b>Editor</b><i>Build your own battlefield</i></span></button>
      <button class="mtile" data-act="custom">${warIcon('customize')}<span><b>Customize</b><i>Uniforms and finishes</i></span></button>
      <button class="mtile" data-act="stats">${warIcon('trophy')}<span><b>Service Record</b><i>Rank, medals, challenges</i></span></button>
      <button class="mtile" data-act="settings">${warIcon('settings')}<span><b>Settings</b><i>Controls, audio, graphics</i></span></button>
      <button class="mtile" data-act="journal">${warIcon('campaign')}<span><b>Field Journal</b><i>How to play, controls & tips</i></span></button>
      <button class="mtile" data-act="world-map">${warIcon('map')}<span><b>World map</b><i>Ascendant · Shift + M</i></span></button>
      <button class="mtile" data-act="about">${warIcon('shield')}<span><b>About &amp; Data</b><i>Credits, privacy, saves</i></span></button>
    </div>
  </nav>
  <div class="menu-notes" id="menuNotes" role="status"></div>
  <div class="menu-foot" id="menuFoot"></div>
</div></div>
<div id="deploy" class="screen">
  <header class="dep-head"><div><h2>DEPLOYMENT</h2><div class="mode" id="depMode">CAPTURE AND HOLD</div></div><div class="dep-score" id="depScore"></div>
    <button class="ghost" data-act="journal" title="Field Journal" aria-label="Field Journal">${warIcon('campaign')}<span>Journal</span></button>
    <button class="ghost" data-act="dep-menu">MENU</button></header>
  <div class="dep-body">
    <aside class="panel dep-left"><div id="deployView" role="group" aria-label="Camera view">
      <button data-act="perspective" data-v="first">First person</button><button data-act="perspective" data-v="third">Third person</button>
    </div><h3>Faction</h3><div id="factions"></div><h3>Class</h3><button class="ghost" data-act="kits" id="kitOpen">Choose kit</button><div id="classes"></div><div id="classInfo"></div></aside>
    <div class="dep-map"><canvas id="depMap"></canvas><div id="depBrief" class="hidden"></div>
      <div id="trailPlan"><span id="trailHint">Select a spawn or tap the map to plan a trail</span><button id="trailBtn" data-act="trail" hidden></button></div>
    </div>
    <aside class="panel dep-right"><h3>Spawn point</h3><div id="spawns"></div><h3 id="depSquadH">Squad</h3><div id="depSquad"></div><button id="depShop" data-act="field-shop">Shop</button><button id="deployBtn" class="deploy-btn" disabled>DEPLOY</button>
    <button class="ghost spec-btn hidden" data-cmd="tactical" id="depPlan">TACTICAL PAUSE</button>
    <button class="ghost spec-btn" id="specBtn" data-act="spectate">SPECTATE THE BATTLE</button><button class="ghost spec-btn" id="cmdBtn" data-cmd="enter" title="Run the battle from the map: give every squad, vehicle and supply truck its orders">TAKE COMMAND</button><button class="ghost spec-btn" data-cmd="squads">SQUADS</button></aside>
  </div>
</div>
<div id="mapOverlay" class="screen overlay"><div class="map-wrap"><canvas id="bigMap"></canvas>${mapToolsHTML('big')}</div>
  <aside class="panel map-side"><h3>Tactical map</h3>
    <button class="ghost wide" data-act="world-map">WORLD MAP</button>
    <button class="ghost wide" data-act="trail" id="trailClear" hidden>Clear trail</button>
    <button class="ghost wide" data-cmd="tactical">TACTICAL PAUSE</button>
    <div class="lg"><i style="background:#fff"></i>You</div><div class="lg"><i style="background:${COL.squad}"></i>Your squad</div><div class="lg"><i style="background:${COL.friend}"></i>Friendly forces</div><div class="lg"><i style="background:${COL.enemy}"></i>Spotted hostiles</div>
    <p>Click an objective to send your squad there. Friendly objectives are defended, others attacked. Right-click anywhere for more: hold a position, order one fireteam, mark a place or leave a note.</p><p>Mouse wheel zooms, dragging moves the map.</p><p id="mapOrder"></p><p><kbd>M</kbd> or <kbd>ESC</kbd> to close</p></aside></div>
<div id="pause" class="screen overlay"><div class="panel box"><h2>Paused</h2>
  <div id="storyPause" hidden></div>
  <button class="btn primary" data-act="resume">${warIcon('quick')}Resume</button>
  <button class="btn" id="ffPause" data-act="frost-chart">${warIcon('map')}District map &amp; backpack</button>
  <button class="btn hidden" id="trainingReturn" data-act="training-return">${warIcon('map')}Return to training map</button>
  <button class="btn" data-act="field-shop">${warIcon('inventory')}Match Shop</button>
  <button class="btn" data-cmd="tactical">${warIcon('map')}<span>Tactical Pause</span></button>
  <button class="btn" data-act="photo">${warIcon('camera')}Photo Mode</button>
  <button class="btn" data-act="class">${warIcon('company')}Change Class</button>
  <button class="btn" data-act="settings">${warIcon('settings')}Settings</button>
  <button class="btn" data-act="journal">${warIcon('campaign')}Field Journal</button>
  <button class="btn" data-act="world-map" title="World map (Shift+M)">${warIcon('map')}World map</button>
  <button class="btn" data-act="quit">${warIcon('back')}<span>Quit to Menu</span></button>
</div></div>
<div id="results" class="screen"></div>
<div id="modal" class="screen overlay"><div class="panel modal-box" id="modalBox"></div></div>
`;

/** All HTML/CSS interface: menus, deployment, HUD, tactical maps. Reads simulation state; never mutates it directly. */
export { drawMark, MARK_GLYPH };

export class UI {
  private root = $('ui');
  private m: Match | null = null;
  private depMap!: MapView;
  private trail = new WalkingTrail();
  private bigMap!: MapView;
  private slow = 0;
  private mapT = 0;
  private objChips: HTMLElement[] = [];
  private objMarks: HudMarker[] = [];
  private solMarks = new Map<Soldier, HudMarker>();
  private ordMark!: HudMarker;
  private cpips: HudMarker[] = [];
  private readonly reports = new NearbyReports();
  private dmgEls: { el: HTMLElement; t: number; x: number; z: number }[] = [];
  private hitT = 0;
  private toastT = 0;
  private vig = 0;
  private radSel = -1;
  private radX = 0; private radY = 0;
  private v3 = new THREE.Vector3();
  private modalKind = '';
  journal?: ReturnType<typeof mountJournal>;
  trainingMap?: ReturnType<typeof mountTraining>;
  private rack=new ArsenalPicker();
  private abilityPicker=new AbilityPicker();
  private abilityHUD:AbilityHUD;
  private radial:HTMLElement;
  expeditionAbilities(pc?:PlayerController,root?:HTMLElement) {
    this.abilityHUD.expedition(this.game,pc,root);
    const target=pc && root ? root : this.root;
    if (this.radial.parentElement!==target) target.append(this.radial);
    if (!pc && this.radialOpen) this.setRadial(false);
  }
  private readonly squadHUD: SquadHUD;
  private rackFromHunts=false;
  get onAtlas(){return this.modalKind==='realm'}
  get storyOpen(){return this.modalKind==='story'}
  get trainingOpen(){return this.modalKind==='training'}
  get workshopOpen(){return this.modalKind==='workshop'}
  get mechOpen(){return this.modalKind==='mech'||this.modalKind==='mechBattles'}
  private browser!: ContentBrowser;
  private packages!: PackagesUI;
  readonly ops: OpsUI;
  readonly story: StoryPanel;
  private saveMsg = '';
  private train: Record<string, boolean> = {};
  private fxMarks: HudMarker[] = [];
  private noteT = 0;
  mapOpen = false;
  command!: CommandUI;
  scoreOpen = false;
  radialOpen = false;

  readonly shop:MatchShop;
  constructor(private game: Game) {
    this.root.innerHTML = TEMPLATE;
    this.abilityHUD=new AbilityHUD($('hud'));
    this.radial=$('radial');
    this.squadHUD=new SquadHUD($('squad'));
    this.shop=new MatchShop(game);
    if (game.returnsToCamp) {
      this.root.querySelector('[data-act="dep-menu"]')!.textContent = 'WARCAMP';
      this.root.querySelector('#pause [data-act="quit"] span')!.textContent = 'Return to Warcamp';
    }
    this.depMap = new MapView($<HTMLCanvasElement>('depMap'), game.mapBase);
    this.bigMap = new MapView($<HTMLCanvasElement>('bigMap'), game.mapBase);
    this.depMap.onPick = (kind, key) => { if (kind === 'spawn') { game.choice.spawn = key; game.audio.uiClick(); this.slow = 0; } };
    this.depMap.onContext = (hit,_event,right) => {
      const m=this.m;
      if (!m || m.opts.training) return;
      if (right) this.trail.clear();
      else {
        const o=m.objectives[hit.obj];
        this.trail.set(m.player.team, o && m.known(o,m.player.team) ? o.def : {x:hit.x,z:hit.z,name:'Waypoint'});
      }
      game.audio.uiClick();
      this.slow=0;
    };
    this.bigMap.onPick = (kind, _key, idx) => { if (kind === 'obj') { game.orderObjective(idx); game.audio.uiClick(); } };
    this.command = new CommandUI(game, this.root);
    this.ops = new OpsUI(game, this.root);
    this.story = new StoryPanel(game);
    this.browser = new ContentBrowser(game, this.root, (s) => this.ops.scImg(s), (id) => this.ops.openOp(id));
    this.packages = new PackagesUI(game, this.root);
    this.command.attachTactical(this.bigMap);
    for (const [id, cv] of [['big', 'bigMap'], ['cmd', 'cmdMap']]) $(cv).addEventListener('mousemove', (e) => this.command.hoverRef(id, e));
    this.root.addEventListener('change', (e) => { const el = e.target as HTMLElement; if (el.dataset && el.dataset.chg) this.command.change(el); });
    this.root.addEventListener('change',e=>{
      const el=e.target;
      if(el instanceof HTMLSelectElement && el.hasAttribute('data-rack-family')){
        this.rackCommand('family-'+el.value);
        $('modalBox').querySelector<HTMLSelectElement>('[data-rack-family]')?.focus({preventScroll:true});
      }
    });
    // compass strip
    const strip = $('compassStrip');
    const names: Record<number, string> = { 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'SW', 270: 'W', 315: 'NW' };
    let html = '';
    for (let d = -180; d <= 540; d += 15) {
      const n = ((d % 360) + 360) % 360;
      html += `<span class="${n % 90 === 0 ? 'card4' : ''}" style="left:${(d + 180) * 4}px">${names[n] ?? n}</span>`;
    }
    strip.innerHTML = html;
    for (let i = 0; i < 4; i++) { const el = document.createElement('div'); el.className = 'dmgi'; $('dmg').appendChild(el); this.dmgEls.push({ el, t: 0, x: 0, z: 0 }); }
    $('radItems').innerHTML = RADIAL.map((r, i) => {
      const a = (i / RADIAL.length) * Math.PI * 2 - Math.PI / 2;
      return `<div class="it" style="left:${Math.cos(a) * 118}px;top:${Math.sin(a) * 118}px"><b>${r.icon}</b>${r.label}</div>`;
    }).join('');
    this.root.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest('[data-act]') as HTMLElement | null;
      if (!b) return;
      game.audio.uiClick();
      this.action(b.dataset.act!, b);
    });
    this.root.addEventListener('mouseover', (e) => {
      const b = (e.target as HTMLElement).closest('button');
      if (b && !(b as HTMLButtonElement).disabled && (e as MouseEvent).relatedTarget && !b.contains((e as MouseEvent).relatedTarget as Node)) game.audio.uiHover();
    });
    $('deployBtn').addEventListener('click', () => { game.audio.uiClick(); game.deploy(); });
    $('modal').addEventListener('click', (e) => {
      if(e.target===$('modal')){
        if(this.modalKind==='field-emotes')game.resume();
        else this.closeModal();
      }
    });
    this.menuFoot();
  }

  // ---------------------------------------------------------------- screens

  screen(name: 'loading' | 'menu' | 'deploy' | 'results' | 'command' | 'none') {
    for (const id of ['loading', 'menu', 'deploy', 'results']) $(id).classList.toggle('show', id === name);
    this.command.show(name === 'command');
    if (name === 'menu') this.menuFoot();
  }
  hud(on: boolean) { $('hud').classList.toggle('show', on); if (!on) { $('downed').classList.remove('show'); this.setRadial(false); this.setScoreboard(false); } }
  setLoading(f: number, text: string) { $('loadBar').style.width = `${Math.round(f * 100)}%`; setText($('loadText'), text); }
  setPause(on: boolean) {
    if(on&&this.game.frost){
      const quit=$('pause').querySelector<HTMLButtonElement>('[data-act=quit]')!;
      delete quit.dataset.unsaved;
      quit.querySelector('span')!.textContent='Save expedition & leave';
    }
    $('trainingReturn').classList.toggle('hidden', !this.m?.opts.training);
    const field=this.game.storyField;
    $('storyPause').hidden=!field;
    if(on&&field)$('storyPause').textContent='The Ninth Bell · '+this.story.selected+' · '+field.objective;
    $('pause').classList.toggle('show', on);
    if (!on) this.closeModal();
  }
  clickHint(on: boolean) { $('clickhint').classList.toggle('show', on); }
  setMap(on: boolean) { this.mapOpen = on; $('mapOverlay').classList.toggle('show', on); this.mapT = 0; }
  setScoreboard(on: boolean) { this.scoreOpen = on; $('scoreboard').classList.toggle('show', on); if (on && this.m) this.drawScoreboard($('scoreboard'), this.m, 99); }

  private layerImgs = new Map<string, string>();
  private layerIds = new Map<string, string>();
  /** Layer previews are drawn once per map and layer. */
  private layerImg(md: MapDef, layer: MapLayer) {
    const l = previewLayout(md, layer, this.game.battle.mode, this.game.choice.team);
    const key = md.id + '|' + md.name + '|' + JSON.stringify(l);
    let u = this.layerImgs.get(key);
    if (!u) {
      const id = 'lk' + this.layerImgs.size, img = new Image();
      u = layerPreview(null, md, l); this.layerImgs.set(key, u);
      // the terrain picture arrives a moment later; swap it in without redrawing the dialog
      img.onload = () => { const done = layerPreview(img, md, l); this.layerImgs.set(key, done); document.querySelectorAll<HTMLImageElement>(`img[data-lk="${id}"]`).forEach((i) => { i.src = done; }); };
      img.src = mapPreview(md, md.id==='custom' ? 'custom:'+md.name : md.id, 132, false);
      this.layerIds.set(key, id);
    }
    return `${u}" data-lk="${this.layerIds.get(key)}`;
  }
  /** Reflect infantry-only layouts and light/heavy vehicle substitutions in the setup screen. */
  private bays(md: MapDef, b: BattleConfig, team:number) {
    const layer=layersFor(md).find(l=>l.id===b.layer);
    if (!b.vehicles || b.mode==='skirmish'||b.mode==='skyfall') return [];
    const bays=md.vehicles.map(type=>({team,type}));
    return layer ? layerSpawns(bays,layer) : bays;
  }
  /** One side of the Custom Battle matchup: faction, its battlegroups as cards, and what the chosen one brings. */
  private sidePicker(md: MapDef, b: BattleConfig, fp: [FactionId, FactionId], side: number) {
    const F = FACTIONS[fp[side]], bgs = (b.battlegroups ?? ['combined', 'combined']) as [string, string];
    const cur = bgFor(bgs[side], F.id);
    const chips = FACTION_IDS.map((id) => `<button data-act="bfac" data-side="${side}" data-v="${id}" class="${fp[side] === id ? 'on' : ''}" style="--fc:${FACTIONS[id].css}" title="${esc(factionName(id) + ': ' + FACTIONS[id].motto)}">${insigniaSvg(FACTIONS[id], 14)}${FACTIONS[id].short}</button>`).join('');
    const bays = this.bays(md,b,side);
    const card = (id: string) => {
      const g = BATTLEGROUPS[id as keyof typeof BATTLEGROUPS], val = forceValue(battlegroupSpawns(bays, side ? [BATTLEGROUPS.combined, g] : [g, BATTLEGROUPS.combined]), side);
      return `<button class="bgcard ${cur.id === id ? 'on' : ''} ${g.faction ? 'sig' : ''}" data-act="bbg" data-side="${side}" data-v="${id}" title="${esc(g.desc)}">${g.faction ? insigniaSvg(FACTIONS[g.faction], 14) : ''}<b>${esc(g.name)}</b>${g.faction ? '<em>signature</em>' : ''}<span class="bgmeter"><i style="width:${Math.min(100, val * 1.6)}%"></i></span><small>armour ${val} · tickets ×${g.tickets}</small></button>`;
    };
    // what the squads are made of, over the three squad patterns
    const roles: Record<string, number> = {};
    for (const t of cur.templates) for (const c of t) roles[c] = (roles[c] ?? 0) + 1;
    const total = cur.templates.reduce((a, t) => a + t.length, 0);
    const mix = Object.entries(roles).filter(([c]) => c !== 'leader').sort((a, z) => z[1] - a[1]).slice(0, 5).map(([c, n]) => `<span>${CLASSES[c as ClassId].name} ${Math.round((n / total) * 100)}%</span>`).join('');
    const extras = [cur.cargo !== 1 ? `supply loads ×${cur.cargo}` : '', cur.fobBonus ? `outposts start with +${cur.fobBonus} supplies` : ''].filter(Boolean).join(' · ');
    return `<div class="sidecol" style="--fc:${F.css}"><div class="sidehead">${insigniaSvg(F, 30)}<div><b>${esc(factionName(fp[side]))}</b><i>${esc(F.motto)}</i></div><em>${side ? 'East' : 'West'}</em></div>
      <div class="seg wrap facs">${chips}</div><p class="bdesc small">${esc(F.description)}</p>
      <div class="bgcards">${battlegroupsFor(F.id).sort((x, z) => +!!BATTLEGROUPS[z].faction - +!!BATTLEGROUPS[x].faction).map(card).join('')}</div>
      <div class="bgdetail"><b>${esc(cur.name)}</b>${cur.doctrine ? `<i>“${esc(cur.doctrine)}”</i>` : ''}<p>${esc(cur.desc)}</p><div class="mix">${mix}</div><p class="small">${this.bgNote(md, b, bgs.map((x, i) => bgFor(x, fp[i]).id) as [string, string], side)}${extras ? ' · ' + extras : ''}</p></div></div>`;
  }

  /** The middle of the matchup: armour and reinforcements of the two sides, side by side. */
  private matchup(md: MapDef, b: BattleConfig, fp: [FactionId, FactionId]) {
    const bgs = (b.battlegroups ?? ['combined', 'combined']) as [string, string];
    const G = [bgFor(bgs[0], fp[0]), bgFor(bgs[1], fp[1])] as [Battlegroup, Battlegroup];
    const bays = [0, 1].flatMap((team) => this.bays(md,b,team));
    const out = battlegroupSpawns(bays, G), arm = [forceValue(out, 0), forceValue(out, 1)];
    const base = this.baseTickets(md,b);
    const tk = G.map(g => b.respawn ? Math.round(base * g.tickets) : 0);
    const bar = (a: number, z: number, label: string) => { const p = a + z ? Math.round((a / (a + z)) * 100) : 50; return `<div class="vsrow"><span>${a}</span><div class="vsbar"><i style="width:${p}%;background:${FACTIONS[fp[0]].css}"></i><i style="width:${100 - p}%;background:${FACTIONS[fp[1]].css}"></i></div><span>${z}</span><small>${label}</small></div>`; };
    return `<div class="vs"><b>VS</b>${bar(arm[0], arm[1], 'armour value')}${b.respawn ? bar(tk[0], tk[1], 'tickets') : ''}<small class="vsnote">Lighter forces get more tickets to make up for less armour.</small></div>`;
  }

  private bgNote(md: MapDef, b: BattleConfig, bgs: [string, string], side: number) {
    const bays = this.bays(md,b,side);
    const out = battlegroupSpawns(bays, [bgOf(bgs[0]), bgOf(bgs[1])]);
    const count: Record<string, number> = {};
    for (const s of out) count[s.type] = (count[s.type] ?? 0) + 1;
    const names: Record<string, string> = { rover: 'transport', apc: 'armoured carrier', truck: 'supply truck', atv: 'quad', medic: 'medical transport', tank: 'tank', heli: 'helicopter', boat: 'boat' };
    const g = bgOf(bgs[side]);
    const fleet = Object.entries(count).map(([type,n]) => {
      const label = names[type];
      if (!label) return esc(type);
      return `<span title="${label}"><img loading="lazy" src="./fleet/${type}.webp" alt="${label}">×${n}</span>`;
    }).join('');
    return `${fleet ? '<span class="motorpool">'+fleet+'</span>':'No vehicles'} (value ${forceValue(out, side)}) · tickets ×${g.tickets}${g.cargo !== 1 ? ` · cargo ×${g.cargo}` : ''}.`;
  }

  private baseTickets(md:MapDef,b:BattleConfig) {
    const layer = layersFor(md).find(l=>l.id===b.layer);
    const tickets = Math.round(b.tickets * scaleFor(b.teamSize).ticketMul);
    return layer?.tickets ? Math.max(10,Math.round(tickets * layer.tickets)) : tickets;
  }
  /** What is known about this battle size on this device: only real, on-screen benchmark runs count. */
  private sizeNote(size: number) {
    const plan = scaleFor(size), suite = loadSuites()[this.game.gr.backend]?.current;
    const a = sizeAdvice(size, suite?.runs ?? []);
    const col = a.status === 'recommended' ? '#86e07f' : a.status === 'too-slow' ? '#ff8a6a' : 'var(--amber)';
    const tag = a.status === 'recommended' ? 'RECOMMENDED HERE' : a.status === 'playable' ? 'PLAYABLE HERE' : a.status === 'too-slow' ? 'TOO SLOW HERE' : plan.experimental ? '⚑ EXPERIMENTAL' : '';
    const scaleBits = plan.experimental ? ` ${plan.label} battles use squads of ${plan.squadSize}, ${plan.ticketMul}× tickets, extra transports and a reduced thinking rate for soldiers far from you.` : size <= 6 ? ' Skirmishes field one vehicle of each kind.' : '';
    if (!tag && !scaleBits) return '';
    return `<p class="bdesc">${tag ? `<b style="color:${col}">${tag}</b> · ` : ''}${esc(a.note)}${scaleBits}</p>`;
  }

  menuNotes() {
    const c = this.game.compat, el = document.getElementById('menuNotes');
    if (!el) return;
    if (this.game.input.touchMode && c.level !== 'unsupported') {
      el.textContent = 'Left thumb to move  ·  Swipe on the right to look  ·  Tap the map for squad orders';
      el.classList.add('show');
      return;
    }
    el.innerHTML = c.notes.length ? `<b>${c.level === 'unsupported' ? 'NOT SUPPORTED ON THIS DEVICE' : 'ABOUT THIS DEVICE'}</b>${c.notes.slice(0, 2).map((n) => `<span>${esc(n)}</span>`).join('')}${c.notes.length > 2 ? '<span>More under About &amp; Data.</span>' : ''}` : '';
    el.classList.toggle('show', c.notes.length > 0);
    el.classList.toggle('bad', c.level === 'unsupported');
  }
  private menuFoot() {
    this.story.updateLabels();
    const st = this.game.settings.stats;
    $('menuFoot').innerHTML = `Renderer <b>${this.game.gr.backend}</b> · Quality <b>${this.game.settings.data.quality}</b><br>Rank <b>${rankOf(this.game.career.data.xp).name}</b> · Matches <b>${st.matches}</b> · Wins <b>${st.wins}</b> · Kills <b>${st.kills}</b><br>Version <b>${VERSION}</b> · ${VERSION_NAME} · single-player vs AI`;
    const r = this.game.recommended(), rm = this.game.resolveMap(r.map);
    const qs = document.getElementById('quickSub');
    if (qs) qs.textContent = `${rm?.name ?? 'Battlefield'} · ${MODES[r.mode].name} · ${r.teamSize} v ${r.teamSize} · ${DIFFICULTY[r.difficulty].name}`;
  }

  emoteInput(code:string) {
    if(this.modalKind!=='field-emotes')return false;
    fieldWheelKey(this.game,$('modalBox'),code);
    return true;
  }
  packInput(code: string) {
    if (this.modalKind !== 'pack') return false;
    if (code === 'KeyV' || code === 'BracketRight') {
      $('modalBox').querySelector<HTMLButtonElement>(code === 'KeyV' ? '[data-pack=camera]' : '[data-pack=shoulder]')?.click();
      return true;
    }
    if (code === 'Backspace' || code === 'Escape' || code === 'KeyC') {
      this.closeModal(); this.game.resume(); return true;
    }
    const buttons = Array.from($('modalBox').querySelectorAll<HTMLButtonElement>('button:not(:disabled)'));
    const i = buttons.findIndex(b => b === document.activeElement);
    if (code === 'Space' || code === 'KeyE') buttons[i]?.click();
    else if (['KeyW','KeyS','KeyA','KeyD','ArrowDown','ArrowUp','ArrowLeft','ArrowRight','Tab'].includes(code)) {
      const step = ['KeyW','KeyA','ArrowUp','ArrowLeft'].includes(code) ? -1 : 1;
      buttons[(i + step + buttons.length) % buttons.length]?.focus();
    }
    return true;
  }

  private fields = new BattlefieldPicker();
  readonly iron=new IronBrief();
  private readonly night=new NightBrief();
  readonly mech=new MechFitting();
  readonly mechBattles=new MechBattles();
  private highlights=new Highlights();
  private realm=new RealmUI();
  readonly hunts=new HuntsUI();
  readonly frontiers=new FrontierPanel();
  readonly lodge=new FrontierLodge();
  private frontierHUD?:FrontierHUD;
  private zombieHUD?:ZombieHUD;
  private frostPanel=new FrostfallPanel();
  frostKey(code:string){
    return this.frostPanel.key(this.game,code,this.modalKind);
  }
  frostResults(){
    this.frostPanel.results(this.game,$('results'));
    this.game.honors.attachReplay();
  }
  readonly workshop=new WorkshopUI();
  private huntHUD?:HuntHUD;
  private packNote = '';
  private action(act: string, el: HTMLElement) {
    const g = this.game;
    if(act.startsWith('frost-'))return this.frostPanel.act(g,act,el);
    if(act.startsWith('iron-'))return this.iron.act(g,act,el.dataset.v??'');
    if(act.startsWith('night-'))return this.night.act(g,act,el.dataset.v);
    if(act==='mech-fit')return this.mech.open(g);
    if(act==='mech-battles')return this.mechBattles.open(g);
    if(act.startsWith('realm'))return this.realm.action(g,act,el.dataset.v??'');
    if(act.startsWith('hunt-'))return this.hunts.action(g,act,el.dataset.v??'');
    if(act.startsWith('frontier-'))return this.frontiers.action(g,act,el.dataset.v??'');
    if(act.startsWith('lodge-')){
      if(g.state==='results')g.quit();
      if(g.state==='menu')this.lodge.action(g,act,el.dataset.v??'');
      return;
    }
    if(act.startsWith('work-'))return this.workshop.action(g,act,el.dataset.v??'');
    switch (act) {
      case 'perspective':
        g.pc?.setPerspective(el.dataset.v === 'third');
        this.updatePerspective();
        break;
      case 'field-shop': this.shop.show(); break;
      case 'stitch-open':
        if(g.state==='results')g.quit();
        g.camp?.visitStitches(el.dataset.v);
        break;
      case 'skin-open':
        if(g.state==='results')g.quit();
        g.camp?.visitSkins(el.dataset.v);
        break;
      case 'locker':
        if(g.state==='results'&&g.frost)g.locker.open('records',undefined,false,{selected:'frostfall'});
        else g.locker.open(g.state==='results'?'records':'inventory');
        break;
      case 'pack-back': this.closeModal(); g.resume(); break;
      case 'pack': this.openModal('pack'); break;
      case 'field-pose': if(this.modalKind==='field-emotes')performEquipped(g);break;
      case 'packed': {
        const m = g.match!, p = m.player, pc = g.pc!, tag = el.dataset.pack!;
        if(tag==='emotes'){this.openModal('field-emotes');break;}
        const item = el.dataset.item as import('../sim/Match').Supply;
        if(tag==='locker'){
          void withLockerLock(()=>{
            if(m!==g.match||this.modalKind!=='pack'||!el.isConnected)return;
            this.packNote=g.lootView?.use(el.dataset.item as import('../loot/Types').Supply)??'Unavailable';
            this.openModal('pack');
          });
          break;
        }
        if (tag === 'wave' || tag === 'point' || tag === 'cheer' || tag === 'signal') {
          stopCelebration(p);
          g.audio.whistle();
          p.gesture = tag; p.gestureUntil = m.time + 2;
          for (const t of m.squad) if (t !== p && t.state === 'alive' && !t.vehicle && !t.celebration &&
              t.gestureUntil<=m.time && p.dist2(t) < 225) {
            t.gesture = 'wave'; t.gestureUntil = m.time + 2.6;
          }
          this.closeModal(); g.resume(); break;
        }
        if (tag === 'camera') pc.setPerspective(!pc.thirdPerson);
        if (tag === 'shoulder') { pc.setPerspective(true); pc.shoulder *= -1; }
        if (tag === 'slot') p.preferredSlot = Number(el.dataset.item);
        if(tag==='take' || tag==='drop' || tag==='share') g.audio.resupply();
        this.packNote = tag === 'share' || tag === 'drop' || tag === 'take' ? m.transfer(p,item,tag) :
          tag === 'slot' ? 'Starting slot saved for this battle' : 'Camera updated';
        g.audio.switchWeapon();
        this.openModal('pack');
        break;
      }
      case 'play': g.quickPlay(); break;
      case 'highlights':if(g.state==='results'&&this.highlights.frames.length)this.openModal('highlights');break;
      case 'cinema': g.watchFilm();break;
      case 'lists':this.openModal('lists');break;
      case 'rotate':{
        const ramp=($('rotateRamp') as HTMLInputElement).checked,signature=($('rotateGroups') as HTMLInputElement).checked;
        this.closeModal();
        const list = Number(el.dataset.v);
        g.playRotation({list,round:0,start:[tourIndex,trenchIndex,skyfallIndex].includes(list) ? 0 : Math.floor(Math.random()*100000),ramp,signature});break;
      }
      case 'nextRound':if(g.rotation)g.playRotation({...g.rotation,round:g.rotation.round+1});break;
      case 'battle': this.openModal('battle'); break;
      case 'bench': this.closeModal(); g.startBench(g.battle.teamSize); break;
      case 'benchsuite': this.closeModal(); g.startSuite(); break;
      case 'suitecopy': try { void navigator.clipboard?.writeText(JSON.stringify(g.suiteResult ?? loadSuites(), null, 2)); el.textContent = 'COPIED'; } catch { el.textContent = 'CLIPBOARD BLOCKED'; } break;
      case 'benchcopy': try { void navigator.clipboard?.writeText(JSON.stringify(g.benchResult, null, 2)); el.textContent = 'COPIED'; } catch { el.textContent = 'CLIPBOARD BLOCKED'; } break;
      case 'bpreset': { if (el.dataset.v !== 'custom') { applyPreset(g.battle, el.dataset.v as PresetId); g.saveBattle(); } this.openModal('battle'); break; }
      case 'map-scroll':
        $('modalBox').querySelector<HTMLElement>('.maps')!.scrollBy({left:Number(el.dataset.v)*Math.max(140,el.parentElement!.clientWidth-145)});
        break;
      case 'map-filter':
        this.fields.filter=el.dataset.v!;
        this.openModal('battle');
        $('modalBox').querySelector<HTMLElement>('.fieldTabs [aria-pressed=true]')?.focus({preventScroll:true});
        break;
      case 'map-expedition': {
        const mode=el.dataset.v as keyof typeof OPERATIONS;
        Object.assign(this.frontiers.order,{map:g.battle.map,mode,commission:undefined});
        this.openModal('frontier');
        break;
      }
      case 'map-setup': {
        const b=g.battle, setup=suggestedSettings(b.map,b.mode,g.settings.data.quality==='low');
        Object.assign(b,setup);
        g.saveBattle(); this.openModal('battle');
        this.note(`${MODES[setup.mode].name} · ${setup.teamSize} v ${setup.teamSize} ready`);
        break;
      }
      case 'bset': {
        const b=g.battle, k=el.dataset.k as keyof BattleConfig, raw=el.dataset.v!;
        if (k==='map') {
          const chosen=g.resolveMap(raw);
          if (this.fields.filter==='skyfall' && b.mode!=='skyfall' && skyfallFields.includes(raw)) Object.assign(b,skyfallPreset());
          if (chosen) selectField(b, raw, chosen);
        } else {
          const cur=b[k];
          const toggle=typeof cur==='boolean'||['destruction','fuel','morale','hazards','wildlife'].includes(k);
          Object.assign(b,{[k]:typeof cur==='number'?Number(raw):toggle?raw==='1':raw});
          if (k==='mode' && raw==='skyfall') {
            Object.assign(b,skyfallPreset());
            if (skyfallFields.includes(b.map)) this.fields.filter='skyfall';
          } else if (k==='mode' && this.fields.filter==='skyfall') this.fields.filter='all';
          if (k==='mode' && colossusMode(raw) && b.map!=='titans-reach') {
            Object.assign(b,{map:'titans-reach'},suggestedSettings('titans-reach',b.mode,g.settings.data.quality==='low'));
            this.fields.filter='all';
          }
          if (k==='mode' && raw==='siege' && !g.resolveMap(b.map)?.props.some(p=>p.k==='gatehouse')) {
            selectField(b,'oakheart',MAPS.oakheart);
            this.fields.filter='all';
          }
        }
        const d=g.resolveMap(b.map);
        if (d) {
          if (!d.weather.allowed.includes(b.weather)) b.weather=d.weather.default;
          checkLayout(b,d);
        }
        g.saveBattle(); this.openModal('battle');
        break;
      }
      case 'breset': g.battle = { ...DEFAULT_BATTLE }; this.fields.filter='all'; g.saveBattle(); this.openModal('battle'); break;
      case 'bstart': this.closeModal(); g.startMatch(false, true); break;
      case 'blayer': { const md = g.resolveMap(g.battle.map); g.battle.layer = el.dataset.v === 'standard' ? '' : el.dataset.v!; const l = md && layersFor(md).find((q) => q.id === el.dataset.v); if (l?.battlegroups) g.battle.battlegroups = [...l.battlegroups]; if (l?.time) g.battle.time = l.time; if (l?.weather && md!.weather.allowed.includes(l.weather)) g.battle.weather = l.weather; g.saveBattle(); this.openModal('battle'); break; }
      case 'bfac': {
        // a side can be any faction; picking the other side's faction swaps the two rather than mirroring them
        const side = Number(el.dataset.side), f = factionPair(g.battle.factions), want = el.dataset.v as FactionId;
        if (f[1 - side] === want) f[1 - side] = f[side];
        f[side] = want; g.battle.factions = [f[0], f[1]];
        const bgs = [...(g.battle.battlegroups ?? ['combined', 'combined'])] as [string, string];
        g.battle.battlegroups = [bgFor(bgs[0], f[0]).id, bgFor(bgs[1], f[1]).id];
        g.saveBattle(); this.openModal('battle'); break;
      }
      case 'bbg': { const bg = [...(g.battle.battlegroups ?? ['combined', 'combined'])] as [string, string]; bg[Number(el.dataset.side)] = el.dataset.v!; g.battle.battlegroups = bg; g.saveBattle(); this.openModal('battle'); break; }
      case 'bcopy': { const txt = JSON.stringify(g.battle); try { void navigator.clipboard?.writeText(txt); } catch { /* clipboard blocked */ } el.textContent = 'COPIED'; break; }
      case 'spectate': g.setSpectate(true); break;
      case 'spec-back': g.setSpectate(false); break;
      case 'spec-prev': g.spectateNext(-1); break;
      case 'spec-next': g.spectateNext(1); break;
      case 'fullscreen': {
        if (document.fullscreenElement) void document.exitFullscreen().catch(()=>{});
        else if (g.touch) void g.touch.fullscreen();
        else void document.documentElement.requestFullscreen?.().catch(()=>this.note('Fullscreen unavailable'));
        break;
      }
      case 'resetCareer':
        if (!el.dataset.sure && (g.career.laurels || g.career.data.regalia.owned.length || g.career.data.celebrations.owned.length || g.career.data.stitchPurchases?.length)) {
          el.dataset.sure='1';
          el.textContent='Click again to erase career, Laurels, purchased armour and celebrations';
          break;
        }
        if(!syncStitches().saved||!g.career.reset()){
          this.note('Could not reset the saved career. Check storage or reload.'); break;
        }
        g.settings.resetStats(); this.openModal('stats');
        if(!syncStitches().saved)this.note('Career reset. Reload to finish updating armour fittings.');
        break;
      case 'training': this.openModal('training'); break;
      case 'training-case': this.openModal('training', { medalCase: true }); break;
      case 'training-return': {
        const group = g.drill?.drill.group;
        g.quit();
        this.openModal('training', { group });
        break;
      }
      case 'drill': this.closeModal(); g.startTraining(el.dataset.v || undefined); break;
      case 'freeTrain': this.closeModal(); g.drill = null; g.startMatch(true); break;
      case 'story': case 'settings': case 'journal': case 'stats': case 'class': case 'custom': case 'about': case 'ops': case 'scen': case 'browse': case 'packages': this.openModal(act); break;
      case 'saveExport': {
        syncStitches();
        const blob = new Blob([exportSaves()], { type: 'application/json' }), a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = `frontline-save-${new Date().toISOString().slice(0, 10)}.json`; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
        break;
      }
      case 'saveImport': {
        const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
        inp.onchange = () => { const f = inp.files?.[0]; if (!f) return; void f.text().then((t) => { const r = importSaves(t); this.saveMsg = r.ok ? `Restored ${r.count} saved item${r.count === 1 ? '' : 's'}. Reloading…` : r.error ?? 'Import failed.'; this.openModal('about'); if (r.ok) setTimeout(() => location.reload(), 900); }); };
        inp.click();
        break;
      }
      case 'saveClear': if (el.dataset.sure) { clearSaves(); this.saveMsg = 'All saved data deleted. Reloading…'; this.openModal('about'); setTimeout(() => location.reload(), 900); } else { el.dataset.sure = '1'; el.textContent = 'CLICK AGAIN TO DELETE EVERYTHING'; el.style.borderColor = 'var(--enemy)'; el.style.color = 'var(--enemy)'; } break;
      case 'editor': this.closeModal(); void g.openEditor(); break;
      case 'look': {
        const key=el.dataset.k as keyof typeof COSMETICS;
        const changed=key==='celebration'?g.career.equipCelebration(CLASS_CHARACTER[g.choice.cls],el.dataset.v!):g.career.setLook(key,el.dataset.v!);
        if(changed)this.openModal('custom');
        break;
      }
      case 'close': this.closeModal(); break;
      case 'dep-menu': case 'quit':
        if(g.frost&&g.state==='paused'&&g.frost.error&&!el.dataset.unsaved){
          g.frost.save();
          if(g.frost.error){
            el.dataset.unsaved='true';
            el.querySelector('span')!.textContent='Save failed · Leave without saving?';
            break;
          }
        }
        g.quit(); break;
      case 'brief-x': $('depBrief').classList.add('hidden'); break;
      case 'photo': g.openPhoto();break;
      case 'resume': g.resume(); break;
      case 'world-map': g.worldMap.open(); break;
      case 'again': g.restart(); break;
      case 'menu': g.quit(); break;
      case 'team': g.setTeam(Number(el.dataset.v)); break;
      case 'kits': this.openModal('kits'); break;
      case 'abilities':
        this.abilityPicker.act(el.dataset.v??'',g.choice.cls);
        g.pc?.abilities.invalidate();
        this.openModal('abilities');
        break;
      case 'arsenal':
        this.rackFromHunts=this.modalKind==='hunts';
        this.rack.reset(savedKit(g.choice.cls),this.rackFromHunts||!!(g.match?.hunt||g.match?.frontier));
        this.openModal('arsenal');
        break;
      case 'rack-back': this.openModal(this.rackFromHunts?'hunts':'kits'); break;
      case 'rack': this.rackCommand(el.dataset.v!); break;
      case 'kit-choice': {
        const cls=g.choice.cls, selected=el.dataset.v!;
        if(!saveKit(cls,selected)){
          setText($('kitStatus'),'Could not save. Check browser storage. Your previous choice stays active.');
          break;
        }
        this.slow=0;
        this.openModal('kits');
        setText($('kitStatus'),kitFor(cls,selected).title+' saved for your next deployment.');
        break;
      }
      case 'cls': g.choice.cls = el.dataset.v as ClassId; this.slow = 0; if (this.modalKind === 'class') this.openModal('class'); break;
      case 'spawn': g.choice.spawn = el.dataset.v!; this.slow = 0; break;
      case 'trail': {
        const match=this.m;
        if (!match) break;
        if (this.trail.target) this.trail.clear();
        else if (g.state==='deploy') {
          const spawn=match.spawnPoints(match.player.team,true).find(p=>p.key===g.choice.spawn);
          const target=spawn && nextLandmark(match,spawn);
          if(target)this.trail.set(match.player.team,target);
        }
        this.slow=this.mapT=0;
        break;
      }
      case 'q': g.settings.chooseQuality(el.dataset.v as Quality | 'auto'); this.openModal('settings'); break;
      case 'lod': g.settings.set('lod', el.dataset.v as LodMode); this.openModal('settings'); break;
      case 'dyntarget': g.settings.set('dynTarget', +(el.dataset.v ?? 60)); this.openModal('settings'); break;
      case 'tog': { const k = el.dataset.v as keyof SettingsData; g.settings.set(k, !g.settings.data[k] as never); this.openModal('settings'); break; }
      case 'reset': g.settings.reset(); this.openModal('settings'); break;
      case 'pal': g.settings.set('palette', el.dataset.v as never); this.openModal('settings'); break;
      case 'rehint': g.access.resetHints(); this.note('Tips will be shown again'); break;
      case 'keys': this.openModal('keys'); break;
      case 'keysReset': g.settings.set('binds', {}); this.openModal('keys'); break;
      case 'bind': {
        const action = el.dataset.v!;
        el.textContent = 'Press a key…'; el.classList.add('on');
        g.input.capture = (code) => { if (code !== 'Escape') g.settings.set('binds', rebind(g.settings.data.binds, action, code)); this.openModal('keys'); };
        break;
      }
    }
  }

  // ---------------------------------------------------------------- modals

  private rackCommand(cmd:string) {
    const cls=this.game.choice.cls;
    if(this.rack.act(cmd,cls,savedKit(cls)))this.slow=0;
    this.openModal('arsenal');
    const controls=$('modalBox').querySelectorAll<HTMLButtonElement>('[data-act="rack"]');
    const button=Array.from(controls).find(b=>b.dataset.v===cmd)??$('modalBox').querySelector<HTMLButtonElement>('.rack-items [aria-pressed=true]');
    button?.focus({preventScroll:true});
  }

  trainingReward(group: TrainingGroup) {
    showTrainingReward(this.game.trainProg, group);
  }

  openModal(kind: string, training?: { medalCase?: boolean; group?: TrainingGroup }) {
    this.journal?.dispose();
    this.journal = undefined;
    this.trainingMap?.dispose();
    this.trainingMap = undefined;
    this.mech.close();
    this.story.stopFilm();
    if (kind !== 'battle') this.fields.close();
    if (kind !== this.modalKind) { $('modalBox').scrollTop = 0; this.packNote = ''; }
    $('modalBox').dataset.page = kind;
    if(this.modalKind!==kind&&(kind==='pack'||kind==='kits'))this.game.audio.pack();
    this.modalKind = kind;
    const g = this.game, d = g.settings.data, box = $('modalBox');
    if(kind==='frostfall'||kind==='frostChart'){
      if(kind==='frostfall'&&g.camp&&!g.camp.browsing)g.camp.open('command');
      $('modal').classList.add('show');
      this.frostPanel.open(g,box,kind==='frostChart');
      return;
    }
    if (kind === 'journal') {
      if (g.state === 'menu' && g.camp) g.input.unlock();
      $('modal').classList.add('show');
      // The modal can close or be replaced before the journal finishes downloading.
      const pending = {
        key: (code: string) => {
          if (code === 'Escape' || code === 'KeyC' || code === 'F1') this.closeModal();
        },
        dispose: () => box.replaceChildren(),
      };
      this.journal = pending;
      box.dataset.page = 'loading';
      box.innerHTML = '<p role="status">Opening the Field Journal…</p><button class="btn" data-act="close">Close</button>';
      void import('./journal/Journal').then(({mountJournal}) => {
        if (this.journal !== pending) return;
        box.dataset.page = 'journal';
        this.journal = mountJournal(box, g);
      }, () => {
        if (this.journal === pending) box.querySelector('p')!.textContent = 'The Field Journal could not load. Reload the game to try again.';
      });
      return;
    }
    if (kind === 'training') {
      if (g.state === 'menu' && g.camp && !g.camp.browsing) g.camp.open('command');
      $('modal').classList.add('show');
      this.trainingMap = mountTraining(box, g, characterLabel(CLASS_CHARACTER[g.choice.cls]).name, training?.medalCase, training?.group);
      return;
    }
    if(kind==='story'){
      // Direct links and returning battles also need somewhere to land on Close.
      if(g.state==='menu'&&g.camp&&!g.camp.browsing)g.camp.open('command');
      $('modal').classList.add('show');
      this.story.open(box);
      return;
    }
    if(kind==='mechBattles' || kind==='mech'){
      $('modal').classList.add('show');
      if(kind==='mech')this.mech.render(g,box);
      else this.mechBattles.render(g,box);
      return;
    }
    if(kind==='zombies'){
      if(g.state==='menu'&&g.camp&&!g.camp.browsing)g.camp.open('command');
      this.night.render(g,box);
      $('modal').classList.add('show');
      return;
    }
    if(kind==='iron'){
      this.iron.render(g,box);
      $('modal').classList.add('show');
      return;
    }
    const head = (title:string) => panelHeading(kind,title);
    if(kind==='frontier'||kind==='frontierLodge'){
      if(kind==='frontier')this.frontiers.open(g,box);
      else box.innerHTML=this.lodge.render();
      $('modal').classList.add('show');
      return;
    }
    if(kind==='workshop'){
      box.innerHTML=this.workshop.render(g);
      $('modal').classList.add('show');
      this.workshop.bind(g,box);
      return;
    }
    if(kind==='hunts'){
      box.innerHTML=this.hunts.render(g);
      $('modal').classList.add('show');
      box.querySelector<HTMLButtonElement>('[data-act="hunt-pick"][aria-pressed=true]')?.focus({preventScroll:true});
      return;
    }
    if(kind==='arsenal'){
      const cls=g.choice.cls;
      box.innerHTML=head(CLASSES[cls].name+' · Arsenal')+
        '<div class="rack-open"><button class="ghost" data-act="rack-back">‹ '+(this.rackFromHunts?'Beast Hunts':'Field kits')+'</button><span>'+arsenal.length+' weapons · Saved per class</span></div>'+
        this.rack.render(savedKit(cls),false);
      $('modal').classList.add('show');
      box.querySelector<HTMLButtonElement>('.rack-items [aria-pressed=true]')?.focus({preventScroll:true});
      return;
    }
    if (kind==='abilities') {
      box.innerHTML=head(CLASSES[g.choice.cls].name+' · Abilities')+
        '<div class="rack-open"><button class="ghost" data-act="kits">‹ Field kits</button></div>'+
        this.abilityPicker.render(g.choice.cls,false,d.binds,d.touchAutoAbilities,!!g.touch);
      $('modal').classList.add('show');
      box.querySelector<HTMLButtonElement>('.ap-pins [aria-pressed=true]')?.focus({preventScroll:true});
      return;
    }
    if(kind==='kits'){
      const cls=g.choice.cls,active=savedKit(cls);
      const choices=classKits(cls).map(k=>stockKit(cls,k.id,active));
      const slots=kitSlots(active,!!(g.match?.hunt||g.match?.frontier));
      box.innerHTML=head(CLASSES[cls].name+' · Field kits')+
        `<div class="rack-open"><span><b>${active.title}</b><br>${slots.filter((id,i)=>i<2||id===active.melee).map(id=>WEAPONS[id].name).join(' · ')}</span><button class="btn" data-act="abilities">Abilities</button><button class="btn" data-act="arsenal">Arsenal · ${arsenal.length}</button></div>`+
        classMovement(cls)+
        '<p id="kitStatus" role="status">Changing kits keeps your melee and hunt selections.</p>'+
        '<div class="kitGrid">'+choices.map(k=>
        `<button data-act="kit-choice" data-v="${k.id}" aria-pressed="${active.id===k.id}">
           <b>${k.title}</b><span>${esc(k.description)}</span>
           <span class="kitItems">${kitSlots(k,!!(g.match?.hunt||g.match?.frontier)).map((s,i)=>'<span>'+(i+1)+' · '+esc(WEAPONS[s].name)+'</span>').join('')}</span>
           <small>${k.dressings} dressings · ${k.smoke} smoke</small>
           <strong>${active.id===k.id?'✓ Equipped next spawn':'Select kit'}</strong>
         </button>`).join('')+'</div>';
      $('modal').classList.add('show');
      box.querySelector<HTMLButtonElement>('[data-act=arsenal]')?.focus({preventScroll:true});
      return;
    }
    if(kind==='field-emotes') {
      $('pause').classList.remove('show');
      $('modal').classList.add('show');
      fieldWheel(g,box);
      return;
    }
    if (kind === 'pack') {
      const m = g.match!, p = m.player, pc = g.pc!;
      const skills=pc.abilities.slots(m);
      const button = (key:string, title:string, item = '', on = false) =>
        `<button class="ghost ${on ? 'selected' : ''}" data-act="packed" data-pack="${key}" data-item="${item}">${esc(title)}</button>`;
      const supplies = [['bandage','Bandages'],['smoke','Smoke'],['reserve','Reserve · 10 per pack']] as const;
        const stores=g.lootView?.supplies;
        const field=stores&&m.loot&&!m.loot.competitive?'<h3>Workshop supplies</h3>'+
          button('locker','Dressing ×'+stores.medical,'medical')+button('locker','Ammo ×'+stores.ammo,'ammo')+
          button('locker','Repair ×'+stores.repair,'repair'):'';
      box.innerHTML = head('Field Pack') +
        `<div class="pack-status" role="status">${esc(this.packNote || (g.touch ? 'Tap View while playing to switch perspectives.' : keyName(d.binds.KeyV ?? 'KeyV')+'  Camera  ·  '+keyName(d.binds.BracketRight ?? 'BracketRight')+'  Shoulder  ·  Backspace  Return'))}</div>

        <div class="pack-grid"><section><h3>Starting slot · next spawn</h3>
        ${p.slots.map((sl,i) => isFieldWeapon(sl.def.id)?'':button('slot', (i+1)+'  '+sl.def.name+'  ·  '+(arsenalItem(sl.def.id)?.slot==='melee'?'Melee':sl.ammo+'/'+sl.reserve),String(i),p.preferredSlot===i)).join('')}
        <h3>View · ${pc.thirdPerson ? 'Third person' : 'First person'}</h3>${button('camera',pc.thirdPerson ? 'Switch to first person' : 'Switch to third person')}${button('shoulder',pc.shoulder>0 ? 'Use left shoulder' : 'Use right shoulder')}</section>
          <section>${field}<h3>Supplies</h3>${supplies.map(([k,n])=>m.parcel(p,k)?button('take','Collect '+n,k):'').join('')}
        ${supplies.map(([k,n])=>`<div><span>${n} <b>×${m.stock(p,k)}</b></span>${button('share','Share',k)}${button('drop','Drop',k)}</div>`).join('')}
        <h3>Signal your squad</h3>${button('emotes','Emote wheel · '+celebrationName(equippedMove(g))+(g.touch?'':'  ['+(g.input.padActive?'View + ↑':keyName(d.binds.F2??'F2'))+']'))}
        ${button('wave','Wave')}${button('point','Point')}${button('cheer','Cheer')}${button('signal','Rally')}</section></div>
        <div class="pack-skills">${p.vehicle?'':skills.map(skill=>'<p class="bdesc"><b>'+skill.name+' · '+skill.cooldown+'s cooldown</b>  '+skill.description+'</p>').join('')}</div>
        ${m.squad.filter(s=>s.companion).map(s=>`<p class="prose"><b>${esc(s.name)} · ${s.ai?.trait ?? 'You'} · Bond ${s.companion!.bond}/100</b><br>${esc(s.companion!.bio)} · ${s.companion!.missions} missions · ${s.companion!.rescues} rescues · ${s.companion!.banners} captures</p>`).join('')}`;
      $('modal').classList.add('show');
      box.querySelector('button')?.focus({preventScroll:true});
      return;
    }
    if(kind==='highlights'){
      box.innerHTML=head('Match Highlights');
      this.highlights.open(box);
      $('modal').classList.add('show');return;
    }
    if(kind==='lists'){
      box.innerHTML=head('Playlists');
      playlists(box,r=>{this.closeModal();g.playRotation(r);});
      $('modal').classList.add('show');return;
    }
    if(kind==='realm'){
      box.innerHTML=this.realm.render();
      $('modal').classList.add('show');
      box.querySelector<HTMLSelectElement>('#realmGroup')?.addEventListener('change',e=>this.realm.action(g,'realm-group',(e.target as HTMLSelectElement).value));
      return;
    }
    if (kind === 'ops') return this.ops.renderOps();
    if (kind === 'scen') return this.ops.renderScen();
    if (kind === 'browse') { this.browser.render(); $('modal').classList.add('show'); return; }
    if (kind === 'packages') { this.packages.fresh(); this.packages.render(); $('modal').classList.add('show'); return; }
    if (kind === 'custom') {
      const c = g.career, L = {...c.data.look,celebration:c.celebrationFor(CLASS_CHARACTER[g.choice.cls])};
      const sw = (cols?: number[]) => (cols ? `<span style="display:inline-flex;margin-right:6px;vertical-align:-1px">${cols.map((x) => `<i style="width:9px;height:9px;background:#${x.toString(16).padStart(6, '0')}"></i>`).join('')}</span>` : '');
      box.innerHTML = head('Customize') + `<p class="bdesc">Everything here is cosmetic and changes nothing about how the game plays. Your uniform, headgear and pack are worn by you and shown on your squad; shoulder patches always keep the faction colour. Finishes apply from your next deployment.</p>`
        + nightReward(g.hollow,'custom')
        + (Object.keys(COSMETICS) as (keyof typeof COSMETICS)[]).map((slot) => `<h3 style="margin-top:12px">${COSMETICS[slot].title}</h3><div class="medals">${COSMETICS[slot].items.map((it) => {
          const ok = c.unlocked(slot, it.id), on = L[slot] === it.id;
          return `<div class="medal ${ok ? 'got' : ''}" ${ok ? `data-act="look" data-k="${slot}" data-v="${it.id}" style="cursor:pointer;${on ? 'outline:2px solid var(--amber)' : ''}"` : ''}><b>${sw(it.colors)}${it.name}</b><i>${on ? 'Equipped' : ok ? 'Available' : needText(it.need)}</i></div>`;
        }).join('')}</div>`).join('');
      $('modal').classList.add('show');
      return;
    }
    if (kind === 'keys') {
      const b = d.binds;
      box.innerHTML = head('Key Bindings') + `<p class="bdesc">Click an action, then press the key you want. If the key is already used, the two actions swap. Fire is the left mouse button and aim is the right; controllers use a fixed layout.</p>`
        + ACTIONS.map(([id, label]) => `<div class="srow"><label>${label}</label><div class="seg"><button data-act="bind" data-v="${id}" class="${b[id] ? 'on' : ''}">${keyName(b[id] ?? id)}</button></div></div>`).join('')
        + `<div style="display:flex;justify-content:space-between;margin-top:14px"><button class="ghost" data-act="settings">BACK TO SETTINGS</button><button class="ghost" data-act="keysReset">RESET ALL KEYS</button></div>`;
      $('modal').classList.add('show');
      return;
    }
    if (kind === 'settings') {
      const previous = box.querySelector<HTMLElement>('.settings-page:not([hidden])');
      const scroll = previous?.scrollTop ?? 0;
      const current = previous?.ariaLabel;
      const sl = (k: keyof SettingsData, label: string, min: number, max: number, step: number, fmt: (v: number) => string) =>
        `<div class="srow"><label for="opt-${k}">${label}</label><input id="opt-${k}" type="range" data-k="${k}" min="${min}" max="${max}" step="${step}" value="${d[k]}"><output>${fmt(d[k] as number)}</output></div>`;
      const pct = (v: number) => Math.round(v * 100) + '%';
      const graphicsRow = (label: string, act: string, choices: readonly string[], current: string) =>
        `<div class="srow"><label>${label}</label><div class="seg">${choices.map(v =>
          `<button data-act="${act}" data-v="${v}" aria-pressed="${v === current}" class="${v === current ? 'on' : ''}">${v}</button>`).join('')}</div></div>`;
      const tog = (k: keyof SettingsData, label: string) => `<div class="srow"><label for="opt-${k}">${label}</label><div class="seg"><button id="opt-${k}" data-act="tog" data-v="${k}" aria-pressed="${!!d[k]}" class="${d[k] ? 'on' : ''}">${d[k] ? 'On' : 'Off'}</button></div></div>`;
      const touchControls = sl('touchSens', 'Touch look speed', 0.3, 3, 0.05, (v) => v.toFixed(2))
        + tog('touchPinStances', 'Always show Lean and Prone <small>When off, tap Aim or Crouch to reveal them</small>');
      box.innerHTML = head('Settings') + `<h3>Controls</h3>` + (g.touch ? touchControls : sl('sens', 'Mouse sensitivity', 0.2, 3, 0.05, (v) => v.toFixed(2)))
        + tog('touchAutoAbilities', 'Auto abilities <small>' + (g.touch ? 'Tap any ready icon to use it early' : 'Use powers and signatures automatically. Key and controller shortcuts still work.') + '</small>')
        + sl('fov', 'Field of view', 60, 105, 1, (v) => v + '°') + sl('viewFov', 'First-person equipment FOV', 46, 70, 1, v => v + '°') + tog('invertY', 'Invert vertical look') + tog('toggleAim', 'Aim: press once instead of holding') + tog('toggleSprint', 'Sprint: press once instead of holding') + tog('toggleCrouch', 'Crouch: press once instead of holding')
        + sl('padSens', 'Controller look speed', 0.3, 2.5, 0.05, (v) => v.toFixed(2)) + (g.touch ? sl('sens', 'Mouse sensitivity', 0.2, 3, 0.05, (v) => v.toFixed(2)) : '') + `<div class="srow"><label>Keyboard</label><div class="seg"><button data-act="keys">Change key bindings</button></div></div>`
        + `<h3 style="margin-top:14px">Audio</h3>` + sl('master', 'Master volume', 0, 1, 0.01, pct) + sl('sfx', 'Weapons and effects', 0, 1, 0.01, pct) + sl('footsteps', 'Footsteps', 0, 1, 0.01, pct) + sl('ambient', 'Ambience', 0, 1, 0.01, pct) + sl('music', 'Music', 0, 1, 0.01, pct) + sl('ui', 'Interface', 0, 1, 0.01, pct) + sl('radio', 'Radio chatter', 0, 1, 0.01, pct)
        + `<h3 style="margin-top:14px">Graphics</h3><p class="bdesc">${esc(g.compat.summary)}<br>Recommended <b>${g.compat.quality.toUpperCase()}</b> · Active <b>${d.quality.toUpperCase()}</b></p>`
        + graphicsRow('Quality preset', 'q', ['auto', ...QUALITIES], d.autoQuality ? 'auto' : d.quality)
        + `<p class="bdesc">Auto adapts quality to your frame rate. Max enables all effects and sets a fixed 125% render scale.</p>`
        + graphicsRow('Model detail (LOD)', 'lod', ['preset', 'extended', 'full'], d.lod)
        + `<p class="bdesc">${d.lod === 'full'
          ? 'Full keeps visible trees, buildings, terrain and characters at their highest detail. Dense scenes can run much slower.'
          : 'Extended doubles detail distances. Full disables model simplification within view distance.'}</p>`
        + tog('showCarriedWeapons', 'Show stowed weapons on characters')
        + sl('renderScale', 'Render scale', 0.5, 1.25, 0.05, pct) + tog('dynRes', 'Dynamic resolution')
        + `<div class="srow"><label>Target frame rate</label><div class="seg">${[30, 45, 60, 90, 120].map((f) => `<button data-act="dyntarget" data-v="${f}" class="${(d.dynTarget || 60) === f ? 'on' : ''}">${f} FPS</button>`).join('')}</div></div>`
        + `<div class="srow"><label>Drawn at</label><div class="seg"><small id="resNow">${g.gr.renderSize().join(' × ')} pixels</small></div></div>`
        + tog('dayCycle', 'Day and night cycle <small>36 minutes</small>') + tog('dynWeather', 'Changing weather during battles') + tog('fxPost', 'Post-processing (colour grade)') + tog('fxBloom', 'Bloom <small>High and above</small>') + tog('fxAO', 'Ambient occlusion <small>Ultra and Max</small>') + tog('fxDetail', 'Surface detail, wet ground and snow cover') + tog('fxClouds', 'Cloud layer') + tog('fxWater', 'Animated water') + tog('showFps', 'FPS / frame-time display')
        + `<div class="srow"><label>Fullscreen</label><div class="seg"><button data-act="fullscreen">Toggle fullscreen</button></div></div>`
        + `<div class="srow"><label>Benchmark <small>${g.gr.backend}</small></label><div class="seg"><button data-act="bench">30-second benchmark</button><button data-act="benchsuite" title="Five battlefields at 12 v 12, then at 20 v 20. Takes about three minutes; keep the game visible.">Full suite</button></div></div>`
        + `<h3 style="margin-top:14px">Accessibility</h3>`
        + sl('menuScale', 'Menu size', 0.8, 1.25, 0.05, pct) + sl('hudScale', 'HUD size', 0.8, 1.5, 0.05, pct)
        + `<small>Sizes are saved in this browser. Menus adapt to fit smaller screens.</small>`
        + tog('reducedMotion', 'Reduced motion (no shake, bob or animated menus)')
        + sl('motionIntensity', 'Motion intensity', 0, 1, 0.05, pct) + sl('shake', 'Camera shake', 0, 1, 0.05, pct)
        + sl('headBob', 'Head bob', 0, 1, 0.05, pct) + sl('cameraSway', 'Camera sway', 0, 1, 0.05, pct)
        + sl('landingMotion', 'Landing motion', 0, 1, 0.05, pct) + sl('viewSway', 'Arm sway', 0, 1.5, 0.05, pct)
        + sl('followSmoothing', 'Third-person follow smoothing', 0, 1, 0.05, pct)
        + sl('chaseDistance', 'Third-person distance', 2, 5, 0.1, v=>v.toFixed(1)+' m')
        + sl('suppressFx', 'Suppression screen effect', 0, 1, 0.05, pct) + tog('tiredFx', 'Out-of-breath screen effect')
        + tog('hudLean', 'Lean HUD (hide kill feed and slot strip, smaller map)')
        + `<div class="srow"><label>Colour palette</label><div class="seg">${Object.entries(PALETTES).map(([k, v]) => `<button data-act="pal" data-v="${k}" class="${d.palette === k ? 'on' : ''}">${v.name}</button>`).join('')}</div></div>`
        + tog('captions', 'Captions for sounds (with direction)') + tog('companions','Warcamp squad and recurring companions') + tog('hints', 'Tips while playing') + `<div class="srow"><label>Tips</label><div class="seg"><button data-act="rehint">Show all tips again</button></div></div>`
        + `<h3 style="margin-top:14px">This browser</h3><table class="hist">${checkCompat(g.gr.backend).map((c) => `<tr><td>${c.name}</td><td style="color:${c.ok ? 'var(--squad)' : c.need ? 'var(--enemy)' : 'var(--amber)'}">${c.ok ? 'OK' : c.need ? 'MISSING' : 'LIMITED'}</td><td style="color:var(--dim)">${c.note}</td></tr>`).join('')}</table>`
        + `<div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span style="color:var(--dim);font-size:12px">Renderer: ${g.gr.backend}</span><button class="ghost" data-act="reset">RESET DEFAULTS</button></div>`;
      // Keep the selected category and its scroll offset when a toggle rebuilds the panel.
      const nav = document.createElement('nav');
      nav.setAttribute('aria-label', 'Settings categories');
      const pages = Array.from(box.querySelectorAll(':scope > h3'), heading => {
        const page = document.createElement('section');
        page.className = 'settings-page';
        page.ariaLabel = heading.textContent;
        while (heading.nextElementSibling && heading.nextElementSibling.tagName !== 'H3')
          page.append(heading.nextElementSibling);
        heading.replaceWith(page);
        const button = document.createElement('button');
        button.textContent = page.ariaLabel;
        button.onclick = () => select(page);
        nav.append(button);
        return {page, button};
      });
      function select(active: HTMLElement) {
        for (const {page, button} of pages) {
          page.hidden = page !== active;
          button.setAttribute('aria-pressed', String(page === active));
        }
      }
      pages[0].page.before(nav);
      const active = pages.find(({page}) => page.ariaLabel === current) ?? pages[0];
      select(active.page);
      active.page.scrollTop = scroll;
      box.querySelectorAll<HTMLInputElement>('input[type=range]').forEach((inp) => {
        inp.addEventListener('input', () => {
          const k = inp.dataset.k as keyof SettingsData, v = Number(inp.value);
          g.settings.set(k, v as never);
          if (k === 'renderScale') $('resNow').textContent = g.gr.renderSize().join(' × ') + ' pixels';
          const o = inp.nextElementSibling as HTMLElement;
          o.textContent = k === 'chaseDistance' ? v.toFixed(1)+' m' : k === 'sens' ? v.toFixed(2) : k === 'fov' || k === 'viewFov' ? v + '°' : Math.round(v * 100) + '%';
        });
      });
    } else if (kind === 'about') {
      let saves:ReturnType<typeof listSaves>=[],available=true;
      try {saves=listSaves();}catch{available=false;}
      const total = saves.reduce((a, e) => a + e.bytes, 0), kb = (n: number) => (n < 1024 ? n + ' B' : (n / 1024).toFixed(1) + ' kB');
      box.innerHTML = head('About &amp; Data')
        + (!available?'<p role="alert">Storage unavailable. Quick Play works, but progress cannot be saved.</p>':total>2*1024*1024?'<p role="alert">Your saves are large. Export a backup before adding more.</p>':'')
        + `<div class="about-columns"><section><div class="about-id">${EMBLEM}<div><b>FRONTLINE</b><span>Version ${VERSION} · ${VERSION_NAME}</span><span>Renderer: ${g.gr.backend}</span></div></div>`
        + `<p class="prose">A single-player tactical battlefield game that runs entirely in your browser: combined-arms battles against AI across ${MAP_IDS.length} battlefields, with a battlefield editor. This is an alpha: expect rough edges, and expect saves to carry forward where possible.</p>`
        + `<h3>This device</h3><p class="prose">${esc(g.compat.summary)}<br>Suggested quality preset: <b>${g.compat.quality}</b>${g.compat.notes.length ? '' : ' · no compatibility problems found'}</p>${g.compat.notes.length ? `<ul class="tips">${g.compat.notes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}`
        + `<h3>Privacy</h3><p class="prose">Frontline has no accounts, no servers, no analytics, no advertising and no cookies. After the page has loaded it makes no network requests. Your settings, progress and battlefields are stored only in this browser's local storage, on this device; clearing site data or using a private window removes them. Nothing you do in the game is sent anywhere.</p>`
        + `</section><section><h3>Saved data on this device <small style="letter-spacing:0;text-transform:none">${kb(total)} in total</small></h3><table class="hist">${saves.map((e) => `<tr><td>${esc(e.label)}</td><td style="text-align:right;color:var(--dim)">${kb(e.bytes)}</td></tr>`).join('') || '<tr><td style="color:var(--dim)">Nothing saved yet.</td></tr>'}</table>`
        + (available?`<div class="btnrow"><button class="ghost" data-act="saveExport">EXPORT BACKUP</button><button class="ghost" data-act="saveImport">IMPORT BACKUP</button><button class="ghost" data-act="saveClear">DELETE ALL DATA</button></div>`: '')
        + (this.saveMsg ? `<p class="prose" style="color:var(--amber)">${esc(this.saveMsg)}</p>` : '')
        + `</section><section><h3>Credits</h3><p class="prose">Frontline features original models, animation, effects and music. The adaptive score uses VS Chamber Orchestra Community Edition (CC0), recorded by Sam Gossner and Simon Dalzell and edited by Elan Hickler. Factions, names, weapons and vehicles are fictional.<br>Built with <b>Three.js</b> (MIT licence) on WebGPU, with a WebGL 2 fallback, plus TypeScript and Vite.</p>`
        + `</section><section><h3>If something goes wrong</h3><p class="prose">A black screen or very low frame rate usually means the browser is rendering without the graphics card: check that hardware acceleration is on, update the graphics driver, or lower the quality preset under Settings. Settings also lists what this browser supports.</p></section></div>`;
      this.saveMsg = '';
    } else if (kind === 'battle') {
      const b = g.battle;
      const seg = <K extends keyof BattleConfig>(k: K, label: string, opts: [string | number, string][]) =>
        `<div class="srow"><label>${label}</label><div class="seg ${k==='transport'?'fleet':''}">${opts.map(([v, t]) => `<button data-act="bset" data-k="${k}" data-v="${v}" class="${String(b[k] === true ? 1 : b[k] === false ? 0 : b[k]) === String(v) ? 'on' : ''}">${k==='transport'?`<img alt="" src="./fleet/${v==='standard'?'rover':v}.webp">`:''}${t}</button>`).join('')}</div></div>`;
      const cap = (x: string) => x[0].toUpperCase() + x.slice(1);
      const onoff: [number, string][] = [[1, 'On'], [0, 'Off']];
      const customs = loadCustomMaps();
      const md = g.resolveMap(b.map) ?? MAPS.valley;
      if (!g.resolveMap(b.map)) b.map = 'valley';
      checkLayout(b,md);
      const maps=this.fields.render(b,md,customs,g.settings.data.quality==='low');
      const recommended=fieldModes(md);
      const iron=colossusMode(b.mode);
      const modes=MODE_IDS.filter(mode=>fitsMode(md,mode)||(!iron && (mode==='siege'||colossusMode(mode))))
        .sort((a,z)=>Number(z==='skyfall')-Number(a==='skyfall'));
      const target=['koth','skirmish','survival','skyfall'].includes(b.mode)?md.objectives[md.koth]?.name:undefined;
      const layers = layersFor(md).sort((a,z)=>Number(z.id==='signature')-Number(a.id==='signature'));
      const lsel = layers.find(l=>l.id===b.layer) ? b.layer! : b.layer==='random' ? 'random' : 'standard';
      const lcards = `<h3 class="bh">Layer <small>how the battle is set up on this map · ${layers.length} layouts</small></h3><div class="layers">${layers.map((l) => { const fits = layerFits(l, b.mode); return `<button class="lcard ${lsel === l.id ? 'on' : ''}" data-act="blayer" data-v="${esc(l.id)}" ${fits ? '' : 'disabled'} title="${esc(l.desc)}"><img alt="" src="${this.layerImg(md, l)}"><b>${esc(l.name)}</b><i>${fits ? esc(l.desc) : 'Not for ' + MODES[b.mode].name}</i>${l.battlegroups ? `<em>${bgOf(l.battlegroups[0]).short} v ${bgOf(l.battlegroups[1]).short}</em>` : ''}</button>`; }).join('')}<button class="lcard ${lsel === 'random' ? 'on' : ''}" data-act="blayer" data-v="random"><div class="rnd">?</div><b>Random</b><i>A layer that suits the mode, picked when the battle starts</i></button></div>`;
      const bgs = b.battlegroups ?? ['combined', 'combined'];
      const fp = factionPair(b.factions);
      const layout=layers.find(l=>l.id===lsel);
      const noFleet=b.mode==='skyfall'||b.mode==='skirmish' || layout?.vehicles==='none';
      const squadSize=b.squadSize||scaleFor(b.teamSize).squadSize;
      const duration=b.mode==='sandbox'?'Unlimited':b.mode==='survival'?
        Math.min(10,Math.max(4,Math.round(b.minutes/2)))+' waves':(b.mode==='skirmish'?Math.min(5,b.minutes):b.minutes)+' min';
      const sideCol = (side: number) => this.sidePicker(md, b, fp, side);
      const vsBar = this.matchup(md, b, fp);
      box.innerHTML = head('Custom Battle')
        + maps + seg('mode', 'Game mode', modes.map(m=>[m, MODES[m].name]))
        + `<p class="bdesc modeHelp">${target?'<b>'+esc(target)+'</b> · ':''}${MODES[b.mode].desc}</p>`
        + this.presetRow(b)
        + seg('switching', 'Switch soldiers', [['team','Team'],['squad','Squad only'],['off','Off']])
        + lcards + `<h3 class="bh">Sides <small>factions change looks and radio only: every side fights with the same weapons and rules. Battlegroups set what each side brings.</small></h3><div class="sidepick">${sideCol(0)}${vsBar}${sideCol(1)}</div>`
        + seg('teamSize', 'Battle size', (iron?ironSizes:b.mode==='skyfall'?dropSizes:TEAM_SIZES).map((n) => [n, `${n} v ${n}${scaleFor(n).experimental ? ' ⚑' : ''}`]))
        + seg('difficulty', 'AI difficulty', DIFFICULTY_IDS.map((d) => [d, DIFFICULTY[d].name]))
        + seg('pace','Infantry pace',[['arcade','Arcade'],['tactical','Tactical'],['simulation','Simulation-lite']])
        + seg('weather', 'Weather', WEATHER_IDS.filter(w=>md.weather.allowed.includes(w)).map(w=>[w,weatherName(md,w)]))
        + seg('time', 'Time of day', TIME_IDS.map((t) => [t, cap(t)]))
        + seg('minutes', 'Match length', MINUTE_OPTS.map((n) => [n, n + ' min']))
        + (b.respawn ? seg('tickets', 'Starting tickets', TICKET_OPTS.map((n) => [n, String(n)])) : '')
        + (noFleet?'':seg('vehicles', 'Vehicles', onoff)) + (iron?'':seg('respawn', 'Respawning', onoff)) + seg('friendlyFire', 'Friendly fire', onoff) + seg('roleLimits', 'Role limits per squad', onoff)
        + (noFleet?'':seg('transport', 'HQ transport', [['standard','Lynx'],['sidecar','Sidecar'],['airship','Airship'],...(railAvailable(b.map) ? [['train','Rail'] as [string,string]] : []),['plane','Biplane'],['recovery','Recovery'],['amphibian','Amphibious']]))
        + (b.respawn?seg('waves','Reinforcements',[[0,'Individual'],[15,'15 s waves'],[30,'30 s waves']]):'')
        + seg('hazards','Fire blocks routes',onoff)
        + seg('wildlife','Wildlife',onoff)
        + seg('morale','Squad morale',onoff)
        + seg('fuel', 'Ground vehicle fuel', onoff)
        + (iron?'':seg('destruction', 'Structural damage', onoff))
        + seg('vehicleRespawn', 'Vehicle return time', [[0.5, 'Fast'], [1, 'Normal'], [2, 'Slow']]) + seg('vehicleTickets', 'Losing a vehicle costs tickets', onoff)
        + seg('squadSize', 'Squad size', [[0, 'Auto'], [4, '4'], [6, '6'], [8, '8'], [9, '9']])
        + `<div class="bsum"><div><b>${b.teamSize} vs ${b.teamSize}</b><i>Battle size</i></div><div><b>${b.teamSize * 2 - 1}</b><i>AI soldiers</i></div><div><b>${duration}</b><i>Duration</i></div><div><b>${Math.ceil(b.teamSize/squadSize)} × ${squadSize}</b><i>Squads a side</i></div><div><b>${b.respawn ? lsel==='random'?'Random':this.baseTickets(md,b) : 'Last team standing'}</b><i>${b.respawn ? 'Base tickets' : 'No respawns'}</i></div></div>`
        + this.sizeNote(b.teamSize)
        + `<div class="bacts"><button class="btn primary" data-act="bstart">START BATTLE<small>${MODES[b.mode].name} · ${b.teamSize} v ${b.teamSize} · ${esc(layout?.name??'Random')}</small></button><button class="ghost" data-act="bcopy">COPY CONFIGURATION</button><button class="ghost" data-act="breset">RESET</button></div>`;
      for (const btn of box.querySelectorAll<HTMLElement>('[data-k=mode]')) {
        if (recommended.some(mode=>mode===btn.dataset.v)) {
          btn.classList.add('suited');
          btn.title='Recommended on '+md.name;
        }
      }
      $('modal').classList.add('show');
      this.fields.mount(box,customs);
    } else if (kind === 'stats') {
      const s = g.settings.stats;
      const kd = s.deaths ? (s.kills / s.deaths).toFixed(2) : s.kills.toFixed(2);
      const st = (v: string | number, l: string) => `<div class="stat"><b>${v}</b><i>${l}</i></div>`;
      const cd = g.career.data, rk = rankOf(cd.xp);
      const medals = Object.keys(MEDALS).map((k) => `<div class="medal ${cd.medals[k] ? 'got' : ''}" title="${MEDALS[k].desc}"><b>${MEDALS[k].name}</b><i>${cd.medals[k] ? '× ' + cd.medals[k] : MEDALS[k].desc}</i></div>`).join('');
      const hist = cd.history.length ? `<table class="hist"><tr><th>When</th><th>Battlefield</th><th>Mode</th><th>Result</th><th>Class</th><th>K / D</th><th>Rev</th><th>Cap</th><th>Min</th><th>Score</th><th>XP</th><th>Medals</th></tr>${cd.history.map((h) => `<tr class="${h.result}"><td>${new Date(h.date).toLocaleDateString()}</td><td>${h.map ? esc(g.resolveMap(h.map)?.name ?? 'Custom') : '—'}</td><td>${esc(MODES[h.mode]?.name ?? h.mode)}</td><td>${h.result === 'win' ? 'Victory' : h.result === 'loss' ? 'Defeat' : 'Draw'}</td><td>${CLASSES[h.cls]?.name ?? ''}</td><td>${h.kills} / ${h.deaths}</td><td>${h.revives ?? '—'}</td><td>${h.captures ?? '—'}</td><td>${h.minutes}</td><td>${h.score}</td><td>+${h.xp}</td><td title="${esc(h.medals.map((k) => MEDALS[k]?.name ?? k).join(', '))}">${h.medals.length || ''}</td></tr>`).join('')}</table>` : `<p class="bdesc">No matches recorded yet.</p>`;
      const career = `<div class="rank"><div class="rk-n"><b>${rk.name}</b><i>${cd.xp.toLocaleString()} XP${rk.next ? ` · ${(rk.next - cd.xp).toLocaleString()} to ${rk.nextName}` : ' · highest rank'}</i></div><div class="bar"><i style="width:${Math.round(rk.progress * 100)}%"></i></div><small>Rank ${rk.index + 1} of ${RANKS.length}</small></div>
        ${trainingRecord(g.trainProg)}
        <h3>Class experience</h3><div class="class-records">${CLASS_IDS.map(c=>{
          const xp=cd.classXp[c]??0, ms=masteryOf(xp);
          return `<div class="class-record">${classPortrait(c)}
            <div><b>${CLASSES[c].name}</b><span>${xp.toLocaleString()} XP · ${ms.name}</span></div>
            <small>${ms.next?'Level '+ms.level+' of 5':'Highest level'}</small>
            <div class="bar"><i style="width:${Math.round(ms.progress*100)}%"></i></div>
          </div>`;
        }).join('')}</div>
        <h3>Daily challenges <small style="color:var(--dim);font-weight:400;letter-spacing:0">+${DAILY_XP} XP and +${LAURELS.dailies} Laurels each · refreshes daily</small></h3><div class="medals" style="grid-template-columns:repeat(3,1fr)">${g.career.dailies().map((q) => `<div class="medal ${q.done ? 'got' : ''}" style="opacity:1"><b>${q.text}</b><i>${q.done ? 'Complete' : `${Math.floor(q.prog).toLocaleString()} / ${q.goal.toLocaleString()}`}</i></div>`).join('')}</div>
        <h3>Medals</h3><div class="medals">${medals}</div>
        <h3>Achievements <small style="color:var(--dim);font-weight:400;letter-spacing:0">${Object.keys(cd.achievements).length} of ${Object.keys(ACHIEVEMENTS).length}</small></h3><div class="medals">${Object.keys(ACHIEVEMENTS).map((k) => `<div class="medal ${cd.achievements[k] ? 'got' : ''}"><b>${ACHIEVEMENTS[k].name}</b><i>${cd.achievements[k] ? 'Earned ' + new Date(cd.achievements[k]).toLocaleDateString() : ACHIEVEMENTS[k].desc}</i></div>`).join('')}</div>
        <h3>Faction reputation</h3><div class="statgrid c4">${FACTION_IDS.map(id=>st(cd.totals['rep_'+id]??0,factionName(id))).join('')}</div>
        <h3>Career totals</h3><div class="statgrid c4">${st((cd.totals.built ?? 0), 'Outposts built')}${st((cd.totals.supplies ?? 0).toLocaleString(), 'Supplies delivered')}${st(cd.totals.events ?? 0, 'Optional objectives')}${st(cd.totals.bestKills ?? 0, 'Most kills in a battle')}${st(Math.round(cd.totals.leadership ?? 0).toLocaleString(), 'Leadership')}${st(cd.totals.dailies ?? 0, 'Daily challenges')}${st(Object.keys(cd.totals).filter((k) => k.startsWith('win:')).length, 'Battlefields won on')}${st(Object.keys(cd.totals).filter((k) => k.startsWith('winmode:')).length, 'Modes won')}</div>
        <h3>Recent matches</h3>${hist}<h3>Lifetime</h3>`;
      box.innerHTML = head('Service Record') + career + `<div class="statgrid">${st(s.matches, 'Matches')}${st(s.wins, 'Victories')}${st(s.losses, 'Defeats')}${st(s.kills, 'Kills')}${st(s.deaths, 'Deaths')}${st(kd, 'K / D')}${st(s.revives, 'Revives')}${st(s.captures, 'Captures')}${st(s.bestScore, 'Best score')}</div>
        <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px"><span style="color:var(--dim);font-size:12px">Time in the field: ${Math.floor(s.playSeconds / 60)} min · stored locally in this browser</span><button class="ghost" data-act="resetCareer">RESET RECORD</button></div>`;
      fillPortraits(box);
    } else if (kind === 'squads') {
      this.command.renderManage();
    } else if (kind === 'class') {
      box.innerHTML = head('Change Class') + `<p style="color:var(--dim);font-size:12.5px;margin-bottom:8px">Applies the next time you deploy.</p>` + this.classCards() + `<div id="classInfo2" style="font-size:12.5px;color:var(--dim);margin-top:8px">${classMovement(g.choice.cls)}${esc(CLASSES[g.choice.cls].desc)}</div>`;
      if(!g.match?.opts.training&&!g.testing)box.innerHTML+='<button class="btn" data-act="kits">Kit · '+savedKit(g.choice.cls).title+'</button>';
      fillPortraits(box);
    }
    $('modal').classList.add('show');
  }
  closeModal() {
    if(this.modalKind==='field-emotes'){
      // A tap or click on the wheel can also generate a mouse edge before
      // the previous capture has finished releasing. Consume it here.
      this.game.input.btnPressed.fill(false);
      this.game.input.mouseDX=this.game.input.mouseDY=0;
    }
    this.journal?.dispose();
    this.journal = undefined;
    this.trainingMap?.dispose();
    this.trainingMap = undefined;
    this.mech.close(); this.story.stopFilm(); this.fields.close(); this.modalKind = '';
    this.command.closeManage(); $('modal').classList.remove('show'); this.menuFoot();
  }
  get modalOpen() { return this.modalKind !== ''; }

  private classCards() {
    const m = this.game.match;
    return `<div class="classgrid">` + CLASS_IDS.map((id) => {
      const c = CLASSES[id], held = m ? m.roleTaken(m.player, id) : null, move = movementFor(id);
      const title = `${move.name} · ${move.hint}\n${c.perk}`;
      return `<button class="card ${this.game.choice.cls === id ? 'sel' : ''} ${held ? 'taken' : ''}" data-act="cls" data-v="${id}" ${held ? 'disabled' : ''} title="${esc(title)}">${classPortrait(id,'ico')}<span><b>${c.name}</b><i>${held ? 'Taken by ' + esc(held.name) : c.role}</i></span></button>`;
    }).join('') + `</div>`;
  }

  // ---------------------------------------------------------------- match binding

  unbindMatch(){
    this.shop.close(true);
    this.toastT=this.noteT=0;
    $('toast').style.opacity=$('note').style.opacity='0';
    this.huntHUD?.dispose();
    this.huntHUD=undefined;
    this.frontierHUD?.dispose();
    this.frontierHUD=undefined;
    this.zombieHUD?.dispose();
    this.zombieHUD=undefined;
    this.root.classList.remove('hollow');
    this.root.classList.remove('frostfall');
    this.root.classList.remove('wild');
    this.root.classList.remove('hunting');
    this.command.watch.close();
    this.command.selVehicle=null;
    this.command.closeMenu();
    this.solMarks.clear();
    this.highlights.clear();
    this.m=null;
  }

  bindMatch(m: Match) {
    this.trail.clear();
    this.highlights.clear();
    this.root.classList.toggle('hunting',!!m.hunt);
    if(m.hunt)this.huntHUD=new HuntHUD(m);
    this.root.classList.toggle('wild',!!m.frontier);
    if(m.frontier)this.frontierHUD=new FrontierHUD();
    this.root.classList.toggle('hollow',!!m.zombies);
    this.root.classList.toggle('frostfall',!!m.frostfall);
    this.root.querySelector('#pause [data-act="quit"] span')!.textContent=m.frostfall?'Save expedition & leave':this.game.returnsToCamp?'Return to Warcamp':'Quit to Menu';
    if(m.zombies)this.zombieHUD=new ZombieHUD(m);
    this.game.access.layoutHud();
    const give=$('downed').querySelector('small')!;
    const key=this.game.touch?'GIVE UP':this.game.input.padActive?'A':keyName(this.game.settings.data.binds.Space??'Space').toUpperCase();
    give.innerHTML='HOLD <kbd>'+esc(key)+'</kbd> TO '+(m.zombies||m.frostfall?'END THE RUN':this.game.touch?'REDEPLOY':'GIVE UP AND REDEPLOY');
    this.m = m;
    const pt = m.player.team;
    // the interface takes on the player's faction colour for its headers
    document.documentElement.style.setProperty('--side', TEAMS[pt].css);
    this.train = {};
    $('killfeed').innerHTML = ''; $('radio').innerHTML = ''; $('score').innerHTML = '';
    $('objs').innerHTML = m.objectives.map((o) => `<div class="obj">${o.def.id}<i></i></div>`).join('');
    this.objChips = Array.from($('objs').children) as HTMLElement[];
    const mk = $('markers');
    mk.innerHTML = '';
    this.objMarks = m.objectives.map((o) => { const el = document.createElement('div'); el.className = 'mk o'; el.innerHTML = `<div class="b"><span>${o.def.id}</span></div><div class="d"></div><div class="tg"></div>`; mk.appendChild(el); return new HudMarker(el); });
    this.briefing(m);
    this.solMarks.clear();
    for (const s of m.teams[pt]) { const el = document.createElement('div'); el.className = 'mk s'; el.textContent = s.name; mk.appendChild(el); this.solMarks.set(s, new HudMarker(el)); }
    for (const btn of document.querySelectorAll<HTMLElement>('[data-cmd="tactical"]')) {
      btn.classList.toggle('hidden', !!m.mechs?.arena || !!m.zombies || !!m.frostfall || m.opts.training || btn.id === 'depPlan');
      const label = btn.querySelector('span') ?? btn;
      label.textContent = 'Tactical Pause' + (m.battle.switching === 'off' ? '' : ' · Switch');
    }
    m.ev.on('control', () => {
      this.hitT = this.vig = this.slow = this.noteT = 0;
      for (const d of this.dmgEls) d.t = 0;
      $('note').style.opacity = '0';
      $('downed').classList.remove('show');
      if (!this.game.settings.data.reducedMotion) this.command.transition();
    });
    this.ordMark = new HudMarker(document.createElement('div'));
    this.ordMark.el.className = 'mk ord';
    mk.appendChild(this.ordMark.el);
    $('cpips').innerHTML = m.objectives.map((o) => `<div class="cpip">${o.def.id}</div>`).join('');
    this.cpips = Array.from($('cpips').children, el => new HudMarker(el as HTMLElement));
    $('train').classList.toggle('hidden', !m.opts.training);
    const bc = m.battle;
    $('depMode').previousElementSibling!.textContent=m.opts.training ? 'DEPLOYMENT' : MAP.name.toUpperCase();
    $('depMode').textContent = m.opts.training ? 'TRAINING GROUND · NO TICKETS' : `${MODES[bc.mode].name.toUpperCase()} · ${bc.teamSize} V ${bc.teamSize} · ${DIFFICULTY[bc.difficulty].name.toUpperCase()} · ${bc.time.toUpperCase()}, ${weatherName(MAP,bc.weather).toUpperCase()}`;
    if(m.hunt)$('depMode').textContent='BEAST HUNT · '+BEASTS[m.hunt.id].name.toUpperCase();
    if(m.zombies)$('depMode').textContent='HOLLOW NIGHT · ZOMBIE SURVIVAL';
    if(m.colossus){
      $('depMode').textContent=MODES[bc.mode].name.toUpperCase()+' · '+bc.teamSize+' V '+bc.teamSize+' · '+(m.colossus.unit(m.player.team)?'ESCORT':'DEFEND');
    }
    if(m.frontier)$('depMode').textContent=OPERATIONS[m.frontier.order.mode].name.toUpperCase()+' · '+THREATS[m.frontier.order.difficulty]+' · Extracted value';
    this.fxMarks = [];
    for (let i = 0; i < 14; i++) { const el = document.createElement('div'); el.className = 'mk fx'; el.style.display = 'none'; mk.appendChild(el); this.fxMarks.push(new HudMarker(el)); }

    m.ev.on('kill', (e: { attacker: Soldier | null; target: Soldier; weapon: string; head: boolean }) => {
      const a = e.attacker, t = e.target;
      if(t.zombie==='husk'&&!a?.isPlayer)return;
      const me = (a && a.isPlayer) || t.isPlayer;
      const el = document.createElement('div');
      el.className = 'kf' + (me ? ' me' : '');
      el.innerHTML = `${a && a !== t ? `<span class="${a.team === pt ? 'f' : 'e'}">${esc(a.name)}</span>` : ''}<span class="w">${esc(e.weapon || 'killed')}${e.head ? ' ◎' : ''}</span><span class="${t.team === pt ? 'f' : 'e'}">${esc(t.name)}</span>`;
      const kf = $('killfeed');
      kf.appendChild(el);
      while (kf.children.length > 6) kf.firstChild!.remove();
      setTimeout(() => el.remove(), 6500);
      if (a && a.isPlayer && t.team !== pt) this.scorePop(e.head ? '+125 HEADSHOT' : t.zombie?'+100 '+t.zombie.toUpperCase():'+100 ENEMY DOWN');
    });
    m.ev.on('radio', (e: { name: string; text: string }) => {
      const el = document.createElement('div');
      el.className = 'rd';
      el.innerHTML = `<b>${esc(e.name)}</b>${esc(e.text)}`;
      const r = $('radio');
      r.appendChild(el);
      while (r.children.length > 5) r.firstChild!.remove();
      setTimeout(() => el.remove(), 7000);
    });
    m.ev.on('hit', (e: { attacker: Soldier; killed: boolean; head: boolean }) => {
      if (!e.attacker.isPlayer) return;
      this.hitT = e.killed ? 0.4 : 0.16;
      $('hitmarker').style.color = e.killed ? COL.enemy : e.head ? COL.amber : '#fff';
      this.train.hit = true;
    });
    if(m.hunt?.mountain)m.ev.on('mountainImpact',({animal,target})=>{
      if(!target.isPlayer)return;
      const d=this.dmgEls.reduce((a,b)=>a.t<b.t?a:b);
      d.t=1.25;d.x=animal.pos.x;d.z=animal.pos.z;
    });
    if(m.hunt?.valley)m.ev.on('herdStrike',a=>{
      const d=this.dmgEls.reduce((a,b)=>a.t<b.t?a:b);
      d.t=1.25;d.x=a.pos.x;d.z=a.pos.z;
    });
    m.ev.on('hurt', (e: { target: Soldier; attacker: Soldier | null; amount: number }) => {
      if (!e.target.isPlayer) return;
      this.vig = Math.min(1, this.vig + e.amount / 45);
      if (!e.attacker || e.attacker === e.target) return;
      const d = this.dmgEls.reduce((a, b) => (a.t < b.t ? a : b));
      d.t = 1.4; d.x = e.target.hurtX; d.z = e.target.hurtZ;
    });
    m.ev.on('scenarioGoal', (e: { goal: ScenarioGoal; team: number }) => {
      const txt = goalText(e.goal);
      if (e.team === pt) this.toast(e.goal.optional ? 'Optional objective complete' : 'Objective complete', txt, 'f');
      else if (!e.goal.optional) this.toast('Enemy objective complete', txt, 'e');
    });
    m.ev.on('capture', (e: { obj: { def: { name: string } }; team: number; prev: number }) => {
      if (e.team === pt) { this.toast(e.obj.def.name + ' captured', 'Objective secured', 'f'); }
      else if (e.team < 0) this.toast(e.obj.def.name + ' neutralised', e.prev === pt ? 'We are losing the objective' : 'Enemy control broken', e.prev === pt ? 'e' : 'f');
      else this.toast(e.obj.def.name + ' lost', 'Enemy forces hold the objective', 'e');
      const p = m.player;
      if (e.team === pt && p.state === 'alive' && Math.hypot(p.pos.x - (e.obj.def as any).x, p.pos.z - (e.obj.def as any).z) < (e.obj.def as any).r) this.scorePop('+200 OBJECTIVE CAPTURED');
    });
    m.ev.on('revive', (e: { target: Soldier; by: Soldier }) => { if (e.by.isPlayer && e.target!==e.by) this.scorePop('+75 REVIVE'); });
    m.ev.on('order', () => { this.train.order = true; });
    m.ev.on('enterVehicle', (e: { s: Soldier }) => { if (e.s.isPlayer) this.train.vehicle = true; });
    m.ev.on('playerFire', () => { this.train.fire = true; });
    m.ev.on('reload', () => { this.train.reload = true; });
    m.ev.on('throw', () => { this.train.grenade = true; });
    m.ev.on('smoke', () => { this.train.smoke = true; });
    m.ev.on('rallyAdd', () => { this.train.rally = true; });
    m.ev.on('fobAdd', () => { this.train.fob = true; });
    m.ev.on('jump', () => { this.train.jump = true; });
    this.slow = 0;
  }

  /** Rule presets for Custom Battle; changing any rule below by hand turns the row to Custom. */
  private presetRow(b: BattleConfig) {
    const cur = presetOf(b);
    const btn = (id: string, name: string, desc: string) => `<button data-act="bpreset" data-v="${id}" class="${cur === id ? 'on' : ''}" title="${esc(desc)}">${name}</button>`;
    return `<div class="srow"><label>Rules</label><div class="seg">${PRESET_IDS.map((id) => btn(id, PRESETS[id].name, PRESETS[id].desc)).join('')}${btn('custom', 'Custom', 'Your own mix of the options below')}</div></div>`
      + `<p class="bdesc presetdesc">${cur === 'custom' ? 'Custom rules: your own mix of AI difficulty, tickets, friendly fire, role limits and vehicle options.' : esc(PRESETS[cur].desc)}</p>`;
  }

  /** The mission card on the deployment screen: what this battle is about, its goals and the enemy's. */
  private briefing(m: Match) {
    const el = $('depBrief'), sc = m.scenario;
    el.classList.toggle('hidden', !sc);
    if (!sc) { el.innerHTML = ''; return; }
    const s = sc.sc, pt = m.player.team, mine = s.goals.filter((g) => g.team === pt), theirs = s.goals.filter((g) => g.team !== pt && !g.optional);
    const li = (g: ScenarioGoal) => `<li class="${g.optional ? 'opt' : ''}">${g.optional ? '<i>OPTIONAL</i> ' : ''}${esc(goalText(g))}</li>`;
    el.innerHTML = `<button class="x" data-act="brief-x" title="Hide">×</button><h4>${esc(s.name)}</h4>${s.briefing || s.desc ? `<p>${esc(s.briefing || s.desc)}</p>` : ''}`
      + (mine.length ? `<h5>Objectives</h5><ul>${mine.map(li).join('')}</ul>` : `<h5>Objectives</h5><ul><li>Win on tickets: hold more of the battlefield and lose fewer soldiers</li></ul>`)
      + (theirs.length ? `<h5>Enemy intentions</h5><ul class="en">${theirs.map(li).join('')}</ul>` : '');
  }

  toast(title: string, sub: string, cls: string, duration=3.2) {
    const t = $('toast');
    t.className = cls;
    (t.children[0] as HTMLElement).textContent = title.toUpperCase();
    (t.children[1] as HTMLElement).textContent = sub.toUpperCase();
    t.style.opacity = '1';
    this.toastT = duration;
  }
  note(text: string) {
    if (this.command?.open) { this.command.note(text); return; }
    const n = $('note');
    n.textContent = text;
    n.style.opacity = '1';
    this.noteT = 2.6;
  }
  /** The battlefield was rebuilt: point the tactical maps at the new base image. */
  mapChanged() { this.depMap.base = this.game.mapBase; this.bigMap.base = this.game.mapBase; this.depMap.resetView(); this.command.mapChanged(); }
  busyNote(text: string) { this.note(text); this.noteT = 1e6; $('note').style.top = '12%'; $('hud').classList.add('show'); }
  showBench(r: import('../core/Bench').BenchResult) {
    this.noteT = 0; $('note').style.opacity = '0'; $('note').style.top = '';
    this.openModal('benchmark');
    const row = (k: string, v: string | number) => `<tr><td>${k}</td><td><b>${v}</b></td></tr>`;
    $('modalBox').innerHTML = `${panelHeading('stats','Benchmark Result')}<table class="hist bench">`
      + row('Scenario', `${esc(r.map)} · ${r.teamSize} v ${r.teamSize} · ${r.frames} frames · seeded`)
      + row('Renderer', `${r.backend} · ${r.resolution} · ${r.quality} quality`)
      + (r.visible ? row('Frame rate', `${r.fps.avg} FPS average · ${r.fps.low1} FPS 1% low · ${r.fps.min} FPS minimum`) + row('Frame time', `${r.frameMs.avg} ms average · ${r.frameMs.p95} ms p95 · ${r.frameMs.p99} ms p99 · ${r.frameMs.max} ms worst`)
        : row('Frame rate', '<span style="color:var(--amber)">Not measured — this tab was hidden or throttled during the run. Run it again with the game visible.</span>'))
      + row('CPU frame time', `${r.cpuMs.avg} ms average · ${r.cpuMs.p95} ms p95 · ${r.cpuMs.max} ms worst`)
      + row('Simulation', `${r.simMs.avg} ms average · ${r.simMs.max} ms worst (AI ${r.aiMs.avg} ms average · ${r.aiMs.max} ms worst)`)
      + row('Animation and effects', `${r.animMs.avg} ms average · ${r.animMs.max} ms worst`)
      + row('Render submit', `${r.renderMs.avg} ms average`) + row('GPU frame time', r.gpuMs)
      + row('Draw calls', `${r.drawCalls.avg} average · ${r.drawCalls.max} peak`) + row('Triangles', `${r.triangles.avg.toLocaleString()} average · ${r.triangles.max.toLocaleString()} peak`)
      + row('Stalls', `${r.stalls.over50} frames over 50 ms (${r.stalls.inWarmup} while warming up) · ${r.stalls.over100} over 100 ms · worst ${r.stalls.worstMs} ms`)
      + row('Geometries / textures', `${r.geometries} / ${r.textures}`)
      + row('JS heap', r.heapMb === null ? 'not exposed by this browser' : r.heapMb + ' MB') + row('Map build time', r.loadMs + ' ms')
      + `</table><p class="bdesc">The battle is seeded and stepped at a fixed 1/60 s, so every run simulates the same fight. Frame rate is capped by the display refresh rate; CPU frame time shows the headroom.</p><div class="bacts"><button class="btn primary" data-act="bench">RUN AGAIN</button><button class="ghost" data-act="benchcopy">COPY RESULT AS JSON</button></div>`;
  }
  /** Results of the whole suite, next to the previous run on this renderer when there is one. */
  showSuite(su: import('../core/Bench').BenchSuite) {
    this.noteT = 0; $('note').style.opacity = '0'; $('note').style.top = '';
    this.openModal('benchmark');
    const base = loadSuites()[su.backend]?.previous;
    const d = (v: number | null | undefined, goodUp: boolean) => (v === null || v === undefined ? '' : ` <small style="color:${Math.abs(v) < 3 ? 'var(--dim)' : (v > 0) === goodUp ? '#86e07f' : 'var(--amber)'}">${v > 0 ? '+' : ''}${v}%</small>`);
    const valid = su.runs.every((r) => r.visible);
    const rows = su.runs.map((r) => {
      const c = compareRun(r, base);
      return `<tr><td>${esc(r.map)}</td><td>${r.teamSize} v ${r.teamSize}</td><td><b>${r.visible ? r.fps.avg : '—'}</b>${d(c?.fps, true)}</td><td>${r.visible ? r.fps.low1 : '—'}</td><td>${r.cpuMs.avg}${d(c?.cpu, false)}</td><td>${r.gpu ? r.gpu.avg : '—'}</td><td>${r.aiMs.avg}</td><td>${r.animMs.avg}</td><td>${r.drawCalls.avg}${d(c?.calls, false)}</td><td>${Math.round(r.triangles.avg / 1000)}k</td><td>${r.stalls.over50}</td><td>${r.heapMb ?? '—'}</td><td>${r.loadMs}</td></tr>`;
    }).join('');
    $('modalBox').innerHTML = `${panelHeading('stats','Benchmark Suite')}
      <p class="bdesc">${esc(su.backend)} · ${esc(su.resolution)} · ${esc(su.quality)} quality · version ${esc(su.version)} · start-up ${su.bootMs} ms${base ? ` · compared with the run of ${esc(base.when.slice(0, 16).replace('T', ' '))}` : ' · no earlier run to compare with yet'}</p>
      ${valid ? '' : '<p class="bdesc" style="color:var(--amber)">Frame rates are blank where the tab was hidden or throttled. CPU, draw-call and memory figures are still valid.</p>'}
      <div style="overflow:auto"><table class="hist bench suite"><tr><th>Map</th><th>Size</th><th>FPS avg</th><th>1% low</th><th>CPU ms</th><th>GPU ms</th><th>AI ms</th><th>Anim ms</th><th>Draws</th><th>Tris</th><th>Stalls</th><th>Heap MB</th><th>Load ms</th></tr>${rows}</table></div>
      <p class="bdesc">Each battle is seeded and stepped at a fixed 1/60 s. Frame rate is capped by the display refresh rate; CPU ms shows the headroom. To measure the other renderer, add <b>?webgl&benchsuite</b> (or <b>?benchsuite</b>) to the address.</p>
      <div class="bacts"><button class="btn primary" data-act="benchsuite">RUN AGAIN</button><button class="ghost" data-act="suitecopy">COPY RESULTS AS JSON</button></div>`;
  }
  busy(text: string) { this.screen('loading'); this.setLoading(0.6, text); }
  setSpectate(on: boolean) { $('spectate').classList.toggle('show', on); }
  scorePop(text: string) {
    const el = document.createElement('div');
    el.textContent = text;
    const s = $('score');
    s.appendChild(el);
    while (s.children.length > 4) s.firstChild!.remove();
    setTimeout(() => el.remove(), 1650);
  }

  // ---------------------------------------------------------------- radial

  setRadial(on: boolean): number {
    const sel = this.radSel;
    if (on && !this.radialOpen) { this.radX = this.radY = 0; this.radialMove(0, 0); }
    this.radialOpen = on;
    this.radial.classList.toggle('show', on);
    return on ? -1 : sel;
  }
  radialMove(dx: number, dy: number) {
    this.radX += dx * 0.6; this.radY += dy * 0.6;
    const l = Math.hypot(this.radX, this.radY);
    if (l > 130) { this.radX *= 130 / l; this.radY *= 130 / l; }
    let sel = -1;
    if (l > 38) { const a = Math.atan2(this.radY, this.radX) + Math.PI / 2; sel = ((Math.round(a / (Math.PI * 2 / RADIAL.length)) % RADIAL.length) + RADIAL.length) % RADIAL.length; }
    if (sel !== this.radSel) {
      this.radSel = sel;
      Array.from($('radItems').children).forEach((c, i) => c.classList.toggle('on', i === sel));
      $('radCtr').textContent = sel < 0 ? 'SQUAD ORDERS' : RADIAL[sel].label.toUpperCase();
      if (sel >= 0) this.game.audio.uiHover();
    }
    const cur = $('radCur');
    cur.style.left = this.radX + 'px'; cur.style.top = this.radY + 'px';
  }

  // ---------------------------------------------------------------- results

  zombieResults(g:Game,m:Match) {
    const el=$('results');
    el.className='screen show hnReport '+(m.winner===m.player.team?'win':'lose');
    el.innerHTML=zombieReport(m,g.returnsToCamp,fmtTime(m.time),esc,g.hollow);
    el.querySelector('.hnStats')?.insertAdjacentHTML('afterend',this.lootReport());
    g.honors.attachReplay();
    el.querySelector<HTMLButtonElement>('[data-act=again]')?.focus({preventScroll:true});
  }

  armourReport(){
    const {career}=this.game;
    const summary=syncStitches(),{w,h,progress,granted,newDyes,newPatterns}=summary;
    const s=stitchById(granted[0]??w.pin??'');
    if(!s&&!newDyes.length&&!newPatterns.length)return;
    const host=$('results').querySelector('.replayActions,.hnStats,.wfPlan>div,.huntBook section>div:last-child,.ffSummary');
    if(!host)return;
    if(newPatterns.length){
      const skin=document.createElement('button');
      skin.className='ghost loot-result';
      skin.dataset.act='skin-open';skin.dataset.v=newPatterns[0];
      skin.textContent=stitchNotice({granted:[],newDyes:[],newPatterns})+' · Preview';
      if(host.matches('.hnStats'))host.after(skin);
      else host.append(skin);
      if(!s&&!newDyes.length)return;
    }
    const button=document.createElement('button'),p=s&&progress[s.id];
    const hint=!s?'':s.route==='Craft'?stitchRequirements(h,s.id)||'Ready to craft':
      s.route==='Laurels'?Math.min(career.laurels,s.cost.Laurels)+' / '+s.cost.Laurels+' Laurels':
      p?p.have+' / '+p.need:'';
    button.className='ghost loot-result';
    button.dataset.act='stitch-open';button.dataset.v=granted[0]??(newDyes.length?'dyes.'+newDyes[0]:s!.id);
    button.textContent=granted.length||newDyes.length?stitchNotice({...summary,newPatterns:[]})+' · Try on':
      'Pinned · '+s!.name+' · '+hint;
    if(host.matches('.hnStats'))host.after(button);
    else host.append(button);
  }
  lootReport(){
    const v=this.game.lootView,summary=v?.field.summary;
    if(!summary)return '';
    const tier=v.reportItem&&lootTiers[v.reportItem.rarity];
    const style=tier?'data-find style="--tier:'+tier.color+'"':'';
    const label=tier?'<span data-label>'+tier.icon+' '+tier.name+'</span> · ':'';
    return '<button class="ghost loot-result" '+style+' data-act="locker">'+label+esc(summary)+
      (v.collectionComplete?' · Signatures complete · +3 star alloy':'')+' · View locker</button>';
  }
  showResults(m: Match, earned: ReturnType<Career['record']> | null = null) {
    const p = m.playerSummary(), pt = p.team, el = $('results');
    const win = m.winner === pt, draw = m.winner < 0;
    el.className = 'screen show ' + (draw ? '' : win ? 'win' : 'lose');
    const st = (v: string | number, l: string) => `<div class="stat"><b>${v}</b><i>${l}</i></div>`;
    const kd = p.deaths ? (p.kills / p.deaths).toFixed(2) : p.kills.toFixed(2);
    const reason = m.endReason ? m.endReason + (m.mode.summary ? ' · ' + m.mode.summary(m) : '') : !m.battle.respawn ? (m.tickets[0] <= 0 || m.tickets[1] <= 0 ? 'Force eliminated' : 'Time expired') : m.tickets[0] <= 0 || m.tickets[1] <= 0 ? 'Tickets depleted' : 'Time expired';
    let xpHtml = '';
    if (earned) {
      const rk = earned.rank;
      xpHtml = `<div class="xp">${earned.promoted ? `<div class="promo">PROMOTED TO ${rk.name.toUpperCase()}</div>` : ''}<div class="xp-row"><b>+${earned.xp.toLocaleString()} XP</b><b>+${earned.laurels.toLocaleString()} Laurels</b><span>${rk.name}${rk.nextName ? ' → ' + rk.nextName : ''}</span></div><div class="bar"><i style="width:${Math.round(rk.progress * 100)}%"></i></div>${earned.medals.length ? `<div class="medals">${earned.medals.map((k) => `<div class="medal got"><b>${MEDALS[k].name}</b><i>${MEDALS[k].desc}</i></div>`).join('')}</div>` : ''}${earned.achievements.length || earned.dailyDone.length ? `<div class="medals">${earned.achievements.map((k) => `<div class="medal got"><b>ACHIEVEMENT · ${ACHIEVEMENTS[k].name}</b><i>${ACHIEVEMENTS[k].desc}</i></div>`).join('')}${earned.dailyDone.map((t) => `<div class="medal got"><b>DAILY CHALLENGE</b><i>${t} · +${DAILY_XP} XP · +${LAURELS.dailies} Laurels</i></div>`).join('')}</div>` : ''}</div>`;
    }
    el.innerHTML = `<h1>${warIcon('laurel')}${draw ? 'Draw' : win ? 'Victory' : 'Defeat'}${warIcon('laurel')}</h1><div class="sub">${reason.toUpperCase()} · ${TEAMS[pt].short} ${Math.ceil(m.tickets[pt])} — ${Math.ceil(m.tickets[1 - pt])} ${TEAMS[1 - pt].short} · ${fmtTime(m.time)}</div>
      <div class="statgrid c8">${st(Math.round(p.score), 'Score')}${st(p.kills, 'Kills')}${st(p.deaths, 'Deaths')}${st(kd, 'K / D')}${st(p.revives, 'Revives')}${st(p.captures, 'Captures')}${st(Math.round(p.leadership), 'Leadership')}${st(Math.round(p.logistics), 'Supplies')}</div>${xpHtml}
      ${m.rewards ? `<div class="xp">Squad of ${m.squad.length} · Vanguard ${m.rewards.ranks.Vanguard} · Commander ${m.rewards.ranks.Commander} · Scout ${m.rewards.ranks.Scout}</div>` : ''}
      ${campfire(m)?'<div class="xp">'+esc(campfire(m))+'</div>':''}
      <div class="replayActions">
        ${this.lootReport()}
        ${this.game.film?.length?'<button class="btn" data-act="cinema">WATCH 3D REPLAY</button>':''}
        ${this.highlights.frames.length?'<button class="ghost" data-act="highlights">WATCH MAP REPLAY</button>':''}
      </div>
      ${this.ops.resultsBlock(m)}<div class="rsb" id="resSb"></div>
      <div class="acts">${this.game.rotation?'<button class="btn primary" data-act="nextRound">NEXT BATTLE</button>':''}<button class="btn primary" data-act="${this.game.expedition?'realm-return':'again'}">${this.game.expedition?(this.game.realmSaved?'RETURN TO KINGDOM':'UNSAVED · CHECK SLOT'):this.game.operation ? 'REPLAY' : 'PLAY AGAIN'}</button><button class="btn" data-act="menu">${this.game.returnsToCamp?'RETURN TO WARCAMP':'MAIN MENU'}</button></div>`;
    // Keep navigation reachable even when promotions, campaign outcomes
    // and the companion debrief all appear at once on a short display.
    if(this.game.weekly){
      const action=el.querySelector<HTMLButtonElement>('[data-act=again]')!;
      if(win&&this.game.weekly.stage===2){
        action.dataset.act='locker';
        action.textContent='VIEW REWARDS';
      }else action.textContent=win?'NEXT STAGE':'RETRY STAGE';
    }
    const recap = document.createElement('div');
    recap.className = 'recap';
    while (el.children.length > 1) recap.append(el.firstElementChild!);
    el.prepend(recap);
    this.drawScoreboard($('resSb'), m, 6);
  }

  private drawScoreboard(el: HTMLElement, m: Match, limit: number) {
    if(m.zombies)return setHTML(el,zombieBoard(m,esc));
    const pt = m.player.team;
    const table = (team: number) => {
      const rows = [...m.teams[team]].sort((a, b) => b.score - a.score).slice(0, limit);
      return `<div class="panel sb"><h4 style="color:${team === pt ? COL.friend : COL.enemy}"><span>${factionName(TEAMS[team].faction).toUpperCase()}</span><span>${m.opts.training ? '∞' : Math.ceil((m.frontier?.scores??m.tickets)[team])}</span></h4>
        <table><tr><th>Soldier</th><th>Class</th><th>K</th><th>D</th><th>Score</th></tr>${rows.map((s) => `<tr class="${s.isPlayer ? 'me' : ''} ${s.state === 'dead' ? 'dead' : ''}"><td>${esc(s.name)}</td><td>${CLASSES[s.cls].icon} ${CLASSES[s.cls].name}</td><td>${s.kills}</td><td>${s.deaths}</td><td>${Math.round(s.score)}</td></tr>`).join('')}</table></div>`;
    };
    setHTML(el, table(pt) + table(1 - pt));
  }

  // ---------------------------------------------------------------- per-frame

  frame(dt: number) {
    const g = this.game, m = this.m;
    if(m&&g.state==='results'&&this.modalKind==='highlights')this.highlights.draw($('modalBox'),g.mapBase,dt);
    if(m&&g.match===m&&!m.hunt&&!m.frontier&&!m.zombies&&!m.frostfall&&!m.opts.training&&!g.bench&&!g.testing&&(g.state==='playing'||g.state==='command'||g.state==='deploy'))this.highlights.record(m);
    if (!m) return;
    this.slow -= dt;
    const slow = this.slow <= 0;
    if (slow) { this.slow = 0.1; this.shop.update(m); }
    if (g.state === 'deploy') {
      if (slow && g.spectate) {
        const t = g.specTarget;
        $('specAssume').classList.toggle('hidden', !t || !!m.control.reason(t) || !!g.bench);
        setText($('specName'), t ? t.name.toUpperCase() : 'NO ONE LEFT TO FOLLOW');
        setText($('specSub'), t ? `${factionName(TEAMS[t.team].faction)} · ${CLASSES[t.cls].name} · ${t.vehicle ? t.vehicle.spec.name : AI_STATE_NAMES[t.ai ? t.ai.state : 0]} · ${Math.ceil(t.hp)} HP` : '');
      } else if (slow) this.updateDeploy(m);
      return;
    }
    if (g.state !== 'playing' && g.state !== 'paused') return;
    this.fast(dt, m);
    if (slow) this.slowHud(m);
    if (this.mapOpen) {
      this.mapT -= dt;
      if (this.mapT <= 0) {
        this.mapT = 0.07;
        $('trailClear').hidden=!this.trail.target;
        this.bigMap.trail=this.trail.path;
        this.bigMap.draw(m);
      }
    }
  }

  private updatePerspective() {
    const third = this.game.pc?.thirdPerson ?? this.game.settings.data.thirdPerson;
    for (const button of $('deployView').querySelectorAll('button')) {
      button.setAttribute('aria-pressed',String((button.dataset.v === 'third') === third));
    }
  }

  private updateDeploy(m: Match) {
    this.updatePerspective();
    const g = this.game, p = m.player, pt = p.team;
    const started = g.teamLocked;
    setHTML($('depScore'), m.opts.training ? '<span class="t">TRAINING</span>' : `<span class="f">${TEAMS[pt].short} <b>${Math.ceil((m.frontier?.scores??m.tickets)[pt])}</b></span><span class="t">${fmtTime(m.duration - m.time)}</span><span class="e"><b>${Math.ceil((m.frontier?.scores??m.tickets)[1 - pt])}</b> ${TEAMS[1 - pt].short}</span>`);
    setHTML($('factions'), TEAMS.map((t) => `<button class="card ${g.choice.team === t.id ? 'sel' : ''}" data-act="team" data-v="${t.id}" ${started && g.choice.team !== t.id ? 'disabled' : ''}><span class="swatch" style="background:${t.css}"></span>${insigniaSvg(t, 22)}<span><b>${factionName(t.faction)}</b><i>${m.battle.mode==='breakthrough'?(t.id?'Defend the pass':'Escort the Colossus'):t.motto}</i></span>${started && g.choice.team !== t.id ? '<span class="tag">Locked</span>' : ''}</button>`).join(''));
    setHTML($('classes'), this.classCards(), fillPortraits);
    const c = CLASSES[g.choice.cls];
    const fixed=m.opts.training||!!g.testing,kit=fixed?kitFor(c.id,null):savedKit(c.id);
    $('kitOpen').hidden=fixed;
    m.shop.preview(c.id,kit.id);
    setText($('kitOpen'),'Kit · '+kit.title);
    const fieldSlots=[...kitSlots(kit,!!(m.hunt||m.frontier||m.frostfall))];
    const melee=m.loot?.gear.melee;
    if(melee&&!kit.melee)fieldSlots.push(melee.baseId);
    const issued=fieldSlots.map((s,i)=>{
      const gear=i===0?m.loot?.gear.primary:i===1&&WEAPONS[s].kind==='gun'?m.loot?.gear.secondary:
        arsenalItem(s)?.slot==='melee'?melee:undefined;
      const name=gear?.name??(i===0 ? WEAPONS[m.shop.equipped].name+(m.shop.level?' · Tier '+m.shop.level:'') : WEAPONS[s].name);
      return '<span>'+esc(name)+'</span>';
    });
    setHTML($('classInfo'), `${classMovement(c.id)}${esc(kit.id==='standard'?c.desc:kit.description)}<div class="perk">${esc(c.perk)}</div><div class="load">${issued.join('')}<span>${c.grenades}× Frag</span></div>`);
    const pts = m.spawnPoints(pt,true);
    if (!pts.some((q) => q.key === g.choice.spawn && q.ok)) g.choice.spawn = (pts.find((q) => q.ok) ?? pts[0]).key;
    setHTML($('spawns'), pts.map((q) => `<button class="card ${q.ok ? 'ok' : 'bad'} ${g.choice.spawn === q.key ? 'sel' : ''}" data-act="spawn" data-v="${q.key}" ${q.ok ? '' : 'disabled'}><span class="ico">${m.drop ? m.drop.active?'GO':'LZ' : q.kind === 'hq' ? 'HQ' : q.kind === 'rally' ? 'RP' : q.kind === 'fob' ? 'OP' : m.objectives[q.obj].def.id}</span><span><b>${esc(q.name)}</b><i>${esc(q.note)}</i></span><span class="tag">${q.ok ? 'Ready' : q.kind === 'fob' ? 'Unavailable' : 'Contested'}</span></button>`).join(''));
    setText($('depSquadH'), 'Squad ' + m.squadName(pt, m.player.squad));
    $('cmdBtn').classList.toggle('hidden', m.opts.training||!!m.frontier||!!m.drop?.active);
    $('depPlan').classList.toggle('hidden', m.opts.training || !p.spawnCount);
    setHTML($('depSquad'), m.squad.map((s) => `<div class="sq-row">${classPortrait(s.isPlayer ? g.choice.cls : s.cls)}<span>${esc(s.name)}</span><span class="st">${m.drop?.active ? 'Ready to board' : s.isPlayer ? 'Awaiting deployment' : s.state === 'alive' ? AI_STATE_NAMES[s.ai!.state] : s.state === 'down' ? 'Incapacitated' : 'Redeploying'}</span></div>`).join(''), fillPortraits);
    const btn = $<HTMLButtonElement>('deployBtn');
    const wait = Math.ceil(p.respawnT);
    const out = !isFinite(p.respawnT);
    const noTickets = !m.opts.training && m.tickets[pt] <= 0;
    btn.disabled = wait > 0 || noTickets;
    setText(btn, out ? 'NO RESPAWNS THIS BATTLE' : noTickets ? 'NO TICKETS REMAINING' : wait > 0 ? `REDEPLOY IN ${wait}` : m.drop?.active ? 'BOARD AIRSHIP' : 'DEPLOY');
    $('specBtn').style.display = g.expedition || p.spawnCount > 0 ? '' : 'none';
    const spawn=pts.find(q=>q.key===g.choice.spawn)??pts[0];
    if(spawn) this.trail.update(m,spawn,true);
    const suggestion=spawn && !m.opts.training && !this.trail.target ? nextLandmark(m,spawn) : undefined;
    $('trailPlan').hidden=!!m.opts.training;
    $('trailBtn').hidden=!suggestion&&!this.trail.target;
    setText($('trailBtn'),suggestion?'Trail to '+suggestion.name:'Clear trail');
    setText($('trailHint'),this.trail.target?this.trail.label():'Select a spawn or tap terrain to plot a trail');
    this.depMap.trail=this.trail.path;
    this.depMap.draw(m, { spawns: pts, selected: g.choice.spawn });
  }

  private fast(dt: number, m: Match) {
    const g = this.game, p = m.player, pc = g.pc!, cam = g.gr.camera;
    const W = window.innerWidth, H = window.innerHeight;
    const mobile = !!g.touch;
    const alive = p.state === 'alive';
    $('hud').classList.toggle('chase',!mobile && pc.thirdPerson && !p.vehicle && !pc.build.open);
    this.abilityHUD.update(g,m);
    const nextIron=m.colossus ? ironTarget(m,p.team) : -1;
    // compass
    if (!mobile) {
      const heading = ((-pc.yaw * 180 / Math.PI) % 360 + 360) % 360;
      $('compassStrip').style.transform = `translateX(${210 - (heading + 180) * 4}px)`;
      for (let i = 0; i < this.cpips.length; i++) {
        const o = m.objectives[i], pip = this.cpips[i];
        const b = Math.atan2(o.def.x - p.pos.x, -(o.def.z - p.pos.z)) * 180 / Math.PI;
        let d = b - heading; d = ((d + 540) % 360) - 180;
        if (Math.abs(d) >= 50 || !m.known(o, p.team) || m.colossus && i!==nextIron) { pip.show(false); continue; }
        pip.place(210 + d * 4, 0, '', o.owner < 0 ? COL.neutral : o.owner === p.team ? COL.friend : COL.enemy);
      }
    }
    // crosshair
    cam.updateMatrixWorld();
    const ch = $('crosshair');
    const inVeh = !!p.vehicle;
    const mount = p.vehicle?.mountAt(p.seat);
    const primary = p.vehicle?.operator === p;
    $('markers').classList.toggle('hidden',pc.watchingDrop);
    const celebrating=!!activeCelebration(p,m.time);
    $('hud').classList.toggle('celebrating',celebrating);
    const showCh = alive && !celebrating && !pc.watchingDrop && !pc.freeLook && !pc.build.open && (inVeh ? primary || !!mount : !p.holstered && !pc.scoped && !this.game.vm?.aimDotVisible);
    ch.style.opacity = showCh ? (!inVeh && p.sprinting ? '0.35' : '1') : '0';
    ch.classList.toggle('missile', mount?.kind === 'missile');
    const cycling = primary && p.vehicle!.cooldown > 0 && (!p.vehicle!.mech || !p.vehicle!.ammo || p.vehicle!.mech.frame === 'siege');
    ch.classList.toggle('offline', !!p.vehicle && (p.vehicle.gunOut || (primary && !p.vehicle.mech && !p.vehicle.ammo) || (!!mount && !mount.ammo)));
    ch.classList.toggle('cycling', cycling || (mount?.kind === 'missile' && mount.cooldown > 0));
    const focus = showCh && (inVeh || p.showBody) ? pc.projectFocus(this.v3) : null;
    const marker = $('hitmarker');
    ch.style.left = marker.style.left = focus ? (50 + 50*focus.x).toFixed(3)+'%' : '';
    ch.style.top = marker.style.top = focus ? (50 - 50*focus.y).toFixed(3)+'%' : '';
    const integrity=$('integrity'), damage=m.destruction.focus;
    const tracking=alive && !pc.freeLook && !pc.build.open && damage && m.time<m.destruction.focusUntil;
    integrity.classList.toggle('hidden',!tracking);
    if(tracking){
      const burning=m.destruction.fires.has(damage.shell);
      const hp=Math.ceil(100*damage.hp/damage.max);
      integrity.classList.toggle('burning',burning);
      const name=damage.shell.kind==='tower'?'Watchtower':'Building';
      setText(integrity.querySelector('span')!,hp?name+(burning?' · Burning':'')+' · '+hp+'%':name+' collapsed');
      integrity.querySelector('i')!.style.width=hp+'%';
    }
    if (showCh) {
      const pxr = (H / 2) / Math.tan((cam.fov * Math.PI) / 360);
      const gap = mount?.kind === 'missile' ? 15 : inVeh ? 10 : Math.min(60, pc.spread * pxr + 3);
      const c = ch.children as HTMLCollectionOf<HTMLElement>;
      // Keep the centre point through the whole transition, including iron sights.
      const bars = inVeh ? '1' : String(clamp(1 - pc.ads * 1.6, 0, 1));
      for (let i = 0; i < 4; i++) c[i].style.opacity = bars;
      c[0].style.left = -gap - 8 + 'px'; c[1].style.left = gap + 'px'; c[2].style.top = -gap - 8 + 'px'; c[3].style.top = gap + 'px';
    }
    // hit marker, damage indicators, vignette, toast
    this.hitT = Math.max(0, this.hitT - dt);
    marker.style.opacity = String(Math.min(1, this.hitT * 8));
    for (const d of this.dmgEls) {
      if (d.t <= 0) { if (d.el.style.opacity !== '0') d.el.style.opacity = '0'; continue; }
      d.t -= dt;
      const want = Math.atan2(-(d.x - p.pos.x), -(d.z - p.pos.z));
      d.el.style.opacity = String(clamp(d.t, 0, 1));
      d.el.style.transform = `rotate(${-angleDiff(pc.yaw, want)}rad)`;
    }
    this.vig = Math.max(0, this.vig - dt * 1.4);
    $('vig').style.opacity = String(clamp(this.vig + (alive && p.hp < 40 ? (40 - p.hp) / 55 : 0), 0, 1));
    {
      // pinned down or out of breath: the edges of the view close in (strength is a setting; reduced motion keeps it steady)
      const sd = this.game.settings.data;
      const tired = sd.tiredFx && alive ? clamp((0.3 - p.stamina) / 0.3, 0, 1) * 0.45 : 0;
      const sup = alive ? p.suppress * sd.suppressFx : 0;
      $('supp').style.opacity = String(clamp(Math.max(sup * 0.85, tired), 0, 0.9).toFixed(2));
    }
    if (this.toastT > 0) { this.toastT -= dt; if (this.toastT <= 0) $('toast').style.opacity = '0'; }
    if (this.noteT > 0) { this.noteT -= dt; if (this.noteT <= 0) $('note').style.opacity = '0'; }
    $('hud').classList.toggle('messages',this.noteT>0 || this.toastT>0);
    // telescopic sight
    {
      const sc = $('scope'), on = alive && pc.scoped && !p.vehicle;
      sc.classList.toggle('hidden', !on);
      if (on) setText($('scopeR'), p.slot.def.kind === 'optic' ? pc.opticZoom+'×'+(pc.rangeM?' · '+Math.round(pc.rangeM)+' m':'') :
        mobile ? pc.touchMagnification+'×' : '');
      $('crosshair').style.visibility = on ? 'hidden' : '';
    }
    // construction menu
    {
      const b = pc.build, on = alive && b.open, el = $('buildMenu');
      el.classList.toggle('hidden', !on);
      if (on) {
        el.classList.toggle('placing', !!b.kind);
        el.classList.toggle('blocked', !!b.err);
        setHTML(el, campPanel(g, m, b, esc));
      }
    }
    // prompt
    const pr = $('prompt');
    const has = alive && !!pc.prompt && !this.radialOpen;
    pr.classList.toggle('hidden', !has || inVeh);
    if (inVeh) {
      if (!mobile) setText($('vehAction'), has ? fieldKeys(pc.prompt, g) : '');
    } else if (has) {
      const camp = pc.build.open || pc.prompt.includes('[B]') || pc.prompt.includes('[U]');
      const prompt = g.touch ? touchWords(pc.prompt).replace('[DRAG] Release','[RELEASE]') :
        camp || m.zombies || m.frostfall ? fieldKeys(pc.prompt, g) : pc.prompt;
      setText($('promptT'), prompt);
      const progress=pc.breachProgress || pc.treatProg || pc.reviveTarget?.reviveProg || 0;
      $('promptB').style.width = progress*100+'%';
    }
    // world markers
    // Keep floating labels off the player on either shoulder. Project the
    // head once, using the camera's actual zoom and distance from the body.
    let bodyX=0, bodyTop=H, bodyRadius=0;
    if (mobile && p.showBody && !inVeh) {
      const head=this.v3.copy(p.pos);
      head.y+=p.bodyHeight+.25;
      const scale=H*.5/(Math.tan(cam.fov*Math.PI/360)*Math.max(.8,head.distanceTo(cam.position)));
      head.project(cam);
      bodyX=(1+head.x)*W*.5;
      bodyTop=(1-head.y)*H*.5;
      bodyRadius=scale*(p.prone ? .85 : .58);
    }
    const obscures=(xy:number[],halfWidth:number,below=0)=>mobile && (
      Math.abs(xy[0]-W/2)<halfWidth+18 && Math.abs(xy[1]-H/2)<26 ||
      bodyRadius>0 && xy[1]+below>=bodyTop && Math.abs(xy[0]-bodyX)<bodyRadius+halfWidth);
    const proj = (x: number, y: number, z: number, edge: boolean) => {
      const v = this.v3.set(x, y, z).project(cam);
      let sx = (v.x * 0.5 + 0.5) * W, sy = (-v.y * 0.5 + 0.5) * H;
      const behind = v.z > 1;
      if (behind) { if (!edge) return null; sx = W - sx; sy = H - 60; }
      if (edge && mobile) {
        sx = clamp(sx, 20, W - 20);
        sy = clamp(sy, 0.29*H, 0.68*H);
      } else if (edge) { sx = clamp(sx, 40, W - 40); sy = clamp(sy, 150, H - 130); }
      else if (sx < -50 || sx > W + 50 || sy < -50 || sy > H + 50) return null;
      return [sx, sy];
    };
    const assault=m.colossus?.assault;
    const rescuing=assault?.chains.sides.some(s=>s.active || s.winding);
    for (let i = 0; i < this.objMarks.length; i++) {
      const o = m.objectives[i], mark = this.objMarks[i], el = mark.el;
      if (rescuing || !m.known(o, p.team) || m.colossus && i!==nextIron) { mark.show(false); continue; }
      const s = proj(o.def.x, m.terrain.heightAt(o.def.x, o.def.z) + 11, o.def.z, true)!;
      const d = Math.hypot(o.def.x - p.pos.x, o.def.z - p.pos.z);
      if (assault && d < o.def.r || mobile && (d < o.def.r || obscures(s,18,32))) {
        mark.show(false);
        continue;
      }
      const col = o.owner < 0 ? COL.neutral : o.owner === p.team ? COL.friend : COL.enemy;
      // Keep the active diamond clear of the reticle. The distance is to
      // the playable boundary, so it reaches zero on the step into the ring.
      if(assault && !mobile) {
        const clearance=Math.max(0,1-Math.abs(s[0]-W/2)/86);
        const lift=Math.max(0,1-Math.abs(s[1]-H/2)/120);
        s[1]-=clearance*lift*72;
      }
      mark.place(assault ? s[0] : s[0] - 14, s[1] - 14, assault ? ' translateX(-50%)' : '',
        assault && o.owner!==p.team ? '#ffda83' : col, d < o.def.r ? '0.25' : '0.9');
      setText(el.children[1] as HTMLElement, assault ? Math.max(1,Math.ceil(d-o.def.r))+' m' : Math.round(d) + 'm');
      if (m.scenario) { const tg = m.scenario.tag(o.def.id, p.team); setText(el.children[2] as HTMLElement, tg); setClass(el.children[2] as HTMLElement, 'tg' + (tg ? ' on' : '') + (tg === 'DEFEND' ? ' def' : '')); }
    }
    for (const [s, mark] of this.solMarks) {
      if (s.isPlayer || s.state === 'dead' || !s.spawnCount || (s.vehicle || inVeh) && !s.vehicle?.mech) {
        mark.show(false);
        continue;
      }
      const sq = s.squad === p.squad, d2 = s.dist2(p);
      if (d2 >= 60 * 60 && !sq && s.state !== 'down' && !s.vehicle?.mech) { mark.show(false); continue; }
      const pos = proj(s.pos.x, s.pos.y + (s.vehicle?.mech ? s.vehicle.spec.height+.9 : s.state === 'down' ? 0.9 : 2.05), s.pos.z, false);
      if (!pos || obscures(pos,sq || s.state==='down' || s.bleed ? 50 : 14)) { mark.show(false); continue; }
      const d = Math.sqrt(d2), el = mark.el;
      setClass(el, 'mk s' + (s.state === 'down' ? ' down' : s.bleed ? ' hurt' : ''));
      mark.place(pos[0], pos[1], ' translate(-50%,-100%)', sq ? COL.squad : COL.friend, d > 40 && !sq ? '0.55' : '1');
      if(s.vehicle?.mech){
        const hull=Math.ceil(100*s.vehicle.hp/s.vehicle.spec.hp);
        setText(el,!mobile && d<50?s.name+' · '+hull+'%':'');
        continue;
      }
      setText(el, mobile && s.state !== 'down' && !s.bleed && (!sq || d > 20) ? '' : d < 30 || sq || s.state === 'down' ? s.name + (s.state === 'down' ? (s.draggedBy ? ' · being moved' : m.time < s.stabT ? ' · stable' : '') : s.bleed && d < 40 ? ' · bleeding' : '') : s.bleed && d < 40 ? 'bleeding' : '');
    }
    // rally point and outposts
    let fi = 0;
    let lastPin:number[]|undefined;
    const fx = (x: number, y: number, z: number, label: string, col: string, edge = false) => {
      // A distant waypoint clamped to an edge can land inside the lens.
      // Keep actual contact reports, which use the projected position.
      if (mobile && pc.scoped && edge) return;
      const mark = this.fxMarks[fi++];
      if (!mark) return;
      const s = proj(x, y, z, edge);
      if (!s) { mark.show(false); return; }
      if(m.zombies&&edge){
        // Blessings can both be behind the player, pinned to the same edge.
        const pad=mobile?Math.min(.32*W,Math.max(120,.25*W)):94;
        s[0]=clamp(s[0],pad,W-pad);
        s[1]=clamp(s[1],H*.33,H*.63);
        if(lastPin && Math.abs(lastPin[0]-s[0])<2*pad && Math.abs(lastPin[1]-s[1])<24)
          s[1]=lastPin[1]+(lastPin[1]>H/2?-26:26);
        lastPin=s;
      }
      if (obscures(s,4*label.length)) {mark.show(false);return;}
      mark.place(s[0], s[1], ' translate(-50%,-100%)', col);
      setText(mark.el, mobile ? label : label + ' ' + Math.round(Math.hypot(x - p.pos.x, z - p.pos.z)) + 'm');
    };
    if (m.rally && m.rally.team === p.team) fx(m.rally.x, m.rally.y + 2.2, m.rally.z, 'RALLY', COL.squad);
    const own=m.mechs?.personal;
    if(own?.alive && !own.driver && !m.mechs?.arriving)fx(own.pos.x,own.pos.y+own.spec.height+1,own.pos.z,'YOUR MECH',COL.amber,true);
    const target=pc.aimedVehicle;
    if(p.vehicle?.mech && target?.alive && target.team!==p.team)
      fx(target.pos.x,target.pos.y+target.spec.height+.6,target.pos.z,target.spec.name+' · '+Math.ceil(100*target.hp/target.spec.hp)+'%',COL.enemy);
    const guide = pc.build.truck;
    if (guide?.alive && guide.team === p.team && pc.build.guideUntil > m.time)
      fx(guide.pos.x, guide.pos.y + 3.4, guide.pos.z, 'SUPPLY TRUCK', COL.amber, true);
    for (const f of m.fobs) if (f.team === p.team && f !== pc.build.site)
      fx(f.x, f.y + 4.6, f.z, `OP · ${Math.floor(f.supplies)} SUPPLIES`, COL.friend);
    for (const q of m.points()) {
      if (m.hunt?.guard && q.label==='Supplies') continue; // Hunt markers also guides off-screen.
      fx(q.x, q.y, q.z, q.label.toUpperCase(), COL.amber);
    }
    if (p.team===0 && m.curtains.lines.length && m.battle.destruction!==false) {
      const goal=m.battle.mode==='siege'?m.objectives.find(o=>o.owner!==0 && m.mode.canCapture(m,o,0)):
        m.scenario?.sc.id==='bell-01' && m.scenario.goals[0].done?m.objectives[1]:undefined;
      if (goal) {
        const gate=m.curtains.blocking(HQ[0].x,goal.def.x);
        const weak=gate && m.curtains.lines.find(line=>line.gate===gate)?.walls.find(b=>b.initial===2);
        if (weak && Math.hypot(weak.x-p.pos.x,weak.z-p.pos.z)>7)
          fx(weak.x,weak.y+weak.h+.6,weak.z,'CRACKED WALL',COL.amber);
      }
    }
    this.huntHUD?.valley?.markers(proj,W,H,pc.yaw);
    this.huntHUD?.mountain?.markers(proj,W,H,pc.yaw);
    this.frontierHUD?.markers(m,fx);
    this.zombieHUD?.markers(m,fx);
    for(const u of m.colossus?.units??[]){
      if(rescuing||u.team!==p.team||m.colossus!.riding(p)||assault&&!u.active)continue;
      const loc=u.trip?.from??u.ladder;
      if(Math.hypot(loc.x-p.pos.x,loc.z-p.pos.z)<70)
        fx(loc.x,loc.y+2,loc.z,loc===u.ladder?'LADDER':'PICKUP',COL.amber);
      else fx(u.pos.x,u.deck.y+5,u.pos.z,u.state.toUpperCase(),COL.amber,true);
    }
    // contacts and positions the team has reported: a different shape for each kind, so colour is never the only cue
    if (m.marks.length && fi < this.fxMarks.length) {
      const limit = Math.min(mobile ? 2 : 7, this.fxMarks.length - fi);
      for (const i of this.reports.select(m.marks, p.team, p.pos.x, p.pos.z, limit)) {
        const q = m.marks[i];
        fx(q.x, q.y, q.z, MARK_GLYPH[q.kind] + ' ' + q.label.toUpperCase(), q.kind === 'ping' ? COL.amber : COL.enemy);
      }
    }
    if(alive)for(const c of m.caches){
      const d=Math.hypot(c.x-p.pos.x,c.z-p.pos.z);
      if(d<3 || d>(mobile?27:44) || c.readyAt>m.time)continue;
      fx(c.x,c.y+1.9,c.z,WEAPONS[c.id].name+' · '+fieldRole[c.id],fieldColor[c.id]);
    }
    // what the prompt is about
    {
      const f = pc.focus, el = $('focus'), s2 = f && alive && !this.radialOpen ? proj(f.x, f.y, f.z, false) : null;
      el.classList.toggle('hidden', !s2);
      if (s2 && f) {
        el.style.transform = `translate(${s2[0]}px,${s2[1]}px) translate(-50%,-50%)`;
        const remap=f.key==='E'||m.zombies&&f.key==='F';
        setText($('focusK'),remap?fieldKeys('['+f.key+']',g).slice(1,-1):f.key);
      }
    }
    for (; fi < this.fxMarks.length; fi++) this.fxMarks[fi].show(false);
    const ord = m.order;
    const showOrd = alive && (ord.type === 'defend' || ord.type === 'hold');
    const orderPos = showOrd && proj(ord.x, m.terrain.heightAt(ord.x, ord.z) + 1.2, ord.z, false);
    if (orderPos && !obscures(orderPos,28,18)) {
      this.ordMark.place(orderPos[0], orderPos[1], ' translate(-50%,-50%)', '');
      setText(this.ordMark.el, ord.type.toUpperCase());
    } else this.ordMark.show(false);
    // incapacitated overlay
    const down = p.state === 'down';
    $('downed').classList.toggle('show', down);
    if (down) {
      $('downBar').style.width = (p.downT / 24) * 100 + '%';
      $('giveBar').style.width = pc.giveUp * 100 + '%';
      $('revWrap').classList.toggle('hidden', !p.reviver && !p.aid);
      $('revBar').style.width = p.reviveProg * 100 + '%';
    }
  }

  /** One quiet line under the clock: what the mode wants from you, and the current optional event. */
  private modeLine(m: Match) {
    let el = document.getElementById('modeLine');
    if (!el) {
      el = document.createElement('div'); el.id = 'modeLine';
      el.style.cssText = 'position:absolute;left:50%;top:128px;transform:translateX(-50%);font:600 11px/1.5 Bahnschrift,"Segoe UI",sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#dfe6e8;text-align:center;text-shadow:0 1px 3px #000;white-space:nowrap;pointer-events:none';
      $('timer').parentElement!.appendChild(el);
    }
    const e = m.events?.active;
    // the standard modes already say everything through the objective chips and ticket bars
    const a = m.scenario ? m.scenario.hudGoals(m.player.team).join(' · ') || m.mode.status(m, m.player.team) : m.opts.training || m.battle.mode === 'conquest' || m.battle.mode === 'tdm' || m.battle.mode === 'koth' ? '' : m.mode.status(m, m.player.team);
    const b = e ? `<span style="color:${COL.amber}">◆ ${e.desc} · ${Math.max(0, Math.ceil(e.time))} s${e.progress > 0 && e.progress < 1 ? ' · ' + Math.round(e.progress * 100) + '%' : ''}</span>` : '';
    setHTML(el, a + (a && b ? '<br>' : '') + b);
  }

  private slowHud(m: Match) {
    const g = this.game, p = m.player, pt = p.team, pc = g.pc!;
    this.huntHUD?.draw(m,pc.yaw);
    this.frontierHUD?.draw(m,pc.yaw,this.mapOpen);
    this.zombieHUD?.draw(m,pc.yaw,g.touch?'Hold Revive':'Hold '+(g.input.padActive?'RB':keyName(g.settings.data.binds.KeyF??'KeyF'))+' to revive');
    const tr = m.opts.training;
    setText($('tkF'), tr || m.unlimited[pt] ? '∞' : String(Math.ceil(m.tickets[pt]))); setText($('tkE'), tr || m.unlimited[1 - pt] ? '∞' : String(Math.ceil(m.tickets[1 - pt])));
    this.modeLine(m);
    $('tkFb').style.width = clamp(m.tickets[pt] / m.ticketsStart, 0, 1) * 100 + '%'; $('tkEb').style.width = clamp(m.tickets[1 - pt] / m.ticketsStart, 0, 1) * 100 + '%';
    if(m.frontier){
      const scores=m.frontier.scores,total=Math.max(1,scores[0]+scores[1]);
      setText($('tkF'),String(scores[pt]));setText($('tkE'),String(scores[1-pt]));
      $('tkFb').style.width=(100*scores[pt]/total)+'%';$('tkEb').style.width=(100*scores[1-pt]/total)+'%';
    }
    setText($('timer'), tr ? 'TRAINING' : Number.isFinite(m.duration) ? fmtTime(Math.max(0,m.duration - m.time)) : fmtTime(m.time));
    let zone = -1;
    const escortTarget=m.colossus ? ironTarget(m,pt) : -1;
    const assault=m.colossus?.assault;
    for (let i = 0; i < m.objectives.length; i++) {
      const o = m.objectives[i], el = this.objChips[i];
      const known = m.known(o, pt);
      const letter=known ? o.def.id : '?';
      if (el.firstChild?.nodeType === 3 && el.firstChild.textContent!==letter) el.firstChild.textContent = letter;
      setClass(el, 'obj' + (!known ? ' u' : o.owner === pt ? ' f' : o.owner >= 0 ? ' e' : '') + (o.contested && known ? ' c' : '') + (i===escortTarget?' ironActive':''));
      const bar = el.children[0] as HTMLElement;
      const mine = pt === 0 ? -o.control : o.control;
      bar.style.width = (known?Math.abs(o.control):o.search?.[pt]??0) * 100 + '%';
      bar.style.background = mine > 0 ? COL.friend : COL.enemy;
      if ((!assault || i===escortTarget) && known && p.state === 'alive' &&
          (assault ? assault.inside(o) : Math.hypot(p.pos.x - o.def.x, p.pos.z - o.def.z) < o.def.r)) zone = i;
    }
    const cap = $('capture');
    cap.classList.toggle('hidden', zone < 0);
    if (zone >= 0) {
      const o = m.objectives[zone];
      const mine = pt === 0 ? -o.control : o.control;
      const label = o.contested ? 'CONTESTED' : o.owner === pt && mine >= 0.999 ? 'SECURED' : o.n[pt] > o.n[1 - pt] ? (o.owner === 1 - pt || mine < 0 ? 'NEUTRALISING' : 'CAPTURING') : o.n[pt] < o.n[1 - pt] ? 'LOSING' : 'HOLDING';
      const gated=m.colossus && o.owner!==pt && !m.mode.canCapture(m,o,pt);
      const status=gated ? zone===escortTarget?'AWAITING ESCORT':'SECTOR LOCKED' : label;
      const waking=assault && zone===0 && !m.colossus!.units[0].active;
      // The capture bar temporarily replaces the objective line, including on touch.
      setText($('capLabel'), waking ? 'HOLD A · WAKING THE COLOSSUS' : assault && (assault.holding || assault.chains.status || zone===escortTarget && !gated && assault.wardCountdown)
        ? m.mode.status(m,pt).toUpperCase()
        : o.crown?.broken?'BEACON SHATTERED':`${status} · ${o.def.id} ${o.def.name.toUpperCase()}`);
      const f = $('capF'), e = $('capE');
      const timed=waking ? m.colossus!.units[0].progress : assault?.holding ? assault.holdProgress : null;
      cap.classList.toggle('timed',timed!==null);
      f.style.background = timed!==null ? '#ffd27c' : COL.friend; e.style.background = COL.enemy;
      f.style.left = timed!==null ? '0' : '50%';
      f.style.width = (timed!==null ? timed*100 : Math.max(0,mine)*50) + '%';
      e.style.right = '50%'; e.style.width = (timed!==null ? 0 : Math.max(0,-mine)*50) + '%';
    }
    // vitals
    setText($('hpn'), String(Math.ceil(p.hp)));
    $('hpb').style.width = p.hp + '%';
    $('stb').style.width = Math.round(p.stamina * 100) + '%';
    setClass($('vitals'), (p.hp < 35 ? 'low' : '') + (p.winded ? ' winded' : '') + (p.bleed ? ' bleeding' : ''));
    setHTML($('medline'), (p.bleed ? `<b class="bl">◈ BLEEDING</b>` : p.injured ? `<b class="bl">HURT</b>` : '') + `<span>✚ ${p.bandages} bandage${p.bandages === 1 ? '' : 's'}</span>` + (p.cls === 'medic' ? `<span class="${p.medSupply < 20 ? 'lowkit' : ''}">Kit ${Math.round(p.medSupply)}%</span>` : ''));
    const stance = p.vehicle || p.state !== 'alive' ? '' : p.prone ? 'prone' : p.wallBrace > .5 ? 'braced' : p.crouch ? 'crouched' : '';
    setText($('clsName'), CLASSES[p.cls].icon + ' ' + CLASSES[p.cls].name + (stance ? ' · ' + stance : ''));
    // weapon
    const inVeh = !!p.vehicle;
    $('weapon').classList.toggle('hidden', inVeh || p.state !== 'alive');
    $('vehHud').classList.toggle('hidden', !inVeh);
    const bay=m.mechs, drop=bay?.arriving, call=$('mechCall');
    call.hidden=!bay || bay.arena || inVeh || p.state!=='alive' || bay.called && !drop && !bay.personal.alive;
    if(bay && !call.hidden){
      const key=keyName(g.settings.data.binds.Enter??'Enter');
      const button=g.input.touchMode?'Ready':g.input.padActive?'LT + Y':'['+key+'] Call';
      call.classList.toggle('ready',bay.ready);
      setText(call,drop ? (drop.impact>m.time?'Mech inbound · '+(drop.impact-m.time).toFixed(1)+' s':'Mech landed') :
        bay.called ? bay.personal.spec.name+' · '+Math.round(p.pos.distanceTo(bay.personal.pos))+' m' :
        bay.ready ? button+' · '+bay.personal.spec.name : 'Mech · '+bay.score+' / '+MECH_COST);
    }
    $('hud').classList.toggle('piloting',!!p.vehicle?.mech);
    if(p.vehicle?.mech){
      const v=p.vehicle, f=MECH_FRAMES[p.vehicle.mech.frame];
      const status=v.abilityUntil>m.time?'Active '+Math.ceil(v.abilityUntil-m.time)+'s':v.abilityReady>m.time?Math.ceil(v.abilityReady-m.time)+'s':'Ready';
      setText($('vehName'),v.spec.name+' · '+Math.ceil(v.hp)+' hull');
      $('vehHp').style.width=(100*v.hp/v.spec.hp)+'%';
      const stock=v.ammo?v.ammo+' / '+v.spec.ammo:'Reloading '+v.cooldown.toFixed(1)+'s';
      setText($('vehInfo'),stock+' · '+f.ability+' · '+status);
    } else if (inVeh) {
      const v = p.vehicle!;
      const rideLesson = g.drill?.drill.id === 'riders';
      const driverTip = g.input.touchMode && !rideLesson && v.type === 'truck' && p.seat === 0 ? pc.campAction.replace('[B]', '•••') : '';
      setText($('vehName'), (driverTip || v.spec.name) + (v.railLength ? (v.delivered ? ' · Delivered' : ' · '+Math.ceil(v.railLength-v.railDistance)+'m') : v.requested ? ' · Clear seats for recovery' : v.afloat ? ' · Afloat' : v.tow ? ' · Tow '+Math.round(100*v.tow.hp/v.tow.spec.hp)+'%' : '') + (m.battle.fuel && v.spec.move === 'ground' ? ' · Fuel '+Math.ceil(v.fuel)+'%' : ''));
      $('vehHp').style.width = (v.hp / v.spec.hp) * 100 + '%';
      const ms = compState(v.mob), es = compState(v.eqp);
      const mount = v.mountAt(p.seat);
      const speed = Math.round(Math.abs(v.speed) * 3.6) + ' km/h';
      const status = [speed];
      if (v.spec.move === 'air') status.push('Alt ' + Math.round(v.alt) + ' m');
      if (v.spec.gun) {
        const wait = v.ammo && v.cooldown > 0 ? ' · ' + v.cooldown.toFixed(1) + ' s' : '';
        const stock = v.ammo ? v.ammo + '/' + v.spec.ammo + wait : 'Rearm at HQ';
        status.push((v.spec.gun === 2 ? 'Shells ' : 'Cannon ') + stock);
      }
      if (mount) {
        const wait = mount.kind === 'missile' && mount.ammo > 0 && mount.cooldown > 0 ? ' · ' + mount.cooldown.toFixed(1) + ' s' : '';
        const stock = mount.ammo ? mount.ammo + '/' + mount.capacity + wait : 'Rearm at HQ';
        status.unshift((mount.kind === 'missile' ? 'Missiles ' : 'Gun ') + stock);
      }
      if (!rideLesson && v.spec.cargo && (!g.touch || !mount)) status.push(Math.floor(v.cargo) + ' supplies', Math.floor(v.ammoCargo) + ' ammo');
      const gear = v.spec.gun || v.mounts.length ? 'Weapon' : 'Equipment';
      if (g.touch) {
        status.unshift(v.seatRole(p.seat));
        if (!mount) status.push(v.seats.filter(Boolean).length + '/' + v.seats.length + ' aboard');
        if (ms !== 'ok') status.push('Mobility ' + COMP_NAME[ms]);
        if (es !== 'ok') status.push(gear + ' ' + COMP_NAME[es]);
        setText($('vehInfo'), status.join(' · '));
      } else {
        const component = (name: string, state: typeof ms) =>
          `<span class="cs ${state}">${state === 'ok' ? '●' : state === 'damaged' ? '◐' : '○'} ${name} ${COMP_NAME[state]}</span>`;
        const seats = v.seats.map((o, i) =>
          `<span class="seat ${o === p ? 'me' : ''}">${i + 1} ${v.seatRole(i)}: ${o ? (o === p ? 'you' : esc(o.name)) : '—'}</span>`);
        setHTML($('vehInfo'), status.join(' · ') + '<br>' + component('Mobility', ms) + ' ' + component(gear, es) + '<br>' + seats.join(' '));
      }
    } else if (p.state === 'alive') {
      const sl = p.slot, d = sl.def;
      const a = $('ammo');
      if (p.holstered) {
        setHTML(a, '<small style="margin:0">HANDS FREE</small>');
        setClass(a,'ammo');
      }
      else if (isFieldWeapon(d.id)) {
        setHTML(a,d.id==='emberwake'?Math.ceil(100*sl.ammo/d.mag)+'<small>% FUEL</small>':sl.ammo+'<small> PULSES</small>');
        setClass(a,'ammo'+(sl.ammo<=d.mag*.25?' low':''));
      }
      else if (arsenalItem(d.id)?.family==='melee') { setHTML(a,'∞<small> MELEE</small>'); setClass(a,'ammo'); }
      else if (d.kind === 'gun') { setHTML(a, p.reloadT > 0 ? `<small style="margin:0">RELOADING</small>` : `${sl.ammo}<small>/ ${sl.reserve}</small>${d.modes.length > 1 ? `<em class="fm">${FIRE_MODE_NAMES[p.fireMode]}</em>` : ''}`); setClass(a, 'ammo' + (sl.ammo <= d.mag * 0.25 ? ' low' : '')); }
      else if (d.kind === 'grenade') { setHTML(a, `${p.grenades}<small>FRAG</small>`); setClass(a, 'ammo'); }
      else if (d.kind==='optic') { setHTML(a,pc.opticZoom+'×<small> REPORT</small>'); setClass(a,'ammo'); }
      else if (d.kind === 'ammo' || d.kind === 'sandbag') { setHTML(a, `${sl.ammo}<small>/ ${d.mag}</small>`); setClass(a, 'ammo'); }
      else { setHTML(a, `<small style="margin:0">${d.kind === 'medkit' ? 'HOLD FIRE TO HEAL' : 'HOLD FIRE TO REPAIR'}</small>`); setClass(a, 'ammo'); }
      setText($('wname'), p.holstered ? g.touch ? 'Tap Draw' : g.input.padActive ? 'RT to draw' : 'Click or pick a slot' : d.name);
      if (!g.touch) {
        const key = g.input.padActive ? 'View + X' : keyName(g.settings.data.binds.Quote ?? 'Quote');
        setHTML($('slots'), p.slots.map((s, i) => `<span data-k="Digit${i + 1}" class="slot ${!p.holstered && i === p.cur ? 'on' : ''}"><b>${i + 1}</b>${s.def.name.split(' ').slice(-1)[0]}</span>`).join('')
          + `<span data-k="Quote" class="slot ${p.holstered ? 'on' : ''}"><b>${esc(key)}</b>${p.holstered ? 'Draw' : 'Holster'}</span>`
          + `<span data-k="KeyG" class="slot ${p.grenades ? '' : 'empty'}"><b>G</b>${p.grenades}× Frag</span><span data-k="KeyT" class="slot ${p.smokes ? '' : 'empty'}"><b>T</b>${p.smokes}× Smoke</span>`);
      }
    }
    // squad
    const ordName: Record<string, string> = { none: 'Free', follow: 'Follow', attack: 'Attack', defend: 'Defend', hold: 'Hold', regroup: 'Regroup' };
    const squadTitle=m.zombies?'SURVIVORS':`SQUAD ${m.squadName(p.team, p.squad).toUpperCase()}${m.rewards?' · '+m.squad.length:''} · ${ordName[m.order.type].toUpperCase()}${m.order.type === 'attack' && m.order.obj >= 0 ? ' ' + m.objectives[m.order.obj].def.id : ''}`;
    if (!g.touch || this.mapOpen) this.squadHUD.update(m, squadTitle);
    // incapacitated message
    if (p.state === 'down') {
      const canSwitch = !m.zombies && !m.frostfall && m.teams[pt].some(s => !m.control.reason(s));
      $('downSwitch').classList.toggle('hidden', !canSwitch);
      if (canSwitch) {
        const key = g.settings.data.binds.Backquote;
        const shortcut = key ? keyName(key) : Object.values(g.settings.data.binds).includes('KeyP') ? 'Backquote' : 'P';
        setText($('downSwitch'), (g.touch ? 'PAUSE' : '['+shortcut+']') + ' · SWITCH TO A LIVING ALLY');
      }
      let best: Soldier | null = null, bd = 1e9;
      for (const s of m.teams[pt]) if ((m.zombies || s.cls === 'medic') && s.state === 'alive' && !s.isPlayer) { const d = s.dist2(p); if (d < bd) { bd = d; best = s; } }
      const responder=m.tasks.owner(p);
      const help=m.zombies ? (best?best.name.toUpperCase()+' · '+Math.round(Math.sqrt(bd))+' M · '+Math.ceil(p.downT)+' S LEFT':'SQUAD DOWN') :
        best ? `NEAREST MEDIC: ${best.name.toUpperCase()} · ${Math.round(Math.sqrt(bd))}M` : 'NO MEDIC AVAILABLE';
      setText($('downMsg'), p.aid ? p.aid.toUpperCase()+' · '+Math.floor(p.reviveProg*100)+'%' : p.vehicle?.spec.heal ? 'ABOARD MEDICAL TRANSPORT' : p.draggedBy ? 'ASSISTED BY ' + p.draggedBy.name : p.reviver ? `${p.reviver.name.toUpperCase()} IS REVIVING YOU` : responder ? responder.name.toUpperCase()+' ON THE WAY · '+Math.round(responder.pos.distanceTo(p.pos))+' m' : help);
    }
    // fps
    const fps = $('fps');
    fps.classList.toggle('hidden', !g.settings.data.showFps);
    if (g.settings.data.showFps) setText(fps, `${g.gr.fps.toFixed(0)} FPS  ${g.gr.frameMs.toFixed(1)} ms\n${g.gr.backend} · ${g.settings.data.quality} · ${Math.round(g.gr.dynScale * g.settings.data.renderScale * 100)}% · ${g.gr.renderSize().join('×')}`);
    if (this.scoreOpen) this.drawScoreboard($('scoreboard'), m, 99);
    if (p.state==='alive') this.trail.update(m,p.pos);
    if (this.mapOpen) setText($('mapOrder'), m.zombies ? m.mode.status(m,pt) : 'Current order: ' + ordName[m.order.type] + (m.order.obj >= 0 && m.order.type !== 'follow' ? ' · ' + m.objectives[m.order.obj].def.name : ''));
    if (!g.touch || (!this.mapOpen && !this.scoreOpen)) this.drawMinimap(m);
    if (tr) {
      const run = this.game.drill;
      if (g.parkour) setHTML($('train'),parkourPanel(g,g.parkour.run,esc));
      else if (g.touch) {
        const step = run?.drill.steps.find(st => !run.has(st.flag));
        const title = run ? run.drill.title : 'Free practice';
        const goal = step ? step.flag==='trial' && run?.drill.transport==='recovery' ? '••• → Tow, then park to repair' : touchDrill(step.flag, step.text) : run ? 'Complete' : 'Choose Next Drill in •••';
        setHTML($('train'), `<b>${esc(title)}</b><div>${esc(goal)}</div>`);
      } else if (!run) setHTML($('train'), `<h3>Training ground</h3><p>Free practice. Press <kbd>Page Down</kbd> to start the drills.</p>`);
      else {
        const d = run.drill, i = DRILL_IDS.indexOf(d.id), next = d.steps.find((st) => !run.has(st.flag));
        setHTML($('train'), `<h3>${d.group} · drill ${i + 1} of ${DRILLS.length}</h3><b class="dt">${d.title}${run.finished ? ' <span>complete</span>' : ''}</b><p>${d.brief}</p>`
          + d.steps.map((st) => `<div class="${run.has(st.flag) ? 'ok' : st === next ? 'cur' : ''}">${d.id === 'outposts' || d.group === 'Vehicles' ? esc(fieldKeys(st.text, g)) : st.text}</div>`).join('')
          + `<p class="dkeys"><kbd>Home</kbd> go to the drill area · <kbd>PgDn</kbd> next · <kbd>PgUp</kbd> previous<br>${this.game.trainProg.count} of ${DRILLS.length} drills completed</p>`);
      }
    }
  }

  private drawMinimap(m: Match) {
    const cv = $<HTMLCanvasElement>('minimap'), ctx = cv.getContext('2d')!, S = cv.width;
    const p = m.player, base = this.game.mapBase;
    const range = m.zombies ? 42 : MAP.skyfall ? 51 : p.vehicle ? 170 : 115;
    const k = base.width / (MAP_HALF * 2), sc = S / (range * 2);
    ctx.fillStyle = '#0e1214'; ctx.fillRect(0, 0, S, S);
    ctx.drawImage(base, (p.pos.x - range + MAP_HALF) * k, (p.pos.z - range + MAP_HALF) * k, range * 2 * k, range * 2 * k, 0, 0, S, S);
    const X = (x: number) => (x - p.pos.x + range) * sc, Z = (z: number) => (z - p.pos.z + range) * sc;
    const pt = p.team, t = m.time;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '700 11px Bahnschrift, "Segoe UI", sans-serif';
    if (m.territory) drawTerritory(ctx, m, pt, (x) => X(x), (z) => Z(z), sc * TERR_CELL, false);
    drawCurtains(ctx,m,X,Z,sc,.85,true);
    if (this.trail.target) drawTrail(ctx,this.trail.path,X,Z,.8);
    const reach=m.colossus && m.battle.map==='titans-reach';
    const nextSector = reach ? ironTarget(m,pt) : -1;
    for (const o of m.objectives) {
      if (!m.known(o, pt)) continue;
      // Only the current assignment follows the rim of the map. The other
      // sectors line up almost due east or west and would stack on top of it.
      if (reach && o.idx!==nextSector &&
          Math.max(Math.abs(o.def.x-p.pos.x),Math.abs(o.def.z-p.pos.z)) > range-9/sc) continue;
      const c = o.owner < 0 ? COL.neutral : o.owner === pt ? COL.friend : COL.enemy;
      const x = clamp(X(o.def.x), 9, S - 9), y = clamp(Z(o.def.z), 9, S - 9);
      ctx.beginPath(); ctx.arc(X(o.def.x), Z(o.def.z), o.def.r * sc, 0, 6.283); ctx.fillStyle = c + '30'; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 1; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 8, 0, 6.283); ctx.fillStyle = 'rgba(10,14,18,0.9)'; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = c; ctx.fillText(o.def.id, x, y + 0.5);
    }
    drawCaches(ctx,m,X,Z,.85,true);
    const plan = this.game.pc?.build;
    const ring = (x: number, z: number, metres: number, color: string) => {
      ctx.beginPath(); ctx.arc(X(x), Z(z), metres * sc, 0, Math.PI * 2);
      ctx.strokeStyle = color; ctx.lineWidth = 1.25; ctx.stroke();
    };
    if (plan?.open && plan.site) {
      ctx.setLineDash([4, 3]); ring(plan.site.x, plan.site.z, BUILD.radius, COL.friend); ctx.setLineDash([]);
      if (plan.kind === 'turret') ring(plan.x, plan.z, WARD.range, plan.err ? COL.enemy : COL.squad);
    }
    for (const st of m.built) if (st.team === pt && st.kind === 'turret') {
      const ready = m.wardStatus(st) === 'Guarding';
      if (ready && plan?.open) ring(st.x, st.z, WARD.range, COL.squad);
      ctx.fillStyle = ready ? COL.squad : COL.amber;
      ctx.fillText('◆', X(st.x), Z(st.z));
    }
    for (const f of m.fobs) {
      if (f.team !== pt) continue;
      const x = clamp(X(f.x), 7, S - 7), y = clamp(Z(f.z), 7, S - 7);
      ctx.fillStyle = 'rgba(10,14,18,0.9)'; ctx.fillRect(x - 7, y - 6, 14, 12); ctx.strokeStyle = COL.friend; ctx.lineWidth = 1.5; ctx.strokeRect(x - 7, y - 6, 14, 12);
      ctx.fillStyle = COL.friend; ctx.font = '700 9px Bahnschrift, "Segoe UI", sans-serif'; ctx.fillText('OP', x, y + 0.5);
    }
    if (m.rally && m.rally.team === pt) {
      const x = clamp(X(m.rally.x), 7, S - 7), y = clamp(Z(m.rally.z), 7, S - 7);
      ctx.fillStyle = COL.squad; ctx.beginPath(); ctx.moveTo(x, y - 6); ctx.lineTo(x + 6, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 6, y); ctx.fill();
      ctx.fillStyle = '#0a0e12'; ctx.font = '700 8px Bahnschrift, "Segoe UI", sans-serif'; ctx.fillText('R', x, y + 0.5);
    }
    ctx.font = '700 11px Bahnschrift, "Segoe UI", sans-serif';
    const hq = HQ[pt];
    if (!m.zombies && !m.frostfall && Math.abs(hq.x - p.pos.x) < range && Math.abs(hq.z - p.pos.z) < range) { ctx.fillStyle = COL.friend; ctx.fillText('HQ', X(hq.x), Z(hq.z)); }
    for (const v of m.vehicles) {
      if (!v.alive || v.team !== pt || v === p.vehicle) continue;
      ctx.save(); ctx.translate(X(v.pos.x), Z(v.pos.z)); ctx.rotate(-v.yaw);
      ctx.fillStyle = 'rgba(170,205,235,0.9)'; ctx.fillRect(-2.5, -4, 5, 8); ctx.restore();
    }
    for (const s of m.soldiers) {
      if (s.isPlayer || s.state === 'dead' || s.spawnCount === 0 || s.vehicle) continue;
      const x = X(s.pos.x), y = Z(s.pos.z);
      if (x < 0 || y < 0 || x > S || y > S) continue;
      if (s.team !== pt) {
        if (s.state !== 'alive' || (t - s.spottedT > 3 && t - s.lastShotT > 1.5 && !(s.zombie&&p.dist2(s)<18*18))) continue;
        ctx.fillStyle = COL.enemy; ctx.beginPath(); ctx.moveTo(x, y - 4); ctx.lineTo(x + 4, y); ctx.lineTo(x, y + 4); ctx.lineTo(x - 4, y); ctx.fill();
      } else {
        ctx.fillStyle = s.squad === p.squad ? COL.squad : COL.friend;
        if (s.state === 'down') { ctx.fillRect(x - 4, y - 1, 8, 2); ctx.fillRect(x - 1, y - 4, 2, 8); }
        else { ctx.beginPath(); ctx.arc(x, y, 2.8, 0, 6.283); ctx.fill(); }
      }
    }
    for (const q of m.marks) {
      if (q.team !== pt || q.kind === 'order' || q.kind === 'note') continue;
      const x = X(q.x), y = Z(q.z);
      if (x < 4 || y < 4 || x > S - 4 || y > S - 4) continue;
      drawMark(ctx, q.kind, x, y, 1, q.kind === 'ping' ? COL.amber : COL.enemy, 1 - Math.max(0, (t - q.t0) / q.life - 0.7) / 0.3);
    }
    if(m.hunt?.valley)valleyPins(ctx,m,X,Z,S,sc);
    if(m.hunt?.mountain)mountainPins(ctx,m,X,Z,S,sc);
    if(m.hunt&&(!m.hunt.guard||m.hunt.engaged||!m.hunt.hp))huntPin(ctx,clamp(X(m.hunt.pos.x),10,S-10),clamp(Z(m.hunt.pos.z),10,S-10),1,m.hunt.state==='fallen');
    if(m.frontier)frontierPins(ctx,m,X,Z,1,true);
    if(m.frostfall)this.game.frost?.pins(ctx,X,Z,S);
    if(m.zombies?.phase==='escape')dawnGatePin(ctx,clamp(X(m.zombies.exit.x),9,S-9),clamp(Z(m.zombies.exit.z),9,S-9),1,true);
    const trial=m.zombies?.target;
    if(trial)nightTrialPin(ctx,trial,clamp(X(trial.pos.x),9,S-9),clamp(Z(trial.pos.z),9,S-9),1,true);
    if(m.colossus)ironPins(ctx,m,X,Z,1,true);
    ctx.save(); ctx.translate(S / 2, S / 2); ctx.rotate(-this.game.pc!.yaw);
    ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.beginPath(); ctx.moveTo(0, 0); ctx.arc(0, 0, 46, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#0a0e12'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, -7); ctx.lineTo(5, 5); ctx.lineTo(0, 2.5); ctx.lineTo(-5, 5); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
  }
}
