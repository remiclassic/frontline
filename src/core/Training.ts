import { progressStore } from './CaptainStorage';
import type { ClassId } from '../config';
import { PARKOUR_STEPS, validSplits } from './Parkour';
import { notifyStitchFeat } from './StitchFeats';

/**
 * The training facility: a set of short, optional drills. Each drill is a handful of things to do, in any order;
 * the game raises a flag when it sees one done. Completion is remembered between sessions.
 * This file is pure data and bookkeeping, so it can be tested without a browser.
 */
export interface DrillStep { flag: string; text: string; }
export interface Drill {
  id: string;
  group: 'Basics' | 'Squad' | 'Roles' | 'Medical' | 'Logistics' | 'Vehicles' | 'Tools';
  title: string;
  brief: string;
  steps: DrillStep[];
  /** the class the drill is done as; the player is re-equipped when it starts */
  cls?: ClassId;
  transport?: import('../config').BattleConfig['transport'];
  /** battlefield it runs on when not the training ground */
  map?: string;
  /** where "travel to drill area" puts the player */
  area: 'hq' | 'range' | 'objective' | 'rover' | 'truck' | 'heli' | 'boat' | 'none';
  /** done outside a match (the editor): steps are remembered as soon as they happen */
  offline?: boolean;
}

export const DRILLS: Drill[] = [
  { id: 'movement', group: 'Basics', title: 'Movement', area: 'hq',
    brief: 'Getting around on foot. Sprinting is fast but loud and lowers your weapon; crouching and going prone steady your aim and make you harder to see.',
    steps: [{ flag: 'move', text: 'Walk with W A S D' }, { flag: 'sprint', text: 'Sprint: hold Left Shift while moving forward' }, { flag: 'crouch', text: 'Crouch with C' }, { flag: 'prone', text: 'Press H to go prone. Move to crawl and fire as usual.' }, { flag: 'jump', text: 'Jump with Space' }, { flag: 'lean', text: 'Hold Z or X to lean. Stay near a wall to brace and look up to aim high.' }] },
  { id: 'weapons', group: 'Basics', title: 'Weapons', area: 'range',
    brief: 'Targets stand on the range in front of your base. Short bursts are far more accurate than holding the trigger, and aiming down the sights tightens your fire.',
    steps: [{ flag: 'ads', text: 'Aim down the sights: hold right mouse' }, { flag: 'fire', text: 'Fire with left mouse' }, { flag: 'hit', text: 'Hit a range target' }, { flag: 'reload', text: 'Reload with R' }, { flag: 'switch', text: 'Draw your sidearm with 2, then your rifle with 1' }, { flag: 'inspect', text: 'Inspect your weapon with I' }] },
  { id: 'equipment', group: 'Basics', title: 'Grenades and smoke', area: 'range',
    brief: 'Fragmentation grenades clear cover. Smoke blocks sight for both sides, so use it to cross open ground or to reach a wounded teammate.',
    steps: [{ flag: 'grenade', text: 'Throw a frag grenade with G' }, { flag: 'smoke', text: 'Throw a smoke grenade with T' }] },
  { id: 'handling', group: 'Basics', title: 'Stamina, fire modes and free look', area: 'range',
    brief: 'Sprinting uses stamina (the thin bar under your health): run it dry and you must catch your breath before sprinting again, and your aim wanders while you are winded. N changes the fire selector. Holding Left Alt turns your head without turning your weapon.',
    steps: [{ flag: 'fireMode', text: 'Change the fire mode with N' }, { flag: 'freeLook', text: 'Hold Left Alt and look around' }, { flag: 'tired', text: 'Sprint until the stamina bar is half empty' }, { flag: 'wheel', text: 'Scroll the mouse wheel to change equipment' }] },
  { id: 'capture', group: 'Basics', title: 'Capturing objectives', area: 'objective',
    brief: 'Battles are won by holding objectives. Stand inside the marked area: the bar under the crosshair fills while your side has more soldiers there than the enemy.',
    steps: [{ flag: 'inZone', text: 'Walk into the objective area' }, { flag: 'capture', text: 'Stay until the objective is yours' }] },
  { id: 'squad', group: 'Squad', title: 'Squad commands', area: 'hq',
    brief: 'You lead a squad of four. Hold Q, move the mouse to an order and release. Follow keeps them with you; Hold and Defend fix them in place; Attack sends them at an objective.',
    steps: [{ flag: 'order', text: 'Hold Q and give any order' }, { flag: 'order2', text: 'Give a different order' }] },
  { id: 'map', group: 'Squad', title: 'Tactical map', area: 'hq',
    brief: 'The map shows objectives, friendly positions, vehicles and spotted enemies. Clicking an objective on it sends your squad there.',
    steps: [{ flag: 'map', text: 'Open the tactical map with M' }, { flag: 'mapOrder', text: 'Click an objective to send your squad to it' }] },
  { id: 'rally', group: 'Squad', title: 'Rally points', area: 'hq',
    brief: 'A rally point is a forward spawn for your squad only. Place one somewhere hidden near the fight; it is lost if the enemy overruns it.',
    steps: [{ flag: 'rally', text: 'Place a rally point with the period key' }] },
  { id: 'medic', group: 'Roles', title: 'Medic', cls: 'medic', area: 'hq',
    brief: 'One of your squad has been wounded and another is down. Select the medical kit and hold fire while facing a wounded teammate; walk up to a downed one and hold F to revive.',
    steps: [{ flag: 'heal', text: 'Heal the wounded teammate with the medical kit' }, { flag: 'revive', text: 'Revive the downed teammate: hold F' }] },
  { id: 'firstaid', group: 'Medical', title: 'First aid: bleeding', cls: 'rifleman', area: 'hq',
    brief: 'A solid hit can leave you bleeding: you lose health slowly and cannot recover until the wound is dressed. Everyone carries two bandages. You and the soldier in front of you are both wounded.',
    steps: [{ flag: 'bandage', text: 'Dress your own wound: hold K' }, { flag: 'bandageMate', text: 'Face the wounded soldier and hold K to dress theirs' }] },
  { id: 'casualty', group: 'Medical', title: 'Casualties: first aid and dragging', cls: 'rifleman', area: 'hq',
    brief: 'Only medics can revive, but anyone can help. First aid holds a downed soldier\'s timer for a while, and dragging moves them out of the line of fire and toward a medic.',
    steps: [{ flag: 'stabilise', text: 'Stand over the downed soldier and hold F to give first aid' }, { flag: 'dragStart', text: 'Take hold of them with J' }, { flag: 'drag', text: 'Drag them at least 8 metres, then press J to let go' }] },
  { id: 'engineer', group: 'Roles', title: 'Engineer', cls: 'engineer', area: 'rover',
    brief: 'Engineers build cover and keep vehicles running. The scout car beside you has been damaged.',
    steps: [{ flag: 'sandbag', text: 'Select sandbags and place a wall with left mouse' }, { flag: 'repair', text: 'Select the repair tool and hold fire facing the damaged vehicle' }] },
  { id: 'recon', group: 'Roles', title: 'Scout and Squad Leader: reporting', cls: 'scout', area: 'range',
    brief: 'Cycle the field optic between 2×, 4× and 6× with R or Zoom. Anything you report appears on the map and the HUD of your whole team for a short while. Y (or the middle mouse button) reports whatever is under your crosshair; the field optic sees much further and tells you the range.',
    steps: [{ flag: 'optic', text: 'Select the field optic and look through it: hold right mouse' }, { flag: 'spot', text: 'Report a range target: left mouse with the optic, or Y' }, { flag: 'ping', text: 'Mark a position on the ground with Y' }] },
  { id: 'marksman', group: 'Roles', title: 'Marksman', cls: 'marksman', area: 'range',
    brief: 'The marksman rifle fires one aimed shot at a time and hits hard at any range. It is slow to bring up, so set up before the enemy arrives, and stay with your squad: you are weak up close.',
    steps: [{ flag: 'scope', text: 'Look through the scope: hold right mouse' }, { flag: 'hit', text: 'Hit a range target' }, { flag: 'longHit', text: 'Hit a target from more than 60 m away' }] },
  { id: 'crew', group: 'Roles', title: 'Vehicle Specialist', cls: 'crewman', area: 'rover',
    brief: 'A vehicle with a specialist aboard patches itself up to working order when it is halted. The scout car beside you has been badly damaged.',
    steps: [{ flag: 'enter', text: 'Get in: E' }, { flag: 'crewFix', text: 'Stay halted until the vehicle is back above half strength' }] },
  { id: 'logistics', group: 'Logistics', title: 'Ammunition', cls: 'support', area: 'hq',
    brief: 'Support gunners carry ammunition for the squad. Drop a box, then stand on it to refill.',
    steps: [{ flag: 'ammoBox', text: 'Select the ammunition box and drop one with left mouse' }, { flag: 'resupply', text: 'Fire some rounds, then resupply from the box' }] },
  { id: 'outposts', group: 'Logistics', title: 'Forward camps & defenses', area: 'truck', cls: 'engineer',
    brief: 'A forward camp (OP) lets the team deploy closer and restock. In battle, drive at least 90 m from HQ. This truck is already there. Any class can build. Engineers finish faster.',
    steps: [
      { flag: 'enterTruck', text: 'Use [E] to enter the supply truck and again to exit' },
      { flag: 'fob', text: 'Face open ground. Press [B] to preview, then [LMB] to place the camp' },
      { flag: 'supply', text: 'Press [F] in the build menu to unload the truck' },
      { flag: 'campWall', text: 'Choose Sandbag wall [1]. Step sideways until it fits and press [LMB]' },
      { flag: 'campWard', text: 'Choose Ward turret [8]. Place it on clear ground and stay nearby until it finishes' },
    ] },
  { id: 'riders', group: 'Vehicles', title: 'Ride with your squad', area: 'truck',
    brief: 'Your squad is aboard the parked Mule. Join the rear bench crew and look out over the mounted gun.',
    steps: [
      { flag: 'rearSeat', text: 'Press [X] to take the rear bench gun' },
      { flag: 'riderView', text: 'Press [C] for the gunner’s view' },
      { flag: 'rideExit', text: 'Press [E] to step out of the truck' },
    ] },
  { id: 'driving', group: 'Vehicles', title: 'Driving', area: 'rover',
    brief: 'W and S drive, A and D steer, Space brakes. X changes seat, C switches between the chase and seat cameras. Vehicles are fast but draw fire.',
    steps: [{ flag: 'enter', text: 'Get into the scout car with E' }, { flag: 'drive', text: 'Drive 100 metres' }, { flag: 'seat', text: 'Change camera with C' }, { flag: 'exit', text: 'Stop and get out with E' }] },
  { id: 'helicopter', group: 'Vehicles', title: 'Helicopter', area: 'heli',
    brief: 'Space climbs, Left Ctrl descends. W flies forward and A or D turns. Pilots launch missiles. Switch seats to try the left and right door guns. Land gently.',
    steps: [{ flag: 'enterHeli', text: 'Board the helicopter with E' }, { flag: 'climb', text: 'Climb above 15 metres' }, { flag: 'fly', text: 'Fly 150 metres' }, { flag: 'land', text: 'Land gently and stay in one piece' }] },
  { id: 'aircrew', group: 'Vehicles', title: 'Kestrel aircrew', area: 'heli',
    brief: 'Your squad is hovering over the valley. Each door gun has its own field of fire and ammunition.',
    steps: [
      { flag: 'pilotLaunch', text: 'Press [LMB] to launch a missile as pilot' },
      { flag: 'leftBurst', text: 'Press [X] for the left door and hold fire' },
      { flag: 'rightBurst', text: 'Press [X] for the right door and hold fire' },
      { flag: 'returnPilot', text: 'Press [X] to return to the pilot seat' },
    ] },
  { id: 'boat', group: 'Vehicles', title: 'Boat', map: 'coast', area: 'boat',
    brief: 'This drill runs on Storm Coast. Boats handle like cars on ice: they turn wide and take time to stop. Run the bow onto a beach to land troops.',
    steps: [{ flag: 'enterBoat', text: 'You start at the helm: push the throttle with W' }, { flag: 'sail', text: 'Sail 120 metres' }, { flag: 'boatTurn', text: 'Bring the boat round through a half turn' }] },
  { id:'photo',group:'Basics',title:'Woodland portrait',area:'hq',
    brief:'Pause and choose Photo Mode. Drag to look, adjust Zoom and preview sunset. Back returns to pause. Resume to continue.',
    steps:[{flag:'openPhoto',text:'Open Photo Mode from pause'},{flag:'framePhoto',text:'Change the zoom or light preset'},{flag:'returnPhoto',text:'Close Photo Mode and resume'}] },
  { id:'fieldpack',group:'Basics',title:'Field pack',area:'hq',
    brief:'Backspace or More → Pack opens your supplies. Try a shoulder view and greet the squad.',
    steps:[{flag:'view',text:'Use V to switch to third person'},{flag:'signal',text:'Send a wave, point or cheer'}] },
  { id:'river',group:'Basics',title:'River crossing',area:'none',
    brief:'Move toward the bank. Sprint uses stamina, so ease off and float when tired.',
    steps:[{flag:'float',text:'Swim on the surface'},{flag:'ashore',text:'Reach dry ground'}] },
  { id:'haven',group:'Medical',title:'Haven evacuation',area:'none',cls:'rifleman',
    brief:'Take your squadmate to the parked Haven. Approach the passenger seats and leave the vehicle stationary for five seconds.',
    steps:[{flag:'lift',text:'Press J to drag, then E to carry'},{flag:'aboard',text:'Walk to the Haven and press E to load'},{flag:'treated',text:'Wait for your teammate to leave the Haven'}] },
  { id:'roof',group:'Basics',title:'Tower lookout',area:'none',map:'frostwatch',
    brief:'Walk straight onto the ladder and keep moving forward to climb. At the top, use the ladder again and move backward to descend.',
    steps:[{flag:'summit',text:'Hold W to reach the tower roof'},{flag:'backDown',text:'Press E by the ladder, then hold S to descend'}] },
  { id:'parkour',group:'Basics',title:'Parkour time trial',area:'none',
    brief:'Sprint across the start stripe. Slide, run along the left wall, kick away and scramble onto the high platform. Beat your best time.',
    steps:PARKOUR_STEPS },
  { id:'banners',group:'Squad',title:'Opening the gate',area:'none',map:'oakheart',
    brief:'Practise opening the gate with either brass winch, then cross the bridge. In Castle Siege, hold Use up close to force a gate or breach a wall.',
    steps:[{flag:'openGate',text:'Press E beside a brass gate winch'},{flag:'crossGate',text:'Pass through to the courtyard'}] },
  ...([
    ['sidecar','Pipit sidecar','Drive with the stick or W and S. The sidecar rider controls the gun.'],
    ['amphibian','Otter ferry','Drive out of the river. The ferry switches to wheels on shore.'],
    ['recovery','Bison recovery','Brake with Space or Brake within 13 m of the empty truck. Use R or More → Tow. Stay parked until the hull passes 75%. Release with R or More → Release.'],
    ['plane','Swift biplane','Hold UP or Space to climb. Turn with the stick or A and D. Descend with DOWN or Ctrl. Pilots launch missiles and the rear gunner covers the tail.'],
    ['train','Ironwood Express','Push forward or hold W to deliver a shipment. The rails handle steering.'],
    ['airship','Cloudberry airship','Rise with UP or Space. Release the controls to hover and switch to either side gun. DOWN or Ctrl lands.']
  ] as const).map(([transport,title,brief]):Drill=>({
    id:'ride-'+transport,transport,group:'Vehicles',title,brief,area:'rover',
    steps:[{flag:'pilot',text:'Take the driver seat'},{flag:'trial',text:transport==='train'?'Reach the end of the track':transport==='recovery'?'Attach and repair the truck':transport==='amphibian'?'Leave the water':transport==='plane'||transport==='airship'?'Climb above 15 m':'Drive 30 metres'}]
  })),
  { id: 'editor', group: 'Tools', title: 'Battlefield editor', area: 'none', offline: true,
    brief: 'Build your own battlefield from the main menu: Editor. Sculpt terrain with the Raise, Lower, Flatten and Smooth brushes, paint surfaces, place buildings and objectives, then press Test to play it at once. The validation panel tells you what a map still needs.',
    steps: [{ flag: 'editorOpen', text: 'Open the editor from the main menu' }, { flag: 'editorSculpt', text: 'Shape the ground with a terrain brush' }, { flag: 'editorTest', text: 'Press Test to play your battlefield' }] },
];

export const DRILL_IDS = DRILLS.map((d) => d.id);
export const drillById = (id: string) => DRILLS.find((d) => d.id === id) ?? DRILLS[0];

const KEY = 'frontline.training.v1';
type Store = Pick<Storage, 'getItem' | 'setItem'>;

/** What has been completed, kept in local storage. Unknown or damaged data is ignored rather than trusted. */
export class TrainingProgress {
  done = new Set<string>();
  parkourBest:readonly number[]=[];
  /** Adding a drill must not rescind Pathfinder or the Crown in an existing save. */
  legacyPathfinder=false;
  /** steps of offline drills seen so far */
  seen = new Set<string>();
  /** Only a preference. The medal and its grade always come from completed training. */
  featured: Drill['group'] | 'Crown' | null = null;
  constructor(private store?:Store|null) {
    try {
      if(this.store===undefined)this.store=progressStore();
      const o = JSON.parse(this.store?.getItem(KEY) ?? 'null');
      if (o && Array.isArray(o.done)) for (const id of o.done) if (DRILL_IDS.includes(id)) this.done.add(id);
      if (validSplits(o?.parkourBest)) this.parkourBest=o.parkourBest;
      if (o && (o.parkourBest===undefined || o.legacyPathfinder===true)) {
        this.legacyPathfinder=DRILLS.every(d=>d.group!=='Basics'||d.id==='parkour'||this.done.has(d.id));
      }
      if (o && Array.isArray(o.seen)) for (const f of o.seen) if (typeof f === 'string' && f.length < 30) this.seen.add(f);
      if (o?.featured === 'Crown' || DRILLS.some(d => d.group === o?.featured)) this.featured = o.featured;
    } catch { /* start fresh */ }
  }
  private save(milestone=false) {
    try {
      if(!this.store)return;
      const raw=JSON.stringify({
        done:[...this.done], seen:[...this.seen], featured:this.featured,
        parkourBest:this.parkourBest, legacyPathfinder:this.legacyPathfinder,
      });
      this.store.setItem(KEY,raw);
      if(milestone&&this.store.getItem(KEY)===raw)notifyStitchFeat(this.store);
    } catch { /* storage unavailable */ }
  }
  recordParkour(splits:readonly number[]) {
    if (!validSplits(splits) || splits.at(-1)! >= (this.parkourBest.at(-1) ?? Infinity)) return;
    const first=!this.parkourBest.length;
    this.parkourBest=splits.slice();
    this.save(first);
  }
  feature(medal: TrainingProgress['featured']) { this.featured = medal; this.save(); }
  complete(id: string) {
    if (this.done.has(id) || !DRILL_IDS.includes(id)) return false;
    this.done.add(id);
    const group=drillById(id).group,section=DRILLS.filter(d=>d.group===group);
    const done=section.filter(d=>this.done.has(d.id)).length;
    this.save((group==='Basics'&&done===1)||done===section.length);
    return true;
  }
  /** A step of an offline drill happened. Returns the drill it completed, if any. */
  note(flag: string): Drill | null {
    if (this.seen.has(flag)) return null;
    const d = DRILLS.find((q) => q.offline && q.steps.some((s) => s.flag === flag));
    if (!d) return null;
    this.seen.add(flag); this.save();
    if (d.steps.every((s) => this.seen.has(s.flag)) && this.complete(d.id)) return d;
    return null;
  }
  reset() { this.done.clear(); this.seen.clear(); this.featured = null; this.parkourBest=[]; this.legacyPathfinder=false; this.save(); }
  get count() { return this.done.size; }
  /** The first drill not yet completed, after `from` when given; wraps round. Null when everything is done. */
  next(from?: string, group?: Drill['group']): Drill | null {
    const i0 = from ? DRILL_IDS.indexOf(from) + 1 : 0;
    for (let k = 0; k < DRILLS.length; k++) {
      const d = DRILLS[(i0 + k) % DRILLS.length];
      if ((!group || d.group === group) && !this.done.has(d.id) && !d.offline) return d;
    }
    return null;
  }
}

/** One attempt at a drill: which steps have been seen since it started. */
export class DrillRun {
  flags = new Set<string>();
  finished = false;
  constructor(public drill: Drill, private progress: TrainingProgress) {
    if (drill.offline) for (const s of drill.steps) if (progress.seen.has(s.flag)) this.flags.add(s.flag);
  }
  /** Raise a flag. Returns 'step' when it ticks a step of this drill, 'done' when that completes the drill. */
  mark(flag: string): '' | 'step' | 'done' {
    if (this.finished || this.flags.has(flag) || !this.drill.steps.some((s) => s.flag === flag)) return '';
    this.flags.add(flag);
    if (this.drill.steps.every((s) => this.flags.has(s.flag))) { this.finished = true; this.progress.complete(this.drill.id); return 'done'; }
    return 'step';
  }
  has(flag: string) { return this.flags.has(flag); }
  get doneSteps() { return this.drill.steps.filter((s) => this.flags.has(s.flag)).length; }
}
