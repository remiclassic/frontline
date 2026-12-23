import {notebook,notebookKey} from '../src/core/AtlasNotebook';
import {vi} from 'vitest';
import { describe, test, expect } from 'vitest';
import { listSaves, exportSaves, importSaves, clearSaves, repairSaves } from '../src/core/SaveData';

const mem = (init: Record<string, string> = {}) => {
  const m = new Map(Object.entries(init));
  return { get length() { return m.size; }, key: (i: number) => [...m.keys()][i] ?? null, getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, removeItem: (k: string) => { m.delete(k); }, m };
};

describe('local save management', () => {
  test('lists only Frontline data, with readable labels', () => {
    const s = mem({ 'frontline.settings.v1': '{"fov":80}', 'other.app': 'x', 'frontline.maps.v1': '[]' });
    const l = listSaves(s);
    expect(l.map((e) => e.key)).toEqual(['frontline.maps.v1', 'frontline.settings.v1']);
    expect(l[1].label).toMatch(/Settings/);
    expect(l[1].bytes).toBe(10);
  });

  test('export then import into an empty browser restores every save exactly', () => {
    const a = mem({ 'frontline.settings.v1': '{"fov":80}', 'frontline.career.v1': '{"xp":1200}', 'unrelated': 'keep out' });
    const file = exportSaves(a, new Date(0));
    expect(file).not.toContain('keep out');
    const b = mem({ mine: '1' });
    expect(importSaves(file, b)).toEqual({ ok: true, count: 2 });
    expect(b.getItem('frontline.career.v1')).toBe('{"xp":1200}');
    expect(b.getItem('mine')).toBe('1');
  });

  test('a bad file changes nothing', () => {
    const s = mem({ 'frontline.settings.v1': '{"fov":80}' });
    for (const bad of ['not json', '{}', '{"app":"other","data":{}}', '{"app":"frontline","data":[]}', JSON.stringify({ app: 'frontline', data: { 'evil.key': '1' } }), JSON.stringify({ app: 'frontline', data: { 'frontline.settings.v1': 5 } }), JSON.stringify({ app: 'frontline', data: { 'frontline.career.v1': '{"ok":1}', 'frontline.settings.v1': '{broken' } })]) {
      const r = importSaves(bad, s);
      expect(r.ok, bad.slice(0, 40)).toBe(false);
      expect(r.error!.length).toBeGreaterThan(10);
    }
    expect(s.m.size).toBe(1);
    expect(s.getItem('frontline.settings.v1')).toBe('{"fov":80}');
  });

  test('damaged entries are removed on repair and the rest survive', () => {
    const s = mem({ 'frontline.settings.v1': '{"fov":', 'frontline.career.v1': '{"xp":3}', other: '{bad' });
    expect(repairSaves(s)).toEqual(['frontline.settings.v1']);
    expect(s.getItem('frontline.career.v1')).toBe('{"xp":3}');
    expect(s.getItem('other')).toBe('{bad');
  });

  test('delete all removes Frontline data only', () => {
    const s = mem({ 'frontline.a': '1', 'frontline.b': '2', other: '3' });
    expect(clearSaves(s)).toBe(2);
    expect(s.m.size).toBe(1);
  });
});

test('recovery preserves invalid JSON, quota failures and damaged campaign slots',()=>{
  const key='frontline.stats.v1',slot='frontline.realm.1.1';
  const s=mem({[key]:'{',[slot]:'broken'});
  expect(repairSaves({...s,setItem(){throw Error('quota');}})).toEqual([]);
  expect(s.getItem(key)).toBe('{');
  expect(repairSaves(s)).toEqual([key]);
  expect(s.getItem(slot)).toBe('broken');
  const copy=[...s.m.keys()].find(k=>k.startsWith('frontline.recovery.'))!;
  expect(JSON.parse(s.getItem(copy)!).raw).toBe('{');
});
test('interrupted import does not roll back another tab or accept a silent failed write',()=>{
  const a='frontline.a',b='frontline.b',s=mem({[a]:'1'});
  const file=JSON.stringify({app:'frontline',data:{[a]:'2',[b]:'3'}});
  const r=importSaves(file,{...s,setItem(k,v){if(k===b)s.setItem(a,'7');else s.setItem(k,v);}});
  expect(r.ok).toBe(false);expect(r.error).toContain('incomplete');expect(s.getItem(a)).toBe('7');
});
test('rejects malformed kit and queue imports before writing',()=>{
  for(const key of ['frontline.rotation.v1','frontline.kit.v1.scout','frontline.replay.seconds']){
    const s=mem({});
    expect(importSaves(JSON.stringify({app:'frontline',data:{[key]:'{}'}}),s).ok).toBe(false);
    expect(s.length).toBe(0);
  }
});

test('atlas clues survive a new session and an export, respect clearing, and reject invalid flags',()=>{
  const a=mem(),b=mem();
  try{
    vi.stubGlobal('localStorage',a);
    expect(notebook()('arrival')).toBe(1);
    expect(notebook()('departure')).toBe(3);
    expect(importSaves(exportSaves(a),b).ok).toBe(true);
    vi.stubGlobal('localStorage',b);
    const note=notebook();
    expect(note('sky')).toBe(11);
    expect(note('chart')).toBe(15);
    expect(note('chart')).toBe(15);
    expect(importSaves(JSON.stringify({app:'frontline',data:{[notebookKey]:'16'}}),b).ok).toBe(false);
    clearSaves(b);
    expect(note('departure')).toBe(2);
    vi.stubGlobal('localStorage',{getItem(){throw Error('blocked');}});
    expect(note('arrival')).toBe(1);
    expect(note('departure')).toBe(3);
  }finally{vi.unstubAllGlobals();}
});
