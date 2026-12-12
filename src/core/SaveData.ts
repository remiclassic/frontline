import { VERSION } from '../version';

/** Everything Frontline stores lives in this browser under keys with this prefix. Nothing is sent anywhere. */
export const SAVE_PREFIX = 'frontline.';
const LABELS: Record<string, string> = {
  'frontline.settings.v1': 'Settings and key bindings',
  'frontline.stats.v1': 'Match statistics',
  'frontline.battle.v1': 'Custom battle setup',
  'frontline.career.v1': 'Service record, unlocks and finishes',
  'frontline.maps.v1': 'Battlefields made in the editor',
  'frontline.hints.v1': 'Which tips have been shown',
  'frontline.training.v1': 'Training progress',
  'frontline.editor.draft': 'Unsaved editor draft',
  'frontline.bench.v1': 'Benchmark results',
  'frontline.operations': 'Operation progress',
  'frontline.scenarios': 'Scenarios made in the scenario editor',
  'frontline.favourites': 'Favourites in Browse',
  'frontline.recent': 'Recently played',
};
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>;
const MAX_BYTES = 6 * 1024 * 1024;

const keys = (store: Store) => {
  const out: string[] = [];
  for (let i = 0; i < store.length; i++) { const k = store.key(i); if (k && k.startsWith(SAVE_PREFIX)) out.push(k); }
  return out.sort();
};

export function listSaves(store: Store = localStorage) {
  return keys(store).map((key) => ({ key, label: LABELS[key] ?? key.slice(SAVE_PREFIX.length), bytes: (store.getItem(key) ?? '').length }));
}

/** One JSON document holding every save, for backup or moving to another browser. */
export function exportSaves(store: Store = localStorage, now = new Date()) {
  const data: Record<string, string> = {};
  for (const k of keys(store)) data[k] = store.getItem(k) ?? '';
  return JSON.stringify({ app: 'frontline', version: VERSION, exported: now.toISOString(), data }, null, 1);
}

/**
 * Restore saves from an exported document. Nothing is written unless the whole file checks out:
 * right app marker, only Frontline keys, every value a string of valid JSON, sane size.
 */
export function importSaves(text: string, store: Store = localStorage): { ok: boolean; count: number; error?: string } {
  if (text.length > MAX_BYTES) return { ok: false, count: 0, error: 'That file is too large to be a Frontline save.' };
  let doc: unknown;
  try { doc = JSON.parse(text); } catch { return { ok: false, count: 0, error: 'That file is not valid JSON.' }; }
  const d = doc as { app?: unknown; data?: unknown };
  if (!d || typeof d !== 'object' || d.app !== 'frontline' || !d.data || typeof d.data !== 'object' || Array.isArray(d.data)) return { ok: false, count: 0, error: 'That file is not a Frontline save export.' };
  const entries = Object.entries(d.data as Record<string, unknown>);
  for (const [k, v] of entries) {
    if (!k.startsWith(SAVE_PREFIX) || k.length > 60) return { ok: false, count: 0, error: `Unexpected entry "${k.slice(0, 40)}" in the file.` };
    if (typeof v !== 'string') return { ok: false, count: 0, error: `Entry "${k}" is damaged.` };
    try { JSON.parse(v); } catch { return { ok: false, count: 0, error: `Entry "${k}" is damaged.` }; }
  }
  try { for (const [k, v] of entries) store.setItem(k, v as string); } catch { return { ok: false, count: 0, error: 'The browser refused to store the data (storage full or blocked).' }; }
  return { ok: true, count: entries.length };
}

export function clearSaves(store: Store = localStorage) {
  const ks = keys(store);
  for (const k of ks) store.removeItem(k);
  return ks.length;
}

/** Drop any stored value that is no longer valid JSON so a damaged save cannot stop the game from starting. */
export function repairSaves(store: Store = localStorage) {
  const bad: string[] = [];
  for (const k of keys(store)) { try { JSON.parse(store.getItem(k) ?? ''); } catch { bad.push(k); } }
  for (const k of bad) store.removeItem(k);
  return bad;
}
