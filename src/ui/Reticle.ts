import { arsenalItem } from '../core/Arsenal';

export type Impact = 'hit' | 'head' | 'kill';
export const duration = { hit: .2, head: .28, kill: .4 };

function ink(path:string, width=2, color='currentColor') {
  return '<path d="'+path+'" stroke="#07111b" stroke-opacity=".8" stroke-width="'+(width+2)+'"/>'+
    '<path d="'+path+'" stroke="'+color+'" stroke-width="'+width+'"/>';
}

const svg = (body:string) =>
  '<svg aria-hidden="true" width="144" height="144" viewBox="-72 -72 144 144" fill="none" style="position:absolute;left:-72px;top:-72px;pointer-events:none;overflow:visible">'+body+'</svg>';

function design(family:string) {
  const fine = ['marksman','sniper','battle'].includes(family);
  const ring = ['shotgun','launcher','hunt'].includes(family);
  const heavy = ['heavy','light','vehicle'].includes(family);
  const compact = ['smg','pistol','carbine'].includes(family);
  const center = family==='launcher'||heavy ? ink('M-3 3L0 0L3 3',2,'#fff7dc') :
    '<circle r="'+(fine?1.9:2.4)+'" fill="#fff3a6" stroke="#15100c" stroke-width="1.3"/>';
  const arm = ring ? 'M-5 -1Q0 1 5 -1' : fine ? 'M0 0V-11M-2 -7H2'
    : heavy ? 'M-3 0H3M0 0V-7' : compact ? 'M0 0V-5' : 'M0 0V-8';
  return svg(center +
    (compact?[90,180,270]:[0,90,180,270]).map(angle=>
      '<g transform="rotate('+angle+')"><g>'+ink(arm,fine?1.5:2)+'</g></g>').join(''));
}

export function sight(el:HTMLElement,id:string,gap:number,ads:number,throughSight=false) {
  if (el.dataset.weapon!==id) {
    const family=arsenalItem(id)?.family ?? (id==='emberwake'?'shotgun':id==='shatterbell'?'launcher':id);
    el.dataset.weapon=id;
    el.innerHTML=design(family);
    el.style.color='white';
    el.dataset.radius='';
  }
  // Leave only the high-contrast centre mark in the sight window. The hip
  // spread arms would otherwise cover the target and the weapon's front post.
  const radius=throughSight&&ads>=.88?'0':String(Math.round(Math.min(60,Math.max(6,gap))*(1-ads)+5*ads));
  if(el.dataset.radius!==radius){
    el.dataset.radius=radius;
    for(const arm of el.querySelectorAll(':scope > svg > g > g')) arm.setAttribute('transform',radius==='0'?'scale(0)':'translate(0 -'+radius+')');
  }
  const color=el.classList.contains('offline')?'var(--enemy)':'white';
  if(el.style.color!==color) el.style.color=color;
}

export function reaction(el:HTMLElement,kind:Impact,left:number,reduced:boolean) {
  if(left<=0){if(el.style.opacity!=='0')el.style.opacity='0';return;}
  if(el.dataset.impact!==kind){
    el.dataset.impact=kind;
    const arm=kind==='kill'?'M5 5L12 12M14 14L16 16':kind==='head'?'M5 5L11 11M9 6L12 9':'M5 5L10 10';
    el.innerHTML=svg([0,90,180,270].map(a=>'<g transform="rotate('+a+')">'+ink(arm,kind==='kill'?3:2)+'</g>').join(''));
    el.style.color=kind==='kill'?'var(--enemy, #ff6456)':kind==='head'?'var(--amber, #ffce68)':'white';
  }
  const age=duration[kind]-left;
  el.style.opacity=String(Math.min(1,left/.12));
  el.style.transform=reduced?'none':'scale('+(1+.38*Math.max(0,1-age/.085)**2)+')';
}
