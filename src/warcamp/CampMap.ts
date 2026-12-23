import { CAMP_MAP } from './Settlement';
import { BUILDING_OFFSET, PLACES, site, type Place } from './Places';
import './campMap.css';

// Ground coordinates double as SVG units. Keep the courtyard at a constant
// scale so the numbered stations are still usable from the far side of the river.
const halfWidth = 55, halfHeight = 37;
export function mapPosition(x:number,z:number) {
  return `left:${50+x*50/halfWidth}%;top:${50+z*50/halfHeight}%`;
}

const roads=CAMP_MAP.roads.map(road=>'M'+road.map(p=>p.join(' ')).join('L')).join('');
const stamp=(id:string,x:number,z:number,scale=1,rotation=0)=>
  `<use href="#wc-${id}" transform="translate(${x} ${z}) rotate(${rotation}) scale(${scale})"/>`;

function building(id:string,scale:number,offset=BUILDING_OFFSET.lodge) {
  const {x,z,yaw}=site(id);
  return stamp('house',x-offset*Math.sin(yaw),z-offset*Math.cos(yaw),scale,-yaw*180/Math.PI);
}

const landscape=`<defs>
  <radialGradient id="wc-meadow">
    <stop stop-color="#aeab68"/><stop offset=".67" stop-color="#748352"/>
    <stop offset="1" stop-color="#304d41"/>
  </radialGradient>
  <radialGradient id="wc-light">
    <stop offset=".62" stop-color="#fbc878" stop-opacity="0"/>
    <stop offset="1" stop-color="#101f2c" stop-opacity=".48"/>
  </radialGradient>
  <g id="wc-fir">
    <ellipse cx=".55" cy="0" rx="1.64" ry=".61" fill="#122b2c" opacity=".7"/>
    <path d="M0-5.2L-1.1-2.9H-.6L-1.5-1.5H-.9L-1.9 0Q0 .8 1.9 0L.9-1.5H1.5L.6-2.9H1.1Z" fill="#254837" stroke="#1a3531" stroke-width=".2"/>
    <path d="M0-5.2L-1.1-2.9H-.6L-1.5-1.5H-.9L-1.9 0L-.2-.45L.18-2.1L-.22-2Z" fill="#658656"/>
    <path d="M0-5.2L-1.1-2.9L.06-3.55Z" fill="#bdc081"/>
  </g>
  <pattern id="wc-wood" width="13" height="10" patternUnits="userSpaceOnUse">
    <rect width="13" height="10" fill="#365a40"/>
    ${stamp('fir',2,5,.86)}${stamp('fir',6.5,4,.73)}${stamp('fir',11,5.4)}
    ${stamp('fir',4,9.5)}${stamp('fir',9,9,.88)}${stamp('fir',.4,10,.76)}
  </pattern>
  <pattern id="wc-grass" width="8" height="6" patternUnits="userSpaceOnUse">
    <path d="M1 1l.5 .8L2 .5M5 5l-.3-.7M5.3 5l.4-1" stroke="#39492a" stroke-width=".19" fill="none"/>
    <path d="M3 2h1m1.7 1h.6M0 4h1" stroke="#fbd390" stroke-width=".22"/>
  </pattern>
  <g id="wc-house" stroke-width=".28" stroke-linejoin="round">
    <path d="M-4-1H4L6 1V4H-2L-4 2Z" fill="#352726" opacity=".65"/>
    <rect x="-4" y="-3" width="8" height="5.8" fill="#e5bf85" stroke="#48312b"/>
    <path d="M-4.3-3.3H4.3V2H-4.3Z" fill="#a34934" stroke="#45272a"/>
    <path d="M-4.3-3.3H4.3L2.8-.7H-2.8Z" fill="#dc784b"/>
    <path d="M-4.3 2L-2.8-.7H2.8L4.3 2" stroke="#7e3427" fill="none"/>
    <path d="M-3-.7H3" stroke="#ffca78"/>
  </g>
  <g id="wc-turret">
    <circle r="2.7" cy=".55" fill="#44332e"/>
    <circle r="2.5" fill="#b34735" stroke="#f1c178" stroke-width=".4"/>
    <path d="M0-2.4L-2.4 0L0 .3ZM0 .3L2.4 0L0 2.4Z" fill="#ec8e52"/>
    <circle r=".52" fill="#ffe0a2"/>
  </g>
  <path id="wc-roads" d="${roads}"/>
  <path id="wc-wall" d="M-30-33V-3M-30 4V32H-9L-7 35M7 35L9 32H30V4M30-3V-33"/>
</defs>
<rect x="-55" y="-37" width="110" height="74" fill="url(#wc-wood)"/>
<path d="M-51-34L-38-35L-32-29L-26-37H27L33-28L44-30L55-23V12L47 17L42 21L31 20L30 33L15 34L10 37H-12L-16 33L-28 34L-36 27L-39 14L-49 10L-55 7V-4L-50-10Z" fill="url(#wc-meadow)"/>
<path d="M-50-33H-34V-9H-50Z M32-19H55V7H32Z" fill="#79835b" stroke="#493f33" stroke-width=".5" stroke-dasharray="1 .6"/>
<path d="M-48-31V-10M-44-31V-10M-40-31V-10M-36-31V-10" stroke="#b1a472" stroke-width="2.4"/>
<path d="M-29-29H29V31H-29Z" fill="url(#wc-grass)" opacity=".55"/>
<g fill="none" stroke-linejoin="round" stroke-linecap="round">
  <use href="#wc-roads" stroke="#3d4031" stroke-width="3.1" opacity=".65"/>
  <use href="#wc-roads" stroke="#ca9e67" stroke-width="2.6"/>
  <use href="#wc-roads" stroke="#e8c589" stroke-width="1.6"/>
  <path d="M0 37V-22" stroke="#efd198" stroke-width="4.6"/>
  <path d="M0-21V-10" stroke="#dbc18e" stroke-width="7.8" stroke-linecap="butt"/>
  <path d="M0-21V-10" stroke="#987251" stroke-width="7.8" stroke-dasharray=".35 .48" stroke-linecap="butt"/>
  <circle cx="-8" cy="0" r="4.6" stroke="#e5bf80" stroke-width="2"/>
  <use href="#wc-wall" stroke="#443b2d" stroke-width="2.4"/>
  <use href="#wc-wall" stroke="#d1b37e" stroke-width="1.6"/>
  <use href="#wc-wall" stroke="#836448" stroke-width="1" stroke-dasharray=".8 .7"/>
</g>
${[-1,1].map(side=>`<g transform="scale(${side} 1)">
  ${stamp('house',8,-31,1.36)}
  ${stamp('turret',18,-33,1.28)}${stamp('turret',7,34,1.17)}
  ${stamp('fir',26,25,1.53)}${stamp('fir',22,27,1.15)}${stamp('fir',25,29,1.2)}
  ${stamp('fir',10,15)}${stamp('fir',8,16,.74)}
  ${stamp('fir',26,-23,1.3)}${stamp('fir',23,-25)}
  ${stamp('fir',11.7,-10.4,.88)}
</g>`).join('')}
${building('armory',1.15)}${building('hall',1.15)}${building('lodge',.87)}
${building('barracks',1.15)}${building('tavern',1.15)}
${building('gym',1,3.4)}
${building('tailor',.85,BUILDING_OFFSET.stalls)}${building('market',.85,BUILDING_OFFSET.stalls)}
${building('infirmary',.93,BUILDING_OFFSET.tent)}${building('workshop',.93)}
${stamp('house',0,-29,1.94)}${stamp('turret',-7,-26)}${stamp('turret',7,-26)}
${stamp('turret',0,-33,1.4)}
${stamp('house',38,13,1.63)}${building('board',.47,BUILDING_OFFSET.board)}
<g stroke="#493329" stroke-width=".38">
  <rect x="32.4" y="-31.1" width="14" height="11.7" rx=".66" fill="#796451"/>
  <path d="M41-30V-20M45-30V-20" stroke="#e9b755" stroke-width=".7"/>
  <path d="M43-29V-20" stroke="#edc785" stroke-dasharray="1 .73"/>
  <path d="M33-29H39.5V-21H33Z" fill="#844030"/>
  <path d="M33-29L36-27V-22L33-21Z" fill="#d87340" stroke-width=".18"/>
  <path d="M33-26H39.5M33-24H39.5" stroke="#ffd483" stroke-width=".45"/>
</g>
<rect x="-55" y="-37" width="110" height="74" fill="url(#wc-light)"/>
<g transform="translate(-46 25)">
  <circle r="5.2" fill="#142430" stroke="#edc381" stroke-width=".36"/>
  <path d="M0-7L1.3-1.3L7 0L1.3 1.3L0 7L-1.3 1.3L-7 0L-1.3-1.3Z" fill="#f8dd98"/>
  <path d="M0-7V0L1.3-1.3ZM-7 0H0L-1.3-1.3ZM0 7V0L-1.3 1.3ZM7 0H0L1.3 1.3Z" fill="#b97939"/>
  <text text-anchor="middle" y="-7.7" fill="#fff0b1" font-family="Georgia,serif" font-weight="bold" font-size="3.5">N</text>
</g>`;

export function survey(x:number,z:number,yaw:number,station:Place) {
  const extent = Math.max(1,Math.abs(x)/(halfWidth-4),Math.abs(z)/(halfHeight-4));
  const px=x/extent, pz=z/extent;
  const angle=extent>1?Math.atan2(x,-z):-yaw;
  const line=`M${px} ${pz} L${station.x} ${station.z}`;
  const terrain=`<svg aria-hidden="true" viewBox="-55 -37 110 74" width="100%">
    ${landscape}
    <g stroke-linecap="round">
      <path d="${line}" stroke="#392813" stroke-width="1" opacity=".62"/>
      <path d="${line}" stroke="#ffec96" stroke-dasharray=".68 1.24" stroke-width=".55"/>
    </g>
  </svg>`;
  // Show the heading at the rim of a station when standing on its number.
  const atStation=PLACES.some(p=>Math.hypot(x-p.x,z-p.z)<3.8);
  const player=`<i aria-hidden="true" class="${atStation?'at-station':''}" style="${mapPosition(px,pz)};rotate:${angle}rad"></i>`;
  return {terrain,player,offMap:extent>1};
}
