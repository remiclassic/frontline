import type { Drill } from '../core/Training';

export type TrainingGroup = Drill['group'];
type Emblem = TrainingGroup | 'Crown';
type Metal = 'bronze' | 'silver' | 'gold';

// Map markers and medal reliefs use the same silhouette. All cutouts are transparent.
const glyphs: Record<Emblem, string> = {
  Basics: 'M12 1a11 11 0 1 0 0 22 11 11 0 1 0 0-22 M12 4a8 8 0 1 1 0 16 8 8 0 1 1 0-16 M12 6a6 6 0 1 0 0 12 6 6 0 1 0 0-12 M12 8.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 1 1 0-7 M12 10.5a1.5 1.5 0 1 0 0 3 1.5 1.5 0 1 0 0-3',
  Squad: 'M2 3a2.2 2.2 0 1 1 3.5 1.8V23H2.9V4.8A2.2 2.2 0 0 1 2 3 M7 4C13 1 16 8 23 4L19.5 10 23 15C16 19 13 12 7 15Z M10 8.6 12.5 12 15 9.4 12.5 6Z',
  Roles: 'M3.5 9V7Q4 2.5 12 1Q20 2.5 20.5 7V9L12 6Z M2 10.7 12 8 22 10.7 20.5 18 13 23V14L19 12.8V11.2L12 12.3 5 11.2V12.8L11 14V23L3.5 18Z',
  Medical: 'M9 2H15V8H21V14H15V20H9V14H3V8H9Z M8 19Q2 19 1 14Q6 15 8 19 M11 22Q4 24 2 19Q7 19 11 22 M16 19Q22 19 23 14Q18 15 16 19 M13 22Q20 24 22 19Q17 19 13 22',
  Logistics: 'M2 6 12 1 15 2.5 5 7.5Z M7 8.5 17 3.5 22 6 12 11Z M1.5 7.8 4.5 9.3V13L7 14.3V10.6L11 12.6V23L1.5 18Z M13 12.6 22.5 7.8V18L13 23Z M16 17V19L21 16.5V14.5Z',
  Vehicles: 'M12 1a11 11 0 1 0 0 22 11 11 0 1 0 0-22 M12 4a8 8 0 0 1 6.8 3.8Q12 6.5 5.2 7.8A8 8 0 0 1 12 4 M4.1 10.8Q9 11.5 10 19.7Q3.4 17.7 4.1 10.8 M19.9 10.8Q15 11.5 14 19.7Q20.6 17.7 19.9 10.8 M12 10a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 1 0 0-3.4',
  Tools: 'M0 7 6 1 8 3 7 4 8 5 12 1Q19 0 23 8Q19 5 15 6L11 10 22 19Q24 21 22 23Q20 24 19 23L8 13 4 9 3 10Z',
  Crown: 'M1 6 7.5 11 12 3 16.5 11 23 6 20 18H4Z M10 13 12 16 14 13 12 10Z M4 19.5H20V22H4Z M12 0a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6 M1.3 3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6 M22.7 3a1.3 1.3 0 1 0 0 2.6 1.3 1.3 0 1 0 0-2.6',
};

export function trainingGlyph(group: Emblem) {
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="training-glyph" width="1em" height="1em" viewBox="0 0 24 24"><path fill="currentColor" fill-rule="evenodd" d="${glyphs[group]}"/></svg>`;
}

// Deep folds, midtone and sheen of the silk. The medallion's enamel echoes the ribbon.
const silk = {
  Basics:    ['#400e1c', '#bb2038', '#ff6961'],
  Squad:     ['#0d214a', '#245abb', '#62beff'],
  Roles:     ['#2b124c', '#7532a0', '#d496ff'],
  Medical:   ['#053833', '#008779', '#69f6c6'],
  Logistics: ['#522009', '#c6530d', '#ffb74d'],
  Vehicles:  ['#112f1e', '#308449', '#abde70'],
  Tools:     ['#0a2843', '#0976ac', '#64ecff'],
  Crown:     ['#270519', '#8f1032', '#f84f68'],
};
const metals = {
  bronze: ['#482014', '#9a4420', '#df824e', '#ffbb83', '#fff2c6'],
  silver: ['#202b46', '#5c7290', '#95aec8', '#d6edff', '#ffffff'],
  gold:   ['#50270a', '#ad5e0c', '#f4a824', '#ffdc6b', '#fffdd4'],
};

/** Each instance needs its own id for inline paint servers. Also usable as an image on the export canvas. */
export function trainingMedal(group: Emblem, tier: Metal, uid: string) {
  const [dark, mid, light] = silk[group];
  const [edge, shade, metal, bright, glint] = metals[tier];
  const id = 'tm-' + uid.replace(/[^\w-]/g, '_') + '-';
  const paint = (key: string) => `url(#${id}${key})`;
  const gradient = (key: string, colors: string[], direction: string) =>
    `<linearGradient id="${id}${key}" ${direction}>${colors.map((color, i) =>
      `<stop offset="${(i / (colors.length - 1)).toFixed(2)}" stop-color="${color}"/>`).join('')}</linearGradient>`;
  const vertical = 'x2="0" y2="1"';
  const crown = group === 'Crown';
  const stars = { bronze: [0], silver: [-12, 12], gold: [-23, 0, 23] }[tier];
  const relief = paint('relief');
  const rim = paint('rim');
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" class="training-medal" width="128" height="168" viewBox="0 0 128 168">
    <defs>
      ${gradient('silk', [dark, mid, light, mid, mid, dark, mid, light, mid, dark], '')}
      ${gradient('rim', [bright, glint, metal, shade, bright, glint, metal, shade, bright], 'x2="0.65" y2="1"')}
      ${gradient('relief', [glint, bright, glint, metal, bright, shade], vertical)}
      ${gradient('band', [glint, bright, shade, edge], vertical)}
      <radialGradient id="${id}enamel" cx=".44" cy=".28" r=".72">
        <stop stop-color="${mid}"/><stop offset=".8" stop-color="${dark}"/><stop offset="1" stop-color="#100e19"/>
      </radialGradient>
      <path id="${id}glyph" fill-rule="evenodd" d="${glyphs[group]}"/>
      <path id="${id}star" d="M0-7 2-2 7-2 3 1 4 6 0 3.5-4 6-3 1-7-2-2-2Z"/>
      <g id="${id}branch" fill="${relief}">
        <path d="M49 145Q20 133 25 98Q22 132 49 143Z"/>
        <path d="M25 102Q24 92 33 87Q33 97 25 102 M25 113Q17 109 20 99Q26 105 25 113 M28 123Q18 120 19 111Q26 114 28 123 M33 132Q23 132 22 123Q30 125 33 132 M43 140Q31 142 29 133Q37 133 43 140"/>
        <path d="M25 113Q24 104 33 100Q33 109 25 113 M28 123Q25 115 33 109Q35 118 28 123 M33 132Q28 124 35 117Q39 126 33 132 M43 140Q35 135 38 126Q46 132 43 140"/>
      </g>
    </defs>
    <path fill="${paint('silk')}" stroke="${dark}" stroke-width="2" d="M25 5H103V44L64 68 25 44Z"/>
    <path fill="${relief}" d="M30 6H33V49H30Z M36 6H42V53H36Z M98 6H95V49H98Z M92 6H86V53H92Z ${crown ? 'M57 6H71V52H57Z' : ''}"/>
    <path fill="${dark}" opacity=".55" d="M25 18 64 46 103 18V44L64 68 25 44Z"/>
    <path fill="none" stroke="${glint}" opacity=".35" stroke-width="2" d="M26 17 64 44 102 17"/>
    <rect x="22" y="2" width="84" height="8" rx="3" fill="${paint('band')}" stroke="${edge}"/>
    <path fill="${rim}" stroke="${edge}" d="M24 1H31V11H24Z M97 1H104V11H97Z M55 36H73L79 48H49Z"/>
    <circle cx="64" cy="107" r="60" fill="${edge}" stroke="#120b0b" stroke-width="1.5"/>
    <circle cx="64" cy="104" r="59" fill="${rim}" stroke="${glint}"/>
    <circle cx="64" cy="104" r="54" fill="${paint('enamel')}" stroke="${edge}" stroke-width="3"/>
    <circle cx="64" cy="104" r="54" fill="none" stroke="${relief}" stroke-width="2.5" stroke-dasharray="1 4.66"/>
    <circle cx="64" cy="104" r="50" fill="none" stroke="${rim}" stroke-width="2.5"/>
    <circle cx="64" cy="104" r="44" fill="none" stroke="${bright}" opacity=".17" stroke-width="6" stroke-dasharray="1.2 3.41"/>
    <path fill="none" stroke="${bright}" stroke-linecap="round" d="M33 83Q40 72 51 70 M95 83Q88 72 77 70"/>
    <use href="#${id}branch"/><use href="#${id}branch" transform="translate(128 0) scale(-1 1)"/>
    <g transform="translate(36.4 74) scale(2.3)">
      <use href="#${id}glyph" y="1" fill="${edge}" stroke="${edge}" stroke-width=".5"/>
      <use href="#${id}glyph" fill="${relief}" stroke="${glint}" stroke-width=".22"/>
    </g>
    ${stars.map(angle => `<use href="#${id}star" transform="rotate(${angle} 64 104) translate(64 141)" fill="${relief}" stroke="${glint}" stroke-width=".7"/>`).join('')}
    <path d="M64 55 75 65 64 76 53 65Z" fill="${rim}" stroke="${edge}"/>
    <path d="M64 59 70 65 64 71 58 65Z" fill="${mid}"/>
    <path d="M64 59 70 65H58Z" fill="${light}"/>
    <path d="M64 59 62 65H58Z" fill="#fff"/>
    ${crown ? `<path fill="${rim}" stroke="${edge}" d="M64 44 38 52 26 43 19 24 47 35 48 30 57 38 64 19 71 38 80 30 81 35 109 24 102 43 90 52Z"/>
      <path fill="${edge}" d="M26 32 52 44 31 39Z M102 32 76 44 97 39Z"/>
      <path fill="${mid}" stroke="${glint}" d="M64 27 69 37 64 46 59 37Z"/>` : ''}
  </svg>`;
}
