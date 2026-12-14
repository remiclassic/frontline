import type { PowerId } from '../sim/Powers';

export const powerColor:Record<PowerId,string>={
  bramble:'#cd9aff',echo:'#62cbff',spring:'#ffe166',mending:'#54ffd0',roots:'#ffad49',veil:'#97f684',
};

// In all six little scenes, the fox's paws rest on the same ground plane.
const fox=`<g stroke="#161526" stroke-width="1.1" stroke-linejoin="round">
  <path fill="#dd823b" d="M75 33Q61 34 61 23Q68 23 76 29Z"/>
  <path fill="#ffe6bc" d="M61 23Q66 23 68 25L65 27V30Q61 28 61 23Z"/>
  <path fill="#172032" d="M73 26L72 34H76L77 30L78 34H82L81 26Z"/>
  <path fill="#425a78" d="M73 20L69 26L72 27L74 25L73 29L81 29L80 25L83 27L85 26L81 20Z"/>
  <path fill="currentColor" d="M72 20L82 20L81 23L76 24L72 22Z"/>
  <path fill="#ed9144" d="M70 15L70 7L75 11H79L84 7L84 15L86 17L81 21L77 22L73 21L68 17Z"/>
  <path fill="#fff0d5" stroke="none" d="M70 17L75 17L77 19L79 17L84 17L77 21Z"/>
  <path d="M73 15L74 16M81 15L80 16M76 18H78L77 19Z"/>
</g>`;

const bothSides=(shape:string)=>shape+'<g transform="translate(154) scale(-1 1)">'+shape+'</g>';
const sparkle='<path fill="white" d="M0-3L.8-.7L3 0L.8.7L0 3L-.8.7L-3 0L-.8-.7Z"/>';
const motes=bothSides(`<g class="ap-stars"><g transform="translate(33 21)">${sparkle}</g>
  <circle cx="49" cy="10" r=".9"/><circle cx="20" cy="30" r="1"/><circle cx="58" cy="23" r=".8"/></g>`);
const wave='<ellipse class="ap-wave" cx="77" cy="34" rx="62" ry="8" fill="none" stroke="currentColor" stroke-width="1.3"/>';
const plus='<path d="M-1.4-4H1.4V-1.4H4V1.4H1.4V4H-1.4V1.4H-4V-1.4H-1.4Z"/>';
const leaf='<path d="M-5 3Q-5-4 5-3Q4 3-5 3L2-2Z"/>';

const scenes:Record<PowerId,string>={
  bramble:`<g class="ap-ward" stroke="currentColor">
      <path fill-opacity=".22" d="M77 2Q89 8 99 8Q97 31 77 41Q57 31 55 8Q65 8 77 2Z" stroke-width="1.6"/>
      ${bothSides('<path fill-opacity=".16" d="M55 8L64 13L77 2L61 27L64 13M61 27L77 41L66 25Z"/>')}
    </g>${fox}
    ${bothSides('<path class="ap-thorns" d="M72 38Q44 35 46 13L51 21L56 12L54 26L43 24L52 30L59 24L59 32Z"/>')}`,
  echo:`${wave}<g class="ap-offset">${wave}</g>
    ${bothSides('<g class="ap-blip"><path d="M27 26V16M24 20H30M24 26L27 21L30 26" stroke="currentColor" stroke-width="2"/><path d="M27 7L31 11L27 15L23 11Z" fill="#fff"/></g><path fill="none" stroke="currentColor" stroke-width="1.6" d="M58 28Q46 19 58 10M63 25Q55 19 63 13"/>')}
    ${fox}`,
  spring:`${wave}
    ${bothSides('<path class="ap-rush" d="M68 36L62 14L62 24L55 18L59 28L49 26ZM55 35L42 31L53 32Z"/>')}
    <g class="ap-jump">${fox}</g>`,
  mending:`<ellipse cx="77" cy="33" rx="46" ry="7" fill-opacity=".28" stroke="currentColor"/>${wave}${fox}
    ${bothSides(`<g transform="translate(52 20)"><g class="ap-rise">${plus}</g></g>
      <g class="ap-offset" transform="translate(39 26) scale(.7)"><g class="ap-rise">${plus}</g></g>`)}`,
  roots:`${fox}
    ${bothSides('<path class="ap-root" d="M81 34Q54 41 47 23L40 27L43 20L36 12L44 16L48 6L49 20Q54 31 63 28L55 22L58 12L61 21L70 26L72 32ZM50 36L39 31L35 35L24 33L33 31L32 22L40 28Z"/>')}
    <path d="M59 34Q81 31 89 20Q89 31 64 36Z"/>`,
  veil:`<g class="ap-fade">${fox}</g>
    <path class="ap-wisp" d="M19 32Q44 14 75 23T135 9Q120 36 72 27T19 32Z" fill-opacity=".63"/>
    ${bothSides(`<g transform="translate(47 15)"><g class="ap-leaf">${leaf}</g></g>
      <g class="ap-offset" transform="translate(57 31)"><g class="ap-leaf">${leaf}</g></g>`)}`,
};

export function powerPreview(id:PowerId){
  return `<svg class="ap-preview" data-preview="${id}" aria-hidden="true" viewBox="0 0 154 44" fill="currentColor">
    <ellipse cx="77" cy="35" rx="30" ry="4.3" fill-opacity=".2" stroke="currentColor" stroke-opacity=".65"/>
    ${motes}${scenes[id]}<ellipse class="ap-burst" cx="77" cy="21" rx="14" ry="12" fill="none" stroke="white"/>
  </svg>`;
}
