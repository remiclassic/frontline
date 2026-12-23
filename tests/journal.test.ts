import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CLASS_IDS, MECH_MODE_IDS, MODE_IDS, MODES } from '../src/config';
import { ACTIONS } from '../src/core/Bindings';
import { exportSaves, listSaves } from '../src/core/SaveData';
import { bookmarkKey, clips, controlMatches, journalSearch, readBookmarks } from '../src/ui/journal/Index';
import { binding, byId, chapters, keyToken, topics } from '../src/ui/journal/Topics';

describe('Field Journal', () => {
  it('offers practical instructions in every chapter and for every class and battle mode', () => {
    expect(byId.size).toBe(topics.length);
    expect(new Set(topics.map(t => t.section))).toEqual(new Set(Object.keys(chapters)));
    for (const mode of [...MODE_IDS, ...MECH_MODE_IDS]) expect(byId.get('mode-' + mode)?.title).toBe(MODES[mode].name);
    for (const cls of CLASS_IDS) expect(byId.has('class-' + cls)).toBe(true);
    for (const topic of topics) {
      expect(topic.id).toMatch(/^[a-z0-9-]+$/);
      expect(topic.intro.trim().length).toBeGreaterThan(0);
      expect(topic.steps.length, topic.id).toBeGreaterThanOrEqual(topic.controls ? 1 : 2);
      for (const related of topic.related ?? []) {
        expect(byId.has(related), topic.id + ' → ' + related).toBe(true);
        expect(related).not.toBe(topic.id);
      }
    }
  });

  it('ships its artwork and short videos locally', () => {
    for (const t of topics) {
      const image = t.image ?? chapters[t.section][2];
      expect(existsSync('public/' + image), image).toBe(true);
    }
    for (const [id, [movie]] of Object.entries(clips)) {
      expect(byId.has(id)).toBe(true);
      expect(existsSync('public/journal/' + movie + '.mp4')).toBe(true);
    }
  });

  it('uses valid game actions and follows settings without changing fixed shortcuts', () => {
    const actions = new Set(ACTIONS.map(([id]) => id));
    for (const t of topics) {
      const content = [t.intro, ...t.steps, t.tip, ...(t.controls?.flat() ?? [])].join(' ');
      for (const [, fixed, code] of content.matchAll(keyToken)) {
        if (!fixed) expect(actions.has(code), t.id + ' · ' + code).toBe(true);
      }
    }
    const bindings = { KeyF:'KeyY', KeyY:'KeyF', KeyP:'KeyN' };
    expect(binding('KeyF', '', bindings)).toBe('Y');
    expect(binding('KeyP', '!', bindings)).toBe('P');
    expect(journalSearch({KeyM:'F11'})('F11').some(t => t.id === 'keyboard')).toBe(true);
  });

  const search = journalSearch({});
  it.each([
    ['HOW do I double jump?', 'jumping'],
    ['how can I revive my teammate', 'healing'],
    ['how do I call a mech', 'personal-mech'],
    ['where do I find story mode', 'story'],
    ['where do I get wood', 'gathering'],
    ['what is a rally point', 'rally'],
    ['how do i change weapons', 'kits'],
    ['how to join friends', 'first-battle'],
    ['how do i use abilities', 'abilities'],
    ['what key is used to reload', 'keyboard'],
    ['xp', 'career'],
    ['open my journal', 'journals'],
    ['how do I change my key bindings', 'keyboard'],
    ['controller layout', 'gamepad'],
    ['where do I change my character', 'characters'],
    ['how do I save my progress', 'backups'],
    ['first aid', 'healing'],
    ['Hollow Night', 'mode-zombies'],
    ['map editor', 'map-editor'],
    ['Skyfall', 'mode-skyfall'],
  ])('finds a useful topic for "%s"', (query, id) => {
    expect(search(query).slice(0, 3).map(t => t.id)).toContain(id);
  });
  it('leaves a genuine empty result for unrelated searches', () => {
    expect(search('nonexistent123')).toEqual([]);
    expect(search('  ')).toEqual([]);
  });
  it('finds symbols and highlights the relevant control under custom bindings', () => {
    const keyboard = byId.get('keyboard')!;
    expect(search('/')[0]).toBe(keyboard);
    expect(controlMatches(keyboard, '/', {})[0][0]).toContain('signature');
    expect(controlMatches(keyboard, 'what key is used to reload', {})[0][0]).toBe('Reload');
    expect(controlMatches(keyboard, 'F11', { KeyM:'F11' })[0][0]).toBe('Tactical map');
  });

  it('ignores damaged or obsolete bookmarks and includes valid ones in a backup', () => {
    expect(readBookmarks('garbage').size).toBe(0);
    expect(readBookmarks('{}').size).toBe(0);
    const value = JSON.stringify(['camera', '<img>', 'camera', null, 'movement']);
    expect([...readBookmarks(value)]).toEqual(['camera', 'movement']);
    const store = {length:1, key:() => bookmarkKey, getItem:() => value, setItem:() => {}, removeItem:() => {}};
    expect(listSaves(store)[0].label).toContain('Field Journal');
    expect(JSON.parse(exportSaves(store)).data[bookmarkKey]).toBe(value);
  });
});
