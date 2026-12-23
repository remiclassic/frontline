import { MODES, type GameMode } from '../config';
import { fieldModes } from './Battlefields';
import { MAPS } from '../world/maps';
import type { Scenario } from '../sim/Scenario';
import type { Operation } from './Operations';

/**
 * Everything that can be played, in one list: battlefields (built-in and your own), example scenarios, your scenarios
 * and campaigns. Pure data and queries; favourites and recently played are kept in local storage.
 */
export type ItemKind = 'battlefield' | 'scenario' | 'mine' | 'campaign';
export const KIND_NAMES: Record<ItemKind, string> = { battlefield: 'Battlefield', scenario: 'Example scenario', mine: 'Your scenario', campaign: 'Campaign' };

export interface LibItem {
  /** unique across kinds: kind + ':' + id */
  key: string;
  kind: ItemKind;
  id: string;
  name: string;
  desc: string;
  /** battlefield id it is played on (for a campaign, the first mission's) */
  map: string;
  mode?: GameMode;
  /** typical length in minutes (a campaign: all its missions on the longest path) */
  minutes?: number;
  /** 1 (gentle) to 5 (hard); none for a plain battlefield */
  rating?: number;
  factions?: [string, string];
  /** side length in metres, for battlefields */
  size?: number;
  /** words that searching matches besides name and description */
  words: string;
  /** index in its own list (example or saved scenarios), for playing it */
  index: number;
}

interface MapLike { name: string; description: string; biome: string; size?: number; objectives: unknown[] }

export function libraryItems(src: { maps: Record<string, MapLike>; custom: Record<string, MapLike>; examples: Scenario[]; mine: Scenario[]; campaigns: Operation[]; mapName: (id: string) => string }): LibItem[] {
  const out: LibItem[] = [];
  for (const [id, d] of Object.entries(src.maps)) {
    const modes = MAPS[id] ? fieldModes(MAPS[id]).map(m=>MODES[m].name).join(' ') : '';
    out.push({ key: 'battlefield:' + id, kind: 'battlefield', id, name: d.name, desc: d.description, map: id, size: d.size ?? 0, words: `${d.biome} ${d.objectives.length} objectives ${modes}`, index: -1 });
  }
  for (const [n, d] of Object.entries(src.custom)) out.push({ key: 'battlefield:custom:' + n, kind: 'battlefield', id: 'custom:' + n, name: d.name || n, desc: d.description || 'A battlefield made in the editor.', map: 'custom:' + n, size: d.size ?? 0, words: `${d.biome} editor custom`, index: -1 });
  const sc = (s: Scenario, kind: 'scenario' | 'mine', index: number): LibItem => ({
    key: `${kind}:${s.id}:${kind === 'mine' ? index : ''}`, kind, id: s.id, name: s.name, desc: s.desc, map: s.map, mode: s.mode, minutes: s.minutes, rating: s.rating,
    factions: s.factions, words: `${src.mapName(s.map)} ${s.mode} ${(s.factions ?? []).join(' ')} ${s.time ?? ''} ${s.weather ?? ''}`, index,
  });
  src.examples.forEach((s, i) => out.push(sc(s, 'scenario', i)));
  src.mine.forEach((s, i) => out.push(sc(s, 'mine', i)));
  src.campaigns.forEach((c, i) => {
    const ms = c.missions.map((m) => m.scenario), first = ms[0];
    const rated = ms.map((m) => m.rating ?? 3);
    out.push({
      key: 'campaign:' + c.id, kind: 'campaign', id: c.id, name: c.name, desc: c.desc, map: first?.map ?? '', mode: first?.mode,
      minutes: ms.slice(0, 4).reduce((a, m) => a + m.minutes, 0), rating: Math.round(rated.reduce((a, b) => a + b, 0) / Math.max(1, rated.length)),
      factions: first?.factions, words: `${ms.map((m) => `${m.name} ${src.mapName(m.map)}`).join(' ')} ${c.missions.length} missions`, index: i,
    });
  });
  return out;
}

export type LibSort = 'name' | 'rating' | 'length' | 'recent';
export interface LibQuery { text: string; kind: 'all' | ItemKind | 'fav' | 'recent'; map: string; mode: string; maxRating: number; sort: LibSort; }
export const DEFAULT_QUERY: LibQuery = { text: '', kind: 'all', map: '', mode: '', maxRating: 5, sort: 'name' };
export interface Recent { key: string; t: number; }

/** Filter, search and sort. Search is case-blind and every word typed has to match somewhere. */
export function queryLibrary(items: LibItem[], q: LibQuery, favs: Set<string>, recent: Recent[]): LibItem[] {
  const when = new Map(recent.map((r) => [r.key, r.t]));
  const words = q.text.toLowerCase().split(/\s+/).filter(Boolean);
  const list = items.filter((it) => {
    if (q.kind === 'fav' ? !favs.has(it.key) : q.kind === 'recent' ? !when.has(it.key) : q.kind !== 'all' && it.kind !== q.kind) return false;
    if (q.map && it.map !== q.map) return false;
    if (q.mode && it.mode !== q.mode) {
      if (it.kind!=='battlefield'||!MAPS[it.map]||!fieldModes(MAPS[it.map]).some(mode=>mode===q.mode)) return false;
    }
    if (q.maxRating < 5 && (it.rating ?? 0) > q.maxRating) return false;
    const hay = `${it.name} ${it.desc} ${it.words} ${KIND_NAMES[it.kind]}`.toLowerCase();
    return words.every((w) => hay.includes(w));
  });
  const by: Record<LibSort, (a: LibItem, b: LibItem) => number> = {
    name: (a, b) => a.name.localeCompare(b.name),
    rating: (a, b) => (a.rating ?? 0) - (b.rating ?? 0) || a.name.localeCompare(b.name),
    length: (a, b) => (a.minutes ?? 0) - (b.minutes ?? 0) || a.name.localeCompare(b.name),
    recent: (a, b) => (when.get(b.key) ?? 0) - (when.get(a.key) ?? 0) || a.name.localeCompare(b.name),
  };
  return list.sort(q.kind === 'recent' ? by.recent : by[q.sort]).map(it=>
    q.mode && it.kind==='battlefield' ? {...it,mode:q.mode as GameMode} : it);
}

/** A random pick among what the filters show; rnd is injectable so tests can pin it. */
export function pickRandom<T>(list: T[], rnd = Math.random): T | null { return list.length ? list[Math.floor(rnd() * list.length)] : null; }

// ---------------------------------------------------------------- favourites and recently played

const FAV = 'frontline.favourites', REC = 'frontline.recent', MAX_RECENT = 12;
const read = <T>(k: string, d: T): T => { try { const v = JSON.parse(localStorage.getItem(k) || 'null'); return v ?? d; } catch { return d; } };
const write = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage full or blocked: favourites are a convenience */ } };

export function loadFavs(): Set<string> { const v = read<unknown>(FAV, []); return new Set(Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, 500) : []); }
export function toggleFav(key: string): boolean { const f = loadFavs(), on = !f.has(key); if (on) f.add(key); else f.delete(key); write(FAV, [...f]); return on; }
export function loadRecent(): Recent[] { const v = read<unknown>(REC, []); return Array.isArray(v) ? v.filter((r) => r && typeof r.key === 'string' && typeof r.t === 'number').slice(0, MAX_RECENT) : []; }
/** Note that something was played: it moves to the front of the recent list. */
export function noteRecent(key: string, t = Date.now()) { write(REC, [{ key, t }, ...loadRecent().filter((r) => r.key !== key)].slice(0, MAX_RECENT)); }
