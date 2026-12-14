import { type HollowNight, nightTrials } from '../core/HollowNight';

const signs={
  lantern:'M9 9 7 7a5 5 0 0 1 10 0l-2 2M3 10l9-5 9 5-3 11H6ZM4 10h16M7 22h10M12 12c-1 3-4 4-2 6s5 0 4-2Z',
  thief:'M3 6l5 5 4-8 4 8 5-5-2 11H5ZM6 20h12M12 11l-1 2 1 2 1-2Z',
  bell:'M5 13a7 7 0 0 1 14 0l2 5H3ZM6 14h12M10 6V4a2 2 0 0 1 4 0v2M10 20q2 4 4 0',
};
export function trialMark(kind:keyof typeof signs){
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${signs[kind]}"/></svg>`;
}

// The half-mask repeats the skin's bone diadem and split crown.
const cheek=`<path fill="#0b242c" stroke="#77d6bd" stroke-width="1.4" d="M44 20 34 19 13 6l4 30-7 12 8-1-4 11 17 4 13 17Z"/>
  <path fill="#457673" d="M17 14 30 25l-9 9Z M18 46l14-9 8 17-9 6-11-5 4-4Z"/>
  <path fill="#e8dec3" d="M44 24 33 26 21 37l3 11 9 5 2 9 9 7Z"/>
  <path fill="#a29d8c" d="M24 48l9 2 8-2-3 6 2 6-6-2-1-5Z"/>
  <path fill="#041622" d="M23 36q11-1 18 9-14 9-18-9Z"/>
  <path fill="#65ffdf" d="M26 39q7 0 12 5-8 4-12-5Z"/>
  <path fill="#fffde6" d="m31 40 4 2-2 4Z"/>
  <path fill="#d5a862" d="M44 22 24 12l5 17 15 7Z"/>
  <path fill="#fff1c3" d="M23 10 36 24 30 23Z"/>`;
export const dawnMark=`<svg class="hnMask" viewBox="0 0 88 82" aria-hidden="true">
  <circle cx="44" cy="41" r="36" stroke="#deb979" fill="#183d40"/>
  ${cheek}<g transform="translate(88 0) scale(-1 1)">${cheek}</g>
  <path fill="#fff0ca" d="m44 1-9 20 9 13 9-13Z"/><path fill="#1b6e6b" d="m44 9-5 12 5 8 5-8Z"/>
  <path fill="#8affdf" d="m44 12-3 9 3 5 3-5Z"/><path fill="#102533" d="M38 54h12l-6 7Z M43 29l4 6-4 3 2 6-5-7 5-2Z"/>
</svg>`;

export function nightReward(h:HollowNight,place:'brief'|'results'|'custom',earned=false){
  const state=earned?'Newly unlocked':h.equipped?'Equipped':h.unlocked?'Unlocked':'Escape reward';
  const text=h.equipped?'Worn over your gear on all classes.':h.unlocked?'Wear over your gear on all classes.':
    'Survive five waves and escape through the Dawn Gate on any difficulty.';
  return `<div class="hnReward ${earned?'earned':''}">
    ${dawnMark}<div><span>${state} · Undead skin</span><strong>Dawnwoken</strong>
      <small>${text}</small>${h.saved?'':'<small role="alert">Storage unavailable · Progress lasts for this visit.</small>'}</div>
    ${h.unlocked?`<button data-act="night-skin" data-v="${place}" aria-pressed="${h.equipped}">${h.equipped?'Remove':'Equip skin'}</button>`:
      place==='custom'?'<button data-act="night-open">Zombie Survival</button>':''}
  </div>`;
}

export function trialPath(powers:number){
  return `<ol class="hnTrials">${nightTrials.map((t,i)=>`<li class="${i<powers?'learned':''}">
    <div>${trialMark(t.kind)} Wave ${t.wave}${i<powers?' · Learned':''}</div>
    <b>${t.goal}</b><span><strong>${t.power}</strong> · ${t.effect}</span>
  </li>`).join('')}</ol>`;
}
