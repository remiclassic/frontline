import { CLASS_IDS, type ClassId } from '../config';
import { COSMETICS, needText, type Career } from '../core/Career';
import { signature, signaturesFor } from '../core/Celebrations';
import { CLASS_CHARACTER } from '../sim/CreatureMovement';
import { classPortrait } from '../ui/Portraits';
import { button, hero } from './Guide';
import { coin } from './Shop';
import './celebrations.css';

const classics=COSMETICS.celebration.items;
const play='<svg aria-hidden="true" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="none" stroke="currentColor"/><path fill="currentColor" d="M13 9 23 16 13 23Z"/></svg>';

export function celebrationPanel(career:Career,cls:ClassId,id:string,note:string) {
  const animal=CLASS_CHARACTER[cls], member=hero(cls), moves=signaturesFor(animal);
  const active=career.celebrationFor(animal), selected=signature(id), classic=classics.find(c=>c.id===id);
  const title=selected?.label??classic!.name;
  const roster=CLASS_IDS.map(c=>{
    const h=hero(c), label=h.name+' · '+h.species;
    return `<button data-camp="fit:class-${c}" aria-pressed="${c===cls}" aria-label="${label}" title="${label}">${classPortrait(c)}</button>`;
  }).join('');
  const choice=(key:string,label:string,cost?:number)=>{
    const status=key===active?'Equipped':career.ownsCelebration(key)?'Owned':cost?coin+cost:'Locked';
    return `<button data-camp="fit:move-${key}" aria-pressed="${id===key}" aria-label="Preview ${label}"${key===active?' class="worn"':''}>
      ${cost===undefined?'':play}<span>${label}</span><small>${status}</small></button>`;
  };
  let action='';
  if(id===active)action='<strong>Equipped</strong>';
  else if(career.ownsCelebration(id))action=button('fit:wear','Equip for '+member.name,'',undefined,true);
  else if(selected) {
    const short=selected.cost-career.laurels;
    action=short>0?`<small>${short} more Laurels needed · Earn 100 per completed match</small>`:
      button('fit:unlock','Unlock · '+selected.cost+' Laurels','',undefined,true);
  } else action=`<small>${needText(classic!.need)}</small>`;
  const body=`<section class="wc-moves">
    <div class="wc-move-balance">${coin}<b>${career.laurels.toLocaleString()} Laurels</b><span>${moves.filter(m=>career.ownsCelebration(m.id)).length} / ${moves.length} signatures</span></div>
    <div class="wc-move-cast" role="group" aria-label="Choose an animal">${roster}</div>
    <h3>${member.name} · ${member.species}</h3>
    <div class="wc-move-list" role="group" aria-label="Signature moves">${moves.map(m=>choice(m.id,m.label,m.cost)).join('')}</div>
    <div class="wc-move-action" role="status">
      <div>${note||selected?.description||'A classic victory pose for '+member.name+'.'}</div>${action}
    </div>
    <h3>Classic poses</h3>
    <div class="wc-move-classics" role="group" aria-label="Classic poses">${classics.map(c=>choice(c.id,c.name)).join('')}</div>
    <p>Choose a move to preview it. Each animal remembers its own choice for the VIP podium and campfire.</p>
  </section>`;
  return {title,body,detail:(active===id?'Equipped':'Preview')+' · '+member.name};
}
