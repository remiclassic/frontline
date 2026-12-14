import { CLASSES } from '../config';
import { warIcon } from '../ui/WarTableIcons';
import './marchBrief.css';

const roles = [
  ['leader', 'Steady your squad'],
  ['rifleman', 'Lead the push'],
  ['medic', 'Revive allies'],
] as const;
type MarchRole = typeof roles[number][0];

export function marchRole(cls:string): MarchRole {
  return roles.find(([id])=>id===cls)?.[0] ?? 'leader';
}

export function marchBrief(selected:MarchRole) {
  return `<div class="march-scene" aria-hidden="true">
    <video muted playsinline loop preload="none" disablepictureinpicture></video>
    <div class="march-sparks">${Array.from({length:26},(_,i)=>
      `<i style="left:${(i*37)%100}%;--drift:${30+i*23%115}px;--size:${2+i%4}px;--period:${5+i%7}s;--delay:-${(i*1.73).toFixed(2)}s"></i>`
    ).join('')}</div>
  </div><div class="march-brief">
    <div class="march-kicker">${warIcon('iron')} Woodland Realms &nbsp; / &nbsp; Breakthrough</div>
    <h2 id="wc-title">Titan’s Reach</h2>
    <p>Lead your squad alongside the Iron Colossus. Capture seven sectors and hold the sanctuary before time runs out.</p>
    <div class="march-roles" role="group" aria-label="Choose your starting role">
      ${roles.map(([id,hint])=>`<button data-camp="march-role:${id}" aria-pressed="${selected===id}">
        <span class="march-art" aria-hidden="true"></span><span>${CLASSES[id].name}<small>${hint}</small></span>
      </button>`).join('')}
    </div>
    <button class="march-play" data-camp="march-play">${warIcon('play')} Play Titan’s Reach <span>15 min</span></button>
    <div class="march-links">
      <button data-camp="all-modes">Other modes</button>
      <button data-camp="close">Explore camp</button>
      <button data-camp="modal:settings">Settings</button>
    </div>
  </div>`;
}
