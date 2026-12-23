import { captainPortrait } from './CaptainPortrait';
import { appearanceOf, type Captain } from '../core/Captain';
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

// Load only the printed species needed by the current panel. Custom captains retain their own appearance.
const bundled: Record<CharacterId, string> = { fox, badger, rabbit, otter, stag, owl, squirrel, beaver };
const fallback = new Map<CharacterId, string>();
const missingPrint = new Set<CharacterId>();

export function classPortrait(cls: ClassId, slot: 'ico' | 'ci' = 'ci', captain?:Captain) {
  const id = captain?.species??CLASS_CHARACTER[cls], role = CLASSES[cls];
  if (!WOODLAND || !id) return `<span class="${slot}">${role.icon}</span>`;
  const actor = characterLabel(id);
  const look=captain?encodeURIComponent(JSON.stringify(appearanceOf(captain))) : '';
  const label = `${captain?.name??actor.name}, ${actor.species} · ${role.name}`;
  return `<span class="${slot} portrait-frame" role="img" aria-label="${label}" title="${label}"><span aria-hidden="true">${role.icon}</span><img class="portrait" data-portrait="${id}" ${look?'data-look="'+look+'"':''} alt="" width="32" height="32" draggable="false"></span>`;
}

// Keep the long data URLs out of the HUD markup compared on each update.
// A failed PNG leaves the class glyph in its original frame. Remember failures
// so frequent squad updates don't repeatedly request a missing file.
export function fillPortraits(root: HTMLElement) {
  for (const image of root.querySelectorAll<HTMLImageElement>('img[data-portrait]')) {
    const id = image.dataset.portrait as CharacterId;
    if(image.dataset.look){
      try{
        const src=captainPortrait(JSON.parse(decodeURIComponent(image.dataset.look)));
        if(src){image.src=src;continue;}
      }catch{/* Retain the bundled icon on devices without canvas support. */}
    }
    const src = fallback.get(id) ?? bundled[id];
    if (!src) { image.remove(); continue; }
    const useGlyph = () => { fallback.set(id, ''); image.remove(); };
    image.onerror = src !== bundled[id] ? useGlyph : () => {
      if (image.currentSrc?.includes('/print/')) {
        missingPrint.add(id);
        image.removeAttribute('srcset');
        return;
      }
      if (fallback.get(id) === '') return useGlyph();
      const png = `./portraits/${id}.png`;
      fallback.set(id, png);
      image.onerror = useGlyph;
      image.src = png;
    };
    // Browsers select the engraving first. An unavailable print falls back to
    // the bundled image even if the game is running offline.
    if (src === bundled[id] && !missingPrint.has(id)) image.srcset = `./print/${id}.webp 1x`;
    image.src = src;
  }
}
