import { type Hunter } from '../core/Hunts';
import type { ClassId } from '../config';
import { buildingBenefit, describe, ownsRecipe, requirements, skill, worksOf } from '../core/Economy';
import { gearSlots, materials, type Recipe } from '../core/Recipes';
import { emblem, icon, rarity } from '../ui/WorkshopArt';
import type { Handcraft, Trade } from './Handcraft';

export const wearable=(r:Recipe)=>r.kind==='gear'||r.kind==='armor'||r.kind==='stitch';
const category=(r:Recipe)=>gearSlots[r.id]??({armor:'armor set',stitch:'armour skin',refine:'materials',tool:'tool',build:'upgrade',meal:'supply',vehicle:'vehicle'} as Record<string,string>)[r.kind];
export const filters=['All','Wearables','Supplies','Skins','Ready'] as const;
export const collectionLink=(id='',cls?:ClassId)=>
  `<button data-camp="stitches:${id}:${cls??''}"${id?' class="gold"':''}>Armour collection</button>`;
export function filtered(list:Recipe[],h:Hunter,filter:string){
  return list.filter(r=>filter==='Wearables'?wearable(r):filter==='Supplies'?!wearable(r):filter==='Skins'?r.kind==='stitch':
    filter==='Ready'?!requirements(h,r).reason:true);
}
export function card(r:Recipe,action:string,active:boolean,info:string,level=0){
  return `<button class="cb-card" data-camp="artisan:${action}:${r.id}" aria-pressed="${active}" style="--gem:${rarity[r.rarity]}">
    ${emblem(r,level)}<span>${r.name}<small>${category(r)}${info}</small></span></button>`;
}
export function project(r:Recipe,level=0){
  return `<div class="cb-project" style="--gem:${rarity[r.rarity]}"><div>${emblem(r,level)}</div>
    <div><small>${r.rarity} &nbsp; ◆ &nbsp; ${category(r)}</small><b>${r.name}</b></div></div>`;
}
export function book(station:Trade,h:Hunter,list:Recipe[],filter:string,r:Recipe,preview:boolean,cls?:ClassId){
  const selected=filtered(list,h,filter),w=worksOf(h);
  const tabs=filters.map(f=>`<button data-camp="artisan:filter:${f}" aria-pressed="${filter===f}">${f}</button>`).join('');
  const heading=`<div class="cb-filter">${tabs}</div>`;
  if(!selected.length)return heading+'<p>Gather supplies to start a new project.</p><div class="cb-row"><button data-camp="artisan:filter:All">All recipes</button><button data-camp="works:gather">Find materials</button></div>';
  const choices=selected.map(q=>card(q,'pick',q===r,ownsRecipe(h,q)?' · Owned':
    requirements(h,q).reason?'':' <em>· Ready</em>',w.buildings[q.id])).join('');
  const {cost,reason,output,level}=requirements(h,r);
  const stock=Object.entries(cost).map(([key,n])=>{
    const count=h.inventory[key]??0;
    return `<button data-camp="artisan:find:${key}" title="${materials[key].hint}">
      ${icon(key)}<span>${key}</span><b class="${count<n?'cb-short':'cb-met'}">${count}/${n}</b> ›</button>`;
  }).join('');
  const owned=ownsRecipe(h,r);
  const verb=station==='smith'?'Start forging':'Start sewing';
  let action='';
  if(!reason)action=`<button class="gold" data-camp="artisan:start">${verb}</button>`;
  else if(owned&&r.stitchId)action=collectionLink(r.stitchId,cls);
  else if(owned&&wearable(r))action='<button class="gold" data-camp="artisan:dress">Fit to squad</button>';
  else if(!owned&&level<2){
    if(r.lodge&&!h.records[r.lodge].crafted)action='<button data-camp="hunts:forge">Visit Lodge</button>';
    else if(r.building&&w.buildings[r.building]<(r.level??1))action='<button data-camp="artisan:building">View upgrade</button>';
    else if(skill(h,r.profession)<(r.requires??0))action='<button data-camp="works:skills">Professions</button>';
    else if(reason==='No room in warehouse')action='<button data-camp="works:pack">Warehouse</button>';
    else action='<button data-camp="works:gather">Find supplies</button>';
  }
  const needs=owned||level===2?'':r.supplied?
    '<div class="cb-free">✦ &nbsp; Materials provided for this project</div>':`<div class="cb-stock">${stock}</div>`;
  return `${project(r,level)}
    <div class="cb-caption">${r.profession} · ${skill(h,r.profession)} XP<span>${describe(output)||(r.kind==='build'?'Level '+level+' / 2':'')}</span></div>
    <p>${r.desc}${r.kind==='build'?[1,2].map(i=>`<br>Level ${i} · ${buildingBenefit(r.id,i)}${level===i?' (active)':''}`).join(''):''}</p>${needs}
    ${reason?`<div class="cb-reason">${reason}</div>`:''}
    <div class="cb-row">${r.kind==='build'?`<button data-camp="preview:${r.id}">Preview in camp</button>`:''}${wearable(r)?`<button data-camp="artisan:preview" aria-pressed="${preview}">${preview?'View table':'Try on'}</button>`:''}${action}</div>
    <h3>Recipes · ${selected.length}</h3>${heading}
    <div class="cb-list" aria-label="Recipes">${choices}</div>
    <div class="cb-row cb-foot"><button data-camp="works:craft">Guild ledger</button><button data-camp="works:gather">Gather materials</button></div>
    ${owned&&r.stitchId?'':'<div class="cb-row cb-foot">'+collectionLink(r.stitchId,cls)+'</div>'}`;
}

export function workSurface(job:Handcraft,r:Recipe,keyboard:boolean){
  const smith=job.station==='smith';
  const stitches=job.pattern.slice(0,job.step).map(n=>(n%3*32+18)+','+(n<3?27:73)).join(' ');
  const seam=`<div class="cb-hoop">
    <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
      <polyline points="${stitches}" vector-effect="non-scaling-stroke"/></svg>
    ${[0,1,2,3,4,5].map(n=>{
      const i=job.pattern.indexOf(n);
      return `<button data-camp="artisan:hit:${n}" aria-label="Stitch ${i+1}" ${i<job.step?'disabled':i===job.step?'aria-current="step"':''}
        style="left:${n%3*32+18}%;top:${n<3?27:73}%">${i<job.step?'✓':i+1}</button>`;
    }).join('')}</div>`;
  const forge=job.relaxed?`<div class="cb-row cb-rest">${[0,1,2].map(i=>`<button data-camp="artisan:hit:${i}" class="${job.zone===i?'gold':''}">${['Left','Middle','Right'][i]}</button>`).join('')}</div>`:
    `<div class="cb-heat"><i style="left:${100*job.target}%"></i><b id="cb-pointer" style="left:${job.needle*100}%"></b></div>
    <div class="cb-row"><button class="gold cb-hit" data-camp="artisan:hit">Strike${keyboard?' &nbsp; · &nbsp; Space':''}</button></div>`;
  const instruction=smith?job.relaxed?'Strike the gold section.':'Strike when the pointer crosses the gold band.':
    'Join the eyelets in number order.'+(keyboard?' Click or use keys 1–6.':'');
  return `${project(r)}<h3>${smith?'Hammer blows':'Stitches'} · ${job.step} / ${job.count}</h3>
    <p>${instruction}</p>${smith?forge:seam}
    <div class="cb-report" role="status">${job.note||'Ready'}<span>${job.marks} / ${job.count} perfect</span></div>
    <small>Perfect work earns 5 extra XP. Materials are used on the final ${smith?'strike':'stitch'}.</small>
    <div class="cb-row cb-foot"><button data-camp="artisan:cancel">Cancel</button>
      ${smith&&!job.step&&!job.relaxed?'<button data-camp="artisan:steady">Untimed mode</button>':''}</div>`;
}
