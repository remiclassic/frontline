import { ICON, EMBLEM } from '../ui/Icons';
import { PLACES, site, type Place } from './Places';
import type { Game } from '../Game';
import { savedKit } from '../core/Kits';
import { CLASS_CHARACTER, characterLabel } from '../render/creatures/Species';
import { type ClassId, CLASSES } from '../config';
import { rankOf } from '../core/Career';

export const hero = (cls:ClassId) => characterLabel(CLASS_CHARACTER[cls]!);
export function button(id:string,title:string,subtitle='',icon?:keyof typeof ICON, main=false) {
  return `<button data-camp="${id}" class="${main?'gold':''}">${icon?ICON[icon]:''}<span>${title}${subtitle?`<small>${subtitle}</small>`:''}</span></button>`;
}
export const grid = (...items:string[])=>`<div class="wc-grid">${items.join('')}</div>`;
export function hud(touch:boolean) {
  return `<div id="wc-hud">
    <div class="wc-brand">${EMBLEM}<div><div class="wc-kicker">Golden Crown</div><strong>The Warcamp</strong></div></div>
    <div class="wc-account"><button data-camp="social" id="wc-online">Local preview</button><button data-camp="modal:settings" aria-label="Settings">${ICON.settings}</button></div>
    <button id="wc-way" data-camp="map" hidden></button>
    <div class="wc-foot">
      <button id="wc-me" data-camp="barracks"></button>
      <div class="wc-bar">
        ${button('map','Map',touch?'':'M','scenario')}
        ${button('quick','Quick access',touch?'':'Q','battle')}
        ${button('command','Deploy',touch?'':'P','play',true)}
      </div>
    </div>
    <button id="wc-use" data-camp="interact" hidden></button>
    <div id="wc-tips"></div><div id="wc-status" role="status"></div>
    ${touch?`<div id="wc-stick" aria-label="Movement stick"><i></i></div><div class="wc-touch">${button('view','View')}${button('jump','Jump')}${button('action','Use')}</div>`:''}
    <div id="wc-activity" hidden></div>
  </div>
  <div id="wc-shade" hidden data-camp="back"><section id="wc-panel" role="dialog" aria-modal="true" aria-labelledby="wc-title"></section></div>`;
}
export function characterCard(g:Game) {
  const c=g.choice.cls;
  return `<span class="wc-kicker">${rankOf(g.career.data.xp).name} · ${hero(c).role}</span><b>${hero(c).name}</b><small>${savedKit(c).title} kit</small>`;
}
export function quick(g:Game) {
  return grid(
    button('play','Quick Play','Conquest · vs AI','play',true),
    button('command','War table','Modes & campaigns','campaign'),
    button('map','Camp map','Track or travel','scenario'),
    button('social','Friends & squad','Social camp','catalog'),
    button('barracks','Characters',hero(g.choice.cls).name,'custom'),
    button('armory','Loadouts',CLASSES[g.choice.cls].name,'battle'),
    button('tailor','Tailor','Customize','custom'),
    button('market','Inventory','Quartermaster','catalog'),
    button('training','Practice','Training grounds','training'),
    button('motor','Vehicles','Motor pool','battle'),
    button('hall','Progression','Service record','record'),
    button('board','Challenges','Mission board','scenario'),
    button('modal:settings','Settings','Accessibility & controls','settings'),
    button('gate','Help','Orientation & manual','howto'),
    button('modal:about','About & saves','Import or export','about'),
    button('photo','Photo mode','Light, weather & HUD','settings'),
    button('exit','Exit to title','Leave camp','play'));
}
export function orders(g:Game) {
  return `<p>Solo battles with AI · Your next custom game is set to ${g.battle.mode}.</p>`+grid(
    button('play','Quick Play',`Conquest · ${g.recommended().teamSize} per side`,'play',true),
    button('modal:realm','Grand Campaign','Territories & objectives','campaign'),
    button('mode:conquest','Conquest','Green Valley','scenario'),
    button('mode:siege','Castle Siege','Oakheart','campaign'),
    button('modal:battle','Custom battle','All modes, maps & rules','battle'),
    button('modal:browse','Browse','Search & favourites','catalog'),
    button('modal:ops','Campaigns','Missions & operations','record'),
    button('modal:scen','Scenarios','Play or share missions','scenario'),
    button('modal:training','Training','Guided drills','training'),
    button('editor','Map editor','Build a battlefield','editor'),
    button('social','Friends & squad','Social camp','catalog'),
    button('modal:lists','Playlists','Battle rotations','howto'))+
    '<p>Shared battles, match servers, ranked play and co-op campaigns are unavailable in this build.</p>';
}
export function distance(p:{x:number,z:number},q:{x:number,z:number}) { return Math.hypot(p.x-q.x,p.z-q.z); }
export function nearest(x:number,z:number) {
  let best:Place|undefined,range=3.8;
  for (const p of PLACES) {
    const d=distance(p,{x,z});
    if(d<range) { best=p;range=d; }
  }
  return best;
}
export function marker(x:number,z:number,yaw:number,p:Place) {
  const angle=Math.atan2(p.x-x,z-p.z)+yaw;
  return {angle,metres:Math.round(distance({x,z},p))};
}
export type Pin = {x:number,z:number,name:string,squad:boolean};
export function campMap(x:number,z:number,yaw:number,focus:string,pins:Pin[]=[]) {
  const selected = site(focus) ?? site('command');
  // North-up survey, expanded to include hikers outside the courtyard.
  const scale = Math.max(1,(Math.abs(x)+3)/55,(Math.abs(z)+3)/37);
  const pin=(a:number,b:number)=>`left:${50+a*100/(110*scale)}%;top:${50+b*100/(74*scale)}%`;
  return `<div class="wc-chart"><div class="wc-paper">
    <svg viewBox="-55 -37 110 74" style="width:${100/scale}%">
    <g stroke="#b49359" stroke-width=".45" fill="#36423b">
      <path d="M-28 -30H28V-3H32V5H28V29H-28V5H-32V-3H-28Z"/>
      <path d="M-51 -34H-33V-5H-51ZM36 -33H53V22H36Z" stroke-dasharray="1"/>
      <circle cx="0" cy="0" r="10"/>
    </g><path d="M0 37V-23M-50 1H29L44-8M-43 1V-25M-19 9H18M-21-6H20M-17 19H17M-14-20L0-9L14-20" fill="none" stroke="#96805f" stroke-width="2"/>
    <path d="M-9-27H9V-20H-9ZM-25-12H-19V-2H-25ZM-25 5H-19V13H-25ZM19-12H25V-2H19ZM19 5H25V13H19Z" stroke="#dfbd7a" stroke-width=".3" fill="#895237"/>
    </svg>
    <b>N ↑</b>
    ${PLACES.map((p,i)=>`<button data-camp="pin:${p.id}" aria-label="${p.name}" title="${p.name}" class="${p===selected?'sel':''}" style="${pin(p.x,p.z)}">${i+1}</button>`).join('')}
    ${pins.map(p=>`<i class="wc-peer" style="${pin(p.x,p.z)};color:var(--${p.squad?'squad':'friend'})">●</i>`).join('')}
    <i style="${pin(x,z)};transform:translate(-50%,-50%) rotate(${-yaw}rad)">▲</i>
    </div>
    <div class="wc-index">${PLACES.map((p,i)=>`<button class="${p===selected?'sel':''}" data-camp="pin:${p.id}">${i+1} · ${p.name}</button>`).join('')}</div></div>
    <p>▲ You · ${selected.name} · ${Math.round(distance({x,z},selected))} m</p>
    ${grid(button('track:'+selected.id,'Track destination','','scenario'),button('go:'+selected.id,'Fast travel','','play',true))}`;
}
