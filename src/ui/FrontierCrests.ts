import type { FieldId } from '../core/FrontierLedger';
import { crestInlays } from '../core/FrontierInlays';
export { fieldGuide } from '../core/FrontierGuide';

export function crest(id:FieldId){
  const mask=crestInlays[id].map(([color,xy])=>
    `<polygon fill="#${color.toString(16).padStart(6,'0')}" points="${xy.join(' ')}"/>`).join('');
  return `<svg class="wsIcon" viewBox="0 0 100 100" aria-hidden="true">${mask}<g transform="translate(100 0) scale(-1 1)">${mask}</g></svg>`;
}
