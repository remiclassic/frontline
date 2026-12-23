import { FACTIONS, DEFAULT_FACTIONS, factionPair, type FactionDef, type FactionId } from './sim/Factions';
import { registerArsenal } from './core/Arsenal';
export type ClassId = 'leader' | 'rifleman' | 'medic' | 'engineer' | 'support' | 'marksman' | 'scout' | 'crewman';
export type WeaponKind = 'gun' | 'medkit' | 'repair' | 'ammo' | 'grenade' | 'sandbag' | 'optic';

export interface WeaponDef {
  id: string;
  name: string;
  kind: WeaponKind;
  dmg: number;
  rpm: number;
  mag: number;
  reserve: number;
  reload: number;
  auto: boolean;
  hip: number;
  ads: number;
  recoil: number;
  range: number;
  zoom: number;
  /** audio flavour: 0 rifle, 1 light, 2 lmg, 3 pistol */
  snd: number;
  /** fire modes the selector offers, first one is the default */
  modes: FireMode[];
  /** how strongly near misses from this weapon pin soldiers down */
  suppress: number;
}
export type FireMode = 'auto' | 'burst' | 'semi';
export const FIRE_MODE_NAMES: Record<FireMode, string> = { auto: 'AUTO', burst: 'BURST', semi: 'SINGLE' };

/** selectors that differ from the default (automatic weapons: auto + single; others: single) */
const MODES_BY_ID: Record<string, FireMode[]> = { smr: ['auto', 'burst', 'semi'], carbine: ['auto', 'burst', 'semi'], lmg: ['auto'], pdw: ['auto', 'burst'] };

const gun = (id: string, name: string, dmg: number, rpm: number, mag: number, reserve: number, reload: number, auto: boolean,
  hip: number, ads: number, recoil: number, range: number, zoom: number, snd: number): WeaponDef =>
  ({ id, name, kind: 'gun', dmg, rpm, mag, reserve, reload, auto, hip, ads, recoil, range, zoom, snd, modes: MODES_BY_ID[id] ?? (auto ? ['auto', 'semi'] : ['semi']), suppress: snd === 2 ? 0.2 : snd === 3 ? 0.06 : 0.11 });
const tool = (id: string, name: string, kind: WeaponKind, mag: number): WeaponDef =>
  ({ id, name, kind, dmg: 0, rpm: 120, mag, reserve: 0, reload: 0, auto: true, hip: 0, ads: 0, recoil: 0, range: 0, zoom: 1, snd: 0, modes: ['auto'], suppress: 0 });

export const WEAPONS: Record<string, WeaponDef> = {
  rifle: gun('rifle', 'KR-7 Sentinel', 30, 620, 30, 150, 2.3, true, 0.026, 0.003, 1.0, 90, 1.4, 0),
  smr: gun('smr', 'Wren SMR', 24, 720, 25, 125, 1.9, true, 0.028, 0.005, 0.75, 60, 1.25, 1),
  carbine: gun('carbine', 'Stoat Carbine', 26, 700, 30, 120, 2.1, true, 0.024, 0.0045, 0.85, 70, 1.3, 1),
  lmg: gun('lmg', 'Bulwark LMG', 27, 660, 100, 300, 4.2, true, 0.042, 0.008, 0.7, 95, 1.3, 2),
  pistol: gun('pistol', 'P9 Sidearm', 26, 400, 12, 48, 1.3, false, 0.018, 0.006, 1.3, 35, 1.15, 3),
  dmr: gun('dmr', 'Heron DMR', 55, 230, 10, 60, 2.7, false, 0.06, 0.0012, 1.7, 190, 3.2, 0),
  pdw: gun('pdw', 'Marten PDW', 22, 800, 30, 150, 1.7, true, 0.022, 0.006, 0.6, 50, 1.2, 1),
  optic: { ...tool('optic', 'Field Optic', 'optic', 1), zoom: 4 },
  medkit: tool('medkit', 'Medical Kit', 'medkit', 1),
  repair: tool('repair', 'Repair Tool', 'repair', 1),
  ammo: tool('ammo', 'Ammo Box', 'ammo', 2),
  grenade: tool('grenade', 'Frag Grenade', 'grenade', 1),
  sandbag: tool('sandbag', 'Sandbag Kit', 'sandbag', 3),
};
registerArsenal(WEAPONS);
// Append after the armoury to preserve the equipment indices in actor recordings.
// Field finds have no reserve and cannot be bought, saved to a kit or resupplied.
WEAPONS.emberwake = { ...gun('emberwake', 'Emberwake', 10, 600, 80, 0, 0, true, .008, .004, .03, 14, 1.08, 2), modes:['auto'], suppress:0 };
WEAPONS.shatterbell = gun('shatterbell', 'Shatterbell', 88, 72, 4, 0, 0, false, .02, .004, 1.45, 92, 1.28, 2);

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  desc: string;
  slots: string[];
  grenades: number;
  speed: number;
  icon: string;
  /** how the class handles: all 1 = the rifleman baseline */
  handling: Handling;
  /** what makes the class different, in one line for the selection screen */
  perk: string;
  /** most soldiers of this class in one squad when role limits are on (0 = no limit) */
  limit: number;
}
export interface Handling {
  /** time to raise the sights (higher = slower) */ ads: number;
  /** weapon sway and spread while tired or pinned */ sway: number;
  /** how fast sprinting uses stamina (higher = tires sooner) */ stamina: number;
  /** weapon swap time */ swap: number;
}
const H = (ads = 1, sway = 1, stamina = 1, swap = 1): Handling => ({ ads, sway, stamina, swap });

export const CLASSES: Record<ClassId, ClassDef> = {
  rifleman: { id: 'rifleman', name: 'Rifleman', role: 'Frontline assault', desc: 'Balanced rifle, sidearm and extra grenades. The backbone of every push.', slots: ['rifle', 'pistol', 'grenade'], grenades: 3, speed: 1, icon: '▲', handling: H(), perk: 'Extra grenades and the most rifle ammunition.', limit: 0 },
  medic: { id: 'medic', name: 'Medic', role: 'Heal and revive', desc: 'Light rifle and medical kit. Heals teammates and revives the incapacitated.', slots: ['smr', 'pistol', 'medkit'], grenades: 1, speed: 1.03, icon: '✚', handling: H(0.9, 1, 0.9, 0.9), perk: 'Revives the fallen and heals with the medical kit.', limit: 2 },
  engineer: { id: 'engineer', name: 'Engineer', role: 'Repair and fortify', desc: 'Carbine, repair tool and sandbag kit. Keeps vehicles alive and builds cover.', slots: ['carbine', 'pistol', 'repair', 'sandbag'], grenades: 1, speed: 1, icon: '⬢', handling: H(0.95, 1, 1.05, 1), perk: 'Builds cover and repairs vehicles.', limit: 2 },
  support: { id: 'support', name: 'Support', role: 'Suppress and resupply', desc: 'Light machine gun and ammo boxes. Deep magazines, slightly slower on foot.', slots: ['lmg', 'pistol', 'ammo'], grenades: 1, speed: 0.9, icon: '◆', handling: H(1.35, 1.25, 1.3, 1.3), perk: 'Machine gun that pins the enemy down; carries ammunition boxes.', limit: 1 },
  leader: { id: 'leader', name: 'Squad Leader', role: 'Command · marks targets · steadies the squad', desc: 'Rifle, sidearm and a field optic. Keeps the squad together and tells the team what it sees.', slots: ['rifle', 'pistol', 'optic', 'grenade'], grenades: 2, speed: 1, icon: '★', handling: H(), perk: 'Soldiers near the leader shake off suppression faster; rally points last longer; marks stay up longer.', limit: 1 },
  marksman: { id: 'marksman', name: 'Marksman', role: 'Long range · scoped rifle', desc: 'Scoped single-shot rifle and a sidearm. Covers the squad from a distance.', slots: ['dmr', 'pistol', 'grenade'], grenades: 1, speed: 0.97, icon: '⌖', handling: H(1.25, 0.75, 1.1, 1.15), perk: 'Scoped single-shot rifle: two hits at any range, steady hands, slow to bring up.', limit: 1 },
  scout: { id: 'scout', name: 'Scout', role: 'Recon · fast · hard to notice', desc: 'Compact automatic, sidearm and a field optic. Finds the enemy first and reports it.', slots: ['pdw', 'pistol', 'optic'], grenades: 1, speed: 1.08, icon: '◎', handling: H(0.85, 1, 0.65, 0.85), perk: 'Runs furthest, is noticed later by the enemy, and marks contacts from far away with the field optic.', limit: 1 },
  crewman: { id: 'crewman', name: 'Vehicle Specialist', role: 'Vehicle crew · field repairs', desc: 'Carbine, sidearm and a repair tool. Gets the most out of any vehicle.', slots: ['carbine', 'pistol', 'repair'], grenades: 1, speed: 1, icon: '⛭', handling: H(), perk: 'A vehicle with a specialist aboard repairs itself when halted and reloads its gun faster.', limit: 2 },
};
/** What a squad is for. It changes who the commander sends where, not what its soldiers can do. */
export type SquadKind = 'infantry' | 'vehicle' | 'logistics' | 'recon';
export const SQUAD_KINDS: Record<SquadKind, { name: string; icon: string; desc: string }> = {
  infantry: { name: 'Infantry', icon: '▲', desc: 'Takes and holds objectives on foot.' },
  vehicle: { name: 'Vehicle crew', icon: '⛭', desc: 'Its soldiers take the vehicles at base first.' },
  logistics: { name: 'Logistics', icon: '▣', desc: 'Drives the supply trucks: outposts, construction and ammunition.' },
  recon: { name: 'Recon', icon: '◎', desc: 'Reports contacts more often and is sent ahead of the others.' },
};
export const MAX_SQUADS = 12, MAX_SQUAD_SIZE = 9;

export const CLASS_IDS: ClassId[] = ['leader', 'rifleman', 'medic', 'engineer', 'support', 'marksman', 'scout', 'crewman'];
/** The four classes that existed before 0.5: saved progress for them is kept exactly as it was. */
export const ORIGINAL_CLASSES: ClassId[] = ['rifleman', 'medic', 'engineer', 'support'];
/** Who is in a squad, in the order seats are filled: smaller squads take the first few. Three patterns rotate so a team has every role. */
export const SQUAD_TEMPLATES: ClassId[][] = [
  ['leader', 'medic', 'support', 'rifleman', 'engineer', 'marksman'],
  ['leader', 'medic', 'scout', 'crewman', 'rifleman', 'support'],
  ['leader', 'medic', 'marksman', 'engineer', 'support', 'rifleman'],
];
/** The squad around a soldier who has already taken `taken`: that role is removed from the pattern (or a rifleman, if the pattern has none). */
export function squadAround(taken: ClassId, template: ClassId[], size: number): ClassId[] {
  const list = template.slice(0, size);
  let i = list.indexOf(taken);
  if (i < 0) i = list.lastIndexOf('rifleman');
  if (i < 0) i = list.length - 1;
  list.splice(i, 1);
  return list;
}

/** A side in the current battle: team 0 fights from the west, team 1 from the east, each as one faction. */
export interface TeamDef extends Omit<FactionDef, 'id'> {
  id: number;
  faction: FactionId;
}
const sideOf = (f: FactionId, id: number): TeamDef => ({ ...FACTIONS[f], id, faction: f });

/** The two sides of the battle being played. Swapped in place by setFactions, so everything that reads TEAMS[team] follows. */
export const TEAMS: TeamDef[] = [sideOf(DEFAULT_FACTIONS[0], 0), sideOf(DEFAULT_FACTIONS[1], 1)];

/** Make the two sides these factions (west, east). Unknown ids and mirror match-ups fall back as factionPair explains. */
export function setFactions(want?: readonly string[] | null) {
  const [a, b] = factionPair(want);
  if (TEAMS[0].faction !== a) TEAMS[0] = sideOf(a, 0);
  if (TEAMS[1].faction !== b) TEAMS[1] = sideOf(b, 1);
  return [a, b] as [FactionId, FactionId];
}
/** A short key for the current pair, for caches of anything coloured by faction. */
export const factionKey = () => TEAMS[0].faction + '.' + TEAMS[1].faction;

export const SOLDIER_NAMES = [
  'Halvorsen', 'Okafor', 'Brandt', 'Reyes', 'Castellan', 'Mbeki', 'Lindqvist', 'Tanaka', 'Voss', 'Arroyo', 'Kowalczyk', 'Nasser',
  'Draper', 'Ilves', 'Moreau', 'Stavros', 'Quinn', 'Petrov', 'Adeyemi', 'Hargrove', 'Solberg', 'Renner', 'Calloway', 'Iwata',
  'Zubiri', 'Marek', 'Thorne', 'Oyelaran', 'Falk', 'Delacroix',
];

export const SQUAD_NAMES = ['Vega', 'Atlas', 'Kestrel', 'Onyx', 'Harrier', 'Cobalt', 'Juniper', 'Sable', 'Tundra', 'Marlin', 'Quartz', 'Ember', 'Bastion', 'Drift', 'Larch', 'Osprey', 'Flint'];

export const TICKETS_START = 250;
export const MATCH_SECONDS = 15 * 60;
export const TEAM_SIZE = 12;
export const RESPAWN_TIME = 8;
export const DOWN_TIME = 24;

export const RADIO = {
  ackFollow: ['On you.', 'Copy, forming up.', 'Moving to your position.'],
  ackAttack: ['Copy, pushing {obj}.', 'Moving on {obj}.', 'Wilco, assaulting {obj}.'],
  ackDefend: ['Digging in.', 'Copy, holding this ground.', 'Setting up a perimeter.'],
  ackHold: ['Holding here.', 'Staying put.', 'Copy, hold position.'],
  ackRegroup: ['Falling back to you.', 'Regrouping.', 'On the way, hold tight.'],
  ackMedic: ['Medic inbound, hang on.', 'Coming to you, stay low.'],
  noMedic: ['No medic available right now.'],
  ackAmmo: ['Ammo coming your way.', 'Resupply inbound.'],
  noAmmo: ['No support gunner nearby.'],
  contact: ['Contact, {dir}!', 'Hostiles spotted {dir}.', 'Enemy infantry, {dir}!', 'Taking fire from the {dir}!'],
  captured: ['{obj} is ours.', '{obj} secured.', 'We hold {obj}.'],
  lost: ['We lost {obj}!', '{obj} has fallen.', 'They took {obj}, push back!'],
  down: ['Man down!', 'I\'m hit, need a medic!', 'Medic! Over here!'],
  revived: ['You\'re good, get up.', 'Back on your feet.'],
  kill: ['Target down.', 'Hostile neutralised.', 'Got one.'],
  nade: ['Frag out!', 'Grenade!'],
};

// ---------------------------------------------------------------- battle configuration

// Mech-only arenas have their own roster and deployment screen. Keep them out
// of the regular battlefield editor, infantry playlists and scenario rotation.
export const MECH_MODE_IDS = ['mechclash','mechcontrol'] as const;
export type MechMode = typeof MECH_MODE_IDS[number];
export const mechMode = (mode:string): mode is MechMode => mode === 'mechclash' || mode === 'mechcontrol';
export const MECH_WRECKS = 20;
export const MECH_POWER = 120;
export type GameMode = MechMode | 'breakthrough' | 'duel' | 'skyfall' | 'skirmish' | 'caches' | 'crowns' | 'conquest' | 'koth' | 'tdm' | 'aas' | 'raas' | 'territory' | 'invasion' | 'siege' | 'frontlines' | 'convoy' | 'survival' | 'sandbox';
export const colossusMode = (mode:string) => mode === 'breakthrough' || mode === 'duel';
export type Difficulty = 'casual' | 'normal' | 'veteran';
export type Weather = 'clear' | 'overcast' | 'fog' | 'rain';
export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export interface BattleConfig {
  /** Guided 15-minute assault on Titan’s Reach. */
  flagship?: boolean;
  /** id of a built-in map, or 'custom:<name>' for an editor map */
  map: string;
  mode: GameMode;
  teamSize: number;
  difficulty: Difficulty;
  weather: Weather;
  time: TimeOfDay;
  minutes: number;
  tickets: number;
  vehicles: boolean;
  respawn: boolean;
  friendlyFire: boolean;
  /** soldiers per squad: 0 lets the battle size decide */
  squadSize?: number;
  /** multiplies the time a destroyed vehicle takes to come back (0.5 fast, 1 normal, 2 slow) */
  vehicleRespawn?: number;
  /** losing a vehicle costs its team the vehicle's ticket value */
  destruction?: boolean;
  transport?: 'standard' | 'recovery' | 'plane' | 'train' | 'airship' | 'sidecar' | 'amphibian';
  hazards?: boolean;
  waves?:0|15|30;
  wildlife?: boolean;
  pace?: 'arcade'|'tactical'|'simulation';
  morale?: boolean;
  fuel?: boolean;
  vehicleTickets?: boolean;
  /** cap specialist roles per squad (one leader, one marksman, …) */
  roleLimits?: boolean;
  /** Transfer field control between living allies. */
  switching?: 'team' | 'squad' | 'off';
  /** optional secondary objectives during the battle */
  events: boolean;
  /** route seed for Random Advance and Secure; 0 draws a new one each battle */
  seed?: number;
  /** map layer id, 'random' for a seeded pick, '' for Standard */
  layer?: string;
  /** battlegroup of each side, west then east (team 0, team 1) */
  battlegroups?: [string, string];
  /** faction of each side, west then east; omitted = the original two (Northwind Coalition v Meridian Pact) */
  factions?: [string, string];
}

export const DEFAULT_BATTLE: BattleConfig = {
  switching: 'team',
  map: 'valley', mode: 'conquest', teamSize: 12, difficulty: 'normal', weather: 'clear', time: 'afternoon',
  minutes: 15, tickets: 250, vehicles: true, respawn: true, friendlyFire: false, roleLimits: false, squadSize: 0, vehicleRespawn: 1, vehicleTickets: false, destruction: true, hazards:false, wildlife:true, waves:0, pace:'tactical', morale: false, fuel: false, transport: 'standard', events: true, seed: 0, layer: '', battlegroups: ['combined', 'combined'], factions: ['nwc', 'mdp'],
};

/**
 * Rule presets: bundles of the battle options that already exist. They leave the battlefield, mode, sides, size,
 * weather and time alone. Any other mix of these options is Custom.
 */
export type PresetId = 'arcade' | 'tactical' | 'simlite';
export const PRESET_KEYS = ['difficulty', 'tickets', 'friendlyFire', 'roleLimits', 'vehicleRespawn', 'vehicleTickets', 'events', 'switching'] as const;
export const PRESETS: Record<PresetId, { name: string; desc: string; set: Pick<BattleConfig, typeof PRESET_KEYS[number]> }> = {
  arcade: { name: 'Arcade', desc: 'Forgiving AI, deep ticket pools, quick vehicle returns and free switching across the team.', set: { difficulty: 'casual', tickets: 400, friendlyFire: false, roleLimits: false, vehicleRespawn: 0.5, vehicleTickets: false, events: true, switching: 'team' } },
  tactical: { name: 'Tactical', desc: 'Normal AI, 250 tickets, standard vehicle returns and switching across the team.', set: { difficulty: 'normal', tickets: 250, friendlyFire: false, roleLimits: false, vehicleRespawn: 1, vehicleTickets: false, events: true, switching: 'team' } },
  simlite: { name: 'Simulation-lite', desc: 'Veteran AI, friendly fire, specialist limits, slow vehicle returns, ticket costs for lost vehicles and no soldier switching.', set: { difficulty: 'veteran', tickets: 250, friendlyFire: true, roleLimits: true, vehicleRespawn: 2, vehicleTickets: true, events: false, switching: 'off' } },
};
export const PRESET_IDS = Object.keys(PRESETS) as PresetId[];
/** The preset a battle's options match, or 'custom'. Missing options count as their defaults. */
export function presetOf(b: Partial<BattleConfig>): PresetId | 'custom' {
  return PRESET_IDS.find((id) => PRESET_KEYS.every((k) => (b[k] ?? DEFAULT_BATTLE[k]) === PRESETS[id].set[k])) ?? 'custom';
}
export function applyPreset(b: BattleConfig, id: PresetId) { Object.assign(b, PRESETS[id].set); return b; }

export const MODES: Record<GameMode, { name: string; desc: string }> = {
  mechclash: {name:'Mech Clash',desc:`Destroy ${MECH_WRECKS} rival mechs to win. Both teams return in fresh machines after each wreck.`},
  mechcontrol: {name:'Relay Control',desc:'Capture two relays to drain enemy power. Hold all three for double drain. Losing a mech costs no power.'},
  breakthrough: {name:'Colossus Breakthrough',desc:'Escort the Iron Colossus through seven sectors. Ride its palm across the Divide and breach the Iron Gate. Defenders can sabotage its systems and hold out until time runs out.'},
  duel: {name:'Clash of Colossi',desc:'Each army has a Colossus. Fight for the Broken City, then push into the next connected sector. Hold more sectors to drain enemy tickets.'},
  skyfall: {name:'Skyfall',desc:'Board with your squad, jump and glide to a single objective. Hold it to drain enemy tickets. Reinforcements return on foot nearby.'},
  skirmish: {name:'Skirmish',desc:'Infantry only. Take one clearing in five minutes or less. Individual reinforcements return in three seconds.'},
  caches: {name:'Hidden Supplies',desc:'Search the indicated grids. Scouts discover supplies from farther away and twice as fast. Hold the majority to drain tickets.'},
  crowns: {name:'Crownfall',desc:'The west team holds each beacon circle to shatter its crown. Defenders can restore contested beacons. Protect the final crown until time expires.'},
  conquest: { name: 'Conquest', desc: 'Hold a majority of the active objectives to drain enemy tickets.' },
  koth: { name: 'King of the Hill', desc: 'Hold the marked objective to drain enemy tickets.' },
  tdm: { name: 'Team Deathmatch', desc: 'No objectives. Every death costs a ticket.' },
  raas: { name: 'Random Advance and Secure', desc: 'A route through the objectives drawn from a seed. Each side only learns where the next objective is once it reaches the front. The same seed always gives the same route.' },
  territory: { name: 'Territory Control', desc: 'The map is split into 100 m regions. Take regions that border land you already hold; ground cut off from your headquarters is lost. Hold most of the map to win.' },
  aas: { name: 'Advance and Secure', desc: 'Objectives must be taken in order. Each side attacks the next point in its chain and defends the one behind it.' },
  siege: { name: 'Castle Siege', desc: 'Take the banners in order. Force the gates or breach the cracked stone at split gold seals. Defenders win if time or attacker tickets run out.' },
  invasion: { name: 'Invasion', desc: 'Take each sector in turn with limited reinforcements. Defenders win when time or attacker tickets run out.' },
  frontlines: { name: 'Frontlines', desc: 'A tug of war along one line of objectives. Only the points on the front can change hands; break through to the far end to win.' },
  convoy: { name: 'Convoy', desc: 'Escort a supply truck across the map or stop its delivery. The truck moves when its escorts are nearby and unopposed.' },
  survival: { name: 'Survival', desc: 'Hold one position with your team against waves of attackers that grow each round.' },
  sandbox: { name: 'Sandbox', desc: 'Free play on the whole battlefield: every vehicle, no score, no time limit.' },
};
export const MODE_IDS: GameMode[] = ['conquest', 'aas', 'raas', 'territory', 'frontlines', 'invasion', 'siege', 'convoy', 'koth', 'tdm', 'survival', 'sandbox', 'skirmish', 'caches', 'crowns', 'skyfall', 'breakthrough', 'duel'];

/** Enemy AI tuning: aim error multiplier, reaction-time multiplier, damage dealt to the player. */
export const DIFFICULTY: Record<Difficulty, { name: string; aim: number; react: number; dmg: number }> = {
  casual: { name: 'Casual', aim: 1.6, react: 1.5, dmg: 0.7 },
  normal: { name: 'Normal', aim: 1, react: 1, dmg: 1 },
  veteran: { name: 'Veteran', aim: 0.7, react: 0.7, dmg: 1.3 },
};
export const DIFFICULTY_IDS: Difficulty[] = ['casual', 'normal', 'veteran'];
export const WEATHER_IDS: Weather[] = ['clear', 'overcast', 'fog', 'rain'];
export const TIME_IDS: TimeOfDay[] = ['morning', 'afternoon', 'sunset', 'night'];
export const TEAM_SIZES = [4, 6, 8, 12, 16, 20, 32, 50];
export const MINUTE_OPTS = [5, 10, 15, 30, 60];
export const TICKET_OPTS = [100, 250, 400, 600];

/** How far AI can see, relative to a clear afternoon. */
export function visibility(b: Pick<BattleConfig,'weather'|'time'>) {
  const w = b.weather === 'fog' ? 0.45 : b.weather === 'rain' ? 0.75 : 1;
  const t = b.time === 'night' ? 0.55 : b.time === 'sunset' ? 0.9 : 1;
  return w * t;
}

/** Stamina: seconds of sprint from full, seconds to recover from empty, and the level at which a winded soldier can sprint again. */
/** Match-wide values. Tactical preserves all pre-0.9 defaults. */
export function infantryPace(pace:BattleConfig['pace']) {
  if (pace==='arcade') return {speed:1.08,response:1.25,exertion:0.65,recovery:1.35};
  if (pace==='simulation') return {speed:0.94,response:0.82,exertion:1.22,recovery:0.85};
  return {speed:1,response:1,exertion:1,recovery:1};
}
export const STAMINA = { sprint: 17, recover: 9, delay: 1.1, again: 0.3, jump: 0.07, vault: 0.11, dodge: 0.14,
  slide: 0.055, roll: 0.12, combatDive: 0.14, landingRoll: 0.055,
  wallRun: 0.085, wallKick: 0.065, scramble: 0.1 };
/** Suppression: how long it takes to shake off, and how strongly it spoils aim at full strength. */
export const SUPPRESS = { hold: 0.7, decay: 0.42, spread: 0.7, aiAim: 0.8, radius: 2.3 };
/**
 * Wounds. A solid hit can start bleeding: a slow loss of health that stops by itself after a while and never kills on its
 * own, but keeps a soldier weak until somebody bandages it. Nothing here is graphic: it is a status, a sound and a number.
 */
export const MEDICAL = {
  /** chance that a hit of at least `bleedMin` damage starts bleeding */ bleedChance: 0.4, bleedMin: 22,
  /** health lost per second, never below `floor`, for at most `selfStop` seconds */ rate: 1.6, floor: 12, selfStop: 22,
  /** seconds to apply a bandage, and the health it gives back */ bandageTime: 2.4, bandageHeal: 8,
  /** bandages carried */ bandages: 2, medicBandages: 6,
  /** a medic's kit: points carried, points per health point healed, points per revive */ supply: 100, healCost: 0.3, reviveCost: 12,
  /** below this health a soldier is hurt: slower, and cannot sprint flat out */ injuredHp: 35, injuredSpeed: 0.82,
  /** moving a casualty: speed while dragging, and how long first aid holds a downed soldier's timer */ dragSpeed: 0.5, stabilise: 25,
};
/** Seconds a spotted contact stays marked for the team. */
export const SPOT_LIFE = { infantry: 14, vehicle: 25, outpost: 60, ping: 30 };

export const RALLY_USES = 8;
export const RALLY_COOLDOWN = 45;
/** Things a team can build around an outpost. Costs are construction supplies; `time` is seconds of work by one soldier. */
export type StructKind = 'wall' | 'barrier' | 'crate' | 'medstation' | 'tower' | 'repair' | 'shelter' | 'turret';
export const WARD = { range: 45, height: 2.3, damage: 16 };
export interface StructDef { id: StructKind; name: string; desc: string; cost: number; time: number; hp: number; limit: number; hx: number; hz: number; h: number; reach: number; }
export const STRUCTS: Record<StructKind, StructDef> = {
  wall: { id: 'wall', name: 'Sandbag wall', desc: 'Chest-high cover, four metres long.', cost: 15, time: 6, hp: 260, limit: 8, hx: 2.0, hz: 0.42, h: 1.1, reach: 3.2 },
  barrier: { id: 'barrier', name: 'Protective barrier', desc: 'Tall, tough blocks that stop bullets and shrapnel.', cost: 30, time: 9, hp: 700, limit: 6, hx: 1.6, hz: 0.5, h: 2.1, reach: 3.4 },
  crate: { id: 'crate', name: 'Supply crate', desc: 'Hands out ammunition drawn from the outpost.', cost: 40, time: 8, hp: 220, limit: 2, hx: 0.8, hz: 0.6, h: 0.9, reach: 3 },
  medstation: { id: 'medstation', name: 'Medical station', desc: 'Treats wounds and restocks bandages and medical kits.', cost: 60, time: 12, hp: 300, limit: 1, hx: 1.5, hz: 1.3, h: 2.0, reach: 4.2 },
  tower: { id: 'tower', name: 'Observation tower', desc: 'Its lookout reports enemies seen within 130 metres.', cost: 70, time: 14, hp: 340, limit: 2, hx: 0.9, hz: 0.9, h: 5.2, reach: 3.6 },
  repair: { id: 'repair', name: 'Vehicle repair station', desc: 'Repairs friendly vehicles parked beside it.', cost: 80, time: 14, hp: 380, limit: 1, hx: 1.3, hz: 1.0, h: 1.6, reach: 4 },
  shelter: { id: 'shelter', name: 'Spawn shelter', desc: 'A second place to deploy near the outpost.', cost: 60, time: 12, hp: 320, limit: 1, hx: 1.6, hz: 1.5, h: 2.0, reach: 4.4 },
  turret: { id: 'turret', name: 'Ward turret', desc: `Guards ${WARD.range} m automatically. Uses 1 ammo per pulse.`, cost: 65, time: 12, hp: 240, limit: 1, hx: 0.85, hz: 0.85, h: WARD.height, reach: 3.6 },
};
export const STRUCT_IDS = Object.keys(STRUCTS) as StructKind[];
export const BUILD = { radius: 60, refund: 0.5, max: 16, truckAmmo: 200, fobAmmo: 400, crateAmmo: 60, selfWork: 0.35, reserve: 70 };
export const FOB_COST = 150;
export const FOB_HP = 600;
export const FOB_MAX_SUPPLY = 600;
export const FOB_SPAWN_COST = 10;
export const FOB_MAX = 2;

export const RADIO2 = {
  rally: ['Rally point is up.', 'Rally set, spawn on us.'],
  bleeding: ['I am hit and out of bandages. Medic!', 'Need a medic over here, I cannot stop this.', 'Wounded, no dressings left. Medic!'],
  patched: ['Patched up. Back in it.', 'Dressing is on. Good to go.'],
  treating: ['Hold still, I have you.', 'Medic coming to you.'],
  rallyLost: ['Rally point overrun!', 'We lost the rally.'],
  fob: ['Outpost established.', 'Forward base is operational.'],
  fobLost: ['The outpost has been destroyed!', 'We lost the forward base.'],
  supplies: ['Supplies delivered.', 'Outpost restocked.'],
  smoke: ['Smoke out!', 'Popping smoke!'],
  mount: ['Mounting up.', 'Rolling out.'],
  liftoff: ['Wheels up, hold on.', 'Lifting off. Next stop, the objective.'],
  lz: ['Touching down. Go, go, go!', 'On the ground, everybody out!'],
  rtb: ['Heading back for the next lift.', 'Returning to base for another load.'],
  boat: ['Casting off. Keep your heads down.', 'Boat is moving, hang on.'],
  ashore: ['Beach ahead, get ready to move!', 'We are ashore. Move up!'],
  perch: ['Going up top for overwatch.', 'Climbing. I will cover from above.'],
  armor: ['Enemy armor, {dir}!', 'Hostile vehicle {dir}!'],
};
