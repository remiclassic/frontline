import { arsenal, type ArsenalItem } from '../core/Arsenal';
import profiles from './arsenalProfiles.webp';

// Cut from the actual close models by tools/arsenal-art.mjs --all --atlas.
// One cached image serves the shop, loadout, Locker, contract and practice cards.
const cells=new Map(arsenal.map(({id},i)=>[id,i]));
export function arsenalArt(item:ArsenalItem):string{
  const cell=cells.get(item.id);
  if(cell===undefined)return '';
  const x=cell%10*288,y=Math.floor(cell/10)*112;
  const accent='#'+item.color.toString(16).padStart(6,'0');
  const personalized=item.color!==arsenal[cell].color;
  return `<svg class="arsenal-art" viewBox="${x} ${y} 288 112" overflow="hidden" aria-hidden="true">
    <svg x="${x}" y="${y}" width="288" height="112" overflow="hidden" style="width:288px;height:112px">
      <image href="${profiles}" x="${-x}" y="${-y}" width="2880" height="1120"/>
    </svg>
    ${personalized?`<path fill="${accent}" stroke="#221d17" stroke-width="2" d="M${x+268} ${y+81}l10 11-10 11-10-11Z"/>`:''}
  </svg>`;
}
