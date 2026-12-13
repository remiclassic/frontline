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
const channel='M397 -4Q385 41 304 68T285 129Q341 168 247 192T185 242Q202 290 125 275L52 294';
const shore='M43 0Q26 25 37 57L23 76 15 105 24 145 8 179 29 198 42 220 76 232 60 252 86 282 71 317 158 329 198 350';
export function drawAtlas(held:readonly number[],selected:number,threat:number,links:readonly [number,number][]=[]){
  const flags=(j:number)=>held.includes(j)?'#17483a':'#943726';
  return `<svg viewBox="0 0 600 350" preserveAspectRatio="none" aria-hidden="true">
<defs>
  <linearGradient id="atlas-sun" x2=".3" y2="1"><stop stop-color="#fff1bd" stop-opacity=".33"/><stop offset=".57" stop-color="#fff0b0" stop-opacity=".04"/><stop offset="1" stop-color="#8e4d24" stop-opacity=".35"/></linearGradient>
  <pattern id="atlas-sea" width="18" height="10" patternUnits="userSpaceOnUse">
    <path d="M0 4Q4 2 8 4T18 4" fill="none" stroke="#bad3c5" stroke-opacity=".47"/>
  </pattern>
  <pattern id="atlas-conflict" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 9L9 0" stroke="#a12d21" stroke-width="4" opacity=".55"/></pattern>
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
    <path d="M8 -15L22 -1M7 -11L15 -1M3 -12L10 -1M0 -10L4 -1M-3 -7L-1 -1" stroke="#674332" stroke-width="1.2"/>
  </g>
  <g id="atlas-keep" stroke="#543825" stroke-width="1.6">
    <ellipse cy="-1" rx="24" ry="5" fill="#593b26" opacity=".3" stroke="none"/>
    <path d="M-19 0V-21H-8V-13H8V-21H19V0Z" fill="#edcc91"/>
    <path d="M-7 -8V-27H7V-8M-19 -9H19" fill="#ffe3a0"/>
    <path d="M-20 -21L-14 -32 -7 -21ZM7 -21L14 -32 20 -21ZM-10 -27L0 -39 10 -27Z" fill="currentColor"/>
    <path d="M-4 0V-6Q0 -12 4 -6V0M0 -39V-47L12 -45 0 -41" fill="currentColor"/>
    <path d="M-14 -18V-14M14 -18V-14M-3 -22V-17M3 -22V-17" stroke-width="2.3"/>
  </g>
</defs>
${land}
<rect width="600" height="350" fill="url(#atlas-sun)"/>
${relief.map((p,j)=>`<path d="${p}" fill="${j===threat?'url(#atlas-conflict)':j===selected?'#ffe29675':flags(j)+'20'}" stroke="${j===selected?'#fce4a0':flags(j)}" stroke-width="${j===selected?4:1.2}"/>`).join('')}
<path d="${shore}H0V0Z" stroke="#efce8b" stroke-width="6" fill="#47747b"/>
<path d="${shore}H0V0Z" stroke="#664f41" stroke-width="1" fill="url(#atlas-sea)"/>
<path d="${channel}" stroke="#f3ca89" stroke-width="10" fill="none"/>
<path d="${channel}" stroke="#42747d" stroke-width="6" fill="none"/>
<path d="${channel}" stroke="#bae3ce" stroke-width="1.3" fill="none"/>
<path d="M259 185Q302 203 343 177T385 147M215 195Q193 174 144 178T78 148" stroke="#477d82" stroke-width="3" fill="none"/>
<g fill="none" stroke="#744521" opacity=".5">${Array.from({length:5},(_,j)=>`<path d="M${250+j*7} 319q15 -16 29 -9m54 21q24 -22 46 -8m47 -3q16 -14 31 -9"/>`).join('')}</g>
<path d="M0 0H600V350H0Z" fill="url(#vellum)"/>
${ranges.map(([x,y],i)=>mark('peak',x,y,.72+i%3*.21)).join('')}
${groves.map(([x,y],i)=>Array.from({length:7},(_,j)=>mark('pine',x+j%4*12+(j>3?5:0),y+Math.floor(j/4)*10+Math.sin(j*4)*4,.63+((i+j)%3)*.16)).join('')).join('')}
<path fill="none" d="${roads}" stroke="#694732" stroke-width="5"/>
<path fill="none" d="${roads}" stroke="#ffe4a3" stroke-width="2.8" stroke-dasharray="6 3"/>
${links.map(([i,j])=>{
  const [x,y]=pins[i],[u,v]=pins[j],d=`M${x} ${y} Q${(u+x)/2+(v-y)*.22} ${(v+y)/2-(u-x)*.19} ${u} ${v}`;
  return `<path d="${d}" fill="none" stroke="#135446" stroke-width="8"/><path d="${d}" fill="none" stroke="#9af0bc" stroke-width="3" stroke-dasharray="9 4"/>`;
}).join('')}
${pins.map(([x,y],i)=>[0,2,8].includes(i)?`<g color="${flags(i)}">${mark('keep',x,y-12,1.04)}</g>`:
    `<g transform="translate(${x} ${y-11})"><path d="M-10 -17L0 -22 10 -17V-7L0 1 -10 -7Z" fill="${flags(i)}" stroke="#ffdf9e" stroke-width="2"/><path d="M0 -16L4 -10 0 -6 -4 -10Z" fill="#ffdc8a"/></g>`).join('')}
<g transform="translate(36 302)" stroke="#f8df9c" fill="#3d4d51"><circle r="18"/><path d="M0 -25L5 -4 22 0 4 4 0 22 -4 4 -22 0 -4 -4Z" fill="#ffdb89"/><path d="M0 -23V0L4 -4Z"/></g>
<rect x="4" y="4" width="592" height="342" fill="none" stroke="#f3d08d" stroke-width="2"/>
</svg>`;
}
export const atlas=drawAtlas([],-1,-1);
