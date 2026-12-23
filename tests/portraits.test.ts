import { expect, test } from 'vitest';
import { readFileSync } from 'node:fs';
import { CLASSES, CLASS_IDS } from '../src/config';
import { CLASS_CHARACTER } from '../src/render/creatures/Species';
import { classPortrait, fillPortraits } from '../src/ui/Portraits';

function mount(id:string) {
  const image = {
    dataset: { portrait: id }, src: '', removed: false,
    onerror() {}, remove() { this.removed = true; },
  };
  fillPortraits({querySelectorAll: () => [image]} as unknown as HTMLElement);
  return image;
}

test('every class has a bundled square portrait and an accessible label outside the image', () => {
  for (const cls of CLASS_IDS) {
    const id = CLASS_CHARACTER[cls]!;
    const html = classPortrait(cls, 'ico');
    expect(html).toContain(`data-portrait="${id}"`);
    expect(html).toContain('alt=""');
    expect(html).toContain('aria-label="');
    expect(html).toContain(CLASSES[cls].icon);
    const bytes = readFileSync(`public/portraits/${id}.webp`);
    expect(bytes.toString('ascii', 8, 16)).toBe('WEBPVP8X');
    expect(bytes.readUIntLE(24, 3)).toBe(bytes.readUIntLE(27, 3));
    expect(mount(id).src).toBe('data:image/webp;base64,' + bytes.toString('base64'));
    const png = readFileSync(`public/portraits/${id}.png`);
    expect(png.readUInt32BE(16)).toBe(png.readUInt32BE(20));
  }
});

test('a failed WebP retries once as PNG and a failed PNG leaves only the class glyph', () => {
  const first = mount('fox');
  first.onerror();
  expect(first.src).toBe('./portraits/fox.png');
  expect(first.removed).toBe(false);
  const next = mount('fox');
  expect(next.src).toBe(first.src);
  next.onerror();
  expect(next.removed).toBe(true);
  expect(mount('fox').removed).toBe(true);
});
