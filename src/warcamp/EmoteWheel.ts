import { keyName } from '../core/Bindings';
import { celebrationName } from '../core/Career';
import { signature } from '../core/Celebrations';
import { warIcon } from '../ui/WarTableIcons';
import { isSocialEmote, SOCIAL_EMOTES, type SocialEmote } from './Emotes';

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
  laugh:'M30 25 17 31 32 37 M35 25 48 29 37 18 M28 39 21 55 M35 39 41 55',
  celebrate:'M32 24 18 29 24 39 M32 25 43 23 43 7 M29 39 22 55 M35 39 40 55',
  taunt:'M18 39 20 26 35 24 47 32 55 19 M28 39 19 55 M35 39 46 55',
  shrug:'M9 22 16 29 27 24 39 24 47 29 56 22 M29 39 25 55 M35 39 39 55',
  stretch:'M16 6 21 18 28 24 37 24 43 18 48 6 M28 39 19 55 M36 39 45 55',
  facepalm:'M23 24 16 38 M36 25 47 27 34 14 M28 39 25 55 M35 39 39 55',
  approval:'M15 40 20 26 35 24 45 29 53 23 M28 39 22 55 M34 39 39 55 M53 23 52 16',
  signal:'M16 40 23 24 39 24 48 30 52 12 M28 39 21 55 M36 39 40 55',
};
const accents: Partial<Record<SocialEmote,string>> = {
  wave:'M44 5Q57 7 58 19M35 4Q52 0 61 10',
  cheer:'M18 5V11M14 8H22M46 5V11M42 8H50',
  clap:'M38 9 36 3 M46 11 51 5 M51 18 58 16',
  dance:'M7 11 15 5M11 15 19 9M49 36 56 29M51 41 59 34',
  laugh:'M47 9 50 4 M51 14 57 11 M53 20 59 20',
  celebrate:'M37 7 33 3 M50 8 54 4 M51 14 57 14',
  taunt:'M48 14 Q50 8 58 10 M48 14 53 14 M48 14 48 9',
  shrug:'M5 18 12 18 M52 18 59 18',
  stretch:'M7 20 6 12 M6 12 3 16 M6 12 10 16 M57 20 58 12 M58 12 54 16 M58 12 61 16',
  facepalm:'M14 14 Q9 10 15 5 M20 15 Q15 11 21 6',
  approval:'M45 16 42 12 M51 9 50 5 M56 13 59 9',
  signal:'M42 4 Q54 3 59 9 M42 4 47 8 M42 4 47 1',
};
export function emoteIcon(id:SocialEmote,fill='url(#wc-gold)') {
  const x=id==='wave'?28:id==='point'?26:id==='clap'?22:32;
  const figure=id==='bow'
    ? '<circle cx="45" cy="21" r="7"/><path d="M16 36Q18 19 35 21L37 29 30 41H16Z"/>'
    : `<g transform="translate(${x} ${id==='sit'?7:0})"><circle cy="13" r="7"/><path d="M-10 25Q0 18 10 25L7 41H-7Z"/></g>`;
  return `<svg viewBox="0 0 64 64" aria-hidden="true" fill="${fill}">${figure}
    <g fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">
      <path stroke-width="6.4" d="${poses[id]}"/>
      ${accents[id]?`<path stroke-width="2.8" d="${accents[id]}"/>`:''}
    </g></svg>`;
}

export function emoteButton(showKey=false) {
  return `<button class="wc-emotes" data-camp="emotes" aria-haspopup="dialog">${emoteIcon('wave')}Emotes${showKey?'<kbd id="wc-emote-key">G</kbd>':''}</button>`;
}

const perPage=8;
export function currentEmotes() {
  // The shared hub follows the eight visible wedges in shortcut order.
  return document.querySelectorAll<HTMLButtonElement>('.wc-actions:not([hidden]) .wc-pose, .wc-wheel-signature');
}
export function flipEmotes() {
  const pages=document.querySelectorAll<HTMLElement>('.wc-actions');
  for(const page of pages)page.hidden=!page.hidden;
  const label=document.querySelector<HTMLButtonElement>('.wc-wheel-next');
  if(label)label.textContent=pages[0].hidden?'← First':'More →';
  currentEmotes()[0]?.focus({preventScroll:true});
}

export function emoteWheel(active:string, equipped:string, binds:Record<string,string>, input:'keyboard'|'pad'|'touch', back:boolean) {
  const shortcut=(n:number)=>{
    const code='Digit'+n;
    return input==='keyboard'?'<kbd>'+keyName(binds[code]??code).replaceAll('<','&lt;')+'</kbd>':'';
  };
  const actions = SOCIAL_EMOTES.map(({id,label},i)=>{
    const index=i%perPage;
    return `<button class="wc-pose" data-camp="emote:${id}" style="--i:${index}" aria-pressed="${active===id}">
      <span>${emoteIcon(id)}<span>${shortcut(index+1)}${label}</span></span></button>`;
  });
  const playing=isSocialEmote(active)||!!signature(active);
  return `<div class="wc-wheel">
    <div class="wc-actions">${actions.slice(0,perPage).join('')}</div>
    <div class="wc-actions" hidden>${actions.slice(perPage).join('')}</div>
    <div class="wc-wheel-hub"><h2 id="wc-title">Emotes</h2>
      <button class="wc-wheel-signature" data-camp="celebrate" aria-pressed="${active===equipped}">
        <span>${warIcon('trophy','wc-bright')}Signature${input==='pad'?'<kbd>X</kbd>':shortcut(9)}</span>
        <b>${celebrationName(equipped)}</b>
      </button>
      <div class="wc-wheel-nav">
        <button class="wc-wheel-next" data-camp="emote-page" aria-keyshortcuts="PageDown PageUp">More →</button>
        <button data-camp="${playing?'emote:idle':'back'}">${playing?'Stop':back?'Back':'Close'}</button>
      </div>
    </div>
  </div>`;
}
