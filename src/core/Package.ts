import { normalizeMap } from '../world/MapStore';
import type { MapDef } from '../world/MapDef';
import { validateScenario, checkAgainstMap, type Scenario } from '../sim/Scenario';
import { MAPS } from '../world/maps';

/**
 * Content packages: battlefields and scenarios bundled in one JSON file to share.
 *
 * A package is data and nothing else. Reading one only ever calls JSON.parse; every battlefield goes through the same
 * normaliser as an editor import and every scenario through the same validator as a scenario import, which keep known
 * fields only, clamp numbers and strip markup from text. Nothing in a package is run, loaded from a URL or put into
 * the page unescaped. A preview says what is inside and what will happen before anything is saved.
 */
export const PACKAGE_FORMAT = 'frontline-package';
export const PACKAGE_VERSION = 1;
export const MAX_PACKAGE_CHARS = 4 * 1024 * 1024;
export const MAX_PACKAGE_MAPS = 20;
export const MAX_PACKAGE_SCENARIOS = 100;

export interface PackageMeta { name: string; author: string; description: string; }
export interface PreviewMap { def: MapDef; /** the name it will be saved under (renamed if taken) */ saveAs: string; renamed: boolean; }
export interface PreviewScenario { sc: Scenario; /** the battlefield it needs, as it will be after import */ map: string; mapOk: boolean; copy: boolean; notes: string[]; }
export interface PackagePreview { ok: boolean; errors: string[]; warnings: string[]; meta: PackageMeta; version: number; maps: PreviewMap[]; scenarios: PreviewScenario[]; }

const clean = (v: unknown, max: number) => (typeof v === 'string' ? v.replace(/[<>&"'`\u0000-\u001f]/g, '').slice(0, max).trim() : '');

/** Bundle battlefields and scenarios into a package file. Everything is cleaned on the way out too. */
export function buildPackage(meta: Partial<PackageMeta>, maps: MapDef[], scenarios: Scenario[]): string {
  return JSON.stringify({
    format: PACKAGE_FORMAT, version: PACKAGE_VERSION,
    name: clean(meta.name, 60) || 'Untitled package', author: clean(meta.author, 40), description: clean(meta.description, 400),
    created: new Date().toISOString().slice(0, 10),
    maps: maps.slice(0, MAX_PACKAGE_MAPS).map((m) => normalizeMap(m)).filter(Boolean),
    scenarios: scenarios.slice(0, MAX_PACKAGE_SCENARIOS).map((s) => validateScenario(JSON.parse(JSON.stringify(s))).sc).filter(Boolean),
  }, null, 1);
}

/** The battlefields a set of scenarios needs from your own maps ('custom:<name>' references). */
export function mapsNeeded(scenarios: Scenario[]): string[] { return [...new Set(scenarios.map((s) => s.map).filter((m) => m.startsWith('custom:')).map((m) => m.slice(7)))]; }

/**
 * Read a package (or a single battlefield or scenario file) and work out what importing it would do, without saving anything.
 * existing: your saved battlefields and scenarios, to spot names already taken.
 */
export function readPackage(text: string, existing: { maps: Record<string, MapDef>; scenarios: Scenario[] }): PackagePreview {
  const out: PackagePreview = { ok: false, errors: [], warnings: [], meta: { name: '', author: '', description: '' }, version: 0, maps: [], scenarios: [] };
  if (typeof text !== 'string' || !text.trim()) { out.errors.push('The file is empty.'); return out; }
  if (text.length > MAX_PACKAGE_CHARS) { out.errors.push('The file is too large to be a package (4 MB at most).'); return out; }
  let raw: unknown;
  try { raw = JSON.parse(text); } catch { out.errors.push('The file is not valid JSON.'); return out; }
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) { out.errors.push('The file does not describe a package, a battlefield or a scenario.'); return out; }
  const r = raw as Record<string, unknown>;
  let maps: unknown[] = [], scenarios: unknown[] = [];
  if (r.format === PACKAGE_FORMAT) {
    out.version = typeof r.version === 'number' && isFinite(r.version) ? r.version : 0;
    if (out.version > PACKAGE_VERSION) out.warnings.push('This package was made by a newer version of FRONTLINE: anything this version does not know is left out.');
    out.meta = { name: clean(r.name, 60) || 'Untitled package', author: clean(r.author, 40), description: clean(r.description, 400) };
    maps = Array.isArray(r.maps) ? r.maps : [];
    scenarios = Array.isArray(r.scenarios) ? r.scenarios : [];
    if (maps.length > MAX_PACKAGE_MAPS) { out.warnings.push(`Only the first ${MAX_PACKAGE_MAPS} battlefields are read.`); maps = maps.slice(0, MAX_PACKAGE_MAPS); }
    if (scenarios.length > MAX_PACKAGE_SCENARIOS) { out.warnings.push(`Only the first ${MAX_PACKAGE_SCENARIOS} scenarios are read.`); scenarios = scenarios.slice(0, MAX_PACKAGE_SCENARIOS); }
  } else if (r.format === 'frontline-map' || (r.terrain && Array.isArray(r.hq))) { maps = [r]; out.meta.name = 'Single battlefield'; }
  else if (r.format === 'frontline-scenario' || Array.isArray(r.goals)) { scenarios = [r]; out.meta.name = 'Single scenario'; }
  else { out.errors.push('The file does not describe a package, a battlefield or a scenario.'); return out; }

  // battlefields: normalised, and renamed if the name is already used here or earlier in the package
  const taken = new Set(Object.keys(existing.maps)), rename = new Map<string, string>();
  maps.forEach((m, i) => {
    const def = normalizeMap(m);
    if (!def) { out.warnings.push(`Battlefield ${i + 1} is not a battlefield and is left out.`); return; }
    let name = def.name, n = 2;
    while (taken.has(name)) name = `${def.name.slice(0, 34)} (${n++})`;
    taken.add(name);
    if (name !== def.name) rename.set(def.name, name);
    out.maps.push({ def: { ...def, name }, saveAs: name, renamed: name !== def.name });
  });
  // scenarios: validated, pointed at renamed battlefields, checked against the battlefield they use
  const ids = new Set(existing.scenarios.map((s) => s.id));
  scenarios.forEach((s, i) => {
    const v = validateScenario(s);
    if (!v.sc) { out.warnings.push(`Scenario ${i + 1} cannot be read: ${v.errors.join(' ')}`); return; }
    const sc = v.sc, notes = [...v.warnings];
    if (sc.map.startsWith('custom:') && rename.has(sc.map.slice(7))) sc.map = 'custom:' + rename.get(sc.map.slice(7));
    const own = sc.map.startsWith('custom:') ? out.maps.find((m) => m.saveAs === sc.map.slice(7))?.def ?? existing.maps[sc.map.slice(7)] : MAPS[sc.map];
    if (own) notes.push(...checkAgainstMap(sc, own.objectives.map((o) => o.id)));
    else notes.push(`It needs the battlefield "${sc.map.replace(/^custom:/, '')}", which is not in the package or on this computer.`);
    const copy = ids.has(sc.id);
    ids.add(sc.id);
    out.scenarios.push({ sc, map: sc.map, mapOk: !!own, copy, notes });
  });
  if (!out.maps.length && !out.scenarios.length) out.errors.push('There is nothing in this file that can be imported.');
  out.ok = out.errors.length === 0;
  return out;
}

/** Save what a preview found. Scenarios whose id is taken are added as copies; nothing already saved is overwritten. */
export function applyPackage(p: PackagePreview, save: { map: (def: MapDef) => boolean; scenarios: (add: Scenario[]) => boolean }): { maps: number; scenarios: number; failed: boolean } {
  if (!p.ok) return { maps: 0, scenarios: 0, failed: true };
  let maps = 0, failed = false;
  for (const m of p.maps) if (save.map(m.def)) maps++; else failed = true;
  const add = p.scenarios.map((s) => s.sc);
  if (add.length && !save.scenarios(add)) failed = true;
  return { maps, scenarios: failed ? 0 : add.length, failed };
}
