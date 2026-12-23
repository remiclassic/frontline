import { describe, test, expect } from 'vitest';
import { DRILLS, DRILL_IDS, TrainingProgress, DrillRun, drillById } from '../src/core/Training';

const mem = (init: Record<string, string> = {}) => { const m = new Map(Object.entries(init)); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => { m.set(k, v); }, m }; };

describe('training facility', () => {
  test('covers every subject the game teaches, with instructions and steps', () => {
    for (const need of ['movement', 'weapons', 'equipment', 'capture', 'squad', 'medic', 'engineer', 'logistics', 'outposts', 'rally', 'driving', 'helicopter', 'boat', 'map', 'editor']) expect(DRILL_IDS, need).toContain(need);
    expect(new Set(DRILL_IDS).size).toBe(DRILLS.length);
    for (const d of DRILLS) {
      expect(d.brief.length, d.id).toBeGreaterThan(40);
      expect(d.steps.length, d.id).toBeGreaterThan(0);
      expect(new Set(d.steps.map((s) => s.flag)).size).toBe(d.steps.length);
    }
  });

  test('a drill completes only when every step has been seen, in any order, and is remembered', () => {
    const store = mem(), tp = new TrainingProgress(store), run = new DrillRun(drillById('equipment'), tp);
    expect(run.mark('jump')).toBe(''); // not part of this drill
    expect(run.mark('smoke')).toBe('step');
    expect(run.mark('smoke')).toBe(''); // no double counting
    expect(run.finished).toBe(false);
    expect(run.mark('grenade')).toBe('done');
    expect(run.mark('grenade')).toBe('');
    expect(tp.done.has('equipment')).toBe(true);
    // a new session reads it back
    const again = new TrainingProgress(store);
    expect(again.count).toBe(1);
    expect(again.next()!.id).toBe('movement');
    expect(again.next('movement')!.id).toBe('weapons');
    expect(again.next('weapons')!.id).toBe('handling'); // skips the completed one
  });

  test('next() skips editor-only drills and returns null when all are done', () => {
    const tp = new TrainingProgress(mem());
    for (const d of DRILLS) if (!d.offline) tp.complete(d.id);
    expect(tp.next()).toBe(null);
    expect(tp.count).toBe(DRILLS.length - 1);
  });

  test('editor drill is ticked off step by step across sessions', () => {
    const store = mem();
    let tp = new TrainingProgress(store);
    expect(tp.note('editorOpen')).toBe(null);
    expect(tp.note('jump')).toBe(null); // in-match flags are not stored
    tp = new TrainingProgress(store);
    expect(tp.seen.has('editorOpen')).toBe(true);
    expect(tp.note('editorSculpt')).toBe(null);
    expect(tp.note('editorTest')!.id).toBe('editor');
    expect(tp.done.has('editor')).toBe(true);
    expect(tp.note('editorTest')).toBe(null);
  });

  test('damaged or foreign saved data is ignored', () => {
    expect(new TrainingProgress(mem({ 'frontline.training.v1': '{broken' })).count).toBe(0);
    expect(new TrainingProgress(mem({ 'frontline.training.v1': '{"done":["movement","nope",5],"seen":"x"}' })).count).toBe(1);
    const tp = new TrainingProgress(mem({ 'frontline.training.v1': '{"done":["movement"]}' }));
    tp.reset();
    expect(tp.count).toBe(0);
  });
});
