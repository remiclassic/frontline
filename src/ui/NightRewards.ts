import { type HollowNight, type UndeadSkin, nightTrials } from '../core/HollowNight';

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

const horn=`<path fill="#ff7b2d" d="M2 41 18 37 7 19 31 31 15 4 44 36 26 70 7 65 17 47Z"/>
  <path fill="#271725" stroke="#ffc35c" stroke-width="1.5" d="M44 30 22 19 12 4q-3 22 10 31L10 53l9-3-4 14 19-4 10 18Z"/>
  <path fill="#9d2433" d="m44 37-17 1-11 10 13-4-8 14 19-8Z"/>
  <path fill="#cc7737" d="M44 23 27 9l1 18L15 17l7 15 14 7 8-5Z"/>
  <path fill="#ffdf81" d="M14 12q6 14 22 17L27 9l1 15Z"/>
  <path fill="#f8d5a0" d="m44 37-19-5-2 15 5 9 6 2 2 9 3 2 1-9 1 10 3 2Z"/>
  <path fill="#8d5545" d="m24 45 15 5-9 5-6-4Z"/>
  <path fill="#1d101d" d="m23 35 20 8q-13 14-20-8Zm21 14-5 7 5-1Z"/>
  <path fill="#ff4508" d="m26 39 14 5q-10 7-14-5Z"/><path fill="#fff796" d="m29 41 10 3-6 2Z"/>`;
export const graveMark=`<svg class="hnMask" viewBox="0 0 88 82" aria-hidden="true">
  <circle cx="44" cy="41" r="35" stroke="#ff993e" stroke-width="3" fill="#6c1823"/>
  <circle cx="44" cy="41" r="39" stroke="#ffcd7a" stroke-dasharray="17 4 1 3" fill="none"/>
  ${horn}<g transform="translate(88 0) scale(-1 1)">${horn}</g>
  <path fill="#ffcc68" d="m44 0-11 23 11 16 11-16Z"/><path fill="#520e26" d="m44 6-7 17 7 11 7-11Z"/>
  <path fill="#ff5417" d="M43 11q-1 7-4 11l5 9 5-9Z"/><path fill="#fff3a4" d="m44 17-3 6 3 5 3-5Z"/>
</svg>`;

type Place='brief'|'results'|'custom';
function skinCard(h:HollowNight,place:Place,skin:UndeadSkin,earned=false,both=false) {
  const royal=skin==='graveking', owned=h.owns(skin), wearing=h.skin===skin;
  const name=royal?'Grave Sovereign':'Dawnwoken';
  const state=wearing?'Equipped':earned?'Newly unlocked':owned?'Unlocked':'Locked';
  const text=!owned?(royal?'Defeat him and escape on Nightmare.':'Escape on any difficulty.'):
    royal&&place==='results'?(both?'Dawnwoken and Crown powers unlocked.':'Cinderfall and Hollow Crown unlocked.') :
    royal?'Cinderfall & Hollow Crown':'Undead armour for all classes';
  return `<div class="hnReward ${royal?'hnRoyal':''} ${earned?'earned':''}" data-skin="${skin}">
    ${royal?graveMark:dawnMark}<div><span>${state} · ${royal?'Legendary':'Undead skin'}</span><strong>${name}</strong>
      <small>${text}</small></div>
    ${owned?`<button data-act="${royal?'night-legend':'night-skin'}" data-v="${place}" aria-label="${wearing?'Remove':'Equip'} ${name}" aria-pressed="${wearing}">${wearing?'Remove':'Equip'}</button>`:
      place==='custom' && royal?'<button data-act="night-open">Zombie Survival</button>':''}
  </div>`;
}

export function nightReward(h:HollowNight,place:Place,earned=false,nightmare=false,legendaryEarned=false){
  const reward=place==='results'?
    (nightmare?skinCard(h,place,'graveking',legendaryEarned,earned):skinCard(h,place,'dawnwoken',earned)):
    `<div class="hnRewards">${skinCard(h,place,'dawnwoken')}${skinCard(h,place,'graveking')}</div>`;
  return reward+(h.saved?'':'<small role="alert" class="hnStorage">Storage unavailable · Progress lasts for this visit.</small>');
}

export function trialPath(powers:number){
  return `<ol class="hnTrials">${nightTrials.map((t,i)=>`<li class="${i<powers?'learned':''}">
    <div>${trialMark(t.kind)} Wave ${t.wave}${i<powers?' · Learned':''}</div>
    <b>${t.goal}</b><span><strong>${t.power}</strong> · ${t.effect}</span>
  </li>`).join('')}</ol>`;
}
