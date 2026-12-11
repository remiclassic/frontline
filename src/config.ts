export type ClassId = 'rifleman' | 'medic' | 'engineer' | 'support';
export type WeaponKind = 'gun' | 'medkit' | 'repair' | 'ammo' | 'grenade' | 'sandbag';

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
}

const gun = (id: string, name: string, dmg: number, rpm: number, mag: number, reserve: number, reload: number, auto: boolean,
  hip: number, ads: number, recoil: number, range: number, zoom: number, snd: number): WeaponDef =>
  ({ id, name, kind: 'gun', dmg, rpm, mag, reserve, reload, auto, hip, ads, recoil, range, zoom, snd });
const tool = (id: string, name: string, kind: WeaponKind, mag: number): WeaponDef =>
  ({ id, name, kind, dmg: 0, rpm: 120, mag, reserve: 0, reload: 0, auto: true, hip: 0, ads: 0, recoil: 0, range: 0, zoom: 1, snd: 0 });

export const WEAPONS: Record<string, WeaponDef> = {
  rifle: gun('rifle', 'KR-7 Rifle', 30, 620, 30, 150, 2.3, true, 0.026, 0.003, 1.0, 90, 1.4, 0),
  smr: gun('smr', 'Wren SMR', 24, 720, 25, 125, 1.9, true, 0.028, 0.005, 0.75, 60, 1.25, 1),
  carbine: gun('carbine', 'Stoat Carbine', 26, 700, 30, 120, 2.1, true, 0.024, 0.0045, 0.85, 70, 1.3, 1),
  lmg: gun('lmg', 'Bulwark LMG', 27, 660, 100, 300, 4.2, true, 0.042, 0.008, 0.7, 95, 1.3, 2),
  pistol: gun('pistol', 'P9 Sidearm', 26, 400, 12, 48, 1.3, false, 0.018, 0.006, 1.3, 35, 1.15, 3),
  medkit: tool('medkit', 'Medical Kit', 'medkit', 1),
  repair: tool('repair', 'Repair Tool', 'repair', 1),
  ammo: tool('ammo', 'Ammo Box', 'ammo', 2),
  grenade: tool('grenade', 'Frag Grenade', 'grenade', 1),
  sandbag: tool('sandbag', 'Sandbag Kit', 'sandbag', 3),
};

export interface ClassDef {
  id: ClassId;
  name: string;
  role: string;
  desc: string;
  slots: string[];
  grenades: number;
  speed: number;
  icon: string;
}

export const CLASSES: Record<ClassId, ClassDef> = {
  rifleman: { id: 'rifleman', name: 'Rifleman', role: 'Frontline assault', desc: 'Balanced rifle, sidearm and extra grenades. The backbone of every push.', slots: ['rifle', 'pistol', 'grenade'], grenades: 3, speed: 1, icon: '▲' },
  medic: { id: 'medic', name: 'Medic', role: 'Heal and revive', desc: 'Light rifle and medical kit. Heals teammates and revives the incapacitated.', slots: ['smr', 'pistol', 'medkit'], grenades: 1, speed: 1.03, icon: '✚' },
  engineer: { id: 'engineer', name: 'Engineer', role: 'Repair and fortify', desc: 'Carbine, repair tool and sandbag kit. Keeps vehicles alive and builds cover.', slots: ['carbine', 'pistol', 'repair', 'sandbag'], grenades: 1, speed: 1, icon: '⬢' },
  support: { id: 'support', name: 'Support', role: 'Suppress and resupply', desc: 'Light machine gun and ammo boxes. Deep magazines, slightly slower on foot.', slots: ['lmg', 'pistol', 'ammo'], grenades: 1, speed: 0.9, icon: '◆' },
};
export const CLASS_IDS: ClassId[] = ['rifleman', 'medic', 'engineer', 'support'];

export interface TeamDef {
  id: number;
  name: string;
  short: string;
  motto: string;
  css: string;
  uniform: number;
  gear: number;
  accent: number;
  vehicle: number;
}

export const TEAMS: TeamDef[] = [
  { id: 0, name: 'Northwind Coalition', short: 'NWC', motto: 'Hold the line. Bring everyone home.', css: '#5aa9e6', uniform: 0x5b6b4a, gear: 0x39422f, accent: 0x3f7fc4, vehicle: 0x5f6e4e },
  { id: 1, name: 'Meridian Pact', short: 'MDP', motto: 'Strike first. Yield nothing.', css: '#e8894a', uniform: 0xa08a5e, gear: 0x5b4a33, accent: 0xc4562f, vehicle: 0xa3916a },
];

export const SOLDIER_NAMES = [
  'Halvorsen', 'Okafor', 'Brandt', 'Reyes', 'Castellan', 'Mbeki', 'Lindqvist', 'Tanaka', 'Voss', 'Arroyo', 'Kowalczyk', 'Nasser',
  'Draper', 'Ilves', 'Moreau', 'Stavros', 'Quinn', 'Petrov', 'Adeyemi', 'Hargrove', 'Solberg', 'Renner', 'Calloway', 'Iwata',
  'Zubiri', 'Marek', 'Thorne', 'Oyelaran', 'Falk', 'Delacroix',
];

export const SQUAD_NAMES = ['Vega', 'Atlas', 'Kestrel'];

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

export type GameMode = 'conquest' | 'koth' | 'tdm' | 'aas' | 'invasion' | 'frontlines' | 'convoy' | 'survival' | 'sandbox';
export type Difficulty = 'casual' | 'normal' | 'veteran';
export type Weather = 'clear' | 'overcast' | 'fog' | 'rain';
export type TimeOfDay = 'morning' | 'afternoon' | 'sunset' | 'night';

export interface BattleConfig {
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
  /** optional secondary objectives during the battle */
  events: boolean;
}

export const DEFAULT_BATTLE: BattleConfig = {
  map: 'valley', mode: 'conquest', teamSize: 12, difficulty: 'normal', weather: 'clear', time: 'afternoon',
  minutes: 15, tickets: 250, vehicles: true, respawn: true, friendlyFire: false, events: true,
};

export const MODES: Record<GameMode, { name: string; desc: string }> = {
  conquest: { name: 'Conquest', desc: 'Five objectives. Hold the majority to drain enemy tickets.' },
  koth: { name: 'King of the Hill', desc: 'One objective at the Central Village. Whoever holds it drains the enemy.' },
  tdm: { name: 'Team Deathmatch', desc: 'No objectives. Every death costs a ticket.' },
  aas: { name: 'Advance and Secure', desc: 'Objectives must be taken in order. Each side attacks the next point in its chain and defends the one behind it.' },
  invasion: { name: 'Invasion', desc: 'Kestrel attacks every sector in turn with limited reinforcements. Ostrava only has to hold until the clock or the tickets run out.' },
  frontlines: { name: 'Frontlines', desc: 'A tug of war along one line of objectives. Only the points on the front can change hands; break through to the far end to win.' },
  convoy: { name: 'Convoy', desc: 'Kestrel escorts a supply truck across the map. It rolls only while escorted and unopposed. Ostrava must stop it before time runs out.' },
  survival: { name: 'Survival', desc: 'Hold one position with your team against waves of attackers that grow each round.' },
  sandbox: { name: 'Sandbox', desc: 'Free play on the whole battlefield: every vehicle, no score, no time limit.' },
};
export const MODE_IDS: GameMode[] = ['conquest', 'aas', 'frontlines', 'invasion', 'convoy', 'koth', 'tdm', 'survival', 'sandbox'];

/** Enemy AI tuning: aim error multiplier, reaction-time multiplier, damage dealt to the player. */
export const DIFFICULTY: Record<Difficulty, { name: string; aim: number; react: number; dmg: number }> = {
  casual: { name: 'Casual', aim: 1.6, react: 1.5, dmg: 0.7 },
  normal: { name: 'Normal', aim: 1, react: 1, dmg: 1 },
  veteran: { name: 'Veteran', aim: 0.7, react: 0.7, dmg: 1.3 },
};
export const DIFFICULTY_IDS: Difficulty[] = ['casual', 'normal', 'veteran'];
export const WEATHER_IDS: Weather[] = ['clear', 'overcast', 'fog', 'rain'];
export const TIME_IDS: TimeOfDay[] = ['morning', 'afternoon', 'sunset', 'night'];
export const TEAM_SIZES = [6, 8, 12, 16, 20];
export const MINUTE_OPTS = [5, 10, 15, 30, 60];
export const TICKET_OPTS = [100, 250, 400, 600];

/** How far AI can see, relative to a clear afternoon. */
export function visibility(b: BattleConfig) {
  const w = b.weather === 'fog' ? 0.45 : b.weather === 'rain' ? 0.75 : 1;
  const t = b.time === 'night' ? 0.55 : b.time === 'sunset' ? 0.9 : 1;
  return w * t;
}

export const RALLY_USES = 8;
export const RALLY_COOLDOWN = 45;
export const FOB_COST = 150;
export const FOB_MAX_SUPPLY = 600;
export const FOB_SPAWN_COST = 10;
export const FOB_MAX = 2;

export const RADIO2 = {
  rally: ['Rally point is up.', 'Rally set, spawn on us.'],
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
