import { progressStore } from './CaptainStorage';
import type { ClassId, GameMode } from '../config';
import { CLASS_CHARACTER, type CharacterId } from '../sim/CreatureMovement';
import { signature, signaturesFor, type SignatureId } from './Celebrations';
import { hunterCosmetic } from './Hunts';
import { Hearth } from './Hearth';
import { artisanCosmetic } from './ArtisanLook';
import { stitchById } from './Stitches';
import { balance, earnings, emptyWardrobe, fullSet, parts, REGALIA, restoreWardrobe, sets, validWardrobe, type Outfit, type RegaliaId, type Wardrobe } from './Regalia';

export interface MatchRecord { date: number; mode: GameMode; result: 'win' | 'loss' | 'draw'; score: number; kills: number; deaths: number; xp: number; minutes: number; cls: ClassId; medals: string[]; map?: string; revives?: number; captures?: number; events?: number; built?: number; supplies?: number; }
export interface Look {
  uniform: string; helmet: string; pack: string; camo: string; charm: string; vehicle: string;
  cape:string; scarf:string; shoulders:string; gloves:string; boots:string; badge:string; celebration:string;
}
export interface DailyState { day: string; prog: number[]; done: boolean[]; }
type CelebrationCollection = {
  owned: SignatureId[];
  equipped: Partial<Record<CharacterId, string>>;
  /** An explicit shared Three Cheers choice is different from an untouched legacy default. */
  sharedCheer?: true;
};
export interface CareerData {
  xp: number; classXp: Record<string, number>; medals: Record<string, number>; history: MatchRecord[];
  /** lifetime counters: kills, revives, win:<map>, mode:<mode> … */
  totals: Record<string, number>;
  /** achievement id → date earned */
  achievements: Record<string, number>;
  look: Look;
  regalia: Wardrobe;
  celebrations: CelebrationCollection;
  /** Purchases only. Free awards and crafted looks live in the hunter collection. */
  stitchPurchases?: string[];
  daily: DailyState;
}
export interface MatchSummary { mode: GameMode; result: 'win' | 'loss' | 'draw'; cls: ClassId; score: number; kills: number; deaths: number; revives: number; captures: number; logistics: number; built: number; leadership: number; topOfTeam: boolean; seconds: number; map?: string; events?: number; faction?:string; campaign?:boolean; }

export const RANKS: [string, number][] = [
  ['Recruit', 0], ['Private', 600], ['Corporal', 1800], ['Sergeant', 4000], ['Staff Sergeant', 7500], ['Lieutenant', 12000],
  ['Captain', 18000], ['Major', 26000], ['Colonel', 36000], ['Brigadier', 50000], ['General', 70000],
];

export const MEDALS: Record<string, { name: string; desc: string; test: (s: MatchSummary) => boolean }> = {
  sharpshooter: { name: 'Sharpshooter', desc: '15 or more kills in a match', test: (s) => s.kills >= 15 },
  untouchable: { name: 'Untouchable', desc: '5 or more kills without dying', test: (s) => s.kills >= 5 && s.deaths === 0 },
  lifesaver: { name: 'Lifesaver', desc: 'Revive 3 teammates', test: (s) => s.revives >= 3 },
  objective: { name: 'Objective Specialist', desc: 'Help capture 3 objectives', test: (s) => s.captures >= 3 },
  quartermaster: { name: 'Quartermaster', desc: 'Deliver 300 supplies', test: (s) => s.logistics >= 300 },
  engineer: { name: 'Field Engineer', desc: 'Establish an outpost', test: (s) => s.built >= 1 },
  leader: { name: 'Squad Leader', desc: 'Earn 300 leadership points', test: (s) => s.leadership >= 300 },
  mvp: { name: 'Top of the Board', desc: 'Highest score on your team', test: (s) => s.topOfTeam && s.score > 0 },
  samaritan: { name: 'Good Samaritan', desc: 'Complete 2 optional objectives', test: (s) => (s.events ?? 0) >= 2 },
  steadfast: { name: 'Steadfast', desc: 'Win with no more than 2 deaths', test: (s) => s.result === 'win' && s.deaths <= 2 },
  workhorse: { name: 'Workhorse', desc: 'Score 2,500 or more', test: (s) => s.score >= 2500 },
  combined: { name: 'Combined Arms', desc: 'Kills, a revive and a capture in one match', test: (s) => s.kills >= 5 && s.revives >= 1 && s.captures >= 1 },
  longhaul: { name: 'Long Haul', desc: 'See a 20-minute battle through', test: (s) => s.seconds >= 1200 },
};

/** Class mastery: experience earned while playing a class. Levels unlock cosmetics only. */
export const MASTERY: [string, number][] = [['Untrained', 0], ['Trained', 1500], ['Skilled', 4000], ['Veteran', 8000], ['Expert', 14000], ['Master', 22000]];
export function masteryOf(xp: number) {
  let i = 0;
  while (i + 1 < MASTERY.length && xp >= MASTERY[i + 1][1]) i++;
  const next = MASTERY[i + 1];
  return { level: i, name: MASTERY[i][0], next: next ? next[1] : null, progress: next ? (xp - MASTERY[i][1]) / (next[1] - MASTERY[i][1]) : 1 };
}

const MAP_KEYS = ['valley', 'dust', 'frost', 'iron', 'coast'];
type Ach = { name: string; desc: string; test: (t: Record<string, number>, d: CareerData) => boolean };
const tot = (t: Record<string, number>, k: string) => t[k] ?? 0;
const countKeys = (t: Record<string, number>, prefix: string) => Object.keys(t).filter((k) => k.startsWith(prefix) && t[k] > 0).length;
export const ACHIEVEMENTS: Record<string, Ach> = {
  standard: {name:'Hearthkeeper',desc:'Win three campaign battles in person',test:t=>tot(t,'campaignWins')>=3},
  roads: {name:'Keeper of the Roads',desc:'Earn 30 reputation for one faction',test:t=>Object.keys(t).some(k=>k.startsWith('rep_')&&tot(t,k)>=30)},
  first: { name: 'First Contact', desc: 'Finish your first battle', test: (t) => tot(t, 'matches') >= 1 },
  veteran: { name: 'Seasoned', desc: 'Finish 10 battles', test: (t) => tot(t, 'matches') >= 10 },
  campaigner: { name: 'Campaigner', desc: 'Finish 50 battles', test: (t) => tot(t, 'matches') >= 50 },
  century: { name: 'Century', desc: '100 kills in total', test: (t) => tot(t, 'kills') >= 100 },
  medic25: { name: 'Guardian', desc: 'Revive 25 teammates in total', test: (t) => tot(t, 'revives') >= 25 },
  cap30: { name: 'Flag Bearer', desc: 'Help capture 30 objectives in total', test: (t) => tot(t, 'captures') >= 30 },
  builder: { name: 'Foundations', desc: 'Establish 5 outposts in total', test: (t) => tot(t, 'built') >= 5 },
  supply: { name: 'Lifeline', desc: 'Deliver 2,000 supplies in total', test: (t) => tot(t, 'supplies') >= 2000 },
  helper: { name: 'Above and Beyond', desc: 'Complete 10 optional objectives in total', test: (t) => tot(t, 'events') >= 10 },
  tour: { name: 'World Tour', desc: 'Win on every built-in battlefield', test: (t) => MAP_KEYS.every((k) => tot(t, 'win:' + k) > 0) },
  modes: { name: 'Versatile', desc: 'Win in five different game modes', test: (t) => countKeys(t, 'winmode:') >= 5 },
  allclass: { name: 'Every Role', desc: 'Reach Skilled with Rifleman, Medic, Support and Engineer', test: (_t, d) => ['rifleman', 'medic', 'support', 'engineer'].every((c) => masteryOf(d.classXp[c] ?? 0).level >= 2) },
  allroles: { name: 'Every Specialist', desc: 'Reach Skilled with Squad Leader, Marksman, Scout and Vehicle Specialist', test: (_t, d) => ['leader', 'marksman', 'scout', 'crewman'].every((c) => masteryOf(d.classXp[c] ?? 0).level >= 2) },
  master: { name: 'Mastery', desc: 'Reach Master with any class', test: (_t, d) => Object.values(d.classXp).some((x) => masteryOf(x).level >= 5) },
  decorated: { name: 'Decorated', desc: 'Earn eight different medals', test: (_t, d) => Object.keys(d.medals).length >= 8 },
  daily5: { name: 'Routine', desc: 'Complete 5 daily challenges', test: (t) => tot(t, 'dailies') >= 5 },
  officer: { name: 'Commissioned', desc: 'Reach the rank of Lieutenant', test: (_t, d) => rankOf(d.xp).index >= 5 },
};

/** Daily challenges: three per day, the same for everyone on that date, entirely optional. */
type Chal = { text: string; goal: number; gain: (s: MatchSummary) => number };
export const CHALLENGES: Chal[] = [
  { text: 'Get 20 kills', goal: 20, gain: (s) => s.kills },
  { text: 'Revive 4 teammates', goal: 4, gain: (s) => s.revives },
  { text: 'Help capture 4 objectives', goal: 4, gain: (s) => s.captures },
  { text: 'Deliver 300 supplies', goal: 300, gain: (s) => s.logistics },
  { text: 'Establish an outpost', goal: 1, gain: (s) => s.built },
  { text: 'Complete 2 optional objectives', goal: 2, gain: (s) => s.events ?? 0 },
  { text: 'Win a battle', goal: 1, gain: (s) => (s.result === 'win' ? 1 : 0) },
  { text: 'Earn 3,000 score', goal: 3000, gain: (s) => Math.max(0, s.score) },
  { text: 'Finish 2 battles', goal: 2, gain: () => 1 },
  { text: 'Earn 400 leadership points', goal: 400, gain: (s) => s.leadership },
  { text: 'Play 15 minutes', goal: 15, gain: (s) => s.seconds / 60 },
  { text: 'Finish a battle as Medic or Engineer', goal: 1, gain: (s) => (s.cls === 'medic' || s.cls === 'engineer' ? 1 : 0) },
];
export const DAILY_XP = 400;
export function dayKey(now: number) { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
/** The three challenge indices for a day (deterministic). */
export function dailyFor(day: string): number[] {
  let h = 2166136261;
  for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 16777619) >>> 0;
  const out: number[] = [];
  while (out.length < 3) { h = (Math.imul(h, 1664525) + 1013904223) >>> 0; const k = (h >>> 8) % CHALLENGES.length; if (!out.includes(k)) out.push(k); }
  return out;
}

/** Cosmetics. Purely visual: nothing here changes how the game plays. `need` says how each one is unlocked. */
export type Need = { rank?: number; ach?: string; mastery?: [string, number]; quay?:'notice'|'gold'|'alongside'|'beacon' };
export type Cosmetic = { id: string; name: string; need?: Need; colors?: number[] };
export const COSMETICS: Record<keyof Look, { title: string; items: Cosmetic[] }> = {
  uniform: { title: 'Tunic', items: [
    { id: 'standard', name: 'Standard issue' },
    { id: 'woodland', name: 'Woodland', need: { rank: 1 }, colors: [0x4c5a3a, 0x2f3826] },
    { id: 'arid', name: 'Arid', need: { rank: 2 }, colors: [0xb09a6c, 0x6b5a3c] },
    { id: 'winter', name: 'Winter', need: { ach: 'tour' }, colors: [0xd4d8d8, 0x8f989a] },
    { id: 'urban', name: 'Urban grey', need: { rank: 4 }, colors: [0x6c7174, 0x3c4144] },
    { id: 'night', name: 'Night ops', need: { rank: 6 }, colors: [0x2e3438, 0x1d2124] },
  ] },
  cape: { title:'Cape', items:[
    {id:'standard',name:'Class cape'},
    {id:'brook',name:'Kingfisher',colors:[0x226988,0x18324a,0xd5ded5]},
    {id:'winter',name:'Snowbell',need:{ach:'veteran'},colors:[0xddd4b3,0x886445,0xd6aa42]},
    {id:'court',name:'Royal procession',need:{ach:'standard'},colors:[0x674092,0x37264d,0xf4c050]},
    {id:'tidekeeper',name:'Tidekeeper',need:{quay:'alongside'},colors:[0x066775,0x0e243f,0xcfefef]},
    {id:'dawnfire',name:'Dawnfire',need:{quay:'beacon'},colors:[0x70204e,0x291636,0xffbf42]}
  ]},
  scarf: { title:'Scarf', items:[
    {id:'standard',name:'Class scarf'},
    {id:'sage',name:'Sage wool',colors:[0x577748,0xd6c78d]},
    {id:'indigo',name:'Twilight silk',need:{ach:'first'},colors:[0x3b407f,0xb994c7]},
    {id:'rose',name:'Rose ribbon',need:{mastery:['medic',1]},colors:[0xbc3a46,0xffedbf]},
    {id:'wake',name:'Wake scarf',need:{quay:'notice'},colors:[0x1269bd,0xb4ecff]},
    {id:'wakegold',name:'Wake scarf · Gold hem',need:{quay:'gold'},colors:[0x1269bd,0xffc541]}
  ]},
  shoulders: { title:'Shoulders', items:[
    {id:'standard',name:'Class shoulders'},
    {id:'copper',name:'Copper scales',colors:[0xa35130]},
    {id:'steel',name:'Steel pauldrons',need:{rank:2},colors:[0x809299]},
    {id:'gold',name:'Coronation plate',need:{ach:'officer'},colors:[0xd29a35]}
  ]},
  gloves: { title:'Gloves', items:[
    {id:'standard',name:'Class gloves'},
    {id:'tan',name:'Honey leather',colors:[0xbb793c,0x905028]},
    {id:'dark',name:'Blackthorn',need:{rank:1},colors:[0x382d3f,0x271f2e]},
    {id:'ivory',name:'Parade gloves',need:{ach:'roads'},colors:[0xd9cead,0xac8e67]}
  ]},
  boots: { title:'Boots', items:[
    {id:'standard',name:'Class boots'},
    {id:'red',name:'Oxblood',colors:[0x832d2c,0x541e20]},
    {id:'black',name:'Black walnut',need:{rank:1},colors:[0x352a32,0x18161b]},
    {id:'buckskin',name:'Trail shoes',need:{mastery:['scout',1]},colors:[0xbd8a47,0x88532a]}
  ]},
  badge: { title:'Heraldry', items:[
    {id:'standard',name:'Class clasp'},
    {id:'star',name:'North Star',colors:[0x274365]},
    {id:'oak',name:'Old Oak',need:{ach:'builder'},colors:[0x6e2422]},
    {id:'clover',name:'Wild clover',need:{ach:'medic25'},colors:[0xf9edce]}
  ]},
  celebration: { title:'Victory pose', items:[
    {id:'cheer',name:'Three cheers'},
    {id:'wave',name:'Royal wave'},
    {id:'salute',name:'Salute',need:{ach:'first'}},
    {id:'bow',name:'Court bow',need:{ach:'standard'}}
  ]},
  helmet: { title: 'Headgear', items: [
    { id: 'standard', name: 'Standard helmet' },
    { id: 'cap', name: 'Field cap', need: { rank: 1 } },
    { id: 'boonie', name: 'Boonie hat', need: { ach: 'veteran' } },
    { id: 'beret', name: 'Beret', need: { ach: 'officer' } },
    { id: 'visor', name: 'Helmet with visor', need: { ach: 'century' } },
  ] },
  pack: { title: 'Backpack', items: [
    { id: 'standard', name: 'Class pack' },
    { id: 'light', name: 'Light webbing', need: { rank: 1 } },
    { id: 'radio', name: 'Radio pack', need: { mastery: ['rifleman', 2] } },
    { id: 'ruck', name: 'Long-range ruck', need: { mastery: ['support', 2] } },
    { id: 'aid', name: 'Aid bag', need: { mastery: ['medic', 2] } },
    { id: 'tools', name: 'Tool roll', need: { mastery: ['engineer', 2] } },
  ] },
  camo: { title: 'Weapon finish', items: [
    { id: 'none', name: 'Factory black' },
    { id: 'olive', name: 'Olive drab', need: { rank: 1 }, colors: [0x4a5236, 0x353c28, 0x2a2f20] },
    { id: 'sand', name: 'Sand', need: { rank: 3 }, colors: [0xb39b6d, 0x8c7850, 0x5e5038] },
    { id: 'snow', name: 'Snow', need: { ach: 'cap30' }, colors: [0xdfe3e3, 0xaab2b4, 0x5d6567] },
    { id: 'command', name: 'Command slate', need: { mastery: ['leader', 2] }, colors: [0x3d4a5a, 0x2c3642, 0x1f262e] },
    { id: 'veil', name: 'Marksman wrap', need: { mastery: ['marksman', 2] }, colors: [0x5a6a44, 0x7a6a48, 0x39422c] },
    { id: 'recon', name: 'Recon grey', need: { mastery: ['scout', 2] }, colors: [0x70757a, 0x53585c, 0x35393c] },
    { id: 'crew', name: 'Crew steel', need: { mastery: ['crewman', 2] }, colors: [0x2f3b3f, 0x444d50, 0x1d2325] },
    { id: 'tiger', name: 'Tiger stripe', need: { ach: 'helper' }, colors: [0x6d5a2c, 0x2b2a1c, 0x8a7a44] },
    { id: 'steel', name: 'Brushed steel', need: { ach: 'decorated' }, colors: [0x9aa1a4, 0x6f7679, 0x44494b] },
    { id: 'gold', name: 'Parade gold', need: { ach: 'master' }, colors: [0xd9b23a, 0xa9862a, 0x2a2622] },
  ] },
  charm: { title: 'Weapon accessory', items: [
    { id: 'none', name: 'None' },
    { id: 'tape', name: 'Grip tape', need: { rank: 1 } },
    { id: 'tag', name: 'Name tag', need: { ach: 'first' } },
    { id: 'ribbon', name: 'Service ribbon', need: { ach: 'daily5' } },
    { id: 'band', name: 'Medic band', need: { ach: 'medic25' } },
  ] },
  vehicle: { title: 'Vehicle paint', items: [
    { id: 'standard', name: 'Faction paint' },
    { id: 'woodland', name: 'Woodland', need: { rank: 2 }, colors: [0x4c5a3a, 0x33402a, 0x5f5a3a] },
    { id: 'desert', name: 'Desert', need: { rank: 3 }, colors: [0xb8a273, 0x94805a, 0x7a6845] },
    { id: 'winter', name: 'Winter', need: { ach: 'supply' }, colors: [0xd6dada, 0xa9b1b3, 0x7c8588] },
    { id: 'stripes', name: 'Hazard stripes', need: { ach: 'builder' }, colors: [0x3a3d40, 0xd9b23a, 0x3a3d40] },
  ] },
};
export const EXTRA_LOOK = {cape:'standard',scarf:'standard',shoulders:'standard',gloves:'standard',boots:'standard',badge:'standard',celebration:'cheer'};
export const DEFAULT_LOOK: Look = { uniform: 'standard', helmet: 'standard', pack: 'standard', camo: 'none', charm: 'none', vehicle: 'standard', ...EXTRA_LOOK };
export function cosmetic(slot: keyof Look, id: string) { return artisanCosmetic(slot,id) ?? hunterCosmetic(slot,id) ?? COSMETICS[slot].items.find((c) => c.id === id) ?? COSMETICS[slot].items[0]; }
export function celebrationName(id:string) {
  return signature(id)?.label ?? cosmetic('celebration',id).name;
}
export function needText(n?: Need) {
  if (!n) return '';
  if (n.quay==='alongside') return 'Go alongside in Last Boat at Six and finish The Unlit Bank as Pilot.';
  if (n.quay==='beacon') return 'Light the beacon in Last Boat at Six and finish The Unlit Bank as Signal leader.';
  if (n.quay==='notice') return 'Sign the night crossing notice in Last Boat at Six.';
  if (n.quay==='gold') return 'Finish Last Boat at Six and beat Iona without race assist in the quest or time trial.';
  if (n.rank !== undefined) return `Reach ${RANKS[n.rank][0]}`;
  if (n.ach) return `Achievement: ${ACHIEVEMENTS[n.ach].name}`;
  if (n.mastery) return `${n.mastery[0][0].toUpperCase() + n.mastery[0].slice(1)} mastery: ${MASTERY[n.mastery[1]][0]}`;
  return '';
}

const KEY = 'frontline.career.v1';
const characters = Object.values(CLASS_CHARACTER);
const emptyCelebrations = (): CelebrationCollection => ({owned:[], equipped:{}});
const fresh = (): CareerData => ({ xp: 0, classXp: {}, medals: {}, history: [], totals: {}, achievements: {}, look: { ...DEFAULT_LOOK }, regalia:emptyWardrobe(), celebrations:emptyCelebrations(), daily: { day: '', prog: [0, 0, 0], done: [false, false, false] } });

export function rankOf(xp: number) {
  let i = 0;
  while (i + 1 < RANKS.length && xp >= RANKS[i + 1][1]) i++;
  const next = RANKS[i + 1];
  return { index: i, name: RANKS[i][0], floor: RANKS[i][1], next: next ? next[1] : null, nextName: next ? next[0] : null, progress: next ? (xp - RANKS[i][1]) / (next[1] - RANKS[i][1]) : 1 };
}

function cosmeticUnlocked(data: CareerData, slot: keyof Look, id: string, store?:Pick<Storage,'getItem'>) {
  const c = COSMETICS[slot].items.find((x) => x.id === id);
  if (!c) return false;
  const n = c.need;
  if (!n) return true;
  if (n.quay) {
    // Only the posted notices grant the keepsakes. Practice cannot unlock the other route.
    const q=new Hearth(store).quay;
    if(q.stage!=='complete')return false;
    if(n.quay==='notice'||n.quay==='gold')return n.quay==='notice'||q.gold;
    return q.bank?.stage==='complete'&&q.route===n.quay;
  }
  if (n.rank !== undefined && rankOf(data.xp).index < n.rank) return false;
  if (n.ach && !(Number.isFinite(data.achievements?.[n.ach]) && data.achievements[n.ach] > 0)) return false;
  if (n.mastery && masteryOf(data.classXp[n.mastery[0]] ?? 0).level < n.mastery[1]) return false;
  return true;
}

function ownsMove(data: CareerData, id: string, owned = data.celebrations.owned) {
  const move = signature(id);
  return move ? move.cost === 0 || owned.includes(move.id) : cosmeticUnlocked(data, 'celebration', id);
}

/** Older armour purchases have first claim on the shared Laurel balance.
 * Store only paid signatures, never a separate wallet or a copy of a price. */
function restoreCelebrations(data: CareerData) {
  const raw = data.celebrations, clean = emptyCelebrations();
  if (raw?.sharedCheer === true && data.look?.celebration === DEFAULT_LOOK.celebration) clean.sharedCheer = true;
  let left = balance(data.totals ?? {}, data.regalia ?? emptyWardrobe());
  if (Array.isArray(raw?.owned)) for (const id of raw.owned) {
    const move = signature(id);
    if (!move || move.cost <= 0 || clean.owned.includes(move.id) || move.cost > left) continue;
    clean.owned.push(move.id);
    left -= move.cost;
  }
  for (const character of characters) {
    const id = raw?.equipped?.[character], move = id && signature(id);
    if (id && (!move || move.character === character) && ownsMove(data, id, clean.owned))
      clean.equipped[character] = id;
  }
  return clean;
}

/** Reject damaged backups instead of silently discarding paid unlocks on import. */
export function validCelebrations(data: CareerData) {
  const raw = data.celebrations;
  if (!Array.isArray(raw?.owned) || !raw.equipped || typeof raw.equipped !== 'object' || Array.isArray(raw.equipped)) return false;
  const clean = restoreCelebrations(data);
  return clean.sharedCheer === raw.sharedCheer && clean.owned.length === raw.owned.length &&
    Object.keys(clean.equipped).length === Object.keys(raw.equipped).length;
}

function stitchPrice(id:string) {
  const pattern=typeof id==='string'&&stitchById(id);
  return pattern&&pattern.route==='Laurels'?pattern.cost.Laurels:0;
}
function remainingAfterCelebrations(data:CareerData) {
  return balance(data.totals??{},data.regalia??emptyWardrobe()) -
    (data.celebrations?.owned??[]).reduce((sum,id)=>sum+signature(id)!.cost,0);
}
/** Honour both older purchase lists before repairing a damaged local collection. */
function restoreStitchPurchases(data:CareerData) {
  const owned:string[]=[];
  let left=remainingAfterCelebrations(data);
  if(Array.isArray(data.stitchPurchases))for(const id of data.stitchPurchases){
    const price=stitchPrice(id);
    if(!price||price>left||owned.includes(id))continue;
    owned.push(id);
    left-=price;
  }
  return owned;
}
/** Backups must be affordable as a whole, including the existing wardrobe and poses. */
export function validStitchPurchases(data:CareerData) {
  if(!data||typeof data!=='object'||Array.isArray(data))return false;
  const raw=data.stitchPurchases;
  return raw===undefined||Array.isArray(raw)&&
    (data.regalia===undefined||validWardrobe(data.regalia,data.totals??{}))&&
    (data.celebrations===undefined||validCelebrations(data))&&
    restoreStitchPurchases(data).length===raw.length;
}

/** Persistent single-player career: experience, ranks, medals and recent matches. Stored locally. */
export class Career {
  data: CareerData;

  private snapshot:string|null=null;
  constructor(private store?:Pick<Storage,"getItem"> & Partial<Pick<Storage,"setItem">>) {
    let d = fresh();
    try { const raw = this.snapshot = (store??progressStore()).getItem(KEY); if (raw) { const o = JSON.parse(raw); d = { ...d, ...o, look: { ...DEFAULT_LOOK, ...(o.look ?? {}) } }; } } catch { /* storage unavailable */ }
    if(!Number.isFinite(d.xp)||d.xp<0)d.xp=0;
    for(const key of ['totals','achievements','classXp','medals'] as const){
      const field=d[key];
      d[key]=field&&typeof field==='object'&&!Array.isArray(field)
        ?Object.fromEntries(Object.entries(field).filter(([,n])=>Number.isFinite(n)&&n>=0)):{};
    }
    const daily=d.daily;
    if(!daily||!Array.isArray(daily.prog)||!Array.isArray(daily.done)||
        daily.prog.length!==3||daily.done.length!==3||!daily.prog.every(Number.isFinite)||!daily.done.every(v=>typeof v==='boolean'))d.daily=fresh().daily;
    d.history=Array.isArray(d.history)?d.history.filter(h=>h&&['win','loss','draw'].includes(h.result)
      &&typeof h.mode==='string'&&typeof h.cls==='string'&&(h.map===undefined||typeof h.map==='string')
      &&[h.score,h.xp,h.date,h.kills,h.deaths,h.minutes,h.captures??0,h.revives??0].every(Number.isFinite)
      &&Array.isArray(h.medals)&&h.medals.every(k=>typeof k==='string')).slice(0,30):[];
    d.regalia=restoreWardrobe(d.regalia,d.totals);
    d.celebrations=restoreCelebrations(d);
    if(d.stitchPurchases!==undefined)d.stitchPurchases=restoreStitchPurchases(d);
    this.data = d;
    // anything saved by an older version, or no longer unlocked, falls back to the default
    for (const k of Object.keys(DEFAULT_LOOK) as (keyof Look)[]) if (!this.unlocked(k, d.look[k])) d.look[k] = DEFAULT_LOOK[k];
  }

  private save(data=this.data) {
    try {
      const store=this.store??progressStore();
      if(!store.setItem||store.getItem(KEY)!==this.snapshot)return false;
      const raw=JSON.stringify(data);
      store.setItem(KEY,raw);
      if(store.getItem(KEY)!==raw)return false;
      this.snapshot=raw;
      if(!this.store&&typeof window!=='undefined')window.dispatchEvent(new Event('frontline:progress'));
      return true;
    } catch { return false; }
  }
  creditCoop(earned:{key:string;xp:number}[]){
    const totals={...this.data.totals};
    let xp=this.data.xp;
    for(const a of earned)if(!totals[a.key]){totals[a.key]=1;xp+=a.xp;}
    if(xp===this.data.xp)return;
    if(!this.save({...this.data,totals,xp}))throw Error('Career changed. Reopen your Captain to recover co-op XP.');
    Object.assign(this.data,{totals,xp});
  }
  get laurels() {
    return remainingAfterCelebrations(this.data) -
      (this.data.stitchPurchases??[]).reduce((sum,id)=>sum+stitchPrice(id),0);
  }

  private saveWardrobe(change: {regalia: Wardrobe} | {celebrations: CelebrationCollection} | {stitchPurchases:string[]}) {
    // Commit the unlock and its cost in one storage write before changing the model.
    if(!this.save({...this.data,...change}))return false;
    Object.assign(this.data,change);
    return true;
  }
  buyStitch(id:string) {
    const owned=this.data.stitchPurchases??[], price=stitchPrice(id);
    if(!price||owned.includes(id)||this.laurels<price)return false;
    return this.saveWardrobe({stitchPurchases:[...owned,id]});
  }
  buySet(id:RegaliaId) {
    const {owned}=this.data.regalia;
    if(!sets.includes(id)||owned.includes(id)||this.laurels<REGALIA[id].price)return false;
    return this.saveWardrobe({regalia:{owned:[...owned,id],equipped:fullSet(id)}});
  }
  wear(outfit:Outfit) {
    const {owned}=this.data.regalia;
    const equipped:Outfit={};
    for(const part of parts) {
      const id=outfit[part];
      if(id===undefined)continue;
      if(!owned.includes(id))return false;
      equipped[part]=id;
    }
    return this.saveWardrobe({regalia:{owned,equipped}});
  }
  reset() {
    const data=fresh();
    if(!this.save(data))return false;
    this.data=data;
    return true;
  }

  unlocked(slot: keyof Look, id: string) {
    return cosmeticUnlocked(this.data,slot,id,this.store);
  }
  setLook(slot: keyof Look, id: string) {
    if (!this.unlocked(slot, id)) return false;
    this.data.look[slot] = id;
    if (slot === 'celebration') {
      this.data.celebrations.equipped = {};
      if (id === DEFAULT_LOOK.celebration) this.data.celebrations.sharedCheer = true;
      else delete this.data.celebrations.sharedCheer;
    }
    this.save();
    return true;
  }

  celebrationFor(character: CharacterId): string {
    if (!characters.includes(character)) return DEFAULT_LOOK.celebration;
    const global = this.data.look.celebration, {equipped, sharedCheer} = this.data.celebrations;
    return equipped[character] ?? (global === DEFAULT_LOOK.celebration && !sharedCheer ? signaturesFor(character)[0].id : global);
  }
  ownsCelebration(id: string) { return ownsMove(this.data, id); }
  buyCelebration(id: string) {
    const move = signature(id);
    if (!move || this.ownsCelebration(id) || this.laurels < move.cost) return false;
    const collection = this.data.celebrations;
    return this.saveWardrobe({celebrations: {...collection, owned: [...collection.owned, move.id]}});
  }
  equipCelebration(character: CharacterId, id: string) {
    const move = signature(id);
    if (!characters.includes(character) || (move && move.character !== character) || !this.ownsCelebration(id)) return false;
    const collection = this.data.celebrations;
    return this.saveWardrobe({celebrations: {...collection, equipped: {...collection.equipped, [character]: id}}});
  }

  /** Today's three challenges with progress. Rolls over at local midnight. */
  dailies(now = Date.now()) {
    const day = dayKey(now);
    if (this.data.daily.day !== day) this.data.daily = { day, prog: [0, 0, 0], done: [false, false, false] };
    return dailyFor(day).map((k, i) => ({ ...CHALLENGES[k], prog: Math.min(CHALLENGES[k].goal, this.data.daily.prog[i]), done: this.data.daily.done[i] }));
  }

  /** Record a finished match. Teamwork counts through score; returns what was earned. */
  record(s: MatchSummary, now = Date.now()) {
    const priorEarnings=earnings(this.data.totals);
    const before = rankOf(this.data.xp);
    const medals = Object.keys(MEDALS).filter((k) => MEDALS[k].test(s));
    const bonus = (s.result === 'win' ? 500 : s.result === 'draw' ? 300 : 200) + medals.length * 150;
    let xp = Math.max(0, Math.round(s.score)) + bonus;
    // daily challenges
    const day = this.dailies(now), dailyDone: string[] = [], idx = dailyFor(dayKey(now));
    idx.forEach((k, i) => {
      if (this.data.daily.done[i]) return;
      this.data.daily.prog[i] += CHALLENGES[k].gain(s);
      if (this.data.daily.prog[i] >= CHALLENGES[k].goal) { this.data.daily.done[i] = true; dailyDone.push(day[i].text); xp += DAILY_XP; }
    });
    // lifetime counters
    const t = this.data.totals, add = (k: string, v: number) => { t[k] = (t[k] ?? 0) + v; };
    add('matches', 1); add('kills', s.kills); add('deaths', s.deaths); add('revives', s.revives); add('captures', s.captures); add('built', s.built);
    if(s.campaign&&s.result==='win')add('campaignWins',1);
    if(s.faction){
      const service=Number(s.captures>0)+Number(s.revives>0)+Number(s.logistics>=50)+Number(s.built>0)+Number(s.leadership>=50);
      add('rep_'+s.faction,1+service+Number(s.result==='win')+Number(!!s.campaign));
    }
    add('supplies', Math.round(s.logistics)); add('events', s.events ?? 0); add('leadership', Math.round(s.leadership)); add('seconds', Math.round(s.seconds)); add('dailies', dailyDone.length);
    add('mode:' + s.mode, 1); add('class:' + s.cls, 1);
    if (s.map) add('map:' + s.map, 1);
    if (s.result === 'win') { add('wins', 1); add('winmode:' + s.mode, 1); if (s.map) add('win:' + s.map, 1); }
    t.bestKills = Math.max(t.bestKills ?? 0, s.kills); t.bestScore = Math.max(t.bestScore ?? 0, Math.round(s.score));
    this.data.xp += xp;
    this.data.classXp[s.cls] = (this.data.classXp[s.cls] ?? 0) + xp;
    for (const k of medals) this.data.medals[k] = (this.data.medals[k] ?? 0) + 1;
    this.data.history.unshift({ date: Date.now(), mode: s.mode, result: s.result, score: Math.round(s.score), kills: s.kills, deaths: s.deaths, xp, minutes: Math.round(s.seconds / 60), cls: s.cls, medals, map: s.map, revives: s.revives, captures: s.captures, events: s.events ?? 0, built: s.built, supplies: Math.round(s.logistics) });
    this.data.history.length = Math.min(this.data.history.length, 30);
    const achievements: string[] = [];
    for (const k of Object.keys(ACHIEVEMENTS)) if (!this.data.achievements[k] && ACHIEVEMENTS[k].test(t, this.data)) { this.data.achievements[k] = now; achievements.push(k); }
    this.save();
    const after = rankOf(this.data.xp);
    return { xp, bonus, laurels:earnings(t)-priorEarnings, medals, promoted: after.index > before.index, rank: after, achievements, dailyDone };
  }
}
