import { expect, test, vi } from 'vitest';
import { CHARACTERS, characterKit } from '../src/render/creatures/Species';
import { expressiveHead, speakingHead } from '../src/render/creatures/Faces';
import type { CharacterId } from '../src/sim/CreatureMovement';

vi.mock('../src/render/LivingWorld', async importOriginal => ({
  ...await importOriginal<typeof import('../src/render/LivingWorld')>(), lab: true,
}));

test('camp jaw morphs share a shader width without drawing padding or changing the original skull', () => {
  const widths = new Set<number>();
  for (const id of Object.keys(CHARACTERS) as CharacterId[]) {
    const {skull} = expressiveHead(id, characterKit(id, 0).head);
    const original = skull.attributes.position;
    const head = speakingHead(id, skull);
    const positions = head.attributes.position;
    widths.add(positions.count);
    expect(head.drawRange.start).toBe(0);
    expect(Math.min(head.drawRange.count, positions.count)).toBe(original.count);
    expect(positions.array.subarray(0, original.array.length)).toEqual(original.array);
    expect(head.morphAttributes.position![0].count).toBe(positions.count);
    expect(skull.attributes.position).toBe(original);
    expect(skull.morphAttributes.position).toBeUndefined();
    expect(speakingHead(id, skull)).toBe(head);
  }
  expect(widths.size).toBe(1);
});
