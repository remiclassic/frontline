import { MAPS } from '../world/maps';
import { drawAtlas, pins } from './Atlas';
import { explored, trails, trailRumour, trailStep } from '../core/TideAtlas';
import type { Order } from '../core/BlackwakeSave';
import type { BlackwakeRun } from '../sim/Blackwake';
import { readProfile } from '../loot/Store';
import './blackwakeAtlas.css';

export function regionalAtlas(selected:number,ending?:Order){
  const p=readProfile(),current=trails[selected],n=trailStep(current,p);
  const visited=trails.flatMap((t,i)=>trailStep(t,p)===t.steps.length?[i]:[]);
  const markers=trails.map((t,i)=>{
    const [x,y]=pins[i],count=trailStep(t,p),done=count===t.steps.length;
    return `<button data-wake="region-${i}" aria-pressed="${selected===i}" style="left:${x/6}%;top:${y/3.5}%">
      <span>${MAPS[t.maps[0]].name}</span> <b>${done?'✓':count+' / 3'}</b></button>`;
  }).join('');
  return `<div class="bw-chart"><div class="bw-land">${drawAtlas(visited,selected,-1)}${markers}</div>
    <section><small>${current.theme}</small><h3>${current.name}</h3>
    <p>${n?current.steps[n-1].found:trailRumour(current,ending)}</p>
    <div class="bw-tag">${current.steps[n]?.goal??'Discovery complete · Free roam'}</div>
    <p>${explored(p)} / 9 regions charted · Mythic Hunter equipment for all nine.</p>
    <div class="bw-byline">Follow the turquoise marker during Wild Frontiers. Discoveries save as you go. Extract your cargo at a green pad.</div></section></div>`;
}

const names:Record<string,string>={cargo:'Cargo',clinic:'Clinic',gate:'Blackwake Gate',lever:'Bridge',cage:'Prison',cache:'Archive'};
export function fortMap(r:BlackwakeRun,yaw:number){
  const w=r.width,d=r.depth,save=r.snapshot(),depth=save.depths;
  const walls=r.fixtures.filter(f=>f.solid).map(f=>
    `<rect fill="#506774" x="${f.x-f.w/2}" y="${f.z-f.d/2}" width="${f.w}" height="${f.d}"/>`).join('');
  const points:string[]=[],keys:string[]=[];
  function mark(x:number,z:number,label:string,color:string){
    const n=keys.length+1;
    keys.push(`<div><b style="color:${color}">${n}</b> ${label}</div>`);
    points.push(`<g transform="translate(${x} ${z})"><circle r="1.95" fill="#071925" stroke="${color}" stroke-width=".23"/>
      <text y=".92" text-anchor="middle" font-size="2.6" font-weight="bold" fill="${color}">${n}</text></g>`);
  }
  for(const f of r.fixtures){
    if(f.kind==='trap'||f.kind==='cache'&&save.clues!==3)continue;
    const gate=f.kind==='gate'||!!f.to,label=f.label??names[f.kind];
    if(!label||!gate&&f.active)continue;
    const shut=f.to?!f.active:f.kind==='gate'&&(!save.clues||r.guards.length>0);
    mark(f.x,f.z,label+(shut?' · locked':''),shut?'#f3a38b':gate?'#9ce4e1':'#ffd99a');
  }
  if(r.skiff&&!r.aboard)mark(r.skiff.x,r.skiff.z,'Skiff','#d2c1ff');
  if(r.anchor)mark(r.anchor.x,r.anchor.z,r.anchor.label,r.anchor.kind==='chain'?'#7ce2ff':'#ffd872');
  const items=[['Chapel key',depth?.key??save.room>=2],['Vault drained',depth?.drain],['Lift',depth?.lift],
    ['Bell Diver',depth?.boss],['Treasure',depth?.prize],['Toll trial',depth?.trial]];
  return `<div class="bw-chart"><svg aria-label="Fort plan, north up" role="img" viewBox="${-w/2-1} ${-d/2-1} ${w+2} ${d+2}">
    <rect x="${-w/2}" y="${-d/2}" width="${w}" height="${d}" fill="#122f3b" stroke="#8dacab" stroke-width=".25"/>
    ${r.zone==='canal'?`<rect x="-6" y="-33" width="12" height="66" fill="#165366"/>`:''}
    ${walls}${points.join('')}<circle cx="${r.ally.x}" cy="${r.ally.z}" r=".91" fill="#89ffce"/>
    <path transform="translate(${r.hero.x} ${r.hero.z}) rotate(${-yaw*180/Math.PI})" d="M0 -2.2 L1.55 1.6 L0 .9 L-1.55 1.6 Z" fill="white" stroke="#072031" stroke-width=".22"/>
    </svg><section><h3>${r.objective}</h3><p>${r.detail}</p>
    <div class="bw-legend">${keys.join('')}</div>
    <p class="bw-byline">▲ You &nbsp; · &nbsp; <span style="color:#89ffce">● ${r.companion}</span> &nbsp; · &nbsp; North up</p>
    <div class="bw-tag">${items.map(([text,done])=>(done?'✓ ':'○ ')+text).join(' &nbsp; ')}</div>
    <p class="bw-byline">The canal joins both banks to the Works. The Toll Spire lift leads back to the Works from the Sanctum. The Sea Well is the final descent.</p></section></div>`;
}
