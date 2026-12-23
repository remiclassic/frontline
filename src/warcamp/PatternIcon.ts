import { patternById, type Paint } from '../core/Lacquer';
import { patternPixels, tileSize } from '../render/LacquerArt';

/** The card and the model share the same print, even for a custom palette. */
export function patternIcon({id,colors}:Paint) {
  return `<canvas class="lac-icon" width="${tileSize}" height="${tileSize}" data-print="${id}" data-inks="${colors.join(',')}" aria-hidden="true"></canvas>`;
}
export function fillPatterns(root:HTMLElement) {
  for(const el of root.querySelectorAll<HTMLCanvasElement>('canvas[data-print]')){
    const pattern=patternById(el.dataset.print!);
    const ctx=el.getContext('2d');
    if(!pattern||!ctx)continue;
    const colors=el.dataset.inks!.split(',').map(Number) as Paint['colors'];
    const ink=ctx.createImageData(tileSize,tileSize);
    ink.data.set(patternPixels({...pattern,colors}));
    ctx.putImageData(ink,0,0);
  }
}
