import { keyName } from '../core/Bindings';
import { SOCIAL_EMOTES, type SocialEmote } from './Emotes';

// Gold silhouettes with the same poses as the characters in the plaza.
const poses: Record<SocialEmote,string> = {
  wave: 'M16 38 20 25 30 24 41 28 48 14 M25 39 21 55 M32 39 37 55',
  cheer: 'M9 10 18 24 32 26 46 24 55 10 M28 39 19 55 M36 39 45 55',
  clap: 'M16 26 32 36 44 19 M30 25 35 29 40 17 M18 39 14 55 M26 39 32 55',
  dance: 'M6 19 17 26 32 25 44 22 49 7 M28 39 17 50 9 43 M36 39 44 55',
  bow: 'M16 32 22 28 36 28 35 39 26 36 M23 38 19 55 M28 38 33 55',
  salute: 'M17 40 20 26 32 24 43 26 53 17 40 11 M28 39 24 55 M36 39 40 55',
  point: 'M12 38 16 26 26 24 39 25 54 22 M22 39 16 55 M30 39 37 55',
  sit: 'M15 45 23 31 38 33 47 45 M24 46 42 38 52 52 35 52 18 46 12 52 26 52',
};
const accents: Partial<Record<SocialEmote,string>> = {
  wave:'M44 5Q57 7 58 19M35 4Q52 0 61 10',
  cheer:'M18 5V11M14 8H22M46 5V11M42 8H50',
  clap:'M38 9 36 3 M46 11 51 5 M51 18 58 16',
  dance:'M7 11 15 5M11 15 19 9M49 36 56 29M51 41 59 34',
};
export function emoteIcon(id:SocialEmote) {
  const x=id==='wave'?28:id==='point'?26:id==='clap'?22:32;
  const figure=id==='bow'
    ? '<circle cx="45" cy="21" r="7"/><path d="M16 36Q18 19 35 21L37 29 30 41H16Z"/>'
    : `<g transform="translate(${x} ${id==='sit'?7:0})"><circle cy="13" r="7"/><path d="M-10 25Q0 18 10 25L7 41H-7Z"/></g>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true" fill="url(#wc-gold)">${figure}
    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <path stroke-width="6.4" d="${poses[id]}"/>
      ${accents[id]?`<path stroke-width="2.8" d="${accents[id]}"/>`:''}
    </g></svg>`;
}

export function emoteButton(showKey=false) {
  return `<button class="wc-emotes" data-camp="emotes" aria-haspopup="dialog">${emoteIcon('wave')}Emotes${showKey?'<kbd id="wc-emote-key">G</kbd>':''}</button>`;
}

export function emoteWheel(active:string, binds:Record<string,string>, keyboard:boolean, back:boolean) {
  const actions = SOCIAL_EMOTES.map(({id,label},i)=>{
    const code = 'Digit'+(i+1);
    const key = keyboard ? '<kbd>'+keyName(binds[code]??code).replaceAll('<','&lt;')+'</kbd>' : '';
    return `<button class="wc-pose" data-camp="emote:${id}" style="--i:${i}" aria-pressed="${active===id}">
      <span>${emoteIcon(id)}<span>${key}${label}</span></span></button>`;
  });
  const playing=SOCIAL_EMOTES.some(e=>e.id===active);
  return `<div class="wc-wheel">
    ${actions.join('')}
    <div class="wc-wheel-hub"><h2 id="wc-title">Emotes</h2>
      <button data-camp="${playing?'emote:idle':'back'}">${playing?'Stop':back?'Back':'Close'}</button>
    </div>
  </div>`;
}
