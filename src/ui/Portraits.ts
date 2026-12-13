import { CLASSES, type ClassId } from '../config';
import { WOODLAND } from '../render/creatures/Culture';
import { CLASS_CHARACTER, characterLabel } from '../render/creatures/Species';
import type { CharacterId } from '../render/creatures/Fox';
import fox from '../../public/portraits/fox.webp?inline';
import badger from '../../public/portraits/badger.webp?inline';
import rabbit from '../../public/portraits/rabbit.webp?inline';
import otter from '../../public/portraits/otter.webp?inline';
import stag from '../../public/portraits/stag.webp?inline';
import owl from '../../public/portraits/owl.webp?inline';
import squirrel from '../../public/portraits/squirrel.webp?inline';
import beaver from '../../public/portraits/beaver.webp?inline';

// Ship the eight faces with the game, independent of the hosting directory.
const bundled: Record<CharacterId, string> = { fox, badger, rabbit, otter, stag, owl, squirrel, beaver };
const fallback = new Map<CharacterId, string>();

export function classPortrait(cls: ClassId, slot: 'ico' | 'ci' = 'ci') {
  const id = CLASS_CHARACTER[cls], role = CLASSES[cls];
  if (!WOODLAND || !id) return `<span class="${slot}">${role.icon}</span>`;
  const actor = characterLabel(id);
  const label = `${actor.name}, ${actor.species} · ${role.name}`;
  return `<span class="${slot} portrait-frame" role="img" aria-label="${label}" title="${label}"><span aria-hidden="true">${role.icon}</span><img class="portrait" data-portrait="${id}" alt="" width="32" height="32" draggable="false"></span>`;
}

// Keep the long data URLs out of the HUD markup compared on each update.
// A failed PNG leaves the class glyph in its original frame. Remember failures
// so frequent squad updates don't repeatedly request a missing file.
export function fillPortraits(root: HTMLElement) {
  for (const image of root.querySelectorAll<HTMLImageElement>('img[data-portrait]')) {
    const id = image.dataset.portrait as CharacterId;
    const src = fallback.get(id) ?? bundled[id];
    if (!src) { image.remove(); continue; }
    const useGlyph = () => { fallback.set(id, ''); image.remove(); };
    image.onerror = src !== bundled[id] ? useGlyph : () => {
      if (fallback.get(id) === '') return useGlyph();
      const png = `./portraits/${id}.png`;
      fallback.set(id, png);
      image.onerror = useGlyph;
      image.src = png;
    };
    image.src = src;
  }
}
