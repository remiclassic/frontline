import {frostRescues,type FrostRescue} from '../sim/FrostRescue';
import type {FrostEscort} from '../sim/FrostEscort';
import {escapeText as esc} from './LockerCommon';

// A printed passage stamp shared by rescue orders and letters from the far shore.
const ferry=`<svg aria-hidden="true" viewBox="0 0 112 92" fill="none">
 <circle cx="56" cy="45" r="41" stroke="currentColor" opacity=".56"/>
 <circle cx="56" cy="45" r="37" stroke="currentColor" stroke-width="2" stroke-dasharray="1 4"/>
 <path d="M54 10v8m-4-4h8M25 30h10m-5-5v10M80 22v8m-4-4h8M74 17l-3 2-4-2" stroke="currentColor" stroke-linecap="round"/>
 <g fill="currentColor">
 <path d="M18 53h41l7-4h30L84 63c-5 3-10-5-17 0-8 5-11-4-20 0-10 4-11-4-20 0z"/>
 <path d="M36 50V40h17v-8h21v8h7v6H64l-6 4zm5-7v3h5v-3zm10 0v3h5v-3zm7-8v3h4v-3zm8 0v3h4v-3z" fill-rule="evenodd"/>
 <path d="M41 38l-3-11h9l2 11zm24-8V19l10 3-8 3v5z"/>
 </g>
 <path d="M20 68q5 3 10 0t10 0 10 0 10 0 10 0 10 0 10 0M34 73q5 3 10 0t10 0 10 0 10 0" stroke="currentColor" stroke-width="2"/>
</svg>`;

export function rescueOffer(r:FrostRescue,selected:boolean,done:boolean){
  if(done)return arrivalLetter(r);
  return `<button class="ffRescueOrder" data-act="frost-mission" data-v="${r.id}" aria-pressed="${selected}">
    ${ferry}<span><strong>Night rescue · 23:00</strong>
    <b>${esc(r.name)}</b><small>${esc(r.description)}</small></span>
    <em>+${r.credits} cr</em></button>`;
}

export function rescueBrief(r:FrostRescue,joined:boolean,e?:FrostEscort){
  const status=e?.phase==='frightened'?'Taking cover':joined?'Following':'In hiding';
  const instructions=joined?'Lead '+r.person+' into a green exit ring. Stay together until pickup.':r.clue;
  return `<div class="ffPassenger">
    <div class="ffRow"><strong>${joined?'02 · Escort':'01 · Find'} / ${r.person}</strong>
    <span>${status}${e?.following?' · '+Math.ceil(e.distance)+' m':''}</span></div>
    <p>${esc(instructions)} ${esc(r.threat)}</p>
    ${e?.following&&e.distance>4?'<button data-act="frost-track" data-v="passenger">Regroup with '+r.person+' ↗</button>':''}
  </div>`;
}
export function arrivalLetter(r:FrostRescue){
  return `<aside class="ffLandfall">${ferry}<div><strong>New Lands · Safe ashore</strong><p>${esc(r.arrival)}</p></div></aside>`;
}
export function passengerList(rescued:readonly string[]=[]){
  return `<div class="ffManifest"><strong>New Lands · ${rescued.length} / ${frostRescues.length}</strong>
    <nav aria-label="Rescue missions">${frostRescues.map(r=>{
      const done=rescued.includes(r.id);
      return `<button data-act="frost-passenger" data-v="${r.id}" ${done?'disabled':''} title="${r.building}">
        ${done?'✓ ':''}${r.person}</button>`;
    }).join('')}</nav></div>`;
}
