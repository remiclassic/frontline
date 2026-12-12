import { neighbours } from '../core/Realm';

// Map positions use the same region order as saved kingdoms. Roads are always
// derived from the campaign graph, even when a frontier changes hands.
export const pins = [[115,81],[308,64],[489,96],[94,188],[287,172],[488,198],[127,283],[319,295],[507,290]];
const relief = [
  'M0 0H206L187 38 213 73 179 140 102 119 0 155Z',
  'M206 0H398L416 66 386 120 303 114 250 135 179 140 213 73 187 38Z',
  'M398 0H600V134L498 152 449 128 386 120 416 66Z',
  'M0 155L102 119 179 140 208 178 193 218 119 242 78 233 0 256Z',
  'M179 140L250 135 303 114 386 120 379 195 406 237 308 227 234 258 193 218 208 178Z',
  'M386 120L449 128 498 152 600 134V233L547 257 482 234 406 237 379 195Z',
  'M0 256L78 233 119 242 193 218 234 258 201 310 229 350H0Z',
  'M234 258L308 227 406 237 422 288 399 350H229L201 310Z',
  'M406 237L482 234 547 257 600 233V350H399L422 288Z'
];
const tones=['#87934d','#b6baa3','#d7d4be','#afae61','#c39d66','#989578','#8ba977','#dbb368','#ca8150'];
const mark=(id:string,x:number,y:number,s=1)=>`<use href="#atlas-${id}" transform="translate(${x} ${y}) scale(${s})"/>`;
const ranges=[[174,40],[203,33],[230,52],[338,34],[367,43],[402,36],[429,56],[542,56],[575,73],[395,165],[428,159],[454,174],[539,158],[565,168]];
const groves=[[27,86],[70,48],[150,119],[75,138],[235,104],[359,101],[502,136],[218,178],[163,213],[203,289],[32,211],[318,212],[470,231]];
const land=relief.map((path,i)=>`<path d="${path}" fill="${tones[i]}" stroke="#755437" stroke-width="2"/>`).join('');
const roads=pins.map(([x,y],i)=>neighbours(i).filter(j=>j>i).map(j=>{
  const [u,v]=pins[j];
  return `M${x} ${y} Q${(u+x)/2+(v-y)*.22} ${(v+y)/2-(u-x)*.19} ${u} ${v}`;
}).join('')).join('');
export const atlas=`<svg viewBox="0 0 600 350" preserveAspectRatio="none" aria-hidden="true">
<defs>
  <pattern id="vellum" width="41" height="31" patternUnits="userSpaceOnUse">
    <path d="M1 12l6 -2m12 10 5 -1M28 5l7 -2M8 26l4 1" stroke="#482d12" stroke-opacity=".21"/>
    <path d="M19 8l7 -2M0 30l9 -1M24 25l12 -4" stroke="#ffeac5" stroke-opacity=".35"/>
  </pattern>
  <g id="atlas-pine" stroke="#344431" stroke-linejoin="round">
    <path d="M-7 0L-3 -7H-5L0 -19 5 -7H3L7 0Z" fill="#384e37"/>
    <path d="M-6 -1L-2 -8H-4L0 -17 -1 -3Z" fill="#88904a" stroke="none"/><path d="M0 0V3" stroke-width="2"/>
  </g>
  <g id="atlas-peak">
    <path d="M-28 0L-11 -17 -4 -22 2 -35 12 -19 17 -16 30 0" fill="#8b7562" stroke="#665341" stroke-width="2"/>
    <path d="M-26 0L2 -33 -2 -12 -11 -2 -9 -12Z" fill="#e4c58f"/>
    <path d="M-14 -13L-5 -22 2 -34 12 -19 16 -15 4 -20 1 -14 -3 -18Z" fill="#fff1d3"/>
  </g>
  <g id="atlas-keep" stroke="#543825" stroke-width="1.6">
    <path d="M-16 0V-20H-8V-13H8V-20H16V0Z" fill="#ebca87"/>
    <path d="M-7 -9V-25H7V-9M-18 -20L-12 -30 -6 -20ZM6 -20L12 -30 18 -20ZM-9 -25L0 -37 9 -25Z" fill="#a84b34"/>
    <path d="M-4 0V-6Q0 -12 4 -6V0M0 -37V-44L10 -41 0 -39" fill="#563626"/>
  </g>
</defs>
${land}
<path d="M0 0H43L29 37 38 62 13 105 24 145 8 179 42 220 76 232 60 252 86 282 71 317 158 329 198 350H0Z" fill="#507d83" stroke="#e0c784" stroke-width="5"/>
<path d="M397 0Q385 41 304 68T285 129Q341 168 247 192T185 242Q202 290 125 275L52 294" fill="none" stroke="#598994" stroke-width="7"/>
<path d="M0 0H600V350H0Z" fill="url(#vellum)"/>
${ranges.map(([x,y],i)=>mark('peak',x,y,.72+i%3*.21)).join('')}
${groves.map(([x,y],i)=>Array.from({length:7},(_,j)=>mark('pine',x+j%4*12+(j>3?5:0),y+Math.floor(j/4)*10+Math.sin(j*4)*4,.63+((i+j)%3)*.16)).join('')).join('')}
<path fill="none" d="${roads}" stroke="#694732" stroke-width="5"/>
<path fill="none" d="${roads}" stroke="#ffe4a3" stroke-width="2.8" stroke-dasharray="6 3"/>
${[0,2,8].map(i=>mark('keep',pins[i][0],pins[i][1]-16)).join('')}
<g transform="translate(36 302)" stroke="#f8df9c" fill="#3d4d51"><circle r="18"/><path d="M0 -25L5 -4 22 0 4 4 0 22 -4 4 -22 0 -4 -4Z" fill="#ffdb89"/><path d="M0 -23V0L4 -4Z"/></g>
<rect x="4" y="4" width="592" height="342" fill="none" stroke="#f3d08d" stroke-width="2"/>
</svg>`;
