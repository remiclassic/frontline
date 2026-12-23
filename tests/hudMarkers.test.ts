import { expect, test } from 'vitest';
import type { Mark } from '../src/sim/Match';
import { HudMarker, NearbyReports } from '../src/ui/HudMarkers';

test('stationary and hidden markers do not repeat DOM writes', () => {
  const writes: PropertyKey[] = [];
  const style = new Proxy({display: 'none'}, {
    set(target, key, value) {
      writes.push(key);
      return Reflect.set(target, key, value);
    },
  });
  const mark = new HudMarker({style} as HTMLElement);
  for (let i = 0; i < 100; i++) mark.show(false);
  expect(writes).toEqual([]);
  for (let i = 0; i < 100; i++) mark.place(12, 34, '', '#ffffff', '1');
  expect(writes).toEqual(['display', 'transform', 'color', 'opacity']);
  writes.length = 0;
  mark.place(13, 34, '', '#ffffff', '1');
  mark.show(false);
  mark.place(13, 34, '', '#ffaa00', '1');
  expect(writes).toEqual(['transform', 'display', 'display', 'color']);
  expect(style).toMatchObject({transform: 'translate(13px,34px)', color: '#ffaa00', display: ''});
});

test('nearby reports match stable sorting across team, position, and display changes', () => {
  const selector = new NearbyReports();
  const marks = Array.from({length: 60}, (_, i) => ({
    x: i % 5, z: i % 7, team: i % 2, kind: ['order', 'ping', 'infantry', 'note', 'vehicle'][i % 5],
  })) as Mark[];
  for (const limit of [7, 2, 3, 1, 0, 7]) {
    for (const team of [0, 1]) {
      const distance = (q: Mark) => Math.hypot(q.x - limit, q.z - team);
      const expected = marks.filter(q => q.team === team && q.kind !== 'note' && q.kind !== 'order')
        .sort((a, b) => distance(a) - distance(b)).slice(0, limit).map(q => marks.indexOf(q));
      expect(selector.select(marks, team, limit, team, limit)).toEqual(expected);
    }
  }
  expect(selector.select([], 0, 0, 0, 7)).toEqual([]);
});
