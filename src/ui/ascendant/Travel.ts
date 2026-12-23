import { MODES,type GameMode } from '../../config';
import { fieldModes } from '../../core/Battlefields';
import { MAPS,ATLAS_MAP_IDS,MECH_MAP_IDS } from '../../world/maps';
import { atlasActivity,expeditions } from '../../world/atlas/Activities';
import { destinations } from '../../render/ascendant/Regions';
import {places} from './places';
import {worldProgress,regionalProgress,toggleFavourite} from '../../core/WorldProgress';
import {regions as provinces,readRealm} from '../../core/Realm';
import {industry,specialty,production} from '../../core/Kingdom';
import {FACTIONS} from '../../sim/Factions';
import {worldQuests,trackQuest,trackedQuest} from './WorldQuests';

export type Journey={id:string,mode:GameMode,action:'play'|'custom'|'solo'|'quest'|'story'|'realm',key?:string};
const regionName=(id:string)=>places.find(p=>p.id===id)?.name??'Western Theater';
const extra:Record<string,string>={'big-valley':'Thornback hunt','ember-pass':'Frostfang hunt',shatterpeaks:'Stonemaw hunt',frostfall:'Frostfall expedition'};
const modes=(id:string):GameMode[]=>extra[id]?['survival']:fieldModes(MAPS[id]);
const title=(id:string,m:GameMode)=>extra[id]??atlasActivity(id,m)??MODES[m].name;
const escape=(s:string)=>s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;');
export const fields=[...Object.keys(MAPS),...Object.keys(extra)].map(id=>{
  const place=destinations.find(p=>p.fieldId===id||p.id==='site-'+id);
  const region=place?.region??'valen';
  return {id,site:place?.id??id,region,name:MAPS[id]?.name??place!.name,activities:modes(id)};
}).sort((a,b)=>a.name.localeCompare(b.name));
export function fieldAt(site:string){
  return fields.find(f=>f.site===site)?.id??(Object.hasOwn(MAPS,site)?site:undefined);
}
export function regionSummary(id:string){
  const r=regionalProgress(id);
  return r.total?'<div class="voy-summary">'+r.visited+' / '+r.total+' visited · '+r.won+' won'+(r.distinction?' · '+r.distinction:'')+'<progress value="'+r.visited+'" max="'+r.total+'"></progress></div>':'';
}
function territory(id:string){
  const n=provinces.indexOf(id);
  if(n<0)return '';
  const saves=[0,1,2].map(slot=>{
    try{
      const r=readRealm(slot);
      if(!r)return '';
      const owner=FACTIONS[r.held.includes(n)?r.faction:r.rival].name;
      return '<p>Save '+(slot+1)+' · '+owner+(r.threat===n?' · Under threat':'')+' · '+production(r,n)+' '+specialty[n]+' per turn</p>';
    }catch{return '<p>Save '+(slot+1)+' unavailable</p>'}
  }).join('');
  return '<article><small>Grand Campaign · '+specialty[n]+'</small><b>'+industry[n]+'</b>'+saves+'<p>Free play leaves territory ownership unchanged.</p><button class="atlas-link" data-voy="realm">Grand Campaign</button></article>';
}
export function travelPanel(index:HTMLElement,details:HTMLElement,send:(j:Journey)=>void){
  const hub=document.createElement('section');
  hub.className='voy';
  index.prepend(hub);
  const choices=['All levels','New environments','Recommended','Unvisited','Favourites','Recent','Quests','Tracked','Expeditions','Hunts','Story','Discoveries','Survival','Skyfall','Mechs','Territories','Resources'];
  const regions=[...new Set(fields.map(f=>f.region))];
  hub.innerHTML='<div class="voy-summary"></div><input type="search" placeholder="Search levels or activities" aria-label="Search levels or activities"><div class="voy-row"><select aria-label="Show levels">'+choices.map(c=>'<option>'+c+'</option>').join('')+'</select><select aria-label="Region"><option value="">All regions</option>'+regions.map(r=>'<option value="'+r+'">'+regionName(r)+'</option>').join('')+'</select></div><div class="voy-row"><button data-voy="random">Surprise me</button><button data-voy="story">Story journal</button></div><div class="voy-levels"></div>';
  const search=hub.querySelector('input')!,[filter,area]=hub.querySelectorAll('select');
  const list=hub.querySelector<HTMLElement>('.voy-levels')!;
  let current=fields;
  function refresh(){
    const tracked=trackedQuest();
    const query=search.value.trim().toLowerCase();
    const rows=fields.map(f=>({...f,p:worldProgress(f.id)}));
    const visited=rows.filter(f=>f.p.visits).length;
    hub.querySelector('.voy-summary')!.innerHTML=visited+' / '+rows.length+' visited · '+rows.filter(f=>f.p.wins).length+' won<progress max="'+rows.length+'" value="'+visited+'"></progress>';
    const waypoint=fields.find(f=>f.id===tracked?.mapId);
    if(tracked?.mapId==='warcamp')hub.querySelector('.voy-summary')!.insertAdjacentHTML('beforeend','<button class="voy-target" data-place="warcamp">◆ '+escape(tracked.title)+' · Warcamp</button>');
    if(waypoint&&tracked)hub.querySelector('.voy-summary')!.insertAdjacentHTML('beforeend','<button class="voy-target" data-place="'+waypoint.site+'">◆ '+escape(tracked.title)+' · '+escape(waypoint.name)+'</button>');
    const results=rows.filter(({id,name,region,activities,p})=>{
      if(area.value&&region!==area.value)return false;
      if(query&&![name,id,regionName(region),specialty[provinces.indexOf(id)]??'',industry[provinces.indexOf(id)]??'',...activities.map(m=>title(id,m))].join(' ').toLowerCase().includes(query))return false;
      switch(filter.value){
        case 'New environments':return ATLAS_MAP_IDS.includes(id)||id==='amber';
        case 'Favourites':return p.favourite;
        case 'Recent':return p.last>0;
        case 'Unvisited':return !p.visits;
        case 'Quests':return worldQuests(id).length>0;
        case 'Tracked':return tracked?.mapId===id;
        case 'Expeditions':return !!expeditions[id]||id==='frostfall';
        case 'Hunts':return !!extra[id]&&id!=='frostfall';
        case 'Story':return worldQuests(id).some(q=>q.launch.kind==='story');
        case 'Discoveries':return worldQuests(id).some(q=>q.key.startsWith('notebook:'));
        case 'Survival':return activities.includes('survival');
        case 'Skyfall':return activities.includes('skyfall');
        case 'Mechs':return MECH_MAP_IDS.includes(id);
        case 'Resources':case 'Territories':return places.some(p=>'territory' in p&&p.territory&&p.id===id);
        default:return true;
      }
    });
    if(filter.value==='Recent')results.sort((a,b)=>b.p.last-a.p.last);
    if(filter.value==='Recommended'){
      const weight=(id:string)=>tracked?.mapId===id?0:worldProgress(id).visits?2:1;
      const scores=new Map(results.map(f=>[f.id,weight(f.id)]));
      results.sort((a,b)=>scores.get(a.id)!-scores.get(b.id)!||a.p.visits-b.p.visits);
      results.splice(5);
    }
    current=results;
    index.dispatchEvent(new Event('filter-levels'));
    hub.querySelector<HTMLButtonElement>('[data-voy=random]')!.disabled=!current.length;
    list.innerHTML=results.map(({id,name,site,p,activities})=>'<button data-place="'+site+'" data-level="'+id+'"><span>'+escape(name)+'<small>'+(filter.value==='Resources'?industry[provinces.indexOf(id)]+' · '+specialty[provinces.indexOf(id)]:title(id,activities[0]))+'</small></span><em>'+(p.favourite?'★ ':'')+p.rank+'</em></button>').join('')||'<p>No matches. Try another region or filter.</p>';
  }
  search.oninput=filter.onchange=area.onchange=refresh;
  refresh();
  function card(id:string,mode=modes(id)[0]){
    const p=worldProgress(id),stats=worldProgress(id,extra[id]?undefined:mode);
    const best=stats.best?Math.floor(stats.best/60)+':'+String(Math.floor(stats.best%60)).padStart(2,'0'):'—';
    return '<section class="voy" data-field="'+id+'"><div class="voy-photo"><img alt="" src="./'+(extra[id]?id==='frostfall'?'docs/frostfall/after/aerial.jpg':'hunts.png':'fields/'+id+'.jpg')+'"><button data-voy="star" aria-label="Favourite" aria-pressed="'+p.favourite+'">'+(p.favourite?'★':'☆')+'</button></div>'+
    '<select aria-label="Activity">'+modes(id).map(m=>'<option value="'+m+'" '+(m===mode?'selected':'')+'>'+title(id,m)+'</option>').join('')+'</select>'+
    '<div class="voy-row"><button class="voy-play" data-voy="play">Play now</button>'+(expeditions[id]&&mode==='survival'?'<button data-voy="solo">Solo</button>':'')+(extra[id]&&id!=='frostfall'?'':'<button data-voy="custom">Customize</button>')+'</div>'+
    '<div class="voy-summary">'+p.rank+' · '+p.visits+' visits · '+p.wins+' wins<progress max="3" value="'+Math.min(3,p.wins)+'"></progress><span>'+(p.wins>=3?'Location mastered':(3-p.wins)+' wins to mastery')+' · Best win '+best+'</span></div>'+
    territory(id)+questCards(id)+'</section>';
  }
  function questCards(id:string){
    const quests=worldQuests(id);
    return quests.map(q=>'<article><small>'+(q.tracked?'Tracking':q.state)+'</small><b>'+escape(q.title)+'</b><p>'+escape(q.detail)+'</p>'+(q.state==='available'?'<div class="voy-row"><button data-voy="track" data-key="'+escape(q.key)+'">'+(q.tracked?'Untrack':'Track')+'</button>'+(q.launch?'<button data-voy="quest" data-key="'+escape(q.key)+'">Open quest</button>':'')+'</div>':'')+'</article>').join('');
  }
  details.onchange=()=>{
    const el=details.querySelector<HTMLElement>('[data-field]');
    if(el)el.outerHTML=card(el.dataset.field!,el.querySelector('select')!.value as GameMode);
  };
  function click(button:HTMLElement,choose:(id:string)=>void){
    const act=button.dataset.voy;
    if(!act)return false;
    if(act==='random'){if(current.length)choose(current[Math.floor(Math.random()*current.length)].site);return true}
    const camp=button.closest<HTMLElement>('[data-camp-quests]');
    if(camp&&button.dataset.key){
      if(act==='track'){trackQuest(button.dataset.key);camp.innerHTML=questCards('warcamp');refresh()}
      else send({action:'quest',key:button.dataset.key,id:'warcamp',mode:'survival'});
      return true;
    }
    const el=button.closest<HTMLElement>('[data-field]');
    const id=el?.dataset.field??fields[0].id;
    let mode=(el?.querySelector('select')?.value as GameMode|undefined)??modes(id)[0];
    const key=button.dataset.key;
    if(el&&(act==='star'||act==='track')){
      if(act==='star')toggleFavourite(id);else if(key)trackQuest(key);
      el.outerHTML=card(id,mode);
      refresh();
      return true;
    }
    if(act==='quest'){
      const q=worldQuests(id).find(q=>q.key===key&&q.state==='available');
      if(!q?.launch)return true;
      if(q.launch.kind==='field'){mode=q.launch.mode;send({id,mode,action:'play'});return true}
    }
    send({id,mode,action:act as Journey['action'],key});
    return true;
  }
  return {click,card,refresh,questCards,visible:(id:string)=>current.some(f=>f.id===id)};
}
